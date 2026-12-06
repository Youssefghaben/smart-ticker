VIEWS['watch'] = { label: "Market Watch", cls: (function () {

class Component extends DCLogic {
  state = {
    wins: [], // every floating tool window starts closed
    q: '', market: 'main', sel: '1020', card: false, menu: '', ctx: '', colsOpen: false,
    sortKey: 'sym', sortDir: 1, list: 'all', pins: ['1020', '1120', '1180'], qf: 'all',
    view: 'grid', density: 'M', theme: 'bright', text: 'M', inst: 'all', sector: 'all', sectorOpen: false,
    groups: { price: true, book: true, act: true, cash: true, sess: true, rng: true }
  };

  tradeData() {
    // Smart Ticker Trade menu: features found across international and Saudi trading platforms.
    // [label, shortcut, flag, tooltip]   flag: 'new' = not in PRO 12, number = count badge, 'danger'
    return [
      [
        { title: 'ORDER ENTRY', items: [
          ['Buy', 'F1', 0, 'Order ticket on the selected symbol at the best offer'],
          ['Sell', 'F2', 0, 'Order ticket on the selected symbol at the best bid'],
          ['Advanced ticket', 'Ctrl+T', 'new', 'All order types, validity and conditions on one ticket'],
          ['Quick trade bar', 'Ctrl+Q', 'new', 'Docked bar: symbol, quantity, buy / sell in one click'],
          ['Order from Depth by Price', '', 0, 'Click a price level to pre-fill the ticket'],
          ['Trade from Pro Chart', '', 'new', 'Drag entry, stop and target lines on the chart'],
          ['Hotkey trading', '', 'new', 'Keyboard shortcuts for buy / sell / cancel'],
          ['Order templates', '', 'new', 'Saved quantity, validity and type combinations']
        ] },
        { title: 'ORDER TYPES', items: [
          ['Limit · Market', '', 0, 'Exchange-native order types'],
          ['Stop · Stop-limit', '', 'new', 'Triggered by last price, held by the platform'],
          ['Trailing stop (SAR or %)', '', 'new', 'Stop that follows the price up'],
          ['Bracket: entry + TP + SL', '', 'new', 'Three linked orders in one ticket'],
          ['OCO · OTO', '', 'new', 'One-cancels-other and one-triggers-other']
        ] }
      ],
      [
        { title: 'MORE ORDER TYPES', items: [
          ['If-touched / conditional', '', 'new', 'Send when price, volume or an indicator condition is met'],
          ['Iceberg (disclosed quantity)', '', 0, 'Show only part of the quantity in the book'],
          ['Minimum fill quantity', '', 0, 'Execute only if at least this much fills'],
          ['Validity: Day · GTD · GTC', '', 0, 'How long the order stays in the book'],
          ['Validity: FAK · FOK', '', 0, 'Fill-and-kill and fill-or-kill'],
          ['Opening & closing auction', '', 0, 'Orders for the opening and closing auctions']
        ] },
        { title: 'SMART EXECUTION', items: [
          ['Price ladder (DOM)', 'Ctrl+L', 'new', 'Vertical depth ladder: click to place, drag to amend'],
          ['Algo: TWAP · VWAP · POV', '', 'new', 'Split large orders over time or volume'],
          ['Scale in / scale out', '', 'new', 'Several orders at stepped prices'],
          ['Basket & program orders', '', 'new', 'Many symbols in one submission, import from Excel'],
          ['Pair trade', '', 'new', 'Buy one symbol and sell another together']
        ] }
      ],
      [
        { title: 'AUTOMATION', items: [
          ['Auto-trade ƒx strategy', '', 'new', 'Run a Formula Builder strategy live, with approval or fully automatic'],
          ['Alert → order', '', 'new', 'A price or indicator alert sends a prepared order'],
          ['Scheduled orders', '', 'new', 'Send at a set time, e.g. at the open'],
          ['Paper trading (simulator)', '', 'new', 'Practise with live prices and virtual cash'],
          ['Strategy performance', '', 'new', 'Live vs backtest results of automated strategies']
        ] },
        { title: 'ORDER MANAGEMENT', items: [
          ['Order book', 'Ctrl+B', 3, 'All open orders, amend or cancel inline'],
          ['Amend order', 'Ctrl+M', 0, 'Change price or quantity'],
          ['Cancel order', 'Del', 0, 'Cancel the selected order'],
          ['Order history & audit trail', '', 0, 'Every change with time stamps'],
          ['Executions / trade blotter', 'Ctrl+E', 0, 'Fills of the day with average price'],
          ['Fill notifications', '', 'new', 'Pop-up, sound and mobile push on fills']
        ] }
      ],
      [
        { title: 'PORTFOLIO', items: [
          ['Positions & holdings', 'Ctrl+P', 0, 'Quantity, average cost, market value'],
          ['Realised & unrealised P&L', '', 'new', 'Today and since purchase, per symbol'],
          ['Portfolio analytics', '', 'new', 'Sector weights, concentration, beta vs TASI'],
          ['Close / flatten positions', '', 'new', 'Market or limit exit of one or all positions'],
          ['Multi-portfolio view', '', 'new', 'All portfolios and family accounts together'],
          ['Transfer between portfolios', '', 0, 'Move shares or cash between your portfolios']
        ] },
        { title: 'ACCOUNT & CASH', items: [
          ['Account summary', '', 0, 'Cash, holdings value, pending settlement'],
          ['Buying power & margin', '', 0, 'Available to trade, margin used and limit'],
          ['Cash statement', '', 0, 'Movements and settlement (T+2)'],
          ['Deposit · withdraw', '', 'new', 'Transfer to and from the bank account']
        ] }
      ],
      [
        { title: 'SUBSCRIPTIONS & PRODUCTS', items: [
          ['IPO subscriptions', '', 1, 'Open IPOs, subscribe and track allocation'],
          ['Rights issue subscription', '', 0, 'Exercise or trade rights'],
          ['Mutual funds', '', 0, 'Subscribe and redeem'],
          ['Sukuk & bonds', '', 0, 'Debt instruments market'],
          ['ETFs & REITs', '', 0, 'Exchange-traded funds and real estate funds'],
          ['Futures & options', '', 'new', 'Index futures and single stock options']
        ] },
        { title: 'RISK & CONTROLS', items: [
          ['Pre-trade risk checks', '', 'new', 'Checks against limits before sending'],
          ['Fat-finger protection', '', 'new', 'Warns on price or quantity far from the market'],
          ['Order & position limits', '', 'new', 'Max order value, max position per symbol'],
          ['Daily loss limit', '', 'new', 'Blocks new orders after a set loss']
        ] }
      ],
      [
        { title: 'REPORTS & COMPLIANCE', items: [
          ['Statements & contract notes', '', 0, 'Daily, monthly and yearly'],
          ['Dividends & entitlements', '', 0, 'Received and expected cash dividends and bonus shares'],
          ['Zakat calculator', '', 'new', 'Estimated zakat on the portfolio'],
          ['Sharia & purification', '', 'new', 'Compliance status and purification amount per symbol'],
          ['Performance report', '', 'new', 'Return vs TASI, by period'],
          ['Export trades to Excel', '', 0, 'Trades and holdings for your own records']
        ] },
        { title: 'TRADING SETTINGS', items: [
          ['Trading preferences', '', 0, 'Default quantity, validity and order type'],
          ['Order confirmations', '', 0, 'Which orders ask before sending'],
          ['Trading PIN & 2-step login', '', 0, 'Lock trading after idle time'],
          ['Switch broker / account', '', 'new', 'Switch account without logging out']
        ] }
      ]
    ];
  }

  tradeMenu(all, sel) {
    const st = this.state || {};
    const mode = st.tradeMode || 'live';
    const paper = mode === 'paper';
    const find = (st.tradeFind || '').trim().toLowerCase();
    const armed = !!st.tradeArm;
    const r = all.find((q) => q[0] === sel) || all[0];
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const close = () => this.setState({ menu: '', tradeFind: '', tradeArm: false });
    const open = (label) => { close(); if (label === 'Advanced ticket' || label === 'Quick trade bar') { this.openWin('tk', r[0], { price: null }); return; } if (label === 'Order from Depth by Price') { this.openWin('dbp', r[0]); return; } if (['Positions & holdings', 'Realised & unrealised P&L', 'Portfolio analytics', 'Multi-portfolio view'].indexOf(label) >= 0) { try { if (window.PRO13 && window.PRO13.has('portfolio')) { window.PRO13.mount('portfolio'); return; } } catch (err) { /* canvas */ } this.flash('Open the Smart Ticker · Portfolio Manager board on the canvas'); return; } this.setState({ msNc: { label: label, path: 'Trade › ' + label + (r ? ' · ' + r[0] + ' ' + r[1] : '') } }); };
    let hits = 0;
    let total = 0;
    const cols = this.tradeData().map((col, ci) => ({
      divider: ci === 0 ? 'transparent' : 'var(--rule)',
      secs: col.map((sec) => ({
        title: sec.title,
        items: sec.items.map((it) => {
          total += 1;
          const match = !find || (it[0] + ' ' + it[3] + ' ' + sec.title).toLowerCase().indexOf(find) >= 0;
          if (find && match) { hits += 1; }
          const isBuy = it[0] === 'Buy'; const isSell = it[0] === 'Sell';
          return {
            label: it[0],
            key: it[1],
            tip: it[3],
            isNew: it[2] === 'new',
            count: typeof it[2] === 'number' && it[2] > 0 && !(paper && it[0] === 'Order book') ? it[2] : false,
            color: isBuy ? 'var(--up)' : isSell ? 'var(--dn)' : find && !match ? 'var(--dim)' : 'var(--ink)',
            weight: isBuy || isSell || (find && match) ? '700' : '500',
            bg: find && match ? 'var(--sel)' : 'transparent',
            pick: isBuy ? () => { close(); this.openWin('tk', r[0], { side: 'buy', price: null }); }
              : isSell ? () => { close(); this.openWin('tk', r[0], { side: 'sell', price: null }); }
              : () => open(it[0])
          };
        })
      }))
    }));
    return {
      buy: () => { close(); this.openWin('tk', r[0], { side: 'buy', price: null }); },
      sell: () => { close(); this.openWin('tk', r[0], { side: 'sell', price: null }); },
      stats: [
        { label: 'ACCOUNT · DEMO', value: paper ? 'PAPER-01' : '0123-4567', color: 'var(--ink)' },
        { label: 'BUYING POWER', value: paper ? '1,000,000.00' : '245,310.50', color: 'var(--ink)' },
        { label: 'PORTFOLIO VALUE', value: paper ? '0.00' : '1,182,640.00', color: 'var(--ink)' },
        { label: "TODAY'S P&L", value: paper ? '0.00' : '−12,480.25', color: paper ? 'var(--ink2)' : 'var(--dn)' },
        { label: 'WORKING ORDERS', value: paper ? '0' : '3', color: 'var(--acc)' },
        { label: 'SELECTED', value: r ? r[0] + ' · ' + num(r[7], 2) + ' / ' + num(r[8], 2) : '—', color: 'var(--ink)' }
      ],
      modes: [['live', 'LIVE'], ['paper', 'PAPER']].map((m) => ({
        label: m[1], on: mode === m[0],
        bg: mode === m[0] ? (m[0] === 'live' ? 'var(--up)' : 'var(--acc)') : 'transparent',
        color: mode === m[0] ? '#FFFFFF' : 'var(--ink2)',
        pick: () => this.setState({ tradeMode: m[0] })
      })),
      paper: paper,
      cols: cols,
      find: st.tradeFind || '',
      onFind: (e) => this.setState({ tradeFind: e.target.value }),
      findInfo: find ? hits + (hits === 1 ? ' match' : ' matches') : total + ' trading features · hover an item for details',
      cancelLabel: armed ? (paper ? 'CLICK AGAIN TO CONFIRM' : 'CLICK AGAIN TO CANCEL 3 ORDERS') : 'CANCEL ALL ORDERS  Ctrl+Shift+X',
      cancelBg: armed ? 'var(--dn)' : 'transparent',
      cancelColor: armed ? '#FFFFFF' : 'var(--dn)',
      cancelAll: armed ? () => { close(); this.flash(paper ? 'PAPER · no working orders' : '3 working orders sent for cancellation'); } : () => this.setState({ tradeArm: true })
    };
  }

  // ---------- Floating windows: Depth by Price / Depth by Order / Time & Sales / Detail Quote / Order ticket ----------
  __winSamples0() {
    // Copied from the user's PRO 12 screenshot of 14-Oct-2026 (~11:14). Only these values are real for these symbols.
    return {
      names: { '1030': ['SAIB', 'Saudi Investment Bank'], '1111': ['TADAWUL GROUP', 'Saudi Tadawul Group'], '1201': ['TAKWEEN', 'Takween Advanced Industries'], '1150': ['ALINMA', 'Alinma Bank'] },
      dbp: { '1111': { date: '14-Oct-2026', totBid: 32254, totOff: 14666, levels: [
        [2, 599, 117.80, 117.90, 20, 1], [4, 692, 117.70, 118.00, 1569, 11], [4, 541, 117.60, 118.10, 340, 4],
        [9, 1908, 117.50, 118.20, 904, 5], [6, 751, 117.40, 118.30, 296, 3]] } },
      dbo: { '1201': { date: '14-Oct-2026', rows: [
        [196, 3.89, 3.90, 15311], [2558, 3.89, 3.90, 1000], [2898, 3.89, 3.90, 3500], [919, 3.89, 3.91, 4], [926, 3.89, 3.91, 100],
        [11, 3.89, 3.91, 15], [1775, 3.88, 3.91, 2500], [1921, 3.88, 3.92, 151], [57, 3.88, 3.92, 39], [4833, 3.87, 3.92, 1]] } },
      ts: { '1030': { date: '14-Oct-2026', open: 11.68, high: 11.68, low: 11.55, last: 11.61, vol: 133350, prev: 11.71, rows: [
        ['11:13:40', 11.61, 176, 2, '=', 'Buy'], ['11:13:33', 11.61, 370, 1, '=', 'Buy'], ['11:13:17', 11.61, 171, 1, '▼', 'Buy'],
        ['11:12:29', 11.61, 370, 1, '▼', 'Buy'], ['11:11:25', 11.62, 370, 1, '=', 'Buy'], ['11:10:21', 11.62, 370, 5, '▲', 'Buy'],
        ['11:09:35', 11.60, 1, 1, '▼', 'Sell'], ['11:09:17', 11.61, 356, 4, '=', 'Buy'], ['11:09:17', 11.61, 370, 1, '=', 'Buy'],
        ['11:08:27', 11.61, 294, 1, '=', 'Buy'], ['11:08:21', 11.61, 3864, 7, '=', 'Buy']] } },
      dq: { '1150': { date: '14-Oct-2026 11:14:30', lt: '14-10 · 11:14:30', last: 23.50, chg: -0.26, pct: -1.09, lastQty: 10, bid: 23.49, bidQ: 9099, offer: 23.50, offerQ: 9929,
        vol: 1718171, tov: 40384201.19, trades: 2644, open: 23.70, high: 23.70, low: 23.45, close: 0, vwap: 23.51, prev: 23.76, rng: 1.05,
        min: 21.39, max: 26.12, net: -3539112.41, cmap: 43.67, cinT: 12218544.32, coutT: 15757656.73, cinV: 520123, coutV: 670048, cinN: 1005, coutN: 1638, m1: -5.13, ytd: 15.65 } }
    };
  }

  getWins() {
    const st = this.state || {};
    return st.wins == null ? [] : st.wins;
  }

  winDefaults(type, W) {
    let vw = W;
    if (!vw) { try { vw = window.innerWidth || 1822; } catch (err) { vw = 1822; } }
    const dqX = Math.max(840, Math.min(1412, vw - 410));
    return {
      dbp: { x: 8, y: 262, w: 410, h: 290 }, dbo: { x: 424, y: 262, w: 404, h: 560 },
      ts: { x: 834, y: 262, w: 600, h: 560 }, dq: { x: dqX, y: 262, w: 420, h: 580 }, tk: { x: 440, y: 270, w: 330, h: 520 }, mts: { x: 360, y: 150, w: 860, h: 600 },
      pc: { x: Math.max(8, Math.min(560, vw - 720)), y: 150, w: 700, h: 460 }
    }[type];
  }

  openWin(type, sym, extra) {
    const fn = type === 'pc' ? 'chart' : type;   // the floating Pro Chart follows the Pro Chart switch
    if (this.__fnOff && this.__fnOff()[fn]) { this.flash(this.__fnLabel(fn) + ' is turned off · Settings › Functions'); return; }
    if (type === 'tk') { extra = Object.assign({ q: null }, extra || {}); }
    const st = this.state || {};
    const wins = this.getWins().map((w) => Object.assign({}, w));
    const top = wins.reduce((m, w) => Math.max(m, w.z || 0), 0) + 1;
    const same = wins.find((w) => w.type === type && w.sym === sym && !w.link);
    if (same) {
      Object.assign(same, { z: top, min: false }, extra || {});
      this.setState({ wins: wins, card: false, ctx: '', menu: '' });
      return;
    }
    const d = this.winDefaults(type, st.cmW);
    const n = wins.filter((w) => w.type === type).length;
    const seq = Math.max(st.winSeq || 4, 4) + 1;
    wins.push(Object.assign({ id: 'w' + seq, type: type, sym: sym, x: d.x + n * 26, y: d.y + n * 26, w: d.w, h: d.h, z: top, min: false, max: false, link: false, tab: 'quote', side: 'all', big: 1000 }, extra || {}));
    this.setState({ wins: wins, winSeq: seq, card: false, ctx: '', menu: '' });
  }

  patchWin(id, patch) {
    const wins = this.getWins().map((w) => (w.id === id ? Object.assign({}, w, patch) : w));
    this.setState({ wins: wins });
  }

  tradingLayout(W) {
    const mk = (id, type, sym, z, extra) => Object.assign({ id: id, type: type, sym: sym, z: z, min: false, max: false, link: false, tab: 'quote', side: 'all', big: 1000 }, this.winDefaults(type, W), extra || {});
    const d = (t) => this.winDefaults(t, W);
    return [
      mk('w1', 'dbp', '1111', 1, { x: d('dbp').x, y: d('dbp').y }), mk('w2', 'dbo', '1201', 2),
      mk('w3', 'ts', '1030', 3), mk('w4', 'dq', '1150', 4)
    ].map((w) => Object.assign(w, { x: w.x, y: w.y, w: w.w, h: w.h }));
  }

  startWinDrag(e, id, mode) {
    if (!e || e.button > 0) { return; }
    const t = e.target;
    if (mode === 'move' && t && t.closest && t.closest('button, input, select')) { return; }
    e.preventDefault();
    const st = this.state || {};
    const w = this.getWins().find((x) => x.id === id);
    if (!w || w.max) { return; }
    let root = null;
    try { root = e.currentTarget.closest('.t-dark, .t-bright'); } catch (err) { root = null; }
    const rc = root ? root.getBoundingClientRect() : { width: 1, left: 0, top: 0 };
    const sc = root && root.offsetWidth ? rc.width / root.offsetWidth : 1;
    const W = root ? root.offsetWidth : 1822; const H = root ? root.offsetHeight : 900;
    const sx = e.clientX; const sy = e.clientY;
    let nx = w.x; let ny = w.y; let nw = w.w; let nh = w.h; let moved = false;
    const el = () => (root ? root.querySelector('[data-win="' + id + '"]') : null);
    const move = (ev) => {
      const dx = (ev.clientX - sx) / sc; const dy = (ev.clientY - sy) / sc;
      if (Math.abs(dx) + Math.abs(dy) > 2) { moved = true; }
      const node = el(); if (!node) { return; }
      if (mode === 'move') {
        nx = Math.round(Math.min(W - 80, Math.max(-w.w + 120, w.x + dx))); ny = Math.round(Math.min(H - 60, Math.max(36, w.y + dy)));
        node.style.left = nx + 'px'; node.style.top = ny + 'px';
      } else {
        nw = Math.round(Math.max(280, w.w + dx)); nh = Math.round(Math.max(170, w.h + dy));
        node.style.width = nw + 'px'; node.style.height = nh + 'px';
      }
    };
    const up = () => {
      document.removeEventListener('mousemove', move); document.removeEventListener('mouseup', up);
      const top = this.getWins().reduce((m, x) => Math.max(m, x.z || 0), 0);
      const patch = { z: w.z === top ? w.z : top + 1 };
      if (moved) { Object.assign(patch, mode === 'move' ? { x: nx, y: ny } : { w: nw, h: nh }); }
      this.patchWin(id, patch);
    };
    document.addEventListener('mousemove', move); document.addEventListener('mouseup', up);
  }

  tickSize(p) { return p < 25 ? 0.01 : p < 50 ? 0.02 : p < 100 ? 0.05 : 0.1; }

  // ---------- Symbol search for the floating windows: code or company name, Saudi and US, best matches first ----------
  __symFind(q, all) {
    const s = String(q || '').trim().toLowerCase(); if (!s) { return []; }
    const F = window.__stsFeed || {}; const en = {}; (F.__enRows || []).forEach((r) => { en[r[0]] = r[1]; });
    const names = this.__apiNames || {}; const S = this.winSamples(); const seen = {}; const hits = [];
    const add = (sym, name, ex) => {
      sym = String(sym || ''); if (!sym || seen[sym]) { return; } seen[sym] = 1;
      const c = sym.toLowerCase(); const nm = String(name || en[sym] || names[sym] || ''); const n2 = nm.toLowerCase(); const alt = String(en[sym] || names[sym] || '').toLowerCase();
      const word = (t) => (' ' + t).indexOf(' ' + s) >= 0;
      const score = c === s ? 0 : c.indexOf(s) === 0 ? 1 : (n2.indexOf(s) === 0 || alt.indexOf(s) === 0) ? 2 : (word(n2) || word(alt)) ? 3 : (c.indexOf(s) >= 0 || n2.indexOf(s) >= 0 || alt.indexOf(s) >= 0) ? 4 : -1;
      if (score >= 0) { hits.push({ sym: sym, name: nm, ex: !ex || ex === 'TDWL' ? 'TADAWUL' : ex, score: score }); }
    };
    (all || []).forEach((r) => add(r[0], r[1], r[23]));
    Object.keys(S.names || {}).forEach((k) => add(k, S.names[k][1], 'TDWL'));
    return hits.sort((a, b) => a.score - b.score || a.sym.length - b.sym.length || (a.sym < b.sym ? -1 : 1)).slice(0, 8);
  }

  // ---------- Floating Pro Chart window: candles and volume for one symbol and interval ----------
  // The same bars as the Pro Chart screen (window.__stsChartSeries): DFN history plus live trades.
  __pcVals(w, sym) {
    const IVS = ['1m', '5m', '15m', '1h', '4h', '1D', '1W', '1M'];
    const iv = IVS.indexOf(w.iv) >= 0 ? w.iv : '1D';
    if (!this.__pcEv) {   // history arriving or failing redraws the floating charts
      this.__pcEv = true;
      window.addEventListener('sts-backlog', () => { if (this.getWins().some((x) => x.type === 'pc' && !x.min) && this.__renderSoon) { this.__renderSoon(); } });
    }
    const L = window.__stsChartSeries ? window.__stsChartSeries(sym, iv) : { live: false, bars: [], src: 'Pro Chart is not loaded', iv: iv };
    const bars = L.live && L.sym === sym ? L.bars : [];
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const short = (n) => { const a = Math.abs(n); return a >= 1e9 ? num(a / 1e9, 2) + 'B' : a >= 1e6 ? num(a / 1e6, 2) + 'M' : a >= 1e3 ? num(a / 1e3, 1) + 'K' : num(a, 0); };
    const out = {
      pcIvs: IVS.map((x) => ({ label: x, cls: 'td-chip pc-iv' + (x === iv ? ' on' : ''), pick: () => this.patchWin(w.id, { iv: x }) })),
      pcSrc: L.src || '', pcInk: L.ink || 'var(--mute)', pcTip: L.tip || '',
      pcEmpty: !bars.length, pcEmptyText: L.src || 'No bars yet', pcAria: sym + ' ' + iv + ' chart',
      pcFull: () => { window.__stsChartSym = sym; try { if (window.PRO13 && window.PRO13.has('chart')) { window.PRO13.mount('chart'); } } catch (err) { /* ignore */ } },
      pcGrid: 'M0 0', pcUpW: 'M0 0', pcUpB: 'M0 0', pcDnW: 'M0 0', pcDnB: 'M0 0', pcUpV: 'M0 0', pcDnV: 'M0 0', pcLast: 'M0 0',
      pcHasLast: false, pcLastTop: '0%', pcLastTxt: '', pcTicks: [], pcTimes: [], pcO: '—', pcH: '—', pcL: '—', pcC: '—', pcV: '—'
    };
    if (!bars.length) { return out; }
    // a 1000 × 400 box stretched to the window: prices from y 10 to 300, volume from y 320 to 396
    const n = bars.length; const slot = 1000 / n; const bw = Math.max(0.6, slot * 0.64);
    let hi = -Infinity; let lo = Infinity; let vmax = 0;
    bars.forEach((b) => { hi = Math.max(hi, b[3]); lo = Math.min(lo, b[4]); vmax = Math.max(vmax, b[7] || 0); });
    if (!(hi > lo)) { hi += 0.5; lo -= 0.5; }
    const pad = (hi - lo) * 0.06; hi += pad; lo -= pad;
    const y = (p) => 10 + ((hi - p) / (hi - lo)) * 290;
    const f = (v) => Math.round(v * 10) / 10;
    const P = { uw: [], ub: [], dw: [], db: [], uv: [], dv: [] };
    bars.forEach((b, i) => {
      const x = slot * (i + 0.5); const up = b[5] >= b[2];
      const top = y(Math.max(b[2], b[5])); const bh = Math.max(0.8, Math.abs(y(b[2]) - y(b[5])));
      (up ? P.uw : P.dw).push('M' + f(x) + ' ' + f(y(b[3])) + 'V' + f(y(b[4])));
      (up ? P.ub : P.db).push('M' + f(x - bw / 2) + ' ' + f(top) + 'h' + f(bw) + 'v' + f(bh) + 'h' + f(-bw) + 'z');
      const vh = vmax > 0 ? Math.max(0.5, ((b[7] || 0) / vmax) * 76) : 0;
      if (vh) { (up ? P.uv : P.dv).push('M' + f(x - bw / 2) + ' ' + f(396 - vh) + 'h' + f(bw) + 'v' + f(vh) + 'h' + f(-bw) + 'z'); }
    });
    const raw = (hi - lo) / 4; const mag = Math.pow(10, Math.floor(Math.log10(raw)));
    const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw) || raw; const dec = step < 0.1 ? 3 : 2;
    const ticks = []; for (let p = Math.ceil(lo / step) * step; p <= hi && ticks.length < 8; p += step) { ticks.push(p); }
    // about six time labels, shortened from each bar's full label: 1D "05 Nov", 1W and 1M "Nov '26",
    // 1h and 4h the day, 1m to 15m the time with the day where a new day starts
    const daily = ['1D', '1W', '1M'].indexOf(L.iv) >= 0; let lastDay = '';
    const lab = (b) => {
      const t = String(b[6] || b[0] || '');
      if (daily) { const m = /^(\d\d)-(\w+)-(\d{4})$/.exec(t); return m ? (L.iv === '1D' ? m[1] + ' ' + m[2] : m[2] + ' \u2019' + m[3].slice(2)) : t; }
      const m2 = /^(\d\d \w+) (\d\d:\d\d)$/.exec(t); if (!m2) { return t; }
      if (L.iv === '1h' || L.iv === '4h') { return m2[1]; }
      const out = m2[1] !== lastDay ? m2[1] + ' ' + m2[2] : m2[2]; lastDay = m2[1]; return out;
    };
    const every = Math.max(1, Math.ceil(n / 6)); const times = [];
    for (let i = 0; i < n; i += every) { times.push({ left: ((slot * (i + 0.5)) / 10).toFixed(2) + '%', label: lab(bars[i]) }); }
    const last = bars[n - 1]; const j = (a) => (a.length ? a.join('') : 'M0 0');
    return Object.assign(out, {
      pcGrid: j(ticks.map((p) => 'M0 ' + f(y(p)) + 'H1000')), pcUpW: j(P.uw), pcUpB: j(P.ub), pcDnW: j(P.dw), pcDnB: j(P.db), pcUpV: j(P.uv), pcDnV: j(P.dv),
      pcLast: 'M0 ' + f(y(last[5])) + 'H1000', pcHasLast: true, pcLastTop: (y(last[5]) / 4).toFixed(2) + '%', pcLastTxt: num(last[5], dec),
      pcTicks: ticks.map((p) => ({ top: (y(p) / 4).toFixed(2) + '%', label: num(p, dec) })), pcTimes: times,
      pcO: num(last[2], dec), pcH: num(last[3], dec), pcL: num(last[4], dec), pcC: num(last[5], dec), pcV: short(last[7] || 0),
      pcAria: sym + ' ' + L.iv + ' chart, ' + n + ' bars, last ' + num(last[5], dec)
    });
  }

  __pcExport(w, sym) {
    const L = window.__stsChartSeries ? window.__stsChartSeries(sym, w.iv || '1D') : null;
    const bars = L && L.live && L.sym === sym ? L.bars : [];
    if (!bars.length) { this.flash('No bars to export yet for ' + sym); return; }
    const lines = ['Time,Open,High,Low,Close,Volume'].concat(bars.map((b) => ['"' + String(b[6] || b[0]).replace(/"/g, '""') + '"', b[2], b[3], b[4], b[5], b[7] || 0].join(',')));
    const fname = 'STS_' + sym + '_' + L.iv + '_bars.csv';
    const ok = this.saveBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv' }), fname);
    this.flash(ok ? 'Saved ' + fname : 'Saving files is blocked here');
  }


  // ---------- Trading windows (Depth, Time & Sales, Market Time & Sales, Cash flow) + US market list ----------
  __tdRng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

  __tdClock(sec) { const h = Math.floor(sec / 3600); const m = Math.floor((sec % 3600) / 60); const s = Math.floor(sec % 60); return [h, m, s].map((x) => String(x).padStart(2, '0')).join(':'); }

  // Real trades only: prints come from the live feed (Excel link or DFN Client API). No simulation.
  __tdTape() {
    const F = window.__stsFeed; const st = this.state || {};
    const on = !!(F && ((F.rows && F.rows.length) || (F.intl && F.intl.length)));
    const mode = !on ? 'none' : (F.meta && F.meta.api ? 'api' : 'excel');
    let rows = on ? (F.tape || []) : [];
    if (st.tdPause && on) { if (!this.__tdFrozen) { this.__tdFrozen = rows.slice(); } rows = this.__tdFrozen; } else { this.__tdFrozen = null; }
    return { mode: mode, rows: rows };
  }

  __tdBadge(mode, paused) {
    if (mode === 'none') { return ['○ NO LIVE FEED', 'var(--dim)']; }
    return [(paused ? '❚❚ PAUSED · ' : '● ') + (mode === 'api' ? 'DFN API' : 'EXCEL FEED'), paused ? '#E08A00' : 'var(--up)'];
  }

  __tdPulse() { if (this.__tdTimer) { clearInterval(this.__tdTimer); this.__tdTimer = null; } }

  // Live depth from the feed (Link to Excel depth cells MT<sym>.TDWL~1 / ~2) merged over the recorded PRO 12 samples.
  winSamples() {
    const S = this.__winSamplesApi(); const F = window.__stsFeed; const D = F && F.depth;
    if (!D) { return S; }
    const out = Object.assign({}, S, { dbp: Object.assign({}, S.dbp), dbo: Object.assign({}, S.dbo) });
    const at = 'LIVE ' + (F.depthAt || '');
    Object.keys(D).forEach((sym) => {
      const d = D[sym];
      if (d.price) {
        const n = Math.max(d.price.bids.length, d.price.asks.length); const L = [];
        for (let i = 0; i < n; i++) { const b = d.price.bids[i] || {}; const a = d.price.asks[i] || {}; L.push([b.n == null ? null : b.n, b.q || 0, b.p || 0, a.p || 0, a.q || 0, a.n == null ? null : a.n]); }
        out.dbp[sym] = { date: at, live: true, totBid: d.price.bids.reduce((t, x) => t + x.q, 0), totOff: d.price.asks.reduce((t, x) => t + x.q, 0), levels: L };
      }
      if (d.order) {
        const n = Math.max(d.order.bids.length, d.order.asks.length); const rows = [];
        for (let i = 0; i < n; i++) { const b = d.order.bids[i] || {}; const a = d.order.asks[i] || {}; rows.push([b.q || 0, b.p || 0, a.p || 0, a.q || 0]); }
        out.dbo[sym] = { date: at, live: true, rows: rows };
      }
    });
    return out;
  }

  __tdExportTape() {
    const T = this.__tdTape();
    if (!T.rows.length) { this.flash('No live trades to export yet'); return; }
    const lines = ['Time,Symbol,Name,Exchange,Price,Quantity,Value,Side,Source'].concat(T.rows.map((t) => [t.t, t.sym, '"' + String(t.name).replace(/"/g, '""') + '"', t.ex, t.price, t.qty, t.val.toFixed(2), t.side, T.mode === 'api' ? 'DFN Client API' : 'Excel feed'].join(',')));
    const ok = this.saveBlob ? this.saveBlob(new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv' }), 'STS_market_time_and_sales.csv') : false;
    this.flash(ok ? 'Saved STS_market_time_and_sales.csv' : 'Saving files is blocked here');
  }

  __usAll() { const F = window.__stsFeed; return F && F.intl ? F.intl : []; }

  // Riyadh-time view of the US session (handles US daylight saving through the browser clock)
  __usSession() {
    const now = new Date();
    let ny = null;
    try { const p = new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', hour12: false, weekday: 'short', hour: '2-digit', minute: '2-digit' }).formatToParts(now); const g = (k) => (p.find((x) => x.type === k) || {}).value; ny = { wd: g('weekday'), h: Number(g('hour')) % 24, m: Number(g('minute')) }; } catch (err) { ny = null; }
    let off = 7;
    try { const a = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Riyadh' })); const b = new Date(now.toLocaleString('en-US', { timeZone: 'America/New_York' })); off = Math.round((a - b) / 3600000); } catch (err) { off = 7; }
    const hm = (h, m) => String((h + 24) % 24).padStart(2, '0') + ':' + String(m).padStart(2, '0');
    const ksa = (h, m) => hm(h + off, m);
    let state = 'Closed'; let ink = 'var(--mute)';
    if (ny) {
      const t = ny.h * 60 + ny.m; const wk = ['Sat', 'Sun'].indexOf(ny.wd) < 0;
      if (wk && t >= 240 && t < 570) { state = 'Pre-market'; ink = '#E08A00'; }
      else if (wk && t >= 570 && t < 960) { state = 'Open'; ink = 'var(--up)'; }
      else if (wk && t >= 960 && t < 1200) { state = 'After-hours'; ink = '#8B5CF6'; }
    }
    return { state: state, ink: ink, pre: ksa(4, 0) + '–' + ksa(9, 30), reg: ksa(9, 30) + '–' + ksa(16, 0), post: ksa(16, 0) + '–' + ksa(20, 0), off: off, nyTime: ny ? hm(ny.h, ny.m) : '—' };
  }

  // US MARKET: shownIn = the US rows after the search, exchange, quick filter and sort of Market Watch (cards and table alike)
  __usVals(shownIn) {
    const st = this.state || {}; const set = (u) => this.setState(u);
    const allRows = this.__usAll(); const on = allRows.length > 0; const rows = shownIn || allRows;
    const isUs = (st.list || 'all') === 'us';
    // keep the US Market / Market Watch screen tabs in step with the list shown
    if (this.__navList !== (st.list || 'all')) { this.__navList = st.list || 'all'; setTimeout(() => { try { if (window.PRO13 && window.PRO13.syncNav) { window.PRO13.syncNav(); } } catch (err) { /* ignore */ } }, 0); }
    const c = this.__apiCfg ? this.__apiCfg() : {}; const F0 = window.__stsFeed || {}; const apiMode = !!(F0.meta && F0.meta.api);
    const mine = String(c.usSyms || '').split(/[\s,;]+/).filter(Boolean).map((x) => x.toUpperCase().split('.')[0]);
    const pins = st.pins || [];
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const short = (n) => { const a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1e9 ? num(a / 1e9, 2) + 'B' : a >= 1e6 ? num(a / 1e6, 2) + 'M' : a >= 1e3 ? num(a / 1e3, 1) + 'K' : num(a, 0)); };
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const S = this.__usSession();
    const view = st.usView || 'cards';
    const selR = (view === 'grid' ? rows.find((r) => r[0] === st.sel) : null) || rows.find((r) => r[0] === st.usSel) || rows.find((r) => r[0] === st.sel) || rows[0] || null;
    const pos = (v, lo, hi) => (hi > lo ? Math.max(0, Math.min(100, ((v - lo) / (hi - lo)) * 100)) : 50).toFixed(1) + '%';
    const card = (r) => ({
      sym: r[0], name: r[1], ex: r[23] || 'US', last: num(r[3], 2), chg: sgn(r[5], 2), pct: sgn(r[4], 2, '%'), ink: tone(r[4]),
      chipBg: r[4] > 0 ? 'rgba(0,160,80,0.12)' : r[4] < 0 ? 'rgba(220,31,38,0.12)' : 'var(--chip)',
      lo: r[15] ? num(r[15], 2) : '—', hi: r[14] ? num(r[14], 2) : '—', dot: pos(r[3], r[15], r[14]), prevDot: pos(r[16], r[15], r[14]), hasRange: r[14] > 0 && r[15] > 0,
      vol: r[10] ? short(r[10]) : '—', tov: r[11] ? '$' + short(r[11]) : '—',
      bd: selR && selR[0] === r[0] ? 'var(--acc)' : 'var(--line)', ring: selR && selR[0] === r[0] ? '0 0 0 2px var(--sel)' : 'none',
      pick: () => set({ usSel: r[0], sel: r[0], usPanel: true })
    });
    const adv = rows.filter((r) => r[4] > 0).length; const dec = rows.filter((r) => r[4] < 0).length;
    const best = rows.slice().sort((a, b) => b[4] - a[4])[0]; const worst = rows.slice().sort((a, b) => a[4] - b[4])[0];
    let det = null;
    if (selR) {
      const r = selR; const vwap = r[10] ? r[11] / r[10] : 0; const gap = r[16] ? ((r[13] - r[16]) / r[16]) * 100 : 0;
      const spr = r[7] && r[8] ? r[8] - r[7] : 0;
      det = {
        sym: r[0], name: r[1], ex: r[23] || 'US', last: num(r[3], 2), lastSar: num(r[3] * 3.75, 2), chg: sgn(r[5], 2), pct: sgn(r[4], 2, '%'), ink: tone(r[4]),
        chipBg: r[4] > 0 ? 'var(--up)' : r[4] < 0 ? 'var(--dn)' : 'var(--ink2)',
        bid: r[7] ? num(r[7], 2) : '—', bidQ: r[6] ? num(r[6], 0) : '', ask: r[8] ? num(r[8], 2) : '—', askQ: r[9] ? num(r[9], 0) : '',
        spread: spr ? num(spr, 2) + ' · ' + num((spr / r[7]) * 100, 3) + '%' : '—',
        bidW: (r[6] + r[9] ? (r[6] / (r[6] + r[9])) * 100 : 50).toFixed(1) + '%', askW: (r[6] + r[9] ? (r[9] / (r[6] + r[9])) * 100 : 50).toFixed(1) + '%',
        open: r[13] ? num(r[13], 2) : '—', high: r[14] ? num(r[14], 2) : '—', low: r[15] ? num(r[15], 2) : '—', prev: r[16] ? num(r[16], 2) : '—',
        dot: pos(r[3], r[15], r[14]), prevDot: pos(r[16], r[15], r[14]), openDot: pos(r[13], r[15], r[14]), hasRange: r[14] > 0 && r[15] > 0,
        rangePos: r[14] > r[15] ? num(((r[3] - r[15]) / (r[14] - r[15])) * 100, 0) + '% of the day range' : '',
        vol: r[10] ? num(r[10], 0) : '—', tov: r[11] ? '$' + short(r[11]) : '—', tovSar: r[11] ? short(r[11] * 3.75) + ' SAR' : '—', vwap: vwap ? num(vwap, 2) : '—',
        vsVwap: vwap ? sgn(((r[3] - vwap) / vwap) * 100, 2, '%') : '—', vsVwapInk: tone(r[3] - vwap),
        gap: r[13] && r[16] ? sgn(gap, 2, '%') : '—', gapInk: tone(gap),
        insight: this.__msIsAr && this.__msIsAr() ? [
          r[4] > 0 ? r[0] + ' مرتفع ' + num(r[4], 2) + '% عن الإغلاق السابق' : r[4] < 0 ? r[0] + ' منخفض ' + num(-r[4], 2) + '% عن الإغلاق السابق' : r[0] + ' دون تغيير',
          r[14] > r[15] ? (((r[3] - r[15]) / (r[14] - r[15])) > 0.8 ? 'ويتداول قرب أعلى سعر اليوم' : ((r[3] - r[15]) / (r[14] - r[15])) < 0.2 ? 'ويتداول قرب أدنى سعر اليوم' : 'ويتداول في منتصف نطاق اليوم') : '',
          vwap ? (r[3] >= vwap ? 'وفوق' : 'وتحت') + ' متوسط السعر المرجح (' + num(vwap, 2) + ')' : ''
        ].filter(Boolean).join('، ') + '.' : [
          r[4] > 0 ? r[0] + ' is up ' + num(r[4], 2) + '% from the previous close' : r[4] < 0 ? r[0] + ' is down ' + num(-r[4], 2) + '% from the previous close' : r[0] + ' is unchanged',
          r[14] > r[15] ? (((r[3] - r[15]) / (r[14] - r[15])) > 0.8 ? 'trading near the day high' : ((r[3] - r[15]) / (r[14] - r[15])) < 0.2 ? 'trading near the day low' : 'in the middle of the day range') : '',
          vwap ? (r[3] >= vwap ? 'above' : 'below') + ' its VWAP (' + num(vwap, 2) + ')' : ''
        ].filter(Boolean).join(', ') + '.',
        ask2: () => { set({ usPanel: true }); this.openAI('Explain the move in ' + r[0] + ' (' + r[1] + ') today: last ' + num(r[3], 2) + ' USD, change ' + sgn(r[4], 2, '%') + ', open ' + num(r[13], 2) + ', high ' + num(r[14], 2) + ', low ' + num(r[15], 2) + ', volume ' + num(r[10], 0) + '.'); },
        close: () => set({ usPanel: false }),
        chart: () => this.openWin('pc', r[0]), ts: () => this.openWin('ts', r[0]),
        pinTxt: pins.indexOf(r[0]) >= 0 ? '★ In My Watch' : '☆ Add to My Watch',
        pin: () => set({ pins: pins.indexOf(r[0]) >= 0 ? pins.filter((x) => x !== r[0]) : pins.concat(r[0]) }),
        canRm: apiMode && mine.indexOf(String(r[0]).toUpperCase()) >= 0, rm: () => this.__usRemove(r[0])
      };
    }
    // toolbar: exchange chips (the exchanges in the data), sort chips (shared with the table's column sort), add ticker, all active symbols
    const exN = {}; allRows.forEach((r) => { const e = String(r[23] || 'US').toUpperCase(); exN[e] = (exN[e] || 0) + 1; });
    const EXN = { NSDQ: 'NASDAQ', NYSE: 'NYSE', AMEX: 'AMEX' }; const usEx = String(st.usEx || 'all');
    const sk = st.sortKey || ''; const sd = st.sortDir || 1;
    return {
      us: {
        isUs: isUs, on: on, off: !on, count: rows.length === allRows.length ? String(rows.length) : rows.length + ' of ' + allRows.length, cards: rows.slice(0, 120).map(card),
        moreOn: isUs && on && view === 'cards' && rows.length > 120, more: 'Showing 120 of ' + rows.length + ' symbols · search or sort to find the others',
        noMatch: isUs && on && !rows.length, noMatchTxt: 'No US symbol matches the search, exchange or filter.',
        q: st.q || '', onQ: (e) => set({ q: e.target.value }),
        exs: [['all', 'All', allRows.length]].concat(Object.keys(exN).sort().map((e) => [e, EXN[e] || e, exN[e]])).map((x) => ({ label: x[1] + ' · ' + x[2], cls: 'us-chip' + (usEx === x[0] ? ' on' : ''), pick: () => set({ usEx: x[0] }) })),
        sorts: [['sym', 'Symbol'], ['pct', '% Chg'], ['chg', 'Change'], ['vol', 'Volume'], ['tov', 'Turnover']].map((x) => ({
          label: x[1] + (sk === x[0] ? (sd > 0 ? ' ▲' : ' ▼') : ''), cls: 'us-chip' + (sk === x[0] ? ' on' : ''),
          pick: () => set(sk === x[0] ? { sortDir: -sd } : { sortKey: x[0], sortDir: x[0] === 'sym' ? 1 : -1 }) })),
        addVal: st.usAddQ || '', onAdd: (e) => set({ usAddQ: e.target.value }),
        addKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.__usAdd(e.target.value); } }, addBtn: () => this.__usAdd(st.usAddQ || ''),
        fullOn: c.usFull ? 'true' : 'false', fullCls: 'us-chip' + (c.usFull ? ' on' : ''), toggleFull: () => this.__usFull(!c.usFull),
        fullTip: c.usFull ? 'Streaming every active NASDAQ, NYSE and AMEX symbol · click to go back to your US list' : 'Stream every active NASDAQ, NYSE and AMEX symbol (needs DFN US market data; many updates a second)',
        cardsOn: isUs && on && view === 'cards', gridOn: !isUs || (on && view === 'grid'), emptyOn: isUs && !on,
        views: [['cards', 'Smart cards'], ['grid', 'Table']].map((x) => ({ label: x[1], bg: view === x[0] ? 'var(--acc)' : 'transparent', ink: view === x[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ usView: x[0] }) })),
        panelOn: isUs && on && !!det && st.usPanel !== false, det: det || {},
        state: S.state, stateInk: S.ink, pre: S.pre, reg: S.reg, post: S.post, nyTime: S.nyTime,
        breadth: on ? adv + ' up · ' + dec + ' down' : '', best: best ? best[0] + ' ' + sgn(best[4], 2, '%') : '—', worst: worst ? worst[0] + ' ' + sgn(worst[4], 2, '%') : '—',
        bestInk: best ? tone(best[4]) : 'var(--ink)', worstInk: worst ? tone(worst[4]) : 'var(--ink)',
        advW: (rows.length ? (adv / rows.length) * 100 : 0).toFixed(1) + '%', decW: (rows.length ? (dec / rows.length) * 100 : 0).toFixed(1) + '%',
        src: on ? 'EXCEL / DFN FEED · ' + (((window.__stsFeed || {}).meta || {}).loadedAt || '') : '',
        link: () => this.openXport({ tab: 'feed' }), mac: () => { this.openXport({ tab: 'feed' }); }
      }
    };
  }

  // Extra values for the redesigned windows and the new Market Time & Sales window
  windowVals(all, sel, pins) {
    const W = this.__windowVals0(all, sel, pins);
    const st = this.state || {};
    const wins = this.getWins();
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const short = (n) => { const a = Math.abs(n); return (a >= 1e9 ? num(a / 1e9, 2) + 'B' : a >= 1e6 ? num(a / 1e6, 2) + 'M' : a >= 1e3 ? num(a / 1e3, 1) + 'K' : num(a, 0)); };
    const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0).toFixed(1) + '%';
    const S = this.winSamples();
    let needPulse = false;
    W.list.forEach((v, i) => {
      const w = wins[i]; if (!w) { return; }
      v.isMts = w.type === 'mts';
      v.badge = ''; v.badgeBg = 'transparent'; v.hasBadge = false;
      if (w.type === 'mts') {
        v.title = 'Market Time & Sales'; v.ic = 'M3 6h18M3 12h18M3 18h18M8 4v16'; v.name = 'All symbols';
        v.sym = '★'; v.lastTxt = '';
        const T = this.__tdTape();
        const mk = w.mk || 'sa'; const isUs = (t) => (t.ex || 'TDWL') !== 'TDWL';
        const nSa = T.rows.filter((t) => !isUs(t)).length; const nUs = T.rows.length - nSa;
        v.name = mk === 'us' ? 'US market · USD' : mk === 'all' ? 'Saudi + US' : 'Saudi market · TDWL';
        const side = w.side || 'all'; const minV = w.minV || 0; const q = String(w.q || '').trim().toLowerCase();
        const myOnly = w.my && pins && pins.length;
        const base = T.rows.filter((t) => (mk === 'all' || (mk === 'us' ? isUs(t) : !isUs(t))) && (!myOnly || pins.indexOf(t.sym) >= 0));
        const sar = (t) => (isUs(t) && mk === 'all' ? t.val * 3.75 : t.val);
        const rows = base.filter((t) => (side === 'all' || t.side.toLowerCase() === side) && t.val >= minV && (!q || (t.sym + ' ' + t.name).toLowerCase().indexOf(q) >= 0) && (!w.minQ || t.qty >= w.minQ) && (!w.minVal || t.val >= w.minVal) && (!w.pxLo || t.price >= w.pxLo) && (!w.pxHi || t.price <= w.pxHi) && (!w.tickF || (w.tickF === 'up' ? t.tick > 0 : w.tickF === 'dn' ? t.tick < 0 : t.tick === 0)));   // __stsCond: conditions
        const buyV = base.filter((t) => t.side === 'Buy').reduce((a, t) => a + sar(t), 0); const sellV = base.filter((t) => t.side === 'Sell').reduce((a, t) => a + sar(t), 0);
        const bySym = {}; base.forEach((t) => { bySym[t.sym] = bySym[t.sym] || { sym: t.sym, name: t.name, v: 0, n: 0, b: 0 }; bySym[t.sym].v += t.val; bySym[t.sym].n += 1; if (t.side === 'Buy') { bySym[t.sym].b += t.val; } });
        const top = Object.keys(bySym).map((k) => bySym[k]).sort((a, b) => b.v - a.v).slice(0, 6);
        const topMax = Math.max(1, ...top.map((x) => x.v));
        const big = mk === 'us' ? 100000 : 500000; const BG = this.__tdBadge(T.mode, !!st.tdPause); const cur = mk === 'us' ? ' USD' : mk === 'all' ? ' SAR*' : ' SAR';
        Object.assign(v, {
          hasBadge: true, badge: BG[0], badgeBg: BG[1],
          mMks: [['sa', 'Saudi · TDWL', nSa], ['us', 'US · USD', nUs], ['all', 'All', T.rows.length]].map((m) => ({ label: m[1] + ' ' + m[2], cls: 'td-chip' + (mk === m[0] ? ' on' : ''), pick: () => this.patchWin(w.id, { mk: m[0] }) })),
          mStats: [['Trades', String(base.length), 'var(--ink)'], ['Value' + cur, short(buyV + sellV), 'var(--ink)'], ['Buy value', short(buyV), 'var(--up)'], ['Sell value', short(sellV), 'var(--dn)']].map((x) => ({ label: x[0], value: x[1], color: x[2] })),
          mBuyW: pct(buyV, buyV + sellV), mSellW: pct(sellV, buyV + sellV), mBuyTxt: 'BUY ' + pct(buyV, buyV + sellV), mSellTxt: 'SELL ' + pct(sellV, buyV + sellV),
          mQ: w.q || '', onMq: (e) => this.patchWin(w.id, { q: e.target.value }),
          mSides: [['all', 'All'], ['buy', 'Buy'], ['sell', 'Sell']].map((s) => ({ label: s[1], cls: 'td-chip' + (side === s[0] ? ' on' : ''), pick: () => this.patchWin(w.id, { side: s[0] }) })),
          mMins: [[0, 'Any value'], [100000, '≥ 100K'], [1000000, '≥ 1M']].map((s) => ({ label: s[1], cls: 'td-chip' + (minV === s[0] ? ' on' : ''), pick: () => this.patchWin(w.id, { minV: s[0] }) })),
          mMyCls: 'td-chip' + (w.my ? ' on' : ''), mMy: () => this.patchWin(w.id, { my: !w.my }),
          mPauseTxt: st.tdPause ? '▶ Resume' : '❚❚ Pause', mPause: () => this.setState({ tdPause: !st.tdPause }), mCanPause: T.mode !== 'none',
          mLims: [[200, '200'], [1000, '1,000'], [5000, '5,000'], [0, 'All']].map((s) => ({ label: s[1], cls: 'td-chip' + ((w.lim == null ? 200 : w.lim) === s[0] ? ' on' : ''), pick: () => this.patchWin(w.id, { lim: s[0] }) })),
          mRows: rows.slice(0, (w.lim == null ? 200 : w.lim) || rows.length).map((t, k) => {
            const c = t.prev ? ((t.price - t.prev) / t.prev) * 100 : 0; const isBig = t.val >= big;
            return {
              time: t.t, sym: t.sym, name: t.name, price: num(t.price, 2), pct: sgn(c, 2, '%'), pctInk: c > 0 ? 'var(--up)' : c < 0 ? 'var(--dn)' : 'var(--ink2)', qty: num(t.qty, 0), val: short(t.val) + (isUs(t) ? ' $' : ''),
              side: t.side === '—' ? '—' : t.side.toUpperCase(), sideCls: 'td-side ' + (t.side === 'Buy' ? 'b' : t.side === 'Sell' ? 's' : 'n'),
              tick: t.tick > 0 ? '▲' : t.tick < 0 ? '▼' : '•', tickInk: t.tick > 0 ? 'var(--up)' : t.tick < 0 ? 'var(--dn)' : 'var(--dim)',
              cls: 'td-row' + (isBig ? ' big' : '') + (sel === t.sym ? ' sel' : ''), pick: () => this.setState({ sel: t.sym }), open: () => this.openWin('ts', t.sym)
            };
          }),
          mEmpty: rows.length === 0, mEmptyText: T.mode === 'none' ? 'Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.' : T.rows.length && base.length ? 'No trades match these filters' : T.mode === 'api' && mk !== 'us' ? 'Waiting for the next trade from the DFN Client API stream.' : mk === 'us' ? 'No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.' : 'Waiting for the first trades — a print appears each time a symbol\'s volume changes between two updates.',
          mTop: top.map((x) => ({ sym: x.sym, name: x.name, v: short(x.v), n: x.n + ' tr', w: pct(x.v, topMax), bw: pct(x.b, x.v), pick: () => this.setState({ sel: x.sym }) })),
          mCount: rows.length + ' of ' + base.length + ' prints' + ((w.lim == null ? 200 : w.lim) && rows.length > (w.lim == null ? 200 : w.lim) ? ' · newest ' + (w.lim == null ? 200 : w.lim) + ' shown' : ' · all shown') + ' · kept since ' + (base.length ? base[base.length - 1].t : '—'),
          mNote: T.mode === 'none' ? 'No live feed connected · real trades only, nothing is simulated.' : (T.mode === 'api' ? 'Real trades from the DFN Client API stream' : 'From your Excel / DFN feed: each print is the volume added between two updates, at the new last price') + (mk === 'all' ? ' · * US values converted to SAR at 3.75' : '') + '.'
        });
      }
      const apiTs = w.type === 'ts' && !!this.__apiTsLive && this.__apiTsLive(v.sym);
      if (w.type === 'ts' && !apiTs && v.tEmpty) {
        Object.assign(v, { tConnect: true, connectApi: () => this.__apiOpen(), tEmptyText: 'Time and Sales shows every trade from the DFN Client API. Connect to see live trades for ' + v.sym + '.', tSub: 'Offline sample: 1030 Saudi Investment Bank (enter 1030 in the title bar).' });
      }
      if (w.type === 'ts' && (v.tEmpty || apiTs)) {
        // live trades for this symbol (DFN Client API), or the market tape for symbols without a recorded sample
        const T = this.__tdTape();
        const r = all.find((q) => q[0] === v.sym);
        const mine = apiTs ? this.__apiTsRows(v.sym, T) : T.rows.filter((t) => t.sym === v.sym);
        if (apiTs && !mine.length) { Object.assign(v, this.__apiTsWait(v.sym)); }
        if (r && mine.length) {
          const side = w.side || 'all'; const bigQ = w.big || 1000;
          const shown = mine.filter((t) => (side === 'all' || t.side.toLowerCase() === side) && (!w.minQ || t.qty >= w.minQ) && (!w.minVal || t.val >= w.minVal) && (!w.pxLo || t.price >= w.pxLo) && (!w.pxHi || t.price <= w.pxHi) && (!w.tickF || (w.tickF === 'up' ? t.tick > 0 : w.tickF === 'dn' ? t.tick < 0 : t.tick === 0)));
          const buyV = mine.filter((t) => t.side === 'Buy').reduce((a, t) => a + t.qty, 0); const sellV = mine.filter((t) => t.side === 'Sell').reduce((a, t) => a + t.qty, 0);
          const vw = mine.reduce((a, t) => a + t.val, 0) / Math.max(1, mine.reduce((a, t) => a + t.qty, 0));
          Object.assign(v, {
            tEmpty: false, tHas: true, hasBadge: true, badge: this.__tdBadge(T.mode, !!st.tdPause)[0], badgeBg: this.__tdBadge(T.mode, !!st.tdPause)[1],
            tStats: [['OPEN', r[13] ? num(r[13], 2) : '—', 'var(--ink)'], ['HIGH', r[14] ? num(r[14], 2) : '—', 'var(--up)'], ['LOW', r[15] ? num(r[15], 2) : '—', 'var(--dn)'], ['PREV', r[16] ? num(r[16], 2) : '—', 'var(--ink2)'],
              ['LAST', num(r[3], 2), 'var(--acc)'], ['VOLUME', short(r[10]), 'var(--ink)'], ['TURNOVER', short(r[11]), 'var(--ink)'], ['VWAP*', num(vw, 3), 'var(--ink)']].map((s) => ({ label: s[0], value: s[1], color: s[2] })),
            buyW: pct(buyV, buyV + sellV), sellW: pct(sellV, buyV + sellV), buyTxt: 'BUY ' + num(buyV, 0), sellTxt: 'SELL ' + num(sellV, 0),
            tCount: shown.length + ' of ' + mine.length + ' prints shown',
            tLims: [[300, '300'], [1000, '1,000'], [0, 'All']].map((s) => ({ label: s[1], cls: 'td-chip' + ((w.lim == null ? 300 : w.lim) === s[0] ? ' on' : ''), pick: () => this.patchWin(w.id, { lim: s[0] }) })),
            tRows: shown.slice(0, (w.lim == null ? 300 : w.lim) || shown.length).map((t, k) => {
              const c = t.price - r[16]; const isBig = t.qty >= bigQ;
              return { time: t.t, price: num(t.price, 2), qty: num(t.qty, 0), chg: sgn(c, 2), pc: sgn((c / r[16]) * 100, 2), splits: t.splits == null ? '—' : String(t.splits), tov: num(t.val, 2), tick: t.tick > 0 ? '▲' : t.tick < 0 ? '▼' : '=',
                tickInk: t.tick > 0 ? 'var(--up)' : t.tick < 0 ? 'var(--dn)' : 'var(--blue)', sideTxt: t.side, sideInk: t.side === 'Buy' ? 'var(--up)' : 'var(--dn)',
                bg: isBig ? 'var(--sel)' : t.side === 'Sell' ? 'var(--askbg)' : (k % 2 ? 'var(--zebra)' : 'var(--bg)'), mark: isBig ? 'var(--acc)' : 'transparent', wt: isBig ? '700' : '500' };
            }),
            tConnect: false, tSub: '', tCount: shown.length + ' of ' + mine.length + (apiTs ? ' trades' : ' prints') + ((w.lim == null ? 300 : w.lim) && shown.length > (w.lim == null ? 300 : w.lim) ? ' · newest ' + (w.lim == null ? 300 : w.lim) + ' shown' : ' · all shown'),
            tNote: apiTs ? 'Live trades from the DFN Client API' + (window.__stsApi.connAt ? ' · since ' + window.__stsApi.connAt : '') + ' · * VWAP of the trades listed' : (T.mode === 'api' ? 'Prints derived from DFN Client API updates' : 'Prints derived from Excel feed updates') + ' · * VWAP of the prints listed'
          });
        }
      }
    });
    W.list.forEach((v) => {
      (v.tRows || []).forEach((t) => { t.chgInk = /^\+/.test(t.chg) ? 'var(--up)' : /^−/.test(t.chg) ? 'var(--dn)' : 'var(--ink2)'; t.sideCls = 'td-side ' + (t.sideTxt === 'Buy' ? 'b' : t.sideTxt === 'Sell' ? 's' : 'n'); t.sideUp = String(t.sideTxt || '').toUpperCase(); t.cls = 'td-row' + (t.wt === '700' ? ' big' : ''); });
      if (v.isDbp) { (v.dRows || []).forEach((d, k) => { d.cls = 'td-drow' + (k === 0 ? ' best' : ''); }); }
      if (v.isDq) { v.cNetBig = v.cNet; v.cTiles = v.cRows; }
    });
    this.__tdPulse();
    // depth windows: say where the data comes from
    const Fd = window.__stsFeed; const feedOn = !!(Fd && Fd.rows && Fd.rows.length);
    W.list.forEach((v, i) => {
      const w = wins[i]; if (!w) { return; }
      const live = (w.type === 'dbp' ? S.dbp : S.dbo)[v.sym];
      if (w.type === 'dbp') { if (live && live.live) { v.note = 'LIVE DEPTH FROM YOUR FEED · ' + live.levels.length + ' LEVELS'; v.src = live.date; } else if (feedOn) { v.note = 'LIVE BEST LEVEL · FOR FULL DEPTH ADD THE DEPTH BY PRICE CELLS (MT' + v.sym + '.TDWL~1) TO YOUR LINK TO EXCEL WORKBOOK'; } }
      if (w.type === 'dbo' && !(live && live.live) && feedOn) { v.oEmptyText = 'Order-by-order depth for ' + v.sym + ' is not in your live feed. Add the Depth by Order cells (MT' + v.sym + '.TDWL~2) to your PRO 12 Link to Excel workbook.'; }
      if (w.type === 'dbo' && live && live.live) { v.src = live.date; }
      if ((w.type === 'dbp' || w.type === 'dbo') && this.__apiDepthSub && window.__stsApi && window.__stsApi.mbeAuth) { this.__apiDepthSub(v.sym, w.type === 'dbp' ? 'price' : 'order'); }
      if (w.type === 'ts' && this.__apiTsSub && window.__stsApi && window.__stsApi.token) { this.__apiTsSub(v.sym); }
      const apiOn = !!(window.__stsApi && window.__stsApi.token);
      if (apiOn && w.type === 'dbp' && !(live && live.live)) { v.note = 'LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API'; }
      if (apiOn && w.type === 'dbo' && !(live && live.live)) { v.oEmptyText = 'Waiting for depth by order for ' + v.sym + ' from the DFN Client API.'; }
    });
    W.dock.forEach((d, i) => { const w = wins[i]; if (w && w.type === 'mts') { d.label = 'Market Time & Sales'; } });
    W.list.forEach((v, i) => { const w = wins[i]; if (w && w.type === 'mts') { v.exportW = () => this.__tdExportTape(); } });
    W.opens = W.opens.concat([{ label: 'MARKET T&S', pick: () => this.openWin('mts', W.selSym) }]);
    { const off = this.__fnOff(); const L = { 'PRO CHART': 'chart', 'DEPTH BY PRICE': 'dbp', 'DEPTH BY ORDER': 'dbo', 'TIME & SALES': 'ts', 'DETAIL QUOTE': 'dq', 'ORDER TICKET': 'tk', 'MARKET T&S': 'mts' }; W.opens = W.opens.filter((o) => !off[L[o.label]]); }
    return W;
  }

  __windowVals0(all, sel, pins) {
    const st = this.state || {};
    const S = this.winSamples();
    const wins = this.getWins();
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, suf) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (suf || '');
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, (a / b) * 100)) : 0).toFixed(1) + '%';
    const top = wins.reduce((m, w) => Math.max(m, w.z || 0), 0);
    const linkCol = { lk0: '#1463FF', lkB: '#1463FF', lkG: '#00A85A', lkO: '#F08A00', lkP: '#8B5CF6' }[st.cmLink || 'lk0'];
    const titles = { dbp: 'Depth by Price', dbo: 'Depth by Order', ts: 'Time and Sales', dq: 'Detail Quote', tk: 'Order Ticket', pc: 'Pro Chart' };
    const icons = {
      dbp: 'M4 6h8M4 10h12M4 14h16M4 18h6', dbo: 'M4 6h3M10 6h10M4 12h3M10 12h7M4 18h3M10 18h4',
      ts: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', dq: 'M4 6h16M4 12h10M4 18h7', tk: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
      pc: 'M7 4v16M5 8h4v7H5zM17 3v14M15 6h4v6h-4zM12 9v11M10 12h4v5h-4z'
    };
    const wq = st.wq || null;   // the window whose title-bar symbol search is in use: { id, q, i }
    let narrow = false; try { narrow = (window.innerWidth || 1822) < 760; } catch (err) { narrow = false; }
    if (!this.__rszEv) { this.__rszEv = true; window.addEventListener('resize', () => { if (this.__renderSoon) { this.__renderSoon(); } }); }   // re-lay the windows when the screen size changes
    const info = (sym) => {
      const r = all.find((q) => q[0] === sym);
      const feedOn = !!(window.__stsFeed && window.__stsFeed.rows && window.__stsFeed.rows.length);
      const dq = feedOn ? null : S.dq[sym]; const ts = S.ts[sym]; const nm = S.names[sym];
      if (dq) {
        return { sym: sym, short: nm[0], long: nm[1], last: dq.last, chg: dq.chg, pct: dq.pct, bid: dq.bid, bidQ: dq.bidQ, offer: dq.offer, offerQ: dq.offerQ, src: dq.date, dq: dq };
      }
      if (r) {
        const longs = { '1020': 'Bank Aljazira' };
        return { sym: sym, short: r[1], long: (nm && nm[1]) || longs[sym] || r[1], last: r[3], chg: r[5], pct: r[4], bid: r[7], bidQ: r[6], offer: r[8], offerQ: r[9], src: feedOn ? 'EXCEL · ' + ((window.__stsFeed.meta || {}).loadedAt || '') : '08-Oct-2026 · 10:59', r: r };
      }
      if (ts) {
        return { sym: sym, short: nm[0], long: nm[1], last: ts.last, chg: ts.last - ts.prev, pct: ((ts.last - ts.prev) / ts.prev) * 100, bid: null, offer: null, src: ts.date };
      }
      return null;
    };
    const known = all.map((q) => q[0]).concat(Object.keys(S.names));

    const list = wins.map((w) => {
      const sym = w.link ? (sel || w.sym) : w.sym;
      const apiOn0 = !!(window.__stsApi && window.__stsApi.token);
      let I = info(sym) || (apiOn0 ? null : info(w.sym)) || { sym: sym, short: '?', long: apiOn0 ? 'Waiting for data' : 'Unknown symbol', last: 0, chg: 0, pct: 0, src: '' };
      const active = (w.z || 0) === top;
      // title-bar symbol search: type a code or company name, pick with ↑ ↓ Enter or the mouse
      const mine = !!(wq && wq.id === w.id && wq.q != null && String(wq.q).trim()) && w.type !== 'mts';
      const found = mine ? this.__symFind(wq.q, all) : [];
      const hi = mine ? Math.min(found.length - 1, Math.max(0, wq.i || 0)) : 0;
      // leave the box first: the page never rewrites the value of a focused input, so it would keep showing the typed text
      const pickSym = (s) => {
        try { const a = document.activeElement; if (a && a.classList && a.classList.contains('td-sym')) { a.blur(); } } catch (err) { /* ignore */ }
        this.setState({ wins: this.getWins().map((x) => (x.id === w.id ? Object.assign({}, x, { sym: s, link: false }) : x)), wq: null });
      };
      const v = {
        id: w.id, sym: I.sym, name: I.long, title: titles[w.type], ic: icons[w.type],
        symVal: wq && wq.id === w.id && wq.q != null ? wq.q : I.sym,
        symFocus: (e) => { if (w.type === 'mts') { return; } this.setState({ wq: { id: w.id, q: null, i: 0 } }); try { e.target.select(); } catch (err) { /* ignore */ } },
        symInput: (e) => { if (w.type === 'mts') { return; } this.setState({ wq: { id: w.id, q: String(e.target.value || ''), i: 0 } }); },
        symBlur: () => { setTimeout(() => { const q = (this.state || {}).wq; if (q && q.id === w.id) { this.setState({ wq: null }); } }, 150); },
        sugOn: mine, sugOnTxt: mine ? 'true' : 'false',
        sug: found.map((s, k) => ({ sym: s.sym, name: s.name, ex: s.ex, cls: k === hi ? 'on' : '', on: k === hi ? 'true' : 'false', pick: (e) => { if (e && e.preventDefault) { e.preventDefault(); } pickSym(s.sym); } })),
        sugNone: mine && !found.length, sugNoneText: mine ? 'No symbol matches “' + String(wq.q).trim() + '”' + (apiOn0 ? ' · a 4-digit code and Enter opens it anyway' : '') : '',
        // on a phone-sized screen every window fills the work area (the window bar switches between them)
        left: w.max || narrow ? '6px' : w.x + 'px', top: w.max || narrow ? '112px' : w.y + 'px',
        width: w.max || narrow ? 'auto' : w.w + 'px', height: w.max || narrow ? 'auto' : w.h + 'px',
        right: w.max || narrow ? '6px' : 'auto', bottom: w.max || narrow ? '58px' : 'auto',
        z: String(w.z || 1), shown: !w.min,
        // item 33 / 18: each window has its own font size (set from its settings icon; saved with the window)
        fontSize: (w.fs || 12) + 'px',
        settings: () => this.winSettings(w.id),
        noDrag: (e) => { if (e && e.stopPropagation) { e.stopPropagation(); } },
        barBg: active ? 'var(--acc)' : 'var(--panel)', barInk: active ? 'var(--onacc)' : 'var(--ink)',
        barMute: active ? 'var(--onacc)' : 'var(--mute)', border: active ? 'var(--acc)' : 'var(--line3)',
        linkColor: w.link ? linkCol : 'transparent', linkOn: w.link, linkTip: w.link ? 'Linked to Market Watch selection · click to unlink' : 'Link to Market Watch selection',
        linkOp: w.link ? '1' : '0.55',
        lastTxt: num(I.last, 2), chgTxt: sgn(I.chg, 2), pctTxt: sgn(I.pct, 2, '%'), color: tone(I.chg),
        src: I.src ? 'DATA ' + I.src : '',
        drag: (e) => this.startWinDrag(e, w.id, 'move'),
        resize: (e) => this.startWinDrag(e, w.id, 'size'),
        close: () => this.setState({ wins: this.getWins().filter((x) => x.id !== w.id) }),
        minimize: () => this.patchWin(w.id, { min: true }),
        maximize: () => this.patchWin(w.id, { max: !w.max, z: top + 1 }),
        toggleLink: () => this.patchWin(w.id, { link: !w.link, sym: w.link ? sel || w.sym : w.sym }),
        exportW: () => this.openXport({ tab: 'export', src: w.id, fname: null }),
        popout: () => this.flash('Pop-out: ' + titles[w.type] + ' ' + I.sym + ' would open as its own window (e.g. second monitor)'),
        symKey: (e) => {
          if (w.type === 'mts') { return; }
          const k = e.key;
          if (k === 'ArrowDown' || k === 'ArrowUp') {
            e.preventDefault(); e.stopPropagation();
            if (found.length) { this.setState({ wq: Object.assign({}, wq, { i: (hi + (k === 'ArrowDown' ? 1 : -1) + found.length) % found.length }) }); }
            return;
          }
          if (k === 'Escape') { e.stopPropagation(); try { e.target.blur(); } catch (err) { /* ignore */ } this.setState({ wq: null }); return; }
          if (k !== 'Enter') { return; }
          e.preventDefault(); e.stopPropagation();
          if (found.length) { pickSym(found[hi].sym); return; }
          const val = String(e.target.value || '').trim().toUpperCase();
          if (!val || val === I.sym) { try { e.target.blur(); } catch (err) { /* ignore */ } this.setState({ wq: null }); return; }
          if (known.indexOf(val) >= 0 || (window.__stsApi && window.__stsApi.token && /^[0-9]{4}$/.test(val))) { pickSym(val); } else { this.flash('No symbol matches ' + val); }
        },
        qNoneText: apiOn0 ? 'Waiting for quote data for ' + sym + ' from the DFN Client API.' : 'No quote data for this symbol in the sample.',
        isDbp: w.type === 'dbp', isDbo: w.type === 'dbo', isTs: w.type === 'ts', isDq: w.type === 'dq', isTk: w.type === 'tk', isPc: w.type === 'pc'
      };
      if (w.type === 'pc') { Object.assign(v, this.__pcVals(w, I.sym)); v.exportW = () => this.__pcExport(w, I.sym); }
      const ticket = (side, price, q) => this.openWin('tk', I.sym, Object.assign({ side: side, price: price != null ? Number(price.toFixed(2)) : null, qty: 100, q: null }, q ? { q: q } : {}));

      if (w.type === 'dbp') {
        const smp = S.dbp[I.sym];
        let levels = smp ? smp.levels : [];
        if (!smp && I.r) {
          levels = [[null, I.r[6], I.r[7], I.r[8], I.r[9], null]];
          if (I.sym === '1020') { levels.push([null, 14110, 11.47, 11.50, 6007, null]); }
        }
        const cum = !!w.cum;
        let cb = 0; let co = 0;
        const rows = levels.map((l) => { cb += l[1]; co += l[4]; return { l: l, cb: cb, co: co }; });
        const maxQ = Math.max(1, ...rows.map((x) => (cum ? Math.max(x.cb, x.co) : Math.max(x.l[1], x.l[4]))));
        const totB = smp ? smp.totBid : cb; const totO = smp ? smp.totOff : co;
        const b0 = levels[0];
        Object.assign(v, {
          dRows: rows.map((x, i) => ({
            bs: x.l[0] == null || !x.l[2] ? '' : String(x.l[0]), bq: x.l[2] ? num(cum ? x.cb : x.l[1], 0) : '', bid: x.l[2] ? num(x.l[2], 2) : '',
            offer: x.l[3] ? num(x.l[3], 2) : '', oq: x.l[3] ? num(cum ? x.co : x.l[4], 0) : '', os: x.l[5] == null || !x.l[3] ? '' : String(x.l[5]),
            bw: pct(cum ? x.cb : x.l[1], maxQ), ow: pct(cum ? x.co : x.l[4], maxQ),
            bg: i % 2 ? 'var(--zebra)' : 'var(--bg)',
            hitBid: () => ticket('sell', x.l[2], smp ? { bid: b0[2], bidQ: b0[1], offer: b0[3], offerQ: b0[4], src: smp.date } : null), hitOffer: () => ticket('buy', x.l[3], smp ? { bid: b0[2], bidQ: b0[1], offer: b0[3], offerQ: b0[4], src: smp.date } : null)
          })),
          spread: b0 ? num(b0[3] - b0[2], 2) + ' · ' + num(((b0[3] - b0[2]) / ((b0[3] + b0[2]) / 2)) * 100, 2) + '%' : '—',
          mid: b0 ? num((b0[3] + b0[2]) / 2, 3) : '—',
          totB: num(totB, 0), totO: num(totO, 0), ratio: totO ? num(totB / totO, 2) : '—',
          bShare: pct(totB, totB + totO), oShare: pct(totO, totB + totO),
          cumBg: cum ? 'var(--acc)' : 'transparent', cumInk: cum ? 'var(--onacc)' : 'var(--ink2)',
          toggleCum: () => this.patchWin(w.id, { cum: !cum }),
          src: smp ? 'DATA ' + smp.date : v.src, lastTxt: smp && !I.dq ? '' : v.lastTxt,
          note: smp ? 'TOTALS INCLUDE LEVELS BEYOND THE 5 SHOWN' : 'SAMPLE DATA HAS ONLY THE BEST LEVEL FOR ' + I.sym + ' · FULL DEPTH SAMPLE: 1111',
          dEmpty: levels.length === 0
        });
      }

      if (w.type === 'dbo') {
        const smp = S.dbo[I.sym];
        const rows = smp ? smp.rows : [];
        const maxQ = Math.max(1, ...rows.map((x) => Math.max(x[0], x[3])));
        const bestB = rows.length ? rows[0][1] : 0; const bestO = rows.length ? rows[0][2] : 0;
        const atB = rows.filter((x) => x[1] === bestB); const atO = rows.filter((x) => x[2] === bestO);
        let pb = null; let po = null; let bandB = 0; let bandO = 0;
        Object.assign(v, {
          oRows: rows.map((x, i) => {
            const nb = pb !== null && x[1] !== pb; const no = po !== null && x[2] !== po;
            if (nb) { bandB += 1; } if (no) { bandO += 1; }
            pb = x[1]; po = x[2];
            return {
              n: String(i + 1), bq: x[1] ? num(x[0], 0) : '', bid: x[1] ? num(x[1], 2) : '', offer: x[2] ? num(x[2], 2) : '', oq: x[2] ? num(x[3], 0) : '',
              bw: pct(x[0], maxQ), ow: pct(x[3], maxQ),
              bTop: nb ? '2px solid var(--line3)' : '1px solid var(--rule)', oTop: no ? '2px solid var(--line3)' : '1px solid var(--rule)',
              bBg: bandB % 2 ? 'var(--zebra)' : 'var(--bg)', oBg: bandO % 2 ? 'var(--zebra)' : 'var(--bg)',
              hitBid: () => ticket('sell', x[1], { bid: bestB, bidQ: atB.reduce((t, y) => t + y[0], 0), offer: bestO, offerQ: atO.reduce((t, y) => t + y[3], 0), src: smp.date }), hitOffer: () => ticket('buy', x[2], { bid: bestB, bidQ: atB.reduce((t, y) => t + y[0], 0), offer: bestO, offerQ: atO.reduce((t, y) => t + y[3], 0), src: smp.date })
            };
          }),
          bestB: rows.length ? num(bestB, 2) + ' · ' + atB.length + ' ORD · ' + num(atB.reduce((t, x) => t + x[0], 0), 0) : '—',
          bestO: rows.length ? num(bestO, 2) + ' · ' + atO.length + ' ORD · ' + num(atO.reduce((t, x) => t + x[3], 0), 0) : '—',
          oEmpty: rows.length === 0,
          src: smp ? 'DATA ' + smp.date : v.src, lastTxt: smp && !I.dq ? '' : v.lastTxt,
          oEmptyText: 'Order-by-order depth is not in the sample data for ' + I.sym + '. Sample available: 1201 Takween (enter 1201 in the title bar).'
        });
      }

      if (w.type === 'ts') {
        const smp = S.ts[I.sym];
        const side = w.side || 'all'; const big = w.big || 1000;
        const rows = smp ? smp.rows : [];
        const shown = rows.filter((x) => side === 'all' || x[5].toLowerCase() === side);
        const buyV = rows.filter((x) => x[5] === 'Buy').reduce((t, x) => t + x[2], 0);
        const sellV = rows.filter((x) => x[5] === 'Sell').reduce((t, x) => t + x[2], 0);
        const vw = rows.length ? rows.reduce((t, x) => t + x[1] * x[2], 0) / rows.reduce((t, x) => t + x[2], 0) : 0;
        Object.assign(v, {
          tStats: smp ? [['OPEN', num(smp.open, 2), 'var(--ink)'], ['HIGH', num(smp.high, 2), 'var(--up)'], ['LOW', num(smp.low, 2), 'var(--dn)'], ['CLOSE', '--', 'var(--ink2)'],
            ['LAST', num(smp.last, 2), 'var(--acc)'], ['PREV', num(smp.prev, 2), 'var(--ink2)'], ['VOLUME', num(smp.vol, 0), 'var(--acc)'], ['VWAP*', num(vw, 3), 'var(--ink)']].map((s) => ({ label: s[0], value: s[1], color: s[2] })) : [],
          buyW: pct(buyV, buyV + sellV), sellW: pct(sellV, buyV + sellV),
          buyTxt: 'BUY ' + num(buyV, 0), sellTxt: 'SELL ' + num(sellV, 0),
          sides: [['all', 'ALL'], ['buy', 'BUY'], ['sell', 'SELL']].map((s) => ({ label: s[1], bg: side === s[0] ? 'var(--acc)' : 'transparent', ink: side === s[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => this.patchWin(w.id, { side: s[0] }) })),
          bigs: [100, 1000, 3000].map((b) => ({ label: '≥ ' + num(b, 0), bg: big === b ? 'var(--chip)' : 'transparent', ink: big === b ? 'var(--acc)' : 'var(--ink2)', pick: () => this.patchWin(w.id, { big: b }) })),
          tCount: shown.length + ' of ' + rows.length + ' trades shown',
          tRows: shown.map((x, i) => {
            const c = x[1] - smp.prev; const isBig = x[2] >= big;
            return {
              time: x[0], price: num(x[1], 2), qty: num(x[2], 0), chg: sgn(c, 2), pc: sgn((c / smp.prev) * 100, 2),
              splits: String(x[3]), tov: num(x[1] * x[2], 2), tick: x[4],
              tickInk: x[4] === '▲' ? 'var(--up)' : x[4] === '▼' ? 'var(--dn)' : 'var(--blue)',
              sideTxt: x[5], sideInk: x[5] === 'Buy' ? 'var(--up)' : 'var(--dn)',
              bg: isBig ? 'var(--sel)' : x[5] === 'Sell' ? 'var(--askbg)' : (i % 2 ? 'var(--zebra)' : 'var(--bg)'),
              mark: isBig ? 'var(--acc)' : 'transparent', wt: isBig ? '700' : '500'
            };
          }),
          tEmpty: !smp, tHas: !!smp,
          tEmptyText: 'Trade-by-trade history is not in the sample data for ' + I.sym + '. Sample available: 1030 Saudi Investment Bank (enter 1030 in the title bar).',
          tNote: '* VWAP of the trades listed · ' + (smp ? smp.date : '')
        });
      }

      if (w.type === 'dq') {
        const d = I.dq; const r = I.r;
        const q = d || (r ? {
          last: r[3], chg: r[5], pct: r[4], lastQty: null, bid: r[7], bidQ: r[6], offer: r[8], offerQ: r[9], vol: r[10], tov: r[11], trades: null,
          open: r[13], high: r[14], low: r[15], close: 0, vwap: r[10] ? r[11] / r[10] : 0, prev: r[16], rng: r[19], min: null, max: null,
          net: r[17], cmap: r[12], cinT: r[20], coutT: r[11] - r[20], cinV: r[21], coutV: r[10] - r[21], cinN: null, coutN: null, m1: null, ytd: null
        } : null);
        const tab = w.tab || 'quote';
        const dash = (x, dd) => (x == null ? '—' : num(x, dd));
        Object.assign(v, {
          tabs: [['quote', 'QUOTE'], ['cash', 'CASH FLOW'], ['perf', 'PERFORMANCE']].map((t) => ({ label: t[1], ink: tab === t[0] ? 'var(--acc)' : 'var(--mute)', line: tab === t[0] ? 'var(--acc)' : 'transparent', pick: () => this.patchWin(w.id, { tab: t[0] }) })),
          qTab: tab === 'quote' && !!q, cTab: tab === 'cash' && !!q, pTab: tab === 'perf' && !!q, qNone: !q,
          tickGlyph: I.chg > 0 ? '▲' : I.chg < 0 ? '▼' : '=',
          chipBg: I.chg > 0 ? 'var(--up)' : I.chg < 0 ? 'var(--dn)' : 'var(--ink2)'
        });
        if (q) {
          const bidShare = q.bidQ + q.offerQ ? (q.bidQ / (q.bidQ + q.offerQ)) * 100 : 50;
          const lo = q.min != null ? q.min : q.low; const hi = q.max != null ? q.max : q.high;
          Object.assign(v, {
            qBid: dash(q.bid, 2), qBidQ: dash(q.bidQ, 0), qOffer: dash(q.offer, 2), qOfferQ: dash(q.offerQ, 0),
            qBidW: bidShare.toFixed(1) + '%', qOffW: (100 - bidShare).toFixed(1) + '%',
            qRows: [
              ['Last traded', num(q.last, 2), 'Last qty', dash(q.lastQty, 0)], ['Volume', num(q.vol, 0), 'Turnover', num(q.tov, 2)],
              ['Trades', dash(q.trades, 0), 'Last trade', d ? d.lt : '10:59'], ['Open', num(q.open, 2), 'High', num(q.high, 2)],
              ['Low', num(q.low, 2), 'Close', num(q.close, 2)], ['VWAP', num(q.vwap, 2), 'Prev. close', num(q.prev, 2)],
              ['Range %', num(q.rng, 2), 'Min – Max', q.min != null ? num(q.min, 2) + ' – ' + num(q.max, 2) : '—']
            ].map((x, i) => ({ l1: x[0], v1: x[1], l2: x[2], v2: x[3], bg: i % 2 ? 'var(--zebra)' : 'var(--bg)', c1: x[0] === 'High' ? 'var(--up)' : 'var(--ink)', c2: x[2] === 'High' ? 'var(--up)' : 'var(--ink)' })),
            dayLo: num(q.low, 2), dayHi: num(q.high, 2), dayPos: pct(q.last - q.low, q.high - q.low || 1), dayPrev: pct(Math.min(Math.max(q.prev, q.low), q.high) - q.low, q.high - q.low || 1),
            limLo: q.min != null ? num(q.min, 2) : '—', limHi: q.max != null ? num(q.max, 2) : '—', limPos: pct(q.last - lo, hi - lo || 1), hasLim: q.min != null,
            cNet: sgn(q.net, 2), cNetInk: tone(q.net), cMap: num(q.cmap, 2) + '%',
            cInW: pct(q.cinT, q.cinT + q.coutT), cOutW: pct(q.coutT, q.cinT + q.coutT),
            cRows: [['Turnover', num(q.cinT, 2), num(q.coutT, 2)], ['Volume', num(q.cinV, 0), num(q.coutV, 0)], ['Trades', dash(q.cinN, 0), dash(q.coutN, 0)]].map((x) => ({ l: x[0], a: x[1], b: x[2] })),
            pRows: [['1 week', null], ['1 month', q.m1], ['3 months', null], ['YTD', q.ytd], ['1 year', null]].map((x) => ({ l: x[0], v: x[1] == null ? '—' : sgn(x[1], 2, '%'), ink: x[1] == null ? 'var(--dim)' : tone(x[1]), w: x[1] == null ? '0%' : Math.min(100, Math.abs(x[1]) * 4) + '%', bar: x[1] == null ? 'transparent' : tone(x[1]) })),
            pNote: 'Only 1-month and YTD are in the PRO 12 screenshot; other periods need history data.',
            openDbp: () => this.openWin('dbp', I.sym), openTs: () => this.openWin('ts', I.sym), openDbo: () => this.openWin('dbo', I.sym),
            buy: () => ticket('buy', q.offer), sell: () => ticket('sell', q.bid)
          });
        }
      }

      if (w.type === 'tk') {
        if (w.q) { I = Object.assign({}, I, w.q, { src: w.q.src }); v.src = 'DATA ' + w.q.src; v.lastTxt = ''; }
        const side = w.side === 'sell' ? 'sell' : 'buy';
        const tick = this.tickSize((w.q ? w.q.offer : I.last) || 1);
        const price = w.price != null ? w.price : (side === 'buy' ? (I.offer || I.last) : (I.bid || I.last));
        const qty = w.qty == null ? 100 : w.qty;
        const type = w.otype || 'Limit'; const validity = w.validity || 'Day';
        const value = qty * price;
        const bp = 245310.50;
        const ref = w.q ? (w.q.bid + w.q.offer) / 2 : I.last;
        const dev = ref ? Math.abs(price - ref) / ref * 100 : 0;
        const bad = Math.abs(Math.round(price / tick) * tick - price) > 0.0001;
        const warn = dev > 5 ? 'Price is ' + num(dev, 1) + '% away from ' + (w.q ? 'mid' : 'last') + ' (' + num(ref, 2) + ') — check before sending' : bad ? 'Price is not on the tick size of ' + num(tick, 2) : (side === 'buy' && value > bp ? 'Order value is above buying power' : '');
        const setP = (p) => this.patchWin(w.id, { price: Number(Math.max(tick, p).toFixed(2)) });
        Object.assign(v, {
          sides: [['buy', 'BUY'], ['sell', 'SELL']].map((s) => ({ label: s[1], bg: side === s[0] ? (s[0] === 'buy' ? 'var(--up)' : 'var(--dn)') : 'var(--bg)', ink: side === s[0] ? '#FFFFFF' : 'var(--ink2)', pick: () => this.patchWin(w.id, { side: s[0], price: null }) })),
          kBid: I.bid != null ? num(I.bid, 2) : '—', kOffer: I.offer != null ? num(I.offer, 2) : '—',
          kBidQ: I.bidQ != null ? num(I.bidQ, 0) : '', kOfferQ: I.offerQ != null ? num(I.offerQ, 0) : '',
          useBid: () => { if (I.bid != null) { setP(I.bid); } }, useOffer: () => { if (I.offer != null) { setP(I.offer); } },
          kPrice: price.toFixed(2), kQty: String(qty), kTick: 'TICK ' + num(tick, 2),
          onPrice: (e) => { const p = parseFloat(e.target.value); if (!isNaN(p)) { this.patchWin(w.id, { price: p }); } },
          onQty: (e) => { const n = parseInt(String(e.target.value).replace(/[^0-9]/g, ''), 10); this.patchWin(w.id, { qty: isNaN(n) ? 0 : n }); },
          pUp: () => setP(price + tick), pDn: () => setP(price - tick),
          qtys: [100, 500, 1000, 5000].map((n) => ({ label: num(n, 0), pick: () => this.patchWin(w.id, { qty: n }) })),
          types: ['Limit', 'Market', 'Stop-limit', 'Trailing stop'].map((t) => ({ label: t, bg: type === t ? 'var(--chip)' : 'transparent', ink: type === t ? 'var(--acc)' : 'var(--ink2)', bd: type === t ? 'var(--acc)' : 'var(--line3)', pick: () => this.patchWin(w.id, { otype: t }) })),
          vals: ['Day', 'GTD', 'GTC', 'FAK', 'FOK'].map((t) => ({ label: t, bg: validity === t ? 'var(--chip)' : 'transparent', ink: validity === t ? 'var(--acc)' : 'var(--ink2)', bd: validity === t ? 'var(--acc)' : 'var(--line3)', pick: () => this.patchWin(w.id, { validity: t }) })),
          kValue: num(value, 2), kBp: num(bp, 2), kAfter: num(side === 'buy' ? bp - value : bp + value, 2),
          kWarn: warn, hasWarn: !!warn,
          sendBg: side === 'buy' ? 'var(--up)' : 'var(--dn)',
          sendLabel: (side === 'buy' ? 'BUY ' : 'SELL ') + num(qty, 0) + ' · ' + I.sym + (type === 'Market' ? ' @ MARKET' : ' @ ' + num(price, 2)),
          send: () => this.flash('Prototype — order NOT sent: ' + side.toUpperCase() + ' ' + num(qty, 0) + ' ' + I.sym + ' ' + type + ' ' + (type === 'Market' ? '' : num(price, 2) + ' ') + validity)
        });
      }
      return v;
    });

    const selSym = sel || (all[0] && all[0][0]);
    return {
      list: list,
      dock: wins.map((w) => {
        const I = info(w.link ? (sel || w.sym) : w.sym);
        const active = (w.z || 0) === top && !w.min;
        return {
          label: titles[w.type] + ' · ' + (I ? I.sym : w.sym), dot: w.link ? linkCol : 'var(--line3)',
          ink: w.min ? 'var(--mute)' : 'var(--ink)', bd: active ? 'var(--acc)' : 'var(--line3)', bg: active ? 'var(--sel)' : 'var(--bg)',
          pick: () => this.patchWin(w.id, { min: false, z: top + 1 })
        };
      }),
      hasDock: wins.length > 0,
      selSym: selSym,
      opens: [['pc', 'PRO CHART'], ['dbp', 'DEPTH BY PRICE'], ['dbo', 'DEPTH BY ORDER'], ['ts', 'TIME & SALES'], ['dq', 'DETAIL QUOTE'], ['tk', 'ORDER TICKET']].map((o) => ({ label: o[1], pick: () => this.openWin(o[0], selSym) })),
      layout: () => this.setState({ wins: this.tradingLayout(st.cmW), winSeq: 4 }),
      tile: () => {
        const W = st.cmW || 1822; const open = this.getWins().filter((w) => !w.min);
        const n = open.length; if (!n) { return; }
        const cols = Math.min(n, 3); const rowsN = Math.ceil(n / cols);
        const cw = Math.floor((W - 16) / cols) - 6; const ch = Math.floor(((st.cmH || 900) - 200) / rowsN) - 6;
        const ids = open.map((w) => w.id);
        this.setState({ wins: this.getWins().map((w) => {
          const i = ids.indexOf(w.id); if (i < 0) { return w; }
          return Object.assign({}, w, { max: false, x: 8 + (i % cols) * (cw + 6), y: 112 + Math.floor(i / cols) * (ch + 6), w: cw, h: Math.max(200, ch) });
        }) });
      },
      closeAll: () => this.setState({ wins: [] })
    };
  }

  // ---------- Export (XLSX, CSV, TSV, JSON, XML, HTML, PDF, clipboard) and live link to Excel (RTD / DDE) ----------
  openXport(opts) {
    const cur = (this.state || {}).xp || {};
    this.setState({ xp: Object.assign({ tab: 'export', src: 'view', cols: 'visible', fmt: 'xlsx', header: true, raw: true, bom: true, delim: ',', stamp: true,
      lscope: 'view', fields: ['LAST', 'CHANGE', 'PCT_CHANGE', 'BID', 'ASK', 'VOLUME'], mode: 'gcv', refresh: 'rt', fname: null }, cur, opts || {}, { done: '' }),
      ctx: '', menu: '', card: false });
  }

  xlsxBlob(sheets, opt) {
    // sheets: [{ name, rows: [[cell]], widths: [n] }] cell = string | number | null | { f: formula, v: cached } ; row 0 = bold header
    // opt.names: [[name, formula]] workbook defined names (1.9.7: the GetCellValue LAMBDA of the Excel link workbook)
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
          return '<c r="' + ref + '"' + (c.d === 0 ? ' s="3"' : typeof c.v === 'number' ? ' s="2"' : '') + ' cm="1"><f t="array" ref="' + ref + '">' + esc(c.f) + '</f>' + v + '</c>';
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
    add('xl/workbook.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' + sheets.map((s, i) => '<sheet name="' + esc(s.name.replace(/[\[\]:*?\/\\]/g, ' ').slice(0, 31)) + '" sheetId="' + (i + 1) + '" r:id="rId' + (i + 1) + '"/>').join('') + '</sheets>' + (opt && opt.names && opt.names.length ? '<definedNames>' + opt.names.map((n) => '<definedName name="' + esc(n[0]) + '">' + esc(n[1]) + '</definedName>').join('') + '</definedNames><calcPr calcId="191029" fullCalcOnLoad="1"/>' : '') + '</workbook>');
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

  xportVals(ctx) {
    const st = this.state || {};
    const xp = st.xp;
    if (!xp) { return { open: false }; }
    const { shown, all, pins, sel, groups } = ctx;
    const S = this.winSamples();
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const fmtN = (n, d) => (n < 0 ? '-' : '') + num(n, d);
    const patch = (p) => this.setState({ xp: Object.assign({}, this.state.xp, p) });
    const DATE = '2026-10-08';

    // ----- Market Watch columns -----
    const COLS = [
      ['sym', 'Symbol', 'base', 's', (r) => r[0]], ['name', 'Name', 'base', 's', (r) => r[1]],
      ['last', 'Last', 'price', 2, (r) => r[3]], ['chg', 'Change', 'price', 2, (r) => r[5]], ['pct', '% Change', 'price', 2, (r) => r[4]],
      ['bq', 'Bid Qty', 'book', 0, (r) => r[6]], ['bid', 'Bid', 'book', 2, (r) => r[7]], ['offer', 'Offer', 'book', 2, (r) => r[8]], ['oq', 'Offer Qty', 'book', 0, (r) => r[9]], ['spr', 'Spread %', 'book', 2, (r) => r[18]],
      ['vol', 'Volume', 'act', 0, (r) => r[10]], ['tov', 'Turnover', 'act', 2, (r) => r[11]], ['vwap', 'VWAP', 'act', 3, (r) => (r[10] ? Number((r[11] / r[10]).toFixed(3)) : 0)],
      ['cmap', 'Cash Map %', 'cash', 2, (r) => r[12]], ['net', 'Net Cash', 'cash', 2, (r) => r[17]], ['cin', 'Cash In T/O', 'cash', 2, (r) => r[20]], ['cinv', 'Cash In Vol', 'cash', 0, (r) => r[21]],
      ['open', 'Open', 'sess', 2, (r) => r[13]], ['high', 'High', 'sess', 2, (r) => r[14]], ['low', 'Low', 'sess', 2, (r) => r[15]], ['prev', 'Prev Close', 'sess', 2, (r) => r[16]],
      ['rng', 'Range %', 'rng', 2, (r) => r[19]]
    ];
    const wins = this.getWins();
    const winTitles = { dbp: 'Depth by Price', dbo: 'Depth by Order', ts: 'Time and Sales', dq: 'Detail Quote' };
    const srcDefs = [
      ['view', 'Current view', shown.length + ' rows as filtered and sorted'],
      ['all', 'All symbols', all.length + ' rows'],
      ['my', 'My Watch', pins.length + ' rows'],
      ['sel', 'Selected symbol', sel || '—']
    ].concat(wins.filter((w) => winTitles[w.type]).map((w) => [w.id, winTitles[w.type] + ' · ' + (w.link ? sel || w.sym : w.sym), 'floating window']));
    const src = srcDefs.find((d) => d[0] === xp.src) ? xp.src : 'view';

    const table = () => {
      if (['view', 'all', 'my', 'sel'].indexOf(src) >= 0) {
        const rows = src === 'view' ? shown : src === 'all' ? all : src === 'my' ? all.filter((r) => pins.indexOf(r[0]) >= 0) : all.filter((r) => r[0] === sel);
        const cols = COLS.filter((c) => xp.cols === 'all' || c[2] === 'base' || groups[c[2]]);
        return { title: 'Market Watch', date: DATE, cols: cols.map((c) => [c[1], c[3]]), rows: rows.map((r) => cols.map((c) => c[4](r))) };
      }
      const w = wins.find((x) => x.id === src);
      const sym = w.link ? sel || w.sym : w.sym;
      if (w.type === 'dbp') {
        const smp = S.dbp[sym]; const r = all.find((q) => q[0] === sym);
        const lv = smp ? smp.levels : r ? [[null, r[6], r[7], r[8], r[9], null]] : [];
        return { title: 'Depth by Price ' + sym, date: smp ? '2026-10-14' : DATE, cols: [['Bid Splits', 0], ['Bid Qty', 0], ['Bid', 2], ['Offer', 2], ['Offer Qty', 0], ['Offer Splits', 0]], rows: lv.map((l) => [l[0], l[1], l[2], l[3], l[4], l[5]]) };
      }
      if (w.type === 'dbo') {
        const smp = S.dbo[sym];
        return { title: 'Depth by Order ' + sym, date: '2026-10-14', cols: [['#', 0], ['Bid Qty', 0], ['Bid', 2], ['Offer', 2], ['Offer Qty', 0]], rows: (smp ? smp.rows : []).map((x, i) => [i + 1, x[0], x[1], x[2], x[3]]) };
      }
      if (w.type === 'ts') {
        const smp = S.ts[sym];
        return { title: 'Time and Sales ' + sym, date: '2026-10-14', cols: [['Time', 's'], ['Price', 2], ['Qty', 0], ['Change', 2], ['% Change', 2], ['Splits', 0], ['Turnover', 2], ['Tick', 's'], ['Side', 's']],
          rows: (smp ? smp.rows : []).map((x) => [x[0], x[1], x[2], Number((x[1] - smp.prev).toFixed(2)), Number((((x[1] - smp.prev) / smp.prev) * 100).toFixed(2)), x[3], Number((x[1] * x[2]).toFixed(2)), x[4], x[5]]) };
      }
      const d = S.dq[sym]; const r = all.find((q) => q[0] === sym);
      const pairs = d ? [['Last', d.last], ['Change', d.chg], ['% Change', d.pct], ['Bid', d.bid], ['Bid Qty', d.bidQ], ['Offer', d.offer], ['Offer Qty', d.offerQ], ['Volume', d.vol], ['Turnover', d.tov], ['Trades', d.trades], ['Open', d.open], ['High', d.high], ['Low', d.low], ['VWAP', d.vwap], ['Prev Close', d.prev], ['Min', d.min], ['Max', d.max], ['Net Cash', d.net], ['Cash Map %', d.cmap], ['Cash In Turnover', d.cinT], ['Cash Out Turnover', d.coutT], ['Cash In Volume', d.cinV], ['Cash Out Volume', d.coutV], ['Cash In Trades', d.cinN], ['Cash Out Trades', d.coutN], ['1M % Change', d.m1], ['YTD %', d.ytd]]
        : r ? COLS.slice(2).map((c) => [c[1], c[4](r)]) : [];
      return { title: 'Detail Quote ' + sym, date: d ? '2026-10-14' : DATE, cols: [['Field', 's'], ['Value', 2]], rows: pairs.map((p) => [p[0], p[1]]) };
    };
    const T = table();
    const cell = (v, d) => (v == null ? '' : typeof v === 'number' ? (xp.raw ? v : fmtN(v, d === 's' ? 2 : d)) : v);
    const matrix = () => (xp.header ? [T.cols.map((c) => c[0])] : []).concat(T.rows.map((r) => r.map((v, i) => cell(v, T.cols[i][1]))));
    const base = 'STS_' + T.title.replace(/[^A-Za-z0-9]+/g, '_').replace(/_+$/, '') + (xp.stamp ? '_' + T.date : '');
    const FMTS = [
      ['xlsx', 'XLSX', 'Excel workbook', '.xlsx', 'Opens in Excel, Numbers, Google Sheets. Numbers stay numbers.'],
      ['csv', 'CSV', 'Comma-separated', '.csv', 'Any spreadsheet or database. UTF-8 with BOM keeps Arabic readable in Excel.'],
      ['tsv', 'TXT', 'Tab-separated', '.txt', 'Plain text, tab between columns.'],
      ['json', 'JSON', 'JSON array', '.json', 'For Python, Power BI, scripts and web apps.'],
      ['xml', 'XML', 'XML rows', '.xml', 'For systems that import XML.'],
      ['html', 'HTML', 'Web table', '.html', 'Styled table you can open in a browser or paste into email.'],
      ['pdf', 'PDF', 'Print / PDF', '.pdf', 'Opens the print dialog — choose "Save as PDF".'],
      ['clip', 'COPY', 'Clipboard', '', 'Tab-separated; paste straight into Excel cells.']
    ];
    const fmt = FMTS.find((f) => f[0] === xp.fmt) || FMTS[0];
    const fname = (xp.fname != null ? xp.fname : base) + fmt[3];
    const escX = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const tagOf = (h) => h.replace(/%/g, 'Pct').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '').replace(/^(\d)/, '_$1');
    const htmlTable = () => '<table><thead><tr>' + T.cols.map((c) => '<th>' + escX(c[0]) + '</th>').join('') + '</tr></thead><tbody>' + T.rows.map((r) => '<tr>' + r.map((v, i) => '<td' + (typeof v === 'number' ? ' class="n"' : '') + '>' + escX(v == null ? '' : typeof v === 'number' ? fmtN(v, T.cols[i][1] === 's' ? 2 : T.cols[i][1]) : v) + '</td>').join('') + '</tr>').join('') + '</tbody></table>';
    const htmlDoc = () => '<!doctype html><html><head><meta charset="utf-8"><title>' + escX(T.title) + '</title><style>body{font:13px Segoe UI,Arial,sans-serif;margin:24px;color:#0B1524}h1{font-size:16px;margin:0 0 4px}p{color:#5B6676;margin:0 0 12px}table{border-collapse:collapse}th,td{border:1px solid #D6DEE8;padding:4px 8px}th{background:#E3EAF4;text-align:left}td.n{text-align:right;font-variant-numeric:tabular-nums}</style></head><body><h1>Smart Ticker · ' + escX(T.title) + '</h1><p>TDWL · data ' + T.date + ' · exported from Smart Ticker prototype</p>' + htmlTable() + '</body></html>';
    const sepLine = (r, sep) => r.map((v) => { const t = String(v == null ? '' : v); const q = sep !== '\t' && (/["\n\r]/.test(t) || t.indexOf(sep) >= 0); return q ? '"' + t.replace(/"/g, '""') + '"' : t.replace(/\t/g, ' '); }).join(sep);
    const doExport = () => {
      const M = matrix();
      let ok = true; let msg = '';
      if (fmt[0] === 'xlsx') {
        const widths = T.cols.map((c, i) => Math.min(40, Math.max(8, String(c[0]).length + 2, ...T.rows.map((r) => String(r[i] == null ? '' : r[i]).length + 2))));
        const info = [['Smart Ticker export'], ['Source', T.title], ['Exchange', 'TDWL'], ['Data date', T.date], ['Rows', T.rows.length], ['Note', 'Prototype export from sample data']];
        ok = this.saveBlob(this.xlsxBlob([{ name: T.title, rows: M, widths: widths }, { name: 'Info', rows: info, widths: [14, 44] }]), fname);
      } else if (fmt[0] === 'csv' || fmt[0] === 'tsv') {
        const sep = fmt[0] === 'tsv' ? '\t' : xp.delim;
        const txt = M.map((r) => sepLine(r, sep)).join('\r\n') + '\r\n';
        ok = this.saveBlob(new Blob([(xp.bom ? '﻿' : '') + txt], { type: 'text/plain;charset=utf-8' }), fname);
      } else if (fmt[0] === 'json') {
        const keys = T.cols.map((c) => c[0]);
        const arr = T.rows.map((r) => { const o = {}; r.forEach((v, i) => { o[keys[i]] = xp.raw || typeof v !== 'number' ? v : fmtN(v, T.cols[i][1] === 's' ? 2 : T.cols[i][1]); }); return o; });
        ok = this.saveBlob(new Blob([JSON.stringify({ source: T.title, exchange: 'TDWL', date: T.date, rows: arr }, null, 2)], { type: 'application/json' }), fname);
      } else if (fmt[0] === 'xml') {
        const keys = T.cols.map((c) => tagOf(c[0]));
        const x = '<?xml version="1.0" encoding="UTF-8"?>\n<export source="' + escX(T.title) + '" exchange="TDWL" date="' + T.date + '">\n' + T.rows.map((r) => '  <row>' + r.map((v, i) => '<' + keys[i] + '>' + escX(v == null ? '' : cell(v, T.cols[i][1])) + '</' + keys[i] + '>').join('') + '</row>').join('\n') + '\n</export>\n';
        ok = this.saveBlob(new Blob([x], { type: 'application/xml' }), fname);
      } else if (fmt[0] === 'html') {
        ok = this.saveBlob(new Blob([htmlDoc()], { type: 'text/html' }), fname);
      } else if (fmt[0] === 'pdf') {
        try {
          const wnd = window.open('', '_blank');
          if (wnd) { wnd.document.write(htmlDoc().replace('</body>', '<script>setTimeout(function(){window.print()},300)<\/script></body>')); wnd.document.close(); msg = 'Print dialog opened — choose Save as PDF'; } else { ok = this.saveBlob(new Blob([htmlDoc()], { type: 'text/html' }), fname.replace('.pdf', '.html')); msg = 'Pop-ups are blocked here — saved an HTML file to print as PDF'; }
        } catch (err) { ok = false; }
      } else {
        try { navigator.clipboard.writeText(M.map((r) => r.join('\t')).join('\n')); msg = 'Copied ' + T.rows.length + ' rows — paste into Excel'; } catch (err) { ok = false; }
      }
      const done = ok ? (msg || 'Saved ' + fname + ' · ' + T.rows.length + ' rows') : 'Saving files is blocked here — try COPY or open the standalone index.html';
      patch({ done: done });
      this.flash(done);
    };

    // ----- Live link to Excel -----
    const FIELDS = [['LAST', 'Last', 3, 2], ['CHANGE', 'Change', 5, 2], ['PCT_CHANGE', '% Change', 4, 2], ['BID', 'Bid', 7, 2], ['ASK', 'Offer', 8, 2], ['BID_QTY', 'Bid Qty', 6, 0], ['ASK_QTY', 'Offer Qty', 9, 0],
      ['VOLUME', 'Volume', 10, 0], ['TURNOVER', 'Turnover', 11, 2], ['OPEN', 'Open', 13, 2], ['HIGH', 'High', 14, 2], ['LOW', 'Low', 15, 2], ['PREV_CLOSE', 'Prev Close', 16, 2], ['NET_CASH', 'Net Cash', 17, 2], ['CASH_MAP', 'Cash Map %', 12, 2], ['RANGE_PCT', 'Range %', 19, 2]];
    const lscope = xp.lscope || 'view';
    const lrows = lscope === 'view' ? shown : lscope === 'all' ? all : lscope === 'my' ? all.filter((r) => pins.indexOf(r[0]) >= 0) : all.filter((r) => r[0] === sel);
    const flds = FIELDS.filter((f) => xp.fields.indexOf(f[0]) >= 0);
    const GCV = { LAST: 'ltp', CHANGE: 'chg', PCT_CHANGE: 'pctChg', BID: 'bbp', ASK: 'bap', BID_QTY: 'bbq', ASK_QTY: 'baq', VOLUME: 'vol', TURNOVER: 'tovr', OPEN: 'open', HIGH: 'high', LOW: 'low', PREV_CLOSE: 'prvCls', NET_CASH: 'netCash', CASH_MAP: 'cashMap' };
    const fx = (sym, f) => (xp.mode === 'rtd' ? 'RTD("DirectFN.STS.RTD","","TDWL","' + sym + '","' + f + '")' : (GCV[f] ? 'GetCellValue("DFN|45333|' + GCV[f] + '|ST' + sym + '.TDWL")' : null));
    const refreshTxt = { rt: 'every tick', s1: 'every 1 s', s5: 'every 5 s', s30: 'every 30 s' }[xp.refresh || 'rt'];
    const linkSheet = () => [['Symbol', 'Name'].concat(flds.map((f) => f[1]))].concat(lrows.map((r) => [r[0], r[1]].concat(flds.map((f) => { const ff = fx(r[0], f[0]); return ff ? { f: ff, v: r[f[2]], d: f[3] } : r[f[2]]; }))));
    const copyFormulas = () => {
      const txt = linkSheet().map((row) => row.map((c) => (c && typeof c === 'object' ? '=' + c.f : c)).join('\t')).join('\n');
      try { navigator.clipboard.writeText(txt); this.flash('Copied ' + lrows.length + ' × ' + flds.length + ' live formulas — paste into cell A1 in Excel'); } catch (err) { this.flash('Clipboard is blocked here'); }
    };
    // 1.9.7: GetCellValue is a PRO 12 add-in function; without that add-in Excel showed #NAME? in every live cell. The workbook
    // now defines GetCellValue itself (a LAMBDA name) reading the "STS Data" sheet: snapshot values at export, and the Excel
    // live link (STS-Excel-Bridge.ps1) refreshes that sheet every second from STS_GetCellValue.csv in the Live Excel tables folder.
    const GCV_KEYS = FIELDS.filter((f) => GCV[f[0]]).map((f) => [GCV[f[0]], f[2]]);
    const GCV_FX = '_xlfn.LAMBDA(_xlpm.key,_xlfn.LET(_xlpm.k,SUBSTITUTE(_xlpm.key,"|",REPT(" ",200)),_xlpm.f,TRIM(MID(_xlpm.k,401,200)),_xlpm.p,TRIM(MID(_xlpm.k,601,200)),'
      + '_xlpm.s,IF(LEFT(_xlpm.p,2)="ST",MID(_xlpm.p,3,99),_xlpm.p),_xlpm.y,IFERROR(LEFT(_xlpm.s,FIND(".",_xlpm.s)-1),_xlpm.s),'
      + '_xlpm.r,IFERROR(MATCH(_xlpm.y,\'STS Data\'!$A:$A,0),MATCH(VALUE(_xlpm.y),\'STS Data\'!$A:$A,0)),'
      + '_xlpm.v,INDEX(\'STS Data\'!$A:$AZ,_xlpm.r,MATCH(_xlpm.f,\'STS Data\'!$1:$1,0)),IFERROR(IF(_xlpm.v="","",_xlpm.v),"")))';
    const linkWorkbook = () => {
      const snap = [['Symbol', 'Name'].concat(flds.map((f) => f[1]))].concat(lrows.map((r) => [r[0], r[1]].concat(flds.map((f) => r[f[2]]))));
      const data = [['Symbol'].concat(GCV_KEYS.map((k) => k[0]))].concat(all.map((r) => [String(r[0])].concat(GCV_KEYS.map((k) => (typeof r[k[1]] === 'number' ? r[k[1]] : null)))));
      const read = [['How this workbook works'], ['Live sheet', 'Cells hold ' + (xp.mode === 'rtd' ? 'RTD formulas (proposed Smart Ticker add-in)' : 'PRO 12 GetCellValue formulas — the same format as your PRO 12 Link to Excel workbooks') + '. GetCellValue is defined inside this workbook (Formulas › Name Manager) and reads the "STS Data" sheet, so no add-in is needed.'],
        ['Make it live', '1) In Smart Ticker: Tools › Live Excel tables › Pick a folder (for example Documents\\STS Live). 2) Start menu › DirectFN › Excel live link, choose the same folder. The "STS Data" sheet then updates every second and so do the GetCellValue cells.'],
        ['STS Data sheet', 'All symbols with the fields GetCellValue can read (' + GCV_KEYS.map((k) => k[0]).join(', ') + '). Values at export time until the Excel live link runs. Do not rename this sheet.'],
        ['Snapshot sheet', 'Values at export time (' + DATE + '), for use without Smart Ticker.'], ['Back into the app', 'Save this workbook and link it in Smart Ticker: Export & Excel › LIVE FROM EXCEL.'],
        ['Add a cell', 'Type ' + '=' + fx('1020', 'LAST') + ' — change the symbol and field.'], ['Fields', FIELDS.map((f) => f[0]).join(', ')]];
      const w = [10, 18].concat(flds.map(() => 13));
      const ok = this.saveBlob(this.xlsxBlob([{ name: 'Live', rows: linkSheet(), widths: w }, { name: 'Snapshot', rows: snap, widths: w }, { name: 'Read me', rows: read, widths: [16, 90] }, { name: 'STS Data', rows: data, widths: [10].concat(GCV_KEYS.map(() => 12)) }], xp.mode === 'rtd' ? null : { names: [['GetCellValue', GCV_FX]] }), 'STS_Excel_Link_' + DATE + '.xlsx');
      this.flash(ok ? 'Saved STS_Excel_Link_' + DATE + '.xlsx — open it with Smart Ticker running' : 'Saving files is blocked here');
    };

    const chip = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    const prevRows = matrix().slice(0, 6);
    return {
      open: true,
      close: () => this.setState({ xp: null }),
      tabs: [['export', 'EXPORT'], ['link', 'LINK TO EXCEL (LIVE)'], ['feed', 'LIVE FROM EXCEL ●']].map((t) => ({ label: t[1], ink: xp.tab === t[0] ? 'var(--acc)' : 'var(--mute)', line: xp.tab === t[0] ? 'var(--acc)' : 'transparent', pick: () => patch({ tab: t[0] }) })),
      isExport: xp.tab === 'export', isLink: xp.tab === 'link', isFeed: xp.tab === 'feed',
      srcs: srcDefs.map((d) => Object.assign({ label: d[1], hint: d[2], pick: () => patch({ src: d[0], fname: null }) }, chip(d[0] === src))),
      colOpts: [['visible', 'Visible column groups'], ['all', 'All columns']].map((c) => Object.assign({ label: c[1], pick: () => patch({ cols: c[0] }) }, chip(xp.cols === c[0]))),
      colsVisible: ['view', 'all', 'my', 'sel'].indexOf(src) >= 0,
      fmts: FMTS.map((f) => ({ badge: f[1], name: f[2], ext: f[3], use: f[4], bd: f[0] === fmt[0] ? 'var(--acc)' : 'var(--line)', bg: f[0] === fmt[0] ? 'var(--sel)' : 'var(--bg)', badgeBg: f[0] === 'xlsx' ? '#107C41' : f[0] === 'pdf' ? '#C4314B' : f[0] === 'clip' ? 'var(--ink2)' : 'var(--acc)', pick: () => patch({ fmt: f[0] }) })),
      opts: [
        ['header', 'Header row', xp.header], ['raw', 'Numbers as numbers (not text)', xp.raw], ['stamp', 'Add data date to file name', xp.stamp]
      ].concat(fmt[0] === 'csv' || fmt[0] === 'tsv' ? [['bom', 'UTF-8 with BOM (Excel, Arabic)', xp.bom]] : []).map((o) => ({ label: o[1], mark: o[2] ? '☑' : '☐', pick: () => patch({ [o[0]]: !o[2] }) })),
      isCsv: fmt[0] === 'csv',
      delims: [[',', 'Comma'], [';', 'Semicolon'], ['|', 'Pipe']].map((d) => Object.assign({ label: d[1], pick: () => patch({ delim: d[0] }) }, chip(xp.delim === d[0]))),
      fname: fmt[0] === 'clip' ? '(clipboard)' : fname,
      onFname: (e) => patch({ fname: String(e.target.value).replace(/\.[A-Za-z]+$/, '') }),
      prevHead: (xp.header ? prevRows[0] : T.cols.map((c) => c[0])).map((h) => ({ h: String(h) })),
      prevRows: prevRows.slice(xp.header ? 1 : 0).map((r) => ({ cells: r.map((v) => ({ v: String(v), al: typeof v === 'number' ? 'right' : 'left' })) })),
      prevNote: T.rows.length + ' rows × ' + T.cols.length + ' columns · showing first ' + Math.min(5, T.rows.length) + ' · data ' + T.date,
      goLabel: (fmt[0] === 'clip' ? 'COPY ' : fmt[0] === 'pdf' ? 'PRINT / SAVE AS PDF · ' : 'EXPORT ') + T.rows.length + ' ROWS' + (fmt[0] === 'clip' || fmt[0] === 'pdf' ? '' : ' AS ' + fmt[1]),
      go: doExport,
      done: xp.done || '',
      // link
      lscopes: [['view', 'Current view', shown.length], ['all', 'All symbols', all.length], ['my', 'My Watch', pins.length], ['sel', 'Selected', sel ? 1 : 0]].map((d) => Object.assign({ label: d[1] + ' · ' + d[2], pick: () => patch({ lscope: d[0] }) }, chip(lscope === d[0]))),
      fields: FIELDS.map((f) => Object.assign({ label: f[1], pick: () => patch({ fields: xp.fields.indexOf(f[0]) >= 0 ? xp.fields.filter((x) => x !== f[0]) : xp.fields.concat(f[0]) }) }, chip(xp.fields.indexOf(f[0]) >= 0))),
      modes: [['gcv', 'GetCellValue · PRO 12 format'], ['rtd', 'RTD · proposed STS add-in']].map((m) => Object.assign({ label: m[1], pick: () => patch({ mode: m[0] }) }, chip(xp.mode === m[0]))),
      refreshes: [['rt', 'Real time'], ['s1', '1 s'], ['s5', '5 s'], ['s30', '30 s']].map((m) => Object.assign({ label: m[1], pick: () => patch({ refresh: m[0] }) }, chip((xp.refresh || 'rt') === m[0]))),
      sample: '=' + fx(sel || '1020', flds[0] ? flds[0][0] : 'LAST'),
      gridHead: ['', 'A', 'B'].concat(flds.slice(0, 4).map((f, i) => String.fromCharCode(67 + i))).map((h) => ({ h: h })),
      gridRows: [['1', 'Symbol', 'Name'].concat(flds.slice(0, 4).map((f) => f[1]))].concat(lrows.slice(0, 4).map((r, i) => [String(i + 2), r[0], r[1]].concat(flds.slice(0, 4).map((f) => fmtN(r[f[2]], f[3]))))).map((row, ri) => ({ cells: row.map((c, ci) => ({ v: c, wt: ri === 0 || ci === 0 ? '700' : '500', ink: ci === 0 ? 'var(--mute)' : ri === 0 ? 'var(--ink)' : ci > 2 ? '#107C41' : 'var(--ink)', bg: ci === 0 ? 'var(--panel)' : 'var(--bg)' })) })),
      linkSummary: lrows.length + ' symbols × ' + flds.length + ' fields = ' + lrows.length * flds.length + ' live cells · update ' + refreshTxt,
      copyFormulas: copyFormulas, linkWorkbook: linkWorkbook,
      copySample: () => { try { navigator.clipboard.writeText('=' + fx(sel || '1020', flds[0] ? flds[0][0] : 'LAST')); this.flash('Formula copied'); } catch (err) { this.flash('Clipboard is blocked here'); } }
    };
  }

  __goProfile(t) {
    try { window.__pro13profileTab = t; if (window.PRO13 && window.PRO13.has('profile')) { window.PRO13.mount('profile'); return; } } catch (err) { /* canvas */ }
    this.flash('Open the Smart Ticker · User Profile board on the canvas');
  }

  __goScanner() {
    try { if (window.PRO13 && window.PRO13.has('scanner')) { window.PRO13.mount('scanner'); return; } } catch (err) { /* canvas */ }
    this.flash('Open the Smart Ticker · Scanner board on the canvas');
  }

  __goReports() {
    try { if (window.PRO13 && window.PRO13.has('reports')) { window.PRO13.mount('reports'); return; } } catch (err) { /* canvas */ }
    this.flash('Open the Smart Ticker · Reports board on the canvas');
  }

  __goAuctions() {
    try { if (window.PRO13 && window.PRO13.has('auctions')) { window.PRO13.mount('auctions'); return; } } catch (err) { /* canvas */ }
    this.flash('Open the Smart Ticker · Theoretical Auctions board on the canvas');
  }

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

  mwAI(all, sel) {
    const st = this.state || {};
    const sym = st.aiSym || sel || all[0][0];
    const r = all.find((q) => q[0] === sym) || all[0];
    const SM = this.sectorOf();
    const SN = { banks: 'Banks', fin: 'Financial Services', mat: 'Materials', cap: 'Capital Goods', cons: 'Consumer Durables & Apparel' };
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const sgn = (n, d, s) => (n > 0 ? '+' : n < 0 ? '−' : '') + num(n, d) + (s || '');
    const big = (n) => (Math.abs(n) >= 1e6 ? sgn(n / 1e6, 1, 'M') : sgn(n / 1e3, 0, 'K'));
    const traded = all.filter((q) => q[10] > 0);
    const sec = SM[r[0]];
    const peers = traded.filter((q) => SM[q[0]] === sec && sec);
    const secAvg = peers.length ? peers.reduce((t, q) => t + q[4], 0) / peers.length : 0;
    const mktAvg = traded.reduce((t, q) => t + q[4], 0) / traded.length;
    const rng = r[14] - r[15]; const posR = rng > 0 ? (r[3] - r[15]) / rng : 0.5;
    const vwap = r[10] ? r[11] / r[10] : 0;
    const flow = r[11] ? (r[17] / r[11]) * 100 : 0;
    const P = (r[14] + r[15] + r[3]) / 3;
    const piv = { R2: P + rng, R1: 2 * P - r[15], P: P, S1: 2 * P - r[14], S2: P - rng };
    const bookRatio = r[9] ? r[6] / r[9] : 0;
    const where = posR <= 0.1 ? 'at the day low' : posR >= 0.9 ? 'at the day high' : posR < 0.4 ? 'in the lower part of the day range' : posR > 0.6 ? 'in the upper part of the day range' : 'mid-range';
    const name = r[0] + ' ' + r[1];
    const lines = {
      summary: () => name + ' last ' + num(r[3], 2) + ' (' + sgn(r[4], 2, '%') + ', ' + sgn(r[5], 2) + ' SAR), ' + where + ' (' + num(r[15], 2) + '–' + num(r[14], 2) + '). Volume ' + num(r[10], 0) + ', turnover ' + big(r[11]).replace('+', '') + ' SAR, VWAP ' + num(vwap, 2) + '. Net cash ' + big(r[17]) + ' SAR (' + sgn(flow, 0, '%') + ' of turnover) — ' + (flow < -20 ? 'clear selling pressure' : flow < 0 ? 'mild net selling' : flow > 20 ? 'clear buying pressure' : 'balanced flows') + '. ' + (sec ? SN[sec] + ' average ' + sgn(secAvg, 2, '%') + '; ' : '') + 'market average ' + sgn(mktAvg, 2, '%') + ' (17 up / 245 down).',
      move: () => name + ' is ' + sgn(r[4], 2, '%') + ' vs the market average ' + sgn(mktAvg, 2, '%') + (sec ? ' and ' + SN[sec] + ' ' + sgn(secAvg, 2, '%') : '') + '. ' + (Math.abs(r[4] - mktAvg) < 0.5 ? 'So most of the move matches the broad down day rather than stock-specific news.' : r[4] < mktAvg ? 'It is weaker than the market by ' + num(mktAvg - r[4], 2) + ' points — look for stock-specific news or announcements.' : 'It is holding up better than the market by ' + num(r[4] - mktAvg, 2) + ' points.') + ' Opened ' + num(r[13], 2) + ' vs previous close ' + num(r[16], 2) + ', now ' + where + '. Net cash ' + sgn(flow, 0, '%') + ' of turnover. News and announcements are not in this data.',
      flow: () => 'Cash flow for ' + name + ': net ' + big(r[17]) + ' SAR, ' + sgn(flow, 1, '%') + ' of turnover ' + big(r[11]).replace('+', '') + '. Cash map ' + num(r[12], 2) + '% (share of value traded on up-ticks). Cash-in volume ' + num(r[21], 0) + ' of ' + num(r[10], 0) + ' shares (' + num(r[10] ? (r[21] / r[10]) * 100 : 0, 0) + '%). ' + (flow < -20 ? 'Sellers are hitting bids much more than buyers lift offers.' : flow < 0 ? 'Slightly more selling than buying.' : 'Buyers are slightly more aggressive.') + ' Best bid ' + num(r[7], 2) + ' × ' + num(r[6], 0) + ' vs offer ' + num(r[8], 2) + ' × ' + num(r[9], 0) + ' (bid/offer size ' + num(bookRatio, 2) + ').',
      levels: () => 'Key levels for ' + name + ' from today\'s high ' + num(r[14], 2) + ', low ' + num(r[15], 2) + ', last ' + num(r[3], 2) + ': classic pivot P ' + num(piv.P, 2) + ', R1 ' + num(piv.R1, 2) + ', R2 ' + num(piv.R2, 2) + ', S1 ' + num(piv.S1, 2) + ', S2 ' + num(piv.S2, 2) + '. Also watch the open ' + num(r[13], 2) + ', previous close ' + num(r[16], 2) + ' and VWAP ' + num(vwap, 2) + ' (price is ' + (r[3] >= vwap ? 'above' : 'below') + ' VWAP). These are one-day levels; longer history is not in this data.',
      peers: () => (sec ? SN[sec] + ' today: ' + peers.slice().sort((a, b) => b[4] - a[4]).map((q) => q[1] + ' ' + sgn(q[4], 2, '%')).join(', ') + '. Average ' + sgn(secAvg, 2, '%') + '; ' + r[1] + ' ranks ' + (peers.slice().sort((a, b) => b[4] - a[4]).findIndex((q) => q[0] === r[0]) + 1) + ' of ' + peers.length + '. Strongest outflow: ' + peers.slice().sort((a, b) => a[17] - b[17])[0][1] + ' (' + big(peers.slice().sort((a, b) => a[17] - b[17])[0][17]) + ' SAR).' : 'No sector mapping for ' + name + ' in this data.'),
      liquidity: () => name + ' spread ' + num(r[18], 2) + '% (' + num(r[7], 2) + ' / ' + num(r[8], 2) + '), bid ' + num(r[6], 0) + ' vs offer ' + num(r[9], 0) + ' shares at the best level. Volume ' + num(r[10], 0) + ' (' + big(r[11]).replace('+', '') + ' SAR). ' + (r[18] > 0.2 ? 'Wide spread — use limit orders.' : 'Tight spread — liquid for normal sizes.'),
      market: () => 'Market (TDWL, 08-Oct 10:59): TASI 10,444.89 −0.92%, 17 up / 245 down, turnover 1.09B SAR, net cash −23.59% of turnover. On this list the weakest: ' + traded.slice().sort((a, b) => a[4] - b[4]).slice(0, 3).map((q) => q[1] + ' ' + sgn(q[4], 2, '%')).join(', ') + '; biggest outflows: ' + traded.slice().sort((a, b) => a[17] - b[17]).slice(0, 3).map((q) => q[1] + ' ' + big(q[17])).join(', ') + ' SAR.'
    };
    const offline = (q) => {
      const t = q.toLowerCase();
      if (/(market|tasi|breadth|overall)/.test(t) && !t.includes(r[0])) { return lines.market(); }
      if (/(why|move|explain|fell|drop|rise|down|up today)/.test(t)) { return lines.move(); }
      if (/(cash|flow|pressure|buyer|seller|money)/.test(t)) { return lines.flow(); }
      if (/(level|support|resist|pivot|target|vwap)/.test(t)) { return lines.levels(); }
      if (/(peer|sector|compare|vs)/.test(t)) { return lines.peers(); }
      if (/(spread|liquid|depth|bid|offer|book)/.test(t)) { return lines.liquidity(); }
      return lines.summary();
    };
    const ctx = ['Symbol ' + name + (sec ? ' (' + SN[sec] + ')' : '') + ', TDWL 08-Oct-2026 10:59.',
      'last ' + r[3] + ', change ' + r[5] + ' (' + r[4] + '%), open ' + r[13] + ', high ' + r[14] + ', low ' + r[15] + ', prev close ' + r[16] + ', bid ' + r[7] + ' x ' + r[6] + ', offer ' + r[8] + ' x ' + r[9] + ', spread% ' + r[18] + ', volume ' + r[10] + ', turnover ' + r[11] + ', VWAP ' + vwap.toFixed(3) + ', cash map% ' + r[12] + ', net cash ' + r[17] + ', cash-in turnover ' + r[20] + ', cash-in volume ' + r[21] + ', range% ' + r[19] + '.',
      'Pivots: P ' + piv.P.toFixed(2) + ' R1 ' + piv.R1.toFixed(2) + ' R2 ' + piv.R2.toFixed(2) + ' S1 ' + piv.S1.toFixed(2) + ' S2 ' + piv.S2.toFixed(2) + '.',
      'Sector peers: ' + peers.map((q) => q[1] + ' ' + q[4] + '% net ' + Math.round(q[17])).join('; ') + '.',
      'Market: TASI 10,444.89 -0.92%, 17 up / 245 down, turnover 1,094,413,881.92 SAR, net cash -23.59%. Whole list: ' + traded.map((q) => q[1] + ' ' + q[4] + '%').join(', ') + '.',
      'No news, announcements, fundamentals or price history are available.'].join('\n');
    return {
      title: name + ' · ' + num(r[3], 2) + ' (' + sgn(r[4], 2, '%') + ')', sub: 'Quote, depth top, cash flow, sector peers and market breadth · TDWL 08-Oct 10:59', topic: r[0], ctx: ctx, offline: offline,
      suggest: ['Summarize ' + r[1] + ' today', 'Why did ' + r[1] + ' move?', 'What does the cash flow say?', 'Key levels for ' + r[1], 'Compare with sector peers', 'How is the market today?']
    };
  }


  // ---------- Menu Studio: each trader designs their own main menu and sub menus (saved in localStorage 'sts.menuPrefs') ----------
  __msAr() { return {"About Smart Ticker": "حول Smart Ticker", "Account": "الحساب", "Account summary": "ملخص الحساب", "Alert history": "سجل التنبيهات", "Alerts": "التنبيهات", "Amend order": "تعديل الأمر", "Analysis": "التحليل", "Analyze": "تحليل", "Bright theme": "المظهر الفاتح", "Build your report": "أنشئ تقريرك", "Buy": "شراء", "Buying power": "القوة الشرائية", "Cancel order": "إلغاء الأمر", "Cash Flow Detail Quote": "عرض السعر التفصيلي للتدفق النقدي", "Cash statement": "كشف النقد", "Change password": "تغيير كلمة المرور", "Charts": "الرسوم البيانية", "Colors": "الألوان", "Columns…": "الأعمدة…", "Compare symbols": "مقارنة الرموز", "Connection": "الاتصال", "Contact support": "تواصل مع الدعم", "Copy grid": "نسخ الجدول", "Corporate actions": "إجراءات الشركات", "Dark theme": "المظهر الداكن", "Default sort": "الترتيب الافتراضي", "Depth by order": "العمق حسب الأوامر", "Depth by price": "العمق حسب السعر", "Detail quote": "عرض السعر التفصيلي", "Display": "العرض", "Executed trades": "الصفقات المنفذة", "Exit": "خروج", "Export & Excel": "التصدير و Excel", "Export layout…": "تصدير التخطيط…", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "File": "ملف", "Flash on price change": "وميض عند تغير السعر", "Font size": "حجم الخط", "Futures Market": "سوق العقود المستقبلية", "General": "عام", "Heat map": "الخريطة الحرارية", "Help": "المساعدة", "Import layout…": "استيراد التخطيط…", "Import symbols…": "استيراد الرموز…", "Indices": "المؤشرات", "Information": "المعلومات", "Interface": "الواجهة", "Keyboard shortcuts": "اختصارات لوحة المفاتيح", "Language": "اللغة", "Large (L)": "كبير (L)", "Layout": "التخطيط", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Lists": "القوائم", "Live from Excel workbook…": "مباشر من ملف Excel…", "Lock layout": "قفل التخطيط", "Log out": "تسجيل الخروج", "Main Market": "السوق الرئيسية", "Market": "السوق", "Market Time & Sales": "سجل صفقات السوق", "Market Watch": "مراقبة السوق", "Market calendar": "تقويم السوق", "Market summary": "ملخص السوق", "Markets": "الأسواق", "Medium (M)": "متوسط (M)", "Menu Studio…": "استوديو القوائم…", "My Watch": "قائمتي", "New watch list": "قائمة مراقبة جديدة", "New workspace": "مساحة عمل جديدة", "News & Announcements": "الأخبار والإعلانات", "Nomu-Parallel Market": "نمو - السوق الموازية", "Notifications": "الإشعارات", "Open workspace…": "فتح مساحة عمل…", "Option Market": "سوق عقود الخيارات", "Order list": "قائمة الأوامر", "Orders": "الأوامر", "Overview": "نظرة عامة", "Performance": "الأداء", "Portfolio": "المحفظة", "Price alerts": "تنبيهات الأسعار", "Print": "طباعة", "Pro Chart": "الرسم البياني المتقدم", "Quote": "الأسعار", "Report list": "قائمة التقارير", "Reports": "التقارير", "Reset layout": "إعادة ضبط التخطيط", "Row density": "كثافة الصفوف", "Save workspace": "حفظ مساحة العمل", "Save workspace as…": "حفظ مساحة العمل باسم…", "Screener": "الماسح", "Sectors": "القطاعات", "Selected symbol": "الرمز المحدد", "Sell": "بيع", "Send feedback": "إرسال ملاحظات", "Session": "الجلسة", "Settings": "الإعدادات", "Small (S)": "صغير (S)", "Snap quote": "لمحة سعرية", "Sukuk & Bonds Market": "سوق الصكوك والسندات", "Support": "الدعم", "Technical scans": "المسح الفني", "Theme": "المظهر", "Theoretical auctions": "المزادات النظرية", "Time and Sales": "سجل الصفقات", "Tools": "الأدوات", "Top movers": "الأكثر تحركاً", "Trade": "تداول", "US Market": "السوق الأمريكية", "User guide": "دليل المستخدم", "What is new in Smart Ticker": "ما الجديد في Smart Ticker", "Workspace": "مساحة العمل", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي"}; }

  __msT(x) { if (!this.__msIsAr()) { return x; } try { const r = window.__stsI18n.tr(String(x)); return r == null ? x : r; } catch (err) { return x; } }

  __msNm(o, field) { const en = o[field || 'label'] || ''; return this.__msIsAr() ? (o.ar || this.__msT(en)) : en; }

  __msIsAr() { try { return !!window.__stsI18n && window.__stsI18n.lang === 'ar'; } catch (err) { return false; } }

  __msActions() {
    // [id, label, group]. Everything except 'na' works in this build; 'na' = not connected yet (opens the honest status panel).
    return [
      ['view:watch', 'Market Watch', 'Screens'], ['view:portfolio', 'Portfolio ✦ AI', 'Screens'], ['view:auctions', 'Theoretical auctions', 'Screens'],
      ['view:reports', 'Reports', 'Screens'], ['view:scanner', 'Scanner', 'Screens'], ['view:chart', 'Pro Chart', 'Screens'],
      ['view:library', 'Studies library', 'Screens'], ['view:formula', 'Formula builder', 'Screens'], ['view:profile', 'Profile', 'Screens'], ['view:menus', 'Menu map', 'Screens'],
      ['win:pc', 'Pro Chart window', 'Windows'], ['win:dq', 'Detail quote window', 'Windows'], ['win:dbp', 'Depth by price window', 'Windows'], ['win:dbo', 'Depth by order window', 'Windows'],
      ['win:ts', 'Time and Sales window', 'Windows'], ['win:mts', 'Market Time & Sales window', 'Windows'], ['win:cf', 'Cash flow detail quote window', 'Windows'], ['win:buy', 'Buy order ticket', 'Windows'],
      ['win:sell', 'Sell order ticket', 'Windows'], ['win:layout', 'Trading layout (restore windows)', 'Windows'], ['win:close', 'Close all windows', 'Windows'],
      ['mw:custom', 'Customize Market Watch', 'Market Watch'], ['mw:cols', 'Market Watch columns', 'Market Watch'], ['mw:look', 'Market Watch look & space', 'Market Watch'],
      ['mw:rules', 'Highlight rules', 'Market Watch'], ['mw:lists', 'Watch lists', 'Market Watch'], ['mw:lay', 'Market Watch layouts', 'Market Watch'],
      ['mw:my', 'Show My Watch', 'Market Watch'], ['mw:us', 'Show US market list', 'Market Watch'], ['mw:all', 'Show all symbols', 'Market Watch'], ['mw:heat', 'Heat map view', 'Market Watch'], ['mw:grid', 'Grid view', 'Market Watch'],
      ['mk:all', 'All markets', 'Markets'], ['mk:main', 'Main Market', 'Markets'], ['mk:nomu', 'Nomu-Parallel Market', 'Markets'],
      ['mk:sukuk', 'Sukuk & Bonds Market', 'Markets'], ['mk:futures', 'Futures Market', 'Markets'], ['mk:options', 'Option Market', 'Markets'],
      ['x:export', 'Export… XLSX · CSV · JSON · PDF', 'Excel & export'], ['x:link', 'Link to Excel (live)', 'Excel & export'],
      ['x:feed', 'Live from Excel workbook…', 'Excel & export'], ['x:api', 'DFN Client API (live data)', 'Excel & export'], ['x:print', 'Print', 'Excel & export'],
      ['ui:theme', 'Switch bright / dark theme', 'Display'], ['ui:bright', 'Bright theme', 'Display'], ['ui:dark', 'Dark theme', 'Display'],
      ['ui:lang', 'Switch English / Arabic', 'Display'], ['ui:S', 'View size S', 'Display'], ['ui:M', 'View size M', 'Display'], ['ui:L', 'View size L', 'Display'], ['ui:focus', 'Focus mode', 'Display'], ['ui:tasi', 'Show / hide TASI index panel', 'Display'],
      ['ai:ask', 'Ask PRO AI', 'AI'], ['ai:market', 'AI market summary', 'AI'],
      ['ms:open', 'Menu Studio', 'Interface'], ['set:open', 'Settings', 'Interface'],
      ['ws:new', 'New workspace', 'Workspace'], ['ws:open', 'Open workspace', 'Workspace'], ['ws:save', 'Save workspace', 'Workspace'], ['ws:saveas', 'Save workspace as', 'Workspace'], ['ws:export', 'Export workspace', 'Workspace'], ['ws:import', 'Import workspace', 'Workspace'],
      ['url', 'Open a web link', 'Web link'],
      ['na', 'Not connected yet', 'Not connected']
    ];
  }

  __msActLabel(id) { const a = this.__msActions().find((x) => x[0] === id); return a ? a[1] : 'Not connected yet'; }

  __msDefault() { return this.__msSimple(); }

  __msClassic() {
    const AR = this.__msAr();
    const MAP = {
      'Reset layout': 'win:layout', 'Import layout…': 'mw:lay', 'Export layout…': 'mw:lay', 'Print': 'x:print',
      'Buy': 'win:buy', 'Sell': 'win:sell', 'Portfolio': 'view:portfolio',
      'Market Watch': 'view:watch', 'Heat map': 'mw:heat', 'Main Market': 'mk:main', 'Nomu-Parallel Market': 'mk:nomu', 'Sukuk & Bonds Market': 'mk:sukuk', 'Futures Market': 'mk:futures', 'Option Market': 'mk:options',
      'Detail quote': 'win:dq', 'Market Time & Sales': 'win:mts', 'US Market': 'mw:us', 'Depth by price': 'win:dbp', 'Depth by order': 'win:dbo', 'Time and Sales': 'win:ts', 'Cash Flow Detail Quote': 'win:cf',
      'Pro Chart': 'view:chart', 'Theoretical auctions': 'view:auctions', 'Screener': 'view:scanner', 'Technical scans': 'view:scanner',
      'My Watch': 'mw:my', 'New watch list': 'mw:lists',
      'Export…  XLSX · CSV · JSON · PDF': 'x:export', 'Link to Excel (live)': 'x:link', 'Live from Excel workbook…': 'x:feed',
      'Report list': 'view:reports', 'Build your report': 'view:reports', '✦ Build a report with AI': 'view:reports',
      'Theme': 'ui:theme', 'Font size': 'mw:look', 'Row density': 'mw:look', 'Flash on price change': 'mw:look', 'Columns…': 'mw:cols', 'Colors': 'mw:look', 'Language': 'ui:lang'
    };
    const SUBS = {
      'Theme': [['Bright theme', 'ui:bright'], ['Dark theme', 'ui:dark']],
      'Row density': [['Small (S)', 'ui:S'], ['Medium (M)', 'ui:M'], ['Large (L)', 'ui:L']]
    };
    const slug = (s) => String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
    const isKey = (k) => /^(Ctrl|Alt|Shift|F\d)/.test(k || '');
    const menus = this.menuData().map((m) => ({
      id: m.id, label: m.label, ar: AR[m.label] || '', mn: m.mn || 0, kind: m.id === 'trade' ? 'trade' : 'list', hidden: false,
      sections: m.sections.map((s) => ({
        id: m.id + '/' + slug(s.title), title: s.title, ar: AR[s.title] || '', hidden: false,
        items: s.items.map((it) => {
          const id = m.id + '.' + slug(it[0]);
          const sub = (SUBS[it[0]] || []).map((x) => ({ id: id + '.' + slug(x[0]), label: x[0], ar: AR[x[0]] || '', key: '', hint: '', act: x[1], hidden: false, sub: [] }));
          return { id: id, label: it[0], ar: AR[it[0]] || '', key: isKey(it[1]) ? it[1] : '', hint: isKey(it[1]) ? '' : it[1], act: MAP[it[0]] || 'na', cur: !!it[2], hidden: false, sub: sub };
        })
      }))
    }));
    const set = menus.find((m) => m.id === 'settings');
    if (set) { set.sections.push({ id: 'settings/interface', title: 'Interface', ar: AR['Interface'] || 'الواجهة', hidden: false, items: [{ id: 'settings.menu-studio', label: 'Menu Studio…', ar: AR['Menu Studio…'] || 'استوديو القوائم…', key: 'Ctrl+Shift+M', hint: '', act: 'ms:open', hidden: false, sub: [] }] }); }
    return { v: 2, menus: menus };
  }


  // Simple default menu (v3): six menus, every item works, sub menus keep the long lists out of sight.
  __msSimple() {
    const T = (en, ar) => ({ en: en, ar: ar });
    const I = (id, en, ar, act, key, sub, cur) => ({ id: id, label: en, ar: ar, key: key || '', hint: '', act: act, cur: !!cur, hidden: false, sub: (sub || []).map((x) => ({ id: id + '.' + x[0], label: x[1], ar: x[2], key: x[4] || '', hint: '', act: x[3], hidden: false, sub: [] })) });
    const S = (id, t, items) => ({ id: id, title: t.en, ar: t.ar, hidden: false, items: items });
    const M = (id, en, ar, mn, kind, secs) => ({ id: id, label: en, ar: ar, mn: mn, kind: kind, hidden: false, sections: secs });
    const menus = [
      M('file', 'File', 'ملف', 0, 'list', [
        S('file/workspace', T('Workspace', 'مساحة العمل'), [
          I('file.new', 'New workspace', 'مساحة عمل جديدة', 'ws:new', 'Ctrl+Alt+N'),
          I('file.open', 'Open workspace…', 'فتح مساحة عمل…', 'ws:open', 'Ctrl+O'),
          I('file.save', 'Save workspace', 'حفظ مساحة العمل', 'ws:save', 'Ctrl+S'),
          I('file.saveas', 'Save workspace as…', 'حفظ مساحة العمل باسم…', 'ws:saveas', 'Ctrl+Shift+S')
        ]),
        S('file/share', T('Export & import', 'التصدير والاستيراد'), [
          I('file.export', 'Export workspace…', 'تصدير مساحة العمل…', 'ws:export'),
          I('file.import', 'Import workspace…', 'استيراد مساحة عمل…', 'ws:import')
        ]),
        S('file/app', T('Application', 'التطبيق'), [
          I('file.settings', 'Settings…', 'الإعدادات…', 'set:open', 'Ctrl+,'),
          I('file.print', 'Print', 'طباعة', 'x:print', 'Ctrl+P')
        ])
      ]),
      M('market', 'Market', 'السوق', 0, 'list', [
        S('market/watch', T('Watch', 'المراقبة'), [
          I('market.market-watch', 'Market Watch', 'مراقبة السوق', 'view:watch', '', null, true),
          I('market.my-watch', '★ My Watch', '★ قائمتي', 'mw:my'),
          I('market.us-market', 'US Market', 'السوق الأمريكية', 'mw:us'),
          I('market.heat-map', 'Heat map', 'الخريطة الحرارية', 'mw:heat'),
          I('market.markets', 'Markets', 'الأسواق', 'mk:all', '', [['all', 'All markets', 'جميع الأسواق', 'mk:all'], ['main', 'Main Market', 'السوق الرئيسية', 'mk:main'], ['nomu', 'Nomu-Parallel Market', 'نمو - السوق الموازية', 'mk:nomu'], ['sukuk', 'Sukuk & Bonds Market', 'سوق الصكوك والسندات', 'mk:sukuk'], ['futures', 'Futures Market', 'سوق العقود المستقبلية', 'mk:futures'], ['options', 'Option Market', 'سوق عقود الخيارات', 'mk:options']])
        ]),
        S('market/live', T('Live market', 'السوق المباشر'), [
          I('market.market-time-sales', 'Market Time & Sales', 'سجل صفقات السوق', 'win:mts'),
          I('market.ai-summary', '✦ AI market summary', '✦ ملخص السوق بالذكاء الاصطناعي', 'ai:market')
        ])
      ]),
      M('trade', 'Trade', 'تداول', 0, 'trade', [
        S('trade/orders', T('Orders', 'الأوامر'), [I('trade.buy', 'Buy', 'شراء', 'win:buy'), I('trade.sell', 'Sell', 'بيع', 'win:sell')]),
        S('trade/account', T('Account', 'الحساب'), [I('trade.portfolio', 'Portfolio ✦ AI', 'المحفظة ✦ ذكاء اصطناعي', 'view:portfolio')])
      ]),
      M('quote', 'Quote', 'الأسعار', 0, 'list', [
        S('quote/symbol', T('Selected symbol', 'الرمز المحدد'), [
          I('quote.detail-quote', 'Detail quote', 'عرض السعر التفصيلي', 'win:dq'),
          I('quote.depth-by-price', 'Depth by price', 'العمق حسب السعر', 'win:dbp'),
          I('quote.depth-by-order', 'Depth by order', 'العمق حسب الأوامر', 'win:dbo'),
          I('quote.time-and-sales', 'Time and Sales', 'سجل الصفقات', 'win:ts'),
          I('quote.cash-flow', 'Cash flow', 'التدفق النقدي', 'win:cf')
        ]),
        S('quote/windows', T('Windows', 'النوافذ'), [
          I('quote.trading-layout', 'Trading layout', 'تخطيط التداول', 'win:layout'),
          I('quote.close-all', 'Close all windows', 'إغلاق جميع النوافذ', 'win:close')
        ])
      ]),
      M('analyze', 'Analyze', 'تحليل', 0, 'list', [
        S('analyze/tools', T('Charts & scans', 'الرسوم والمسح'), [
          I('analyze.pro-chart', 'Pro Chart', 'الرسم البياني المتقدم', 'view:chart'),
          I('analyze.scanner', 'Pro Scanner', 'الماسح المتقدم', 'view:scanner'),
          I('analyze.formula', 'Formula builder', 'منشئ المعادلات', 'view:formula'),
          I('analyze.studies', 'Studies library', 'مكتبة المؤشرات', 'view:library')
        ]),
        S('analyze/market', T('Market analysis', 'تحليل السوق'), [
          I('analyze.auctions', 'Theoretical auctions', 'المزادات النظرية', 'view:auctions'),
          I('analyze.reports', 'Reports', 'التقارير', 'view:reports', 'Ctrl+R'),
          I('analyze.ask-ai', '✦ Ask PRO AI', '✦ اسأل PRO AI', 'ai:ask')
        ])
      ]),
      M('tools', 'Tools', 'الأدوات', 1, 'list', [
        S('tools/excel', T('Live data & export', 'البيانات المباشرة والتصدير'), [
          I('tools.export', 'Export…', 'تصدير…', 'x:export', 'Ctrl+E'),
          I('tools.link-excel', 'Link to Excel (live)', 'ربط مع Excel (مباشر)', 'x:link'),
          I('tools.dfn-api', 'DFN Client API…', 'واجهة DFN البرمجية…', 'x:api'),
          I('tools.live-excel', 'Live from Excel workbook…', 'بيانات مباشرة من مصنف Excel…', 'x:feed'),
          I('tools.print', 'Print', 'طباعة', 'x:print', 'Ctrl+P')
        ]),
        S('tools/lists', T('Lists & rules', 'القوائم والقواعد'), [
          I('tools.watch-lists', 'Watch lists…', 'قوائم المراقبة…', 'mw:lists'),
          I('tools.highlight-rules', 'Highlight rules…', 'قواعد التمييز…', 'mw:rules')
        ])
      ]),
      M('view', 'View', 'العرض', 0, 'list', [
        S('view/screen', T('Screen', 'الشاشة'), [
          I('view.tasi', 'TASI index panel', 'لوحة مؤشر تاسي', 'ui:tasi', 'Alt+I'),
          I('view.focus', 'Focus mode', 'وضع التركيز', 'ui:focus'),
          I('view.size', 'View size', 'حجم العرض', 'ui:M', '', [['s', 'Small (S)', 'صغير (S)', 'ui:S'], ['m', 'Medium (M)', 'متوسط (M)', 'ui:M'], ['l', 'Large (L)', 'كبير (L)', 'ui:L']]),
          I('view.theme', 'Theme', 'المظهر', 'ui:theme', '', [['bright', 'Bright theme', 'المظهر الفاتح', 'ui:bright'], ['dark', 'Dark theme', 'المظهر الداكن', 'ui:dark']]),
          I('view.language', 'Language · عربي', 'اللغة · English', 'ui:lang')
        ]),
        S('view/watch', T('Market Watch', 'مراقبة السوق'), [
          I('view.customize', 'Customize Market Watch…', 'تخصيص مراقبة السوق…', 'mw:custom'),
          I('view.columns', 'Columns…', 'الأعمدة…', 'mw:cols'),
          I('view.layouts', 'Saved layouts…', 'التخطيطات المحفوظة…', 'mw:lay')
        ]),
        S('view/me', T('Me', 'حسابي'), [
          I('view.profile', 'Profile', 'الملف الشخصي', 'view:profile'),
          I('settings.menu-studio', 'Menu Studio…', 'استوديو القوائم…', 'ms:open', 'Ctrl+Shift+M')
        ])
      ])
    ];
    return { v: 5, menus: menus };
  }

  __msTemplate(kind) {
    if (kind === 'simple') { return this.__msSimple(); }
    const t = this.__msClassic();
    if (kind === 'working' || kind === 'minimal') { t.menus.forEach((m) => m.sections.forEach((s) => s.items.forEach((it) => { if (it.act === 'na') { it.hidden = true; } it.sub.forEach((x) => { if (x.act === 'na') { x.hidden = true; } }); }))); }
    if (kind === 'minimal') { t.menus.forEach((m) => { if (['file', 'help', 'analyze'].indexOf(m.id) >= 0) { m.hidden = true; } }); }
    t.v = 4;
    return t;
  }

  __msTree() {
    const st = this.state || {};
    if (st.msTree) { return st.msTree; }
    if (!this.__msLoaded) {
      this.__msLoaded = true;
      try {
        const raw = window.localStorage.getItem('sts.menuPrefs');
        if (raw) { const o = JSON.parse(raw); if (o && o.tree && Array.isArray(o.tree.menus)) { this.__msMigrate(o.tree); this.__msBootTree = o.tree; this.__msBootProfiles = o.profiles || []; setTimeout(() => this.setState({ msTree: this.__msBootTree, msProfiles: this.__msBootProfiles }), 0); return o.tree; } }
      } catch (err) { /* storage blocked */ }
    }
    return this.__msBootTree || this.__msDef || (this.__msDef = this.__msDefault());
  }

  __msMigrate(tree) { this.__msMigrate0(tree); this.__msAddFile(tree); }

  __msAddFile(tree) {
    const has = tree.menus.some((m) => m.sections.some((s) => s.items.some((it) => /^ws:/.test(it.act || '') || (it.sub || []).some((x) => /^ws:/.test(x.act || '')))));
    if (!has) { const f = this.__msSimple().menus.find((m) => m.id === 'file'); const old = tree.menus.find((m) => m.id === 'file'); if (old) { old.hidden = false; old.sections = f.sections.concat(old.sections); } else { tree.menus.unshift(f); } }
    tree.v = 5;
  }

  __msMigrate0(tree) {
    if ((tree.v || 1) === 3) {
      const has = tree.menus.some((m) => m.sections.some((s) => s.items.some((it) => it.act === 'x:api')));
      const tm = tree.menus.find((m) => m.id === 'tools'); const sx = tm && (tm.sections.find((s) => s.id === 'tools/excel') || tm.sections[0]);
      if (!has && sx) { sx.items.unshift({ id: 'tools.dfn-api', label: 'DFN Client API…', ar: 'واجهة DFN البرمجية…', key: '', hint: '', act: 'x:api', hidden: false, sub: [] }); }
      tree.v = 4; return;
    }
    if ((tree.v || 1) >= 4) { return; }
    if ((tree.v || 1) === 2) {
      const strip = (t) => JSON.stringify(t.menus, (k, v) => (k === 'ar' ? undefined : v));
      if (strip(tree) === strip(this.__msClassic())) { const n = this.__msSimple(); tree.menus = n.menus; tree.v = 4; this.__msMigrated = true; return; }
      tree.v = 4; return;
    }
    const D = this.__msClassic(); const have = {};
    tree.menus.forEach((m) => m.sections.forEach((s) => s.items.forEach((it) => { have[it.act] = true; })));
    D.menus.forEach((dm) => dm.sections.forEach((ds) => ds.items.forEach((it) => {
      if (['win:mts', 'mw:us'].indexOf(it.act) < 0 || have[it.act]) { return; }
      const m = tree.menus.find((x) => x.id === dm.id); if (!m) { return; }
      const s = m.sections.find((x) => x.id === ds.id) || m.sections[0]; if (s) { s.items.push(JSON.parse(JSON.stringify(it))); }
    })));
    tree.v = 4;
  }

  __msSave(tree, profiles) {
    const st = this.state || {};
    try { window.localStorage.setItem('sts.menuPrefs', JSON.stringify({ tree: tree || this.__msTree(), profiles: profiles || st.msProfiles || [] })); } catch (err) { /* storage blocked */ }
  }

  __msCommit(tree, coalesce) {
    const st = this.state || {};
    const prev = this.__msTree();
    const now = Date.now();
    const same = coalesce && this.__msLastEdit && this.__msLastEdit.k === coalesce && now - this.__msLastEdit.t < 1500;
    this.__msLastEdit = coalesce ? { k: coalesce, t: now } : null;
    const hist = same ? (st.msHist || []) : (st.msHist || []).concat([prev]).slice(-60);
    this.setState({ msTree: tree, msHist: hist, msFuture: [] });
    this.__msSave(tree);
  }

  __msFind(tree, id) {
    for (let mi = 0; mi < tree.menus.length; mi += 1) {
      const m = tree.menus[mi];
      if (m.id === id) { return { kind: 'menu', m: m, arr: tree.menus, idx: mi }; }
      for (let si = 0; si < m.sections.length; si += 1) {
        const s = m.sections[si];
        if (s.id === id) { return { kind: 'sec', m: m, s: s, arr: m.sections, idx: si }; }
        for (let ii = 0; ii < s.items.length; ii += 1) {
          const it = s.items[ii];
          if (it.id === id) { return { kind: 'item', m: m, s: s, it: it, arr: s.items, idx: ii }; }
          for (let xi = 0; xi < (it.sub || []).length; xi += 1) { if (it.sub[xi].id === id) { return { kind: 'sub', m: m, s: s, parent: it, it: it.sub[xi], arr: it.sub, idx: xi }; } }
        }
      }
    }
    return null;
  }

  __msPath(tree, id) {
    const f = this.__msFind(tree, id);
    if (!f) { return ''; }
    const parts = [this.__msNm(f.m)];
    if (f.s) { parts.push(this.__msNm(f.s, 'title')); }
    if (f.parent) { parts.push(this.__msNm(f.parent)); }
    if (f.it) { parts.push(this.__msNm(f.it)); }
    return parts.join(' › ');
  }

  __msUid(p) { this.__msSeq = (this.__msSeq || 0) + 1; return (p || 'u') + Date.now().toString(36) + this.__msSeq; }

  __msOpen(tab) { this.setState({ msOpen: true, msNc: null, menu: '', ctx: '', czOpen: false, msTab: tab || (this.state || {}).msTab || 'build' }); }

  __msRun(it) {
    const act = (it && it.act) || 'na';
    const st = this.state || {};
    const sel = st.sel || '1020';
    if (!this.__fnOn(act)) { this.setState({ menu: '', msFly: '' }); this.flash(this.__fnLabel(this.__fnOfAct(act)) + ' is turned off · Settings › Functions'); return; }
    if (act === 'view:chart') { window.__stsChartSym = sel; }
    const i = act.indexOf(':');
    const k = i < 0 ? act : act.slice(0, i);
    const v = i < 0 ? '' : act.slice(i + 1);
    const P = this.__mwPrefs ? this.__mwPrefs() : (st.mw || {});
    this.setState({ menu: '', msFly: '' });
    if (k === 'view') {
      if (v === 'watch') { return; }
      try { if (window.PRO13 && window.PRO13.has(v)) { window.PRO13.mount(v); return; } } catch (err) { /* canvas */ }
      this.flash('Open the Smart Ticker · ' + this.__msActLabel(act) + ' board on the canvas');
      return;
    }
    if (k === 'win') {
      if (v === 'layout') { this.setState({ wins: this.tradingLayout(st.cmW), winSeq: 4 }); return; }
      if (v === 'close') { this.setState({ wins: [] }); return; }
      if (v === 'buy' || v === 'sell') { this.openWin('tk', sel, { side: v, price: null }); return; }
      if (v === 'cf') { this.openWin('dq', sel, { tab: 'cash' }); return; }
      this.openWin(v, sel); return;
    }
    if (k === 'mw') {
      if (v === 'custom') { this.setState({ czOpen: true }); }
      else if (['cols', 'look', 'rules', 'lists', 'lay'].indexOf(v) >= 0) { this.setState({ czOpen: true, czTab: v }); }
      else if (v === 'my' || v === 'all' || v === 'us') { this.setState({ list: v, qf: 'all' }); }
      else if (v === 'heat' || v === 'grid') { this.setState({ view: v }); }
      return;
    }
    if (k === 'mk') { this.setState({ market: v }); return; }
    if (k === 'x') { if (v === 'api') { this.__apiOpen(); return; } if (v === 'print') { try { window.print(); } catch (err) { /* blocked */ } return; } this.openXport({ tab: v }); return; }
    if (k === 'ui') {
      if (v === 'theme' || v === 'bright' || v === 'dark') { const t = v === 'theme' ? ((st.theme || 'bright') === 'dark' ? 'bright' : 'dark') : v; this.setState({ theme: t }); if (this.__mwSave) { this.__mwSave(P, { theme: t }); } return; }
      if (v === 'lang') { try { const I = window.__stsI18n; if (I) { I.set(I.lang === 'ar' ? 'en' : 'ar'); } } catch (err) { /* ignore */ } return; }
      if (v === 'S' || v === 'M' || v === 'L') { this.setState({ density: v, text: v }); if (this.__mwSave) { this.__mwSave(P, { density: v, text: v }); } return; }
      if (v === 'focus' && this.__mwSet) { this.__mwSet({ focus: !P.focus }); }
      if (v === 'tasi' && this.__mwSet) { this.__mwSet({ ticker: !P.ticker, focus: P.ticker ? P.focus : false }); }
      return;
    }
    if (k === 'ai') { this.openAI(v === 'market' ? 'Summarize the Saudi market today: breadth, the biggest movers and where the cash is flowing.' : ''); return; }
    if (k === 'ms') { this.__msOpen(); return; }
    if (k === 'ws') { this.__wsRun(v); return; }
    if (k === 'set') { this.__setOpen(); return; }
    if (k === 'url') {
      const u = String((it && it.url) || '').trim();
      if (!/^https?:\/\//i.test(u)) { this.flash('This item has no web link yet. Add one in Menu Studio.'); return; }
      try { window.open(u, '_blank', 'noopener'); } catch (err) { this.flash('The browser blocked the new tab'); }
      return;
    }
    this.setState({ msNc: { id: it && it.id, label: (it && it.label) || 'This function', path: it && it.id ? this.__msPath(this.__msTree(), it.id) : '' } });
  }

  __msCombo(e) {
    const k = e.key;
    if (!k || ['Control', 'Shift', 'Alt', 'Meta'].indexOf(k) >= 0) { return ''; }
    const key = /^F\d{1,2}$/.test(k) ? k : k === ' ' ? 'Space' : k.length === 1 ? k.toUpperCase() : k;
    return (e.ctrlKey || e.metaKey ? 'Ctrl+' : '') + (e.altKey ? 'Alt+' : '') + (e.shiftKey ? 'Shift+' : '') + key;
  }

  __msBoot() {
    if (this.__msBooted) { return; }
    this.__msBooted = true;
    const self = this;
    try {
      if (window.__msKeyHandler) { window.removeEventListener('keydown', window.__msKeyHandler, true); }
      window.__msKeyHandler = (e) => {
        if (!document.querySelector('[data-ms-bar]')) { return; }
        const st = self.state || {};
        const combo = self.__msCombo(e);
        if (!combo) { return; }
        if (st.msRec) {
          e.preventDefault(); e.stopPropagation();
          if (combo === 'Escape') { self.setState({ msRec: false }); return; }
          const t = JSON.parse(JSON.stringify(self.__msTree())); const f = self.__msFind(t, st.msRec);
          if (f && f.it) { f.it.key = combo === 'Backspace' || combo === 'Delete' ? '' : combo; self.__msCommit(t); }
          self.setState({ msRec: false });
          return;
        }
        const tg = e.target;
        if (tg && (tg.closest && tg.closest('input, textarea, select, [contenteditable="true"]'))) { return; }
        if (['Ctrl+C', 'Ctrl+V', 'Ctrl+X', 'Ctrl+A', 'Ctrl+Z', 'Ctrl+Y', 'Ctrl+F'].indexOf(combo) >= 0) { return; }
        if (combo === 'Escape' && (st.msOpen || st.msNc)) { self.setState({ msOpen: false, msNc: null }); return; }
        let hit = null;
        self.__msTree().menus.forEach((m) => { if (m.hidden) { return; } m.sections.forEach((s) => { if (s.hidden) { return; } s.items.forEach((it) => { [it].concat(it.sub || []).forEach((x) => { if (!hit && !x.hidden && x.key === combo && x.act !== 'na') { hit = x; } }); }); }); });
        if (hit) { e.preventDefault(); e.stopPropagation(); self.__msRun(hit); }
      };
      window.addEventListener('keydown', window.__msKeyHandler, true);
    } catch (err) { /* no window */ }
  }

  // Menu bar values (replaces the fixed menu list): hidden items are skipped, sub menus open as fly-outs.
  __msBar(openMenu) {
    this.__msBoot();
    const st = this.state || {};
    const ar = this.__msIsAr();
    const L = (o) => (ar && o.ar ? o.ar : o.label);
    const fly = st.msFly || '';
    const itemV = (it) => {
      const subs = (it.sub || []).filter((x) => !x.hidden && this.__fnOn(x.act));
      const na = it.act === 'na' && !subs.length;
      return {
        label: L(it), key: it.key || it.hint || '', na: na,
        color: it.cur ? 'var(--acc)' : na ? 'var(--ink2)' : 'var(--ink)',
        tip: na ? 'Not connected yet' : this.__msActLabel(it.act),
        hasSub: subs.length > 0, subOpen: subs.length > 0 && fly === it.id, bg: subs.length > 0 && fly === it.id ? 'var(--sel)' : 'transparent',
        hover: () => { const want = subs.length ? it.id : ''; if ((this.state || {}).msFly !== want) { this.setState({ msFly: want }); } },
        pick: () => { if (subs.length) { this.setState({ msFly: fly === it.id ? '' : it.id }); return; } this.__msRun(it); },
        subs: subs.map((x) => ({ label: L(x), key: x.key || x.hint || '', na: x.act === 'na', color: x.act === 'na' ? 'var(--ink2)' : 'var(--ink)', tip: x.act === 'na' ? 'Not connected yet' : this.__msActLabel(x.act), pick: () => this.__msRun(x) }))
      };
    };
    return this.__msTree().menus.filter((m) => !m.hidden).map((m) => {
      const open = m.id === openMenu;
      const lab = L(m);
      const mn = ar ? -1 : Math.max(0, Math.min((m.mn || 0), lab.length - 1));
      const secs = m.sections.filter((s) => !s.hidden && s.items.some((it) => !it.hidden && this.__fnOn(it.act))).map((s, si) => ({
        title: ar && s.ar ? s.ar : s.title, divider: si === 0 ? 'transparent' : 'var(--rule)',
        items: s.items.filter((it) => !it.hidden && this.__fnOn(it.act)).map(itemV)
      }));
      return {
        pre: mn < 0 ? lab : lab.slice(0, mn), key: mn < 0 ? '' : lab.charAt(mn), rest: mn < 0 ? '' : lab.slice(mn + 1),
        open: open, mega: open && m.kind === 'trade', plain: open && m.kind !== 'trade' && secs.length > 0,
        bg: open ? 'var(--sel)' : 'transparent', color: open ? 'var(--acc)' : 'var(--ink)', ring: open ? 'inset 0 -2px 0 var(--acc)' : 'none',
        pick: () => this.setState({ menu: open ? '' : m.id, msFly: '', ctx: '', colsOpen: false, sectorOpen: false, tradeFind: '', tradeArm: false }),
        sections: secs
      };
    });
  }

  // ---------- AI menu builder ----------
  __msOpsText(op, tree) {
    const ar = this.__msIsAr();
    const nm = (id) => { const f = this.__msFind(tree, id); return f ? (f.it ? this.__msNm(f.it) : f.kind === 'sec' ? this.__msNm(f.s, 'title') : this.__msNm(f.m)) : (op.menuLabel || id); };
    const lab = (o) => (ar && o.ar ? o.ar : o.label || o.title || '');
    const act = (x) => this.__msT(this.__msActLabel(x));
    const q = (x) => (ar ? '«' + x + '»' : '“' + x + '”');
    switch (op.op) {
      case 'addMenu': return (ar ? 'إضافة قائمة ' : 'Add menu ') + q(lab(op));
      case 'addSection': return (ar ? 'إضافة قسم ' + q(lab(op)) + ' إلى ' : 'Add section ' + q(lab(op)) + ' to ') + nm(op.menu);
      case 'addItem': return (ar ? 'إضافة ' : 'Add ') + q(lab(op)) + ' → ' + act(op.act) + (ar ? ' (في ' : ' (in ') + (op.menuLabel || nm(op.menu)) + (op.key ? ', ' + op.key : '') + ')';
      case 'move': return (ar ? 'نقل ' + q(nm(op.item)) + ' إلى ' : 'Move ' + q(nm(op.item)) + ' to ') + (op.menuLabel || nm(op.menu));
      case 'hide': return (ar ? 'إخفاء ' : 'Hide ') + q(nm(op.target));
      case 'show': return (ar ? 'إظهار ' : 'Show ') + q(nm(op.target));
      case 'rename': return ar ? 'إعادة تسمية ' + q(nm(op.target)) + ' إلى ' + q(lab(op)) : 'Rename ' + q(nm(op.target)) + ' to ' + q(op.label);
      case 'shortcut': return (ar ? 'اختصار ' + op.key + ' لـ ' : 'Shortcut ' + op.key + ' for ') + q(nm(op.item));
      case 'order': return (ar ? 'ترتيب شريط القوائم: ' : 'Menu bar order: ') + op.menus.map((x) => nm(x)).join(' · ');
      default: return op.op;
    }
  }

  __msApplyOps(tree, ops) {
    const t = JSON.parse(JSON.stringify(tree));
    const slug = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const newIds = {};
    const rid = (x) => newIds[x] || x;
    let n = 0;
    ops.forEach((op) => {
      if (op.op === 'addMenu') {
        const id = this.__msUid('m'); newIds[op.id || op.label] = id;
        const sid = id + '/main';
        newIds[(op.id || op.label) + '/main'] = sid;
        t.menus.push({ id: id, label: String(op.label).slice(0, 24), ar: String(op.ar || '').slice(0, 24), mn: 0, kind: 'list', hidden: false, sections: [{ id: sid, title: String(op.section || op.label).slice(0, 30), ar: String(op.sectionAr || op.ar || '').slice(0, 30), hidden: false, items: [] }] });
        n += 1; return;
      }
      if (op.op === 'order') {
        const ids = op.menus.map(rid);
        const by = {}; t.menus.forEach((m) => { by[m.id] = m; });
        const first = ids.map((x) => by[x]).filter(Boolean);
        t.menus = first.concat(t.menus.filter((m) => ids.indexOf(m.id) < 0)); n += 1; return;
      }
      if (op.op === 'addSection') {
        const f = this.__msFind(t, rid(op.menu)); if (!f || f.kind !== 'menu') { return; }
        const id = this.__msUid('s'); newIds[op.id || op.title] = id;
        f.m.sections.push({ id: id, title: String(op.title).slice(0, 30), ar: String(op.ar || '').slice(0, 30), hidden: false, items: [] }); n += 1; return;
      }
      if (op.op === 'addItem') {
        let f = this.__msFind(t, rid(op.section || ''));
        if (!f || f.kind !== 'sec') { const fm = this.__msFind(t, rid(op.menu || '')); if (fm && fm.kind === 'menu') { if (!fm.m.sections.length) { fm.m.sections.push({ id: this.__msUid('s'), title: fm.m.label, ar: fm.m.ar || '', hidden: false, items: [] }); } f = { s: fm.m.sections[0] }; } }
        if (!f || !f.s) { return; }
        const acts = this.__msActions().map((a) => a[0]);
        f.s.items.push({ id: this.__msUid('i'), label: String(op.label).slice(0, 48), ar: String(op.ar || '').slice(0, 48), key: String(op.key || '').slice(0, 20), hint: '', act: acts.indexOf(op.act) >= 0 ? op.act : 'na', url: op.url || '', hidden: false, sub: [] });
        n += 1; return;
      }
      if (op.op === 'move') {
        const src = this.__msFind(t, op.item); if (!src || !src.it) { return; }
        let dst = this.__msFind(t, rid(op.section || ''));
        if (!dst || dst.kind !== 'sec') { const fm = this.__msFind(t, rid(op.menu || '')); if (fm && fm.kind === 'menu' && fm.m.sections.length) { dst = { s: fm.m.sections[0] }; } else if (fm && fm.s) { dst = { s: fm.s }; } }
        if (!dst || !dst.s) { return; }
        src.arr.splice(src.idx, 1); const moved = Object.assign({}, src.it, { sub: src.it.sub || [] }); dst.s.items.push(moved); n += 1; return;
      }
      if (op.op === 'hide' || op.op === 'show') {
        const f = this.__msFind(t, rid(op.target)); if (!f) { return; }
        const o = f.it || (f.kind === 'sec' ? f.s : f.m); o.hidden = op.op === 'hide'; n += 1; return;
      }
      if (op.op === 'rename') {
        const f = this.__msFind(t, rid(op.target)); if (!f) { return; }
        const o = f.it || (f.kind === 'sec' ? f.s : f.m);
        if (f.kind === 'sec') { o.title = String(op.label).slice(0, 30); } else { o.label = String(op.label).slice(0, 48); }
        if (op.ar) { o.ar = String(op.ar).slice(0, 48); }
        n += 1; return;
      }
      if (op.op === 'shortcut') { const f = this.__msFind(t, op.item); if (f && f.it) { f.it.key = String(op.key).slice(0, 20); n += 1; } }
    });
    return { tree: t, n: n };
  }

  __msOffline(text, tree) {
    const A = this.__msIsAr();
    // Rule-based fallback when Claude is not available: understands the common requests.
    const q = String(text || '').trim();
    const low = q.toLowerCase();
    const ops = [];
    const all = [];
    tree.menus.forEach((m) => { all.push({ id: m.id, label: m.label, ar: m.ar, kind: 'menu' }); m.sections.forEach((s) => s.items.forEach((it) => { all.push({ id: it.id, label: it.label, ar: it.ar, act: it.act, kind: 'item', menu: m.id }); (it.sub || []).forEach((x) => all.push({ id: x.id, label: x.label, ar: x.ar, act: x.act, kind: 'item', menu: m.id })); })); });
    const norm = (s) => String(s || '').toLowerCase().replace(/[…✦·]/g, ' ').replace(/\s+/g, ' ').trim();
    const findOne = (name, kind) => {
      const nn = norm(name); if (!nn) { return null; }
      const pool = all.filter((x) => !kind || x.kind === kind);
      return pool.find((x) => norm(x.label) === nn || norm(x.ar) === nn) || pool.find((x) => norm(x.label).indexOf(nn) === 0 || (x.ar && norm(x.ar).indexOf(nn) === 0)) || pool.find((x) => norm(x.label).indexOf(nn) >= 0 || (x.ar && norm(x.ar).indexOf(nn) >= 0)) || null;
    };
    const findAct = (name) => { const nn = norm(name); const a = this.__msActions().filter((x) => x[0] !== 'na'); return a.find((x) => norm(x[1]) === nn) || a.find((x) => norm(x[1]).indexOf(nn) >= 0 || nn.indexOf(norm(x[1])) >= 0) || null; };
    const splitList = (s) => s.split(/,|\band\b|،|\sو\s/).map((x) => x.trim()).filter(Boolean);
    let m;
    if (/(hide|remove).*(not connected|placeholder|unavailable|not working)|إخفاء.*(غير متصل|غير المتصلة)/i.test(q)) {
      all.filter((x) => x.kind === 'item' && x.act === 'na').forEach((x) => ops.push({ op: 'hide', target: x.id }));
      return { ops: ops, summary: A ? 'إخفاء كل الوظائف غير المتصلة بعد (' + ops.length + ' عنصر).' : 'Hide every function that is not connected yet (' + ops.length + ' items).' };
    }
    if (/^(show|unhide) (all|everything)|إظهار الكل/i.test(q)) {
      const hidden = []; tree.menus.forEach((mm) => { if (mm.hidden) { hidden.push(mm.id); } mm.sections.forEach((s) => s.items.forEach((it) => { if (it.hidden) { hidden.push(it.id); } })); });
      hidden.forEach((id) => ops.push({ op: 'show', target: id }));
      return { ops: ops, summary: A ? 'إظهار كل العناصر المخفية (' + ops.length + ').' : 'Show everything that is hidden (' + ops.length + ').' };
    }
    if ((m = low.match(/(?:create|add|make|new|build)\s+(?:a |an |my )?(?:new )?["“]?([a-z0-9 &'-]+?)["”]?\s+menu(?:\s+(?:with|containing|for|that has)\s+(.+))?$/i))) {
      const name = m[1].replace(/\b\w/g, (c) => c.toUpperCase()).trim();
      ops.push({ op: 'addMenu', id: 'NEW', label: name, ar: '' });
      if (m[2]) {
        splitList(m[2]).forEach((w) => {
          const it = findOne(w, 'item'); const a = findAct(w);
          if (it) { ops.push({ op: 'addItem', menu: 'NEW', menuLabel: name, label: it.label, ar: it.ar || '', act: it.act }); }
          else if (a) { ops.push({ op: 'addItem', menu: 'NEW', menuLabel: name, label: a[1], ar: '', act: a[0] }); }
          else { ops.push({ op: 'addItem', menu: 'NEW', menuLabel: name, label: w.replace(/\b\w/g, (c) => c.toUpperCase()), ar: '', act: 'na' }); }
        });
      }
      return { ops: ops, summary: A ? 'قائمة جديدة «' + name + '»' + (ops.length > 1 ? ' تضم ' + (ops.length - 1) + ' عناصر.' : '.') : 'New “' + name + '” menu' + (ops.length > 1 ? ' with ' + (ops.length - 1) + ' items.' : '.') };
    }
    if ((m = q.match(/^(?:أنشئ|انشئ|أضف|اضف|اعمل)\s+(?:لي\s+)?قائمة\s+(?:جديدة\s+)?(?:باسم\s+)?(.+?)(?:\s+(?:تضم|فيها|بها|مع|تحتوي على)\s+(.+))?$/))) {
      const name = m[1].trim();
      ops.push({ op: 'addMenu', id: 'NEW', label: name, ar: name });
      if (m[2]) {
        splitList(m[2]).forEach((w) => {
          const it = findOne(w, 'item');
          if (it) { ops.push({ op: 'addItem', menu: 'NEW', menuLabel: name, label: it.label, ar: it.ar || '', act: it.act }); }
          else { ops.push({ op: 'addItem', menu: 'NEW', menuLabel: name, label: w, ar: w, act: 'na' }); }
        });
      }
      return { ops: ops, summary: 'قائمة جديدة «' + name + '»' + (ops.length > 1 ? ' تضم ' + (ops.length - 1) + ' عناصر.' : '.') };
    }
    if ((m = q.match(/^(?:أخف|اخف|إخفاء|اخفاء|أظهر|اظهر|إظهار|اظهار)\s+(.+)$/))) {
      const show = /ظهر|ظهار/.test(q.split(/\s+/)[0]);
      splitList(m[1]).forEach((w) => { const it = findOne(w); if (it) { ops.push({ op: show ? 'show' : 'hide', target: it.id }); } });
      if (ops.length) { return { ops: ops, summary: (show ? 'إظهار ' : 'إخفاء ') + ops.length + ' عنصر.' }; }
    }
    if ((m = low.match(/^(?:move|put)\s+(.+?)\s+(?:to|into|under|in)\s+(?:the\s+)?(.+?)(?:\s+menu)?$/i))) {
      const it = findOne(m[1], 'item'); const mm = findOne(m[2], 'menu');
      if (it && mm) { ops.push({ op: 'move', item: it.id, menu: mm.id }); return { ops: ops, summary: A ? 'نقل ' + this.__msT(it.label) + ' إلى ' + this.__msT(mm.label) + '.' : 'Move ' + it.label + ' to ' + mm.label + '.' }; }
    }
    if ((m = low.match(/^(?:put|move|make)\s+(.+?)\s+(?:menu\s+)?(first|last)$/i))) {
      const mm = findOne(m[1], 'menu');
      if (mm) { const ids = tree.menus.map((x) => x.id).filter((x) => x !== mm.id); ops.push({ op: 'order', menus: m[2] === 'first' ? [mm.id].concat(ids) : ids.concat([mm.id]) }); return { ops: ops, summary: A ? 'وضع ' + this.__msT(mm.label) + (m[2] === 'first' ? ' أولاً' : ' أخيراً') + ' في شريط القوائم.' : 'Put ' + mm.label + ' ' + m[2] + ' on the menu bar.' }; }
    }
    if ((m = q.match(/^rename\s+(.+?)\s+(?:to|as)\s+["“]?(.+?)["”]?$/i))) {
      const it = findOne(m[1]);
      if (it) { ops.push({ op: 'rename', target: it.id, label: m[2] }); return { ops: ops, summary: A ? 'إعادة تسمية ' + this.__msT(it.label) + '.' : 'Rename ' + it.label + '.' }; }
    }
    if ((m = q.match(/((?:ctrl|alt|shift)\s*\+\s*(?:(?:ctrl|alt|shift)\s*\+\s*)*(?:f\d{1,2}|[a-z0-9]))/i))) {
      const key = m[1].replace(/\s+/g, '').split('+').map((p) => (/^f\d+$/i.test(p) ? p.toUpperCase() : p.length === 1 ? p.toUpperCase() : p.charAt(0).toUpperCase() + p.slice(1).toLowerCase())).join('+');
      const rest = q.replace(m[1], ' ').replace(/\b(give|set|assign|add|make|use|shortcut|key|hotkey|the|a|for|to|as|with|of)\b/gi, ' ').trim();
      const it = findOne(rest, 'item');
      if (it) { ops.push({ op: 'shortcut', item: it.id, key: key }); return { ops: ops, summary: A ? 'اختصار ' + key + ' لـ ' + this.__msT(it.label) + '.' : 'Shortcut ' + key + ' for ' + it.label + '.' }; }
    }
    if ((m = q.match(/^(hide|remove|show|unhide)\s+(.+)$/i))) {
      const show = /show|unhide/i.test(m[1]);
      splitList(m[2]).forEach((w) => { const it = findOne(w); if (it) { ops.push({ op: show ? 'show' : 'hide', target: it.id }); } });
      if (ops.length) { return { ops: ops, summary: A ? (show ? 'إظهار ' : 'إخفاء ') + ops.length + ' عنصر.' : (show ? 'Show ' : 'Hide ') + ops.length + ' entr' + (ops.length === 1 ? 'y.' : 'ies.') }; }
    }
    return { ops: [], summary: 'The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.' };
  }

  __msAiRun(text) {
    const q = String(text != null ? text : (this.state || {}).msAiText || '').trim();
    if (!q) { return; }
    const tree = this.__msTree();
    const done = (res, via) => this.setState({ msAi: { busy: false, via: via, summary: res.summary || '', ops: res.ops || [], pick: (res.ops || []).map(() => true), q: q } });
    this.setState({ msAi: { busy: true, q: q, ops: [], pick: [] } });
    let s = null;
    const go = () => {
      if (!s) { setTimeout(() => done(this.__msOffline(q, tree), 'offline'), 250); return; }
      const acts = this.__msActions().filter((a) => a[0] !== 'na').map((a) => a[0] + ' = ' + a[1]).join('; ');
      const cur = tree.menus.map((m) => m.id + ' "' + m.label + '"' + (m.hidden ? ' [hidden]' : '') + (m.kind === 'trade' ? ' [built-in trading panel]' : '') + ': ' + m.sections.map((sc) => sc.id + ' "' + sc.title + '" {' + sc.items.map((it) => it.id + ' "' + it.label + '"' + (it.act === 'na' ? ' [not connected]' : '') + (it.hidden ? ' [hidden]' : '')).join(', ') + '}').join(' ')).join('\n');
      const prompt = ['You redesign the main menu of Smart Ticker (a Saudi stock trading terminal) for one trader. Turn the request into a short list of operations on the menu tree.',
        'Request: ' + q,
        'Current menu tree (menuId "Label": sectionId "Title" {itemId "Label"}):', cur,
        'Available actions (actionId = what it does): ' + acts + '; na = not connected yet (use only for a placeholder the user explicitly asks for).',
        'Operations (use only these): {"op":"addMenu","id":"NEW1","label":"…","ar":"Arabic label"} | {"op":"addSection","menu":"<menuId or NEW id>","id":"NEWS1","title":"…","ar":"…"} | {"op":"addItem","menu":"<menuId or NEW id>","section":"<sectionId, optional>","label":"…","ar":"…","act":"<actionId>","key":"optional shortcut like Ctrl+Shift+S"} | {"op":"move","item":"<itemId>","menu":"<menuId>","section":"<optional sectionId>"} | {"op":"hide","target":"<id>"} | {"op":"show","target":"<id>"} | {"op":"rename","target":"<id>","label":"…","ar":"…"} | {"op":"shortcut","item":"<itemId>","key":"Ctrl+…"} | {"op":"order","menus":["menuId", …]}',
        'Prefer reusing existing items (move) or adding items that point at existing actions. Always give Arabic labels in "ar" for anything you add or rename. At most 25 operations.',
        'Reply with only JSON: {"summary":"one sentence describing the change","ops":[…]}'];
      const p = this.__i18nPrompt ? this.__i18nPrompt(prompt.join('\n')) : prompt.join('\n');
      s.json(p, { cache: false }).then((r) => {
        const ok = ['addMenu', 'addSection', 'addItem', 'move', 'hide', 'show', 'rename', 'shortcut', 'order'];
        const ops = (r && Array.isArray(r.ops) ? r.ops : []).filter((o) => o && ok.indexOf(o.op) >= 0).slice(0, 25);
        ops.forEach((o) => { if (o.op === 'order' && !Array.isArray(o.menus)) { o.menus = []; } });
        if (!ops.length) { done(this.__msOffline(q, tree), 'offline'); return; }
        done({ ops: ops, summary: String((r && r.summary) || '').slice(0, 300) }, 'claude');
      }).catch(() => done(this.__msOffline(q, tree), 'offline'));
    };
    try {
      const w = window;
      if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((x) => { s = x || null; go(); }).catch(() => { s = null; go(); }); }
      else { go(); }
    } catch (err) { go(); }
  }

  // ---------- Studio panel values ----------
  __msVals() {
    const st = this.state || {};
    const tree = this.__msTree();
    const ar = this.__msIsAr();
    const clone = () => JSON.parse(JSON.stringify(tree));
    const commit = (t, k) => this.__msCommit(t, k);
    const acts = this.__msActions();
    let nItems = 0; let nOk = 0; let nNa = 0; let nHidden = 0;
    tree.menus.forEach((m) => m.sections.forEach((s) => s.items.forEach((it) => [it].concat(it.sub || []).forEach((x) => { nItems += 1; if (x.act === 'na') { nNa += 1; } else { nOk += 1; } if (x.hidden || s.hidden || m.hidden) { nHidden += 1; } }))));
    const ncPanel = st.msNc ? {
      on: true, label: st.msNc.label, path: st.msNc.path || '', canHide: !!(st.msNc.id && this.__msFind(tree, st.msNc.id)),
      total: nNa,
      hide: () => { const t = clone(); const f = this.__msFind(t, st.msNc.id); if (f && f.it) { f.it.hidden = true; commit(t); this.setState({ msNc: null }); this.flash('Hidden from your menu · Menu Studio can show it again', () => { const u = JSON.parse(JSON.stringify(this.__msTree())); const g = this.__msFind(u, f.it.id); if (g && g.it) { g.it.hidden = false; this.__msCommit(u); } }); } },
      studio: () => { const id = st.msNc.id; const f = id ? this.__msFind(tree, id) : null; this.setState({ msNc: null, msOpen: true, msTab: 'build', msM: f ? f.m.id : st.msM, msSelId: f ? id : st.msSelId }); },
      close: () => this.setState({ msNc: null })
    } : { on: false };
    if (!st.msOpen) { return { open: false, nc: ncPanel, openStudio: () => this.__msOpen() }; }

    const menuId = (st.msM && tree.menus.some((m) => m.id === st.msM)) ? st.msM : tree.menus[0].id;
    const selId = st.msSelId || menuId;
    const selF = this.__msFind(tree, selId) || this.__msFind(tree, menuId);
    const filter = st.msFilter || 'all';
    const L = (o) => o.label;
    const drag = (id) => (e) => { this.__msDrag = id; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', id); } catch (err) { /* ignore */ } };
    const over = (e) => { e.preventDefault(); };
    const moveTo = (srcId, dstId, where) => {
      if (!srcId || srcId === dstId) { return; }
      const t = clone(); const src = this.__msFind(t, srcId); const dst = this.__msFind(t, dstId);
      if (!src || !dst) { return; }
      if (src.kind === 'menu') { if (dst.kind !== 'menu') { return; } src.arr.splice(src.idx, 1); const d2 = this.__msFind(t, dstId); d2.arr.splice(d2.idx, 0, src.m); commit(t); return; }
      if (src.kind === 'sec') { const dm = dst.m; src.arr.splice(src.idx, 1); const d2 = this.__msFind(t, dstId); if (d2.kind === 'sec') { d2.arr.splice(d2.idx, 0, src.s); } else { dm.sections.push(src.s); } commit(t); return; }
      if (src.it && (src.it.sub || []).some((x) => x.id === dstId)) { return; }
      const moved = src.it; src.arr.splice(src.idx, 1);
      const d2 = this.__msFind(t, dstId);
      if (!d2) { return; }
      if (d2.kind === 'menu') { if (!d2.m.sections.length) { d2.m.sections.push({ id: this.__msUid('s'), title: d2.m.label, ar: d2.m.ar || '', hidden: false, items: [] }); } d2.m.sections[0].items.push(moved); }
      else if (d2.kind === 'sec') { d2.s.items.push(moved); }
      else if (where === 'into' && d2.kind === 'item') { (moved.sub || []).forEach((x) => d2.it.sub.push(x)); moved.sub = []; d2.it.sub.push(moved); }
      else if (d2.kind === 'sub' && (moved.sub || []).length) { const pi = d2.s.items.indexOf(d2.parent); d2.s.items.splice(pi + 1, 0, moved); }
      else { d2.arr.splice(d2.idx, 0, moved); }
      commit(t);
    };
    const drop = (id, where) => (e) => { e.preventDefault(); const src = this.__msDrag || (e.dataTransfer && e.dataTransfer.getData('text/plain')); this.__msDrag = null; moveTo(src, id, where); };
    const bump = (id, d) => () => { const t = clone(); const f = this.__msFind(t, id); if (!f) { return; } const j = f.idx + d; if (j < 0 || j >= f.arr.length) { return; } const x = f.arr.splice(f.idx, 1)[0]; f.arr.splice(j, 0, x); commit(t); };
    const toggle = (id) => () => { const t = clone(); const f = this.__msFind(t, id); if (!f) { return; } const o = f.it || (f.kind === 'sec' ? f.s : f.m); o.hidden = !o.hidden; commit(t); };
    const pick = (id, m) => () => this.setState(Object.assign({ msSelId: id, msRec: false }, m ? { msM: m } : {}));
    const stat = (x) => (x.act === 'na' ? { dot: '○', dotInk: 'var(--mute)', tip: 'Not connected yet' } : { dot: '●', dotInk: 'var(--up)', tip: 'Working · ' + this.__msActLabel(x.act) });

    const menusV = tree.menus.map((m, i) => {
      let c = 0; m.sections.forEach((s) => s.items.forEach((it) => { c += 1 + (it.sub || []).length; }));
      const on = m.id === menuId;
      return {
        label: L(m), arLabel: m.ar || '', count: m.kind === 'trade' ? 'panel' : String(c), hidden: !!m.hidden, eye: m.hidden ? '◌' : '◉', eyeTip: m.hidden ? 'Show on the menu bar' : 'Hide from the menu bar',
        bg: on ? 'var(--sel)' : 'transparent', ink: m.hidden ? 'var(--dim)' : on ? 'var(--acc)' : 'var(--ink)', bar: on ? 'var(--acc)' : 'transparent', deco: m.hidden ? 'line-through' : 'none',
        pick: pick(m.id, m.id), drag: drag(m.id), over: over, drop: drop(m.id), eyeClick: toggle(m.id),
        up: bump(m.id, -1), down: bump(m.id, 1), first: i === 0, last: i === tree.menus.length - 1
      };
    });

    const cur = tree.menus.find((m) => m.id === menuId);
    const rowV = (x, s, isSub, parent) => {
      const S = stat(x);
      const dim = (filter === 'ok' && x.act === 'na') || (filter === 'na' && x.act !== 'na');
      const on = x.id === selId;
      return {
        id: x.id, label: L(x), arLabel: x.ar || '', key: x.key || x.hint || '', act: x.act === 'na' ? 'Not connected yet' : this.__msActLabel(x.act) + (x.act === 'url' && x.url ? ' · ' + x.url : ''),
        dot: S.dot, dotInk: S.dotInk, dotTip: S.tip, isSub: isSub, indent: isSub ? '34px' : '8px', subCount: (x.sub || []).length ? '▸ ' + x.sub.length : '',
        bg: on ? 'var(--sel)' : 'transparent', ring: on ? 'inset 3px 0 0 var(--acc)' : 'none', op: dim ? '0.35' : x.hidden ? '0.5' : '1', deco: x.hidden ? 'line-through' : 'none',
        eye: x.hidden ? '◌' : '◉', eyeTip: x.hidden ? 'Show in the menu' : 'Hide from the menu',
        pick: pick(x.id), drag: drag(x.id), over: over, drop: drop(x.id), dropInto: drop(x.id, 'into'), eyeClick: toggle(x.id), up: bump(x.id, -1), down: bump(x.id, 1),
        run: () => { this.setState({ msOpen: false }); setTimeout(() => this.__msRun(x), 0); }
      };
    };
    const secsV = cur.kind === 'trade' ? [] : cur.sections.map((s) => {
      const rows = [];
      s.items.forEach((it) => { rows.push(rowV(it, s, false)); (it.sub || []).forEach((x) => rows.push(rowV(x, s, true, it))); });
      const on = s.id === selId;
      return {
        id: s.id, title: L({ label: s.title }), arTitle: s.ar || '', hidden: !!s.hidden, rows: rows, empty: rows.length === 0,
        bd: on ? 'var(--acc)' : 'var(--line)', op: s.hidden ? '0.5' : '1', deco: s.hidden ? 'line-through' : 'none', eye: s.hidden ? '◌' : '◉',
        pick: pick(s.id), drag: drag(s.id), over: over, drop: drop(s.id), eyeClick: toggle(s.id), up: bump(s.id, -1), down: bump(s.id, 1),
        addItem: () => { const t = clone(); const f = this.__msFind(t, s.id); const id = this.__msUid('i'); f.s.items.push({ id: id, label: 'New item', ar: 'عنصر جديد', key: '', hint: '', act: 'na', hidden: false, sub: [] }); commit(t); this.setState({ msSelId: id }); }
      };
    });

    // inspector
    const insp = { isMenu: false, isSec: false, isItem: false, isTrade: false };
    if (selF) {
      const id = selF.kind === 'menu' ? selF.m.id : selF.kind === 'sec' ? selF.s.id : selF.it.id;
      const setF = (field, maxLen) => (e) => { const t = clone(); const f = this.__msFind(t, id); if (!f) { return; } const o = f.it || (f.kind === 'sec' ? f.s : f.m); o[field] = String(e.target.value).slice(0, maxLen || 60); commit(t, id + field); };
      const del = () => { const t = clone(); const f = this.__msFind(t, id); if (!f) { return; } f.arr.splice(f.idx, 1); commit(t); this.setState({ msSelId: f.kind === 'menu' ? null : (f.kind === 'sec' ? f.m.id : f.s.id), msM: f.kind === 'menu' ? null : f.m.id }); this.flash('Deleted · Undo is in Menu Studio (Ctrl+Z there) ', () => this.__msUndo()); };
      if (selF.kind === 'menu') {
        const m = selF.m;
        Object.assign(insp, {
          isMenu: true, kindLabel: m.kind === 'trade' ? 'MENU · BUILT-IN TRADING PANEL' : 'MENU', isTrade: m.kind === 'trade', label: m.label, ar: m.ar || '', onLabel: setF('label', 24), onAr: setF('ar', 24),
          mnem: m.label.split('').map((ch, i) => ({ ch: ch === ' ' ? '␣' : ch, on: i === (m.mn || 0), bg: i === (m.mn || 0) ? 'var(--acc)' : 'var(--bg)', ink: i === (m.mn || 0) ? 'var(--onacc)' : 'var(--ink)', pick: () => { const t = clone(); this.__msFind(t, m.id).m.mn = i; commit(t); } })),
          hideTxt: m.hidden ? 'SHOW ON MENU BAR' : 'HIDE FROM MENU BAR', hide: toggle(m.id), canDel: m.kind !== 'trade', del: del,
          addSec: () => { const t = clone(); const f = this.__msFind(t, m.id); const sid = this.__msUid('s'); f.m.sections.push({ id: sid, title: 'New section', ar: 'قسم جديد', hidden: false, items: [] }); commit(t); this.setState({ msSelId: sid }); }
        });
      } else if (selF.kind === 'sec') {
        const s = selF.s;
        Object.assign(insp, { isSec: true, kindLabel: 'SECTION', label: s.title, ar: s.ar || '', onLabel: setF('title', 30), onAr: setF('ar', 30), hideTxt: s.hidden ? 'SHOW SECTION' : 'HIDE SECTION', hide: toggle(s.id), del: del, count: s.items.length });
      } else {
        const x = selF.it;
        const groups = [];
        acts.forEach((a) => { let g = groups.find((y) => y.label === a[2]); if (!g) { g = { label: a[2], opts: [] }; groups.push(g); } g.opts.push({ value: a[0], label: a[1], selected: a[0] === x.act }); });
        const S = stat(x);
        Object.assign(insp, {
          isItem: true, kindLabel: selF.kind === 'sub' ? (ar ? 'عنصر قائمة فرعية · ضمن ' + this.__msNm(selF.parent) : 'SUB-MENU ITEM · in ' + selF.parent.label) : 'MENU ITEM', label: x.label, ar: x.ar || '', onLabel: setF('label', 48), onAr: setF('ar', 48),
          key: x.key || '', onKey: setF('key', 20), rec: st.msRec === x.id, recTxt: st.msRec === x.id ? 'PRESS KEYS…' : '⌨ RECORD', record: () => this.setState({ msRec: st.msRec === x.id ? false : x.id }),
          clearKey: () => { const t = clone(); this.__msFind(t, x.id).it.key = ''; commit(t); },
          groups: groups, onAct: (e) => { const t = clone(); const f = this.__msFind(t, x.id); f.it.act = e.target.value; commit(t); },
          isUrl: x.act === 'url', url: x.url || '', onUrl: setF('url', 300),
          ok: x.act !== 'na', statusTitle: x.act === 'na' ? 'NOT CONNECTED YET' : 'WORKING', statusInk: x.act === 'na' ? 'var(--mute)' : 'var(--up)', statusDot: S.dot,
          statusText: x.act === 'na' ? 'Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.' : (ar ? 'ينفّذ: ' + this.__msT(this.__msActLabel(x.act)) : 'Runs: ' + this.__msActLabel(x.act) + '.'),
          path: this.__msPath(tree, x.id), hint: x.hint || '',
          hideTxt: x.hidden ? 'SHOW' : 'HIDE', hide: toggle(x.id), del: del,
          test: () => { this.setState({ msOpen: false }); setTimeout(() => this.__msRun(x), 0); },
          dup: () => { const t = clone(); const f = this.__msFind(t, x.id); const c = JSON.parse(JSON.stringify(f.it)); c.id = this.__msUid('i'); c.label = c.label + ' (copy)'; c.key = ''; (c.sub || []).forEach((y) => { y.id = this.__msUid('i'); y.key = ''; }); f.arr.splice(f.idx + 1, 0, c); commit(t); this.setState({ msSelId: c.id }); },
          isSub: selF.kind === 'sub', canIndent: selF.kind === 'item' && selF.idx > 0 && !(x.sub || []).length,
          indent: () => { const t = clone(); const f = this.__msFind(t, x.id); const prev = f.arr[f.idx - 1]; f.arr.splice(f.idx, 1); prev.sub = prev.sub || []; prev.sub.push(f.it); commit(t); },
          outdent: () => { const t = clone(); const f = this.__msFind(t, x.id); f.arr.splice(f.idx, 1); const pi = f.s.items.indexOf(f.parent); f.s.items.splice(pi + 1, 0, Object.assign(f.it, { sub: [] })); commit(t); },
          canAddSub: selF.kind === 'item',
          addSub: () => { const t = clone(); const f = this.__msFind(t, x.id); const id = this.__msUid('i'); f.it.sub = f.it.sub || []; f.it.sub.push({ id: id, label: 'New sub item', ar: 'عنصر فرعي جديد', key: '', hint: '', act: 'na', hidden: false, sub: [] }); commit(t); this.setState({ msSelId: id }); }
        });
      }
    }

    // AI proposal
    const ai = st.msAi || null;
    const aiV = {
      text: st.msAiText || '', onText: (e) => this.setState({ msAiText: e.target.value }), onKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.__msAiRun(e.target.value); } },
      run: () => this.__msAiRun(), busy: !!(ai && ai.busy), btn: ai && ai.busy ? 'THINKING…' : '✦ BUILD',
      examples: (ar ? ['أنشئ قائمة الأبحاث تضم الأخبار والإعلانات، إجراءات الشركات، الماسح، قائمة التقارير', 'إخفاء كل الوظائف غير المتصلة', 'أخف المساعدة', 'Give Scanner the shortcut Ctrl+Shift+S', 'Put Tools first'] : ['Create a Research menu with News, Corporate actions and Scanner', 'Hide everything not connected', 'Move Reports to Market', 'Give Scanner the shortcut Ctrl+Shift+S', 'Put Tools first']).map((x) => ({ label: x, pick: () => { this.setState({ msAiText: x }); this.__msAiRun(x); } })),
      has: !!(ai && !ai.busy), summary: ai ? ai.summary : '', via: ai && ai.via === 'claude' ? '✦ Claude' : 'Offline assistant', none: !!(ai && !ai.busy && !ai.ops.length),
      ops: ai && !ai.busy ? ai.ops.map((o, i) => ({ text: this.__msOpsText(o, tree), on: !!ai.pick[i], box: ai.pick[i] ? '☑' : '☐', ink: ai.pick[i] ? 'var(--ink)' : 'var(--mute)', toggle: () => { const p = ai.pick.slice(); p[i] = !p[i]; this.setState({ msAi: Object.assign({}, ai, { pick: p }) }); } })) : [],
      nPick: ai && !ai.busy ? ai.pick.filter(Boolean).length : 0,
      apply: () => { if (!ai) { return; } const chosen = ai.ops.filter((o, i) => ai.pick[i]); const r = this.__msApplyOps(tree, chosen); commit(r.tree); const added = r.tree.menus.find((m) => !tree.menus.some((y) => y.id === m.id)); this.setState({ msAi: null, msAiText: '', msM: added ? added.id : menuId, msSelId: added ? added.id : selId }); this.flash(ar ? 'تم تطبيق ' + r.n + ' تغيير على قائمتك' : r.n + ' change' + (r.n === 1 ? '' : 's') + ' applied to your menu', () => this.__msUndo()); },
      discard: () => this.setState({ msAi: null })
    };

    // profiles & templates
    const profiles = st.msProfiles || [];
    const saveProfiles = (p) => { this.setState({ msProfiles: p }); this.__msSave(tree, p); };
    const exportJson = () => {
      try {
        const blob = new Blob([JSON.stringify({ app: 'DirectFN Smart Trade Station', kind: 'menu-layout', v: 1, tree: tree }, null, 2)], { type: 'application/json' });
        const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'STS_menu_layout.json'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      } catch (err) { this.flash('Download blocked in this view'); }
    };
    const importJson = (e) => { const f = e.target.files && e.target.files[0]; if (!f) { return; } f.text().then((txt) => { const o = JSON.parse(txt); const t = o.tree || o; if (!t || !Array.isArray(t.menus)) { throw new Error('bad'); } commit(t); this.setState({ msM: null, msSelId: null }); this.flash('Menu layout imported'); }).catch(() => this.flash('That file is not a Smart Ticker menu layout')); e.target.value = ''; };
    const profV = {
      name: st.msProfName || '', onName: (e) => this.setState({ msProfName: e.target.value }),
      save: () => { const nm = String(st.msProfName || '').trim() || (ar ? 'قائمتي ' : 'My menu ') + (profiles.length + 1); const p = profiles.filter((x) => x.name !== nm).concat([{ name: nm, at: new Date().toISOString().slice(0, 16).replace('T', ' '), tree: tree }]); saveProfiles(p); this.setState({ msProfName: '' }); this.flash(ar ? 'تم حفظ ملف القوائم «' + nm + '»' : 'Saved menu profile “' + nm + '”'); },
      list: profiles.map((p) => ({ name: p.name, at: p.at, apply: () => { commit(JSON.parse(JSON.stringify(p.tree))); this.setState({ msM: null, msSelId: null }); this.flash(ar ? 'تم تطبيق ملف القوائم «' + p.name + '»' : 'Menu profile “' + p.name + '” applied', () => this.__msUndo()); }, del: () => saveProfiles(profiles.filter((x) => x !== p)) })),
      none: profiles.length === 0,
      templates: [['simple', 'Simple (default)', 'Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items'], ['default', 'Classic PRO 12 (full)', 'The full PRO 12 style menu, including items not connected yet'], ['working', 'Working only', 'Hide everything not connected yet'], ['minimal', 'Minimal', 'Market, Trade, Quote, Tools and Settings with working items']].map((x) => ({ name: x[1], tip: x[2], pick: () => { commit(this.__msTemplate(x[0])); this.setState({ msM: null, msSelId: null }); this.flash(ar ? 'تم تطبيق القالب «' + this.__msT(x[1]) + '»' : 'Template “' + x[1] + '” applied', () => this.__msUndo()); } })),
      exp: exportJson, imp: importJson
    };

    return {
      open: true, nc: ncPanel, openStudio: () => this.__msOpen(),
      close: () => this.setState({ msOpen: false, msRec: false }),
      stats: tree.menus.filter((m) => !m.hidden).length + ' menus · ' + nItems + ' items · ' + nOk + ' working · ' + nNa + ' not connected' + (nHidden ? ' · ' + nHidden + ' hidden' : ''),
      undo: () => this.__msUndo(), redo: () => this.__msRedo(), canUndo: (st.msHist || []).length > 0, canRedo: (st.msFuture || []).length > 0,
      undoInk: (st.msHist || []).length ? 'var(--ink)' : 'var(--dim)', redoInk: (st.msFuture || []).length ? 'var(--ink)' : 'var(--dim)',
      reset: () => { commit(this.__msSimple()); this.setState({ msM: null, msSelId: null }); this.flash('Menu reset to the simple Smart Ticker default', () => this.__msUndo()); },
      tabs: [['build', 'BUILD'], ['profiles', 'PROFILES & TEMPLATES']].map((t) => ({ label: t[1], ink: (st.msTab || 'build') === t[0] ? 'var(--acc)' : 'var(--mute)', line: (st.msTab || 'build') === t[0] ? 'var(--acc)' : 'transparent', pick: () => this.setState({ msTab: t[0] }) })),
      isBuild: (st.msTab || 'build') === 'build', isProf: st.msTab === 'profiles',
      menus: menusV, addMenu: () => { const t = clone(); const id = this.__msUid('m'); t.menus.push({ id: id, label: 'New menu', ar: 'قائمة جديدة', mn: 0, kind: 'list', hidden: false, sections: [{ id: id + '/main', title: 'New section', ar: 'قسم جديد', hidden: false, items: [] }] }); commit(t); this.setState({ msM: id, msSelId: id }); },
      cur: { label: L(cur), isTrade: cur.kind === 'trade', secs: secsV, pickMenu: pick(cur.id), none: cur.kind !== 'trade' && secsV.length === 0 },
      filters: [['all', 'ALL'], ['ok', '● WORKING'], ['na', '○ NOT CONNECTED']].map((f) => ({ label: f[1], bg: filter === f[0] ? 'var(--acc)' : 'transparent', ink: filter === f[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => this.setState({ msFilter: f[0] }) })),
      addSec: () => { const t = clone(); const f = this.__msFind(t, cur.id); const sid = this.__msUid('s'); f.m.sections.push({ id: sid, title: 'New section', ar: 'قسم جديد', hidden: false, items: [] }); commit(t); this.setState({ msSelId: sid }); },
      insp: insp, hasInsp: !!selF, ai: aiV, prof: profV, arMode: ar
    };
  }

  __msUndo() { const st = this.state || {}; const h = st.msHist || []; if (!h.length) { return; } const prev = h[h.length - 1]; const curT = this.__msTree(); this.setState({ msTree: prev, msHist: h.slice(0, -1), msFuture: (st.msFuture || []).concat([curT]) }); this.__msSave(prev); }

  __msRedo() { const st = this.state || {}; const f = st.msFuture || []; if (!f.length) { return; } const next = f[f.length - 1]; const curT = this.__msTree(); this.setState({ msTree: next, msFuture: f.slice(0, -1), msHist: (st.msHist || []).concat([curT]) }); this.__msSave(next); }

  // ---------- Workspaces (File menu) and application Settings ----------
  // A workspace = the screen setup: windows, Market Watch (columns, lists, look, filters), board panel layouts,
  // theme, view size and language. Saved in localStorage 'sts.workspaces'; the last session in 'sts.session'.
  // Content (reports, scans, formulas) is not part of a workspace; it is in the full backup (Settings › Backup).
  __wsFields() { return ['wins', 'winSeq', 'market', 'list', 'pins', 'qf', 'view', 'density', 'theme', 'text', 'inst', 'sector', 'groups', 'sortKey', 'sortDir', 'cmLink', 'sel']; }

  __wsStore() {
    if (!this.__wsS) { let o = null; try { o = JSON.parse(window.localStorage.getItem('sts.workspaces') || 'null'); } catch (err) { o = null; } this.__wsS = o && Array.isArray(o.list) ? o : { cur: null, list: [] }; }
    return this.__wsS;
  }

  __wsPut(S) { this.__wsS = S; try { window.localStorage.setItem('sts.workspaces', JSON.stringify(S)); return true; } catch (err) { this.flash('The workspace could not be saved: storage is full or blocked'); return false; } }

  __wsCur() { const S = this.__wsStore(); return S.list.find((w) => w.id === S.cur) || null; }

  __wsUid() { return 'w' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }

  __wsUnique(name, skipId) {
    const S = this.__wsStore(); const base = String(name || '').trim() || 'Workspace';
    const taken = (n) => S.list.some((w) => w.id !== skipId && w.name.toLowerCase() === n.toLowerCase());
    if (!taken(base)) { return base; }
    for (let i = 2; i < 999; i += 1) { const n = base + ' (' + i + ')'; if (!taken(n)) { return n; } }
    return base + ' ' + Date.now();
  }

  __wsNextName() { const S = this.__wsStore(); for (let i = S.list.length + 1; i < 999; i += 1) { const n = 'Workspace ' + i; if (!S.list.some((w) => w.name === n)) { return n; } } return 'Workspace'; }

  __wsSnap(name) {
    const st = this.state || {}; const state = {};
    this.__wsFields().forEach((k) => { if (k === 'wins') { state.wins = this.getWins(); } else if (st[k] !== undefined) { state[k] = st[k]; } });
    const storage = {};
    try { for (let i = 0; i < window.localStorage.length; i += 1) { const k = window.localStorage.key(i); if (k && k.indexOf('sts.ws.') === 0) { storage[k] = window.localStorage.getItem(k); } } } catch (err) { /* blocked */ }
    const I = window.__stsI18n; let board = 'watch'; try { board = (window.PRO13 && window.PRO13.current && window.PRO13.current()) || 'watch'; } catch (err) { /* ignore */ }
    return JSON.parse(JSON.stringify({ kind: 'sts-workspace', v: 1, name: name || '', savedAt: new Date().toISOString(), app: ((window.__STS_DESKTOP || {}).version || 'web'), state: state, mw: this.__mwPrefs(), lang: I && I.lang === 'ar' ? 'ar' : 'en', board: board, storage: storage }));
  }

  __wsApply(snap, quiet) {
    if (!snap || !snap.state) { return; }
    // board panel layouts
    try {
      const drop = []; for (let i = 0; i < window.localStorage.length; i += 1) { const k = window.localStorage.key(i); if (k && k.indexOf('sts.ws.') === 0 && !(snap.storage && k in snap.storage)) { drop.push(k); } }
      drop.forEach((k) => window.localStorage.removeItem(k));
      Object.keys(snap.storage || {}).forEach((k) => { if (k.indexOf('sts.ws.') === 0) { window.localStorage.setItem(k, String(snap.storage[k])); } });
    } catch (err) { /* storage blocked */ }
    try { if (window.PRO13 && window.PRO13.ids) { window.PRO13.ids().forEach((id) => { if (id !== 'watch') { window.PRO13.reset(id); } }); } } catch (err) { /* ignore */ }
    const s = JSON.parse(JSON.stringify(snap.state)); const mw = Object.assign(this.__mwDefaults(), snap.mw || {});
    const patch = Object.assign({ wins: [], menu: '', ctx: '', card: false, wsOpen: false, setOpen: false, mw: mw }, s);
    this.__wsSig = null; this.setState(patch);
    this.__mwSave(mw, { density: s.density, text: s.text, theme: s.theme });
    try { const I = window.__stsI18n; const want = snap.lang === 'ar' ? 'ar' : 'en'; if (I && I.lang !== want) { I.set(want); } } catch (err) { /* ignore */ }
    if (!quiet && snap.board && snap.board !== 'watch') { try { if (window.PRO13 && window.PRO13.has(snap.board)) { setTimeout(() => window.PRO13.mount(snap.board), 0); } } catch (err) { /* ignore */ } }
  }

  __wsSaveCur(rename) {
    const S = this.__wsStore(); const cur = this.__wsCur();
    if (!cur) { return null; }
    if (rename != null && String(rename).trim()) { cur.name = this.__wsUnique(rename, cur.id); }
    cur.snap = this.__wsSnap(cur.name); cur.savedAt = cur.snap.savedAt; cur.wins = (cur.snap.state.wins || []).length;
    return this.__wsPut(S) ? cur : null;
  }

  __wsSaveNew(name, open) {
    const S = this.__wsStore(); const nm = this.__wsUnique(name || this.__wsNextName());
    const snap = this.__wsSnap(nm); const w = { id: this.__wsUid(), name: nm, savedAt: snap.savedAt, usedAt: snap.savedAt, wins: (snap.state.wins || []).length, snap: snap };
    S.list.push(w); if (open !== false) { S.cur = w.id; }
    return this.__wsPut(S) ? w : null;
  }

  __wsOpenId(id) {
    const S = this.__wsStore(); const w = S.list.find((x) => x.id === id); if (!w) { return; }
    if (S.cur && S.cur !== id && this.__setGet().autosave !== false) { this.__wsSaveCur(); }
    S.cur = id; w.usedAt = new Date().toISOString(); this.__wsPut(S);
    this.__wsApply(w.snap); this.flash('Workspace "' + w.name + '" is open');
  }

  __wsNew() {
    const S = this.__wsStore(); if (S.cur && this.__setGet().autosave !== false) { this.__wsSaveCur(); }
    const st = this.state || {};
    const clean = { kind: 'sts-workspace', v: 1, state: { wins: null, winSeq: 4, market: 'main', list: 'all', qf: 'all', view: 'grid', inst: 'all', sector: 'all', sortKey: 'sym', sortDir: 1, density: st.density || 'M', text: st.text || 'M', theme: st.theme || 'bright', groups: { price: true, book: true, act: true, cash: true, sess: true, rng: true } }, mw: Object.assign(this.__mwDefaults(), { theme: (this.__mwPrefs() || {}).theme }), lang: (window.__stsI18n || {}).lang === 'ar' ? 'ar' : 'en', board: 'watch', storage: {} };
    this.__wsApply(clean, true);
    setTimeout(() => { const w = this.__wsSaveNew(this.__wsNextName()); if (w) { this.flash('New workspace "' + w.name + '" · arrange your screen; changes are saved automatically'); this.setState({ wsTick: Date.now() }); } }, 30);
  }

  __wsSave() {
    const cur = this.__wsCur();
    if (!cur) { this.__wsDialog('save'); return; }
    if (this.__wsSaveCur()) { this.flash('Saved workspace "' + cur.name + '"'); this.setState({ wsTick: Date.now() }); }
  }

  __wsDialog(mode) {
    const cur = this.__wsCur();
    const name = mode === 'saveas' ? this.__wsUnique(cur ? cur.name : this.__wsNextName()) : cur ? cur.name : this.__wsNextName();
    this.setState({ wsOpen: true, wsMode: mode || 'open', wsName: name, wsDel: '', setOpen: false, apiOpen: false, menu: '', ctx: '', czOpen: false, msOpen: false });
    setTimeout(() => { try { const el = document.querySelector('.ws-name'); if (el && mode !== 'open') { el.focus(); el.select(); } } catch (err) { /* ignore */ } }, 60);
  }

  __wsFileName(base) { return 'STS Workspace - ' + String(base || 'workspace').replace(/[\\/:*?"<>|]+/g, ' ').trim().slice(0, 60) + '.json'; }

  __wsDownload(obj, fname) {
    const ok = this.saveBlob(new Blob([JSON.stringify(obj, null, 1)], { type: 'application/json' }), fname);
    this.flash(ok ? 'Saved ' + fname + (window.__STS_DESKTOP && window.__STS_DESKTOP.shell !== 'web' ? ' to your Downloads folder' : '') : 'Saving files is blocked here');
  }

  __wsExport(id) {
    const S = this.__wsStore(); let w = id ? S.list.find((x) => x.id === id) : this.__wsCur();
    if (!w) { w = this.__wsSaveNew(this.__wsNextName()); if (!w) { return; } }
    else if (w.id === S.cur) { this.__wsSaveCur(); }
    this.__wsDownload(Object.assign({}, w.snap, { name: w.name }), this.__wsFileName(w.name));
  }

  __wsExportAll() {
    const S = this.__wsStore(); if (S.cur) { this.__wsSaveCur(); }
    if (!S.list.length) { this.flash('No saved workspaces to export yet'); return; }
    this.__wsDownload({ kind: 'sts-workspaces', v: 1, savedAt: new Date().toISOString(), list: S.list.map((w) => Object.assign({}, w.snap, { name: w.name })) }, 'STS Workspaces - all (' + S.list.length + ').json');
  }

  __wsPick() {
    try {
      const inp = document.createElement('input'); inp.type = 'file'; inp.accept = '.json,application/json';
      inp.onchange = () => { const f = inp.files && inp.files[0]; if (f) { this.__wsReadFile(f); } };
      inp.click();
    } catch (err) { this.flash('Opening files is blocked here'); }
  }

  __wsReadFile(f) {
    if (f.size > 8 * 1024 * 1024) { this.flash('This file is too large for a workspace (over 8 MB)'); return; }
    f.text().then((t) => this.__wsImport(t, f.name)).catch(() => this.flash('Could not read ' + f.name));
  }

  __wsImport(text, fname) {
    let o; try { o = JSON.parse(text); } catch (err) { this.flash(fname + ' is not a Smart Ticker file (not JSON)'); return; }
    if (o && o.kind === 'sts-backup') { this.setState({ setOpen: true, setSec: 'backup', setRestore: o, wsOpen: false }); return; }
    const items = o && o.kind === 'sts-workspaces' && Array.isArray(o.list) ? o.list : o && o.kind === 'sts-workspace' ? [o] : (o && o.state && (o.state.wins || o.mw) ? [Object.assign({ kind: 'sts-workspace' }, o)] : []);
    if (!items.length) { this.flash(fname + ' has no Smart Ticker workspace'); return; }
    const S = this.__wsStore(); let last = null;
    items.forEach((x) => {
      if (!x || !x.state) { return; }
      const nm = this.__wsUnique(x.name || String(fname || 'Imported').replace(/\.json$/i, '').replace(/^STS Workspace - /, ''));
      const snap = Object.assign({}, x, { name: nm, storage: Object.keys(x.storage || {}).filter((k) => k.indexOf('sts.ws.') === 0).reduce((a, k) => { a[k] = String(x.storage[k]); return a; }, {}) });
      last = { id: this.__wsUid(), name: nm, savedAt: x.savedAt || new Date().toISOString(), usedAt: '', wins: ((x.state && x.state.wins) || []).length, snap: snap, isNew: true };
      S.list.push(last);
    });
    if (!this.__wsPut(S) || !last) { return; }
    this.setState({ wsOpen: true, wsMode: 'open', wsHi: last.id, wsName: (this.__wsCur() || {}).name || '' });
    this.flash(items.length === 1 ? 'Imported workspace "' + last.name + '" · click Open to use it' : 'Imported ' + items.length + ' workspaces');
  }

  __wsDelete(id) {
    const S = this.__wsStore(); const w = S.list.find((x) => x.id === id); if (!w) { return; }
    S.list = S.list.filter((x) => x.id !== id); if (S.cur === id) { S.cur = null; }
    this.__wsPut(S); this.setState({ wsDel: '' }); this.flash('Deleted workspace "' + w.name + '"');
  }

  __wsRun(v) {
    if (v === 'new') { this.__wsNew(); return; }
    if (v === 'save') { this.__wsSave(); return; }
    if (v === 'saveas') { this.__wsDialog('saveas'); return; }
    if (v === 'export') { this.__wsExport(); return; }
    if (v === 'import') { this.__wsPick(); return; }
    this.__wsDialog('open');
  }

  // Remembers the screen between sessions and keeps the open workspace saved (2 s after the last change).
  __wsWatch() {
    if (!this.__wsBooted) {
      this.__wsBooted = true;
      const set = this.__setGet();
      let sess = null; try { sess = JSON.parse(window.localStorage.getItem('sts.session') || 'null'); } catch (err) { sess = null; }
      const cur = this.__wsCur();
      const start = set.restore === false ? null : (sess && sess.state ? sess : cur ? cur.snap : null);
      if (start) { const s0 = set.closeOnStart === false ? start : Object.assign({}, start, { state: Object.assign({}, start.state, { wins: [] }) }); setTimeout(() => this.__wsApply(s0, true), 0); }   // 1.7: the app opens with every window closed (Settings can keep them)
      const flush = () => { try { if (this.__wsT) { clearTimeout(this.__wsT); this.__wsT = null; } this.__wsPersist(); } catch (err) { /* ignore */ } };
      window.addEventListener('pagehide', flush); document.addEventListener('visibilitychange', () => { if (document.hidden) { flush(); } });
      window.addEventListener('keydown', (e) => { if (e.key === 'Escape') { const st = this.state || {}; if (st.wsOpen || st.setOpen) { this.setState({ wsOpen: false, setOpen: false }); } } });
      return;
    }
    const st = this.state || {}; const parts = [];
    this.__wsFields().forEach((k) => { if (k !== 'sel') { parts.push(k === 'wins' ? JSON.stringify(st.wins || null) : JSON.stringify(st[k])); } });
    parts.push(JSON.stringify(st.mw || null));
    const sig = parts.join('|');
    if (this.__wsSig === undefined || this.__wsSig === null) { this.__wsSig = sig; return; }
    if (sig !== this.__wsSig) { this.__wsSig = sig; this.__wsDirty = true; if (this.__wsT) { clearTimeout(this.__wsT); } this.__wsT = setTimeout(() => { this.__wsT = null; this.__wsPersist(); }, 2000); }
  }

  __wsPersist() {
    try { window.localStorage.setItem('sts.session', JSON.stringify(this.__wsSnap('Last session'))); } catch (err) { /* storage blocked */ }
    if (this.__wsDirty && this.__wsCur() && this.__setGet().autosave !== false) { this.__wsSaveCur(); }
    this.__wsDirty = false;
  }

  __wsAgo(iso) {
    if (!iso) { return ''; }
    const d = new Date(iso); if (isNaN(d)) { return ''; }
    const M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return String(d.getDate()).padStart(2, '0') + '-' + M[d.getMonth()] + '-' + d.getFullYear() + ' ' + d.toTimeString().slice(0, 5);
  }

  __wsVals() {
    this.__wsWatch();
    const st = this.state || {}; const S = this.__wsStore(); const cur = this.__wsCur(); window.__stsSel = st.sel;
    const auto = this.__setGet().autosave !== false;
    const list = S.list.slice().sort((a, b) => String(a.name).localeCompare(String(b.name), undefined, { numeric: true }));
    const tabs = list.slice(0, 10).map((w) => ({ label: w.name, on: w.id === S.cur, bg: w.id === S.cur ? 'var(--acc)' : 'transparent', ink: w.id === S.cur ? 'var(--onacc)' : 'var(--ink2)', wt: w.id === S.cur ? '700' : '600', tip: 'Open workspace ' + w.name + ' · ' + (w.wins || 0) + ' windows', pick: () => { if (w.id !== S.cur) { this.__wsOpenId(w.id); } } }));
    return {
      open: !!st.wsOpen, close: () => this.setState({ wsOpen: false, wsDel: '' }),
      title: st.wsMode === 'saveas' ? 'SAVE WORKSPACE AS' : st.wsMode === 'save' ? 'SAVE WORKSPACE' : 'WORKSPACES',
      name: st.wsName == null ? (cur ? cur.name : '') : st.wsName,
      onName: (e) => this.setState({ wsName: e.target.value }),
      onNameKey: (e) => { if (e.key === 'Enter') { e.preventDefault(); this.__wsNameSave(st.wsMode === 'saveas' || !cur); } },
      hasCur: !!cur, curLabel: cur ? cur.name : 'Not saved yet',
      curNote: cur ? (auto ? 'Changes to your screen are saved to "' + cur.name + '" automatically · last saved ' + this.__wsAgo(cur.savedAt) : 'Last saved ' + this.__wsAgo(cur.savedAt) + ' · automatic saving is off (Settings › Workspaces)') : 'Your screen is not saved as a workspace yet. Type a name and click Save.',
      save: () => this.__wsNameSave(!cur || st.wsMode === 'saveas'), saveLabel: !cur || st.wsMode === 'saveas' ? 'Save as new workspace' : 'Save',
      saveNew: () => this.__wsNameSave(true), showSaveNew: !!cur && st.wsMode !== 'saveas',
      count: String(S.list.length), empty: !S.list.length,
      rows: list.map((w) => {
        const on = w.id === S.cur; const del = st.wsDel === w.id;
        return {
          name: w.name, meta: (w.wins || 0) + ' windows · saved ' + this.__wsAgo(w.savedAt) + (w.snap && w.snap.board && w.snap.board !== 'watch' ? ' · opens ' + w.snap.board : ''),
          on: on, badge: on ? '● OPEN NOW' : w.id === st.wsHi ? 'NEW' : '', bd: on ? 'var(--acc)' : w.id === st.wsHi ? 'var(--up)' : 'var(--line)',
          openIt: () => this.__wsOpenId(w.id), openLabel: on ? 'Reload' : 'Open',
          exportIt: () => this.__wsExport(w.id),
          delLabel: del ? 'Confirm delete' : 'Delete', delInk: del ? '#fff' : 'var(--dn)', delBg: del ? 'var(--dn)' : 'var(--bg)',
          delIt: () => { if (del) { this.__wsDelete(w.id); } else { this.setState({ wsDel: w.id }); } }
        };
      }),
      newIt: () => { this.setState({ wsOpen: false }); this.__wsNew(); }, importIt: () => this.__wsPick(), exportAll: () => this.__wsExportAll(),
      dragOver: (e) => { e.preventDefault(); }, drop: (e) => { e.preventDefault(); const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { this.__wsReadFile(f); } },
      tabs: tabs, noTabs: !tabs.length, tabNew: () => this.__wsNew(), tabMore: () => this.__wsDialog('open'),
      tabCur: cur ? cur.name : 'Workspace'
    };
  }

  __wsNameSave(asNew) {
    const st = this.state || {}; const nm = String(st.wsName || '').trim();
    if (!nm) { this.flash('Type a name for the workspace'); return; }
    if (asNew || !this.__wsCur()) { if (this.__wsCur() && this.__setGet().autosave !== false) { this.__wsSaveCur(); } const w = this.__wsSaveNew(nm); if (w) { this.flash('Saved workspace "' + w.name + '"'); this.setState({ wsOpen: false, wsName: w.name, wsHi: '' }); } return; }
    const w = this.__wsSaveCur(nm); if (w) { this.flash('Saved workspace "' + w.name + '"'); this.setState({ wsOpen: false, wsName: w.name }); }
  }

  // ---------- Settings (everything about the application, one searchable place) ----------
  __setGet() {
    if (!this.__setS) { let o = {}; try { o = JSON.parse(window.localStorage.getItem('sts.settings') || '{}') || {}; } catch (err) { o = {}; } this.__setS = Object.assign({ restore: true, autosave: true, perf: 'balanced', virt: true, keep: 5000 }, o); window.__stsKeep = this.__setS.keep; }
    return this.__setS;
  }

  __setPut(p) {
    const s = Object.assign(this.__setGet(), p); this.__setS = s; window.__stsKeep = s.keep;
    try { window.localStorage.setItem('sts.settings', JSON.stringify(s)); } catch (err) { /* storage blocked */ }
    if (p.perf) { window.__stsPerf = ({ fast: { min: 120, pace: 1.6, max: 1200 }, saver: { min: 1000, pace: 4, max: 4000 } })[p.perf] || { min: 250, pace: 2.5, max: 2000 }; }
    this.setState({ setTick: Date.now() });
  }

  __setOpen(sec) { this.setState({ setOpen: true, setSec: sec || (this.state || {}).setSec || 'general', setQ: '', wsOpen: false, apiOpen: false, menu: '', ctx: '', czOpen: false, msOpen: false }); }

  __setKeys() { const out = []; try { for (let i = 0; i < window.localStorage.length; i += 1) { const k = window.localStorage.key(i); if (k && (k.indexOf('sts.') === 0 || k.indexOf('pro13.') === 0) && k !== 'sts.feed') { out.push(k); } } } catch (err) { /* blocked */ } return out; }

  __setBackup() {
    if (this.__wsCur()) { this.__wsSaveCur(); }
    const data = {}; this.__setKeys().forEach((k) => { if (k !== 'sts.api') { data[k] = window.localStorage.getItem(k); } });
    const d = new Date(); const day = d.toISOString().slice(0, 10);
    this.__wsDownload({ kind: 'sts-backup', v: 1, savedAt: d.toISOString(), app: (window.__STS_DESKTOP || {}).version || 'web', storage: data }, 'STS Backup - all settings ' + day + '.json');
  }

  __setRestore(o) {
    if (!o || o.kind !== 'sts-backup' || !o.storage) { this.flash('This is not a Smart Ticker backup'); return; }
    try { this.__setKeys().forEach((k) => { if (k !== 'sts.api' && k !== 'sts.lang') { window.localStorage.removeItem(k); } }); Object.keys(o.storage).forEach((k) => { if ((k.indexOf('sts.') === 0 || k.indexOf('pro13.') === 0) && k !== 'sts.api' && k !== 'sts.feed') { window.localStorage.setItem(k, String(o.storage[k])); } }); }
    catch (err) { this.flash('The backup could not be restored: storage is full or blocked'); return; }
    this.flash('Backup restored · restarting the screen…'); setTimeout(() => { try { window.location.reload(); } catch (err) { /* ignore */ } }, 600);
  }

  __setResetAll() {
    try { this.__setKeys().forEach((k) => { if (k !== 'sts.api') { window.localStorage.removeItem(k); } }); } catch (err) { /* ignore */ }
    this.flash('All settings were reset · restarting the screen…'); setTimeout(() => { try { window.location.reload(); } catch (err) { /* ignore */ } }, 600);
  }

  __setVals() {
    const st = this.state || {}; const S = this.__setGet(); const P = this.__mwPrefs(); const I = window.__stsI18n; const ar = !!(I && I.lang === 'ar');
    const A = window.__stsApi || {}; const D = window.__STS_DESKTOP; const F = window.__stsFeed || {};
    const seg = (cur, opts) => opts.map((o) => ({ label: o[1], on: cur === o[0], bg: cur === o[0] ? 'var(--acc)' : 'var(--bg)', ink: cur === o[0] ? 'var(--onacc)' : 'var(--ink)', bd: cur === o[0] ? 'var(--acc)' : 'var(--line3)', pick: o[2] }));
    const tog = (on, pick) => ({ on: on, txt: on ? 'ON' : 'OFF', bg: on ? 'var(--up)' : 'var(--bg)', ink: on ? '#fff' : 'var(--mute)', bd: on ? 'var(--up)' : 'var(--line3)', pick: pick });
    const run = (act) => () => { this.setState({ setOpen: false }); setTimeout(() => this.__msRun({ act: act }), 0); };
    const kb = (n) => (n / 1024).toFixed(n < 10240 ? 1 : 0) + ' KB';
    let used = 0; this.__setKeys().forEach((k) => { used += (window.localStorage.getItem(k) || '').length * 2; });
    const cur = this.__wsCur(); const wsN = this.__wsStore().list.length;
    const apiTxt = A.token ? (A.status === 'on' ? 'Connected · ' + (A.msg || '') : (A.msg || 'Signing in')) : 'Not connected';
    const rest = st.setRestore;
    const sections = [
      { id: 'general', title: 'Display & language', icon: 'M4 6h16M4 12h16M4 18h10', items: [
        { kind: 'seg', label: 'Language', hint: 'Menus, windows and numbers', keys: 'arabic english عربي', opts: seg(ar ? 'ar' : 'en', [['en', 'English', () => { if (I && ar) { I.set('en'); } }], ['ar', 'عربي', () => { if (I && !ar) { I.set('ar'); } }]]) },
        { kind: 'seg', label: 'Theme', hint: 'Bright for daylight, dark for long sessions', keys: 'color colour dark bright light', opts: seg(st.theme || 'bright', [['bright', 'Bright', run('ui:bright')], ['dark', 'Dark', run('ui:dark')]]) },
        { kind: 'seg', label: 'View size', hint: 'Text and row size everywhere', keys: 'font text density row zoom', opts: seg(st.density || 'M', [['S', 'Small', run('ui:S')], ['M', 'Medium', run('ui:M')], ['L', 'Large', run('ui:L')]]) },
        { kind: 'tog', label: 'TASI index panel', hint: 'Index strip above Market Watch (Alt+I)', keys: 'tasi index ticker', t: tog(!!P.ticker, run('ui:tasi')) },
        { kind: 'tog', label: 'Focus mode', hint: 'Hides the index strip, workspace tabs and windows bar', keys: 'focus compact', t: tog(!!P.focus, run('ui:focus')) }
      ] },
      { id: 'charts', title: 'Charts', icon: 'M4 18l5-6 4 3 7-9', items: [
        { kind: 'btns', label: 'Pro Chart settings', hint: 'Chart defaults, tooltips, right-click menu, templates', keys: 'chart pro settings tooltip template', btns: [{ label: 'Pro Chart settings…', pick: () => { if (STS.chart && STS.chart.openSettings) { STS.open('chart'); STS.chart.openSettings(); } }, pri: true }] },
        { kind: 'info', label: 'Crash protection', hint: 'If the window closes unexpectedly while a chart is drawn, that part is switched off at the next start (and a plain safe mode follows repeated early closes). What happened is written to the log.', value: (window.__stsGuard ? window.__stsGuard.status() : 'not active') },
        { kind: 'btns', label: 'Switch everything back on', hint: 'Ends safe mode and turns back on whatever crash protection switched off', keys: 'crash protection safe mode reset', btns: [{ label: 'Switch back on', pick: () => { if (window.__stsGuard) { window.__stsGuard.reset(); } STS.toast('Crash protection reset · applies at the next start', 'success'); } }] },
        { kind: 'btns', label: 'Data window lines', hint: 'Choose which lines the Data Window shows', keys: 'data window lines values', btns: [{ label: 'Data window…', pick: () => { if (STS.dataWindow) { STS.dataWindow.settings(); } } }] },
        { kind: 'btns', label: 'Channel colours', hint: 'High and low area colours for Bollinger, Keltner and Donchian (open them from the ⚙ on the chart legend)', keys: 'channel colours band bollinger keltner donchian', btns: [{ label: 'Bollinger…', pick: () => { if (STS.bandColors) { STS.bandColors.dialog('bb'); } } }, { label: 'Keltner…', pick: () => { if (STS.bandColors) { STS.bandColors.dialog('kc'); } } }, { label: 'Donchian…', pick: () => { if (STS.bandColors) { STS.bandColors.dialog('dc'); } } }] }
      ] },
      { id: 'account', title: 'Trading & account', icon: 'M3 6h18v12H3zM3 10h18', items: [
        { kind: 'info', label: 'Server', hint: 'DirectFN server connection (the app keeps working without it)', value: (STS.cloud && STS.cloud.state) ? String(STS.cloud.state) : 'not connected' },
        { kind: 'btns', label: 'Wallet and paper trading', hint: 'Cash balance, holdings and every transaction', keys: 'wallet paper trading cash holdings buy sell', btns: [{ label: 'Open wallet', pick: () => { if (STS.cloud && STS.cloud.openWallet) { STS.cloud.openWallet(); } }, pri: true }] }
      ] },
      { id: 'functions', title: 'Functions', icon: 'M5 12h4M15 12h4M12 5v4M12 15v4M9 9l6 6M15 9l-6 6', items: [{ kind: 'info', label: 'Turn functions on or off', hint: 'A function that is off disappears from menus, toolbars and screen tabs, its windows close and its live data is not requested.', value: '' }].concat(...this.__fnVals().map((g) => [{ kind: 'head', label: g.g, hint: '' }].concat(g.items))) },
      { id: 'workspaces', title: 'Workspaces', icon: 'M3 5h18v14H3zM3 9h18', items: [
        { kind: 'info', label: 'Open workspace', hint: wsN + ' saved', value: cur ? cur.name : 'Not saved yet' },
        { kind: 'tog', label: 'Open my last screen at start', hint: 'Windows, Market Watch and panels come back as you left them', keys: 'startup restore session', t: tog(S.restore !== false, () => this.__setPut({ restore: S.restore === false })) },
        { kind: 'tog', label: 'Save the open workspace automatically', hint: 'Every change is kept 2 seconds after you make it', keys: 'autosave auto save', t: tog(S.autosave !== false, () => this.__setPut({ autosave: S.autosave === false })) },
        { kind: 'btns', label: 'Manage', hint: 'File menu: new, open, save, save as, export, import', keys: 'file new open save export import', btns: [{ label: 'Workspaces…', pick: () => this.__wsDialog('open') }, { label: 'Save', pick: () => { this.setState({ setOpen: false }); this.__wsSave(); } }, { label: 'Export', pick: () => this.__wsExport() }, { label: 'Import…', pick: () => this.__wsPick() }] }
      ] },
      { id: 'watch', title: 'Market Watch', icon: 'M4 5h16v14H4zM4 10h16M10 5v14', items: [
        { kind: 'btns', label: 'Columns', hint: 'Show, hide and order the columns', keys: 'column fields', btns: [{ label: 'Columns…', pick: run('mw:cols') }] },
        { kind: 'btns', label: 'Look & space', hint: 'Font size, row density, colours, flash on price change', keys: 'look density colors flash font', btns: [{ label: 'Look & space…', pick: run('mw:look') }] },
        { kind: 'btns', label: 'Highlight rules', hint: 'Colour rows or cells when a condition is met', keys: 'rules highlight condition', btns: [{ label: 'Highlight rules…', pick: run('mw:rules') }] },
        { kind: 'btns', label: 'Watch lists', hint: 'My Watch and your own lists', keys: 'watch list my watch symbols', btns: [{ label: 'Watch lists…', pick: run('mw:lists') }] },
        { kind: 'btns', label: 'Saved Market Watch layouts', hint: 'Column sets you can switch between', keys: 'layout', btns: [{ label: 'Layouts…', pick: run('mw:lay') }] }
      ] },
      { id: 'data', title: 'Live data', icon: 'M4 18l5-6 4 3 7-9', items: [
        { kind: 'info', label: 'DFN Client API', hint: D ? 'Desktop app · links go through the app' : 'Browser', value: apiTxt, ink: A.status === 'on' ? 'var(--up)' : A.status === 'err' ? 'var(--dn)' : 'var(--ink2)' },
        { kind: 'btns', label: 'Connection', hint: D ? 'Sign-in can be saved on this computer, encrypted by Windows' : 'Connect each time you open the page', keys: 'api dfn login password connect sign in stream', btns: [{ label: 'DFN Client API…', pick: run('x:api'), pri: true }] },
        { kind: 'btns', label: 'Excel', hint: 'PRO 12 Link to Excel workbook or CSV feed', keys: 'excel workbook csv link', btns: [{ label: 'Live from Excel…', pick: run('x:feed') }, { label: 'Link to Excel…', pick: run('x:link') }] },
        { kind: 'seg', label: 'Trades to keep', hint: 'Market Time & Sales and each Time and Sales window', keys: 'trades time sales tape history memory', opts: seg(Number(S.keep) || 5000, [[2000, '2,000', () => this.__setPut({ keep: 2000 })], [5000, '5,000', () => this.__setPut({ keep: 5000 })], [10000, '10,000', () => this.__setPut({ keep: 10000 })], [20000, '20,000', () => this.__setPut({ keep: 20000 })]]) },
        { kind: 'info', label: 'Now', hint: 'From the live feed', value: ((F.rows || []).length) + ' Saudi symbols · ' + ((F.tape || []).length) + ' trades kept' }
      ] },
      { id: 'speed', title: 'Performance', icon: 'M13 3L4 14h7l-1 7 9-11h-7z', items: [
        { kind: 'seg', label: 'Screen update speed', hint: 'Fast = most up to date · Power saver = lightest on the computer', keys: 'speed performance fast slow battery cpu refresh', opts: seg(S.perf || 'balanced', [['fast', 'Fast', () => this.__setPut({ perf: 'fast' })], ['balanced', 'Balanced', () => this.__setPut({ perf: 'balanced' })], ['saver', 'Power saver', () => this.__setPut({ perf: 'saver' })]]) },
        { kind: 'tog', label: 'Fast scrolling in Market Watch', hint: 'Draws only the rows on screen (large lists)', keys: 'virtual scroll rows', t: tog(S.virt !== false, () => this.__setPut({ virt: S.virt === false })) },
        { kind: 'info', label: 'Last screen update', hint: 'Lower is faster', value: Math.round(this.__ms || 0) + ' ms' },
        { kind: 'info', label: 'Updates while hidden', hint: 'Always paused when the window is minimised or in the background', value: 'Paused' }
      ] },
      { id: 'menus', title: 'Menus & keys', icon: 'M4 7h16M4 12h16M4 17h16', items: [
        { kind: 'btns', label: 'Symbol information', hint: 'Names, short descriptions, sectors and markets shown in the windows. Paste your own symbol list (CSV).', keys: 'symbol information name description sector market list csv', btns: [{ label: 'Symbol information…', pick: () => { if (STS.symInfo) { STS.symInfo.dialog(); } } }] },
        { kind: 'btns', label: 'Right-click menu order', hint: 'Move items up or down in the Market Watch right-click menu', keys: 'right click context menu order arrange move', btns: [{ label: 'Arrange…', pick: () => { if (STS.menuOrder) { STS.menuOrder.dialog(); } } }] },
        { kind: 'btns', label: 'Menu Studio', hint: 'Rename, move, hide menu items and set shortcuts', keys: 'menu shortcut keyboard keys', btns: [{ label: 'Menu Studio…', pick: run('ms:open') }] },
        { kind: 'info', label: 'Shortcuts', hint: 'Work when no text box is selected', value: 'Ctrl+S save · Ctrl+O open · Ctrl+Shift+S save as · Ctrl+, settings · Alt+I TASI' }
      ] },
      { id: 'backup', title: 'Backup & reset', icon: 'M12 3v12M7 10l5 5 5-5M4 19h16', items: [
        { kind: 'btns', label: 'Back up everything', hint: 'Workspaces, Market Watch, menus, reports, scans, formulas and settings in one file (no password)', keys: 'backup export all', btns: [{ label: 'Download backup', pick: () => this.__setBackup(), pri: true }] },
        { kind: 'btns', label: 'Restore a backup', hint: rest ? 'Ready: backup from ' + this.__wsAgo(rest.savedAt) + ' · ' + Object.keys(rest.storage || {}).length + ' items. This replaces your current settings.' : 'Choose a backup file (.json)', keys: 'restore import', btns: rest ? [{ label: 'Restore now', pick: () => this.__setRestore(rest), pri: true }, { label: 'Cancel', pick: () => this.setState({ setRestore: null }) }] : [{ label: 'Choose backup…', pick: () => this.__wsPick() }] },
        { kind: 'btns', label: 'Reset all settings', hint: st.setReset ? 'Click again to confirm. Workspaces, lists and layouts go back to the start. Your DFN sign-in is kept.' : 'Back to a clean start', keys: 'reset default clear', btns: [{ label: st.setReset ? 'Confirm reset' : 'Reset…', danger: true, pick: () => { if (st.setReset) { this.__setResetAll(); } else { this.setState({ setReset: true }); } } }] },
        { kind: 'info', label: 'Storage used', hint: 'Settings and workspaces on this computer', value: kb(used) }
      ] },
      { id: 'about', title: 'About', icon: 'M12 8h.01M11 12h1v5h1', items: [
        { kind: 'info', label: 'Application', hint: 'Smart Ticker · Saudi Market Terminal', value: D ? 'Desktop app ' + D.version : 'Web app' },
        // PRO 12's history archive on this computer (desktop): what the charts can use when DFN's history service is not available
        ...(() => {
          if (!D || D.shell === 'web') { return []; }
          const s = (window.__stsP12 || {}).st;
          return [{ kind: 'info', label: 'PRO 12 history', hint: s && s.found ? 'Read from ' + s.folder : 'No DirectFN PRO 12 history archive on this computer',
            value: s && s.found ? (s.daily || 0) + ' symbols daily · ' + (s.adjusted || 0) + ' adjusted · ' + (s.intradayDays || 0) + ' days of 1-minute bars' : 'Not found' }];
        })(),
        // automatic updates (desktop): the launcher's status, a check on request, and the install when a new version is ready
        ...(() => {
          const desk = !!D && D.shell !== 'web'; const U = window.__stsUpd; const s = (U && U.st) || null;
          if (!desk) { return [{ kind: 'info', label: 'Updates', hint: 'The web app updates when its server is updated', value: 'With the server' }]; }
          const val = !s ? '—' : ({ off: 'Off', idle: 'On', checking: 'Checking…', downloading: 'Downloading ' + (s.latest || ''), uptodate: 'Up to date', ready: (s.latest || '') + ' ready', installing: 'Installing…', error: 'Problem' })[s.state] || s.state;
          const hint = !s || s.state === 'off' ? 'Not set up. IT turns them on with the setup: /UPDATEURL=https://…' : s.state === 'error' ? (s.error || 'The last check failed') : 'Feed ' + (s.feed || '') + (s.checked ? ' · checked ' + new Date(s.checked).toLocaleString() : '');
          const btns = [{ label: 'Check now', pick: () => { if (U) { U.check().then(() => setTimeout(() => this.setState({}), 1600)); } } }];
          if (s && s.state === 'ready') { btns.push({ label: 'Restart and update to ' + s.latest, pri: true, pick: () => U.install() }); }
          return [{ kind: 'info', label: 'Updates', hint: hint, value: val }].concat(s && s.state !== 'off' ? [{ kind: 'btns', label: 'Check for updates', hint: 'Ask the update feed now', keys: 'update upgrade version new', btns: btns }] : []);
        })(),
        { kind: 'info', label: 'Data folder', hint: 'Settings, window profile and connection log', value: D ? '%LOCALAPPDATA%\\DirectFN\\SmartTradeStation' : 'This browser' },
        { kind: 'btns', label: 'Help', hint: 'Guides and support', keys: 'help guide support', btns: [{ label: 'Profile & help', pick: run('view:profile') }] }
      ] }
    ];
    const q = String(st.setQ || '').trim().toLowerCase();
    const tr = (t) => { try { const r = I && I.tr ? I.tr(String(t)) : null; return r ? String(r).toLowerCase() : ''; } catch (err) { return ''; } };
    const hit = (s, it) => !q || [s.title, it.label, it.hint, it.keys || ''].some((x) => String(x || '').toLowerCase().indexOf(q) >= 0 || tr(x).indexOf(q) >= 0);
    const secId = st.setSec || 'general';
    const shown = sections.map((s) => Object.assign({}, s, { items: s.items.filter((it) => hit(s, it)).map((it) => Object.assign({ isSeg: it.kind === 'seg', isTog: it.kind === 'tog', isBtns: it.kind === 'btns', isInfo: it.kind === 'info', isHead: it.kind === 'head', isRow: it.kind !== 'head', ink: it.ink || 'var(--ink)' }, it, { btns: (it.btns || []).map((b) => Object.assign({ cls: 'ap-b' + (b.pri ? ' pri0' : ''), bg: b.danger ? 'var(--dn)' : b.pri ? 'var(--acc)' : 'var(--bg)', fg: b.danger || b.pri ? '#fff' : 'var(--ink)', bd: b.danger ? 'var(--dn)' : b.pri ? 'var(--acc)' : 'var(--line3)' }, b)) })) }))
      .filter((s) => s.items.length && (q || s.id === secId));
    return {
      open: !!st.setOpen, close: () => this.setState({ setOpen: false, setReset: false }),
      q: st.setQ || '', onQ: (e) => this.setState({ setQ: e.target.value }), clearQ: () => this.setState({ setQ: '' }), hasQ: !!q,
      nav: sections.map((s) => ({ label: s.title, icon: s.icon, on: !q && s.id === secId, bg: !q && s.id === secId ? 'var(--sel)' : 'transparent', ink: !q && s.id === secId ? 'var(--acc)' : 'var(--ink)', bar: !q && s.id === secId ? 'var(--acc)' : 'transparent', pick: () => this.setState({ setSec: s.id, setQ: '', setReset: false }) })),
      secs: shown, none: !shown.length, noneTxt: 'Nothing matches "' + (st.setQ || '') + '"'
    };
  }

  // Market Watch: draw only the rows on screen (plus a margin) when the list is long.
  __mwVirt(v) {
    if (!v) { return v; }
    v.mwPadTop = '0px'; v.mwPadBot = '0px';
    v.mwScroll = this.__mwScrollFn || (this.__mwScrollFn = (e) => {
      const el = e.currentTarget || e.target; if (!el) { return; }
      this.__mwST = el.scrollTop; this.__mwVH = el.clientHeight; const w = this.__mwWin; if (!w) { return; }
      const first = Math.floor(el.scrollTop / w.rh); const last = Math.ceil((el.scrollTop + el.clientHeight) / w.rh);
      if ((first < w.a + 8 && w.a > 0) || (last > w.b - 8 && w.b < w.n)) { if (!this.__mwRaf) { this.__mwRaf = requestAnimationFrame(() => { this.__mwRaf = null; this.setState({}); }); } }
    });
    const all = v.rows; this.__mwWin = null;
    if (!Array.isArray(all) || this.__setGet().virt === false || all.length <= 120 || !v.isGrid) { return v; }
    const n = all.length; const rh = parseFloat(all[0] && all[0].rowH) || 25;
    const top = this.__mwST || 0; const vh = this.__mwVH || window.innerHeight || 900;
    const a = Math.max(0, Math.floor(top / rh) - 25); const b = Math.min(n, Math.ceil((top + vh) / rh) + 25);
    this.__mwWin = { a: a, b: b, rh: rh, n: n };
    v.rows = all.slice(a, b); v.mwPadTop = (a * rh) + 'px'; v.mwPadBot = ((n - b) * rh) + 'px';
    const syms = all.map((r) => r.sym); const ok = v.onKey;
    v.onKey = (e) => {
      if (ok) { ok(e); }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') { return; }
      const el = e.currentTarget;
      requestAnimationFrame(() => {
        const i = syms.indexOf((this.state || {}).sel); if (i < 0 || !el) { return; }
        const head = 48; const y = i * rh;
        if (y < el.scrollTop) { el.scrollTop = y; } else if (head + y + rh > el.scrollTop + el.clientHeight) { el.scrollTop = head + y + rh - el.clientHeight; }
      });
    };
    return v;
  }

  // ---------- Functions on / off (Settings › Functions) ----------
  // [id, label, hint, group, actions that open it]
  __fnList() {
    return [
      ['dbp', 'Depth by price', 'Price levels window · live depth subscription', 'Market windows', ['win:dbp']],
      ['dbo', 'Depth by order', 'Order queue window · live depth subscription', 'Market windows', ['win:dbo']],
      ['ts', 'Time and Sales', 'Trades of one symbol', 'Market windows', ['win:ts']],
      ['mts', 'Market Time & Sales', 'Trades of the whole market', 'Market windows', ['win:mts']],
      ['dq', 'Detail quote', 'Quote, cash flow and performance window', 'Market windows', ['win:dq', 'win:cf']],
      ['tk', 'Order ticket', 'Buy and sell tickets', 'Market windows', ['win:buy', 'win:sell']],
      ['chart', 'Pro Chart', 'Chart screen and floating chart windows', 'Screens', ['view:chart', 'win:pc']],
      ['scanner', 'Pro Scanner', 'Technical scans', 'Screens', ['view:scanner']],
      ['formula', 'Formula builder', 'Custom formulas', 'Screens', ['view:formula']],
      ['library', 'Studies library', 'Indicator reference', 'Screens', ['view:library']],
      ['auctions', 'Theoretical auctions', 'Opening and closing auctions', 'Screens', ['view:auctions']],
      ['reports', 'Reports', 'Report builder', 'Screens', ['view:reports']],
      ['portfolio', 'Portfolio ✦ AI', 'Holdings and AI insights', 'Screens', ['view:portfolio']],
      ['us', 'US market', 'US symbols in Market Watch and the live stream', 'Data', ['mw:us']],
      ['heat', 'Heat map', 'Market Watch heat map view', 'Data', ['mw:heat']],
      ['ai', 'PRO AI', 'Ask PRO AI and AI market summary', 'Data', ['ai:ask', 'ai:market']]
    ];
  }

  __fnOff() { const s = this.__setGet(); return s.off && typeof s.off === 'object' ? s.off : {}; }

  __fnOfAct(act) { const a = String(act || ''); const f = this.__fnList().find((x) => x[4].indexOf(a) >= 0); return f ? f[0] : ''; }

  __fnOn(act) { const id = this.__fnOfAct(act); return !id || !this.__fnOff()[id]; }

  __fnLabel(id) { const f = this.__fnList().find((x) => x[0] === id); return f ? f[1] : id; }

  __fnSet(id, on) {
    const off = Object.assign({}, this.__fnOff()); if (on) { delete off[id]; } else { off[id] = true; }
    this.__setPut({ off: off });
    if (!on && ['dbp', 'dbo', 'ts', 'mts', 'dq', 'tk', 'chart'].indexOf(id) >= 0) { const st = this.state || {}; const t = id === 'chart' ? 'pc' : id; if (st.wins) { this.setState({ wins: st.wins.filter((w) => w.type !== t) }); } }
    try { if (window.PRO13 && window.PRO13.applyNav) { window.PRO13.applyNav(); } } catch (err) { /* ignore */ }
    const A = window.__stsApi; if (A && A.ws && A.mbeAuth && (id === 'us' || id === 'ts' || id === 'mts' || id === 'chart')) { this.flash(this.__fnLabel(id) + (on ? ' is on' : ' is off') + ' · the live stream follows from the next connection'); }
    else { this.flash(this.__fnLabel(id) + (on ? ' is on' : ' is off')); }
  }

  __fnVals() {
    const off = this.__fnOff(); const groups = {};
    this.__fnList().forEach((f) => { (groups[f[3]] = groups[f[3]] || []).push(f); });
    return Object.keys(groups).map((g) => ({ g: g, items: groups[g].map((f) => ({ kind: 'tog', label: f[1], hint: f[2], keys: 'function enable disable on off ' + f[0], t: { on: !off[f[0]], txt: off[f[0]] ? 'OFF' : 'ON', bg: off[f[0]] ? 'var(--bg)' : 'var(--up)', ink: off[f[0]] ? 'var(--mute)' : '#fff', bd: off[f[0]] ? 'var(--line3)' : 'var(--up)', pick: () => this.__fnSet(f[0], !!off[f[0]]) } })) }));
  }

  // Market windows show only live data once the DFN Client API is connected (no recorded samples mixed in).
  __winSamplesApi() {
    const S0 = this.__winSamples0();
    if (!(window.__stsApi && window.__stsApi.token)) { return S0; }
    return Object.assign({}, S0, { dbp: {}, dbo: {}, ts: {}, dq: {} });
  }

  menuData() {
    // Proposed Smart Ticker menu structure. [label, shortcut, isCurrentView]. mn = index of the Alt letter.
    return [
      { id: 'file', label: 'File', sections: [
        { title: 'Workspace', items: [['New workspace', 'Ctrl+N'], ['Open workspace…', 'Ctrl+O'], ['Save workspace', 'Ctrl+S'], ['Save workspace as…', ''], ['Workspace 5', 'RECENT']] },
        { title: 'Layout', items: [['Lock layout', ''], ['Reset layout', ''], ['Import layout…', ''], ['Export layout…', ''], ['Print', 'Ctrl+P']] },
        { title: 'Session', items: [['Log out', ''], ['Exit', 'Alt+F4']] }
      ] },
      { id: 'trade', label: 'Trade', sections: [
        { title: 'Orders', items: [['Buy', ''], ['Sell', ''], ['Amend order', ''], ['Cancel order', ''], ['Order list', '']] },
        { title: 'Account', items: [['Portfolio', ''], ['Account summary', ''], ['Buying power', ''], ['Executed trades', ''], ['Cash statement', '']] }
      ] },
      { id: 'market', label: 'Market', sections: [
        { title: 'Overview', items: [['Market Watch', '', true], ['Market Time & Sales', ''], ['Market summary', ''], ['Sectors', ''], ['Indices', ''], ['Heat map', ''], ['Top movers', '']] },
        { title: 'Markets', items: [['Main Market', ''], ['Nomu-Parallel Market', ''], ['Sukuk & Bonds Market', ''], ['Futures Market', ''], ['Option Market', ''], ['US Market', '']] },
        { title: 'Information', items: [['News & Announcements', ''], ['Corporate actions', ''], ['Market calendar', '']] }
      ] },
      { id: 'quote', label: 'Quote', sections: [
        { title: 'Selected symbol', items: [['Detail quote', ''], ['Snap quote', ''], ['Depth by price', ''], ['Depth by order', ''], ['Time and Sales', ''], ['Cash Flow Detail Quote', '']] }
      ] },
      { id: 'analyze', label: 'Analyze', sections: [
        { title: 'Charts', items: [['Pro Chart', ''], ['Compare symbols', '']] },
        { title: 'Analysis', items: [['Theoretical auctions', ''], ['Screener', ''], ['Technical scans', ''], ['Performance', '']] }
      ] },
      { id: 'tools', label: 'Tools', mn: 1, sections: [
        { title: 'Lists', items: [['My Watch', ''], ['New watch list', ''], ['Import symbols…', '']] },
        { title: 'Alerts', items: [['Price alerts', ''], ['Alert history', '']] },
        { title: 'Export & Excel', items: [['Export…  XLSX · CSV · JSON · PDF', 'Ctrl+E'], ['Link to Excel (live)', ''], ['Live from Excel workbook…', ''], ['Copy grid', 'Ctrl+C']] },
        { title: 'Reports', items: [['Report list', 'Ctrl+R'], ['Build your report', ''], ['✦ Build a report with AI', '']] }
      ] },
      { id: 'settings', label: 'Settings', sections: [
        { title: 'Display', items: [['Theme', 'DARK / BRIGHT'], ['Font size', ''], ['Row density', ''], ['Flash on price change', '']] },
        { title: 'Market Watch', items: [['Columns…', ''], ['Colors', ''], ['Default sort', '']] },
        { title: 'General', items: [['Language', 'عربي'], ['Notifications', ''], ['Connection', ''], ['Change password', '']] }
      ] },
      { id: 'help', label: 'Help', sections: [
        { title: 'Help', items: [['User guide', 'F1'], ['Keyboard shortcuts', ''], ['What is new in Smart Ticker', '']] },
        { title: 'Support', items: [['Contact support', ''], ['Send feedback', ''], ['About Smart Ticker', '']] }
      ] }
    ];
  }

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
      const passSeen = new Set();   // G1: a symbol listed in both the rows and the intl list must add its trades only once
      res.rows.concat(res.intl || []).forEach((r) => {
        const pk = r[0] + '|' + (r[23] || ''); if (passSeen.has(pk)) { return; } passSeen.add(pk);
        const o = prev[pk]; const p = o ? o[3] : null;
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
    // 2.5.0: asked for every field of every instrument at every flush (about 190,000 times each time): the tables are built once and each label is remembered
    const raw = String(label || ''); const memo = window.__stsFM || (window.__stsFM = new Map()); const hit = memo.get(raw); if (hit !== undefined) { return hit; }
    const t = raw.replace(/\s+/g, ' ').trim().toLowerCase();
    const M = window.__stsFT || (window.__stsFT = { 'symbol': 'dispProp1', 'الرمز': 'dispProp1', 'رمز': 'dispProp1', 'code': 'dispProp1', 'name': 'dispProp', 'description': 'dispProp', 'اسم السهم': 'dispProp', 'الاسم': 'dispProp', 'الوصف': 'dispProp',
      'last': 'ltp', 'last price': 'ltp', 'آخر تنفيذ': 'ltp', 'آخر سعر': 'ltp', '% chg': 'pctChg', '% change': 'pctChg', 'change %': 'pctChg', 'التغير%': 'pctChg', 'التغير %': 'pctChg', 'نسبة التغير': 'pctChg', 'chg': 'chg', 'change': 'chg', 'التغير': 'chg',
      'net cash': 'netCash', 'net cash flow': 'netCash', 'صافي السيولة': 'netCash', 'bid qty': 'bbq', 'كمية أفضل طلب': 'bbq', 'كمية الطلب': 'bbq', 'bid': 'bbp', 'أفضل طلب': 'bbp', 'الطلب': 'bbp', 'offer': 'bap', 'ask': 'bap', 'أفضل عرض': 'bap', 'العرض': 'bap',
      'offer qty': 'baq', 'ask qty': 'baq', 'كمية أفضل عرض': 'baq', 'كمية العرض': 'baq', 'volume': 'vol', 'حجم التداول': 'vol', 'الكمية': 'vol', 'turnover': 'tovr', 'value': 'tovr', 'قيمة التداول': 'tovr', 'القيمة': 'tovr',
      'cash map %': 'cashMap', 'cash map': 'cashMap', 'مخطط السيولة %': 'cashMap', 'خريطة السيولة %': 'cashMap', 'open': 'open', 'إفتتاح': 'open', 'افتتاح': 'open', 'الافتتاح': 'open', 'high': 'high', 'أعلى': 'high', 'الأعلى': 'high', 'low': 'low', 'أدنى': 'low', 'الأدنى': 'low',
      'prev close': 'prvCls', 'prev. close': 'prvCls', 'previous close': 'prvCls', 'إقفال سابق': 'prvCls', 'الإغلاق السابق': 'prvCls' });
    const codes = window.__stsFC || (window.__stsFC = ['dispProp1', 'dispProp', 'ltp', 'pctChg', 'chg', 'netCash', 'bbq', 'bbp', 'bap', 'baq', 'vol', 'tovr', 'cashMap', 'open', 'high', 'low', 'prvCls']);
    let r = Object.prototype.hasOwnProperty.call(M, t) && M[t] ? M[t] : null;
    if (!r) { const c = codes.find((x) => x.toLowerCase() === t); r = c || null; }
    if (memo.size < 4000) { memo.set(raw, r); }
    return r;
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
      const last = z(n(r.ltp)); const prev = z(n(r.prvCls)); const tov = z(n(r.tovr)); const vol = z(n(r.vol)); const bid = z(n(r.bbp)); const offer = z(n(r.bap)); const hi = z(n(r.high)); const lo = z(n(r.low));
      const chg = n(r.chg) != null ? n(r.chg) : (last && prev ? last - prev : 0);
      const pct = n(r.pctChg) != null ? n(r.pctChg) : (last && prev ? (last - prev) / prev * 100 : 0);
      // 1.7 cash flow: cash in + cash out = turnover, net = in - out, map = in / turnover
      let cm = n(r.cashMap); let net = n(r.netCash);
      if (cm == null && net != null && tov > 0) { cm = ((tov + net) / 2 / tov) * 100; }
      if (cm == null && net == null && window.__stsCashOf) { const cf = window.__stsCashOf(String(r.dispProp1 || sym).replace(/\.\w+$/, '')); if (cf && cf.tov > 0) { cm = (cf.inV / cf.tov) * 100; } }
      cm = cm == null || !isFinite(cm) ? 0 : Math.max(0, Math.min(100, cm));
      if (net == null) { net = cm ? (2 * tov * cm) / 100 - tov : 0; }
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

  // ---------- Right-click menu (Smart Ticker) ----------
  openMenuAt(e, sym) {
    if (e && e.preventDefault) { e.preventDefault(); }
    let x = 160; let y = 160; let W = 1600; let H = 900;
    try {
      const el = e && e.currentTarget;
      const root = el && el.closest ? el.closest('.t-dark, .t-bright') : null;
      if (root) {
        const rc = root.getBoundingClientRect();
        const sc = root.offsetWidth ? rc.width / root.offsetWidth : 1;
        W = root.offsetWidth; H = root.offsetHeight;
        if (e.clientX != null) {
          x = (e.clientX - rc.left) / sc; y = (e.clientY - rc.top) / sc;
        } else if (el.getBoundingClientRect) {
          const r = el.getBoundingClientRect();
          x = (r.left - rc.left) / sc + 120; y = (r.bottom - rc.top) / sc;
        }
      }
    } catch (err) { /* keep defaults */ }
    this.setState({ sel: sym, ctx: sym, cmX: x, cmY: y, cmW: W, cmH: H, cmSub: '', cmFind: '', card: false, menu: '', colsOpen: false, sectorOpen: false });
  }

  flash(text, undo) {
    const id = (this.__toastId || 0) + 1;
    this.__toastId = id;
    this.setState({ toast: { text: text, undo: undo || null, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 4200);
  }

  toastVals() {
    const t = (this.state || {}).toast;
    if (!t) { return { on: false }; }
    return {
      on: true,
      text: t.text,
      undo: t.undo ? () => { t.undo(); this.setState({ toast: null }); } : false,
      close: () => this.setState({ toast: null })
    };
  }

  menuDefs() {
    const I = {
      buy: 'M12 19V5M5 12l7-7 7 7', sell: 'M12 5v14M5 12l7 7 7-7',
      alert: 'M6 16v-5a6 6 0 0 1 12 0v5l2 2H4zM10 21h4',
      star: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z',
      copy: 'M8 8h12v12H8zM4 16V4h12', xls: 'M4 4h16v16H4zM9 9l6 6M15 9l-6 6',
      dq: 'M4 6h16M4 12h10M4 18h7', fq: 'M4 4h16v16H4zM4 9h16M10 9v11',
      dbp: 'M4 6h8M4 10h12M4 14h16M4 18h6', dbo: 'M4 6h3M10 6h10M4 12h3M10 12h7M4 18h3M10 18h4',
      ts: 'M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z',
      pc: 'M6 4v4M6 16v4M4 8h4v8H4zM14 3v3M14 14v5M12 6h4v8h-4zM20 8v12', ilt: 'M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z',
      cf: 'M12 3v18M16 7h-6a3 3 0 0 0 0 6h4a3 3 0 0 1 0 6H8', tm: 'M3 4h18v12H3zM8 20h8M12 16v4M7 12l3-3 3 2 4-4',
      cmp: 'M3 17l5-6 4 3 8-9M3 20h18M14 5h6v6', ai: 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM19 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1z',
      news: 'M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M8 9h5M8 13h5', ann: 'M3 10v4h4l6 4V6l-6 4zM17 9a4 4 0 0 1 0 6',
      exp: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', ord: 'M5 3h14v18H5zM9 8h6M9 12h6M9 16h4',
      note: 'M5 4h10l4 4v12H5zM14 4v5h5',
      link: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
      hide: 'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a15 15 0 0 1-2.4 3M6.5 7.5C4.3 9 3 12 3 12s4 6 9 6a8.7 8.7 0 0 0 3.5-.7'
    };
    const secs = [
      { id: 'quote', en: 'QUOTES & DEPTH', ar: 'الأسعار والعمق', items: [
        { id: 'dq', en: 'Detail Quote', ar: 'عرض أسعار مفصل', key: 'D' },
        { id: 'fq', en: 'Full Quote', ar: 'عرض أسعار كامل', key: 'Q' },
        { id: 'dbp', en: 'Depth by Price', ar: 'الأوامر بالسعر', key: 'P' },
        { id: 'dbo', en: 'Depth by Order', ar: 'الأوامر حسب الطلب', key: 'O' },
        { id: 'ts', en: 'Time and Sales', ar: 'الصفقات', key: 'T' }
      ] },
      { id: 'chart', en: 'CHARTS & ANALYSIS', ar: 'الرسوم والتحليل', items: [
        { id: 'pc', en: 'Pro Chart', ar: 'الرسم البياني الاحترافي', key: 'C', sub: [
          { id: 'pc1', en: 'Intraday · 1 min', ar: 'لحظي · دقيقة' }, { id: 'pc5', en: '5 days · 15 min', ar: '5 أيام · 15 دقيقة' },
          { id: 'pcm', en: '1 month · daily', ar: 'شهر · يومي' }, { id: 'pc6', en: '6 months · daily', ar: '6 أشهر · يومي' },
          { id: 'pcy', en: '1 year · weekly', ar: 'سنة · أسبوعي' }, { id: 'pcfx', en: 'With my ƒx formulas', ar: 'مع معادلاتي ƒx', rule: true },
          { id: 'pccl', en: 'Classic chart', ar: 'الرسم البياني الكلاسيكي' }, { id: 'pcfull', en: 'Full Pro Chart screen', ar: 'شاشة الرسم البياني الكاملة' }, { id: 'pcwin', en: 'Pro Chart window (all tools)', ar: 'نافذة الرسم البياني الاحترافي (كل الأدوات)' }
        ] },
        { id: 'ilt', en: 'Intraday Liquidity by Time', ar: 'السيولة اللحظية حسب الوقت', key: 'L' },
        { id: 'cf', en: 'Cash Flow Detail Quote', ar: 'عرض أسعار التدفق النقدي', key: 'F' },
        { id: 'tm', en: 'Trading Monitor', ar: 'مراقب التداول', key: 'M' },
        { id: 'cmp', en: 'Compare with', ar: 'مقارنة مع', sub: [
          { id: 'cmpT', en: 'TASI index', ar: 'مؤشر تاسي' }, { id: 'cmpS', en: 'Sector index', ar: 'مؤشر القطاع' },
          { id: 'cmpP', en: 'Top 3 sector peers', ar: 'أكبر 3 شركات مماثلة' }, { id: 'cmpX', en: 'Choose symbol…', ar: 'اختر رمزاً…', rule: true }
        ] },
        { id: 'ai', en: 'Ask PRO AI about {s}', ar: 'اسأل PRO AI عن {s}', key: 'I', acc: true, sub: [
          { id: 'aiS', en: 'Summarize today', ar: 'ملخص اليوم' }, { id: 'aiM', en: 'Why did it move?', ar: 'لماذا تحرك السعر؟' },
          { id: 'aiF', en: 'Cash flow & pressure', ar: 'التدفق النقدي والضغط' }, { id: 'aiL', en: 'Key levels (pivots, VWAP)', ar: 'المستويات الرئيسية' },
          { id: 'aiP', en: 'Compare with sector peers', ar: 'مقارنة مع القطاع' }, { id: 'aiQ', en: 'Ask anything…', ar: 'اسأل أي سؤال…', rule: true }
        ] }
      ] },
      { id: 'info', en: 'NEWS & COMPANY', ar: 'الأخبار والشركة', items: [
        { id: 'news', en: 'News', ar: 'الأخبار', key: 'N', badge: 3 },
        { id: 'ann', en: 'Announcements', ar: 'الإعلانات', key: 'A', badge: 1 },
        { id: 'exp', en: 'Explorer', ar: 'مستكشف', sub: [
          { id: 'expP', en: 'Company profile', ar: 'ملف الشركة' }, { id: 'expF', en: 'Financial statements', ar: 'القوائم المالية' },
          { id: 'expC', en: 'Corporate actions & dividends', ar: 'إجراءات الشركة والتوزيعات' }, { id: 'expO', en: 'Major shareholders', ar: 'كبار الملاك' },
          { id: 'expI', en: 'Insider trades', ar: 'تداولات كبار التنفيذيين' }, { id: 'expS', en: 'Sector peers', ar: 'الشركات المماثلة', rule: true },
          { id: 'expX', en: 'Index membership', ar: 'عضوية المؤشرات' }
        ] }
      ] },
      { id: 'lists', en: 'ORDERS, LISTS & ALERTS', ar: 'الأوامر والقوائم والتنبيهات', items: [
        { id: 'ord', en: 'Open orders for {s}', ar: 'الأوامر المفتوحة لـ {s}', key: 'Ctrl+O' },
        { id: 'wl', en: 'Add to watch list', ar: 'اضف الى قائمة الأسهم', sub: [{ id: 'wlMy', en: 'My Watch', ar: 'قائمتي' }]
          .concat(((this.__mwPrefs ? this.__mwPrefs() : {}).lists || []).map((L) => ({ id: 'wl:' + L.id, en: L.name, ar: L.name })))   // your own lists (Saudi and US symbols)
          .concat([{ id: 'wlN', en: '+ New list…', ar: '+ قائمة جديدة…', rule: true }]) },
        { id: 'alert', en: 'Set price alert…', ar: 'تنبيه سعري…', key: 'Alt+A' },
        { id: 'note', en: 'Add note', ar: 'إضافة ملاحظة' }
      ] },
      { id: 'more', en: 'MORE', ar: 'المزيد', items: [
        { id: 'copy', en: 'Copy', ar: 'نسخ', sub: [
          { id: 'cpS', en: 'Symbol', ar: 'الرمز', key: 'Ctrl+C' }, { id: 'cpR', en: 'Row', ar: 'السطر' },
          { id: 'cpH', en: 'Row with headers', ar: 'السطر مع العناوين' }, { id: 'cpB', en: 'Bid / Offer', ar: 'الطلب / العرض' }
        ] },
        { id: 'xls', en: 'Export list to Excel', ar: 'تصدير القائمة إلى إكسل', key: 'Ctrl+E' },
        { id: 'link', en: 'Link window group', ar: 'ربط مجموعة النوافذ', sub: [
          { id: 'lk0', en: 'Not linked', ar: 'غير مرتبط', sw: 'var(--line3)' }, { id: 'lkB', en: 'Blue group', ar: 'المجموعة الزرقاء', sw: '#1463FF' },
          { id: 'lkG', en: 'Green group', ar: 'المجموعة الخضراء', sw: '#00A85A' }, { id: 'lkO', en: 'Orange group', ar: 'المجموعة البرتقالية', sw: '#F08A00' },
          { id: 'lkP', en: 'Purple group', ar: 'المجموعة البنفسجية', sw: '#8B5CF6' }
        ] },
        { id: 'hide', en: 'Hide symbol from list', ar: 'إخفاء الرمز من القائمة', key: 'Del' }
      ] }
    ];
    return { I: I, secs: secs };
  }

  ctxMenu(all, ctxSym, pins, togglePin) {
    if (!ctxSym) { return { open: false, accel: null }; }
    const st = this.state || {};
    const r = all.find((q) => q[0] === ctxSym);
    if (!r) { return { open: false, accel: null }; }
    const ar = (st.cmLang || ((window.__stsI18n && window.__stsI18n.lang) || 'en')) === 'ar';
    const T = (o) => (ar ? o.ar : o.en).replace('{s}', r[0]);
    const custom = !!st.cmCustom;
    const hidden = st.cmHidden || [];
    const find = (st.cmFind || '').trim().toLowerCase();
    const sub = st.cmSub || '';
    const recentIds = st.cmRecent || ['dq', 'pc', 'ts'];
    const linkId = st.cmLink || 'lk0';
    const pinned = pins.indexOf(r[0]) >= 0;
    const D = this.menuDefs();
    const I = D.I;
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const longName = r[0] === '1020' ? 'Bank Aljazira' : r[1];

    // flat index of every action (items + sub items) for labels, recent and search
    const flat = {};
    D.secs.forEach((sec) => sec.items.forEach((it) => {
      flat[it.id] = { def: it, label: T(it), path: T(it), ic: I[it.id] || I.dq };
      (it.sub || []).forEach((sb) => { flat[sb.id] = { def: sb, parent: it, label: T(sb), path: T(it) + ' › ' + T(sb), ic: I[it.id] }; });
    }));
    const quickDefs = [
      { id: 'buy', en: 'BUY', ar: 'شراء', tip: ['Buy · F1', 'شراء · F1'] },
      { id: 'sell', en: 'SELL', ar: 'بيع', tip: ['Sell · F2', 'بيع · F2'] },
      { id: 'alert', en: 'ALERT', ar: 'تنبيه', tip: ['Set price alert', 'تنبيه سعري'] },
      { id: 'watch', en: 'WATCH', ar: pinned ? 'في قائمتي' : 'متابعة', tip: [pinned ? 'Remove from My Watch' : 'Add to My Watch', pinned ? 'إزالة من قائمتي' : 'إضافة إلى قائمتي'] },
      { id: 'cpS', en: 'COPY', ar: 'نسخ', tip: ['Copy symbol · Ctrl+C', 'نسخ الرمز'] },
      { id: 'xls', en: 'EXCEL', ar: 'إكسل', tip: ['Export list to Excel', 'تصدير إلى إكسل'] }
    ];
    quickDefs.forEach((q) => { if (!flat[q.id]) { flat[q.id] = { def: q, label: T(q), path: T(q), ic: I.star }; } });

    const copyText = (txt) => { try { if (navigator.clipboard) { navigator.clipboard.writeText(txt); } } catch (err) { /* clipboard blocked */ } };
    const close = { ctx: '', cmSub: '', cmFind: '' };
    const say = (en, arTxt) => (ar ? arTxt : en);
    const run = (id) => {
      const f = flat[id] || { label: id, path: id };
      const rec = ['buy', 'sell', 'watch', 'cpS', 'hide'].indexOf(id) >= 0 ? recentIds : [id].concat(recentIds.filter((x) => x !== id)).slice(0, 4);
      this.setState(Object.assign({ cmRecent: rec }, close));
      const tag = r[0] + ' ' + longName;
      if (id === 'xls') { this.openXport({ tab: 'export', src: 'view' }); return; }
      const wmap = { dq: ['dq'], fq: ['dq'], dbp: ['dbp'], dbo: ['dbo'], ts: ['ts'], cf: ['dq', { tab: 'cash' }], buy: ['tk', { side: 'buy', price: null }], sell: ['tk', { side: 'sell', price: null }] };
      if (wmap[id]) { this.openWin(wmap[id][0], r[0], wmap[id][1]); return; }
      if (id === 'buy') { this.flash(say('Buy ticket · ' + tag + ' · offer ' + num(r[8], 2), 'تذكرة شراء · ' + tag + ' · العرض ' + num(r[8], 2))); return; }
      if (id === 'sell') { this.flash(say('Sell ticket · ' + tag + ' · bid ' + num(r[7], 2), 'تذكرة بيع · ' + tag + ' · الطلب ' + num(r[7], 2))); return; }
      if (id === 'watch' || id === 'wlMy') { togglePin(r[0]); this.flash(pinned ? say('Removed ' + r[0] + ' from My Watch', 'أزيل ' + r[0] + ' من قائمتي') : say('Added ' + r[0] + ' to My Watch', 'أضيف ' + r[0] + ' إلى قائمتي'), () => togglePin(r[0])); return; }
      if (/^wl:/.test(id) || id === 'wlN') {   // your own watch lists: add or remove this symbol, or start a new list with it
        const P = this.__mwPrefs(); const ls = (P.lists || []).slice();
        if (id === 'wlN') { const nm = 'List ' + (ls.length + 1); this.__mwSet({ lists: ls.concat([{ id: 'L' + Date.now().toString(36), name: nm, syms: [r[0]] }]) }); this.flash(say('Created watch list “' + nm + '” with ' + r[0] + ' · rename it in Customize › Watch lists', 'أنشئت قائمة «' + nm + '» تضم ' + r[0])); return; }
        const i = ls.findIndex((L) => L.id === id.slice(3)); if (i < 0) { return; } const L = ls[i]; const has = L.syms.indexOf(r[0]) >= 0;
        ls[i] = Object.assign({}, L, { syms: has ? L.syms.filter((x) => x !== r[0]) : L.syms.concat([r[0]]) }); this.__mwSet({ lists: ls });
        this.flash(has ? say('Removed ' + r[0] + ' from ' + L.name, 'أزيل ' + r[0] + ' من ' + L.name) : say('Added ' + r[0] + ' to ' + L.name, 'أضيف ' + r[0] + ' إلى ' + L.name));
        return;
      }
      if (id === 'hide') {
        const hs = (this.state.hiddenSyms || []).concat(r[0]);
        this.setState({ hiddenSyms: hs });
        this.flash(say(r[0] + ' hidden from this list', 'تم إخفاء ' + r[0]), () => this.setState({ hiddenSyms: (this.state.hiddenSyms || []).filter((x) => x !== r[0]) }));
        return;
      }
      if (id === 'cpS') { copyText(r[0]); this.flash(say('Copied ' + r[0], 'تم نسخ ' + r[0])); return; }
      if (id === 'cpR') { copyText([r[0], r[1], r[3], r[4], r[10]].join('\t')); this.flash(say('Copied row ' + r[0], 'تم نسخ السطر')); return; }
      if (id === 'cpH') { copyText('Symbol\tName\tLast\t%Chg\tVolume\n' + [r[0], r[1], r[3], r[4], r[10]].join('\t')); this.flash(say('Copied row with headers', 'تم نسخ السطر مع العناوين')); return; }
      if (id === 'cpB') { copyText(num(r[7], 2) + ' / ' + num(r[8], 2)); this.flash(say('Copied bid / offer', 'تم نسخ الطلب / العرض')); return; }
      if (id.indexOf('lk') === 0) { this.setState({ cmLink: id }); this.flash(say('Window link: ' + f.label, 'ربط النوافذ: ' + f.label)); return; }
      const goto = (view) => { try { if (window.PRO13 && window.PRO13.has(view)) { setTimeout(() => window.PRO13.mount(view), 350); } } catch (err) { /* canvas */ } };
      // Pro Chart opens as a floating window over Market Watch; formulas, the classic chart and the full screen open the Pro Chart screen
      if (id === 'pc' || (f.parent && f.parent.id === 'pc')) {
        if (['pcfx', 'pccl', 'pcfull'].indexOf(id) >= 0) { window.__stsChartSym = r[0]; goto('chart'); return; }
        if (id === 'pcwin') { this.openWin('pc', r[0], { full: true }); return; }
        const ivOf = { pc1: '1m', pc5: '15m', pcm: '1D', pc6: '1D', pcy: '1W' };
        this.openWin('pc', r[0], ivOf[id] ? { iv: ivOf[id] } : null);
        return;
      }
      if (id === 'ai' || /^ai[SMFLPQ]$/.test(id)) {
        const qs = { ai: 'Summarize ' + r[1] + ' today', aiS: 'Summarize ' + r[1] + ' today', aiM: 'Why did ' + r[1] + ' move today?', aiF: 'What does the cash flow say about ' + r[1] + '?', aiL: 'Key levels for ' + r[1], aiP: 'Compare ' + r[1] + ' with its sector peers', aiQ: '' };
        this.setState({ aiSym: r[0], sel: r[0] }); this.openAI(qs[id]); return;
      }
      if (window.STS && window.STS.action && window.STS.action(id, r[0], { src: 'ctx' })) { return; }
      this.setState({ msNc: { label: f.label, path: say('Right-click menu', 'قائمة الزر الأيمن') + ' › ' + f.path + ' · ' + tag } });
    };
    const toggleHide = (id) => this.setState({ cmHidden: hidden.indexOf(id) >= 0 ? hidden.filter((x) => x !== id) : hidden.concat(id) });

    const subFor = (it) => (it.sub || []).map((sb) => {
      const on = sb.id === 'wlMy' ? pinned : /^wl:/.test(sb.id) ? (((this.__mwPrefs().lists || []).find((L) => L.id === sb.id.slice(3)) || { syms: [] }).syms.indexOf(r[0]) >= 0) : sb.id === linkId;
      return {
        label: T(sb), key: sb.key || '', check: on ? '✓' : '',
        swatch: sb.sw || 'transparent', rule: sb.rule ? 'var(--line)' : 'transparent',
        color: on ? 'var(--acc)' : 'var(--ink)',
        pick: () => run(sb.id)
      };
    });
    const itemVals = (it, labelOverride) => {
      const isHidden = hidden.indexOf(it.id) >= 0;
      const hasSub = !!(it.sub && it.sub.length) && !custom && !labelOverride;
      const subOpen = hasSub && sub === it.id;
      return {
        label: labelOverride || T(it),
        key: custom || hasSub ? '' : (it.key || ''),
        ic: I[it.id] || (flat[it.id] && flat[it.id].ic) || I.dq,
        icColor: it.acc ? 'var(--acc)' : 'var(--mute)',
        color: it.acc ? 'var(--acc)' : 'var(--ink)',
        bg: subOpen ? 'var(--sel)' : 'transparent',
        op: custom && isHidden ? '0.45' : '1',
        check: isHidden ? '☐' : '☑',
        badge: custom ? false : (it.badge || false),
        arrow: hasSub ? (ar ? '◂' : '▸') : '',
        hasSub: hasSub ? 'menu' : false,
        subOpen: subOpen,
        sub: subOpen ? subFor(it) : [],
        hover: () => { if (!custom && (this.state.cmSub || '') !== (hasSub ? it.id : '')) { this.setState({ cmSub: hasSub ? it.id : '' }); } },
        pick: custom ? () => toggleHide(it.id) : hasSub ? () => this.setState({ cmSub: subOpen ? '' : it.id }) : () => run(it.id)
      };
    };

    let secs;
    let firstMatch = null;
    if (find) {
      const hits = [];
      Object.keys(flat).forEach((id) => {
        const f = flat[id];
        if (f.def.sub) { return; }
        const hay = (f.def.en + ' ' + f.def.ar + ' ' + (f.parent ? f.parent.en + ' ' + f.parent.ar : '')).toLowerCase();
        if (hay.indexOf(find) >= 0) { hits.push(Object.assign({}, f.def, { id: id, label: f.path })); }
      });
      firstMatch = hits.length ? hits[0].id : null;
      secs = hits.length ? [{ label: say('RESULTS', 'النتائج') + ' · ' + hits.length, items: hits.slice(0, 12).map((h) => Object.assign(itemVals(h, h.label), { ic: flat[h.id].ic, pick: () => run(h.id) })) }] : [];
    } else {
      secs = D.secs.map((sec) => ({
        label: ar ? sec.ar : sec.en,
        items: sec.items.filter((it) => custom || hidden.indexOf(it.id) < 0).map((it) => itemVals(it))
      })).filter((sec) => sec.items.length);
    }
    const nItems = secs.reduce((t, s2) => t + s2.items.length, 0);
    const showRecent = !find && !custom && recentIds.length > 0;
    const menuH = 52 + 47 + 37 + (showRecent ? 31 : 0) + secs.length * 23 + nItems * 24 + (nItems ? 6 : 44) + 30;
    const W = st.cmW || 1600; const H = st.cmH || 900;
    const mx = st.cmX == null ? 160 : st.cmX; const my = st.cmY == null ? 160 : st.cmY;
    const left = mx + 306 > W ? Math.max(4, mx - 306) : mx;
    const top = Math.max(4, Math.min(my, H - menuH - 26));
    const subRight = ar ? left < 254 : !(left + 306 + 250 > W);

    const accel = {};
    D.secs.forEach((sec) => sec.items.forEach((it) => { if (it.key && it.key.length === 1 && hidden.indexOf(it.id) < 0) { accel[it.key] = () => run(it.id); } }));
    accel.F1 = () => run('buy'); accel.F2 = () => run('sell'); accel.Delete = () => run('hide');

    const quick = quickDefs.map((q) => {
      const tone = q.id === 'buy' ? 'var(--up)' : q.id === 'sell' ? 'var(--dn)' : (q.id === 'watch' && pinned) ? 'var(--acc)' : 'var(--ink2)';
      return {
        label: T(q), tip: ar ? q.tip[1] : q.tip[0],
        ic: q.id === 'watch' ? I.star : q.id === 'cpS' ? I.copy : I[q.id],
        color: tone,
        bg: q.id === 'buy' ? 'var(--bidbg)' : q.id === 'sell' ? 'var(--askbg)' : 'transparent',
        pick: () => run(q.id)
      };
    });

    const linkColors = { lk0: 'transparent', lkB: '#1463FF', lkG: '#00A85A', lkO: '#F08A00', lkP: '#8B5CF6' };
    return {
      open: true,
      accel: custom ? null : accel,
      aria: say('Actions for ', 'إجراءات ') + r[0],
      dir: ar ? 'rtl' : 'ltr',
      x: left + 'px', y: top + 'px',
      subL: subRight ? '100%' : 'auto', subR: subRight ? 'auto' : '100%',
      sym: r[0], name: longName, last: num(r[3], 2),
      pct: (r[4] > 0 ? '+' : r[4] < 0 ? '−' : '') + num(r[4], 2) + '%',
      color: r[4] > 0 ? 'var(--up)' : r[4] < 0 ? 'var(--dn)' : 'var(--ink2)',
      tBid: say('BID', 'طلب'), tOffer: say('OFFER', 'عرض'), tVol: say('VOL', 'الكمية'),
      bid: num(r[7], 2), offer: num(r[8], 2), vol: num(r[10], 0),
      linkColor: linkColors[linkId] || 'transparent',
      quick: quick,
      find: st.cmFind || '',
      findPh: say('Search actions…  e.g. depth, news, chart', 'ابحث في الإجراءات…'),
      onFind: (e) => this.setState({ cmFind: e.target.value, cmSub: '' }),
      findKey: (e) => {
        e.stopPropagation();
        if (e.key === 'Enter' && firstMatch) { e.preventDefault(); run(firstMatch); }
        if (e.key === 'Escape') { this.setState(close); }
      },
      showRecent: showRecent,
      tRecent: say('RECENT', 'الأخيرة'),
      recent: recentIds.filter((id) => flat[id]).slice(0, 3).map((id) => ({ label: flat[id].label, pick: () => run(id) })),
      secs: secs,
      none: secs.length === 0,
      noneText: say('No action matches “' + find + '”', 'لا توجد نتائج'),
      custom: custom,
      customLabel: custom ? say('Done', 'تم') : say('Customize menu', 'تخصيص القائمة'),
      customColor: custom ? 'var(--acc)' : 'var(--ink2)',
      toggleCustom: () => this.setState({ cmCustom: !custom, cmSub: '', cmFind: '' }),
      tReset: say('Reset', 'استعادة'),
      reset: () => this.setState({ cmHidden: [] }),
      langs: [['en', 'EN'], ['ar', 'ع']].map((l) => ({
        label: l[1], on: (ar ? 'ar' : 'en') === l[0],
        bg: (ar ? 'ar' : 'en') === l[0] ? 'var(--acc)' : 'transparent',
        color: (ar ? 'ar' : 'en') === l[0] ? 'var(--onacc)' : 'var(--ink2)',
        pick: () => this.setState({ cmLang: l[0], cmSub: '' })
      }))
    };
  }

  sectorOf() {
    if (window.STS && window.STS.tdwl) { return window.STS.tdwl.map(); }
    // Proposed TASI sector mapping for the symbols on this board.
    return {
      '1010': 'banks', '1020': 'banks', '1120': 'banks', '1140': 'banks', '1150': 'banks', '1180': 'banks',
      '1111': 'fin', '1182': 'fin', '1183': 'fin',
      '1201': 'mat', '1202': 'mat', '1210': 'mat', '1211': 'mat', '1301': 'mat',
      '1212': 'cap', '1214': 'cap', '1302': 'cap', '1303': 'cap',
      '1213': 'cons'
    };
  }

  // ======================= MARKET WATCH · customisable grid =======================
  __mwCols() {
    // [id, label, group, width px, align, kind, title]
    return [
      ['sym', 'Symbol', 'id', 82, 'start', 'sym', ''], ['name', 'Short name', 'id', 150, 'start', 'name', 'Symbol name'], ['ldesc', 'Company', 'id', 220, 'start', 'txt', 'Full company name (short description)'], ['sector', 'Sector', 'id', 116, 'start', 'txt', 'TASI sector'], ['flags', 'Flags', 'id', 52, 'start', 'flags', 'Day high / low and symbol markers'],
      ['last', 'Last', 'price', 80, 'end', 'last', ''], ['pct', '% Chg', 'price', 70, 'end', 'heat', ''], ['chg', 'Chg', 'price', 62, 'end', 'tone', ''],
      ['bq', 'Bid Qty', 'book', 76, 'end', 'bidbar', ''], ['bid', 'Bid', 'book', 64, 'end', 'bid', ''], ['offer', 'Offer', 'book', 64, 'end', 'ask', ''], ['oq', 'Offer Qty', 'book', 76, 'end', 'askbar', ''], ['spr', 'Sprd %', 'book', 58, 'end', 'txt', 'Spread as % of the bid'],
      ['vol', 'Volume', 'act', 96, 'end', 'volbar', ''], ['tov', 'Turnover', 'act', 116, 'end', 'txt', ''], ['vwap', 'VWAP', 'act', 72, 'end', 'txt', 'Turnover / volume'],
      ['cash', 'Cash Map', 'cash', 100, 'start', 'cashmap', 'Cash in as % of turnover'], ['net', 'Net Cash', 'cash', 112, 'end', 'tone', ''], ['cashTov', 'Cash In T/O', 'cash', 108, 'end', 'txt', ''], ['cashOut', 'Cash Out T/O', 'cash', 108, 'end', 'txt', ''], ['cashVol', 'Cash In Vol', 'cash', 92, 'end', 'txt', ''],
      ['open', 'Open', 'sess', 64, 'end', 'txt', ''], ['high', 'High', 'sess', 64, 'end', 'txt', ''], ['low', 'Low', 'sess', 64, 'end', 'txt', ''], ['prev', 'Prev', 'sess', 64, 'end', 'txt', ''], ['rng', 'Rng %', 'sess', 58, 'end', 'txt', 'Day range as % of the previous close'],
      ['range', 'Today Range', 'rng', 140, 'start', 'range', 'Low to high of the day. Marker = last, thin line = previous close'], ['rngmap', 'Rng% Map', 'rng', 92, 'start', 'rngmap', '']
    ];
  }

  __mwGroups() { return { id: 'SYMBOL', price: 'PRICE', book: 'ORDER BOOK', act: 'ACTIVITY', cash: 'CASH FLOW', sess: 'SESSION', rng: 'RANGE' }; }

  __mwDefaults() {
    return { order: this.__mwCols().map((c) => c[0]), hidden: { sector: true, vwap: true, cashOut: true }, widths: {}, frozen: 2, toolbar: 'compact', ticker: true, tabs: true, winbar: true, bands: true, focus: false,
      grid: 'rows', zebra: true, sep: true, abbr: false, flash: true, palette: 'gr', rules: [], lists: [], layouts: [] };
  }

  __mwPrefs() {
    const st = this.state || {};
    if (st.mw) { return st.mw; }
    if (!this.__mwLoaded) {
      this.__mwLoaded = true;
      try { const t = window.localStorage.getItem('sts.mwPrefs'); if (t) { const o = JSON.parse(t); this.__mwBoot = Object.assign(this.__mwDefaults(), o.mw || {}); this.__mwBootState = { density: o.density, text: o.text, theme: o.theme }; } } catch (err) { /* storage blocked */ }
      if (this.__mwBootState) { const b = this.__mwBootState; setTimeout(() => this.setState({ mw: this.__mwBoot, density: b.density || (this.state || {}).density, text: b.text || (this.state || {}).text, theme: b.theme || (this.state || {}).theme }), 0); }
    }
    return this.__mwBoot || this.__mwDefaults();
  }

  __mwSave(mw, extra) {
    const st = this.state || {};
    try { window.localStorage.setItem('sts.mwPrefs', JSON.stringify({ mw: mw, density: (extra && extra.density) || st.density, text: (extra && extra.text) || st.text, theme: (extra && extra.theme) || st.theme })); } catch (err) { /* storage blocked */ }
  }

  // ---------- TASI index panel: clear cards, optional (prefs in sts.mwPrefs: ticker, tpMode, tpHide, tpPill) ----------
  __tpVals() {
    const st = this.state || {};
    const P = this.__mwPrefs();
    const ar = this.__msIsAr ? this.__msIsAr() : false;
    const say = (en, a) => (ar ? a : en);
    const hide = P.tpHide || {};
    const cards = (P.tpMode || 'cards') !== 'line';
    const focusOn = !!P.focus;
    const F = window.__stsFeed;
    const feedRows = F && F.rows && F.rows.length ? F.rows : null;
    const isIdx = (r) => /^(TASI|NOMUC|TASI\.TDWL|NOMUC\.TDWL|TASI INDEX|NOMU)$/i.test(String(r[0])) || /^(TASI|NOMUC)$/i.test(String(r[1]));
    const IX = (F && F.idx) || {};
    const findIdx = (k) => { const x = IX[k]; if (x && Number(x.ltp)) { const n = (v) => Number(v) || 0; return [k, k, 0, n(x.ltp), n(x.pctChg), n(x.chg), 0, 0, 0, 0, n(x.vol), n(x.tovr), 0, n(x.open), n(x.high), n(x.low), n(x.prvCls)]; } return (feedRows || []).find((r) => String(r[0]).toUpperCase().replace('.TDWL', '') === k || String(r[1]).toUpperCase() === k); };
    const SNAP = 'Snapshot 08-Oct-2026 10:59';
    // Index levels: from the Excel / DFN feed when it carries TASI / NOMUC, otherwise the 08-Oct snapshot.
    const idxDefs = [['tasi', 'TASI', 'Main market index', [10444.89, -97.34, -0.92], 'YTD −0.44%'], ['nomu', 'NOMUC', 'Nomu-Parallel index', [21638.03, -146.94, -0.67], '']];
    const f2 = (v) => Number(v).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const sg = (v, d) => (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(d == null ? 2 : d);
    const ab = (v) => { const a = Math.abs(v); return a >= 1e9 ? (v / 1e9).toFixed(2) + 'B' : a >= 1e6 ? (v / 1e6).toFixed(2) + 'M' : a >= 1e3 ? (v / 1e3).toFixed(1) + 'K' : String(Math.round(v)); };
    let idxLive = false;
    const idx = idxDefs.filter((d) => !hide[d[0]]).map((d) => {
      const r = findIdx(d[1]);
      const v = r && r[3] ? [r[3], r[5], r[4]] : d[3];
      if (r && r[3]) { idxLive = true; }
      const up = v[1] > 0; const dn = v[1] < 0;
      return {
        name: d[1], sub: say(d[2], d[0] === 'tasi' ? 'مؤشر السوق الرئيسية' : 'مؤشر نمو الموازي'), val: f2(v[0]), chg: sg(v[1]), pct: sg(v[2]) + '%', arrow: up ? '▲' : dn ? '▼' : '=',
        chipBg: up ? 'var(--up)' : dn ? 'var(--dn)' : 'var(--chip)', chipInk: up || dn ? '#FFFFFF' : 'var(--ink2)',
        extra: r && r[3] ? say('Open ', 'الافتتاح ') + (r[13] ? f2(r[13]) : '—') + ' · ' + say('High ', 'الأعلى ') + (r[14] ? f2(r[14]) : '—') + ' · ' + say('Low ', 'الأدنى ') + (r[15] ? f2(r[15]) : '—') : (d[4] || say('Prev close ', 'الإغلاق السابق ') + f2(v[0] - v[1])),
        tip: d[1] + ' · ' + (r && r[3] ? 'Excel / DFN feed' : SNAP)
      };
    });
    // Market statistics: whole market from the snapshot, or the symbols in the linked feed.
    let m = { up: 17, dn: 245, eq: 9, vol: 68691732, tov: 1094413881.92, trades: 108418, map: 38.21, n: 271, live: false };
    if (feedRows) {
      const rows = feedRows.filter((r) => !isIdx(r));
      const traded = rows.filter((r) => r[10] > 0);
      const tov = traded.reduce((a, r) => a + (Number(r[11]) || 0), 0);
      const cin = traded.reduce((a, r) => a + (Number(r[20]) || 0), 0);
      m = { up: traded.filter((r) => r[4] > 0).length, dn: traded.filter((r) => r[4] < 0).length, eq: traded.filter((r) => !r[4]).length, vol: traded.reduce((a, r) => a + (Number(r[10]) || 0), 0), tov: tov, trades: null, map: tov && cin ? (cin / tov) * 100 : null, n: rows.length, live: true };
    }
    const TI = IX.TASI; if (TI && TI.ups != null) { const n = (v) => Number(v) || 0; const ci = n(TI.cit); const co = n(TI.cot); m = { up: n(TI.ups), dn: n(TI.dwns), eq: n(TI.unchg), vol: n(TI.vol), tov: n(TI.tovr), trades: TI.trades != null ? n(TI.trades) : null, map: ci + co > 0 ? (ci / (ci + co)) * 100 : m.map, n: n(TI.symt) || m.n, live: true }; }
    const nb = m.up + m.dn + m.eq || 1;
    const net = m.map == null ? null : 2 * m.map - 100;
    const src = idxLive || m.live ? (idxLive ? say('Index: Excel / DFN feed', 'المؤشر: بيانات Excel / DFN') : say('Index: snapshot 08-Oct-2026 10:59', 'المؤشر: لقطة 08-أكتوبر-2026 10:59')) + ' · ' + (m.live ? say('stats: your feed, ' + m.n + ' symbols', 'الإحصاءات: بياناتك، ' + m.n + ' رمز') : say('stats: snapshot', 'الإحصاءات: لقطة'))
      : say('Snapshot 08-Oct-2026 10:59 · whole market', 'لقطة 08-أكتوبر-2026 10:59 · السوق كاملة');
    const setP = (p) => this.__mwSet(p);
    const tH = (k) => { const h = Object.assign({}, hide); if (h[k]) { delete h[k]; } else { h[k] = true; } setP({ tpHide: h }); };
    const box = (on) => ({ on: on, mark: on ? '✓' : '', box: on ? 'var(--acc)' : 'var(--bg)' });
    const tasi0 = idxDefs[0]; const tr = findIdx('TASI'); const tv = tr && tr[3] ? [tr[3], tr[5], tr[4]] : tasi0[3];
    const hideNow = () => { setP({ ticker: false }); this.setState({ tpSet: false }); this.flash(say('TASI panel hidden · View › TASI index panel (Alt+I) shows it again', 'تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها'), () => this.__mwSet({ ticker: true })); };
    return {
      cards: cards, dir: cards ? 'column' : 'row', align: cards ? 'stretch' : 'center', pad: cards ? '8px 10px' : '4px 8px', cardPad: cards ? '6px 12px' : '2px 10px', vfs: cards ? '18px' : '13px',
      idx: idx,
      showBreadth: !hide.breadth, showAct: !hide.act, showCash: !hide.cash && m.map != null,
      up: m.up, dn: m.dn, eq: m.eq, upW: (m.up / nb) * 100 + '%', dnW: (m.dn / nb) * 100 + '%', eqW: (m.eq / nb) * 100 + '%',
      breadthTxt: say(Math.round((m.up / nb) * 100) + '% advancing · ' + Math.round((m.dn / nb) * 100) + '% declining', Math.round((m.up / nb) * 100) + '% مرتفعة · ' + Math.round((m.dn / nb) * 100) + '% منخفضة'),
      tov: ab(m.tov), vol: ab(m.vol), trades: m.trades == null ? '—' : ab(m.trades), actTip: 'Turnover ' + f2(m.tov) + ' SAR · volume ' + Math.round(m.vol).toLocaleString('en-US') + (m.trades == null ? '' : ' · trades ' + m.trades.toLocaleString('en-US')),
      net: net == null ? '—' : sg(net) + '%', netBg: net == null ? 'var(--chip)' : net >= 0 ? 'var(--up)' : 'var(--dn)', netInk: net == null ? 'var(--ink2)' : '#FFFFFF',
      map: m.map == null ? '—' : m.map.toFixed(2) + '%', mapW: (m.map || 0) + '%',
      cashTxt: m.map == null ? '' : say(Math.round(m.map) + '% bought at the offer · ' + Math.round(100 - m.map) + '% sold at the bid', Math.round(m.map) + '% شراء عند العرض · ' + Math.round(100 - m.map) + '% بيع عند الطلب'),
      src: src,
      mode: () => setP({ tpMode: cards ? 'line' : 'cards' }), modeIc: cards ? '▭' : '▤', modeTip: cards ? say('Compact line', 'سطر مختصر') : say('Cards', 'بطاقات'),
      setOpen: !!st.tpSet, setT: () => this.setState({ tpSet: !st.tpSet, menu: '', ctx: '' }),
      hide: hideNow,
      opts: [['tasi', 'TASI index'], ['nomu', 'NOMUC index'], ['breadth', 'Breadth (advancing / declining)'], ['act', 'Turnover, volume, trades'], ['cash', 'Cash flow (net cash, cash map)']].map((o) => Object.assign({ label: o[1], pick: () => tH(o[0]) }, box(!hide[o[0]])))
        .concat([Object.assign({ label: 'Slim TASI line when the panel is hidden', pick: () => setP({ tpPill: P.tpPill === false }) }, box(P.tpPill !== false))]),
      styles: [['cards', 'Cards (clear, two lines)'], ['line', 'Compact line (one row)']].map((o) => Object.assign({ label: o[1], pick: () => setP({ tpMode: o[0] }) }, box((P.tpMode || 'cards') === o[0]))),
      pill: !P.ticker && !focusOn && P.tpPill !== false,
      pillTxt: f2(tv[0]) + '  ' + sg(tv[2]) + '%', pillInk: tv[1] > 0 ? 'var(--up)' : tv[1] < 0 ? 'var(--dn)' : 'var(--ink2)',
      show: () => setP({ ticker: true }), pillOff: () => { setP({ tpPill: false }); this.flash(say('TASI line removed · View › TASI index panel shows the panel again', 'تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة'), () => this.__mwSet({ tpPill: true })); },
      toggle: () => setP({ ticker: !P.ticker, focus: P.ticker ? P.focus : false }), on: !!P.ticker && !focusOn
    };
  }

  // ---------- DFN Client API connector: authentication · real-time data · backlog (history) ----------
  // Settings (no password) in localStorage 'sts.api'. The password is only kept in this dialog until Connect; the session token lives in memory.
  __apiDefaults() {
    return { base: 'https://dfnclient-api.directfn.sa', auth: '/auth', rt: '/rt-data', back: '/bl-data', authStyle: 'json', userKey: 'username', passKey: 'password',
      tokHeader: 'Authorization', tokPrefix: 'Bearer ', rtMethod: 'GET', rtQuery: 'symbols={symbols}&exchange={exchange}', backQuery: 'symbol={symbol}&exchange={exchange}&period=D', every: 2, scope: 'all', user: '', remember: true, rtMode: 'mbe', productType: '50', authVersion: '10', authLang: 'EN', metaVersion: '0', userVersion: '10.08.102', userIp: '', backPath: '/chart-data/v2.0/history-ohlc', metaPath: '/master-data/v2.0/stock-meta', wsHello: '{auth}', wsSub: '{"EXCHANGE":"{exchange}","SYMBOLS":"{symbols}"}', usOn: true, usSyms: 'AAPL, MSFT, NVDA, AMZN, GOOGL, META, TSLA', usEx: 'NSDQ' };
  }

  __apiCfg() {
    if (!this.__apiC) { let s = {}; try { s = JSON.parse(window.localStorage.getItem('sts.api') || '{}') || {}; } catch (err) { s = {}; } this.__apiC = Object.assign(this.__apiDefaults(), s); if ((s.cfgV || 1) < 2) { this.__apiC.rtMode = 'mbe'; this.__apiC.cfgV = 2; }
      // DFN's history service is /bl-data (the old /backlog route answers HTTP 502 for every request)
      if ((s.cfgV || 1) < 3) { this.__apiC.back = String(this.__apiC.back || '/bl-data').replace(/\/backlog\/?$/i, '/bl-data'); this.__apiC.cfgV = 3; } if (this.__apiC.rtQuery === 'symbols={symbols}&exchange=TDWL') { this.__apiC.rtQuery = 'symbols={symbols}&exchange={exchange}'; }
      // Desktop app: route the DFN API through the local desktop proxy (same origin, no browser CORS block)
      const D = window.__STS_DESKTOP; if (D && D.apiBase) {
        const own = /^(?:https?|wss?):\/\/dfnclient-api\.directfn\.sa(?::\d+)?/i;
        if (!this.__apiC.base || own.test(String(this.__apiC.base))) { this.__apiC.base = D.apiBase; }
        ['auth', 'rt', 'back'].forEach((k) => { const v = String(this.__apiC[k] || ''); if (own.test(v)) { this.__apiC[k] = v.replace(own, '') || this.__apiDefaults()[k]; } });
      } }
    return this.__apiC;
  }

  __apiSet(p) {
    const c = Object.assign(this.__apiCfg(), p); this.__apiC = c;
    try { const keep = Object.assign({}, c); if (!keep.remember) { keep.user = ''; } const D = window.__STS_DESKTOP; if (D && keep.base === D.apiBase) { keep.base = 'https://dfnclient-api.directfn.sa'; } window.localStorage.setItem('sts.api', JSON.stringify(keep)); } catch (err) { /* storage blocked */ }
    this.setState({ apiTick: Date.now() });
  }

  __apiS() { return window.__stsApi || (window.__stsApi = { token: null, status: 'off', msg: 'Not connected', http: 0, raw: '', rawUrl: '', timer: null, polls: 0, mapped: 0, keys: [], unmapped: [], hist: {}, histMsg: '', lastAt: '', busy: false }); }

  __apiUrl(path, q) {
    const c = this.__apiCfg(); const p = String(path || '');
    const u = /^https?:\/\//i.test(p) ? p : String(c.base || '').replace(/\/+$/, '') + (p.charAt(0) === '/' ? p : '/' + p);
    return q ? u + (u.indexOf('?') >= 0 ? '&' : '?') + q : u;
  }

  __apiFetch(url, opt) {
    // 2.4.3: one request for identical GETs (double clicks, rapid refresh, several windows asking for the same data):
    // a GET already on its way is shared, and the same GET answered less than 1 s ago is answered again from memory.
    const S = this.__apiS(); const m = String((opt && opt.method) || 'GET').toUpperCase();
    if (m === 'GET') {
      const key = url + '|' + JSON.stringify((opt && opt.headers) || {}); S.reqLive = S.reqLive || new Map(); S.reqDone = S.reqDone || new Map();
      const done = S.reqDone.get(key); if (done && Date.now() - done.at < 1000) { S.dupReq = (S.dupReq || 0) + 1; return Promise.resolve(Object.assign({}, done.res)); }
      const live = S.reqLive.get(key); if (live) { S.dupReq = (S.dupReq || 0) + 1; return live.then((r) => Object.assign({}, r)); }
      const pr = this.__apiFetch1(url, opt).then((r) => { S.reqLive.delete(key); S.reqDone.set(key, { at: Date.now(), res: r }); if (S.reqDone.size > 60) { const cut = Date.now() - 1000; S.reqDone.forEach((v, k) => { if (v.at < cut) { S.reqDone.delete(k); } }); } return r; }, (err) => { S.reqLive.delete(key); throw err; });
      S.reqLive.set(key, pr); return pr.then((r) => Object.assign({}, r));
    }
    return this.__apiFetch1(url, opt);
  }

  __apiFetch1(url, opt) {
    const S = this.__apiS(); const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 15000);
    return fetch(url, Object.assign({ signal: ctl.signal, cache: 'no-store' }, opt || {})).then((r) => r.text().then((text) => {
      clearTimeout(t); let json = null; try { json = JSON.parse(text); } catch (err) { json = null; }
      S.http = r.status; S.rawUrl = url.replace(/(token|session|key)=[^&]+/gi, '$1=•••'); S.raw = this.__apiMask(text).slice(0, 4000);
      return { ok: r.ok, status: r.status, text: text, json: json };
    })).catch((err) => {
      clearTimeout(t); S.http = 0; S.rawUrl = url;
      const m = err && err.name === 'AbortError' ? 'No answer within 15 s' : 'The browser could not reach the API (network or CORS). If the same request works in Postman, DirectFN must allow this app in CORS, or the app must run inside the Smart Ticker desktop shell.';
      S.raw = String(err && err.message ? err.message : err); throw new Error(m);
    });
  }

  __apiMask(text) { const tk = this.__apiS().token; let t = String(text || ''); if (tk && tk.length > 6) { t = t.split(tk).join(tk.slice(0, 4) + '•••'); } return t.replace(/("(?:password|pass|pwd)"\s*:\s*")(?:[^"\\]|\\.)*"/gi, '$1•••"'); }

  __apiTokenOf(o, d) {
    if (o == null || (d || 0) > 4) { return null; }
    if (typeof o === 'string') { return null; }
    const keys = Object.keys(o);
    for (let i = 0; i < keys.length; i++) { const k = keys[i]; const v = o[k]; if ((typeof v === 'string' || typeof v === 'number') && String(v).length >= 6 && (/^(access_?token|token|auth_?token|session_?id|session|sid|jwt|id_?token|authorization)$/i.test(k) || /(SESSION|TOKEN)/i.test(k))) { return String(v); } }
    for (let i = 0; i < keys.length; i++) { const v = o[keys[i]]; if (v && typeof v === 'object') { const t = this.__apiTokenOf(v, (d || 0) + 1); if (t) { return t; } } }
    return null;
  }

  __apiHeaders(json) {
    const c = this.__apiCfg(); const S = this.__apiS(); const h = { Accept: 'application/json, text/plain, */*' };
    if (json) { h['Content-Type'] = 'application/json'; }
    if (S.token && c.tokHeader) { h[c.tokHeader] = (c.tokPrefix || '') + S.token; }
    return h;
  }

  // Desktop app only: saved sign-in kept by the launcher (password encrypted by Windows, never sent to this page).
  __apiSafe(txt) {
    return this.__apiMask(String(txt))
      .replace(/("(?:JWT|TOKEN|USER_SESSION|SID|token|session|jwt)"\s*:\s*")[^"]*("|$)/g, '$1•••$2')
      .replace(/eyJ[\w-]{4,}(?:\.[\w-]*){0,2}/g, 'eyJ•••')
      .replace(/("(?:password|pass|pwd)"\s*:\s*")(?:[^"\\]|\\.)*("|$)/gi, '$1•••$2');
  }

  __apiDiag(txt) {
    const D = window.__STS_DESKTOP; if (!D) { return; }
    try { fetch(D.apiBase + '/__log', { method: 'POST', headers: { 'Content-Type': 'text/plain', 'X-STS': '1' }, body: this.__apiSafe(txt).slice(0, 600) }).catch(() => {}); } catch (err) { /* ignore */ }
  }

  __apiVault(after) {
    const D = window.__STS_DESKTOP; if (!D) { return Promise.resolve(null); }
    if (D.shell === 'web') { window.__stsVault = {}; if (after) { after({}); } return Promise.resolve({}); } // web: no saved sign-in on the server
    return fetch(D.apiBase + '/__cred', { cache: 'no-store' }).then((r) => r.json()).then((v) => { window.__stsVault = v || {}; this.setState({ apiTick: Date.now() }); if (after) { after(v || {}); } return v; }).catch(() => null);
  }

  __apiVaultPost(path, body) {
    const D = window.__STS_DESKTOP; if (!D || D.shell === 'web') { return Promise.resolve(null); } // web: never send the password to the STS server
    return fetch(D.apiBase + path, { method: 'POST', cache: 'no-store', headers: { 'Content-Type': 'application/json', 'X-STS': '1' }, body: JSON.stringify(body || {}) }).then((r) => r.json()).catch(() => null);
  }

  // 2.4.3: one sign-in at a time: a second Connect click (or a reconnect) while a sign-in is on its way waits for that one
  __apiLogin(user, pass) {
    const S = this.__apiS();
    if (S.loginPr && Date.now() - S.loginAt < 20000) { S.dupReq = (S.dupReq || 0) + 1; return S.loginPr; }
    S.loginAt = Date.now(); const pr = Promise.resolve().then(() => this.__apiLogin0(user, pass));
    S.loginPr = pr; const end = () => { if (S.loginPr === pr) { S.loginPr = null; } }; pr.then(end, end); return pr;
  }

  __apiLogin0(user, pass) {
    const c = this.__apiCfg(); const S = this.__apiS(); const D = window.__STS_DESKTOP; const V = window.__stsVault || {};
    const useSaved = !!(D && !pass && V.saved && (!user || user === V.user));
    if (useSaved && !user) { user = V.user; }
    const savePass = !!(D && D.shell !== 'web' && pass && (this.state || {}).apiSave !== false);
    if (!user || (!pass && !useSaved)) { S.status = 'err'; S.msg = 'Type the login name and password first'; this.setState({ apiTick: Date.now() }); return Promise.resolve(false); }
    S.status = 'busy'; S.msg = 'Signing in…'; S.token = null; S.direct = null; this.setState({ apiTick: Date.now() });
    const body = {}; body[c.userKey || 'username'] = user; body[c.passKey || 'password'] = pass;
    // DFN's documented sign-in body: username, password, productType, authVersion, language
    if (c.rtMode === 'mbe') { if (c.productType) { body.productType = String(c.productType); } body.authVersion = String(c.authVersion || '10'); body.language = c.authLang || 'EN'; }
    let opt;
    if (c.authStyle === 'form') { opt = { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json, text/plain, */*' }, body: Object.keys(body).map((k) => encodeURIComponent(k) + '=' + encodeURIComponent(body[k])).join('&') }; }
    else if (c.authStyle === 'basic') { opt = { method: 'POST', headers: { Authorization: 'Basic ' + btoa(unescape(encodeURIComponent(user + ':' + pass))), Accept: 'application/json, text/plain, */*' } }; }
    else { opt = { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json, text/plain, */*' }, body: JSON.stringify(body) }; }
    let authUrl = this.__apiUrl(c.auth);
    if (useSaved) { delete body[c.passKey || 'password']; body.__userKey = c.userKey || 'username'; body.__passKey = c.passKey || 'password'; body.__authPath = c.auth || '/auth'; authUrl = D.apiBase + '/__login'; opt = { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json', 'X-STS': '1' }, body: JSON.stringify(body) }; }
    this.__apiDiag('sign-in: POST ' + authUrl + (useSaved ? ' (saved sign-in)' : '') + ' user ' + user);
    return this.__apiFetch(authUrl, opt).then((r) => {
      const j = r.json || {}; this.__apiDiag('sign-in answer: HTTP ' + r.status + ' ' + String(r.text || '').slice(0, 300));
      const dec = (x) => String(x == null ? '' : x).replace(/\\u([0-9a-fA-F]{4})/g, (m, h) => String.fromCharCode(parseInt(h, 16)));
      const okFlag = String(j.AUTH_RESULT == null ? '' : j.AUTH_RESULT) === '1' || /^(SUCCESS|OK)$/i.test(String(j.STATUS || ''));
      const failFlag = /^FAIL/i.test(String(j.STATUS || '')) || String(j.AUTH_RESULT) === '0';
      const tok = r.json && r.json.JWT ? String(r.json.JWT) : r.json ? this.__apiTokenOf(r.json) : (/^[\w\-.~+/=]{16,}$/.test(r.text.trim()) ? r.text.trim() : null);
      // /auth failing with a server error (5xx) has not judged the password: in MBE mode the stream can take the login name and password itself
      if (r.status >= 500 && c.rtMode === 'mbe') {
        if (!pass) { S.status = 'err'; S.msg = 'The DFN sign-in service answered HTTP ' + r.status + '. Type your password and click Connect to sign on to the stream directly.'; this.__apiDiag('sign-in failed: /auth HTTP ' + r.status + ' with the saved sign-in'); this.setState({ apiTick: Date.now(), apiPass: '' }); return false; }
        S.direct = { user: user, pass: pass }; S.auth = { USER_NAME: user, SIGN_ON: 'stream' }; S.token = 'stream';
        S.status = 'busy'; S.msg = 'DFN sign-in service answered HTTP ' + r.status + ' · signing on to the stream directly';
        this.__apiDiag('sign-in: /auth HTTP ' + r.status + ' · signing on to the stream with the login name and password');
        this.__apiSet({ user: c.remember ? user : '' }); this.setState({ apiPass: '' }); this.__apiStart(); return true;
      }
      if (!r.ok || failFlag || (!tok && !okFlag)) {
        const why = dec(j.AUTH_MESSAGE || j.MESSAGE || j.message || '');
        S.status = 'err'; S.msg = 'Sign-in refused' + (why ? ': ' + why : '') + (j.STATUS_CODE != null ? ' (code ' + j.STATUS_CODE + ')' : ' (HTTP ' + r.status + ')') + (j.AUTH_BLOCKING ? ' · repeated wrong passwords can block the account — check before trying again' : '');
        this.__apiDiag('sign-in failed: ' + S.msg); this.setState({ apiTick: Date.now(), apiPass: '' }); return false;
      }
      S.histErr = {}; S.histReq = {}; S.histErrAt = {}; S.intraErr = {}; S.intraReq = {}; S.intraErrAt = {};   // a new sign-in token: history may load now
      S.intra = {}; S.intraInfo = {}; S.intraSrc = {}; S.p12Want = {};   // and the 1-minute bars load again, so the time the app was signed out leaves no gap
      S.auth = j; S.token = tok || 'session'; S.raw = this.__apiMask(r.text).slice(0, 4000); S.status = 'on'; S.msg = 'Signed in as ' + user + (useSaved ? ' (saved sign-in)' : ''); this.__apiSet({ user: c.remember || savePass ? user : '' });
      if (savePass) { this.__apiVaultPost('/__cred/save', { user: user, pass: pass, auto: true }).then(() => this.__apiVault()); }
      this.setState({ apiPass: '' }); this.__apiStart(); return true;
    }).catch((err) => { S.status = 'err'; S.msg = 'Cannot reach ' + authUrl + ' · ' + err.message; this.__apiDiag('sign-in error: ' + S.msg); this.setState({ apiTick: Date.now(), apiPass: '' }); return false; });
  }


  __apiTdwl() { return ["1010", "1020", "1030", "1050", "1060", "1080", "1111", "1120", "1140", "1150", "1180", "1182", "1183", "1201", "1202", "1210", "1211", "1212", "1213", "1214", "1301", "1302", "1303", "1304", "1320", "1321", "1322", "1323", "1324", "1325", "1810", "1820", "1830", "1831", "1832", "1833", "1834", "1835", "2001", "2010", "2020", "2030", "2040", "2050", "2060", "2070", "2080", "2081", "2082", "2083", "2084", "2090", "2100", "2110", "2120", "2130", "2140", "2150", "2160", "2170", "2180", "2190", "2200", "2210", "2220", "2222", "2223", "2230", "2240", "2250", "2270", "2280", "2281", "2282", "2283", "2284", "2285", "2286", "2287", "2288", "2290", "2300", "2310", "2320", "2330", "2340", "2350", "2360", "2370", "2380", "2381", "2382", "3002", "3003", "3004", "3005", "3007", "3008", "3010", "3020", "3030", "3040", "3050", "3060", "3080", "3090", "3091", "3092", "4001", "4002", "4003", "4004", "4005", "4006", "4007", "4008", "4009", "4011", "4012", "4013", "4014", "4015", "4016", "4017", "4018", "4019", "4020", "4021", "4030", "4031", "4040", "4050", "4051", "4061", "4070", "4071", "4072", "4080", "4081", "4082", "4083", "4084", "4090", "4100", "4110", "4130", "4140", "4141", "4142", "4143", "4144", "4145", "4146", "4147", "4148", "4150", "4160", "4161", "4162", "4163", "4164", "4165", "4170", "4180", "4190", "4191", "4192", "4193", "4194", "4200", "4210", "4220", "4230", "4240", "4250", "4260", "4261", "4262", "4263", "4264", "4265", "4270", "4280", "4290", "4291", "4292", "4300", "4310", "4320", "4321", "4322", "4323", "4324", "4325", "4326", "4327", "4328", "5110", "5274", "6001", "6002", "6004", "6010", "6012", "6013", "6014", "6015", "6016", "6017", "6018", "6019", "6020", "6022", "6040", "6050", "6060", "6070", "6090", "7010", "7020", "7030", "7040", "7200", "7201", "7202", "7203", "7204", "7205", "7211", "8010", "8012", "8020", "8030", "8040", "8050", "8060", "8070", "8100", "8120", "8150", "8160", "8170", "8180", "8190", "8200", "8210", "8230", "8240", "8250", "8260", "8280", "8300", "8310", "8311", "8313"]; }

  __apiSymbols() {
    const c = this.__apiCfg(); const st = this.state || {};
    const all = (this.__quotes0 ? this.__quotes0() : this.quotes()).map((q) => q[0]);
    if (c.scope === 'custom') { return String(c.custom || '').split(/[\s,;]+/).filter(Boolean); }
    if (c.scope === 'my') { return (st.pins || ['1020', '1120', '1180']).slice(); }
    if (c.scope === 'all') { const set = {}; this.__apiTdwl().concat(all).forEach((x) => { set[x] = 1; }); return Object.keys(set).sort(); }
    return all;
  }

  __apiArray(j, d) {
    if (j == null || (d || 0) > 4) { return null; }
    if (Array.isArray(j)) { if (j.length && typeof j[0] === 'object' && !Array.isArray(j[0])) { return j; } if (j.length && Array.isArray(j[0])) { return j; } return j.length ? null : j; }
    if (typeof j !== 'object') { return null; }
    const keys = Object.keys(j);
    for (let i = 0; i < keys.length; i++) { const a = this.__apiArray(j[keys[i]], (d || 0) + 1); if (a && a.length) { return a; } }
    const vals = keys.map((k) => j[k]);
    if (vals.length && vals.every((v) => v && typeof v === 'object' && !Array.isArray(v))) { return keys.map((k) => Object.assign({ symbol: k }, j[k])); }
    return null;
  }

  __apiKey(k) {
    // 2.5.0: asked for every field of every instrument at every flush: the table is built once and each name is remembered
    const raw = String(k); const memo = window.__stsKM || (window.__stsKM = new Map()); const hit = memo.get(raw); if (hit !== undefined) { return hit; }
    const t = raw.toLowerCase().replace(/[\s_\-.]/g, '');
    const A = window.__stsKT || (window.__stsKT = { sym: 'dispProp1', symbol: 'dispProp1', symbolcode: 'dispProp1', ticker: 'dispProp1', code: 'dispProp1', s: 'dispProp1', dispprop1: 'dispProp1',
      name: 'dispProp', shortname: 'dispProp', shortdescription: 'dispProp', description: 'dispProp', companyname: 'dispProp', dispprop: 'dispProp',
      ltp: 'ltp', last: 'ltp', lastprice: 'ltp', lasttradeprice: 'ltp', lasttradedprice: 'ltp', price: 'ltp', trdprice: 'ltp',
      chg: 'chg', change: 'chg', netchange: 'chg', pctchg: 'pctChg', pctchange: 'pctChg', percentchange: 'pctChg', changepct: 'pctChg', changepercent: 'pctChg', perchg: 'pctChg',
      bbp: 'bbp', bid: 'bbp', bidprice: 'bbp', bestbid: 'bbp', bestbidprice: 'bbp', bap: 'bap', ask: 'bap', offer: 'bap', askprice: 'bap', offerprice: 'bap', bestask: 'bap', bestoffer: 'bap', bestaskprice: 'bap',
      bbq: 'bbq', bidqty: 'bbq', bidquantity: 'bbq', bestbidqty: 'bbq', baq: 'baq', askqty: 'baq', offerqty: 'baq', askquantity: 'baq', bestaskqty: 'baq',
      vol: 'vol', volume: 'vol', tradedvolume: 'vol', totalvolume: 'vol', tovr: 'tovr', turnover: 'tovr', value: 'tovr', tradedvalue: 'tovr', totalturnover: 'tovr',
      open: 'open', openprice: 'open', high: 'high', highprice: 'high', low: 'low', lowprice: 'low', prvcls: 'prvCls', prevclose: 'prvCls', previousclose: 'prvCls', prevcloseprice: 'prvCls', refprice: 'prvCls',
      netcash: 'netCash', netcashflow: 'netCash', cashmap: 'cashMap', cashmappct: 'cashMap',
      exchange: 'ex', exch: 'ex', exchangecode: 'ex', exg: 'ex' });
    const r = Object.prototype.hasOwnProperty.call(A, t) ? (A[t] || null) : null; if (memo.size < 4000) { memo.set(raw, r); }
    return r;
  }

  __apiRecs(arr) {
    const recs = {}; const order = []; const seen = {}; const un = {};
    let rows = arr;
    if (arr.length && Array.isArray(arr[0])) { const h = arr[0]; rows = arr.slice(1).map((r) => { const o = {}; h.forEach((k, i) => { o[k] = r[i]; }); return o; }); }
    rows.forEach((o) => {
      const m = {}; Object.keys(o).forEach((k) => { const f = this.__apiKey(k) || (this.__feedFieldOf ? this.__feedFieldOf(k) : null); if (f) { m[f] = o[k]; seen[k] = f; } else { un[k] = 1; } });
      const cit = Number(o.cit); const cot = Number(o.cot); if (isFinite(cit) && isFinite(cot) && cit + cot > 0) { if (m.netCash == null) { m.netCash = cit - cot; } if (m.cashMap == null) { m.cashMap = (cit / (cit + cot)) * 100; } }
      if (m.dispProp == null && this.__apiNames && this.__apiNames[String(m.dispProp1)]) { m.dispProp = this.__apiNames[String(m.dispProp1)]; }
      let sym = String(m.dispProp1 == null ? '' : m.dispProp1).trim(); if (!sym) { return; }
      let ex = String(m.ex || '').toUpperCase(); const mm = /^(?:ST(?=\d))?([^.]+)(?:\.(\w+))?$/i.exec(sym); if (mm) { sym = mm[1]; if (mm[2]) { ex = ex || mm[2].toUpperCase(); } }
      const key = !ex || ex === 'TDWL' ? sym : sym + '.' + ex;
      Object.keys(m).forEach((f) => { if (f !== 'ex') { this.__feedPut(recs, order, key, f, f === 'dispProp1' ? sym : m[f]); } });
    });
    const S = this.__apiS(); S.keys = Object.keys(seen).map((k) => k + ' → ' + seen[k]); S.unmapped = Object.keys(un);
    return { recs: recs, order: order };
  }

  // Request groups: Tadawul symbols, then US symbols grouped by exchange code (AAPL uses the default US code, IBM.NYSE its own).
  __apiGroups() {
    const c = this.__apiCfg(); const g = [{ ex: 'TDWL', syms: this.__apiSymbols() }];
    if (c.usOn) {
      const by = {}; String(c.usSyms || '').split(/[\s,;]+/).filter(Boolean).forEach((x) => { const m = /^([^.]+)(?:\.(\w+))?$/.exec(x.trim().toUpperCase()); if (!m) { return; } const ex = m[2] || String(c.usEx || 'US').toUpperCase(); (by[ex] = by[ex] || []).push(m[1]); });
      Object.keys(by).forEach((ex) => g.push({ ex: ex, syms: by[ex] }));
    }
    return g.filter((x) => x.syms.length);
  }

  // ---------- US MARKET: your US list (Tools › DFN Client API › US symbols), add and remove tickers, all active symbols ----------
  // The US tickers the stream should show (any exchange); empty when the US market is off.
  __usWant() {
    const c = this.__apiCfg(); const k = (c.usOn ? '1' : '0') + '|' + String(c.usSyms || '');
    if (this.__usWantK !== k) { this.__usWantK = k; const set = new Set(); this.__apiGroups().filter((g) => g.ex !== 'TDWL').forEach((g) => g.syms.forEach((s) => set.add(String(s).toUpperCase()))); this.__usWantS = set; }
    return this.__usWantS;
  }

  __usAdd(text) {
    const c = this.__apiCfg(); const S = this.__apiS();
    const cur = String(c.usSyms || '').split(/[\s,;]+/).filter(Boolean).map((x) => x.toUpperCase());
    const have = cur.map((x) => x.split('.')[0]);
    const add = String(text || '').split(/[\s,;]+/).map((x) => x.trim().toUpperCase()).filter((x) => /^[A-Z][A-Z0-9-]{0,9}(\.[A-Z]{2,6})?$/.test(x) && have.indexOf(x.split('.')[0]) < 0);
    if (!add.length) { this.flash(String(text || '').trim() ? 'Type a US ticker that is not in the list yet, for example AMD or IBM.NYSE' : 'Type a US ticker first, for example AMD'); return; }
    this.__apiSet({ usSyms: cur.concat(add).join(', '), usOn: true }); this.setState({ usAddQ: '' });
    const live = !!(S.ws && S.mbeAuth);
    if (live) { add.forEach((x) => { const m = /^([^.]+)(?:\.(\w+))?$/.exec(x); const ex = m[2] || String(c.usEx || 'NSDQ').toUpperCase(); this.__mbeSend({ 80: '0', E: ex, S: m[1] }); this.__mbeSend({ 80: '24', E: ex, S: m[1] }); }); }
    this.flash('Added ' + add.join(', ') + (live ? ' · streaming now' : ' · streams once you connect'));
  }

  __usRemove(sym) {
    const c = this.__apiCfg(); const S = this.__apiS(); const s = String(sym || '').toUpperCase();
    const cur = String(c.usSyms || '').split(/[\s,;]+/).filter(Boolean); const gone = cur.find((x) => x.toUpperCase().split('.')[0] === s);
    if (!gone) { this.flash(s + ' is not in your US list'); return; }
    this.__apiSet({ usSyms: cur.filter((x) => x !== gone).join(', ') });
    Object.keys(S.cache || {}).forEach((k) => { const p = k.split('|'); if (p[1] !== 'TDWL' && p[0].toUpperCase() === s) { delete S.cache[k]; } });   // the stream may keep sending it until the next sign-on; __mbeOn drops it
    this.__apiFlush(); this.setState({ usSel: null });
    this.flash('Removed ' + s + ' from the US list', () => this.__usAdd(gone));
  }

  // All active symbols: DFN's full-market quotes for NASDAQ, NYSE and AMEX, like the full Tadawul market. Needs DFN's US market data.
  __usFull(on) {
    const S = this.__apiS(); const live = !!(S.ws && S.mbeAuth);
    this.__apiSet({ usFull: !!on, usOn: true });
    if (on && live) { ['NSDQ', 'NYSE', 'AMEX'].forEach((ex) => this.__mbeSend({ 40: '0', E: ex })); }
    if (!on) { const want = this.__usWant(); Object.keys(S.cache || {}).forEach((k) => { const p = k.split('|'); if (p[1] !== 'TDWL' && !want.has(p[0].toUpperCase())) { delete S.cache[k]; } }); this.__apiFlush(); }
    this.flash(on ? 'All active US symbols: asking DFN for NASDAQ, NYSE and AMEX' + (live ? '' : ' once you connect') : 'Back to your US list');
  }

  __apiReq(g) {
    const c = this.__apiCfg(); const S = this.__apiS();
    const q = String(c.rtQuery || '').replace('{symbols}', encodeURIComponent(g.syms.join(','))).replace('{exchange}', encodeURIComponent(g.ex)).replace('{token}', encodeURIComponent(S.token));
    const req = c.rtMethod === 'POST' ? this.__apiFetch(this.__apiUrl(c.rt), { method: 'POST', headers: this.__apiHeaders(true), body: JSON.stringify({ symbols: g.syms, exchange: g.ex }) }) : this.__apiFetch(this.__apiUrl(c.rt, q), { method: 'GET', headers: this.__apiHeaders(false) });
    return req.then((r) => {
      let arr = r.json ? this.__apiArray(r.json) : null;
      if (!arr && r.ok && this.__feedCsv && /[,;\t]/.test(r.text)) { arr = this.__feedCsv(r.text.replace(/^\uFEFF/, '')).filter((x) => x.length > 1); if (arr.length && Array.isArray(arr[0])) { const h = arr[0]; arr = arr.slice(1).map((x) => { const o = {}; h.forEach((k, i) => { o[k] = x[i]; }); return o; }); } }
      // rows without an exchange field belong to the exchange that was requested
      if (arr && arr.length && !Array.isArray(arr[0]) && g.ex !== 'TDWL') { arr = arr.map((o) => (Object.keys(o).some((k) => this.__apiKey(k) === 'ex') ? o : Object.assign({ exchange: g.ex }, o))); }
      return { r: r, arr: arr || [], g: g };
    });
  }

  __apiPoll() {
    const S = this.__apiS();
    if (!S.token || S.busy) { return Promise.resolve(false); }
    S.busy = true;
    return Promise.all(this.__apiGroups().map((g) => this.__apiReq(g).catch((err) => ({ err: err, g: g })))).then((res) => {
      S.busy = false; S.polls += 1; S.lastAt = new Date().toTimeString().slice(0, 8);
      const bad = res.find((x) => x.r && (x.r.status === 401 || x.r.status === 403));
      if (bad) { S.status = 'err'; S.msg = 'Session expired or not allowed (HTTP ' + bad.r.status + ') — connect again'; S.token = null; this.__apiStop(); this.setState({ apiTick: Date.now() }); return false; }
      const errs = res.filter((x) => x.err || (x.r && !x.r.ok)); const arr = [].concat.apply([], res.map((x) => x.arr || []));
      if (!arr.length) { S.status = errs.length ? 'err' : 'warn'; S.msg = errs.length ? (errs[0].err ? errs[0].err.message : 'Real-time request failed (HTTP ' + errs[0].r.status + ')') : 'Connected, but no list of symbols was found in the real-time answer — see the raw response'; this.setState({ apiTick: Date.now() }); return false; }
      const R = this.__apiRecs(arr); S.mapped = R.order.length;
      if (!R.order.length) { S.status = 'warn'; S.msg = 'Real-time answer has ' + arr.length + ' items but no symbol field — check field names'; this.setState({ apiTick: Date.now() }); return false; }
      if (this.__feedBoot) { this.__feedBoot(); }
      const out = this.__feedRows(R.recs, R.order, 'DFN Client API', 'DFN Client API · real time');
      const F = window.__stsFeed; if (F && F.load) { F.load(out, null); if (F.meta) { F.meta.live = true; F.meta.api = true; } }
      const nUs = out.intl ? out.intl.length : 0;
      S.status = errs.length ? 'warn' : 'on'; S.msg = 'Live · ' + out.rows.length + ' Saudi + ' + nUs + ' US symbols · updated ' + S.lastAt + (errs.length ? ' · ' + errs.length + ' request(s) failed' : ''); this.setState({ apiTick: Date.now() });
      return true;
    }).catch((err) => { S.busy = false; S.status = 'err'; S.msg = err.message; this.setState({ apiTick: Date.now() }); return false; });
  }

  __apiStart() {
    const S = this.__apiS(); this.__apiStop();
    if (this.__apiCfg().rtMode === 'mbe') { S.wsTries = 0; this.__apiMbe(); if (!S.direct) { this.__apiMeta(); } return; }
    if (this.__apiCfg().rtMode === 'ws') { S.wsTries = 0; this.__apiWs(); return; }
    this.__apiPoll(); S.timer = setInterval(() => this.__apiPoll(), Math.max(1, Number(this.__apiCfg().every) || 2) * 1000);
  }

  // Real-time stream over WebSocket (wss://…/rt-data). Messages are logged (masked) and every JSON update is merged into the feed.
  __apiFill(tpl, g) {
    const S = this.__apiS(); const c = this.__apiCfg();
    return String(tpl || '').split('{auth}').join(JSON.stringify(S.auth || {})).split('{token}').join(S.token || '').split('{user}').join(c.user || (this.state || {}).apiUser || '')
      .split('{symbols}').join(g ? g.syms.join(',') : '').split('{symbolsJson}').join(g ? JSON.stringify(g.syms) : '[]').split('{exchange}').join(g ? g.ex : 'TDWL');
  }

  __apiLog(dir, txt) { if (dir !== '←' || /AUTHSTAT/.test(String(txt))) { this.__apiDiag('stream ' + dir + ' ' + this.__apiSafe(txt).slice(0, 300)); } const S = this.__apiS(); S.wsLog = [(new Date().toTimeString().slice(0, 8)) + ' ' + dir + ' ' + this.__apiMask(String(txt)).slice(0, 600)].concat(S.wsLog || []).slice(0, 40); }

  __apiWs() {
    const c = this.__apiCfg(); const S = this.__apiS();
    const url = this.__apiFill(this.__apiUrl(c.rt), null).replace(/^http/i, 'ws');
    let ws; try { ws = new WebSocket(url); } catch (err) { S.status = 'err'; S.msg = 'Cannot open the real-time stream: ' + err.message; this.setState({ apiTick: Date.now() }); return; }
    S.ws = ws; S.cache = S.cache || {}; this.__apiLog('…', 'connecting ' + url);
    ws.onopen = () => {
      this.__apiLog('✓', 'stream open'); S.status = 'on'; S.msg = 'Stream open · waiting for prices';
      const hello = this.__apiFill(c.wsHello, null); if (hello.trim()) { ws.send(hello); this.__apiLog('→', hello); }
      this.__apiGroups().forEach((g) => { const m = this.__apiFill(c.wsSub, g); if (m.trim()) { ws.send(m); this.__apiLog('→', m.length > 300 ? m.slice(0, 300) + '… (' + g.syms.length + ' symbols)' : m); } });
      this.setState({ apiTick: Date.now() });
    };
    ws.onmessage = (ev) => {
      const txt = typeof ev.data === 'string' ? ev.data : '[binary ' + (ev.data && ev.data.size) + ' bytes]';
      S.wsN = (S.wsN || 0) + 1; if (S.wsN <= 60 || S.wsN % 50 === 0) { this.__apiLog('←', txt); }
      let j = null; try { j = JSON.parse(txt); } catch (err) { j = null; }
      if (!j) { return; }
      let arr = this.__apiArray(j); if (!arr && typeof j === 'object' && !Array.isArray(j)) { arr = [j]; }
      (arr || []).forEach((o) => { if (!o || typeof o !== 'object' || Array.isArray(o)) { return; } const symK = Object.keys(o).find((k) => this.__apiKey(k) === 'dispProp1'); if (!symK) { return; } const exK = Object.keys(o).find((k) => this.__apiKey(k) === 'ex'); const key = String(o[symK]) + '|' + (exK ? o[exK] : ''); S.cache[key] = Object.assign(S.cache[key] || {}, o); });
      if (!S.flushT) { S.flushT = setTimeout(() => { S.flushT = null; this.__apiFlush(); }, 700); }
    };
    ws.onerror = () => { this.__apiLog('✕', 'stream error'); };
    ws.onclose = (ev) => {
      this.__apiLog('✕', 'stream closed · code ' + ev.code + (ev.reason ? ' · ' + ev.reason : '')); S.ws = null;
      if (!S.token) { this.setState({ apiTick: Date.now() }); return; }
      S.wsTries = (S.wsTries || 0) + 1;
      S.status = 'warn'; S.msg = 'Real-time stream closed (code ' + ev.code + ')' + (S.wsTries <= 5 ? ' · reconnecting in 5 s' : ' · stopped after 5 tries — check the stream messages in Diagnostics');
      if (S.wsTries <= 5) { S.wsRetry = setTimeout(() => { if (S.token) { this.__apiWs(); } }, 5000); }
      this.setState({ apiTick: Date.now() });
    };
  }


  // ---------- DFN MBE Real Time API (documented at dfnmbe-global-services.directfn.sa/mbe-integration-api) ----------
  // Frames are <LENGTH>{json}\n where LENGTH counts the JSON plus the new line. Auth: {"MODE":2,"TOKEN":<JWT>}; heartbeat {"0":<epoch>} every 20 s.
  __mbeFrame(o) { const j = JSON.stringify(o); return (new TextEncoder().encode(j).length + 1) + j + '\n'; }

  __mbeSend(o) { const S = this.__apiS(); if (!S.ws || S.ws.readyState !== 1) { return false; }
    if ('40' in o || '80' in o) { const k = JSON.stringify(o); const ws = S.ws; ws.__subs = ws.__subs || new Set(); if (ws.__subs.has(k)) { S.dupSubs = (S.dupSubs || 0) + 1; return true; } ws.__subs.add(k); }   // 2.4.3: no duplicate subscriptions
    const f = this.__mbeFrame(o); S.ws.send(f); if (!('0' in o)) { this.__apiLog('→', f.trim()); } return true; }

  // 2.5.0: DFN sends one frame per message (<LENGTH>{json}\n). That case is read with JSON.parse straight away; the character scan below
  // stays for frames that arrive in pieces or several in one message.
  __mbeParse(chunk) {
    const S = this.__apiS(); const out = [];
    if (!S.mbeBuf && typeof chunk === 'string' && chunk.length > 2) {
      const i0 = chunk.indexOf('{'); const j0 = chunk.lastIndexOf('}');
      if (i0 >= 0 && i0 <= 12 && j0 > i0 && chunk.length - j0 <= 4 && /^\s*\d*\s*$/.test(chunk.slice(0, i0)) && /^\s*$/.test(chunk.slice(j0 + 1))) {
        const js0 = chunk.slice(i0, j0 + 1); let o0 = null; try { o0 = JSON.parse(js0); } catch (err) { o0 = null; }
        if (o0 && typeof o0 === 'object') {
          if (o0.sym != null && (Number(o0['1']) === 3 || Number(o0['1']) === 0)) { const k0 = o0['1'] + '|' + o0.sym + '|' + (o0.exg || ''); S.lastQ = S.lastQ || {}; if (S.lastQ[k0] === js0) { S.dupTicks = (S.dupTicks || 0) + 1; return out; } S.lastQ[k0] = js0; }   // 2.4.3: duplicate ticks dropped
          out.push(o0); return out;
        }
      }
    }
    let b = (S.mbeBuf || '') + chunk;
    for (;;) {
      b = b.replace(/^\s+/, ''); const m = /^(\d*)\s*\{/.exec(b); if (!m) { break; }
      let i = m[0].length - 1; let d = 0; let inS = false; let end = -1;
      for (; i < b.length; i++) { const ch = b[i]; if (inS) { if (ch === '\\') { i++; } else if (ch === '"') { inS = false; } continue; } if (ch === '"') { inS = true; } else if (ch === '{') { d++; } else if (ch === '}') { d--; if (d === 0) { end = i; break; } } }
      if (end < 0) { break; }
      const js = b.slice(m[0].length - 1, end + 1); b = b.slice(end + 1);
      let o = null; try { o = JSON.parse(js); } catch (err) { this.__apiLog('?', 'unreadable: ' + js.slice(0, 120)); }
      if (o && o.sym != null && (Number(o['1']) === 3 || Number(o['1']) === 0)) { const k = o['1'] + '|' + o.sym + '|' + (o.exg || ''); S.lastQ = S.lastQ || {}; if (S.lastQ[k] === js) { S.dupTicks = (S.dupTicks || 0) + 1; continue; } S.lastQ[k] = js; }   // 2.4.3: duplicate ticks dropped
      if (o) { out.push(o); }
    }
    S.mbeBuf = b.length > 200000 ? '' : b; return out;
  }

  // 2.5.0: messages wait in a queue and are handled in slices of about 10 ms. DFN sends the whole market (about 5,000 messages) in the
  // first second after sign-in and at the opening of the market; handled in one go that locked the window for seconds on a slower PC.
  __mbeQueue(txt) {
    const S = this.__apiS(); const q = S.mq || (S.mq = []); q.push(txt);
    if (q.length > 100000) { q.splice(0, q.length - 50000); this.__apiDiag('stream: the PC could not keep up · older messages dropped'); }
    if (!S.mqBusy) { S.mqBusy = true; this.__mbeKick(); }
  }

  __mbeKick() {
    const S = this.__apiS(); const me = this;
    try { if (!S.mqCh) { S.mqCh = new MessageChannel(); S.mqCh.port1.onmessage = () => { me.__mbeDrain(false); }; } S.mqCh.port2.postMessage(0); } catch (err) { setTimeout(() => { me.__mbeDrain(false); }, 0); }
  }

  __mbeDrain(all) {
    const S = this.__apiS(); const q = S.mq; S.mqBusy = false; if (!q || !q.length) { return; }
    if (q.length > (S.mqMax || 0)) { S.mqMax = q.length; }
    const t0 = performance.now(); let h = 0; let bad = null;
    const phd = q.length > 20 && window.__stsPh ? window.__stsPh('stream burst ' + q.length + ' messages') : null;
    try {
      while (h < q.length) {
        const txt = q[h]; h += 1;
        try { this.__mbeParse(txt).forEach((o) => this.__mbeOn(o)); } catch (err) { if (!bad) { bad = err; } }
        if (!all && (h & 3) === 0 && performance.now() - t0 > 10) { break; }
      }
    } finally { if (h >= q.length) { q.length = 0; } else { q.splice(0, h); } if (phd) { phd(); } }
    if (q.length) { S.mqBusy = true; this.__mbeKick(); }
    if (bad) { setTimeout(() => { throw bad; }, 0); }   // reported by the window's error handler, as before
  }

  __apiMbe() {
    const c = this.__apiCfg(); const S = this.__apiS();
    if (S.wsRetry) { clearTimeout(S.wsRetry); S.wsRetry = null; }
    if (S.ws) { const old = S.ws; S.ws = null; old.onclose = null; old.onmessage = null; try { old.close(); } catch (err) { /* ignore */ } }
    const url = this.__apiUrl(c.rt).replace(/^http/i, 'ws');
    let ws; try { ws = new WebSocket(url); } catch (err) { S.status = 'err'; S.msg = 'Cannot open the real-time stream: ' + err.message; this.setState({ apiTick: Date.now() }); return; }
    S.ws = ws; S.connectAt = Date.now(); S.mq = []; S.cache = S.cache || {}; S.smp = {}; S.mbeBuf = ''; S.lastQ = {}; S.mbeAuth = false; S.authRefused = false; S.depthSubs = {}; this.__apiLog('…', 'connecting ' + url);
    ws.onopen = () => {
      if (S.ws !== ws) { return; }
      if (S.direct) { this.__apiLog('✓', 'stream open · signing on with the login name'); this.__mbeSend({ AUTHVER: String(c.authVersion || '10'), PDM: String(c.productType || '50'), LAN: c.authLang || 'EN', UNM: S.direct.user, PWD: S.direct.pass }); }
      else { this.__apiLog('✓', 'stream open · sending JWT'); this.__mbeSend({ MODE: 2, TOKEN: S.token }); }
      S.status = 'busy'; S.msg = 'Stream open · authenticating'; this.setState({ apiTick: Date.now() });
    };
    ws.onmessage = (ev) => {
      if (S.ws !== ws) { return; }
      const txt = typeof ev.data === 'string' ? ev.data : ''; S.wsN = (S.wsN || 0) + 1; S.lastMsgAt = Date.now();
      if (S.wsN <= 40 || S.wsN % 200 === 0) { this.__apiLog('←', txt); }
      this.__mbeQueue(txt);
    };
    ws.onerror = () => { if (S.ws === ws) { this.__apiLog('✕', 'stream error'); } };
    ws.onclose = (ev) => {
      if (S.ws !== ws) { return; } // an older socket must not touch the current one
      this.__mbeDrain(true);   // 2.5.0: what has already arrived is handled first (a refusal comes just before the close)
      this.__apiLog('✕', 'stream closed · code ' + ev.code + (ev.reason ? ' · ' + ev.reason : '')); S.ws = null;
      if (S.hb) { clearInterval(S.hb); S.hb = null; } if (S.healthyT) { clearTimeout(S.healthyT); S.healthyT = null; }
      if (!S.token) { this.setState({ apiTick: Date.now() }); return; }
      if (S.authRefused) {
        S.refN = (S.refN || 0) + 1; const why = S.lastAuthMsg ? ': ' + S.lastAuthMsg : '';
        const fresh = !S.refusedMid && S.refN <= 1 && !!(window.__STS_DESKTOP && (window.__stsVault || {}).saved);   // refused at the first answer: one new sign-in (the token may be old)
        if ((S.refusedMid && S.refN <= 3) || fresh) {   // 2.4.2: the server ended a working session: sign in again (a fresh token) instead of stopping
          if (S.refusedAfter != null && S.refusedAfter < 90 && !S.safeSubs) { S.safeSubs = true; }
          const wait = [5000, 20000, 60000][S.refN - 1];
          S.status = 'warn'; S.msg = 'The DFN stream ended the session' + why + ' · signing in again in ' + Math.round(wait / 1000) + ' s' + (fresh ? '' : ' (try ' + S.refN + ' of 3)');
          this.__apiDiag('stream: the server ended the session' + (S.refusedAfter != null ? ' ' + S.refusedAfter + ' s after subscribing' : '') + why + ' · signing in again in ' + Math.round(wait / 1000) + ' s' + (fresh ? ' (refused at sign-on: one new sign-in)' : ' (try ' + S.refN + ' of 3)') + (S.safeSubs ? ' · next session: Saudi prices and indices only' : ''));
          S.wsRetry = setTimeout(() => { S.wsRetry = null; this.__apiRelogin(); }, wait); this.setState({ apiTick: Date.now() }); return;
        }
        S.status = 'err'; S.msg = 'Stream refused the session' + why + ' · click Reconnect';
        this.__apiDiag('stream: stopped · ' + S.msg + (S.refusedMid ? ' (after ' + (S.refN - 1) + ' new sign-ins)' : ''));
        this.__apiTell('Live prices stopped — the DFN stream ended the session{0}. If the same login is open in another DirectFN app, close it there, then click Reconnect.', why);
        this.setState({ apiTick: Date.now() }); return;
      }
      S.wsTries = (S.wsTries || 0) + 1;
      // 2.5.2: never gives up. The computer may sleep or lose the network (phone hotspot, Wi-Fi) for minutes or hours; 8 tries were used up in about 4 minutes and the
      // prices then stayed stopped. The wait grows from 2 s to 60 s and stays at 60 s; the wake-up / network-back checks (99-api-guard) try at once, and start the count again.
      const off = typeof navigator !== 'undefined' && navigator.onLine === false;
      const wait = Math.min(60000, 2000 * Math.pow(2, Math.min(S.wsTries, 7) - 1)) + Math.floor(Math.random() * 1000); // 2, 4, 8 … 60 s, then every 60 s
      S.status = 'warn'; S.msg = (off ? 'No internet connection' : 'Real-time stream closed (code ' + ev.code + ')') + ' · reconnecting in ' + Math.round(wait / 1000) + ' s (try ' + S.wsTries + ')'; this.__apiDiag('stream: ' + S.msg);
      if (S.wsTries >= 8 && !S.pausedTold) { S.pausedTold = true; this.__apiNote('Live prices are paused: no connection to DFN. Smart Ticker keeps trying and will resume by itself.', 12000, 'warning'); }
      S.wsRetry = setTimeout(() => { S.wsRetry = null; if (S.token && !S.authRefused) { this.__apiMbe(); } }, wait);
      this.setState({ apiTick: Date.now() });
    };
  }

  // 2.4.2: sign in again for a new stream session: the saved sign-in (desktop) gets a fresh token; otherwise the same token is tried again.
  __apiRelogin(byUser) {
    const S = this.__apiS(); const V = window.__stsVault || {};
    if (S.wsRetry) { clearTimeout(S.wsRetry); S.wsRetry = null; }
    if (byUser) { S.refN = 0; S.wsTries = 0; S.quietN = 0; this.__apiDiag('stream: Reconnect clicked'); }
    if (window.__STS_DESKTOP && V.saved && V.user) { this.__apiDiag('stream: signing in again (saved sign-in for ' + V.user + ')'); this.__apiLogin(V.user, ''); return; }
    if (S.token) { S.authRefused = false; S.status = 'busy'; S.msg = 'Reconnecting the real-time stream…'; this.setState({ apiTick: Date.now() }); this.__apiStart(); return; }
    S.status = 'err'; S.msg = 'Signed out · sign in again to get live prices'; this.setState({ apiTick: Date.now() });
  }

  __apiDict() { const S = this.__apiS(); try {if (window.STS && STS.i18n && STS.i18n.add && !S.i18nAdded) { S.i18nAdded = true; STS.i18n.add({ 'Live prices stopped — the DFN stream ended the session{0}. If the same login is open in another DirectFN app, close it there, then click Reconnect.': 'توقفت الأسعار المباشرة — أنهى خادم DFN الجلسة{0}. إذا كان نفس اسم الدخول مفتوحاً في تطبيق DirectFN آخر فأغلقه هناك، ثم اضغط إعادة الاتصال.', 'Live prices stopped — the real-time stream could not be reopened after 8 tries. Check the internet connection, then click Reconnect.': 'توقفت الأسعار المباشرة — تعذّر فتح البث المباشر بعد 8 محاولات. تحقق من الاتصال بالإنترنت، ثم اضغط إعادة الاتصال.', 'Your DFN login does not include US market prices, so US symbols get no live prices.': 'اسم الدخول في DFN لا يشمل أسعار السوق الأمريكي، لذلك لا تصل أسعار مباشرة للرموز الأمريكية.', Reconnect: 'إعادة الاتصال', 'Live prices are paused: no connection to DFN. Smart Ticker keeps trying and will resume by itself.': 'الأسعار المباشرة متوقفة مؤقتاً: لا يوجد اتصال بـ DFN. يواصل Smart Ticker المحاولة وسيستأنف تلقائياً.', 'Live prices are back.': 'عادت الأسعار المباشرة.' }); } } catch (err) { /* ignore */ } }

  // 2.5.2: a short note that goes away by itself (the persistent notice with a Reconnect button is only for a session the server ended)
  __apiNote(key, ms, level) {
    try { if (!window.STS || !STS.toast) { return; } this.__apiDict(); STS.toast(STS.i18n && STS.i18n.t ? STS.i18n.t(key) : key, { timeout: ms || 4000, level: level || 'info' }); } catch (err) { /* ignore */ }
  }

  __apiTell(key, arg) {
    const S = this.__apiS(); if (S.toldAt && Date.now() - S.toldAt < 60000) { return; } S.toldAt = Date.now();
    try {
      if (!window.STS || !STS.toast) { return; } const T = (k) => (STS.i18n && STS.i18n.t ? STS.i18n.t(k) : k);
      this.__apiDict();
      STS.toast(T(key).replace('{0}', arg || ''), { timeout: 0, action: { label: T('Reconnect'), run: () => this.__apiRelogin(true) } });
    } catch (err) { /* ignore */ }
  }

  // 2.4.2: the exchanges this login may stream (the sign-on answer's UE list: EXCHANGE,x,1 = entitled). Unknown exchanges count as entitled.
  __apiEnt(ex) { const E = this.__apiS().ent; return !E || !(String(ex).toUpperCase() in E) || !!E[String(ex).toUpperCase()]; }

  __mbeSubscribe() {
    const c = this.__apiCfg(); const S = this.__apiS();
    this.__mbeSend({ 40: '0', E: 'TDWL' });          // full-market equity updates (all Saudi symbols)
    const fnOn = (id) => !(this.__fnOff && this.__fnOff()[id]);
    if ((fnOn('ts') || fnOn('mts') || fnOn('chart')) && !S.safeSubs) { this.__mbeSend({ 40: '24', E: 'TDWL' }); }   // full-market trades (Time & Sales, Market T&S, Pro Chart); 2.4.2: not in safe mode
    const usSkip = ['NSDQ', 'NYSE', 'AMEX'].filter((ex) => !this.__apiEnt(ex)); const usAll = S.safeSubs || usSkip.length === 3;
    if (S.safeSubs) { this.__apiDiag('stream: safe mode · Saudi prices and indices only (the server ended the last session soon after subscribing)'); }
    else if (usSkip.length) { this.__apiDiag('stream: this login is not entitled to ' + usSkip.join(', ') + ' · those US subscriptions are skipped'); if (!S.usToldAt && usSkip.length === 3 && this.__apiGroups().some((g) => g.ex !== 'TDWL')) { S.usToldAt = Date.now(); try { if (window.STS && STS.toast) { this.__apiDict(); STS.toast((STS.i18n && STS.i18n.t ? STS.i18n.t('Your DFN login does not include US market prices, so US symbols get no live prices.') : 'Your DFN login does not include US market prices, so US symbols get no live prices.'), { timeout: 9000 }); } } catch (err) { /* ignore */ } } }
    ['TASI', 'NOMUC'].forEach((x) => this.__mbeSend({ 80: '7', E: 'TDWL', S: x })); // indices
    this.__apiGroups().filter((g) => g.ex !== 'TDWL' && fnOn('us') && !usAll && this.__apiEnt(g.ex)).forEach((g) => g.syms.forEach((sym) => { this.__mbeSend({ 80: '0', E: g.ex, S: sym }); this.__mbeSend({ 80: '24', E: g.ex, S: sym }); }));
    if (c.usOn && c.usFull && fnOn('us') && !S.safeSubs) { ['NSDQ', 'NYSE', 'AMEX'].filter((ex) => this.__apiEnt(ex)).forEach((ex) => this.__mbeSend({ 40: '0', E: ex })); }   // US MARKET › All active symbols
    Object.keys(S.wantDepth || {}).forEach((k) => this.__apiDepthSub(k.split('|')[0], k.split('|')[1]));
    if (S.diagT) { clearInterval(S.diagT); } let dn = 0;
    const dg = () => { const F = window.__stsFeed || {}; this.__apiDiag('stream counts ' + JSON.stringify(S.typeN || {}) + ' · Saudi rows ' + ((F.rows || []).length) + ' · trades kept ' + ((F.tape || []).length) + ' · render ' + Math.round(this.__ms || 0) + ' ms' + ' · duplicates skipped: requests ' + (S.dupReq || 0) + ', subscriptions ' + (S.dupSubs || 0) + ', ticks ' + (S.dupTicks || 0)); };
    setTimeout(dg, 20000); S.diagT = setInterval(() => { dn += 1; if (dn <= 24) { dg(); } }, 300000);
    S.subAt = Date.now(); S.tsSubs = {}; Object.keys(S.wantTs || {}).forEach((k) => this.__apiTsSub(k));
    if (S.hb) { clearInterval(S.hb); } S.hb = setInterval(() => this.__mbeSend({ 0: Math.floor(Date.now() / 1000) }), 20000);
    if (S.wdT) { clearInterval(S.wdT); }
    S.wdT = setInterval(() => {
      if (!S.ws || S.ws.readyState !== 1 || !S.mbeAuth) { return; }
      const quiet = Date.now() - (S.lastMsgAt || 0); if (quiet < 180000) { S.quietN = 0; return; }
      S.quietN = (S.quietN || 0) + 1; if (S.quietN > 3) { return; }   // a market with no trades (holiday, night): stop after 3 reopenings until data flows again
      this.__apiDiag('stream: no message for ' + Math.round(quiet / 1000) + ' s · reopening the stream'); try { S.ws.close(); } catch (err) { /* ignore */ }
    }, 30000);
    if (S.refOkT) { clearTimeout(S.refOkT); } S.refOkT = setTimeout(() => { S.refOkT = null; if (S.ws && S.mbeAuth) { S.refN = 0; S.safeSubs = false; } }, 600000);   // 10 healthy minutes: the next drop starts the count again (and leaves safe mode)
  }

  __mbeOn(o) {
    const S = this.__apiS(); const t = Number(o['1']); S.typeN = S.typeN || {}; S.typeN[t] = (S.typeN[t] || 0) + 1;
    S.smp = S.smp || {}; if (([3, 4, 7, 9, 10].indexOf(t) >= 0 || [0, 150].indexOf(t) < 0) && (S.smp[t] || 0) < 2) { S.smp[t] = (S.smp[t] || 0) + 1; this.__apiDiag('sample type ' + t + ' ' + JSON.stringify(o).slice(0, 560)); }
    if (o.AUTHSTAT != null || t === 150 || o.ERRTYPE != null) {   // 2.4.2: every sign-on answer goes to the log in full (masked), not only the first 40 messages
      const first = {}; ['1', 'AUTHSTAT', 'AUTHMSG', 'ERRTYPE', 'MSG', 'UE'].forEach((k) => { if (o[k] != null) { first[k] = o[k]; } }); Object.keys(o).forEach((k) => { if (!(k in first) && k !== 'WT') { first[k] = o[k]; } });
      this.__apiDiag('stream sign-on answer #' + (S.typeN[t] || 1) + (S.subAt && S.mbeAuth ? ' (' + Math.round((Date.now() - S.subAt) / 1000) + ' s after subscribing)' : '') + ' ' + JSON.stringify(first));
    }
    if (o.AUTHSTAT != null) {
      if (Number(o.AUTHSTAT) === 1 || Number(o.AUTHSTAT) === 2) { if (o.UE != null) { S.ent = {}; String(o.UE).split('|').forEach((p) => { const a = p.split(','); if (a[0]) { S.ent[a[0].trim().toUpperCase()] = a.length < 3 || String(a[2]).trim() !== '0'; } }); } if (S.mbeAuth && S.subAt) { this.setState({ apiTick: Date.now() }); return; } S.mbeAuth = true; if (S.direct && o.SID) { S.token = String(o.SID); this.__apiMeta(); } if (S.healthyT) { clearTimeout(S.healthyT); } S.healthyT = setTimeout(() => { S.healthyT = null; S.wsTries = 0; }, 60000); if (S.pausedTold) { S.pausedTold = false; this.__apiNote('Live prices are back.', 3500); } S.connAt = new Date().toTimeString().slice(0, 8); S.status = 'on'; S.msg = 'Stream authenticated' + (Number(o.AUTHSTAT) === 2 ? ' (safe mode)' : '') + ' · subscribing'; this.__mbeSubscribe(); }
      else { S.refusedMid = !!S.mbeAuth; S.refusedAfter = S.mbeAuth && S.subAt ? Math.round((Date.now() - S.subAt) / 1000) : null; S.authRefused = true; S.direct = null; S.lastAuthMsg = (o.AUTHMSG || 'Not authenticated') + (o.ERRTYPE != null ? ' (code ' + o.ERRTYPE + ')' : ''); S.status = 'err'; S.msg = 'Stream refused the session: ' + S.lastAuthMsg; }
      this.setState({ apiTick: Date.now() }); return;
    }
    if (o.sym == null) { return; }
    const ex = String(o.exg || 'TDWL').toUpperCase(); const key = o.sym + '|' + ex;
    // US: only the symbols in your US list, unless All active symbols is on (a removed ticker may still arrive until the next sign-on)
    if (ex !== 'TDWL' && t !== 4 && !this.__apiCfg().usFull && !this.__usWant().has(String(o.sym).toUpperCase())) { return; }
    if (t === 3 || t === 0) { S.cache[key] = Object.assign(S.cache[key] || {}, o); this.__apiQueue(); return; }
    if (t === 4) { const F = this.__apiFeed(); F.idx = F.idx || {}; F.idx[String(o.sym).toUpperCase()] = Object.assign(F.idx[String(o.sym).toUpperCase()] || {}, o); this.__apiQueue(); return; }
    if (t === 10 || (t === 2 && o.trp != null)) { this.__apiTrade(o, ex); return; }
    if (t === 9 || t === 7) { this.__apiDepth(o, ex, t === 9 ? 'price' : 'order'); }
  }

  __apiFeed() { if (this.__feedBoot) { this.__feedBoot(); } return window.__stsFeed; }

  // 2.5.0: the next refresh waits 3 times what the last refresh and redraw took (0.7 s at the least, 2.5 s at the most; 2 s while the window is
  // hidden), so a slower PC is never asked for more than about a quarter of its time.
  __apiQueue() {
    const S = this.__apiS(); if (S.flushT) { return; }
    const cost = (S.flushMs || 0) + (this.__ms || 0); let wait = Math.max(700, Math.min(2500, Math.round(cost * 3)));
    if (document.hidden) { wait = Math.max(wait, 2000); }
    S.flushT = setTimeout(() => { S.flushT = null; this.__apiFlush(); }, wait);
  }

  // Trade time as HH:MM:SS (Riyadh). Accepts HHMMSS, HHMMSSmmm, HH:MM:SS or epoch; corrects a fixed GMT offset if the feed sends one.
  __apiTts(v) {
    const S = this.__apiS(); let sec = null; const x = String(v == null ? '' : v).trim();
    const ry = () => { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000); return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); };
    if (/^\d{10,13}$/.test(x)) { const ms = x.length === 13 ? Number(x) : Number(x) * 1000; const d = new Date(ms + (new Date().getTimezoneOffset() + 180) * 60000); sec = d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds(); S.ttsOff = 0; }
    else if (/^\d{1,2}:\d{2}(:\d{2})?/.test(x)) { const p = x.split(':'); sec = Number(p[0]) * 3600 + Number(p[1]) * 60 + Number(p[2] || 0); }
    else if (/^\d{3,9}$/.test(x)) { const y = (x.length > 6 ? x.slice(0, x.length - 3) : x).padStart(6, '0'); sec = Number(y.slice(0, 2)) * 3600 + Number(y.slice(2, 4)) * 60 + Number(y.slice(4, 6)); }
    if (sec == null) { sec = ry(); }
    else if (S.ttsOff == null) {
      S.ttsS = (S.ttsS || []).concat([ry() - sec]).slice(-15);
      if (S.ttsS.length >= 15) { const m = S.ttsS.slice().sort((a, b) => a - b)[7]; S.ttsOff = Math.abs(m - 10800) < 900 ? 10800 : 0; if (S.ttsOff) { S.ttsFix = true; this.__apiDiag('trade times are GMT · adding 3 hours'); } }
    }
    sec = (sec + (S.ttsOff || 0) + 86400) % 86400;
    const z = (n) => String(n).padStart(2, '0');
    return z(Math.floor(sec / 3600)) + ':' + z(Math.floor((sec % 3600) / 60)) + ':' + z(sec % 60);
  }

  // Newest first; a trade that arrives late (or in a catch-up batch) goes to its place by time.
  __apiIns(arr, tr, keep) {
    if (!arr.length || tr.t >= arr[0].t) { arr.unshift(tr); }
    else { let lo = 0; let hi = arr.length; while (lo < hi) { const mid = (lo + hi) >> 1; if (arr[mid].t > tr.t) { lo = mid + 1; } else { hi = mid; } } arr.splice(lo, 0, tr); }
    if (arr.length > keep) { arr.length = keep; }
  }

  __apiTrade(o, ex) {
    const F = this.__apiFeed(); F.tradesLive = true;
    const S = this.__apiS(); S.apiTrEx = S.apiTrEx || {}; S.apiTrEx[ex] = (S.apiTrEx[ex] || 0) + 1; const tid = o.trdId != null ? o.trdId : o.tid != null ? o.tid : o.trdSeq != null ? o.trdSeq : o.seq;
    if (tid != null) { S.seenTr = S.seenTr || {}; const k = o.sym + '|' + ex + '|' + tid; if (S.seenTr[k]) { return; } S.seenTr[k] = 1; S.seenN = (S.seenN || 0) + 1; if (S.seenN > 60000) { S.seenTr = {}; S.seenN = 0; } }
    const q = S.cache[o.sym + '|' + ex] || {};
    const px = Number(o.trp) || 0; const qty = Number(o.trq) || 0; const prevPx = (S.lastPx = S.lastPx || {})[o.sym]; S.lastPx[o.sym] = px;
    const fr = ((ex === 'TDWL' ? F.rows : F.intl) || []).find((r) => r[0] === String(o.sym));
    const name = (this.__apiNames && this.__apiNames[o.sym]) || q.dispProp || (fr && fr[1]) || o.sym;
    const sd = String(o.trdType != null ? o.trdType : o.side != null ? o.side : '').toUpperCase();
    const side = sd === 'B' || sd === '1' || sd === 'BUY' ? 'Buy' : sd === 'S' || sd === '2' || sd === 'SELL' ? 'Sell' : '—';
    const tr = { t: this.__apiTts(o.tts != null ? o.tts : o.time), sym: String(o.sym), name: name, ex: ex, price: px, qty: qty, val: px * qty, prev: Number(q.prvCls) || (px - (Number(o.nChg) || 0)), side: side, tick: prevPx == null ? 0 : px > prevPx ? 1 : px < prevPx ? -1 : 0, src: 'api', splits: o.splits };
    const keep = window.__stsKeep || 200000; F.tape = F.tape || []; this.__apiIns(F.tape, tr, keep);
    F.tapeBy = F.tapeBy || {}; const own = F.tapeBy[tr.sym] = F.tapeBy[tr.sym] || []; this.__apiIns(own, tr, keep);
    if (S.ttsOff == null) { tr.pre = true; }
    if (S.ttsFix) {
      // trades kept before GMT times were recognised: move them by the same offset and re-sort
      S.ttsFix = false; const off = S.ttsOff || 0; const z = (n) => String(n).padStart(2, '0');
      const shift = (t) => { const p = t.split(':').map(Number); const sec = (p[0] * 3600 + p[1] * 60 + (p[2] || 0) + off + 86400) % 86400; return z(Math.floor(sec / 3600)) + ':' + z(Math.floor((sec % 3600) / 60)) + ':' + z(sec % 60); };
      const fix = (arr) => { let n = 0; arr.forEach((x) => { if (x.pre) { x.t = shift(x.t); x.pre = false; n += 1; } }); if (n) { arr.sort((a, b) => (a.t < b.t ? 1 : a.t > b.t ? -1 : 0)); } };
      fix(F.tape); Object.keys(F.tapeBy).forEach((k) => { const a = F.tapeBy[k]; a.forEach((x) => { if (x.pre) { x.t = shift(x.t); x.pre = false; } }); a.sort((a1, b1) => (a1.t < b1.t ? 1 : a1.t > b1.t ? -1 : 0)); });
    }
    F.tapeN = (F.tapeN || 0) + 1;
    if (!S.tapeT) { S.tapeT = setTimeout(() => { S.tapeT = null; if (F.refresh) { F.refresh(); } }, 400); }
  }


  __apiDepth(o, ex, kind) {
    const F = this.__apiFeed(); F.depth = F.depth || {}; const sym = ex === 'TDWL' ? String(o.sym) : o.sym + '.' + ex;
    const d = F.depth[sym] = F.depth[sym] || {}; const S = this.__apiS();
    // The first message after a (re)subscription is the whole book: start it empty so no level from before survives.
    if (!d[kind] || d[kind].fresh || !d[kind].rb) { d[kind] = { bids: [], asks: [], rb: {}, ra: {} }; }
    const book = d[kind];
    // Levels are kept by their level number. DFN updates carry only the fields that changed (often just qty and splt),
    // so the rest of the level is kept; an explicit quantity of 0 empties that one level.
    let L = o.D; if (L && !Array.isArray(L)) { L = Object.keys(L).map((k) => L[k]); }
    (L || []).forEach((e) => {
      if (!e) { return; }
      const tv = e.type != null ? e.type : e.side != null ? e.side : e.t;
      const bid = tv === 0 || tv === '0' || /^b/i.test(String(tv));
      const raw = bid ? book.rb : book.ra; const lv = Number(e.lvl != null ? e.lvl : e.level != null ? e.level : e.l) || 0;
      const q = e.qty != null ? e.qty : e.q; const p = e.prc != null ? e.prc : e.price != null ? e.price : e.p; const n = e.splt != null ? e.splt : e.nos;
      if (q != null && !Number(q)) { delete raw[lv]; if ((S.depthZeroN = (S.depthZeroN || 0) + 1) <= 3) { this.__apiDiag('depth sample with quantity 0 ' + JSON.stringify(o).slice(0, 400)); } return; }
      const was = raw[lv] || {};
      raw[lv] = { p: p != null ? Number(p) || 0 : was.p || 0, q: q != null ? Number(q) : was.q || 0, n: n != null ? Number(n) : was.n == null ? null : was.n };
    });
    const pack = (raw) => Object.keys(raw).map(Number).sort((a, b) => a - b).map((k) => raw[k]).filter((x) => x.p > 0 && x.q > 0);
    book.bids = pack(book.rb); book.asks = pack(book.ra); book.at = new Date().toTimeString().slice(0, 8);
    F.depthAt = book.at;
    if (!S.depthT) { S.depthT = setTimeout(() => { S.depthT = null; if (F.refresh) { F.refresh(); } }, 250); }
  }


  // called by the depth windows: subscribe depth by price (30) / by order (29) for one symbol
  __apiDepthSub(sym, kind) {
    const S = this.__apiS(); if (!sym || (this.__fnOff && this.__fnOff()[kind === 'order' ? 'dbo' : 'dbp'])) { return; }
    S.wantDepth = S.wantDepth || {}; const k = sym + '|' + kind; S.wantDepth[k] = 1;
    if (!S.mbeAuth || (S.depthSubs || {})[k]) { return; }
    S.depthSubs = S.depthSubs || {}; S.depthSubs[k] = 1;
    const Fd = this.__apiFeed(); const had = (Fd.depth || {})[sym]; if (had && had[kind]) { had[kind].fresh = true; }   // the answer is the whole book again
    const m = /^([^.]+)(?:\.(\w+))?$/.exec(sym); this.__mbeSend({ 80: kind === 'order' ? '29' : '30', E: (m && m[2]) || 'TDWL', S: m ? m[1] : sym });
  }

  // Names from the backlog stock definitions (optional; the stream itself has no names)
  __apiMeta() {
    const c = this.__apiCfg(); const S = this.__apiS(); if (this.__apiNames || !S.token) { return; }
    const url = this.__apiUrl(c.back).replace(/\/+$/, '') + c.metaPath + '?src=TDWL&lang=EN&as=0';
    this.__apiFetch(url, { method: 'GET', headers: { Authorization: S.token } }).then((r) => {
      const t = r.json && (r.json.ticker || (r.json.DAT && r.json.DAT.ticker)); if (!Array.isArray(t)) { const again = !r.status || r.status >= 500; this.__apiLog('i', 'stock names not available (' + r.status + ')' + (again ? ' · trying again in 2 minutes' : '')); if (again) { this.__apiMetaRetry(); } return; }
      window.__stsTickers = t; const N = {}; t.forEach((x) => { if (x.tickerId) { N[String(x.tickerId)] = x.shortDesc || x.longDesc || x.tickerId; } }); this.__apiNames = N; this.__apiLog('i', 'stock names loaded: ' + Object.keys(N).length); this.__apiQueue();
    }).catch(() => { this.__apiLog('i', 'stock names not available · trying again in 2 minutes'); this.__apiMetaRetry(); });
  }

  // Stock names come from the same history service: ask again every 2 minutes until it answers.
  __apiMetaRetry() {
    const S = this.__apiS(); if (S.metaRetryT) { return; }
    S.metaRetryT = setTimeout(() => { S.metaRetryT = null; if (S.token && S.mbeAuth) { this.__apiMeta(); } }, 120000);
  }

  __apiFlush() {   // 2.5.1: the freeze watcher (98-health.js) is told when a flush begins and ends
    const phd = window.__stsPh ? window.__stsPh('stream flush') : null;
    try { this.__apiFlush0(); } finally { if (phd) { phd(); } }
  }

  __apiFlush0() {
    const S = this.__apiS(); const tf0 = performance.now(); const objs = Object.keys(S.cache || {}).map((k) => S.cache[k]); if (!objs.length) { return; }
    const R = this.__apiRecs(objs); if (!R.order.length) { return; }
    S.mapped = R.order.length; S.lastAt = new Date().toTimeString().slice(0, 8); if (this.__apiCfg().rtMode !== 'mbe') { S.wsTries = 0; } // MBE resets tries in __mbeOn after 60 s up
    if (this.__feedBoot) { this.__feedBoot(); }
    try {
      const out = this.__feedRows(R.recs, R.order, 'DFN Client API', 'DFN Client API · real-time stream');
      const F = window.__stsFeed;
      if (F && F.store && !F.__ph && window.__stsPh) { F.__ph = 1; const s0 = F.store; F.store = function () { const phd = window.__stsPh('feed save'); try { return s0.apply(this, arguments); } finally { phd(); } }; }   // 2.5.1: told to the freeze watcher
      if (F && F.load) { F.load(out, null); if (F.meta) { F.meta.live = true; F.meta.api = true; } }
      S.status = 'on'; S.msg = 'Live stream · ' + out.rows.length + ' Saudi + ' + (out.intl ? out.intl.length : 0) + ' US symbols · ' + S.lastAt;
    } catch (err) { S.status = 'warn'; S.msg = err.message; }
    { const d0 = performance.now() - tf0; S.flushMs = S.flushMs ? S.flushMs * 0.6 + d0 * 0.4 : d0; }
    if (this.__renderSoon) { this.state = Object.assign({}, this.state || {}, { apiTick: Date.now() }); this.__renderSoon(); } else { this.setState({ apiTick: Date.now() }); }
  }

  __apiStop() { const S = this.__apiS(); if (S.mq) { S.mq.length = 0; } if (S.timer) { clearInterval(S.timer); } S.timer = null; if (S.healthyT) { clearTimeout(S.healthyT); S.healthyT = null; } if (S.wsRetry) { clearTimeout(S.wsRetry); S.wsRetry = null; } if (S.hb) { clearInterval(S.hb); S.hb = null; } if (S.ws) { const w = S.ws; S.ws = null; w.onclose = null; try { w.close(); } catch (err) { /* ignore */ } } }

  __apiLogout() { const S = this.__apiS(); this.__apiStop(); S.token = null; S.auth = null; S.direct = null; S.cache = {}; S.status = 'off'; S.msg = 'Disconnected'; const F = window.__stsFeed; if (F && F.meta && F.meta.api && F.unlink) { F.unlink(); } this.setState({ apiTick: Date.now() }); }

  __apiBacklog(sym) {
    const c = this.__apiCfg(); const S = this.__apiS();
    if (!S.token) { S.histMsg = 'Connect first'; this.setState({ apiTick: Date.now() }); return; }
    S.histMsg = 'Loading history for ' + sym + '…'; this.setState({ apiTick: Date.now() });
    if (c.rtMode === 'mbe') { this.__apiOhlc(sym); return; }
    const q = String(c.backQuery || '').replace('{symbol}', encodeURIComponent(sym)).replace('{exchange}', encodeURIComponent(((((window.__stsFeed || {}).intl || []).find((r) => r[0] === sym) || [])[23]) || 'TDWL')).replace('{token}', encodeURIComponent(S.token));
    this.__apiFetch(this.__apiUrl(c.back, q), { method: 'GET', headers: this.__apiHeaders(false) }).then((r) => {
      const arr = r.json ? this.__apiArray(r.json) : null;
      if (!r.ok || !arr) { S.histMsg = r.ok ? 'No list of bars found in the backlog answer — see the raw response' : 'Backlog request failed (HTTP ' + r.status + ')'; this.setState({ apiTick: Date.now() }); return; }
      const K = (o, names) => { const k = Object.keys(o).find((x) => names.indexOf(String(x).toLowerCase().replace(/[\s_]/g, '')) >= 0); return k == null ? null : o[k]; };
      const bars = (Array.isArray(arr[0]) ? arr.map((x) => ({ d: x[0], o: +x[1], h: +x[2], l: +x[3], c: +x[4], v: +x[5] })) : arr.map((o) => ({ d: K(o, ['date', 'time', 'd', 't', 'datetime', 'timestamp', 'tradedate']), o: +K(o, ['open', 'o', 'openprice']), h: +K(o, ['high', 'h', 'highprice']), l: +K(o, ['low', 'l', 'lowprice']), c: +K(o, ['close', 'c', 'closeprice', 'last', 'ltp']), v: +K(o, ['volume', 'v', 'vol']) })))
        .filter((b) => isFinite(b.c) && b.c > 0);
      S.hist[sym] = bars; S.histMsg = bars.length ? sym + ': ' + bars.length + ' bars · ' + bars[0].d + ' → ' + bars[bars.length - 1].d : 'Answer had ' + arr.length + ' items but no close prices';
      try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: bars } })); } catch (err) { /* ignore */ }
      this.setState({ apiTick: Date.now() });
    }).catch((err) => { S.histMsg = err.message; this.setState({ apiTick: Date.now() }); });
  }


  // ---------- Auto-detect the real-time stream format (one sign-in, then several stream attempts; no extra sign-ins) ----------
  __apiTry(url, hello, sub, wait) {
    return new Promise((res) => {
      const out = { url: url.replace(/(=)[^&]{6,}/g, '$1•••'), hello: hello ? this.__apiMask(hello).slice(0, 160) : '', sub: sub ? sub.slice(0, 160) : '', open: false, closedAt: null, code: null, msgs: [], json: 0, syms: 0 };
      const t0 = Date.now(); let ws; let done = false;
      const finish = () => { if (done) { return; } done = true; try { ws.onclose = null; ws.close(); } catch (err) { /* ignore */ } res(out); };
      try { ws = new WebSocket(url); } catch (err) { out.code = 'ERR ' + err.message; res(out); return; }
      const timer = setTimeout(finish, wait);
      ws.onopen = () => { out.open = true; try { if (hello) { ws.send(hello); } if (sub) { setTimeout(() => { try { ws.send(sub); } catch (err) { /* closed */ } }, 400); } } catch (err) { /* closed */ } };
      ws.onmessage = (ev) => {
        const txt = typeof ev.data === 'string' ? ev.data : '[binary]'; if (out.msgs.length < 6) { out.msgs.push(this.__apiMask(txt).slice(0, 400)); }
        try { const j = JSON.parse(txt); out.json += 1; const arr = this.__apiArray(j) || (j && typeof j === 'object' ? [j] : []); out.syms += arr.filter((o) => o && typeof o === 'object' && Object.keys(o).some((k) => this.__apiKey(k) === 'dispProp1')).length; } catch (err) { /* text */ }
      };
      ws.onclose = (ev) => { out.closedAt = Date.now() - t0; out.code = ev.code; clearTimeout(timer); finish(); };
    });
  }

  __apiProbe() {
    const S = this.__apiS(); const c = this.__apiCfg();
    if (!S.auth) { S.probeTxt = 'Sign in first, then run the test.'; this.setState({ apiTick: Date.now() }); return; }
    if (S.probing) { return; }
    if (c.rtMode === 'mbe') { this.__apiMbeTest(); return; } // MBE: report on the live stream, open no test connections
    this.__apiStop(); S.probing = true; S.probe = []; S.probeTxt = 'Testing the stream… (about 1 minute)'; this.setState({ apiTick: Date.now() });
    const tok = S.token && S.token !== 'session' ? S.token : ''; const user = c.user || (this.state || {}).apiUser || '';
    const tokKey = Object.keys(S.auth).find((k) => /(SESSION|TOKEN)/i.test(k)) || 'SESSION_ID';
    const base = this.__apiUrl(c.rt).replace(/^http/i, 'ws');
    const J = (o) => JSON.stringify(o);
    const auth2 = Object.assign({}, S.auth); delete auth2.AUTH_MESSAGE;
    const hellos = [
      ['sign-in answer', base, J(S.auth)], ['sign-in answer (no message)', base, J(auth2)],
      [tokKey, base, J({ [tokKey]: tok })], [tokKey + ' + USER_NAME', base, J({ USER_NAME: user, [tokKey]: tok })],
      ['SESSION', base, J({ SESSION: tok })], ['TOKEN', base, J({ TOKEN: tok })], ['AUTH_TOKEN', base, J({ AUTH_TOKEN: tok })],
      ['?' + tokKey + '= in the address', base + '?' + tokKey + '=' + encodeURIComponent(tok), ''], ['?token= in the address', base + '?token=' + encodeURIComponent(tok), ''], ['?session= in the address', base + '?session=' + encodeURIComponent(tok), '']
    ];
    const syms = ['1120', '2222', '1180', '1010'];
    const subs = (h) => [
      ['EXCHANGE + SYMBOLS text', J({ EXCHANGE: 'TDWL', SYMBOLS: syms.join(',') })],
      ['EXCHANGE + SYMBOLS list', J({ EXCHANGE: 'TDWL', SYMBOLS: syms })],
      ['SYMBOLS with exchange', J({ SYMBOLS: syms.map((x) => x + '.TDWL') })],
      ['session + EXCHANGE + SYMBOLS', J({ [tokKey]: tok, EXCHANGE: 'TDWL', SYMBOLS: syms.join(',') })],
      ['SUBSCRIBE request', J({ REQUEST: 'SUBSCRIBE', EXCHANGE: 'TDWL', SYMBOLS: syms.join(',') })],
      ['MT subscribe', J({ MT: 'SUBSCRIBE', [tokKey]: tok, E: 'TDWL', S: syms.join(',') })],
      ['whole market TDWL', J({ [tokKey]: tok, EXCHANGE: 'TDWL' })]
    ];
    const res = []; let best = null;
    const step = (i) => {
      if (i < hellos.length) {
        const h = hellos[i]; S.probeTxt = 'Testing sign-on message ' + (i + 1) + ' of ' + hellos.length + '…'; this.setState({ apiTick: Date.now() });
        return this.__apiTry(h[1], h[2], '', 3500).then((o) => { o.name = 'hello · ' + h[0]; res.push(o); if (o.open && o.closedAt == null && !best) { best = h; } if (o.syms && !best) { best = h; } return step(i + 1); });
      }
      return null;
    };
    const subStep = (h, list, i) => {
      if (i >= list.length) { return null; }
      const sb = list[i]; S.probeTxt = 'Testing subscribe message ' + (i + 1) + ' of ' + list.length + '…'; this.setState({ apiTick: Date.now() });
      return this.__apiTry(h[1], h[2], sb[1], 5000).then((o) => { o.name = 'subscribe · ' + sb[0]; res.push(o); if (o.syms) { S.probeWin = { hello: h, sub: sb }; return null; } return subStep(h, list, i + 1); });
    };
    Promise.resolve(step(0)).then(() => (best ? subStep(best, subs(best), 0) : null)).then(() => {
      S.probing = false; S.probe = res;
      const W = S.probeWin;
      if (W) {
        // use the format that delivered prices
        const isUrl = !W.hello[2]; const rep = (x) => (tok ? String(x).split(tok).join('{token}') : String(x));
        const tpl = rep(W.sub[1]).split('"TDWL"').join('"{exchange}"').replace(JSON.stringify(syms.join(',')), '"{symbols}"').replace(JSON.stringify(syms), '{symbolsJson}').replace(JSON.stringify(syms.map((x) => x + '.TDWL')), '{symbolsJson}');
        this.__apiSet({ wsHello: isUrl ? '' : rep(W.hello[2]), wsSub: tpl, rt: isUrl ? rep(W.hello[1].replace(base, c.rt)) : c.rt });
        S.probeTxt = '✓ Found it: ' + W.hello[0] + ' + ' + W.sub[0] + '. Saved — click Connect to start live prices.';
      } else {
        S.probeTxt = best ? 'The stream accepts “' + best[0] + '” but none of the subscribe messages returned prices. Copy the report and send it, or ask DirectFN for the subscribe message format.' : 'The stream closed for every sign-on message. Copy the report and send it, or ask DirectFN for the stream format.';
      }
      this.setState({ apiTick: Date.now() });
    });
  }

  // MBE: the live stream is the test. A second connection would replace it on the server.
  __apiMbeTest() {
    const S = this.__apiS(); const n = S.typeN || {};
    if (S.authRefused) { S.probeTxt = 'The stream refused this session · sign in again first.'; this.setState({ apiTick: Date.now() }); return; }
    if (!S.ws) { S.probeTxt = 'The stream was not running · connecting once…'; this.__apiStart(); this.setState({ apiTick: Date.now() }); return; }
    const age = S.lastMsgAt ? Math.round((Date.now() - S.lastMsgAt) / 1000) + ' s ago' : 'none yet';
    S.probeTxt = (S.mbeAuth ? '✓ Stream signed on' : 'Stream open · no sign-on answer yet') + ' · quotes ' + (n[3] || 0) + ' · trades ' + (n[10] || 0) + ' · depth ' + ((n[7] || 0) + (n[9] || 0)) + ' · last message ' + age;
    this.setState({ apiTick: Date.now() });
  }

  __apiReport() {
    const S = this.__apiS(); const keys = S.auth ? Object.keys(S.auth).map((k) => k + '=' + (/(SESSION|TOKEN)/i.test(k) ? '•••' : JSON.stringify(S.auth[k]).slice(0, 40))).join(', ') : '(not signed in)';
    return ['DFN Client API · stream test ' + new Date().toISOString(), 'Sign-in answer fields: ' + keys, S.probeTxt || '', ''].concat((S.probe || []).map((o, i) => (i + 1) + '. ' + o.name + ' | ' + o.url + (o.hello ? ' | sent ' + o.hello : '') + (o.sub ? ' | then ' + o.sub : '') + ' | ' + (o.open ? 'opened' : 'did not open') + ' | ' + (o.closedAt == null ? 'stayed open' : 'closed after ' + o.closedAt + ' ms, code ' + o.code) + ' | ' + o.msgs.length + ' messages, ' + o.json + ' JSON, ' + o.syms + ' with symbols' + (o.msgs.length ? '\n     first: ' + o.msgs.join('\n     ') : ''))).join('\n');
  }

  // DFN's history service can be down for a while: note when it failed and wake the chart 2 minutes later to ask again.
  __apiHistRetry(sym, key) {
    const S = this.__apiS(); const k = key || 'histErrAt'; (S[k] = S[k] || {})[sym] = Date.now();
    setTimeout(() => { try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, retry: true } })); } catch (err) { /* ignore */ } }, 121000);
  }

  // Intraday 1-minute bars from DFN's history service: today (intraday-ohlc) and the trading days before it
  // (intraday-ohlc-history, up to 180 days back). The past comes newest first, 5000 bars a page, so an answer cut short
  // only loses the oldest bars. need = how many past minutes the chart's interval needs; a larger need later loads the next pages.
  __apiIntra(sym, need) {
    const c = this.__apiCfg(); const S = this.__apiS(); const ex = ((((window.__stsFeed || {}).intl || []).find((r) => r[0] === sym) || [])[23]) || 'TDWL';
    const base = this.__apiUrl(c.back).replace(/\/+$/, '') + '/chart-data/v2.0/';
    const q = '?exchange=' + encodeURIComponent(ex) + '&symbol=' + encodeURIComponent(sym);
    const PAGE = 5000; const want = Math.min(30000, Math.max(PAGE, Number(need) || PAGE));
    const I = (S.intraInfo = S.intraInfo || {}); const info = I[sym] || (I[sym] = { pages: 0, past: 0, more: true });
    const get = (path, extra) => this.__apiFetch(base + path + q + extra, { method: 'GET', headers: { Authorization: S.token } });
    const rows = (r) => { const rec = ((r.json || {}).OHLCData || [])[0]; return r.ok && rec && Array.isArray(rec.data) ? rec.data : null; };
    const m = new Map(); ((S.intra || {})[sym] || []).forEach((a) => m.set(a[0], a));
    const add = (list) => { let n = 0; list.forEach((a) => { if (!Array.isArray(a)) { return; } const ts = Number(a[0]); const cl = Number(a[4]); if (isFinite(ts) && cl > 0 && isFinite(cl) && !m.has(ts)) { let o = Number(a[1]); let h = Number(a[2]); let l = Number(a[3]); if (!(o > 0) || !isFinite(o)) { o = cl; } if (!(h > 0) || !isFinite(h)) { h = Math.max(o, cl); } if (!(l > 0) || !isFinite(l)) { l = Math.min(o, cl); } const v = Number(a[5]); m.set(ts, [ts, o, Math.max(h, o, cl), Math.min(l, o, cl), cl, v > 0 && isFinite(v) ? v : 0]); n += 1; } }); return n; };   // 2.4.9: clean bars
    const tell = () => { try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, intraday: true } })); } catch (err) { /* ignore */ } };
    const show = () => { (S.intra = S.intra || {})[sym] = Array.from(m.values()).sort((x, y) => x[0] - y[0]); if (S.intraErr) { delete S.intraErr[sym]; } tell(); };
    const stop = (st, why) => {
      const what = st ? 'HTTP ' + st : why; const again = !st || st >= 500 || st === 429;
      if (m.size) {   // bars already loaded stay; after a server error the chart asks for the next pages again 2 minutes later
        if (S.intraReq) { delete S.intraReq[sym]; }
        if (again) { info.err = what; info.errAt = Date.now(); setTimeout(tell, 121000); } else { info.more = false; }
        this.__apiDiag('intraday history ' + sym + ': page ' + (info.pages + 1) + ' failed (' + what + ') · keeping ' + m.size + ' one-minute bars' + (again ? ' · trying again in 2 minutes' : '')); show(); return;
      }
      if (this.__p12On()) { if (S.intraReq) { delete S.intraReq[sym]; } this.__p12Intra(sym, need, what); return; }   // DFN refused: PRO 12's archive instead
      (S.intraErr = S.intraErr || {})[sym] = what; if (again) { this.__apiHistRetry(sym, 'intraErrAt'); }
      this.__apiDiag('intraday history ' + sym + ': ' + what + (again ? ' · trying again in 2 minutes' : '')); tell();
    };
    const page = () => get('intraday-ohlc-history', '&sortingOrder=desc&pageSize=' + PAGE + '&pageNo=' + info.pages).then((r) => {
      const list = rows(r); if (!list) { return r.ok && r.json == null ? stop(0, 'the answer could not be read') : stop(r.status, 'no data'); }   // 2.4.9: a cut answer is tried again
      info.err = ''; info.errAt = 0; const n = add(list); info.pages += 1; info.past += n; info.more = list.length >= PAGE && n > 0;   // a short page, or one with nothing new, is the end
      if (info.more && info.past < want && info.pages < 8) { show(); return page(); }
      if (S.intraReq) { delete S.intraReq[sym]; }
      this.__apiDiag('intraday history ' + sym + ': ' + m.size + ' one-minute bars · ' + info.pages + (info.pages === 1 ? ' page' : ' pages') + (info.more ? '' : ' · all DFN has')); show();
    });
    const today = info.pages ? Promise.resolve() : get('intraday-ohlc', '&sortingOrder=asc&pageSize=' + PAGE).then((r) => { const list = rows(r); if (list) { add(list); } });
    today.then(page).catch((err) => stop(0, err.message));
  }

  // ---------- PRO 12 archive (desktop): the daily and 1-minute history PRO 12 keeps on this computer ----------
  __p12On() { return !!(window.__stsP12 && window.__stsP12.ok); }

  __p12Ex(sym) { return ((((window.__stsFeed || {}).intl || []).find((r) => r[0] === sym) || [])[23]) || 'TDWL'; }

  // why = what DFN answered, when this is the fallback
  __p12Daily(sym, why) {
    const S = this.__apiS();
    const tell = () => { try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: (S.hist || {})[sym] || null } })); } catch (err) { /* ignore */ } this.setState({ apiTick: Date.now() }); };
    fetch('/__pro12/daily?sym=' + encodeURIComponent(sym) + '&ex=' + encodeURIComponent(this.__p12Ex(sym)), { cache: 'no-store' })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j: j })))
      .then((x) => {
        const rows = x.ok && Array.isArray(x.j.bars) ? x.j.bars : [];
        const bars = rows.map((a) => ({ d: new Date(a[0] * 1000).toISOString().slice(0, 10), o: +a[1], h: +a[2], l: +a[3], c: +a[4], v: +a[5] || 0 })).filter((b) => b.c > 0);
        if (bars.length) {
          (S.hist = S.hist || {})[sym] = bars; (S.histSrc = S.histSrc || {})[sym] = 'PRO 12 archive' + (x.j.source === 'adjusted' ? ', adjusted' : '');
          if (S.histErr) { delete S.histErr[sym]; }
          S.histMsg = sym + ': ' + bars.length + ' daily bars from the PRO 12 archive · ' + bars[0].d + ' → ' + bars[bars.length - 1].d;
          this.__apiDiag('history ' + sym + ': ' + bars.length + ' daily bars from the PRO 12 archive (' + (x.j.source || '') + ')' + (why ? ' · DFN: ' + why : ''));
        } else {
          (S.histErr = S.histErr || {})[sym] = (why ? why + ' · ' : '') + 'not in the PRO 12 archive';
        }
        tell();
      })
      .catch((err) => { (S.histErr = S.histErr || {})[sym] = (why ? why + ' · ' : '') + 'PRO 12 archive: ' + err.message; tell(); });
  }

  // need = the minutes the chart's interval needs (5,000 for 1m to 15m, more for 1h and 4h); a larger need reads more days
  __p12Intra(sym, need, why) {
    const S = this.__apiS(); const want = Math.min(40000, Math.max(5000, Number(need) || 5000));
    S.p12Want = S.p12Want || {}; if ((S.p12Want[sym] || 0) >= want) { return; } S.p12Want[sym] = want;
    const tell = () => { try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, intraday: true } })); } catch (err) { /* ignore */ } };
    fetch('/__pro12/intraday?sym=' + encodeURIComponent(sym) + '&ex=' + encodeURIComponent(this.__p12Ex(sym)) + '&max=' + want, { cache: 'no-store' })
      .then((r) => r.json().then((j) => ({ ok: r.ok, j: j })))
      .then((x) => {
        const rows = x.ok && Array.isArray(x.j.bars) ? x.j.bars : [];
        if (rows.length) {
          (S.intra = S.intra || {})[sym] = rows.map((a) => [+a[0], +a[1], +a[2], +a[3], +a[4], +a[5] || 0]);
          (S.intraSrc = S.intraSrc || {})[sym] = 'PRO 12 archive';
          (S.intraInfo = S.intraInfo || {})[sym] = { pages: 1, past: rows.length, more: rows.length >= want, p12: true };   // as many as asked: there may be more days
          if (S.intraErr) { delete S.intraErr[sym]; }
          this.__apiDiag('intraday history ' + sym + ': ' + rows.length + ' one-minute bars from the PRO 12 archive (' + (x.j.days || 0) + ' days)' + (why ? ' · DFN: ' + why : ''));
        } else if (!(S.intra || {})[sym]) {
          (S.intraErr = S.intraErr || {})[sym] = (why ? why + ' · ' : '') + 'no 1-minute bars in the PRO 12 archive';
        }
        if (S.intraReq) { delete S.intraReq[sym]; }
        tell();
      })
      .catch((err) => { if (!(S.intra || {})[sym]) { (S.intraErr = S.intraErr || {})[sym] = 'PRO 12 archive: ' + err.message; } if (S.intraReq) { delete S.intraReq[sym]; } tell(); });
  }

  __apiOhlc(sym) {
    const c = this.__apiCfg(); const S = this.__apiS(); const ex = ((((window.__stsFeed || {}).intl || []).find((r) => r[0] === sym) || [])[23]) || 'TDWL';
    const url = this.__apiUrl(c.back).replace(/\/+$/, '') + c.backPath + '?exchange=' + encodeURIComponent(ex) + '&symbol=' + encodeURIComponent(sym) + '&numOfRecords=20000&pageSize=20000&sortingOrder=asc';   // 1.9.3: everything DFN has, from the first trading day (Tadawul daily history goes back to the 1990s-2000s)
    this.__apiFetch(url, { method: 'GET', headers: { Authorization: S.token } }).then((r) => {
      const j = r.json || {}; const fd = (j.FieldDesc || ['Date', 'Open', 'High', 'Low', 'Close', 'Volume']).map((x) => String(x).toLowerCase()); const rec = (j.OHLCData || [])[0];
      if ((!r.ok || !rec || !Array.isArray(rec.data)) && this.__p12On()) { this.__p12Daily(sym, r.ok ? 'no data' : 'HTTP ' + r.status); return; }   // DFN refused: PRO 12's archive instead
      if (!r.ok || !rec || !Array.isArray(rec.data)) { S.histMsg = r.ok ? 'No OHLC data in the backlog answer — see the raw response' : 'Backlog request failed (HTTP ' + r.status + ')'; (S.histErr = S.histErr || {})[sym] = r.ok ? 'no data' : 'HTTP ' + r.status; const again = r.status >= 500 || r.status === 429 || (r.ok && r.json == null); if (again) { this.__apiHistRetry(sym); } this.__apiDiag('history ' + sym + ': ' + S.histErr[sym] + (again ? ' · trying again in 2 minutes' : '')); try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: null } })); } catch (err) { /* ignore */ } this.setState({ apiTick: Date.now() }); return; }
      const ix = (n) => fd.indexOf(n);
      const bars = rec.data.map((a) => { const ts = Number(a[ix('date')]); const okT = isFinite(ts) && Math.abs(ts) < 4.2e9; const d = okT ? new Date(ts * 1000) : null; const b = { d: okT ? d.toISOString().slice(0, 10) : String(a[ix('date')]), o: +a[ix('open')], h: +a[ix('high')], l: +a[ix('low')], c: +a[ix('close')], v: +a[ix('volume')] }; if (b.c > 0 && isFinite(b.c)) { if (!(b.o > 0) || !isFinite(b.o)) { b.o = b.c; } if (!(b.h > 0) || !isFinite(b.h)) { b.h = Math.max(b.o, b.c); } if (!(b.l > 0) || !isFinite(b.l)) { b.l = Math.min(b.o, b.c); } b.h = Math.max(b.h, b.o, b.c); b.l = Math.min(b.l, b.o, b.c); if (!(b.v >= 0) || !isFinite(b.v)) { b.v = 0; } } return b; }).filter((b) => b.c > 0 && isFinite(b.c)).sort((x, y) => (x.d < y.d ? -1 : x.d > y.d ? 1 : 0));   // 2.4.9: clean bars
      S.hist[sym] = bars; S.histMsg = bars.length ? sym + ': ' + bars.length + ' daily bars · ' + bars[0].d + ' → ' + bars[bars.length - 1].d : 'No bars returned';
      try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: bars } })); } catch (err) { /* ignore */ }
      this.setState({ apiTick: Date.now() });
    }).catch((err) => { if (this.__p12On()) { this.__p12Daily(sym, err.message); return; } S.histMsg = err.message; (S.histErr = S.histErr || {})[sym] = err.message; this.__apiHistRetry(sym); try { window.dispatchEvent(new CustomEvent('sts-backlog', { detail: { sym: sym, bars: null } })); } catch (e2) { /* ignore */ } this.setState({ apiTick: Date.now() }); });
  }

  // ---------- Time and Sales (one symbol) from the DFN Client API ----------
  __apiTsLive(sym) { const S = window.__stsApi; return !!(S && S.token && sym); }

  // Full-market trades (type 24 on TDWL) normally carry every symbol. If none arrive within 15 s,
  // subscribe trades for each open Time and Sales symbol on its own ({"80":"24","E":ex,"S":sym}).
  __apiTsSub(sym) {
    const S = this.__apiS(); if (!sym) { return; }
    S.wantTs = S.wantTs || {}; S.wantTs[sym] = 1;
    if (!S.mbeAuth) { return; }
    S.tsSubs = S.tsSubs || {}; if (S.tsSubs[sym]) { return; }
    const F = window.__stsFeed || {};
    if (Date.now() - (S.subAt || 0) < 15000) { if (!S.tsT) { S.tsT = setTimeout(() => { S.tsT = null; Object.keys(S.wantTs || {}).forEach((k) => this.__apiTsSub(k)); }, 15500); } return; }
    const m = /^([^.]+)(?:\.(\w+))?$/.exec(sym);
    const fr = (F.intl || []).find((r) => r[0] === sym); const ex = (m && m[2]) || (fr && fr[23]) || 'TDWL';
    if (ex === 'TDWL' && (S.apiTrEx || {}).TDWL) { return; }   // full-market Saudi trades are already arriving
    if (ex !== 'TDWL') { return; }                             // US symbols are subscribed one by one already
    S.tsSubs[sym] = 1;
    this.__mbeSend({ 80: '24', E: ex, S: m ? m[1] : sym });
  }

  __apiTsRows(sym, T) {
    const st = this.state || {}; const F = window.__stsFeed || {};
    if (st.tdPause) { return T.rows.filter((t) => t.sym === sym); }
    return (F.tapeBy && F.tapeBy[sym]) || T.rows.filter((t) => t.sym === sym);
  }

  __apiTsWait(sym) {
    const S = this.__apiS(); const now = new Date();
    const ry = new Date(now.getTime() + (now.getTimezoneOffset() + 180) * 60000); const day = ry.getDay(); const mn = ry.getHours() * 60 + ry.getMinutes();
    const open = day <= 4 && mn >= 600 && mn <= 920;
    const txt = !S.mbeAuth ? 'Signed in to the DFN Client API. Opening the real-time stream for ' + sym + '…'
      : open ? 'Live from the DFN Client API. Waiting for the next trade in ' + sym + ' — every new trade appears here as it happens.'
        : 'Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, 10:00 to 15:00 Riyadh time). Trades in ' + sym + ' appear here when the market opens.';
    return { tEmpty: true, tHas: false, tEmptyText: txt, tConnect: false, tSub: S.connAt ? 'Connected since ' + S.connAt + ' · trades made before you connected are not sent by the live stream.' : '' };
  }

  __apiOpen() { this.setState({ apiOpen: true, menu: '', ctx: '', czOpen: false, msOpen: false }); }

  __apiVals() {
    // History: DFN's history service with a token (the /auth token, or in stream-only sign-on the stream's session ID;
    // 'stream' = none yet). Without one, or when DFN refuses, the desktop app reads PRO 12's archive on this computer.
    if (!window.__stsApiOhlc) {
      window.__stsApiOhlc = (sym) => {
        const S = this.__apiS(); const dfn = !!S.token && S.token !== 'stream';
        if (!dfn && !this.__p12On()) { return false; }
        S.histReq = S.histReq || {}; if (S.histReq[sym]) { return true; } S.histReq[sym] = 1;
        if (dfn) { this.__apiOhlc(sym); } else { this.__p12Daily(sym); }
        return true;
      };
    }
    if (!window.__stsApiIntra) {
      window.__stsApiIntra = (sym, need) => {
        const S = this.__apiS(); const info = (S.intraInfo || {})[sym];
        if (info && info.p12) { if (info.more && info.past < Math.max(5000, Number(need) || 0)) { this.__p12Intra(sym, need); } return true; }   // PRO 12: more days when the interval needs them
        const dfn = !!S.token && S.token !== 'stream';
        if (!dfn) { if (!this.__p12On()) { return false; } S.intraReq = S.intraReq || {}; if (S.intraReq[sym]) { return true; } S.intraReq[sym] = 1; this.__p12Intra(sym, need); return true; }
        S.intraReq = S.intraReq || {}; if (S.intraReq[sym]) { return true; }   // loading now, or failed and waiting for the 2-minute retry
        // enough already, DFN has no more, or a page failed less than 2 minutes ago
        if (info && (!info.more || info.past >= Math.max(5000, Number(need) || 0) || Date.now() - (info.errAt || 0) < 120000)) { return true; }
        S.intraReq[sym] = 1; this.__apiIntra(sym, need); return true;
      };
    }
    const st = this.state || {}; const c = this.__apiCfg(); const S = this.__apiS();
    if (window.__STS_DESKTOP && !window.__stsVaultAsked) { window.__stsVaultAsked = true; setTimeout(() => this.__apiVault((v) => { this.__apiDiag('app ' + (window.__STS_DESKTOP.version || '') + ' (' + (window.__STS_DESKTOP.shell || 'desktop') + ' · page ' + ((window.STS && STS.version) || '1.6.2') + ') started · saved sign-in: ' + (v && v.saved ? 'yes' : 'no') + ' · auth URL ' + this.__apiUrl(this.__apiCfg().auth)); if (v && v.saved && v.auto && !this.__apiS().token) { this.__apiLogin(v.user, ''); } else if (!this.__apiS().token) { this.__apiOpen(); } }), 600); }
    const chip = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    const inp = (k) => (e) => { const p = {}; p[k] = e.target.value; this.__apiSet(p); };
    const ink = { on: 'var(--up)', busy: 'var(--acc)', warn: '#E08A00', err: 'var(--dn)', off: 'var(--mute)' }[S.status] || 'var(--mute)';
    const sel = st.sel || '1020';
    return {
      open: !!st.apiOpen, close: () => this.setState({ apiOpen: false }), openIt: () => this.__apiOpen(),
      status: S.status, msg: S.msg, ink: ink, dot: S.status === 'on' ? '●' : S.status === 'busy' ? '◌' : '○', connected: !!S.token,
      chipTxt: S.token ? 'API ●' : 'API', chipInk: S.token ? 'var(--up)' : 'var(--ink2)', chipBd: S.token ? 'var(--up)' : 'var(--line3)',
      base: c.base, onBase: inp('base'), auth: c.auth, onAuth: inp('auth'), rt: c.rt, onRt: inp('rt'), back: c.back, onBack: inp('back'),
      authUrl: window.__STS_DESKTOP ? 'dfnclient-api.directfn.sa' + (window.__STS_DESKTOP.shell === 'web' ? ' (through the STS web server)' : ' (through the desktop app)') : this.__apiUrl(c.auth), rtUrl: this.__apiUrl(c.rt), backUrl: this.__apiUrl(c.back),
      user: st.apiUser != null ? st.apiUser : c.user, onUser: (e) => this.setState({ apiUser: e.target.value }), pass: st.apiPass || '', onPass: (e) => this.setState({ apiPass: e.target.value }),
      onPassKey: (e) => { if (e.key === 'Enter') { this.__apiLogin(st.apiUser != null ? st.apiUser : c.user, st.apiPass || ''); } },
      remember: c.remember ? '☑' : '☐', togRemember: () => this.__apiSet({ remember: !c.remember }),
      desk: !!window.__STS_DESKTOP && window.__STS_DESKTOP.shell !== 'web', notDesk: !window.__STS_DESKTOP || window.__STS_DESKTOP.shell === 'web', save: st.apiSave !== false ? '☑' : '☐', togSave: () => this.setState({ apiSave: st.apiSave === false }),
      vaultSaved: !!(window.__stsVault && window.__stsVault.saved),
      vaultMsg: window.__stsVault && window.__stsVault.saved ? 'Saved sign-in for ' + window.__stsVault.user + ' — the app connects automatically when it starts. Leave the password empty and click Connect to use it.' : 'No saved sign-in on this computer yet.',
      forget: () => this.__apiVaultPost('/__cred/clear', {}).then(() => this.__apiVault()),
      connect: () => this.__apiLogin(st.apiUser != null ? st.apiUser : c.user, st.apiPass || ''), disconnect: () => this.__apiLogout(), refresh: () => this.__apiPoll(),
      styles: [['json', 'JSON body'], ['form', 'Form fields'], ['basic', 'Basic header']].map((x) => Object.assign({ label: x[1], pick: () => this.__apiSet({ authStyle: x[0] }) }, chip(c.authStyle === x[0]))),
      userKey: c.userKey, onUserKey: inp('userKey'), passKey: c.passKey, onPassKey2: inp('passKey'), tokHeader: c.tokHeader, onTokHeader: inp('tokHeader'), tokPrefix: c.tokPrefix, onTokPrefix: inp('tokPrefix'),
      modes: [['mbe', 'DFN MBE stream (documented)'], ['ws', 'Custom stream'], ['http', 'HTTP polling']].map((x) => Object.assign({ label: x[1], pick: () => { this.__apiSet({ rtMode: x[0] }); if (S.token) { this.__apiStart(); } } }, chip((c.rtMode || 'mbe') === x[0]))), isWs: c.rtMode === 'ws', isMbe: (c.rtMode || 'mbe') === 'mbe', productType: c.productType || '', onProductType: inp('productType'), isHttp: c.rtMode === 'http',
      wsHello: c.wsHello || '', onWsHello: inp('wsHello'), wsSub: c.wsSub || '', onWsSub: inp('wsSub'), wsLog: (S.wsLog || []).join('\n') || '(no stream messages yet)', wsN: S.wsN || 0,
      methods: ['GET', 'POST'].map((m) => Object.assign({ label: m, pick: () => this.__apiSet({ rtMethod: m }) }, chip(c.rtMethod === m))),
      rtQuery: c.rtQuery, onRtQuery: inp('rtQuery'), backQuery: c.backQuery, onBackQuery: inp('backQuery'),
      scopes: [['all', 'All Saudi (TDWL) symbols'], ['view', 'Market Watch list'], ['my', 'My Watch'], ['custom', 'Custom list']].map((x) => Object.assign({ label: x[1], pick: () => this.__apiSet({ scope: x[0] }) }, chip(c.scope === x[0]))),
      usOn: c.usOn ? '☑' : '☐', togUs: () => this.__apiSet({ usOn: !c.usOn }), usSyms: c.usSyms || '', onUsSyms: inp('usSyms'), usEx: c.usEx || '', onUsEx: inp('usEx'), nUs: c.usOn ? String(c.usSyms || '').split(/[\s,;]+/).filter(Boolean).length : 0,
      isCustom: c.scope === 'custom', custom: c.custom || '', onCustom: inp('custom'), nSyms: this.__apiSymbols().length,
      everys: [1, 2, 5, 10].map((s) => Object.assign({ label: s + ' s', pick: () => { this.__apiSet({ every: s }); if (S.token) { this.__apiStart(); } } }, chip(Number(c.every) === s))),
      http: S.http ? 'HTTP ' + S.http : '—', rawUrl: S.rawUrl || '—', raw: S.raw || '(nothing yet)', polls: S.polls, lastAt: S.lastAt || '—', mapped: S.mapped,
      keys: S.keys.length ? S.keys.join(' · ') : '—', unmapped: S.unmapped.length ? S.unmapped.join(', ') : '—',
      sel: sel, loadBack: () => this.__apiBacklog(sel), histMsg: S.histMsg || 'History is loaded per symbol and kept for Pro Chart and the scanner.',
      probe: () => this.__apiProbe(), probing: !!S.probing, probeTxt: S.probeTxt || (c.rtMode === 'mbe' ? 'After signing in, this test shows whether the live stream is signed on and receiving prices. It opens no extra connections.' : 'After signing in, this test tries the common DirectFN stream formats one by one (about 1 minute, no extra sign-ins) and keeps the one that delivers prices.'), report: S.probe && S.probe.length ? this.__apiReport() : '', hasReport: !!(S.probe && S.probe.length),
      copyReport: () => { try { navigator.clipboard.writeText(this.__apiReport()); this.flash('Test report copied (session codes masked)'); } catch (err) { this.flash('Clipboard is blocked here'); } },
      copyRaw: () => { try { navigator.clipboard.writeText((S.rawUrl || '') + '\n' + (S.raw || '') + '\n--- stream ---\n' + (S.wsLog || []).join('\n')); this.flash('Raw response copied (token and password masked)'); } catch (err) { this.flash('Clipboard is blocked here'); } },
      reset: () => { this.__apiC = null; try { window.localStorage.removeItem('sts.api'); } catch (err) { /* ignore */ } this.setState({ apiTick: Date.now() }); }
    };
  }

  __mwSet(patch, noPersist) {
    const mw = Object.assign({}, this.__mwPrefs(), patch);
    this.setState({ mw: mw });
    if (!noPersist) { this.__mwSave(mw); }
  }

  __mwSort(r, id, sectorMap) {
    const IDX = { sym: 0, name: 1, last: 3, pct: 4, chg: 5, bq: 6, bid: 7, offer: 8, oq: 9, vol: 10, tov: 11, cash: 12, open: 13, high: 14, low: 15, prev: 16, net: 17, spr: 18, rng: 19, rngmap: 19, range: 19, cashTov: 20, cashVol: 21 };
    if (id === 'vwap') { return r[10] ? r[11] / r[10] : 0; }
    if (id === 'cashOut') { return r[11] - r[20]; }
    if (id === 'sector') { return (sectorMap && sectorMap[r[0]]) || 'zz'; }
    if (id === 'bq_') { return r[6]; }
    return IDX[id] != null ? r[IDX[id]] : 0;
  }

  __mwGrid(shown, rows, sel, sectorNames) {
    const P = this.__mwPrefs(); const C = this.__mwCols(); const byId = {}; C.forEach((c) => { byId[c[0]] = c; });
    const order = P.order.filter((id) => byId[id]).concat(C.map((c) => c[0]).filter((id) => P.order.indexOf(id) < 0));
    const vis = order.filter((id) => !P.hidden[id]);
    const W = (id) => Math.max(36, Math.round(Number(P.widths[id]) || byId[id][3]));
    const frozen = Math.max(0, Math.min(Number(P.frozen) || 0, vis.length));
    const left = {}; let acc = 30;
    vis.forEach((id, i) => { left[id] = i < frozen ? acc + 'px' : 'auto'; acc += W(id); });
    const gtc = vis.map((id) => W(id) + 'px').join(' ');
    const totalW = acc;
    const minus = '−';
    const fmt = (n, d) => { if (n == null || !isFinite(n)) { return '—'; } const s = Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d, useGrouping: P.sep }); return (n < 0 ? minus : '') + s; };
    const big = (n, d) => { if (!P.abbr) { return fmt(n, d); } const a = Math.abs(n); const s = n < 0 ? minus : ''; if (a >= 1e9) { return s + (a / 1e9).toFixed(2) + 'B'; } if (a >= 1e6) { return s + (a / 1e6).toFixed(2) + 'M'; } if (a >= 1e4) { return s + (a / 1e3).toFixed(1) + 'K'; } return fmt(n, d); };
    const signed = (n, d, suf) => (n > 0 ? '+' : '') + fmt(n, d) + (suf || '');
    const tone = (n) => (n > 0 ? 'var(--up)' : n < 0 ? 'var(--dn)' : 'var(--ink2)');
    const RS = { green: ['rgba(0, 146, 74, 0.2)', null, null], red: ['rgba(220, 31, 38, 0.18)', null, null], amber: ['rgba(240, 138, 0, 0.24)', null, null], blue: [null, 'var(--blue)', '700'], bold: [null, null, '700'], purple: ['rgba(109, 40, 217, 0.16)', null, null] };
    const rules = (P.rules || []).filter((r) => r.on && r.col && byId[r.col]);
    const hit = (rule, raw) => { const v = Number(this.__mwSort(raw, rule.col)); const a = Number(rule.v); const b = Number(rule.v2); if (!isFinite(v)) { return false; } return rule.op === '>' ? v > a : rule.op === '<' ? v < a : rule.op === '>=' ? v >= a : rule.op === '<=' ? v <= a : rule.op === 'btw' ? v >= Math.min(a, b) && v <= Math.max(a, b) : false; };
    this.__mwPrev = this.__mwPrev || {};
    const prevMap = this.__mwPrev; const nextMap = {};
    const sectorMap = this.sectorOf();
    const cellsFor = (raw, item) => {
      const traded = raw[10] > 0;
      const rowRules = rules.filter((rl) => hit(rl, raw));
      const rowBgRule = rowRules.find((rl) => rl.target === 'row');
      const rowBg = rowBgRule && RS[rowBgRule.style] && RS[rowBgRule.style][0] ? RS[rowBgRule.style][0] : null;
      const was = prevMap[raw[0]]; nextMap[raw[0]] = raw[3]; prevMap[raw[0]] = raw[3];
      // 2.3: the last price flashes from the flash module (0.8 s after each change), not from this redraw
      return vis.map((id, i) => {
        const col = byId[id]; const kind = col[5]; const isFrozen = i < frozen;
        const c = { id: id, fl: '', pos: isFrozen ? 'sticky' : 'relative', left: left[id], z: isFrozen ? '3' : '1', jc: col[4] === 'end' ? 'flex-end' : col[4] === 'center' ? 'center' : 'flex-start',
          bg: isFrozen ? (rowBg || item.bg) : (rowBg || 'transparent'), ink: traded ? 'var(--ink)' : 'var(--dim)', fw: '400', sh: isFrozen && i === frozen - 1 ? 'inset -1px 0 0 var(--line3)' : 'none', ff: 'inherit', t: '',
          isTxt: false, isLast: false, isBar: false, isCash: false, isRange: false, isRngMap: false, isFlags: false };
        if (kind === 'sym') { Object.assign(c, { isTxt: true, t: raw[0], ink: 'var(--acc)', fw: '600' }); }
        else if (kind === 'name') { Object.assign(c, { isTxt: true, t: raw[1], ff: 'var(--sans)', fw: '600' }); }
        else if (id === 'ldesc') { Object.assign(c, { isTxt: true, t: (window.STS && window.STS.tdwl && window.STS.tdwl.longName) ? window.STS.tdwl.longName(raw[0], raw[1]) : raw[1], ff: 'var(--sans)', ink: 'var(--ink2)' }); }
        else if (id === 'sector') { Object.assign(c, { isTxt: true, t: sectorNames[sectorMap[raw[0]]] || '—', ff: 'var(--sans)', ink: 'var(--ink2)' }); }
        else if (kind === 'flags') { Object.assign(c, { isFlags: true, atHigh: item.atHigh, atLow: item.atLow, moon: item.moon, flag: item.flag, cal: item.cal }); }
        else if (kind === 'last') { Object.assign(c, { isLast: true, fl: String(raw[0]), t: fmt(raw[3], 2), tick: item.tick, tc: item.tickColor, fw: '600' }); }
        else if (kind === 'heat') { Object.assign(c, { isTxt: true, t: signed(raw[4], 2, '%'), bg: rowBg || item.heat, fw: '600' }); }
        else if (id === 'chg') { Object.assign(c, { isTxt: true, t: signed(raw[5], 2), ink: traded ? tone(raw[5]) : 'var(--dim)' }); }
        else if (id === 'net') { Object.assign(c, { isTxt: true, t: big(raw[17], 0), ink: tone(raw[17]) }); }
        else if (kind === 'bidbar') { Object.assign(c, { isBar: true, t: fmt(raw[6], 0), bw: item.bidW, bs: 'auto', be: '0', bc: 'rgba(43, 214, 123, 0.26)', bg: rowBg || 'var(--bidbg)' }); }
        else if (kind === 'askbar') { Object.assign(c, { isBar: true, t: fmt(raw[9], 0), bw: item.askW, bs: '0', be: 'auto', bc: 'rgba(255, 90, 82, 0.26)', bg: rowBg || 'var(--askbg)' }); }
        else if (kind === 'bid') { Object.assign(c, { isTxt: true, t: fmt(raw[7], 2), ink: 'var(--up)', fw: '600', bg: rowBg || 'var(--bidbg)' }); }
        else if (kind === 'ask') { Object.assign(c, { isTxt: true, t: fmt(raw[8], 2), ink: 'var(--dn)', fw: '600', bg: rowBg || 'var(--askbg)' }); }
        else if (kind === 'volbar') { Object.assign(c, { isBar: true, t: big(raw[10], 0), bw: item.volW, bs: '0', be: 'auto', bc: 'rgba(255, 176, 32, 0.2)' }); }
        else if (kind === 'cashmap') { Object.assign(c, { isCash: true, t: fmt(raw[12], 2), cw: item.cashW, track: item.cashTrack }); }
        else if (kind === 'range') { Object.assign(c, { isRange: true, barL: item.barL, barW: item.barW, prevPos: item.prevPos, posX: item.pos, dot: item.dotColor, rc: item.color }); }
        else if (kind === 'rngmap') { Object.assign(c, { isRngMap: true, t: fmt(raw[19], 2), rw: item.rngW }); }
        else {
          const v = { spr: raw[18], tov: raw[11], vwap: raw[10] ? raw[11] / raw[10] : null, cashTov: raw[20], cashOut: raw[11] - raw[20], cashVol: raw[21], open: raw[13], high: raw[14], low: raw[15], prev: raw[16], rng: raw[19] }[id];
          const d = ['tov', 'cashTov', 'cashOut', 'cashVol'].indexOf(id) >= 0 ? 0 : id === 'vwap' ? 3 : 2;
          Object.assign(c, { isTxt: true, t: d === 0 ? big(v, 0) : fmt(v, d), ink: traded ? (['open', 'high', 'low', 'prev', 'cashTov', 'cashOut', 'cashVol', 'spr'].indexOf(id) >= 0 ? 'var(--ink2)' : 'var(--ink)') : 'var(--dim)' });
        }
        rowRules.filter((rl) => rl.target !== 'row' && rl.col === id).forEach((rl) => { const s = RS[rl.style]; if (!s) { return; } if (s[0]) { c.bg = s[0]; } if (s[1]) { c.ink = s[1]; } if (s[2]) { c.fw = s[2]; } });
        if (rowBgRule && RS[rowBgRule.style]) { const s = RS[rowBgRule.style]; if (s[1]) { c.ink = s[1]; } if (s[2]) { c.fw = s[2]; } }
        return c;
      });
    };
    rows.forEach((item, i) => {
      if (!P.zebra && !item.selected) { item.bg = 'var(--bg)'; }
      // 1.7 speed: cells are built only for the rows that are drawn (Market Watch draws just the rows on screen)
      let cells = null; Object.defineProperty(item, 'cells', { configurable: true, enumerable: true, get: () => cells || (cells = cellsFor(shown[i], item)), set: (x) => { cells = x; } });
      item.gtc = gtc; item.rowW = (totalW - 30) + 'px'; item.starPos = frozen > 0 ? 'sticky' : 'relative';
    });
    this.__mwPrev = Object.assign(prevMap, nextMap);

    // header, bands, totals
    const st = this.state || {}; const sk = st.sortKey || ''; const sd = st.sortDir || 1;
    const head = vis.map((id, i) => {
        const col = byId[id];
        return { star: false, label: col[1], title: col[6] || col[1], pos: i < frozen ? 'sticky' : 'relative', left: left[id], z: i < frozen ? '8' : '7', jc: col[4] === 'end' ? 'flex-end' : 'flex-start', arrow: sk === id ? (sd > 0 ? '▲' : '▼') : '', grab: 'grab', canResize: true,
          sh: i === frozen - 1 ? 'inset -1px 0 0 var(--line3)' : 'none',
          sort: () => { if (this.__mwJustResized) { this.__mwJustResized = false; return; } this.setState({ sortKey: id, sortDir: sk === id ? -sd : (['sym', 'name', 'sector'].indexOf(id) >= 0 ? 1 : -1) }); },
          drag: (e) => { this.__mwDrag = id; try { e.dataTransfer.setData('text/plain', id); e.dataTransfer.effectAllowed = 'move'; } catch (err) { /* ignore */ } },
          over: (e) => { e.preventDefault(); },
          drop: (e) => { e.preventDefault(); const from = this.__mwDrag; this.__mwDrag = null; if (!from || from === id) { return; } const o = order.filter((x) => x !== from); o.splice(o.indexOf(id), 0, from); this.__mwSet({ order: o }); },
          resize: (e) => {
            e.preventDefault(); e.stopPropagation();
            const x0 = e.clientX; const w0 = W(id); const rtl = document.documentElement.getAttribute('dir') === 'rtl'; let raf = 0; let last = w0;
            const move = (ev) => { last = Math.max(36, Math.min(420, w0 + (rtl ? x0 - ev.clientX : ev.clientX - x0))); if (!raf) { raf = requestAnimationFrame(() => { raf = 0; const wd = Object.assign({}, this.__mwPrefs().widths); wd[id] = last; this.__mwSet({ widths: wd }, true); }); } };
            const up = () => { window.removeEventListener('mousemove', move); window.removeEventListener('mouseup', up); this.__mwJustResized = true; setTimeout(() => { this.__mwJustResized = false; }, 250); const wd = Object.assign({}, this.__mwPrefs().widths); wd[id] = last; this.__mwSet({ widths: wd }); };
            window.addEventListener('mousemove', move); window.addEventListener('mouseup', up);
          } };
      });
    const G = this.__mwGroups(); const bands = [];
    vis.forEach((id, i) => { const g = byId[id][2]; const last = bands[bands.length - 1]; const fz = i < frozen; if (last && last.g === g && last.fz === fz) { last.n += 1; last.span = 'span ' + last.n; } else { bands.push({ g: g, fz: fz, n: 1, span: 'span 1', label: g === 'id' ? '' : G[g], pos: fz ? 'sticky' : 'relative', left: fz ? left[id] : 'auto', z: fz ? '8' : '7', bl: bands.length ? '1px solid var(--line3)' : 'none' }); } });
    const sum = (f) => shown.reduce((t, r) => t + f(r), 0);
    const adv = shown.filter((r) => r[4] > 0).length; const dec = shown.filter((r) => r[4] < 0).length;
    const totals = vis.map((id, i) => {
      const o = { t: '', pos: i < frozen ? 'sticky' : 'relative', left: left[id], z: i < frozen ? '3' : '1', jc: byId[id][4] === 'end' ? 'flex-end' : 'flex-start', ink: 'var(--ink)' };
      if (i === 0) { o.t = 'TOTAL'; o.ink = 'var(--acc)'; }
      else if (i === 1) { o.t = shown.length + ' symbols'; o.ink = 'var(--acc)'; }
      else if (id === 'pct') { o.t = '▲' + adv + ' ▼' + dec; }
      else if (id === 'vol') { o.t = big(sum((r) => r[10]), 0); }
      else if (id === 'tov') { o.t = big(sum((r) => r[11]), 0); }
      else if (id === 'net') { const v = sum((r) => r[17]); o.t = big(v, 0); o.ink = tone(v); }
      else if (id === 'cashTov') { o.t = big(sum((r) => r[20]), 0); }
      else if (id === 'cashOut') { o.t = big(sum((r) => r[11] - r[20]), 0); }
      else if (id === 'cashVol') { o.t = big(sum((r) => r[21]), 0); }
      return o;
    });
    return { gtc: gtc, w: totalW + 'px', gl: P.grid, starPos: frozen > 0 ? 'sticky' : 'relative', head: head, bands: bands, totals: totals, vis: vis, order: order, byId: byId, frozen: frozen };
  }

  __mwPanel(ctx) {
    // ctx: { sel, shown, all, setTheme, theme, density, text }
    const st = this.state || {}; const P = this.__mwPrefs(); const C = this.__mwCols(); const byId = {}; C.forEach((c) => { byId[c[0]] = c; });
    const order = P.order.filter((id) => byId[id]).concat(C.map((c) => c[0]).filter((id) => P.order.indexOf(id) < 0));
    const tab = st.czTab || 'cols';
    const seg = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    const opt = (list, cur, fn) => list.map((x) => Object.assign({ label: x[1], pick: () => fn(x[0]) }, seg(cur === x[0])));
    const G = this.__mwGroups();
    const visIds = order.filter((id) => !P.hidden[id]);
    const colRows = order.map((id, i) => {
      const c = byId[id]; const on = !P.hidden[id]; const vi = visIds.indexOf(id);
      return { label: c[1], group: G[c[2]] || '', on: on, mark: on ? '✓' : '', box: on ? 'var(--acc)' : 'var(--bg)', w: String(Math.round(Number(P.widths[id]) || c[3])), frozen: on && vi >= 0 && vi < P.frozen, pin: on && vi >= 0 && vi < P.frozen ? '📌' : '', ink: on ? 'var(--ink)' : 'var(--mute)',
        toggle: () => { const h = Object.assign({}, P.hidden); if (on) { h[id] = true; } else { delete h[id]; } this.__mwSet({ hidden: h }); },
        up: () => { if (!i) { return; } const o = order.slice(); o.splice(i - 1, 0, o.splice(i, 1)[0]); this.__mwSet({ order: o }); },
        down: () => { if (i === order.length - 1) { return; } const o = order.slice(); o.splice(i + 1, 0, o.splice(i, 1)[0]); this.__mwSet({ order: o }); },
        onW: (e) => { const v = Math.max(36, Math.min(420, Number(e.target.value) || c[3])); const wd = Object.assign({}, P.widths); wd[id] = v; this.__mwSet({ widths: wd }); } };
    });
    const PRESETS = {
      std: { name: 'Standard (all groups)', order: C.map((c) => c[0]), hidden: { sector: true, vwap: true, cashOut: true } },
      trader: { name: 'Trader · price & order book', order: ['sym', 'name', 'last', 'pct', 'chg', 'bq', 'bid', 'offer', 'oq', 'spr', 'vol', 'tov', 'high', 'low', 'range'], hidden: null },
      cash: { name: 'Cash-flow analyst', order: ['sym', 'name', 'sector', 'last', 'pct', 'tov', 'cash', 'net', 'cashTov', 'cashOut', 'cashVol', 'vwap'], hidden: null },
      compact: { name: 'Compact · 7 columns', order: ['sym', 'name', 'last', 'pct', 'vol', 'tov', 'net'], hidden: null },
      all: { name: 'Everything', order: C.map((c) => c[0]), hidden: {} }
    };
    const applyPreset = (k) => { const p = PRESETS[k]; let hidden = p.hidden; if (!hidden) { hidden = {}; C.forEach((c) => { if (p.order.indexOf(c[0]) < 0) { hidden[c[0]] = true; } }); } const ord = p.order.concat(C.map((c) => c[0]).filter((x) => p.order.indexOf(x) < 0)); this.__mwSet({ order: ord, hidden: hidden, widths: {} }); this.flash('Columns: ' + p.name); };
    const presets = Object.keys(PRESETS).map((k) => ({ label: PRESETS[k].name, pick: () => applyPreset(k) }));

    const STY = [['green', 'Green fill'], ['red', 'Red fill'], ['amber', 'Amber fill'], ['purple', 'Purple fill'], ['blue', 'Blue bold text'], ['bold', 'Bold']];
    const OPS = [['>', '>'], ['<', '<'], ['>=', '≥'], ['<=', '≤'], ['btw', 'between']];
    const numCols = C.filter((c) => ['sym', 'name', 'sector', 'flags', 'range'].indexOf(c[0]) < 0);
    const setRule = (i, patch) => { const rs = (P.rules || []).slice(); rs[i] = Object.assign({}, rs[i], patch); this.__mwSet({ rules: rs }); };
    const rules = (P.rules || []).map((r, i) => ({
      on: !!r.on, mark: r.on ? '✓' : '', box: r.on ? 'var(--acc)' : 'var(--bg)', toggle: () => setRule(i, { on: !r.on }),
      cols: numCols.map((c) => ({ value: c[0], label: c[1], selected: c[0] === r.col })), onCol: (e) => setRule(i, { col: e.target.value }),
      ops: OPS.map((o) => ({ value: o[0], label: o[1], selected: o[0] === r.op })), onOp: (e) => setRule(i, { op: e.target.value }),
      v: String(r.v), onV: (e) => setRule(i, { v: e.target.value }), btw: r.op === 'btw', v2: String(r.v2 == null ? '' : r.v2), onV2: (e) => setRule(i, { v2: e.target.value }),
      styles: STY.map((s) => ({ value: s[0], label: s[1], selected: s[0] === r.style })), onStyle: (e) => setRule(i, { style: e.target.value }),
      targets: [['cell', 'Cell'], ['row', 'Whole row']].map((s) => ({ value: s[0], label: s[1], selected: s[0] === (r.target || 'cell') })), onTarget: (e) => setRule(i, { target: e.target.value }),
      swatch: { green: 'rgba(0, 146, 74, 0.35)', red: 'rgba(220, 31, 38, 0.32)', amber: 'rgba(240, 138, 0, 0.4)', purple: 'rgba(109, 40, 217, 0.3)', blue: 'var(--blue)', bold: 'var(--ink)' }[r.style] || 'var(--line3)',
      remove: () => { const rs = (P.rules || []).filter((x, k) => k !== i); this.__mwSet({ rules: rs }); }
    }));
    const RULE_PRESETS = [
      ['Big gainers: % Chg > 2', { col: 'pct', op: '>', v: 2, style: 'green', target: 'row' }],
      ['Big losers: % Chg < −2', { col: 'pct', op: '<', v: -2, style: 'red', target: 'row' }],
      ['Heavy outflow: Net cash < −5M', { col: 'net', op: '<', v: -5000000, style: 'red', target: 'cell' }],
      ['Strong inflow: Net cash > 5M', { col: 'net', op: '>', v: 5000000, style: 'green', target: 'cell' }],
      ['Wide spread: Sprd % > 0.3', { col: 'spr', op: '>', v: 0.3, style: 'amber', target: 'cell' }],
      ['Buying pressure: Cash map > 60', { col: 'cash', op: '>', v: 60, style: 'blue', target: 'cell' }]
    ].map((x) => ({ label: x[0], add: () => { this.__mwSet({ rules: (P.rules || []).concat([Object.assign({ on: true }, x[1])]) }); } }));
    const addRule = () => this.__mwSet({ rules: (P.rules || []).concat([{ on: true, col: 'pct', op: '>', v: 1, style: 'green', target: 'cell' }]) });

    const layName = st.czLayName || '';
    const snapshot = () => ({ mw: Object.assign({}, P, { layouts: undefined }), density: st.density, text: st.text, theme: st.theme });
    const layouts = (P.layouts || []).map((L, i) => ({ name: L.name, meta: (L.mw.order || []).filter((id) => !(L.mw.hidden || {})[id]).length + ' columns · ' + ((L.mw.rules || []).length) + ' rules',
      apply: () => { const keep = { layouts: P.layouts, lists: P.lists }; const mw = Object.assign(this.__mwDefaults(), L.mw, keep); this.setState({ mw: mw, density: L.density || st.density, text: L.text || st.text, theme: L.theme || st.theme }); this.__mwSave(mw, L); this.flash('Layout “' + L.name + '” applied'); },
      remove: () => { const ls = P.layouts.filter((x, k) => k !== i); this.__mwSet({ layouts: ls }); } }));
    const saveLayout = () => { const nm = layName.trim() || 'Layout ' + ((P.layouts || []).length + 1); const ls = (P.layouts || []).filter((l) => l.name !== nm).concat([Object.assign({ name: nm }, snapshot())]); this.__mwSet({ layouts: ls }); this.setState({ czLayName: '' }); this.flash('Saved layout “' + nm + '”'); };
    const exportLayout = () => { const ok = this.saveBlob(new Blob([JSON.stringify({ format: 'sts-mw-layout', version: 1, layout: snapshot() }, null, 2)], { type: 'application/json' }), 'STS_MarketWatch_layout.json'); this.flash(ok ? 'Saved STS_MarketWatch_layout.json' : 'Saving files is blocked here'); };
    const importLayout = (e) => { const f = e.target.files && e.target.files[0]; if (!f) { return; } f.text().then((t) => { const o = JSON.parse(t); const L = o.layout || o; if (!L || !L.mw) { throw new Error('bad'); } const mw = Object.assign(this.__mwDefaults(), L.mw, { layouts: P.layouts, lists: P.lists }); this.setState({ mw: mw, density: L.density || st.density, text: L.text || st.text, theme: L.theme || st.theme }); this.__mwSave(mw, L); this.flash('Layout imported'); }).catch(() => this.flash('That file is not a Market Watch layout')); e.target.value = ''; };
    const resetAll = () => { const mw = Object.assign(this.__mwDefaults(), { layouts: P.layouts, lists: P.lists }); this.setState({ mw: mw, density: 'M', text: 'M', sortKey: '', sortDir: 1 }); this.__mwSave(mw, { density: 'M', text: 'M' }); this.flash('Market Watch reset to the default layout'); };

    const listName = st.czListName || '';
    const lists = (P.lists || []).map((L, i) => ({ name: L.name, count: String(L.syms.length), on: st.list === L.id,
      syms: L.syms.map((s) => ({ s: s, remove: () => { const ls = P.lists.slice(); ls[i] = Object.assign({}, L, { syms: L.syms.filter((x) => x !== s) }); this.__mwSet({ lists: ls }); } })),
      addSel: () => { if (!ctx.sel) { this.flash('Select a symbol in the list first'); return; } if (L.syms.indexOf(ctx.sel) >= 0) { this.flash(ctx.sel + ' is already in ' + L.name); return; } const ls = P.lists.slice(); ls[i] = Object.assign({}, L, { syms: L.syms.concat([ctx.sel]) }); this.__mwSet({ lists: ls }); this.flash('Added ' + ctx.sel + ' to ' + L.name); },
      addShown: () => { const add = ctx.shown.map((r) => r[0]).filter((s) => L.syms.indexOf(s) < 0); const ls = P.lists.slice(); ls[i] = Object.assign({}, L, { syms: L.syms.concat(add) }); this.__mwSet({ lists: ls }); this.flash('Added ' + add.length + ' symbols to ' + L.name); },
      open: () => this.setState({ list: L.id, qf: 'all' }),
      remove: () => { const ls = P.lists.filter((x, k) => k !== i); this.__mwSet({ lists: ls }); if (st.list === L.id) { this.setState({ list: 'all' }); } } }));
    const createList = () => { const nm = listName.trim() || 'List ' + ((P.lists || []).length + 1); const id = 'L' + Date.now().toString(36); const syms = ctx.sel ? [ctx.sel] : []; this.__mwSet({ lists: (P.lists || []).concat([{ id: id, name: nm, syms: syms }]) }); this.setState({ czListName: '', list: id, qf: 'all' }); this.flash('Created watch list “' + nm + '”' + (syms.length ? ' with ' + syms[0] : '')); };

    const tog = (k, label) => ({ label: label, on: !!P[k], mark: P[k] ? '✓' : '', box: P[k] ? 'var(--acc)' : 'var(--bg)', pick: () => { const p = {}; p[k] = !P[k]; this.__mwSet(p); } });
    return {
      open: !!st.czOpen, close: () => this.setState({ czOpen: false }),
      tabs: [['cols', 'COLUMNS'], ['look', 'LOOK & SPACE'], ['rules', 'HIGHLIGHT RULES'], ['lists', 'WATCH LISTS'], ['lay', 'LAYOUTS']].map((t) => ({ label: t[1], ink: tab === t[0] ? 'var(--acc)' : 'var(--mute)', line: tab === t[0] ? 'var(--acc)' : 'transparent', pick: () => this.setState({ czTab: t[0] }) })),
      isCols: tab === 'cols', isLook: tab === 'look', isRules: tab === 'rules', isLists: tab === 'lists', isLay: tab === 'lay',
      presets: presets, colRows: colRows, visCount: visIds.length + ' of ' + C.length + ' columns shown',
      frozen: String(P.frozen), frozenOpts: opt([[0, 'None'], [1, '1'], [2, '2'], [3, '3'], [4, '4']], P.frozen, (v) => this.__mwSet({ frozen: v })),
      toolbars: opt([['compact', 'Compact · one row'], ['classic', 'Classic · four rows']], P.toolbar, (v) => this.__mwSet({ toolbar: v })),
      shows: [tog('ticker', 'TASI index panel'), tog('tabs', 'Workspace tabs'), tog('bands', 'Column group bands'), tog('winbar', 'Windows bar'), tog('zebra', 'Zebra rows'), tog('sep', 'Thousands separators'), tog('abbr', 'Abbreviate large numbers (K · M · B)'), tog('flash', 'Flash cells when the price changes')],
      focusTxt: P.focus ? 'EXIT FOCUS MODE' : 'FOCUS MODE · maximise the list', focus: () => this.__mwSet({ focus: !P.focus }),
      densities: opt([['XS', 'XS · 18'], ['S', 'S · 20'], ['M', 'M · 25'], ['L', 'L · 30']], st.density || 'M', (v) => { this.setState({ density: v }); this.__mwSave(P, { density: v }); }),
      texts: opt([['S', 'Small'], ['M', 'Standard'], ['L', 'Large']], st.text || 'M', (v) => { this.setState({ text: v }); this.__mwSave(P, { text: v }); }),
      grids: opt([['none', 'None'], ['rows', 'Rows'], ['all', 'Rows + columns']], P.grid, (v) => this.__mwSet({ grid: v })),
      palettes: opt([['gr', 'Green / red'], ['bo', 'Blue / orange (colour-blind safe)']], P.palette, (v) => this.__mwSet({ palette: v })),
      themes: opt([['bright', 'Bright'], ['dark', 'Dark']], st.theme || 'bright', (v) => { this.setState({ theme: v }); this.__mwSave(P, { theme: v }); }),
      rules: rules, noRules: !rules.length, addRule: addRule, rulePresets: RULE_PRESETS,
      layouts: layouts, noLayouts: !layouts.length, layName: layName, onLayName: (e) => this.setState({ czLayName: e.target.value }), saveLayout: saveLayout, exportLayout: exportLayout, importLayout: importLayout, resetAll: resetAll,
      lists: lists, noLists: !lists.length, listName: listName, onListName: (e) => this.setState({ czListName: e.target.value }), createList: createList, selSym: ctx.sel || '—'
    };
  }

  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "% Chg": "نسبة التغير", "% CHG": "نسبة التغير", "* VWAP of the trades listed ·": "* متوسط السعر المرجح للصفقات المدرجة ·", "* VWAP of the trades listed · {0}-Oct-{1}": "* متوسط السعر المرجح للصفقات المدرجة · {0}-أكتوبر-{1}", "A price or indicator alert sends a prepared order": "تنبيه السعر أو المؤشر يرسل أمراً مُعداً مسبقاً", "ACCOUNT & CASH": "الحساب والنقد", "Account summary": "ملخص الحساب", "ACCOUNT · DEMO": "الحساب · تجريبي", "Actions for {0}": "إجراءات {0}", "ACTIVITY": "النشاط", "Activity": "النشاط", "Add data date to file name": "إضافة تاريخ البيانات إلى اسم الملف", "Add note": "إضافة ملاحظة", "ADD TO MY WATCH": "إضافة إلى قائمتي", "Add to My Watch": "إضافة إلى قائمتي", "Add to watch list": "إضافة إلى قائمة المراقبة", "Advanced ticket": "تذكرة أمر متقدمة", "After this order": "بعد هذا الأمر", "AI advisor": "مستشار الذكاء الاصطناعي", "AI diet planner": "مخطط النظام الغذائي بالذكاء الاصطناعي", "ALBILAD": "البلاد", "ALERT": "تنبيه", "Alert → order": "تنبيه → أمر", "Algo: TWAP · VWAP · POV": "خوارزمية: TWAP · VWAP · POV", "ALINMA": "الإنماء", "Alinma Bank": "مصرف الإنماء", "All": "الكل", "ALL": "الكل", "All columns": "جميع الأعمدة", "All open orders, amend or cancel inline": "جميع الأوامر القائمة، مع التعديل أو الإلغاء مباشرة", "All order types, validity and conditions on one ticket": "جميع أنواع الأوامر والصلاحية والشروط في تذكرة واحدة", "All portfolios and family accounts together": "جميع المحافظ وحسابات العائلة معاً", "All sectors": "جميع القطاعات", "ALL SECTORS ▾": "جميع القطاعات ▾", "All symbols": "جميع الرموز", "All symbols · {0}": "جميع الرموز · {0}", "ALL · TDWL": "الكل · TDWL", "ALRAJHI": "الراجحي", "Amend order": "تعديل الأمر", "AMLAK": "أملاك", "Analyze": "تحليل", "Announcements": "الإعلانات", "Any spreadsheet or database. UTF-{0} with BOM keeps Arabic readable in Excel.": "أي جدول بيانات أو قاعدة بيانات. ترميز UTF-{0} مع BOM يحافظ على وضوح النص العربي في Excel.", "Ask about what you see. Pick a question below or type your own.": "اسأل عما تراه. اختر سؤالاً أدناه أو اكتب سؤالك.", "Ask anything…": "اسأل أي شيء…", "Ask anything… (Enter to send)": "اسأل أي شيء… (Enter للإرسال)", "Ask PRO AI": "اسأل PRO AI", "Ask PRO AI about the selected symbol or the market": "اسأل PRO AI عن الرمز المحدد أو السوق", "Ask PRO AI about {0}": "اسأل PRO AI عن {0}", "ASTRA INDUSTRIAL": "أسترا الصناعية", "AT DAY HIGH": "عند أعلى سعر اليوم", "AT DAY LOW": "عند أدنى سعر اليوم", "At day low": "عند أدنى سعر اليوم", "Auctions": "المزادات", "Auto-trade ƒx strategy": "تداول آلي لاستراتيجية ƒx", "AUTOMATION": "الأتمتة", "Available to trade, margin used and limit": "المتاح للتداول والهامش المستخدم والحد", "Bank Aljazira": "بنك الجزيرة", "Banks": "البنوك", "Basket & program orders": "أوامر السلة والبرامج", "BAWAN": "بوان", "Bid": "الطلب", "BID": "الطلب", "Bid Qty": "كمية الطلب", "BID ·": "الطلب ·", "Billiards": "البلياردو", "BJAZ": "الجزيرة", "Blocks new orders after a set loss": "يمنع الأوامر الجديدة بعد خسارة محددة", "Bond": "سند", "Bracket: entry + TP + SL": "أمر مركّب: دخول + جني الأرباح + وقف الخسارة", "BRIGHT": "فاتح", "BUY": "شراء", "Buy": "شراء", "Buy at this offer": "شراء بسعر هذا العرض", "Buy one symbol and sell another together": "شراء رمز وبيع آخر معاً", "BUY {0}": "شراء {0}", "BUY {0} · {1} @ {2}": "شراء {0} · {1} @ {2}", "Buy · F1": "شراء · F1", "BUYING POWER": "القوة الشرائية", "Buying power & margin": "القوة الشرائية والهامش", "Buying power · DEMO": "القوة الشرائية · تجريبي", "CANCEL ALL ORDERS  Ctrl+Shift+X": "إلغاء جميع الأوامر  Ctrl+Shift+X", "Cancel order": "إلغاء الأمر", "Cancel the selected order": "إلغاء الأمر المحدد", "Capital Goods": "السلع الرأسمالية", "CASH FLOW": "التدفق النقدي", "Cash flow": "التدفق النقدي", "Cash flow & pressure": "التدفق النقدي والضغط", "Cash Flow Detail Quote": "عرض السعر التفصيلي للتدفق النقدي", "Cash In T/O": "قيمة السيولة الداخلة", "Cash In Vol": "كمية السيولة الداخلة", "Cash Map": "خريطة السيولة", "CASH MAP": "خريطة السيولة", "CASH MAP %": "خريطة السيولة %", "Cash Map %": "خريطة السيولة %", "CASH MAP%": "خريطة السيولة%", "Cash statement": "كشف النقد", "Cash, holdings value, pending settlement": "النقد، قيمة الأسهم المملوكة، التسوية المعلقة", "Change": "التغير", "Change password": "تغيير كلمة المرور", "Change price or quantity": "تغيير السعر أو الكمية", "CHARTS & ANALYSIS": "الرسوم البيانية والتحليل", "Checks against limits before sending": "التحقق من الحدود قبل الإرسال", "Chg": "التغير", "CHG": "التغير", "Classic chart": "الرسم البياني الكلاسيكي", "Clear": "مسح", "Click a price level to pre-fill the ticket": "انقر على مستوى سعري لتعبئة التذكرة مسبقاً", "CLICK AGAIN TO CONFIRM": "انقر مرة أخرى للتأكيد", "Clipboard": "الحافظة", "Close": "إغلاق", "CLOSE": "الإغلاق", "Close / flatten positions": "إغلاق / تصفية المراكز", "CLOSE ALL": "إغلاق الكل", "Close Ask PRO AI": "إغلاق اسأل PRO AI", "Close Market Watch": "إغلاق مراقبة السوق", "Close menu": "إغلاق القائمة", "Close quick quote": "إغلاق السعر السريع", "Closed Fund": "صندوق مغلق", "Colors": "الألوان", "COLUMN GROUPS": "مجموعات الأعمدة", "COLUMNS": "الأعمدة", "Columns…": "الأعمدة…", "Comma": "فاصلة", "Comma-separated": "مفصولة بفواصل", "Compact rows": "صفوف مضغوطة", "Company profile": "ملف الشركة", "Compare with": "مقارنة مع", "Compare with sector peers": "مقارنة مع نظراء القطاع", "Compliance status and purification amount per symbol": "حالة التوافق مع الشريعة ومبلغ التطهير لكل رمز", "CONNECTION": "الاتصال", "Connection": "الاتصال", "Consumer Durables & Apparel": "السلع طويلة الأجل", "CONTEXT": "السياق", "COPY": "نسخ", "Copy": "نسخ", "COPY FORMULAS · PASTE IN A1": "نسخ المعادلات · الصق في A1", "Copy symbol · Ctrl+C": "نسخ الرمز · Ctrl+C", "Corporate actions & dividends": "إجراءات الشركات وتوزيعات الأرباح", "Current view": "العرض الحالي", "Current view · {0}": "العرض الحالي · {0}", "Customize menu": "تخصيص القائمة", "Daily loss limit": "حد الخسارة اليومي", "Daily, monthly and yearly": "يومي وشهري وسنوي", "DARK": "داكن", "DARK / BRIGHT": "داكن / فاتح", "DATA {0}-Oct-{1}": "البيانات {0}-أكتوبر-{1}", "DATA {0}-Oct-{1} {2}": "البيانات {0}-أكتوبر-{1} {2}", "DATA {0}-Oct-{1} · {2}": "البيانات {0}-أكتوبر-{1} · {2}", "Day": "يوم", "Day high / low and symbol markers": "أعلى / أدنى سعر اليوم وعلامات الرمز", "DAY RANGE": "نطاق اليوم", "Debt instruments market": "سوق أدوات الدين", "Default quantity, validity and order type": "الكمية والصلاحية ونوع الأمر الافتراضية", "Default sort": "الترتيب الافتراضي", "Delimiter": "الفاصل", "Deposit · withdraw": "إيداع · سحب", "DEPTH": "العمق", "DEPTH BY ORDER": "العمق حسب الأوامر", "Depth by Order": "العمق حسب الأوامر", "Depth by order": "العمق حسب الأوامر", "Depth by Order · {0}": "العمق حسب الأوامر · {0}", "Depth by Price": "العمق حسب السعر", "DEPTH BY PRICE": "العمق حسب السعر", "Depth by price": "العمق حسب السعر", "Depth by Price · {0}": "العمق حسب السعر · {0}", "Description": "الوصف", "Detach window": "فصل النافذة", "DETAIL QUOTE": "عرض السعر التفصيلي", "Detail Quote": "عرض السعر التفصيلي", "Detail quote": "عرض السعر التفصيلي", "Detail Quote · {0}": "عرض السعر التفصيلي · {0}", "Dismiss": "تجاهل", "Display": "العرض", "Dividends & entitlements": "توزيعات الأرباح والاستحقاقات", "Docked bar: symbol, quantity, buy / sell in one click": "شريط مثبت: الرمز والكمية والشراء / البيع بنقرة واحدة", "Done": "تم", "DOWNLOAD LINKED WORKBOOK .XLSX": "تنزيل المصنف المرتبط .XLSX", "Drag entry, stop and target lines on the chart": "اسحب خطوط الدخول والوقف والهدف على الرسم البياني", "Equity": "أسهم", "Estimated zakat on the portfolio": "الزكاة التقديرية على المحفظة", "ETF": "صندوق متداول", "ETFs & REITs": "الصناديق المتداولة وصناديق الريت", "Every change with time stamps": "كل تغيير مع الطوابع الزمنية", "Excel add-in: not detected (prototype)": "وظيفة Excel الإضافية: غير مكتشفة (نموذج أولي)", "EXCEL LINK": "ربط مع Excel", "Excel workbook": "مصنف Excel", "Exchange-native order types": "أنواع الأوامر الأصلية في السوق", "Exchange-traded funds and real estate funds": "صناديق المؤشرات المتداولة وصناديق الاستثمار العقاري", "Execute only if at least this much fills": "التنفيذ فقط إذا نُفذت هذه الكمية على الأقل", "Executions / trade blotter": "التنفيذات / سجل التداول", "Exercise or trade rights": "ممارسة الحقوق أو تداولها", "Exit": "خروج", "Explorer": "المستكشف", "EXPORT": "تصدير", "Export & Excel": "التصدير و Excel", "Export and link to Excel": "التصدير والربط مع Excel", "Export layout…": "تصدير التخطيط…", "Export list to Excel": "تصدير القائمة إلى Excel", "Export this window (Excel, CSV, PDF…)": "تصدير هذه النافذة (Excel، CSV، PDF…)", "Export trades to Excel": "تصدير الصفقات إلى Excel", "FAK": "نفّذ وألغِ الباقي", "Fat-finger protection": "الحماية من أخطاء الإدخال", "FIELDS": "الحقول", "FILE": "ملف", "File name": "اسم الملف", "Fill notifications": "إشعارات التنفيذ", "Fill-and-kill and fill-or-kill": "نفّذ وألغِ الباقي، ونفّذ بالكامل أو ألغِ", "Fills of the day with average price": "تنفيذات اليوم مع متوسط السعر", "Filter symbols": "تصفية الرموز", "Financial Services": "الخدمات المالية", "Financial statements": "القوائم المالية", "Find a trading feature": "ابحث عن ميزة تداول", "Find a trading feature…  e.g. bracket, IPO, zakat": "ابحث عن ميزة تداول…  مثل الأمر المركّب، الاكتتاب، الزكاة", "Flags": "العلامات", "Flash on price change": "وميض عند تغير السعر", "floating window": "نافذة عائمة", "FOK": "نفّذ بالكامل أو ألغِ", "Font size": "حجم الخط", "For Python, Power BI, scripts and web apps.": "لـ Python و Power BI والنصوص البرمجية وتطبيقات الويب.", "For systems that import XML.": "للأنظمة التي تستورد XML.", "FORMULA": "معادلة", "Formula builder": "منشئ المعادلات", "Full Quote": "عرض السعر الكامل", "Future": "عقد مستقبلي", "Futures": "العقود المستقبلية", "Futures & options": "العقود المستقبلية وعقود الخيارات", "GAINERS": "الأكثر ارتفاعاً", "General": "عام", "GRID": "شبكة", "GTC": "ساري حتى الإلغاء", "GTD": "ساري حتى تاريخ", "Header row": "صف العناوين", "HEAT MAP": "خريطة حرارية", "Hide symbol from list": "إخفاء الرمز من القائمة", "High": "الأعلى", "HIGH": "الأعلى", "Hotkey trading": "التداول بمفاتيح الاختصار", "How is the market today?": "كيف حال السوق اليوم؟", "How long the order stays in the book": "مدة بقاء الأمر في السجل", "Iceberg (disclosed quantity)": "أمر جبل الجليد (الكمية المعلنة)", "If-touched / conditional": "عند الملامسة / مشروط", "Import layout…": "استيراد التخطيط…", "IN EXCEL": "في Excel", "IN MY WATCH": "في قائمتي", "Index": "المؤشر", "Index futures and single stock options": "العقود المستقبلية للمؤشرات وعقود خيارات الأسهم الفردية", "Index membership": "العضوية في المؤشرات", "Insider trades": "صفقات المطلعين", "Intraday Liquidity by Time": "السيولة خلال اليوم حسب الوقت", "Intraday · {0} min": "خلال اليوم · {0} دقيقة", "IPO subscriptions": "الاكتتابات العامة", "JSON array": "مصفوفة JSON", "Key levels (pivots, VWAP)": "المستويات الرئيسية (نقاط الارتكاز، VWAP)", "Keyboard shortcuts for buy / sell / cancel": "اختصارات لوحة المفاتيح للشراء / البيع / الإلغاء", "Language": "اللغة", "Large rows": "صفوف كبيرة", "Large text": "نص كبير", "Last": "آخر سعر", "LAST": "آخر سعر", "Last qty": "آخر كمية", "Last trade": "آخر صفقة", "Last traded": "آخر تداول", "Layout": "التخطيط", "LICENSE TILL {0}-DEC-{1}": "الترخيص حتى {0}-ديسمبر-{1}", "Limit": "محدد السعر", "Limit · Market": "محدد السعر · سعر السوق", "LINK TO EXCEL (LIVE)": "ربط مع Excel (مباشر)", "Link to Market Watch selection": "ربط مع تحديد مراقبة السوق", "Link to other views": "ربط مع العروض الأخرى", "LINK TYPE": "نوع الربط", "Link window group": "ربط مجموعة النوافذ", "Linked to Market Watch selection · click to unlink": "مرتبط بتحديد مراقبة السوق · انقر لإلغاء الربط", "LIVE": "مباشر", "Live link to Excel": "ربط مباشر مع Excel", "Live vs backtest results of automated strategies": "النتائج الفعلية مقابل نتائج الاختبار التاريخي للاستراتيجيات الآلية", "Lock layout": "قفل التخطيط", "Lock trading after idle time": "قفل التداول بعد فترة خمول", "LOG OUT": "تسجيل الخروج", "Log out": "تسجيل الخروج", "LOSERS": "الأكثر انخفاضاً", "Low": "الأدنى", "LOW": "الأدنى", "Low to high of the day. Marker = last, thin line = previous close": "من أدنى إلى أعلى سعر اليوم. العلامة = آخر سعر، الخط الرفيع = الإغلاق السابق", "MAADEN": "معادن", "Main Market": "السوق الرئيسية", "Major shareholders": "كبار المساهمين", "Many symbols in one submission, import from Excel": "رموز متعددة في إرسال واحد، مع الاستيراد من Excel", "MARKER = LAST · LINE = PREV CLOSE": "العلامة = آخر سعر · الخط = الإغلاق السابق", "Market": "السوق", "Market or limit exit of one or all positions": "الخروج بسعر السوق أو بسعر محدد من مركز واحد أو جميع المراكز", "Market Watch": "مراقبة السوق", "Market Watch. Arrow keys move between symbols, Enter opens the quick quote, Escape closes it.": "مراقبة السوق. مفاتيح الأسهم للتنقل بين الرموز، و Enter لفتح السعر السريع، و Escape لإغلاقه.", "Materials": "المواد الأساسية", "Max order value, max position per symbol": "الحد الأقصى لقيمة الأمر والحد الأقصى للمركز لكل رمز", "Maximize": "تكبير", "Maximize / restore": "تكبير / استعادة", "Maximize Market Watch": "تكبير مراقبة السوق", "Menu map": "خريطة القوائم", "MEPCO": "ميبكو", "Min – Max": "الأدنى – الأعلى", "Minimize": "تصغير", "Minimize to the window bar": "تصغير إلى شريط النوافذ", "Minimum fill quantity": "الحد الأدنى لكمية التنفيذ", "MODE": "الوضع", "MORE": "المزيد", "MORE ORDER TYPES": "أنواع أوامر أخرى", "MORE ▾": "المزيد ▾", "Move shares or cash between your portfolios": "نقل الأسهم أو النقد بين محافظك", "Movements and settlement (T+{0})": "الحركات والتسوية (T+{0})", "Multi-portfolio view": "عرض المحافظ المتعددة", "Mutual funds": "صناديق الاستثمار", "My profile & account": "ملفي الشخصي وحسابي", "My Watch": "قائمتي", "My Watch · {0}": "قائمتي · {0}", "Name": "الاسم", "NET CASH": "صافي السيولة", "Net Cash": "صافي السيولة", "NET CASH%": "% صافي السيولة", "NET INFLOW": "صافي التدفق الداخل", "NET OUTFLOW": "صافي التدفق الخارج", "NEW": "جديد", "New watch list": "قائمة مراقبة جديدة", "New workspace": "مساحة عمل جديدة", "News": "الأخبار", "News & Announcements": "الأخبار والإعلانات", "NEWS & COMPANY": "الأخبار والشركة", "NO TRADES": "لا توجد صفقات", "Nomu-Parallel": "نمو - الموازية", "not in PRO {0}": "غير متوفر في PRO {0}", "Notifications": "الإشعارات", "Numbers as numbers (not text)": "الأرقام كأرقام (وليس كنص)", "Offer": "العرض", "OFFER": "العرض", "Offer Qty": "كمية العرض", "OFFER ·": "العرض ·", "Offline AI": "ذكاء اصطناعي دون اتصال", "Offline assistant: answers are built from the numbers on this screen. Open Smart Ticker inside Claude for full Claude answers.": "مساعد دون اتصال: الإجابات مبنية على الأرقام في هذه الشاشة. افتح Smart Ticker داخل Claude للحصول على إجابات Claude الكاملة.", "One-cancels-other and one-triggers-other": "أمر يلغي الآخر وأمر يُفعّل الآخر", "Only {0}-month and YTD are in the PRO {1} screenshot; other periods need history data.": "تتوفر فترتا {0} شهر ومنذ بداية العام فقط في لقطة شاشة PRO {1}؛ الفترات الأخرى تحتاج إلى بيانات تاريخية.", "OPEN": "الافتتاح", "Open": "فتح", "OPEN / PREV": "الافتتاح / السابق", "OPEN FOR": "مفتوح لمدة", "Open IPOs, subscribe and track allocation": "الاكتتابات المفتوحة، الاكتتاب ومتابعة التخصيص", "Open orders for {0}": "الأوامر القائمة لـ {0}", "Open workspace…": "فتح مساحة عمل…", "Opening & closing auction": "مزاد الافتتاح والإغلاق", "Opens in Excel, Numbers, Google Sheets. Numbers stay numbers.": "يُفتح في Excel وNumbers وGoogle Sheets. تبقى الأرقام أرقامًا.", "Opens the print dialog — choose \"Save as PDF\".": "يفتح نافذة الطباعة — اختر \"حفظ بصيغة PDF\".", "Options": "عقود الخيارات", "Order & position limits": "حدود الأوامر والمراكز", "ORDER BOOK": "سجل الأوامر", "Order book": "سجل الأوامر", "Order confirmations": "تأكيدات الأوامر", "ORDER ENTRY": "إدخال الأوامر", "Order from Depth by Price": "أمر من العمق حسب السعر", "Order history & audit trail": "سجل الأوامر ومسار التدقيق", "ORDER MANAGEMENT": "إدارة الأوامر", "Order templates": "قوالب الأوامر", "ORDER TICKET": "تذكرة الأمر", "Order Ticket": "تذكرة الأمر", "Order ticket on the selected symbol at the best bid": "تذكرة أمر للرمز المحدد بأفضل سعر طلب", "Order ticket on the selected symbol at the best offer": "تذكرة أمر للرمز المحدد بأفضل سعر عرض", "Order Ticket · {0}": "تذكرة الأمر · {0}", "ORDER TYPE": "نوع الأمر", "ORDER TYPES": "أنواع الأوامر", "Order value": "قيمة الأمر", "Order-by-order depth is not in the sample data for {0}. Sample available: {1} Takween (enter {2} in the title bar).": "العمق حسب الأوامر غير متوفر في البيانات النموذجية لـ {0}. العينة المتاحة: {1} تكوين (أدخل {2} في شريط العنوان).", "Orders for the opening and closing auctions": "أوامر لمزادي الافتتاح والإغلاق", "ORDERS, LISTS & ALERTS": "الأوامر والقوائم والتنبيهات", "Original order": "الأمر الأصلي", "Pair trade": "تداول الأزواج", "PAPER": "افتراضي", "Paper trading (simulator)": "التداول الافتراضي (محاكاة)", "PAPER TRADING · orders are simulated against live prices, nothing is sent to the exchange": "التداول الافتراضي · تتم محاكاة الأوامر على الأسعار الحية، ولا يُرسل شيء إلى السوق", "PAPER-{0}": "افتراضي-{0}", "PERFORMANCE": "الأداء", "Performance report": "تقرير الأداء", "Pipe": "خط عمودي (|)", "Plain text, tab between columns.": "نص عادي، مسافة جدولة بين الأعمدة.", "Pop out": "فصل النافذة", "Pop-up, sound and mobile push on fills": "نافذة منبثقة وصوت وإشعار للجوال عند التنفيذ", "PORTFOLIO": "المحفظة", "Portfolio analytics": "تحليلات المحفظة", "PORTFOLIO VALUE": "قيمة المحفظة", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "Positions & holdings": "المراكز والأسهم المملوكة", "Practise with live prices and virtual cash": "تدرّب بأسعار حية ونقد افتراضي", "Pre-trade risk checks": "فحوصات المخاطر قبل التداول", "Prev": "السابق", "PREV": "السابق", "Prev Close": "الإغلاق السابق", "Prev. close": "الإغلاق السابق", "PRICE": "السعر", "Price": "السعر", "Price down one tick": "خفض السعر وحدة تغير واحدة", "Price ladder (DOM)": "سلم الأسعار (DOM)", "Price up one tick": "رفع السعر وحدة تغير واحدة", "Print": "طباعة", "Print / PDF": "طباعة / PDF", "Pro Chart": "الرسم البياني المتقدم", "PRO CHART": "الرسم البياني المتقدم", "Profile": "الملف الشخصي", "PROTOTYPE · ORDERS ARE NOT SENT ·": "نموذج أولي · لا يتم إرسال الأوامر ·", "QTY": "الكمية", "Qty": "الكمية", "QUANTITY": "الكمية", "Quantity, average cost, market value": "الكمية، متوسط التكلفة، القيمة السوقية", "Quick trade bar": "شريط التداول السريع", "Quote": "الأسعار", "QUOTE": "الأسعار", "Quote, depth top, cash flow, sector peers and market breadth · TDWL {0}-Oct {1}": "السعر، أعلى العمق، التدفق النقدي، نظراء القطاع واتساع السوق · TDWL {0}-أكتوبر {1}", "QUOTES & DEPTH": "الأسعار والعمق", "RANGE": "النطاق", "RANGE %": "% النطاق", "Range %": "% النطاق", "Range bars": "أعمدة النطاق", "Real time": "لحظي", "Realised & unrealised P&L": "الربح والخسارة المحققة وغير المحققة", "Received and expected cash dividends and bonus shares": "توزيعات الأرباح النقدية المستلمة والمتوقعة وأسهم المنحة", "RECENT": "الأخيرة", "Relax zone · games": "منطقة الاسترخاء · ألعاب", "Remove from My Watch": "إزالة من قائمتي", "REPORTS & COMPLIANCE": "التقارير والالتزام", "Reset": "إعادة ضبط", "Reset layout": "إعادة ضبط التخطيط", "Reset sort order": "إعادة ضبط الترتيب", "Resize": "تغيير الحجم", "RESULTS · {0}": "النتائج · {0}", "Return vs TASI, by period": "العائد مقابل TASI حسب الفترة", "RIGHT NUMBER = AVERAGE % CHANGE": "الرقم الأيمن = متوسط نسبة التغير", "Rights issue subscription": "الاكتتاب في حقوق الأولوية", "RISK & CONTROLS": "المخاطر والضوابط", "Rng%": "% النطاق", "Rng% Map": "خريطة % النطاق", "Row density": "كثافة الصفوف", "ROWS": "الصفوف", "Run a Formula Builder strategy live, with approval or fully automatic": "تشغيل استراتيجية من منشئ المعادلات مباشرة، بموافقة أو بشكل آلي بالكامل", "SAMPLE DATA HAS ONLY THE BEST LEVEL FOR {0} · FULL DEPTH SAMPLE: {1}": "البيانات النموذجية تحتوي على أفضل مستوى فقط لـ {0} · عينة العمق الكامل: {1}", "Saudi Investment Bank": "البنك السعودي للاستثمار", "Saudi Tadawul Group": "مجموعة تداول السعودية", "Save workspace": "حفظ مساحة العمل", "Save workspace as…": "حفظ مساحة العمل باسم…", "Saved quantity, validity and type combinations": "تركيبات محفوظة للكمية والصلاحية والنوع", "Saved STS_Excel_Link_{0}-{1}-{2}.xlsx — open it with Smart Ticker running": "تم حفظ STS_Excel_Link_{0}-{1}-{2}.xlsx — افتحه أثناء تشغيل Smart Ticker", "Scale in / scale out": "الدخول / الخروج التدريجي", "Scheduled orders": "الأوامر المجدولة", "Search actions…  e.g. depth, news, chart": "ابحث في الإجراءات…  مثل العمق، الأخبار، الرسم البياني", "Sector peers": "نظراء القطاع", "Sector weights, concentration, beta vs TASI": "أوزان القطاعات، التركّز، بيتا مقابل TASI", "SELECTED": "المحدد", "Selected symbol": "الرمز المحدد", "Selected · {0}": "المحدد · {0}", "SELL": "بيع", "Sell": "بيع", "Sell at this bid": "بيع عند هذا الطلب", "SELL {0}": "بيع {0}", "SELL {0} · {1} @ {2}": "بيع {0} · {1} @ {2}", "Sell · F2": "بيع · F2", "Semicolon": "فاصلة منقوطة", "SEND": "إرسال", "Send at a set time, e.g. at the open": "إرسال في وقت محدد، مثل عند الافتتاح", "Send when price, volume or an indicator condition is met": "إرسال عند تحقق شرط السعر أو الكمية أو مؤشر فني", "SESSION": "الجلسة", "Session": "الجلسة", "Set price alert": "ضبط تنبيه سعري", "Set price alert…": "ضبط تنبيه سعري…", "Several orders at stepped prices": "عدة أوامر بأسعار متدرجة", "Sharia & purification": "الشريعة والتطهير", "Show only part of the quantity in the book": "إظهار جزء فقط من الكمية في سجل الأوامر", "SHOWN": "المعروض", "Side": "الاتجاه", "Small text": "نص صغير", "SMART EXECUTION": "التنفيذ الذكي", "Smart Ticker desktop streams prices into Excel. Cells hold formulas that update while Smart Ticker is running and logged in — build your own sheets, models and charts on live TDWL data.": "يبث تطبيق Smart Ticker لسطح المكتب الأسعار إلى Excel. تحتوي الخلايا على معادلات تتحدث أثناء تشغيل Smart Ticker وتسجيل الدخول — أنشئ جداولك ونماذجك ورسومك البيانية الخاصة على بيانات TDWL الحية.", "Smart Ticker · license till {0}-{1}-{2} ·": "Smart Ticker · الترخيص حتى {0}-{1}-{2} ·", "Snap quote": "لمحة سعرية", "SNB": "الأهلي", "SORT": "الترتيب", "Split large orders over time or volume": "تقسيم الأوامر الكبيرة حسب الوقت أو الكمية", "Splits": "التجزئة", "Sprd%": "% الفارق", "SPREAD": "الفارق", "SPREAD %": "% الفارق", "Spread %": "% الفارق", "Spread as % of the bid": "الفارق كنسبة من الطلب", "Standard rows": "صفوف عادية", "Standard text": "نص عادي", "Statements & contract notes": "الكشوفات وإشعارات التنفيذ", "STOP": "وقف", "Stop that follows the price up": "وقف يتبع ارتفاع السعر", "Stop · Stop-limit": "وقف · وقف محدد", "Stop-limit": "وقف محدد", "Strategy performance": "أداء الاستراتيجية", "Studies library": "مكتبة المؤشرات", "Styled table you can open in a browser or paste into email.": "جدول منسق يمكنك فتحه في المتصفح أو لصقه في البريد الإلكتروني.", "Subscribe and redeem": "الاشتراك والاسترداد", "Subscription & renewal": "الاشتراك والتجديد", "SUBSCRIPTIONS & PRODUCTS": "الاشتراكات والمنتجات", "Sukuk & Bonds": "الصكوك والسندات", "Sukuk & bonds": "الصكوك والسندات", "Summarize today": "لخّص اليوم", "Switch account without logging out": "تبديل الحساب دون تسجيل الخروج", "Switch broker / account": "تبديل الوسيط / الحساب", "Sym": "الرمز", "Symbol": "الرمز", "Symbol (type and press Enter)": "الرمز (اكتب واضغط Enter)", "SYMBOL / NAME": "الرمز / الاسم", "SYMBOL ▲": "الرمز ▲", "Symbol, view or command": "رمز أو عرض أو أمر", "SYMBOLS": "الرموز", "Tab-separated": "مفصول بمسافة جدولة", "Tab-separated; paste straight into Excel cells.": "مفصول بمسافة جدولة؛ الصق مباشرة في خلايا Excel.", "TADAWUL GROUP": "مجموعة تداول", "TAKWEEN": "تكوين", "Takween Advanced Industries": "تكوين المتطورة للصناعات", "TASI SECTORS": "قطاعات TASI", "TDWL · MAIN MARKET": "TDWL · السوق الرئيسية", "TEXT": "النص", "THEME": "المظهر", "Theme": "المظهر", "Theoretical": "السعر النظري", "Three linked orders in one ticket": "ثلاثة أوامر مرتبطة في تذكرة واحدة", "TICK": "وحدة التغير", "Tick": "وحدة التغير", "TICK {0}": "وحدة التغير {0}", "TILE": "المربع", "TILE SIZE = TURNOVER · COLOR = % CHANGE": "حجم المربع = القيمة · اللون = نسبة التغير", "TIME": "الوقت", "Time": "الوقت", "TIME & SALES": "سجل الصفقات", "TIME AND SALES": "سجل الصفقات", "Time and Sales": "سجل الصفقات", "Time and Sales · {0}": "سجل الصفقات · {0}", "Today and since purchase, per symbol": "اليوم ومنذ الشراء، لكل رمز", "Today Range": "نطاق اليوم", "TODAY'S P&L": "الربح والخسارة اليوم", "TOTAL": "الإجمالي", "TOTAL ·": "الإجمالي ·", "TOTALS INCLUDE LEVELS BEYOND THE {0} SHOWN": "الإجماليات تشمل مستويات تتجاوز الـ {0} المعروضة", "Trade from Pro Chart": "التداول من الرسم البياني المتقدم", "Trade menu": "قائمة التداول", "Trade-by-trade history is not in the sample data for {0}. Sample available: {1} Saudi Investment Bank (enter {2} in the title bar).": "سجل الصفقات التفصيلي غير متوفر في البيانات النموذجية لـ {0}. العينة المتاحة: {1} البنك السعودي للاستثمار (أدخل {2} في شريط العنوان).", "TRADES": "الصفقات", "Trades": "الصفقات", "Trades and holdings for your own records": "الصفقات والأسهم المملوكة لسجلاتك الخاصة", "Trading": "التداول", "TRADING LAYOUT": "تخطيط التداول", "Trading Monitor": "مراقب التداول", "Trading PIN & {0}-step login": "رمز التداول وتسجيل الدخول بـ {0} خطوات", "Trading preferences": "تفضيلات التداول", "TRADING SETTINGS": "إعدادات التداول", "Trailing stop": "وقف متحرك", "Trailing stop (SAR or %)": "وقف متحرك (ريال أو %)", "Transfer between portfolios": "التحويل بين المحافظ", "Transfer to and from the bank account": "التحويل من وإلى الحساب البنكي", "Triggered by last price, held by the platform": "يُفعّل بآخر سعر، ويُحتفظ به في المنصة", "Trust": "صناديق ريت", "TURNOVER": "القيمة", "Turnover": "القيمة", "Type a symbol and press Enter": "اكتب رمزاً ثم اضغط Enter", "UNDO": "تراجع", "UNLOCKED {0}": "مفتوح {0}", "UPDATE": "تحديث", "Use bid price": "استخدام سعر الطلب", "Use offer price": "استخدام سعر العرض", "User menu": "قائمة المستخدم", "User profile": "الملف الشخصي للمستخدم", "UTF-{0} with BOM (Excel, Arabic)": "UTF-{0} مع BOM (Excel، العربية)", "VALIDITY": "الصلاحية", "Validity: Day · GTD · GTC": "الصلاحية: يوم · ساري حتى تاريخ · ساري حتى الإلغاء", "Validity: FAK · FOK": "الصلاحية: FAK · FOK", "Vertical depth ladder: click to place, drag to amend": "سلم العمق العمودي: انقر للإدخال، واسحب للتعديل", "VIEW": "العرض", "Visible column groups": "مجموعات الأعمدة الظاهرة", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "Warns on price or quantity far from the market": "ينبّه عند سعر أو كمية بعيدة عن السوق", "WATCH": "المراقبة", "Web table": "جدول ويب", "What does the cash flow say?": "ماذا يقول التدفق النقدي؟", "Which orders ask before sending": "الأوامر التي تطلب التأكيد قبل الإرسال", "Why did it move?": "لماذا تحرك؟", "WINDOWS": "النوافذ", "With my ƒx formulas": "مع معادلات ƒx الخاصة بي", "WORKING ORDERS": "الأوامر القائمة", "Workspace": "مساحة العمل", "WORKSPACE {0}": "مساحة العمل {0}", "Workspace {0}": "مساحة العمل {0}", "XML rows": "صفوف XML", "YTD": "منذ بداية العام", "YTD%": "% منذ بداية العام", "Zakat calculator": "حاسبة الزكاة", "{0} AM": "{0} ص", "{0} COLS": "{0} أعمدة", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} hidden from this list": "{0} مخفية من هذه القائمة", "{0} matches": "{0} نتيجة", "{0} month": "{0} شهر", "{0} month · daily": "{0} شهر · يومي", "{0} months": "{0} أشهر", "{0} months · daily": "{0} أشهر · يومي", "{0} of {1} trades shown": "عرض {0} من {1} صفقة", "{0} rows": "{0} صف", "{0} rows as filtered and sorted": "{0} صف حسب التصفية والترتيب", "{0} rows × {1} columns · showing first {2} · data {3}-{4}-{5}": "{0} صف × {1} عمود · عرض أول {2} · البيانات {3}-{4}-{5}", "{0} SNB · {1} ({2})": "{0} الأهلي · {1} ({2})", "{0} trading features · hover an item for details": "{0} ميزة تداول · مرّر المؤشر على عنصر لعرض التفاصيل", "{0} week": "{0} أسبوع", "{0} year": "{0} سنة", "{0} year · weekly": "{0} سنة · أسبوعي", "{0} · FORMAT": "{0} · الصيغة", "{0} · PREVIEW": "{0} · معاينة", "{0} · WHAT TO EXPORT": "{0} · ما الذي تريد تصديره", "{0} · {1} ORD · {2}": "{0} · {1} أمر · {2}", "↑↓ MOVE · ENTER QUOTE · RIGHT-CLICK MENU · DRAG WINDOW TITLES · CLICK DEPTH PRICES TO TRADE": "↑↓ تنقل · ENTER الأسعار · زر الفأرة الأيمن القائمة · اسحب عناوين النوافذ · انقر أسعار العمق للتداول", "★ MY WATCH": "★ قائمتي", "✦ ASK AI": "✦ اسأل الذكاء الاصطناعي", "✦ Thinking…": "✦ جارٍ التفكير…", "🔒 Trading PIN ·": "🔒 رمز التداول ·", "Ask AI": "اسأل الذكاء الاصطناعي", "Banks {0}": "البنوك {0}", "Best bid": "أفضل طلب", "Best offer": "أفضل عرض", "CASH": "النقد", "Cash": "النقد", "CASH FLOW ▼": "التدفق النقدي ▼", "Cash map %": "خريطة السيولة %", "Connecting…": "جارٍ الاتصال…", "DAY %": "اليوم %", "DAY % ▼": "اليوم % ▼", "Day high": "أعلى سعر اليوم", "Day range %": "نطاق اليوم %", "Formula": "معادلة", "LAST ▼": "آخر سعر ▼", "MARKET WATCH": "مراقبة السوق", "NAME": "الاسم", "NOW": "الآن", "Offline assistant": "المساعد دون اتصال", "QTY ▼": "الكمية ▼", "SYMBOL": "الرمز", "SYMBOL ▼": "الرمز ▼", "Top {0} holdings": "أكبر {0} أسهم", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sectors": "{0} قطاعات", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "✦ CREATE": "✦ إنشاء", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "% CHG ▼": "نسبة التغير ▼", "ANY": "الكل", "Best bid {0} · best offer {1}": "أفضل طلب {0} · أفضل عرض {1}", "Buy {0}": "شراء {0}", "CHG ▼": "التغير ▼", "Consumer Durables": "السلع طويلة الأجل", "MOVE": "الحركة", "PRESETS": "إعدادات مسبقة", "PREV CLOSE": "الإغلاق السابق", "RESET ·": "إعادة ضبط ·", "SECTOR": "القطاع", "Sell {0}": "بيع {0}", "Snapshot": "لقطة", "STATUS": "الحالة", "Symbol or name": "الرمز أو الاسم", "{0} of {1} symbols": "{0} من {1} رمز", "+ Compare": "+ مقارنة", "Alert": "تنبيه", "Arrow": "سهم", "AUTO": "تلقائي", "Chart": "الرسم البياني", "DATA": "البيانات", "Dot": "نقطة", "EMA {0} close": "EMA {0} الإغلاق", "Explain the {0} OCT candle": "اشرح شمعة {0} أكتوبر", "Explain the {0} SEP candle": "اشرح شمعة {0} سبتمبر", "Flag": "العلم", "Line": "خط", "LOG": "لوغاريتمي", "Range": "النطاق", "Support {0}–{1}": "الدعم {0}–{1}", "TOOL": "الأداة", "yes": "نعم", "{0} close": "إغلاق {0}", "✦ Ask AI": "✦ اسأل الذكاء الاصطناعي", "About Smart Ticker": "حول Smart Ticker", "Add to watch list ▸": "إضافة إلى قائمة المراقبة ▸", "Alert history": "سجل التنبيهات", "Alerts": "التنبيهات", "Analysis": "التحليل", "Charts": "الرسوم البيانية", "Compare symbols": "مقارنة الرموز", "Compare with ▸": "مقارنة مع ▸", "Contact support": "تواصل مع الدعم", "Copy grid": "نسخ الجدول", "Corporate actions": "إجراءات الشركات", "Futures Market": "سوق العقود المستقبلية", "Heat map": "الخريطة الحرارية", "Help": "المساعدة", "Import symbols…": "استيراد الرموز…", "Indices": "المؤشرات", "Information": "المعلومات", "Keyboard shortcuts": "اختصارات لوحة المفاتيح", "Link window group ▸": "ربط مجموعة النوافذ ▸", "Lists": "القوائم", "Market calendar": "تقويم السوق", "Market summary": "ملخص السوق", "Markets": "الأسواق", "Nomu-Parallel Market": "نمو - السوق الموازية", "Option Market": "سوق عقود الخيارات", "Overview": "نظرة عامة", "Performance": "الأداء", "Price alerts": "تنبيهات الأسعار", "Screener": "الماسح", "Search actions…": "البحث في الإجراءات…", "Sectors": "القطاعات", "Send feedback": "إرسال ملاحظات", "Sukuk & Bonds Market": "سوق الصكوك والسندات", "Support": "الدعم", "Technical scans": "المسح الفني", "Top movers": "الأكثر تحركاً", "type": "اكتب", "User guide": "دليل المستخدم", "What is new in Smart Ticker": "ما الجديد في Smart Ticker", "bars": "شموع", "Cash In Turnover": "قيمة السيولة الداخلة", "Cash In Volume": "كمية السيولة الداخلة", "Columns": "الأعمدة", "Compare": "مقارنة", "daily": "يومي", "Note": "ملاحظة", "Path": "مسار", "running": "قيد التشغيل", "session": "الجلسة", "Text": "نص", "{0} lines": "{0} خطوط", "+ Add": "+ إضافة", "+ New ▾": "+ جديد ▾", "Actions ▾": "الإجراءات ▾", "Auto-detect": "اكتشاف تلقائي", "Delete": "حذف", "Fast": "سريع", "FROM": "من", "IND": "مؤشر", "Indicator": "مؤشر فني", "Len {0} · {1} alerts": "Len {0} · {1} تنبيهات", "Level": "المستوى", "Line {0}": "الخط {0}", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "PREVIEW": "معاينة", "Price ▾": "السعر ▾", "Redo": "إعادة", "RESULTS": "النتائج", "Rules": "القواعد", "Save": "حفظ", "Saved": "تم الحفظ", "Scan": "مسح", "Search": "بحث", "Send ✦": "إرسال ✦", "Stop": "وقف", "Strategy": "استراتيجية", "swing {0} alerts": "تأرجح {0} تنبيهات", "TEMPLATES": "القوالب", "Thinking…": "جارٍ التفكير…", "Tip": "نصيحة", "TO": "إلى", "TYPE": "النوع", "Undo": "تراجع", "Value": "القيمة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "{0} trade · {1}": "{0} صفقة · {1}", "— Price —": "— السعر —", "— Value —": "— القيمة —", "● {0} error": "● {0} خطأ", "✦ AI": "✦ ذكاء اصطناعي", "✦ Format": "✦ تنسيق", "⭱ Export": "⭱ تصدير", "⭳ Download": "⭳ تنزيل", "⭳ Import": "⭳ استيراد", "/ month": "/ شهرياً", "/ year": "/ سنوياً", "ACCOUNT": "الحساب", "AGE": "العمر", "CHANGE": "تغيير", "Floating windows": "النوافذ العائمة", "for": "مقابل", "LICENSE": "الترخيص", "MANAGE": "إدارة", "Password": "كلمة المرور", "Portfolio": "المحفظة", "Real-time": "فوري", "REVIEW": "مراجعة", "SAVE {0}": "وفّر {0}", "Total": "الإجمالي", "Trading PIN": "الرقم السري للتداول", "You {0} · AI {1} · Draws {2}": "أنت {0} · الذكاء الاصطناعي {1} · تعادل {2}", "{0}-{1}-{2} {3} · Riyadh": "{0}-{1}-{2} {3} · الرياض", "{0}–{1} kg": "{0}–{1} كجم", "+ Chart": "+ رسم بياني", "+ Table": "+ جدول", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "ASK": "العرض", "App ·": "التطبيق ·", "Apr": "أبريل", "Aug": "أغسطس", "Best": "الأفضل", "Bid qty": "كمية الطلب", "Build your report": "أنشئ تقريرك", "Custom": "مخصص", "DUPLICATE": "تكرار", "Daily": "يومي", "Daily {0}": "يومي {0}", "Date": "التاريخ", "Dec": "ديسمبر", "Deleted “": "تم حذف “", "EXPORT ▾": "تصدير ▾", "Feb": "فبراير", "Field": "الحقل", "From": "من", "Info": "معلومات", "Interval": "الفاصل", "Jan": "يناير", "Jul": "يوليو", "Jun": "يونيو", "LIVE ●": "مباشر ●", "LIVE ● {0}": "مباشر ● {0}", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Live": "مباشر", "Live cells": "خلايا مباشرة", "Live · {0} s": "مباشر · {0} ث", "Mar": "مارس", "May": "مايو", "Mode": "الوضع", "Month": "الشهر", "Move down": "تحريك لأسفل", "Move up": "تحريك لأعلى", "Net cash flow": "صافي التدفق النقدي", "Nov": "نوفمبر", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Offer qty": "كمية العرض", "PAUSED": "متوقف مؤقتاً", "Print dialog opened — choose Save as PDF": "تم فتح نافذة الطباعة — اختر الحفظ بصيغة PDF", "Range:": "النطاق:", "Refresh": "تحديث", "Report": "تقرير", "Report list": "قائمة التقارير", "Reports": "التقارير", "Rows": "الصفوف", "Saved “": "تم حفظ “", "Sector": "القطاع", "Sep": "سبتمبر", "Sep-{0}": "سبتمبر-{0}", "Session · {0} cols": "الجلسة · {0} أعمدة", "Source": "المصدر", "Strongest:": "الأقوى:", "Symbols": "الرموز", "Table": "جدول", "Thu {0}": "الخميس {0}", "To": "إلى", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "Worst": "الأسوأ", "real-time": "لحظي", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · ALINMA": "{0} · الإنماء", "{0} · ALRAJHI": "{0} · الراجحي", "{0} · COLUMNS": "{0} · الأعمدة", "{0} · MAADEN": "{0} · معادن", "{0} · SNB": "{0} · الأهلي", "{0} · TADAWUL GROUP": "{0} · مجموعة تداول", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Aug-{1}": "{0}-أغسطس-{1}", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · weekly": "{0}-يناير-{1} → {2}-أكتوبر-{3} · أسبوعي", "{0}-Jul-{1}": "{0}-يوليو-{1}", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1}": "{0}-سبتمبر-{1}", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1} → {2}-Oct-{3} · monthly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · شهري", "{0}-Sep-{1} → {2}-Oct-{3} · weekly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · أسبوعي", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "✦ BUILD": "✦ إنشاء", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "❚❚ PAUSE": "❚❚ إيقاف مؤقت", "+ MY WATCH": "+ قائمتي", "+ NEW": "+ جديد", "Chg %": "نسبة التغير", "Condition": "الشرط", "Copied": "تم النسخ", "Custom formula": "معادلة مخصصة", "IMPORT": "استيراد", "Imported “": "تم استيراد “", "Intraday · {0} criteria · ≥{1}": "خلال اليوم · {0} شروط · ≥{1}", "Match": "مطابقة", "Net cash Σ": "صافي السيولة Σ", "Net cash Σ({0})": "صافي السيولة Σ({0})", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "Remove": "إزالة", "Request:": "الطلب:", "Scan ·": "مسح ·", "Scan:": "مسح:", "Scanned {0} symbols in {1} ms": "تم مسح {0} رمز في {1} ملي ثانية", "Scanner": "الماسح", "a value": "قيمة", "fast": "سريع", "is above": "أعلى من", "sig": "إشارة", "slow": "بطيء", "vs {0}": "مقابل {0}", "{0} / {1} pass": "{0} / {1} مستوفٍ", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "A layout saves columns, widths, frozen columns, look, rules and toolbar so you can switch set-ups in one click.": "يحفظ التخطيط الأعمدة وعروضها والأعمدة المثبتة والمظهر والقواعد وشريط الأدوات لتتمكن من التبديل بين الإعدادات بنقرة واحدة.", "APPLY": "تطبيق", "AT DAY HIGH · {0}": "عند أعلى اليوم · {0}", "AT DAY LOW · {0}": "عند أدنى اليوم · {0}", "Abbreviate large numbers (K · M · B)": "اختصار الأرقام الكبيرة (K · M · B)", "Added": "تمت الإضافة", "All sectors · {0}": "جميع القطاعات · {0}", "All · {0}": "الكل · {0}", "Amber fill": "تعبئة كهرمانية", "Banks · {0}": "البنوك · {0}", "Big gainers: % Chg > {0}": "الأكثر ارتفاعاً: نسبة التغير > {0}", "Big losers: % Chg < {0}": "الأكثر انخفاضاً: نسبة التغير < {0}", "Blue / orange (colour-blind safe)": "أزرق / برتقالي (مناسب لعمى الألوان)", "Blue bold text": "نص أزرق عريض", "Bold": "عريض", "Bond · {0}": "سند · {0}", "Bright": "فاتح", "Buying pressure: Cash map > {0}": "ضغط شرائي: خريطة السيولة > {0}", "COLUMNS · ORDER · WIDTH": "الأعمدة · الترتيب · العرض", "CUSTOMIZE": "تخصيص", "Capital Goods · {0}": "السلع الرأسمالية · {0}", "Cash Out T/O": "قيمة السيولة الخارجة", "Cash in as % of turnover": "السيولة الداخلة كنسبة من القيمة", "Cash-flow analyst": "محلل التدفق النقدي", "Cell": "خلية", "Classic · four rows": "كلاسيكي · أربعة صفوف", "Closed Fund · {0}": "صندوق مغلق · {0}", "Column group bands": "عناوين مجموعات الأعمدة", "Columns:": "الأعمدة:", "Compact · one row": "مضغوط · صف واحد", "Compact · {0} columns": "مضغوط · {0} أعمدة", "Consumer Durables & Apparel · {0}": "السلع طويلة الأجل · {0}", "Customize Market Watch": "تخصيص مراقبة السوق", "Customize columns, look, highlight rules, watch lists and layouts": "تخصيص الأعمدة والمظهر وقواعد التمييز وقوائم المراقبة والتخطيطات", "Dark": "داكن", "Drag to resize": "اسحب لتغيير الحجم", "ETF · {0}": "صندوق متداول · {0}", "EXIT FOCUS MODE": "الخروج من وضع التركيز", "EXPORT LAYOUT (.json)": "تصدير التخطيط (.json)", "Equity · {0}": "أسهم · {0}", "Everything": "الكل", "Excel: export, live link and live data from Excel": "Excel: التصدير والربط المباشر والبيانات المباشرة من Excel", "Exit focus mode": "الخروج من وضع التركيز", "FOCUS MODE · maximise the list": "وضع التركيز · تكبير القائمة", "FREEZE FIRST": "تثبيت أول", "Financial Services · {0}": "الخدمات المالية · {0}", "Flash cells when the price changes": "وميض الخلايا عند تغير السعر", "Focus mode hides the index strip, workspace tabs and windows bar and uses the one-row toolbar.": "يخفي وضع التركيز شريط المؤشرات وتبويبات مساحة العمل وشريط النوافذ ويستخدم شريط الأدوات ذا الصف الواحد.", "Future · {0}": "عقد مستقبلي · {0}", "GAINERS · {0}": "الأكثر ارتفاعاً · {0}", "GRID LINES": "خطوط الشبكة", "Green / red": "أخضر / أحمر", "Green fill": "تعبئة خضراء", "Grid / heat map": "شبكة / خريطة حرارية", "HIGHLIGHT RULES": "قواعد التمييز", "Heavy outflow: Net cash < {0}": "تدفق خارج كبير: صافي السيولة < {0}", "Highlight cells or whole rows when a value crosses your threshold. Rules update with every price change.": "ميّز الخلايا أو الصفوف كاملةً عندما تتجاوز القيمة الحد الذي تحدده. تُحدَّث القواعد مع كل تغير في السعر.", "IMPORT LAYOUT": "استيراد التخطيط", "Index · {0}": "المؤشر · {0}", "Instrument type": "نوع الأداة", "LAYOUTS": "التخطيطات", "LOOK & SPACE": "المظهر والمسافات", "LOSERS · {0}": "الأكثر انخفاضاً · {0}", "Layout imported": "تم استيراد التخطيط", "Layout “": "التخطيط “", "List": "القائمة", "MY RULES": "قواعدي", "Materials · {0}": "المواد الأساسية · {0}", "NET": "الصافي", "NET INFLOW · {0}": "صافي التدفق الداخل · {0}", "NET OUTFLOW · {0}": "صافي التدفق الخارج · {0}", "NO TRADES · {0}": "بدون صفقات · {0}", "No custom lists yet.": "لا توجد قوائم مخصصة بعد.", "No rules yet.": "لا توجد قواعد بعد.", "No saved layouts yet.": "لا توجد تخطيطات محفوظة بعد.", "None": "بدون", "Purple fill": "تعبئة بنفسجية", "QUICK ADD": "إضافة سريعة", "Quick filter": "تصفية سريعة", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "ROW HEIGHT": "ارتفاع الصف", "Red fill": "تعبئة حمراء", "SAVE CURRENT": "حفظ الحالي", "SHOW": "إظهار", "Saved STS_MarketWatch_layout.json": "تم حفظ STS_MarketWatch_layout.json", "Saving files is blocked here": "حفظ الملفات محظور هنا", "Select a symbol in the list first": "اختر رمزاً من القائمة أولاً", "Standard (all groups)": "قياسي (جميع المجموعات)", "Strong inflow: Net cash > {0}": "تدفق داخل قوي: صافي السيولة > {0}", "Symbol / name": "الرمز / الاسم", "TASI sector": "قطاع TASI", "TEXT SIZE": "حجم النص", "TOOLBAR": "شريط الأدوات", "That file is not a Market Watch layout": "هذا الملف ليس تخطيطاً لمراقبة السوق", "Thousands separators": "فواصل الآلاف", "Tip: drag column headers in the list to reorder, drag a header's right edge to resize, click to sort.": "تلميح: اسحب عناوين الأعمدة في القائمة لإعادة ترتيبها، واسحب الحافة اليمنى للعنوان لتغيير العرض، وانقر للفرز.", "Trader · price & order book": "متداول · السعر وسجل الأوامر", "Trust · {0}": "صندوق استثمار · {0}", "Turnover / volume": "القيمة / الكمية", "UP / DOWN COLOURS": "ألوان الارتفاع / الانخفاض", "WATCH LISTS": "قوائم المراقبة", "Whole row": "الصف كاملاً", "Wide spread: Sprd % > {0}": "فارق واسع: نسبة الفارق > {0}", "Windows bar": "شريط النوافذ", "Workspace tabs": "تبويبات مساحة العمل", "Your own watch lists appear as tabs next to ALL and MY WATCH. The selected symbol is": "تظهر قوائم المراقبة الخاصة بك كتبويبات بجانب الكل وقائمتي. الرمز المحدد هو", "Zebra rows": "صفوف متناوبة الألوان", "columns shown": "أعمدة معروضة", "columns while scrolling": "أعمدة أثناء التمرير", "columns ·": "أعمدة ·", "is already in": "موجود بالفعل في", "rules": "قواعد", "saved automatically": "يُحفظ تلقائياً", "shown": "معروض", "symbols": "رموز", "symbols to": "رموز إلى", "{0} symbols": "{0} رمز", "” applied": "” تم تطبيقه", "⁦CUSTOMIZE⁩": "⁦تخصيص⁩", "⁦Cash Out T/O⁩": "⁦السيولة الخارجة / القيمة⁩", "⁦NET⁩": "⁦الصافي⁩", "⁦shown⁩": "⁦معروضة⁩", "⁦{0} symbols⁩": "⁦{0} رمز⁩", "AI insights": "رؤى الذكاء الاصطناعي", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "AND": "و", "Advanced": "متقدم", "Advanced · {0}-{1}-{2} {3}": "متقدم · {0}-{1}-{2} {3}", "Ask PRO AI →": "اسأل PRO AI ←", "Cash {0} SAR": "النقد {0} ريال", "Day range as % of the previous close": "مدى اليوم كنسبة من الإغلاق السابق", "Delete rule": "حذف القاعدة", "English": "الإنجليزية", "Export": "تصدير", "Flagged": "مميّزة", "Focus mode: hide strips and bars to show more rows": "وضع التركيز: إخفاء الأشرطة لعرض صفوف أكثر", "Holdings": "الأسهم المملوكة", "Import": "استيراد", "P&L %": "الربح والخسارة %", "Portfolio Manager": "مدير المحفظة", "Pro Scanner": "الماسح المتقدم", "QUICK": "سريع", "RULE {0}": "القاعدة {0}", "Rng %": "المدى %", "Save →": "حفظ ←", "Sharia compliant": "متوافق مع الشريعة", "Shown · {0} of {1}": "المعروض · {0} من {1}", "Sprd %": "الفارق %", "Stop {0}": "وقف {0}", "Summary": "الملخص", "T&S": "سجل الصفقات", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "Today": "اليوم", "Total · {0} holdings": "الإجمالي · {0} سهم مملوك", "Upcoming event": "حدث قادم", "Views": "طرق العرض", "above": "أعلى من", "and": "و", "at": "عند", "below": "أدنى من", "crosses": "يتقاطع", "is above (>)": "أعلى من (>)", "of {0} symbols": "من {0} رمز", "then": "ثم", "today −{0}": "اليوم −{0}", "vs previous close": "مقابل الإغلاق السابق", "{0} / {1} done": "{0} / {1} منجز", "{0} ALINMA · {1} SAR · {2} · P&L {3} · today {4}": "{0} الإنماء · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ALRAJHI · {1} SAR · {2} · P&L {3} · today {4}": "{0} الراجحي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} ASTRA INDUSTRIAL · {1} SAR · {2} · P&L {3} · today {4}": "{0} أسترا الصناعية · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MAADEN · {1} SAR · {2} · P&L {3} · today {4}": "{0} معادن · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} MEPCO · {1} SAR · {2} · P&L {3} · today {4}": "{0} MEPCO · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} TADAWUL GROUP · {1} SAR · {2} · P&L {3} · today {4}": "{0} مجموعة تداول · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} mine · {1} templates": "{0} خاصة بي · {1} قالب", "{0} of {1} shown": "عرض {0} من {1}", "{0} presets": "{0} إعدادات مسبقة", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "▲ above {0} cap": "▲ أعلى من حد {0}", ". The workbook gets formulas such as": ". يحتوي المصنف على معادلات مثل", "After-hours": "ما بعد الإغلاق", "Any value": "أي قيمة", "Bid / Ask": "الطلب / العرض", "Bid / Offer": "الطلب / العرض", "Big ≥": "كبيرة ≥", "Buy value": "قيمة الشراء", "CHECK THE FILE EVERY": "فحص الملف كل", "CHOOSE FILE": "اختر الملف", "CSV feed": "بيانات CSV", "Cash in": "السيولة الداخلة", "Cash in = value traded at the offer (buyers lifting) · cash out = value traded at the bid (sellers hitting) · cash map = cash in as % of turnover.": "السيولة الداخلة = قيمة التداول عند العرض (مشترون) · السيولة الخارجة = قيمة التداول عند الطلب (بائعون) · خريطة السيولة = السيولة الداخلة كنسبة % من القيمة.", "Cash map": "خريطة السيولة", "Cash out": "السيولة الخارجة", "Click": "انقر", "Click to select · double-click for this symbol's Time & Sales": "انقر للتحديد · انقر مرتين لعرض سجل صفقات هذا الرمز", "Close smart view": "إغلاق العرض الذكي", "Cumulative": "تراكمي", "DOWNLOAD MACRO (STS_LiveFeed.bas)": "تنزيل الماكرو (STS_LiveFeed.bas)", "Day range": "نطاق اليوم", "EXCEL / DFN FEED · {0}": "بيانات Excel / DFN · {0}", "EXCEL / DFN FEED · {0} · fields not in your feed show —": "بيانات Excel / DFN · {0} · الحقول غير الموجودة في بياناتك تظهر —", "Excel only writes prices to disk when the workbook is saved. For second-by-second updates without saving, add the feed macro once:": "لا يكتب Excel الأسعار على القرص إلا عند حفظ المصنف. للحصول على تحديثات لحظية دون حفظ، أضف ماكرو البيانات مرة واحدة:", "FIRST ROWS FROM THE WORKBOOK": "أولى الصفوف من المصنف", "For live updates either keep the file saved, or run the updated": "للتحديث المباشر، أبقِ الملف محفوظاً أو شغّل", "GetCellValue · PRO {0} format": "GetCellValue · صيغة PRO {0}", "GetCellValue(\"DFN|{0}|field|ST symbol.TDWL\") is the formula your PRO {1} Link to Excel workbooks use (read from Market watch live update.xlsm). It calculates while PRO {2} and its Excel add-in are running; elsewhere cells show #NAME?, and the Snapshot sheet keeps the values. RTD is the proposed Smart Ticker add-in format.": "GetCellValue(\"DFN|{0}|field|ST symbol.TDWL\") هي المعادلة التي تستخدمها مصنفات ربط Excel في PRO {1} (تُقرأ من Market watch live update.xlsm). تُحسب أثناء تشغيل PRO {2} وإضافة Excel الخاصة به؛ وفي غير ذلك تعرض الخلايا #NAME?، وتحتفظ ورقة Snapshot بالقيم. RTD هي صيغة الإضافة المقترحة لـ Smart Ticker.", "IN {0}": "في {0}", "In PRO {0}, add the US symbols you follow to a watch list and use": "في PRO {0}، أضف الرموز الأمريكية التي تتابعها إلى قائمة مراقبة واستخدم", "In SAR": "بالريال", "LINK WORKBOOK…": "ربط المصنف…", "LIVE FROM EXCEL ●": "مباشر من Excel ●", "Link Excel workbook": "ربط مصنف Excel", "Link Excel workbook…": "ربط مصنف Excel…", "Link a PRO {0} Link to Excel workbook — for example Market watch live update.xlsm — or its CSV feed. Smart Ticker reads every GetCellValue cell, fills Market Watch, Portfolio, Auctions, Reports and Scanner with those prices, and keeps following the file as it changes.": "اربط مصنف ربط Excel من PRO {0} — مثل Market watch live update.xlsm — أو بيانات CSV الخاصة به. يقرأ Smart Ticker كل خلية GetCellValue، ويملأ مراقبة السوق والمحفظة والمزادات والتقارير والفرز بهذه الأسعار، ويواصل متابعة الملف عند تغيّره.", "Link to Excel": "ربط مع Excel", "Live following needs Chrome or Edge; other browsers import once.": "المتابعة المباشرة تتطلب Chrome أو Edge؛ أما المتصفحات الأخرى فتستورد مرة واحدة.", "MAKE EXCEL PUSH UPDATES AUTOMATICALLY": "اجعل Excel يرسل التحديثات تلقائياً", "MARKET T&S": "سجل صفقات السوق", "Market Time & Sales": "سجل صفقات السوق", "Market Time & Sales window": "نافذة سجل صفقات السوق", "Mid": "المتوسط", "Most active in the tape": "الأكثر نشاطاً في شريط الصفقات", "Net cash": "صافي السيولة", "New York": "نيويورك", "New York now": "نيويورك الآن", "No trades match these filters": "لا توجد صفقات مطابقة لهذه التصفية", "OUT {0}": "خارج {0}", "One-time import (any browser)": "استيراد لمرة واحدة (أي متصفح)", "Opening gap": "فجوة الافتتاح", "Or use any workbook / CSV with a": "أو استخدم أي مصنف / CSV يحتوي على", "Pre-market": "ما قبل الافتتاح", "Prev close": "الإغلاق السابق", "Price limits (min – max)": "حدود السعر (أدنى – أعلى)", "Prices from your linked Excel workbook": "الأسعار من مصنف Excel المرتبط", "RTD · proposed STS add-in": "RTD · إضافة STS المقترحة", "Regular": "الجلسة العادية", "Regular session (Riyadh)": "الجلسة العادية (الرياض)", "Rows = queue position · thick line = new price level · click a price to trade ·": "الصفوف = ترتيب الطابور · الخط السميك = مستوى سعر جديد · انقر على سعر للتداول ·", "SAR at the {0} peg": "ريال بسعر الربط {0}", "Sell value": "قيمة البيع", "Session · Riyadh time": "الجلسة · توقيت الرياض", "Show US market list": "عرض قائمة السوق الأمريكية", "Smart cards": "البطاقات الذكية", "Spread": "الفارق", "Spread {0} · {1}": "الفارق {0} · {1}", "Time & Sales": "سجل الصفقات", "Total bid": "إجمالي الطلب", "Total offer": "إجمالي العرض", "UNLINK": "إلغاء الربط", "US MARKET": "السوق الأمريكية", "US Market": "السوق الأمريكية", "US market watch list": "قائمة مراقبة السوق الأمريكية", "US session in Riyadh time: pre-market": "الجلسة الأمريكية بتوقيت الرياض: ما قبل الافتتاح", "US smart view": "العرض الذكي للسوق الأمريكية", "US stocks come from your own live data, the same way as the Excel link for Tadawul. No US prices are built into Smart Ticker, so this list stays empty until a feed is linked.": "تأتي الأسهم الأمريكية من بياناتك المباشرة، بنفس طريقة ربط Excel الخاصة بتداول. لا توجد أسعار أمريكية مدمجة في Smart Ticker، لذا تبقى هذه القائمة فارغة حتى يتم ربط مصدر بيانات.", "USD · ≈": "دولار · ≈", "Vol": "الكمية", "Without the macro: press Ctrl+S in Excel and the app picks up the saved prices within seconds.": "بدون الماكرو: اضغط Ctrl+S في Excel وسيلتقط التطبيق الأسعار المحفوظة خلال ثوانٍ.", "X EXCEL": "X EXCEL", "below and choose the file. Tadawul symbols go to the normal lists; US symbols appear here.": "أدناه واختر الملف. تذهب رموز تداول إلى القوائم العادية؛ وتظهر الرموز الأمريكية هنا.", "column (e.g. AAPL, MSFT) and columns such as Last, Change %, Bid, Offer, Volume, Open, High, Low, Prev close.": "عموداً (مثل AAPL, MSFT) وأعمدة مثل Last وChange % وBid وOffer وVolume وOpen وHigh وLow وPrev close.", "day range": "نطاق اليوم", "fields · file saved": "حقول · تم حفظ الملف", "macro (it now keeps the exchange code of non-Tadawul symbols).": "الماكرو المحدّث (فهو الآن يحتفظ برمز البورصة للرموز غير التابعة لتداول).", "symbols ·": "رمز ·", "vs VWAP": "مقابل متوسط السعر المرجح", "{0} of the day range": "{0} من نطاق اليوم", "{0} of {1} prints": "{0} من {1} صفقة", "{0} of {1} prints shown": "{0} من {1} صفقة معروضة", "{0} s": "{0} ث", "{0} symbols · prices in USD": "{0} رمز · الأسعار بالدولار", "{0} tr": "{0} صفقة", "{0} · Click DOWNLOAD MACRO and save STS_LiveFeed.bas.": "{0} · انقر DOWNLOAD MACRO واحفظ STS_LiveFeed.bas.", "{0} · Here, click LINK WORKBOOK… and choose STS_live_feed.csv.": "{0} · هنا، انقر LINK WORKBOOK… واختر STS_live_feed.csv.", "{0} · In Excel, open the workbook, press Alt+F11, then File › Import File… and choose STS_LiveFeed.bas.": "{0} · في Excel، افتح المصنف، واضغط Alt+F11، ثم File › Import File… واختر STS_LiveFeed.bas.", "{0} · Press Alt+F8 and run StartSTSFeed. It writes STS_live_feed.csv next to the workbook every {1} seconds (StopSTSFeed stops it).": "{0} · اضغط Alt+F8 وشغّل StartSTSFeed. يكتب STS_live_feed.csv بجانب المصنف كل {1} ثانية (يوقفه StopSTSFeed).", "· after-hours": "· ما بعد الإغلاق", "· loaded": "· تم التحميل", "· now": "· الآن", "· regular": "· الجلسة العادية", "· updates": "· تحديثات", "↻ RELOAD": "↻ إعادة تحميل", "▶ Resume": "▶ استئناف", "● EXCEL FEED": "● بيانات Excel", "● Pre-market": "● ما قبل الافتتاح", "◼ EXCEL {0} · {1}": "◼ Excel {0} · {1}", "★ My Watch": "★ قائمتي", "❚❚ Pause": "❚❚ إيقاف مؤقت", "File": "ملف", "Trade": "تداول", "Tools": "الأدوات", "Settings": "الإعدادات", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "ALL SECTORS": "كل القطاعات", "Math": "رياضيات", "Logic": "منطق", "Actions": "إجراءات", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "{0} cols": "{0} أعمدة", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "{0} shown": "{0} معروض", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "Action": "الإجراء", "All markets": "كل الأسواق", "BUILD": "إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Default": "الافتراضي", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "OK": "موافق", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "panel": "لوحة", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "{0} hidden": "{0} مخفي", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "✦ Claude": "✦ Claude", "Account": "الحساب", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Screens": "الشاشات", "Windows": "النوافذ", "Excel & export": "Excel والتصدير", "Not connected": "غير متصل", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Research": "الأبحاث", "View": "العرض", "Show panel": "إظهار اللوحة", "Download blocked in this view": "التنزيل محظور في هذا العرض", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "ƒx formulas": "معادلات ƒx", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Export…": "تصدير…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Me": "حسابي", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "Net {0}": "الصافي {0}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show": "عرض", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "Style": "النمط", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch": "المراقبة", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "▸ TASI": "▸ تاسي", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "· Trades": "· الصفقات", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect": "اتصال", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Password field name": "اسم حقل كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "MARKET": "السوق", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "All {0}": "الكل {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد", "Save the login name and password on this computer (encrypted by Windows) and connect automatically": "حفظ اسم الدخول وكلمة المرور على هذا الجهاز (مشفرة بواسطة ويندوز) والاتصال تلقائياً", "No saved sign-in on this computer yet.": "لا يوجد تسجيل دخول محفوظ على هذا الجهاز بعد.", "Forget saved sign-in": "حذف تسجيل الدخول المحفوظ", "Time and Sales shows every trade from the DFN Client API. Connect to see live trades for {0}.": "يعرض سجل الصفقات كل صفقة من واجهة DFN البرمجية. اتصل لعرض الصفقات المباشرة للرمز {0}.", "Offline sample: {0} Saudi Investment Bank (enter {1} in the title bar).": "عينة بدون اتصال: {0} البنك السعودي للاستثمار (أدخل {1} في شريط العنوان).", "Connect DFN Client API": "الاتصال بواجهة DFN البرمجية", "Signed in to the DFN Client API. Opening the real-time stream for {0}…": "تم تسجيل الدخول إلى واجهة DFN البرمجية. جارٍ فتح البث المباشر للرمز {0}…", "Live from the DFN Client API. Waiting for the next trade in {0} — every new trade appears here as it happens.": "مباشر من واجهة DFN البرمجية. بانتظار الصفقة التالية للرمز {0} — تظهر كل صفقة جديدة هنا لحظة تنفيذها.", "Live from the DFN Client API. The Saudi market is closed now (trading Sunday to Thursday, {0} to {1} Riyadh time). Trades in {2} appear here when the market opens.": "مباشر من واجهة DFN البرمجية. السوق السعودية مغلقة الآن (التداول من الأحد إلى الخميس، {0} إلى {1} بتوقيت الرياض). تظهر صفقات الرمز {2} هنا عند افتتاح السوق.", "Connected since {0} · trades made before you connected are not sent by the live stream.": "متصل منذ {0} · الصفقات المنفذة قبل اتصالك لا يرسلها البث المباشر.", "LIVE BEST LEVEL · FULL DEPTH BY PRICE IS LOADING FROM THE DFN CLIENT API": "أفضل مستوى مباشر · جارٍ تحميل العمق الكامل حسب السعر من واجهة DFN البرمجية", "Waiting for depth by order for {0} from the DFN Client API.": "بانتظار العمق حسب الأوامر للرمز {0} من واجهة DFN البرمجية.", "Real trades from the DFN Client API stream.": "صفقات حقيقية من بث واجهة DFN البرمجية.", "Waiting for the next trade from the DFN Client API stream.": "بانتظار الصفقة التالية من بث واجهة DFN البرمجية.", "Waiting for quote data for {0} from the DFN Client API.": "بانتظار بيانات السعر للرمز {0} من واجهة DFN البرمجية.", "Waiting for data": "بانتظار البيانات", "Export & import": "التصدير والاستيراد", "Export workspace…": "تصدير مساحة العمل…", "Import workspace…": "استيراد مساحة عمل…", "Application": "التطبيق", "Settings…": "الإعدادات…", "WORKSPACES": "مساحات العمل", "SAVE WORKSPACE": "حفظ مساحة العمل", "SAVE WORKSPACE AS": "حفظ مساحة العمل باسم", "Your screen in one click: windows, Market Watch columns and lists, panel layouts, theme and language.": "شاشتك بنقرة واحدة: النوافذ وأعمدة وقوائم مراقبة السوق وتخطيط اللوحات والمظهر واللغة.", "Current workspace": "مساحة العمل الحالية", "Save as new workspace": "حفظ كمساحة عمل جديدة", "Not saved yet": "غير محفوظة بعد", "Your screen is not saved as a workspace yet. Type a name and click Save.": "لم تُحفظ شاشتك كمساحة عمل بعد. اكتب اسماً ثم اضغط حفظ.", "Saved workspaces": "مساحات العمل المحفوظة", "No saved workspaces yet. Type a name above and click Save, or import a workspace file.": "لا توجد مساحات عمل محفوظة بعد. اكتب اسماً بالأعلى واضغط حفظ، أو استورد ملف مساحة عمل.", "Reload": "إعادة تحميل", "Confirm delete": "تأكيد الحذف", "● OPEN NOW": "● مفتوحة الآن", "Download this workspace as a file to share or keep": "تنزيل مساحة العمل كملف للمشاركة أو الحفظ", "New, import and export": "جديد واستيراد وتصدير", "+ New workspace": "+ مساحة عمل جديدة", "Export all workspaces": "تصدير كل مساحات العمل", "Export saves a .json file you can keep, e-mail or open on another computer. Import accepts files exported from Smart Ticker, one workspace or all of them. You can also drop a file on this window.": "التصدير يحفظ ملف ‎.json يمكنك الاحتفاظ به أو إرساله بالبريد أو فتحه على جهاز آخر. الاستيراد يقبل الملفات المصدّرة من Smart Ticker، مساحة واحدة أو جميعها. يمكنك أيضاً إفلات الملف على هذه النافذة.", "{0} windows · saved {1}-Nov-{2} {3}": "{0} نوافذ · حُفظت {1}-نوفمبر-{2} {3}", "Save this screen as a workspace": "احفظ هذه الشاشة كمساحة عمل", "Workspaces: open, save, export, import": "مساحات العمل: فتح، حفظ، تصدير، استيراد", "SETTINGS": "الإعدادات", "Everything about the application in one place": "كل ما يخص التطبيق في مكان واحد", "Search settings: theme, API, columns, speed…": "ابحث في الإعدادات: المظهر، الواجهة البرمجية، الأعمدة، السرعة…", "Workspaces": "مساحات العمل", "Live data": "البيانات المباشرة", "Menus & keys": "القوائم والاختصارات", "Backup & reset": "النسخ الاحتياطي وإعادة الضبط", "About": "حول", "Menus, windows and numbers": "القوائم والنوافذ والأرقام", "Bright for daylight, dark for long sessions": "الفاتح للنهار، والداكن للجلسات الطويلة", "Text and row size everywhere": "حجم النص والصفوف في كل مكان", "Small": "صغير", "Medium": "متوسط", "Large": "كبير", "Index strip above Market Watch (Alt+I)": "شريط المؤشر فوق مراقبة السوق (Alt+I)", "Hides the index strip, workspace tabs and windows bar": "يخفي شريط المؤشر وتبويبات مساحات العمل وشريط النوافذ", "ON": "تشغيل", "OFF": "إيقاف", "Open workspace": "مساحة العمل المفتوحة", "{0} saved": "{0} محفوظة", "Open my last screen at start": "فتح آخر شاشة عند التشغيل", "Windows, Market Watch and panels come back as you left them": "تعود النوافذ ومراقبة السوق واللوحات كما تركتها", "Save the open workspace automatically": "حفظ مساحة العمل المفتوحة تلقائياً", "Every change is kept {0} seconds after you make it": "يُحفظ كل تغيير بعد {0} ثانية من إجرائه", "Manage": "إدارة", "File menu: new, open, save, save as, export, import": "قائمة ملف: جديد، فتح، حفظ، حفظ باسم، تصدير، استيراد", "Workspaces…": "مساحات العمل…", "Import…": "استيراد…", "Show, hide and order the columns": "إظهار الأعمدة وإخفاؤها وترتيبها", "Look & space": "الشكل والمسافات", "Font size, row density, colours, flash on price change": "حجم الخط وكثافة الصفوف والألوان والوميض عند تغير السعر", "Look & space…": "الشكل والمسافات…", "Colour rows or cells when a condition is met": "تلوين الصفوف أو الخلايا عند تحقق شرط", "My Watch and your own lists": "قائمتي وقوائمك الخاصة", "Saved Market Watch layouts": "تخطيطات مراقبة السوق المحفوظة", "Column sets you can switch between": "مجموعات أعمدة يمكنك التبديل بينها", "Layouts…": "التخطيطات…", "Desktop app · links go through the app": "تطبيق سطح المكتب · الروابط تمر عبر التطبيق", "Browser": "المتصفح", "Sign-in can be saved on this computer, encrypted by Windows": "يمكن حفظ تسجيل الدخول على هذا الجهاز مشفراً بواسطة ويندوز", "Connect each time you open the page": "اتصل في كل مرة تفتح فيها الصفحة", "Excel": "Excel", "PRO 12 Link to Excel workbook or CSV feed": "مصنف PRO 12 المرتبط بـ Excel أو ملف CSV", "Live from Excel…": "مباشر من Excel…", "Link to Excel…": "ربط مع Excel…", "Trades to keep": "عدد الصفقات المحفوظة", "Market Time & Sales and each Time and Sales window": "سجل صفقات السوق وكل نافذة سجل صفقات", "Now": "الآن", "From the live feed": "من البيانات المباشرة", "{0} Saudi symbols · {1} trades kept": "{0} رمز سعودي · {1} صفقة محفوظة", "Screen update speed": "سرعة تحديث الشاشة", "Fast = most up to date · Power saver = lightest on the computer": "سريع = الأحدث دائماً · توفير الطاقة = الأخف على الجهاز", "Balanced": "متوازن", "Power saver": "توفير الطاقة", "Fast scrolling in Market Watch": "تمرير سريع في مراقبة السوق", "Draws only the rows on screen (large lists)": "يرسم الصفوف الظاهرة على الشاشة فقط (للقوائم الكبيرة)", "Last screen update": "آخر تحديث للشاشة", "Lower is faster": "الأقل أسرع", "{0} ms": "{0} مللي ثانية", "Updates while hidden": "التحديث أثناء الإخفاء", "Always paused when the window is minimised or in the background": "متوقف دائماً عند تصغير النافذة أو وجودها في الخلفية", "Paused": "متوقف", "Rename, move, hide menu items and set shortcuts": "إعادة تسمية عناصر القوائم ونقلها وإخفاؤها وتعيين الاختصارات", "Shortcuts": "الاختصارات", "Work when no text box is selected": "تعمل عندما لا يكون مربع نص محدداً", "Ctrl+S save · Ctrl+O open · Ctrl+Shift+S save as · Ctrl+, settings · Alt+I TASI": "Ctrl+S حفظ · Ctrl+O فتح · Ctrl+Shift+S حفظ باسم · Ctrl+, الإعدادات · Alt+I تاسي", "Back up everything": "نسخ احتياطي لكل شيء", "Workspaces, Market Watch, menus, reports, scans, formulas and settings in one file (no password)": "مساحات العمل ومراقبة السوق والقوائم والتقارير وعمليات المسح والمعادلات والإعدادات في ملف واحد (بدون كلمة مرور)", "Download backup": "تنزيل النسخة الاحتياطية", "Restore a backup": "استعادة نسخة احتياطية", "Choose a backup file (.json)": "اختر ملف النسخة الاحتياطية (‎.json)", "Choose backup…": "اختيار نسخة احتياطية…", "Restore now": "استعادة الآن", "Cancel": "إلغاء", "Reset all settings": "إعادة ضبط كل الإعدادات", "Back to a clean start": "العودة إلى بداية نظيفة", "Reset…": "إعادة ضبط…", "Confirm reset": "تأكيد إعادة الضبط", "Click again to confirm. Workspaces, lists and layouts go back to the start. Your DFN sign-in is kept.": "اضغط مرة أخرى للتأكيد. تعود مساحات العمل والقوائم والتخطيطات إلى البداية. يبقى تسجيل دخولك إلى DFN.", "Storage used": "المساحة المستخدمة", "Settings and workspaces on this computer": "الإعدادات ومساحات العمل على هذا الجهاز", "{0} KB": "{0} كيلوبايت", "Smart Ticker · Saudi Market Terminal": "Smart Ticker · منصة السوق السعودية", "Desktop app {0}": "تطبيق سطح المكتب {0}", "Web app": "تطبيق الويب", "Data folder": "مجلد البيانات", "Settings, window profile and connection log": "الإعدادات وملف النافذة وسجل الاتصال", "This browser": "هذا المتصفح", "Guides and support": "الأدلة والدعم", "Profile & help": "الملف الشخصي والمساعدة", "Workspace 1": "مساحة العمل 1", "Search settings": "البحث في الإعدادات", "Clear search": "مسح البحث", "Close settings": "إغلاق الإعدادات", "Close workspaces": "إغلاق مساحات العمل", "Workspace name": "اسم مساحة العمل", "No saved workspaces to export yet": "لا توجد مساحات عمل محفوظة للتصدير بعد", "Type a name for the workspace": "اكتب اسماً لمساحة العمل", "Opening files is blocked here": "فتح الملفات محظور هنا", "Backup restored · restarting the screen…": "تمت استعادة النسخة الاحتياطية · جارٍ إعادة تشغيل الشاشة…", "All settings were reset · restarting the screen…": "تمت إعادة ضبط كل الإعدادات · جارٍ إعادة تشغيل الشاشة…", "Save workspace as": "حفظ مساحة العمل باسم", "Export workspace": "تصدير مساحة العمل", "Import workspace": "استيراد مساحة عمل", "Price levels window": "نافذة مستويات الأسعار", "live depth subscription": "اشتراك العمق المباشر", "Order queue window": "نافذة طابور الأوامر", "Trades of one symbol": "صفقات رمز واحد", "Trades of the whole market": "صفقات السوق بالكامل", "Quote, cash flow and performance window": "نافذة السعر والتدفق النقدي والأداء", "Order ticket": "تذكرة الأمر", "Buy and sell tickets": "تذاكر الشراء والبيع", "Charts with live intraday bars": "رسوم بيانية بأشرطة لحظية مباشرة", "Custom formulas": "معادلات مخصصة", "Indicator reference": "مرجع المؤشرات", "Opening and closing auctions": "مزادات الافتتاح والإغلاق", "Report builder": "منشئ التقارير", "Holdings and AI insights": "المراكز ورؤى الذكاء الاصطناعي", "US market": "السوق الأمريكية", "US symbols in Market Watch and the live stream": "الرموز الأمريكية في مراقبة السوق والبث المباشر", "Market Watch heat map view": "عرض الخريطة الحرارية في مراقبة السوق", "PRO AI": "PRO AI", "Ask PRO AI and AI market summary": "اسأل PRO AI وملخص السوق بالذكاء الاصطناعي", "Functions": "الوظائف", "Turn functions on or off": "تفعيل الوظائف أو إيقافها", "A function that is off disappears from menus, toolbars and screen tabs, its windows close and its live data is not requested.": "الوظيفة المتوقفة تختفي من القوائم وأشرطة الأدوات وتبويبات الشاشات، وتُغلق نوافذها ولا تُطلب بياناتها المباشرة.", "Market windows": "نوافذ السوق", "Data": "البيانات", "Settings › Functions": "الإعدادات › الوظائف", "the live stream follows from the next connection": "يتبعها البث المباشر من الاتصال التالي", "SAMPLE": "عينة", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "Row menu": "قائمة الصف", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Filter: ALL · {0}": "تصفية: الكل · {0}", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "Menu Studio · design your own menus": "استوديو القوائم", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Hide panel": "إخفاء اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "commands": "أوامر", "{0} commands": "{0} أمر", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "for every command": "لكل الأوامر", "Technical indicators": "المؤشرات الفنية", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Market Watch symbols": "رموز مراقبة السوق", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Live trades from the DFN Client API · since {0} · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · منذ {0} · * متوسط السعر المرجح للصفقات المعروضة", "Live trades from the DFN Client API · * VWAP of the trades listed": "صفقات مباشرة من واجهة DFN البرمجية · * متوسط السعر المرجح للصفقات المعروضة", "Real trades from the DFN Client API stream · * US values converted to SAR at {0}.": "صفقات حقيقية من بث واجهة DFN البرمجية · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Depth by price is turned off": "العمق حسب السعر متوقفة", "Depth by price is on": "العمق حسب السعر مفعّلة", "Depth by price is off": "العمق حسب السعر متوقفة", "Depth by order is turned off": "العمق حسب الأوامر متوقفة", "Depth by order is on": "العمق حسب الأوامر مفعّلة", "Depth by order is off": "العمق حسب الأوامر متوقفة", "Time and Sales is turned off": "سجل الصفقات متوقفة", "Time and Sales is on": "سجل الصفقات مفعّلة", "Time and Sales is off": "سجل الصفقات متوقفة", "Market Time & Sales is turned off": "سجل صفقات السوق متوقفة", "Market Time & Sales is on": "سجل صفقات السوق مفعّلة", "Market Time & Sales is off": "سجل صفقات السوق متوقفة", "Detail quote is turned off": "عرض السعر التفصيلي متوقفة", "Detail quote is on": "عرض السعر التفصيلي مفعّلة", "Detail quote is off": "عرض السعر التفصيلي متوقفة", "Order ticket is turned off": "تذكرة الأمر متوقفة", "Order ticket is on": "تذكرة الأمر مفعّلة", "Order ticket is off": "تذكرة الأمر متوقفة", "Pro Chart is turned off": "الرسم البياني المتقدم متوقفة", "Pro Chart is on": "الرسم البياني المتقدم مفعّلة", "Pro Chart is off": "الرسم البياني المتقدم متوقفة", "Pro Scanner is turned off": "الماسح المتقدم متوقفة", "Pro Scanner is on": "الماسح المتقدم مفعّلة", "Pro Scanner is off": "الماسح المتقدم متوقفة", "Formula builder is turned off": "منشئ المعادلات متوقفة", "Formula builder is on": "منشئ المعادلات مفعّلة", "Formula builder is off": "منشئ المعادلات متوقفة", "Studies library is turned off": "مكتبة المؤشرات متوقفة", "Studies library is on": "مكتبة المؤشرات مفعّلة", "Studies library is off": "مكتبة المؤشرات متوقفة", "Theoretical auctions is turned off": "المزادات النظرية متوقفة", "Theoretical auctions is on": "المزادات النظرية مفعّلة", "Theoretical auctions is off": "المزادات النظرية متوقفة", "Reports is turned off": "التقارير متوقفة", "Reports is on": "التقارير مفعّلة", "Reports is off": "التقارير متوقفة", "Portfolio ✦ AI is turned off": "المحفظة ✦ ذكاء اصطناعي متوقفة", "Portfolio ✦ AI is on": "المحفظة ✦ ذكاء اصطناعي مفعّلة", "Portfolio ✦ AI is off": "المحفظة ✦ ذكاء اصطناعي متوقفة", "US market is turned off": "السوق الأمريكية متوقفة", "US market is on": "السوق الأمريكية مفعّلة", "US market is off": "السوق الأمريكية متوقفة", "Heat map is turned off": "الخريطة الحرارية متوقفة", "Heat map is on": "الخريطة الحرارية مفعّلة", "Heat map is off": "الخريطة الحرارية متوقفة", "PRO AI is turned off": "PRO AI متوقفة", "PRO AI is on": "PRO AI مفعّلة", "PRO AI is off": "PRO AI متوقفة", "SAMPLE CHART": "رسم بياني نموذجي", "connect the DFN Client API for live charts": "اتصل بواجهة DFN البرمجية للرسوم المباشرة", "Chart symbol": "رمز الرسم البياني", "loading daily history from DFN…": "جارٍ تحميل السجل اليومي من DFN…", "Intraday bars are built from the trades the DFN stream sends (a catch-up batch at connection, then every new trade).": "تُبنى الأشرطة اللحظية من الصفقات التي يرسلها بث DFN (دفعة استدراك عند الاتصال ثم كل صفقة جديدة).", "Daily, weekly and monthly bars come from the DFN backlog service; today's bar from the live stream.": "تأتي الأشرطة اليومية والأسبوعية والشهرية من خدمة السجل في DFN، وشريط اليوم من البث المباشر.", "Recorded 9408 daily bars from PRO 12 (08 Sep – 08 Oct 2026)": "أشرطة يومية مسجلة للرمز 9408 من PRO 12 (08 سبتمبر – 08 أكتوبر 2026)", "{0} × 1m bars from {1} trades since {2}": "{0} × أشرطة 1m من {1} صفقة منذ {2}", "daily history is not available from DFN (HTTP {0}), showing today's 1m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 1m لليوم", "not enough daily history ({0} days), showing today's 1m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 1m لليوم", "loading daily history from DFN…, showing today's 1m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 1m لليوم", "collecting live bars for {0}: {1} of {2} (1m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1m)", "1m needs {0} bars, showing 1m": "1m يحتاج {0} شريطاً، عرض 1m", "1m needs {0} bars, showing 5m": "1m يحتاج {0} شريطاً، عرض 5m", "1m needs {0} bars, showing 15m": "1m يحتاج {0} شريطاً، عرض 15m", "1m needs {0} bars, showing 1h": "1m يحتاج {0} شريطاً، عرض 1h", "1m needs {0} bars, showing 4h": "1m يحتاج {0} شريطاً، عرض 4h", "{0} × 5m bars from {1} trades since {2}": "{0} × أشرطة 5m من {1} صفقة منذ {2}", "daily history is not available from DFN (HTTP {0}), showing today's 5m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 5m لليوم", "not enough daily history ({0} days), showing today's 5m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 5m لليوم", "loading daily history from DFN…, showing today's 5m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 5m لليوم", "collecting live bars for {0}: {1} of {2} (5m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (5m)", "5m needs {0} bars, showing 1m": "5m يحتاج {0} شريطاً، عرض 1m", "5m needs {0} bars, showing 5m": "5m يحتاج {0} شريطاً، عرض 5m", "5m needs {0} bars, showing 15m": "5m يحتاج {0} شريطاً، عرض 15m", "5m needs {0} bars, showing 1h": "5m يحتاج {0} شريطاً، عرض 1h", "5m needs {0} bars, showing 4h": "5m يحتاج {0} شريطاً، عرض 4h", "{0} × 15m bars from {1} trades since {2}": "{0} × أشرطة 15m من {1} صفقة منذ {2}", "daily history is not available from DFN (HTTP {0}), showing today's 15m bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 15m لليوم", "not enough daily history ({0} days), showing today's 15m bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 15m لليوم", "loading daily history from DFN…, showing today's 15m bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 15m لليوم", "collecting live bars for {0}: {1} of {2} (15m)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (15m)", "15m needs {0} bars, showing 1m": "15m يحتاج {0} شريطاً، عرض 1m", "15m needs {0} bars, showing 5m": "15m يحتاج {0} شريطاً، عرض 5m", "15m needs {0} bars, showing 15m": "15m يحتاج {0} شريطاً، عرض 15m", "15m needs {0} bars, showing 1h": "15m يحتاج {0} شريطاً، عرض 1h", "15m needs {0} bars, showing 4h": "15m يحتاج {0} شريطاً، عرض 4h", "{0} × 1h bars from {1} trades since {2}": "{0} × أشرطة 1h من {1} صفقة منذ {2}", "daily history is not available from DFN (HTTP {0}), showing today's 1h bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 1h لليوم", "not enough daily history ({0} days), showing today's 1h bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 1h لليوم", "loading daily history from DFN…, showing today's 1h bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 1h لليوم", "collecting live bars for {0}: {1} of {2} (1h)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1h)", "1h needs {0} bars, showing 1m": "1h يحتاج {0} شريطاً، عرض 1m", "1h needs {0} bars, showing 5m": "1h يحتاج {0} شريطاً، عرض 5m", "1h needs {0} bars, showing 15m": "1h يحتاج {0} شريطاً، عرض 15m", "1h needs {0} bars, showing 1h": "1h يحتاج {0} شريطاً، عرض 1h", "1h needs {0} bars, showing 4h": "1h يحتاج {0} شريطاً، عرض 4h", "{0} × 4h bars from {1} trades since {2}": "{0} × أشرطة 4h من {1} صفقة منذ {2}", "daily history is not available from DFN (HTTP {0}), showing today's 4h bars": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})، عرض أشرطة 4h لليوم", "not enough daily history ({0} days), showing today's 4h bars": "السجل اليومي غير كافٍ ({0} يوم)، عرض أشرطة 4h لليوم", "loading daily history from DFN…, showing today's 4h bars": "جارٍ تحميل السجل اليومي من DFN…، عرض أشرطة 4h لليوم", "collecting live bars for {0}: {1} of {2} (4h)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (4h)", "4h needs {0} bars, showing 1m": "4h يحتاج {0} شريطاً، عرض 1m", "4h needs {0} bars, showing 5m": "4h يحتاج {0} شريطاً، عرض 5m", "4h needs {0} bars, showing 15m": "4h يحتاج {0} شريطاً، عرض 15m", "4h needs {0} bars, showing 1h": "4h يحتاج {0} شريطاً، عرض 1h", "4h needs {0} bars, showing 4h": "4h يحتاج {0} شريطاً، عرض 4h", "{0} daily bars (DFN history + today)": "{0} أشرطة يومية (سجل DFN + اليوم)", "collecting live bars for {0}: {1} of {2} (1D)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1D)", "1D needs {0} bars, showing daily": "1D يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1D needs {0} bars, showing weekly": "1D يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1D needs {0} bars, showing monthly": "1D يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "{0} weekly bars (DFN history + today)": "{0} أشرطة أسبوعية (سجل DFN + اليوم)", "collecting live bars for {0}: {1} of {2} (1W)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1W)", "1W needs {0} bars, showing daily": "1W يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1W needs {0} bars, showing weekly": "1W يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1W needs {0} bars, showing monthly": "1W يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "{0} monthly bars (DFN history + today)": "{0} أشرطة شهرية (سجل DFN + اليوم)", "collecting live bars for {0}: {1} of {2} (1M)": "جمع الأشرطة المباشرة للرمز {0}: {1} من {2} (1M)", "1M needs {0} bars, showing daily": "1M يحتاج {0} شريطاً، عرض الأشرطة اليومية", "1M needs {0} bars, showing weekly": "1M يحتاج {0} شريطاً، عرض الأشرطة الأسبوعية", "1M needs {0} bars, showing monthly": "1M يحتاج {0} شريطاً، عرض الأشرطة الشهرية", "daily history is not available from DFN (HTTP {0})": "السجل اليومي غير متوفر من DFN ‏(HTTP {0})", "sample until {0} has {1} bars": "عينة حتى يصبح للرمز {0} عدد {1} شريطاً", "1-MINUTE": "دقيقة", "5-MINUTE": "5 دقائق", "15-MINUTE": "15 دقيقة", "HOURLY": "ساعة", "4-HOUR": "4 ساعات", "DAILY": "يومي", "WEEKLY": "أسبوعي", "MONTHLY": "شهري"};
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

  __rv0() { return this.__mwVirt(this.__renderVals1()); }

  __renderVals1() {
    const st = this.state || {};
    const mwP = this.__mwPrefs();
    const q = st.q || '';
    const market = st.market || 'main';
    const sel = st.sel || '';
    const cardOpen = !!st.card;
    const openMenu = st.menu || '';
    const ctxSym = st.ctx || '';
    const colsOpen = !!st.colsOpen;
    const sortKey = st.sortKey || '';
    const sortDir = st.sortDir || 1;
    const list = st.list || 'all';
    const pins = st.pins || [];
    const qf = st.qf || 'all';
    const view = st.view || 'grid';
    const density = st.density || 'M';
    const groups = Object.assign({ price: true, book: true, act: true, cash: true, sess: true, rng: true }, st.groups || {});
    const theme = st.theme || 'bright';
    const text = st.text || 'M';
    const inst = st.inst || 'all';
    const sector = st.sector || 'all';
    const sectorOpen = !!st.sectorOpen;
    const sectorMap = this.sectorOf();

    const UP = 'var(--up)';
    const DOWN = 'var(--dn)';
    const minus = '−';
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const signed = (n, d, suffix) => (n > 0 ? '+' : n < 0 ? minus : '') + num(n, d) + (suffix || '');
    const plainInt = (n) => (n < 0 ? minus : '') + num(Math.round(n), 0);
    const short = (n) => (n >= 1e9 ? num(n / 1e9, 2) + 'B' : n >= 1e6 ? num(n / 1e6, 1) + 'M' : n >= 1e3 ? num(n / 1e3, 0) + 'K' : num(n, 0));
    const tone = (n) => (n > 0 ? UP : n < 0 ? DOWN : 'var(--ink2)');
    const pctOf = (v, lo, hi) => (hi - lo > 0 ? Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100)) : 50).toFixed(1) + '%';
    const longNames = { '1020': 'Bank Aljazira' };
    const extraLevels = { '1020': [[14110, 11.47, 11.50, 6007]] };
    const rowH = density === 'XS' ? '18px' : density === 'S' ? '20px' : density === 'L' ? '30px' : '25px';
    const fontSize = text === 'S' ? '11.5px' : text === 'L' ? '14px' : '12.5px';

    const allT = this.quotes();
    // US MARKET shows the US rows; My Watch and your own lists can hold Saudi and US symbols together
    const all = list === 'us' ? this.__usAll() : list === 'all' ? allT : allT.concat(this.__usAll());
    const traded = (r) => r[10] > 0;

    // 1. watch list, 2. search, 3. quick filter, 4. sort
    const hiddenSyms = st.hiddenSyms || [];
    const listed0 = all.filter((r) => hiddenSyms.indexOf(r[0]) < 0 && (list === 'all' || list === 'us' || (list === 'my' ? pins : ((mwP.lists || []).find((L) => L.id === list) || { syms: [] }).syms).indexOf(r[0]) >= 0));
    const usEx = list === 'us' ? String(st.usEx || 'all') : 'all';   // US MARKET: one exchange or all
    const listed = usEx === 'all' ? listed0 : listed0.filter((r) => String(r[23] || '').toUpperCase() === usEx);
    const TD = window.STS && window.STS.tdwl;   // 1.7: Saudi Exchange classification (DFN metadata when signed in)
    const typeOf = (r) => (TD ? TD.type(r) : 'eq');
    const mkOk = (r) => list === 'us' || market === 'all' || !TD || TD.market(r) === market;
    const instMulti = inst === 'all' && window.STS && window.STS.instTypes ? window.STS.instTypes.get() : null;   // 1.9 item 17: several instrument types at once
    const inType = listed.filter((r) => mkOk(r) && (inst === 'all' ? (!instMulti || instMulti.indexOf(typeOf(r)) >= 0) : typeOf(r) === inst));
    const inList = inType.filter((r) => sector === 'all' || sectorMap[r[0]] === sector);
    const needle = q.trim().toLowerCase();
    const searched = inList.filter((r) => !needle || String(r[0]).toLowerCase().includes(needle) || String(r[1] || '').toLowerCase().includes(needle));
    const qfDefs = [
      ['all', 'ALL', 'var(--mute)', () => true],
      ['gain', 'GAINERS', UP, (r) => r[4] > 0],
      ['loss', 'LOSERS', DOWN, (r) => r[4] < 0],
      ['high', 'AT DAY HIGH', UP, (r) => traded(r) && r[3] === r[14]],
      ['low', 'AT DAY LOW', DOWN, (r) => traded(r) && r[3] === r[15]],
      ['in', 'NET INFLOW', UP, (r) => r[17] > 0],
      ['out', 'NET OUTFLOW', DOWN, (r) => r[17] < 0],
      ['none', 'NO TRADES', 'var(--dim)', (r) => !traded(r)]
    ];
    const activeQf = qfDefs.find((d) => d[0] === qf) || qfDefs[0];
    let shown = searched.filter(activeQf[3]);

    const cols = { sym: 0, last: 3, pct: 4, bq: 6, vol: 10, tov: 11, cash: 12, net: 17, rng: 19 };
    const titles = { sym: 'SYMBOL', last: 'LAST', pct: '% CHG', bq: 'BID QTY', vol: 'VOLUME', tov: 'TURNOVER', cash: 'CASH MAP', net: 'NET CASH', rng: 'RANGE %' };
    if (sortKey) {
      const sv = (r) => this.__mwSort(r, sortKey === 'bq' ? 'bq' : sortKey, sectorMap);
      shown = shown.slice().sort((a, b) => { const x = sv(a); const y = sv(b); return (x < y ? -1 : x > y ? 1 : 0) * sortDir; });
    }
    const maxVol = Math.max(1, ...shown.map((r) => r[10]));
    const maxRng = Math.max(0.01, ...shown.map((r) => r[19]));
    const togglePin = (sym) => this.setState({ pins: pins.indexOf(sym) >= 0 ? pins.filter((x) => x !== sym) : pins.concat(sym), ctx: '' });

    const rows = shown.map((r, i) => {
      const isTraded = traded(r);
      const selected = r[0] === sel;
      const pinned = pins.indexOf(r[0]) >= 0;
      const depth = r[6] + r[9];
      const bidShare = depth ? (r[6] / depth) * 100 : 50;
      const alpha = (0.1 + Math.min(1, Math.abs(r[4]) / 2.5) * 0.4).toFixed(2);
      const levels = [[r[6], r[7], r[8], r[9]]].concat(extraLevels[r[0]] || []).map((l) => ({
        bq: num(l[0], 0), bid: num(l[1], 2), offer: num(l[2], 2), oq: num(l[3], 0)
      }));
      return {
        sym: r[0],
        name: r[1],
        longName: longNames[r[0]] || r[1],
        tick: r[2] > 0 ? '▲' : r[2] < 0 ? '▼' : '=',
        tickColor: r[2] > 0 ? UP : r[2] < 0 ? DOWN : 'var(--dim)',
        last: num(r[3], 2),
        pct: signed(r[4], 2, '%'),
        chg: signed(r[5], 2),
        color: tone(r[4]),
        heat: !isTraded ? 'transparent' : r[4] >= 0 ? 'rgba(43, 214, 123, ' + alpha + ')' : 'rgba(255, 90, 82, ' + alpha + ')',
        bq: num(r[6], 0),
        bid: num(r[7], 2),
        offer: num(r[8], 2),
        oq: num(r[9], 0),
        bidW: (isTraded ? Math.max(3, bidShare) : 0).toFixed(1) + '%',
        askW: (isTraded ? Math.max(3, 100 - bidShare) : 0).toFixed(1) + '%',
        spr: num(r[18], 2),
        vol: num(r[10], 0),
        volW: ((r[10] / maxVol) * 100).toFixed(1) + '%',
        tov: plainInt(r[11]),
        tovFull: num(r[11], 2),
        vwap: isTraded ? num(r[11] / r[10], 2) : '0.00',
        cash: num(r[12], 2),
        cashW: r[12].toFixed(2) + '%',
        cashTrack: isTraded ? DOWN : 'var(--line3)',
        net: plainInt(r[17]),
        netColor: tone(r[17]),
        cashTov: plainInt(r[20]),
        cashVol: num(r[21], 0),
        open: num(r[13], 2),
        high: num(r[14], 2),
        low: num(r[15], 2),
        prev: num(r[16], 2),
        rng: num(r[19], 2),
        pos: pctOf(r[3], r[15], r[14]),
        barL: isTraded ? (Math.min(parseFloat(pctOf(r[3], r[15], r[14])), parseFloat(pctOf(r[16], r[15], r[14])))).toFixed(1) + '%' : '0%',
        barW: isTraded ? Math.abs(parseFloat(pctOf(r[3], r[15], r[14])) - parseFloat(pctOf(r[16], r[15], r[14]))).toFixed(1) + '%' : '0%',
        dotColor: isTraded ? 'var(--acc)' : 'var(--dim)',
        rngW: ((r[19] / maxRng) * 100).toFixed(1) + '%',
        prevPos: pctOf(r[16], r[15], r[14]),
        levels: levels,
        atHigh: isTraded && r[3] === r[14],
        atLow: isTraded && r[3] === r[15],
        moon: r[22].includes('m'),
        flag: r[22].includes('f'),
        cal: r[22].includes('c'),
        g: groups,
        rowH: rowH,
        selected: selected,
        card: selected && cardOpen && ctxSym === '',
        ctx: ctxSym === r[0],
        pinned: pinned,
        starGlyph: pinned ? '★' : '☆',
        starColor: pinned ? 'var(--acc)' : 'var(--dim)',
        starLabel: pinned ? 'IN MY WATCH' : 'ADD TO MY WATCH',
        ink: isTraded ? 'var(--ink)' : 'var(--dim)',
        bg: selected ? 'var(--sel)' : (i % 2 ? 'var(--zebra)' : 'var(--bg)'),
        ring: selected ? 'inset 0 0 0 1px var(--acc)' : 'none',
        rule: i % 5 === 4 ? 'var(--line3)' : 'var(--rule)',
        pick: () => this.setState({ sel: r[0], card: selected ? !cardOpen : true, ctx: '' }),
        openCtx: (e) => this.openMenuAt(e, r[0]),
        openPc: () => this.openWin('pc', r[0]),
        star: () => togglePin(r[0]),
        askAI: () => { this.setState({ aiSym: r[0], card: false }); this.openAI('Summarize ' + r[1] + ' today'); },
        win: {
          buy: () => this.openWin('tk', r[0], { side: 'buy', price: null }), sell: () => this.openWin('tk', r[0], { side: 'sell', price: null }),
          dq: () => this.openWin('dq', r[0]), dbo: () => this.openWin('dbo', r[0]), ts: () => this.openWin('ts', r[0]), cf: () => this.openWin('dq', r[0], { tab: 'cash' })
        },
        closeCard: () => this.setState({ card: false })
      };
    });

    // Heat map tiles: biggest turnover first.
    const maxTov = Math.max(1, ...shown.map((r) => r[11]));
    const tiles = shown.slice().sort((a, b) => b[11] - a[11]).map((r) => {
      const strength = Math.min(1, Math.abs(r[4]) / 2);
      const bg = !traded(r) || r[4] === 0
        ? '#4A5466'
        : r[4] > 0
          ? 'rgb(' + Math.round(20 + 11 * strength) + ',' + Math.round(70 + 94 * strength) + ',' + Math.round(45 + 54 * strength) + ')'
          : 'rgb(' + Math.round(80 + 99 * strength) + ',' + Math.round(30 + 8 * strength) + ',' + Math.round(28 + 2 * strength) + ')';
      return {
        sym: r[0],
        name: r[1],
        last: num(r[3], 2),
        pct: signed(r[4], 2, '%'),
        tov: short(r[11]),
        grow: (1 + Math.sqrt(r[11] / maxTov) * 9).toFixed(2),
        basis: '110px',
        bg: bg,
        selected: r[0] === sel,
        ring: r[0] === sel ? 'inset 0 0 0 2px var(--acc)' : 'none',
        pick: () => this.setState({ sel: r[0] })
      };
    });

    const menus = this.__msBar(openMenu);

    const seg = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', color: on ? 'var(--onacc)' : 'var(--ink)', border: on ? 'var(--acc)' : 'var(--line3)' });

    const markets = [
      ['all', 'All'], ['main', 'Main Market'], ['nomu', 'Nomu-Parallel'],
      ['sukuk', 'Sukuk & Bonds'], ['futures', 'Futures'], ['options', 'Options']
    ].map((m) => Object.assign({ label: m[1], on: m[0] === market, pick: () => this.setState({ market: m[0] }) }, seg(m[0] === market)));

    const lists = [['all', 'ALL · TDWL', allT.length], ['my', '★ MY WATCH', pins.length], ['us', 'US MARKET', this.__usAll().length]].concat((mwP.lists || []).map((L) => [L.id, L.name.toUpperCase(), L.syms.length])).map((l) => ({
      label: l[1],
      count: l[2],
      on: l[0] === list,
      bg: l[0] === list ? 'var(--bg)' : 'transparent',
      ring: l[0] === list ? 'inset 0 2px 0 var(--acc)' : 'none',
      color: l[0] === list ? 'var(--acc)' : 'var(--ink2)',
      pick: () => this.setState({ list: l[0], qf: 'all' })
    }));

    const views = [['grid', 'GRID'], ['heat', 'HEAT MAP']].map((v) => Object.assign({ label: v[1], on: v[0] === view, pick: () => this.setState({ view: v[0], ctx: '' }) }, seg(v[0] === view)));
    const densities = [['S', 'Compact rows'], ['M', 'Standard rows'], ['L', 'Large rows']].map((d) => Object.assign({ label: d[0], name: d[1], on: d[0] === density, pick: () => this.setState({ density: d[0] }) }, seg(d[0] === density)));

    const themes = [['bright', 'BRIGHT', '#FFFFFF'], ['dark', 'DARK', '#000000']].map((t) => Object.assign({ label: t[1], swatch: t[2], on: t[0] === theme, pick: () => this.setState({ theme: t[0] }) }, seg(t[0] === theme)));
    const texts = [['S', 'Small text', '10px'], ['M', 'Standard text', '12px'], ['L', 'Large text', '14px']].map((t) => Object.assign({ name: t[1], size: t[2], on: t[0] === text, pick: () => this.setState({ text: t[0] }) }, seg(t[0] === text)));
    const insts = [['all', 'All'], ['eq', 'Equity'], ['idx', 'Index'], ['etf', 'ETF'], ['bond', 'Bond'], ['trust', 'Trust'], ['cef', 'Closed Fund'], ['fut', 'Future']].map((t) => Object.assign({
      label: t[1],
      count: t[0] === 'all' ? listed.length : listed.filter((r) => typeOf(r) === t[0]).length,
      on: t[0] === inst,
      pick: () => this.setState({ inst: t[0] })
    }, seg(t[0] === inst)));
    const sectorDefs = (window.STS && window.STS.tdwl) ? [['all', 'All sectors']].concat(window.STS.tdwl.sectors()) : [['all', 'All sectors'], ['banks', 'Banks'], ['fin', 'Financial Services'], ['mat', 'Materials'], ['cap', 'Capital Goods'], ['cons', 'Consumer Durables & Apparel']];
    const sectors = sectorDefs.map((d) => {
      const members = inType.filter((r) => d[0] === 'all' || sectorMap[r[0]] === d[0]).filter(traded);
      const avg = members.length ? members.reduce((t, r) => t + r[4], 0) / members.length : 0;
      return {
        label: d[1],
        check: d[0] === sector ? '✓' : '',
        color: d[0] === sector ? 'var(--acc)' : 'var(--ink)',
        count: inType.filter((r) => d[0] === 'all' || sectorMap[r[0]] === d[0]).length,
        avg: members.length ? signed(avg, 2, '%') : '—',
        avgColor: tone(avg),
        pick: () => this.setState({ sector: d[0], sectorOpen: false })
      };
    });
    const sectorName = (sectorDefs.find((d) => d[0] === sector) || sectorDefs[0])[1];

    const filters = qfDefs.map((d) => {
      const on = d[0] === qf;
      return {
        label: d[1],
        count: searched.filter(d[3]).length,
        dot: d[2],
        on: on,
        bg: on ? 'var(--sel)' : 'var(--bg)',
        border: on ? 'var(--acc)' : 'var(--line3)',
        color: on ? 'var(--acc)' : 'var(--ink2)',
        pick: () => this.setState({ qf: d[0] })
      };
    });

    const groupDefs = [['price', 'Price', 3], ['book', 'Order book', 5], ['act', 'Activity', 2], ['cash', 'Cash flow', 4], ['sess', 'Session', 5], ['rng', 'Range bars', 2]];
    const groupWidths = { price: 208, book: 328, act: 200, cash: 396, sess: 304, rng: 230 };
    const groupToggles = groupDefs.map((d) => ({
      label: d[1],
      cols: d[2] + ' COLS',
      on: this.__mwCols().filter((c) => c[2] === d[0]).some((c) => !mwP.hidden[c[0]]),
      toggle: () => {
        const ids = this.__mwCols().filter((c) => c[2] === d[0]).map((c) => c[0]);
        const anyOn = ids.some((x) => !mwP.hidden[x]);
        const h = Object.assign({}, mwP.hidden); ids.forEach((x) => { if (anyOn) { h[x] = true; } else { delete h[x]; } });
        this.__mwSet({ hidden: h });
      }
    }));
    const onCount = groupDefs.filter((d) => groups[d[0]]).length;
    const minW = 286 + groupDefs.reduce((t, d) => t + (groups[d[0]] ? groupWidths[d[0]] : 0), 0);

    const mwG = this.__mwGrid(shown, rows, sel, (window.STS && window.STS.tdwl) ? window.STS.tdwl.names() : { banks: 'Banks', fin: 'Financial Services', mat: 'Materials', cap: 'Capital Goods', cons: 'Consumer Durables' });
    const czV = this.__mwPanel({ sel: sel, shown: shown });
    const focusOn = !!mwP.focus;
    const compactOn = focusOn || mwP.toolbar !== 'classic';
    const layV = { ticker: mwP.ticker && !focusOn, tabs: mwP.tabs && !focusOn, winbar: mwP.winbar && !focusOn, compact: compactOn, classic: !compactOn, bands: !!mwP.bands, headTop: mwP.bands ? '20px' : '0px' };
    const cbV = {
      mk: markets.map((m, i) => ({ value: String(i), label: m.label, selected: m.on })), onMk: (e) => { const m = markets[Number(e.target.value)]; if (m) { m.pick(); } },
      inst: insts.map((m, i) => ({ value: String(i), label: m.label + ' · ' + m.count, selected: m.on })), onInst: (e) => { const m = insts[Number(e.target.value)]; if (m) { m.pick(); } },
      sec: sectors.map((m, i) => ({ value: String(i), label: m.label + ' · ' + m.count, selected: m.check === '✓' })), onSec: (e) => { const m = sectors[Number(e.target.value)]; if (m) { m.pick(); } },
      qf: filters.map((m, i) => ({ value: String(i), label: (i ? '' : 'Filter: ') + m.label + ' · ' + m.count, selected: m.on })), onQf: (e) => { const m = filters[Number(e.target.value)]; if (m) { m.pick(); } },
      qfBd: qf === 'all' ? 'var(--line3)' : 'var(--acc)', qfInk: qf === 'all' ? 'var(--ink)' : 'var(--acc)',
      view: () => this.setState({ view: view === 'grid' ? 'heat' : 'grid', ctx: '' }), viewTxt: view === 'grid' ? 'HEAT MAP' : 'GRID',
      theme: () => { const t = (st.theme || 'bright') === 'dark' ? 'bright' : 'dark'; this.setState({ theme: t }); this.__mwSave(mwP, { theme: t }); },
      custom: () => this.setState({ czOpen: !st.czOpen, menu: '', ctx: '' }), customBg: st.czOpen ? 'var(--acc)' : 'var(--bg)', customInk: st.czOpen ? 'var(--onacc)' : 'var(--acc)',
      tasiBd: mwP.ticker && !focusOn ? 'var(--acc)' : 'var(--line3)', tasiBg: mwP.ticker && !focusOn ? 'var(--sel)' : 'var(--bg)', tasiInk: mwP.ticker && !focusOn ? 'var(--acc)' : 'var(--ink2)',
      focus: () => this.__mwSet({ focus: !focusOn }), focusOn: focusOn, focusTip: focusOn ? 'Exit focus mode' : 'Focus mode: hide strips and bars to show more rows',
      sizes: [['S', 'Small view: compact rows and small text'], ['M', 'Medium view: standard rows and text'], ['L', 'Large view: tall rows and large text']].map((z) => { const cur = (st.density === 'XS' ? 'S' : (st.density || 'M')); const on = z[0] === cur && (st.text || 'M') === z[0]; return { label: z[0], tip: z[1], on: on, bg: on ? 'var(--acc)' : 'transparent', ink: on ? 'var(--onacc)' : 'var(--ink2)', pick: () => { this.setState({ density: z[0], text: z[0] }); this.__mwSave(mwP, { density: z[0], text: z[0] }); } }; }),
      focusBg: focusOn ? 'var(--acc)' : 'var(--bg)', focusInk: focusOn ? 'var(--onacc)' : 'var(--ink)', focusBd: focusOn ? 'var(--acc)' : 'var(--line3)'
    };
    const arrow = sortDir > 0 ? '▲' : '▼';
    const sortBy = { none: () => this.setState({ sortKey: '', sortDir: 1 }) };
    const mark = {};
    Object.keys(cols).forEach((k) => {
      sortBy[k] = () => this.setState({ sortKey: k, sortDir: sortKey === k ? -sortDir : (k === 'sym' || k === 'bq' ? 1 : -1) });
      mark[k] = sortKey === k ? arrow : '';
    });

    const sum = (c) => shown.reduce((t, r) => t + r[c], 0);
    const net = sum(17);
    const adv = shown.filter((r) => r[4] > 0).length;
    const dec = shown.filter((r) => r[4] < 0).length;
    const unch = shown.length - adv - dec;

    const cm = this.ctxMenu(all, ctxSym, pins, togglePin);
    const toastVals = this.toastVals();
    const order = rows.map((r) => r.sym);
    const onKey = (e) => {
      const k = e.key;
      if (k === 'ContextMenu' || (k === 'F10' && e.shiftKey)) {
        e.preventDefault();
        const rowEl = e.currentTarget && e.currentTarget.querySelector('.rw[aria-pressed="true"]');
        this.openMenuAt({ currentTarget: rowEl || e.currentTarget, clientX: null, clientY: null }, sel || order[0]);
        return;
      }
      if (ctxSym && cm.accel && !e.ctrlKey && !e.altKey && !e.metaKey) {
        const fn = cm.accel[k.length === 1 ? k.toUpperCase() : k];
        if (fn) { e.preventDefault(); fn(); return; }
      }
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        e.preventDefault();
        if (!order.length) { return; }
        const i = order.indexOf(sel);
        const j = i < 0 ? 0 : Math.min(order.length - 1, Math.max(0, i + (k === 'ArrowDown' ? 1 : -1)));
        this.setState({ sel: order[j], ctx: '' });
      } else if (k === 'Enter') {
        e.preventDefault();
        this.setState({ card: !cardOpen, ctx: '' });
      } else if ((k === 'e' || k === 'E') && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        this.openXport({ tab: 'export', src: 'view' });
      } else if (k === 'Escape') {
        if ((this.state || {}).xp) { this.setState({ xp: null }); }
        this.setState({ card: false, ctx: '', menu: '', colsOpen: false, sectorOpen: false, aiOpen: false });
      }
    };

    return {
      menus: menus,
      ms: this.__msVals(),
      us: this.__usVals(list === 'us' ? shown : null).us,
      anyOpen: openMenu !== '' || ctxSym !== '' || colsOpen || sectorOpen || !!st.userMenu,
      cm: cm,
      um: (() => {
        const o = !!(this.state || {}).userMenu;
        const go = (t) => () => { this.setState({ userMenu: false }); this.__goProfile(t); };
        return {
          ...((window.STS && window.STS.user) ? window.STS.user.info() : { name: 'Guest', full: 'Guest', login: '', ini: 'G' }),
          // 2.5.3: the Tadawul session chip beside the time is part of this header (a chip added to it by a script was taken out by every redraw and put back a second later,
          // which made the time and the buttons beside it jump about 260 px left and right every second)
          ...(() => { const c = window.STS && window.STS.smartTicker && window.STS.smartTicker.chipInfo ? window.STS.smartTicker.chipInfo() : null; return c ? { sesDisp: c.on ? 'inline-flex' : 'none', sesTxt: c.txt, sesS: c.cls, sesTip: c.tip, sesTap: () => window.STS.toast(c.tip, { timeout: 10000 }) } : { sesDisp: 'none', sesTxt: '', sesS: '', sesTip: '', sesTap: () => {} }; })(),
          open: o, bg: o ? 'var(--sel)' : 'transparent', days: String(Math.max(0, Math.round((Date.UTC(2026, 11, 31) - (() => { const ry = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000); return Date.UTC(ry.getFullYear(), ry.getMonth(), ry.getDate()); })()) / 864e5))),
          toggle: () => this.setState({ userMenu: !o, menu: '', ctx: '' }),
          items: [['◉', 'My profile & account', '', 'account', 'var(--acc)'], ['⟳', 'Subscription & renewal', 'AI advisor', 'sub', 'var(--acc)'], ['✦', 'Relax zone · games', 'Billiards', 'relax', 'var(--ai)'], ['✦', 'AI diet planner', '', 'diet', 'var(--ai)'], ['⎋', 'Log out', '', 'logout', 'var(--dn)']]
            .map((x, i) => ({ ic: x[0], label: x[1], hint: x[2], icInk: x[4], ink: x[3] === 'logout' ? 'var(--dn)' : 'var(--ink)', rule: i === 4 ? 'var(--line)' : 'transparent', pick: x[3] === 'logout' ? () => { this.setState({ userMenu: false }); if (window.STS && window.STS.user && window.STS.user.logout) { window.STS.user.logout(); } else { this.__apiLogout(); } } : go(x[3]) }))
        };
      })(),
      ai: this.aiVals(this.mwAI(all.length ? all : allT, sel)),
      aiSel: () => this.setState({ aiSym: '', aiOpen: !(this.state || {}).aiOpen }),
      xv: this.xportVals({ shown: shown, all: all, pins: pins, sel: sel, groups: groups }),
      openExport: () => this.openXport({ tab: 'export', src: 'view' }),
      openAuctions: () => this.__goAuctions(),
      openLink: () => this.openXport({ tab: 'link' }),
      openFeed: () => this.openXport({ tab: 'feed' }),
      wv: this.windowVals(allT.concat(this.__usAll()), sel, pins),
      tm: this.tradeMenu(all.length ? all : allT, sel),
      toast: toastVals,
      closeMenus: () => this.setState({ menu: '', ctx: '', cmSub: '', cmFind: '', colsOpen: false, sectorOpen: false, userMenu: false }),
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro' + (mwP.palette === 'bo' ? ' cb' : ''),
      themes: themes,
      texts: texts,
      insts: insts,
      sectors: sectors,
      sectorOpen: sectorOpen,
      sectorLabel: sector === 'all' ? 'ALL SECTORS' : sectorName.toUpperCase(),
      sectorBorder: sectorOpen || sector !== 'all' ? 'var(--acc)' : 'var(--line3)',
      toggleSector: () => this.setState({ sectorOpen: !sectorOpen, colsOpen: false, menu: '', ctx: '' }),
      lists: lists,
      views: views,
      densities: densities,
      markets: markets,
      filters: filters,
      groupToggles: groupToggles,
      mw: mwG, cz: czV, lay: layV, cb: cbV, tx: this.__tpVals(), api: this.__apiVals(), ws: this.__wsVals(), set: this.__setVals(),
      newList: () => this.setState({ czOpen: true, czTab: 'lists' }),
      sortNone: () => this.setState({ sortKey: '', sortDir: 1 }),
      colsOpen: colsOpen,
      colsBorder: colsOpen ? 'var(--acc)' : 'var(--line3)',
      colsCount: onCount + '/' + groupDefs.length,
      toggleCols: () => this.setState({ colsOpen: !colsOpen, sectorOpen: false, menu: '', ctx: '' }),
      g: groups,
      minW: minW + 'px',
      fontSize: fontSize,
      isGrid: view === 'grid',
      isHeat: view === 'heat',
      rows: rows,
      tiles: tiles,
      onKey: onKey,
      q: q,
      onSearch: (e) => this.setState({ q: e.target.value }),
      empty: rows.length === 0,
      emptyText: list === 'my' && pins.length === 0 ? 'MY WATCH IS EMPTY · CLICK ☆ NEXT TO A SYMBOL TO ADD IT' : (inst !== 'all' && inst !== 'eq' ? 'NO ' + inst.toUpperCase() + ' INSTRUMENTS IN THIS LIST' : 'NO SYMBOLS MATCH'),
      count: rows.length,
      adv: adv,
      dec: dec,
      unch: unch,
      advFlex: String(adv || 0.0001),
      decFlex: String(dec || 0.0001),
      unchFlex: String(unch || 0.0001),
      sumVol: num(sum(10), 0),
      sumTov: plainInt(sum(11)),
      sumNet: plainInt(net),
      sumNetColor: tone(net),
      sumCashTov: plainInt(sum(20)),
      sumCashVol: num(sum(21), 0),
      sortBy: sortBy,
      mark: mark,
      sortLabel: sortKey ? (titles[sortKey] || ((this.__mwCols().find((c) => c[0] === sortKey) || [0, sortKey])[1]).toUpperCase()) + ' ' + arrow : 'DEFAULT'
    };
  }
}

return Component;
})() };
