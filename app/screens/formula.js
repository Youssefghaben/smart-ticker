VIEWS['formula'] = { label: "Formula builder", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', cur: 't_ma', name: 'MA crossover + RSI filter', kind: 'Strategy', interval: '1D',
    code: null, view: 'script', rtab: 'preview', menu: '', q: '', refQ: '', toast: '', drafts: {}, mine: null, importText: '', importLang: 'auto', importName: '', probOpen: true, genLang: 'pine', exportLang: 'pine', aiMsgs: [], aiInput: '', aiBusy: false, aiReady: null, optX: '', optY: '', review: null, reviewBusy: false
  };

  bars() {
    // 9408 ALBILAD SAUDI GROWTH ETF, daily, 08 Sep - 08 Oct 2026, read from the PRO 12 Pro Chart (approximate except 08 Oct).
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

  templates() {
    return [
      { id: 't_ma', name: 'MA crossover + RSI filter', kind: 'Strategy', code: '{ Fast EMA crosses the slow average, confirmed by RSI }\nInputs: Fast(2), Slow(4), RsiLen(7), StopPct(2.5);\nVars: FastMA(0), SlowMA(0), R(0);\n\nFastMA = XAverage(Close, Fast);\nSlowMA = Average(Close, Slow);\nR = RSI(Close, RsiLen);\n\nIf FastMA crosses above SlowMA and R > 35 then\n    Buy ("MA long") next bar at market;\nIf FastMA crosses below SlowMA then\n    Sell ("MA exit") next bar at market;\n\nSetStopLossPct(StopPct);\nPlot1(FastMA, "Fast EMA");\nPlot2(SlowMA, "Slow SMA");\n' },
      { id: 't_rsi', name: 'RSI reversal', kind: 'Strategy', code: '{ Buy when RSI climbs back out of oversold }\nInputs: Len(5), OverSold(30), Exit(60), StopPct(3);\n\nIf RSI(Close, Len) crosses above OverSold then\n    Buy ("RSI long") next bar at market;\nIf RSI(Close, Len) crosses above Exit then\n    Sell ("RSI exit") next bar at market;\n\nSetStopLossPct(StopPct);\nPlot1(RSI(Close, Len), "RSI");\nPlot2(OverSold, "Oversold");\n' },
      { id: 't_macd', name: 'MACD signal cross', kind: 'Strategy', code: '{ MACD crosses its signal line. Short lengths because the sample has 22 bars }\nInputs: Fast(5), Slow(13), Sig(4);\nVars: M(0), S(0);\n\nM = MACD(Close, Fast, Slow);\nS = XAverage(M, Sig);\n\nIf M crosses above S then\n    Buy ("MACD long") next bar at market;\nIf M crosses below S then\n    Sell ("MACD exit") next bar at market;\n\nPlot1(M, "MACD");\nPlot2(S, "Signal");\n' },
      { id: 't_don', name: 'Donchian breakout', kind: 'Strategy', code: '{ Breakout above the prior N-bar high, exit below the prior N-bar low }\nInputs: N(5), TargetPct(4);\n\nIf Close > Highest(High, N)[1] then\n    Buy ("Breakout") next bar at market;\nIf Close < Lowest(Low, N)[1] then\n    Sell ("Breakdown") next bar at market;\n\nSetProfitTargetPct(TargetPct);\nPlot1(Highest(High, N), "Upper");\nPlot2(Lowest(Low, N), "Lower");\n' },
      { id: 't_bb', name: 'Bollinger band touch', kind: 'Scan', code: '{ Flags closes outside the Bollinger bands }\nInputs: Len(10), Devs(2);\n\nIf Close < BollingerBand(Close, Len, -Devs) then\n    Alert("Close below lower band");\nIf Close > BollingerBand(Close, Len, Devs) then\n    Alert("Close above upper band");\n\nPlot1(BollingerBand(Close, Len, Devs), "Upper");\nPlot2(Average(Close, Len), "Middle");\nPlot3(BollingerBand(Close, Len, -Devs), "Lower");\n' },
      { id: 't_roc', name: 'Momentum oscillator', kind: 'Indicator', code: '{ Rate of change with a zero line }\nInputs: Len(9);\n\nPlot1(ROC(Close, Len), "ROC");\nPlot2(0, "Zero");\n' }
    ];
  }

  starterMine() {
    // The user's existing PRO 12 formulas, rewritten in PRO Script.
    return {
      m_engulf: { id: 'm_engulf', name: 'BullishEngulfing', kind: 'Scan', code: '{ Today\'s up candle engulfs yesterday\'s down candle }\nIf Close[1] < Open[1] and Close > Open\n    and Open <= Close[1] and Close >= Open[1] then\n    Alert("Bullish engulfing");\n' },
      m_obslow: { id: 'm_obslow', name: 'OVERBOUTHSLOW', kind: 'Indicator', code: '{ Slow stochastic with overbought line }\nInputs: Len(9), Smooth(3), OverBought(80);\n\nPlot1(Average(StochK(Len), Smooth), "Slow %K");\nPlot2(OverBought, "Overbought");\n\nIf Average(StochK(Len), Smooth) crosses below OverBought then\n    Alert("Leaving overbought");\n' },
      m_os: { id: 'm_os', name: 'over sold', kind: 'Alert', code: 'Inputs: Len(14), Level(30);\n\nIf RSI(Close, Len) < Level then\n    Alert("RSI oversold");\n' }
    };
  }

  blank(kind) {
    return {
      Indicator: '{ New indicator }\nInputs: Len(10);\n\nPlot1(Average(Close, Len), "Average");\n',
      Scan: '{ New scan }\nIf Close > Average(Close, 10) then\n    Alert("Above the 10-bar average");\n',
      Strategy: '{ New strategy }\nInputs: Len(5), StopPct(3);\n\nIf Close crosses above Average(Close, Len) then\n    Buy next bar at market;\nIf Close crosses below Average(Close, Len) then\n    Sell next bar at market;\n\nSetStopLossPct(StopPct);\n',
      Alert: '{ New alert }\nIf RSI(Close, 14) < 30 then\n    Alert("RSI below 30");\n'
    }[kind];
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
  // ===================== Importers: foreign language -> PRO Script =====================
  langCatalog() {
    // id, label, short, file extension, can import, can export, one-line description
    return [
      ['script', 'PRO Script', 'PRO', 'pro', true, true, 'Smart Ticker native · EasyLanguage-style'],
      ['el', 'EasyLanguage', 'EL', 'els.txt', true, true, 'TradeStation · MultiCharts'],
      ['pine', 'Pine Script v5', 'PINE', 'pine', true, true, 'TradingView'],
      ['ms', 'MetaStock', 'MS', 'mfl.txt', true, true, 'MetaStock formula language'],
      ['afl', 'AmiBroker AFL', 'AFL', 'afl', true, true, 'AmiBroker formula language'],
      ['ninja', 'NinjaScript C#', 'C#', 'cs', false, true, 'NinjaTrader 8 strategy / indicator'],
      ['python', 'Python', 'PY', 'py', true, true, 'pandas + pandas_ta'],
      ['english', 'Plain English', 'EN', 'txt', false, true, 'Readable description']
    ];
  }

  detectLang(src) {
    const s = src || '';
    if (/import\s+pandas|\bdf\[\s*["']|pandas_ta|def\s+\w+\(/.test(s)) { return 'python'; }
    if (/\/\/@version|\bta\.\w+\(|\bstrategy\.(entry|close|exit)|\bindicator\(|\binput\.(int|float)/.test(s)) { return 'pine'; }
    if (/\bParam\s*\(|\bApplyStop\s*\(|^\s*(Buy|Sell|Short|Cover)\s*=/im.test(s) || /\bPlot\s*\(.*\bcolor\w+/i.test(s)) { return 'afl'; }
    if (/:=/.test(s) || /\bMov\s*\(|\bRef\s*\(\s*[^,]+,\s*-\d+\s*\)/i.test(s)) { return 'ms'; }
    if (/\b(FastK|RateOfChange|AvgTrueRange|AbsValue|MaxList|MinList)\s*\(|\bSell\s+Short\b|\bBuy\s+to\s+Cover\b|\bSetStopShare\b|\bEasyLanguage\b/i.test(s)) { return 'el'; }
    return 'script';
  }

  sampleCode(lang) {
    return {
      script: '{ PRO Script }\nInputs: Len(10);\nIf Close crosses above Average(Close, Len) then\n    Buy next bar at market;\nIf Close crosses below Average(Close, Len) then\n    Sell next bar at market;\nPlot1(Average(Close, Len), "SMA");\n',
      el: '{ TradeStation EasyLanguage }\nInputs: Length(14), OverSold(30), OverBought(70);\nVars: MyRSI(0);\nMyRSI = RSI(Close, Length);\nIf MyRSI crosses over OverSold then Buy ("RSI LE") next bar at market;\nIf MyRSI crosses over OverBought then Sell ("RSI LX") next bar at market;\nIf AbsValue(Close - Close[1]) > AvgTrueRange(10) * 2 then Alert("Big move");\nPlot1(MyRSI, "RSI");\n',
      pine: '//@version=5\nstrategy("EMA cross", overlay = true)\nfastLen = input.int(9, "Fast")\nslowLen = input.int(21, "Slow")\nfastMA = ta.ema(close, fastLen)\nslowMA = ta.sma(close, slowLen)\nif ta.crossover(fastMA, slowMA) and ta.rsi(close, 14) > 40\n    strategy.entry("Long", strategy.long)\nif ta.crossunder(fastMA, slowMA)\n    strategy.close("Long")\nplot(fastMA, "Fast", color.blue)\nplot(slowMA, "Slow", color.orange)\n',
      ms: '{ MetaStock }\nPeriods := Input("Periods", 2, 200, 20);\nUpper := BBandTop(C, Periods, S, 2);\nLower := BBandBot(C, Periods, S, 2);\n{ Expert Advisor · alert }\nCross(Lower, C) {Close below lower band};\n{ Indicator plots }\nUpper; Mov(C, Periods, S); Lower;\n',
      afl: '// AmiBroker AFL\nFast = Param("Fast", 5, 1, 50, 1);\nSlow = Param("Slow", 13, 2, 100, 1);\nBuy = Cross(EMA(C, Fast), EMA(C, Slow)) AND RSI(7) > 40;\nSell = Cross(EMA(C, Slow), EMA(C, Fast));\nApplyStop(stopTypeLoss, stopModePercent, 3);\nPlot(EMA(C, Fast), "Fast", colorBlue);\nPlot(EMA(C, Slow), "Slow", colorRed);\n',
      python: '# Python · pandas + pandas_ta\nimport pandas_ta as ta\n\ndef run(df, length=20, devs=2):\n    out = pd.DataFrame(index=df.index)\n    mid = ta.sma(df["close"], length)\n    upper = mid + devs * ta.stdev(df["close"], length)\n    out["buy"] = cross_above(df["close"], upper)\n    out["sell"] = df["close"] < mid\n    out["Upper"] = upper\n    out["Mid"] = mid\n    return out\n'
    }[lang] || '';
  }

  importCode(src, langIn) {
    const lang = langIn === 'auto' ? this.detectLang(src) : langIn;
    const report = [];
    const add = (line, status, text, note) => report.push({ line: line, status: status, text: (text || '').trim().slice(0, 90), note: note || '' });
    if (lang === 'script' || lang === 'el') {
      let out = src;
      if (lang === 'el') {
        const ren = [[/\bFastK\s*\(/gi, 'StochK(', 'FastK → StochK'], [/\bRateOfChange\s*\(/gi, 'ROC(', 'RateOfChange → ROC'], [/\bAvgTrueRange\s*\(/gi, 'ATR(', 'AvgTrueRange → ATR'], [/\bAbsValue\s*\(/gi, 'Abs(', 'AbsValue → Abs'], [/\bMaxList\s*\(/gi, 'Max(', 'MaxList → Max'], [/\bMinList\s*\(/gi, 'Min(', 'MinList → Min'], [/\bSell\s+Short\b/gi, 'SellShort', 'Sell Short → SellShort'], [/\bBuy\s+to\s+Cover\b/gi, 'BuyToCover', 'Buy To Cover → BuyToCover'], [/\bVariables\s*:/gi, 'Vars:', 'Variables: → Vars:'], [/\bInput\s*:/gi, 'Inputs:', 'Input: → Inputs:']];
        ren.forEach((r) => { if (r[0].test(out)) { add(0, 'ok', r[2], 'Renamed for PRO Script'); } r[0].lastIndex = 0; out = out.replace(r[0], r[1]); });
        out = out.replace(/\bSetStopShare\s*;\s*SetStopLoss\s*\(\s*EntryPrice\s*\*\s*\(([^;]*)\)\s*\/\s*100\s*\)\s*;[^\n]*/gi, (m, x) => { add(0, 'ok', 'SetStopLoss(EntryPrice * …)', 'Converted to SetStopLossPct'); return 'SetStopLossPct(' + x + ');'; });
        out = out.replace(/\bSetStopShare\s*;\s*SetProfitTarget\s*\(\s*EntryPrice\s*\*\s*\(([^;]*)\)\s*\/\s*100\s*\)\s*;[^\n]*/gi, (m, x) => { add(0, 'ok', 'SetProfitTarget(EntryPrice * …)', 'Converted to SetProfitTargetPct'); return 'SetProfitTargetPct(' + x + ');'; });
        out = out.replace(/^\s*SetStopShare\s*;\s*$/gim, '');
        out = out.replace(/\bSetStopLoss\s*\(([^;]*)\)\s*;/gi, (m) => { add(0, 'skip', m, 'Dollar stops differ — add SetStopLossPct(…) instead'); return '{ ' + m.replace(/[{}]/g, '') + ' }'; });
        out = out.replace(/\bSetProfitTarget\s*\(([^;]*)\)\s*;/gi, (m) => { add(0, 'skip', m, 'Dollar targets differ — add SetProfitTargetPct(…) instead'); return '{ ' + m.replace(/[{}]/g, '') + ' }'; });
      }
      const p = this.parse(out);
      if (!report.length) { add(0, p.errors.length ? 'approx' : 'ok', lang === 'el' ? 'EasyLanguage' : 'PRO Script', p.errors.length ? p.errors.length + ' line(s) need attention after import' : 'Reads as-is'); }
      return { lang: lang, code: out.replace(/\s*$/, '\n'), report: report };
    }

    // ---------- shared expression transpiler ----------
    const pascal = (s) => { let t = s.replace(/^_+/, ''); if (/_/.test(t)) { t = t.split('_').filter((w) => w).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(''); } else { t = t.charAt(0).toUpperCase() + t.slice(1); } if (/^(Open|High|Low|Close|O|H|L|C|V|Volume|If|Then|And|Or|Not|Buy|Sell|Alert|Begin|End|Inputs|Vars)$/i.test(t)) { t = t + 'V'; } return t; };
    const names = {};
    const nm = (s) => { if (names[s]) { return names[s]; } names[s] = lang === 'ms' || lang === 'afl' ? (/^(C|O|H|L|V|Close|Open|High|Low)$/i.test(s) ? s + 'V' : s) : pascal(s); return names[s]; };
    const lex = (s) => {
      const t = []; let i = 0;
      while (i < s.length) {
        const ch = s[i];
        if (/\s/.test(ch)) { i++; continue; }
        if (ch === '"' || ch === "'") { let j = i + 1; while (j < s.length && s[j] !== ch) { j++; } t.push({ k: 'str', v: s.slice(i + 1, j) }); i = j + 1; continue; }
        if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(s[i + 1] || ''))) { let j = i; while (j < s.length && /[0-9.eE]/.test(s[j])) { j++; } t.push({ k: 'num', v: parseFloat(s.slice(i, j)) }); i = j; continue; }
        if (/[A-Za-z_]/.test(ch)) { let j = i; while (j < s.length && /[A-Za-z0-9_.]/.test(s[j])) { j++; } let w = s.slice(i, j); if (w.endsWith('.')) { w = w.slice(0, -1); j--; } t.push({ k: 'id', v: w }); i = j; continue; }
        const two = s.slice(i, i + 2);
        if (['==', '!=', '<=', '>=', '<>', '&&', '||', ':='].indexOf(two) >= 0) { t.push({ k: 'op', v: two }); i += 2; continue; }
        t.push({ k: 'op', v: ch }); i++;
      }
      t.push({ k: 'eof', v: '' });
      return t;
    };
    const parseX = (s) => {
      const T = lex(s); let p = 0;
      const pk = () => T[p]; const nx = () => T[p++];
      const isO = (v) => T[p].k === 'op' && T[p].v === v;
      const isW = (w) => T[p].k === 'id' && T[p].v.toLowerCase() === w;
      const need = (v) => { if (!isO(v)) { throw new Error('expected ' + v); } nx(); };
      const prim = () => {
        const k = pk();
        if (k.k === 'num') { nx(); return { t: 'num', v: k.v }; }
        if (k.k === 'str') { nx(); return { t: 'str', v: k.v }; }
        if (k.k === 'id') { nx(); return { t: 'id', v: k.v }; }
        if (isO('(')) { nx(); const e = orE(); need(')'); return { t: 'par', e: e }; }
        if (isO('%')) { nx(); return { t: 'id', v: '%' }; }
        throw new Error('unexpected "' + k.v + '"');
      };
      const post = () => {
        let e = prim();
        for (;;) {
          if (isO('(')) { nx(); const a = []; if (!isO(')')) { a.push(namedArg()); while (isO(',')) { nx(); a.push(namedArg()); } } need(')'); e = { t: 'call', f: e, a: a }; continue; }
          if (isO('[')) { nx(); const ix = orE(); need(']'); e = { t: 'idx', o: e, i: ix }; continue; }
          if (isO('.') && T[p + 1].k === 'id') { nx(); e = { t: 'mem', o: e, m: nx().v }; continue; }
          break;
        }
        return e;
      };
      const namedArg = () => { if (pk().k === 'id' && T[p + 1].k === 'op' && T[p + 1].v === '=' && !(T[p + 2].k === 'op' && T[p + 2].v === '=')) { const n = nx().v; nx(); return { t: 'named', n: n, e: orE() }; } return orE(); };
      const un = () => { if (isO('-')) { nx(); return { t: 'neg', e: un() }; } if (isO('+')) { nx(); return un(); } return post(); };
      const mul = () => { let a = un(); while (isO('*') || isO('/')) { const o = nx().v; a = { t: 'bin', o: o, a: a, b: un() }; } return a; };
      const addE = () => { let a = mul(); while (isO('+') || isO('-')) { const o = nx().v; a = { t: 'bin', o: o, a: a, b: mul() }; } return a; };
      const cmp = () => { const a = addE(); for (const o of ['==', '!=', '<>', '<=', '>=', '<', '>', '=']) { if (isO(o)) { nx(); return { t: 'bin', o: o, a: a, b: addE() }; } } return a; };
      const notE = () => { if (isW('not') || isO('!') || isO('~')) { nx(); return { t: 'not', e: notE() }; } return cmp(); };
      const andE = () => { let a = notE(); while (isW('and') || isO('&&') || isO('&')) { nx(); a = { t: 'bin', o: 'and', a: a, b: notE() }; } return a; };
      const orE = () => { let a = andE(); while (isW('or') || isO('||') || isO('|')) { nx(); a = { t: 'bin', o: 'or', a: a, b: andE() }; } return a; };
      const e = orE();
      if (pk().k !== 'eof') { throw new Error('unexpected "' + pk().v + '"'); }
      return e;
    };
    const notes = [];
    const fieldOf = (v) => {
      const u = v.toLowerCase();
      const m = { close: 'Close', open: 'Open', high: 'High', low: 'Low' };
      if (lang === 'ms' || lang === 'afl') { Object.assign(m, { c: 'Close', o: 'Open', h: 'High', l: 'Low' }); }
      if (m[u]) { return m[u]; }
      if (u === 'hlc3' || u === 'avg' || u === 'typical') { return '((High + Low + Close) / 3)'; }
      if (u === 'hl2') { return '((High + Low) / 2)'; }
      if (u === 'true') { return 'true'; } if (u === 'false') { return 'false'; }
      if (u === 'volume' || u === 'v') { throw new Error('volume is not available in Smart Ticker formulas yet'); }
      return null;
    };
    const wrap = (s) => (/^[A-Za-z_][A-Za-z0-9_]*(\[\d+\])?$|^[A-Za-z_]\w*\([^()]*(\([^()]*\))*[^()]*\)$|^\(.*\)$|^[0-9.]+$/.test(s) ? s : '(' + s + ')');
    const numOf = (e) => (e.t === 'num' ? e.v : e.t === 'neg' && e.e.t === 'num' ? -e.e.v : null);
    const em = (e) => {
      switch (e.t) {
        case 'num': return String(e.v);
        case 'str': return '"' + e.v + '"';
        case 'par': return '(' + em(e.e) + ')';
        case 'neg': return '-' + wrap(em(e.e));
        case 'not': return 'not ' + wrap(em(e.e));
        case 'named': return em(e.e);
        case 'bin': {
          const o = { '==': '=', '!=': '<>', '<>': '<>', '=': '=', and: 'and', or: 'or' }[e.o] || e.o;
          const side = (x) => (x.t === 'bin' && (x.o === 'and' || x.o === 'or') && x.o !== e.o ? '(' + em(x) + ')' : em(x));
          return side(e.a) + ' ' + o + ' ' + side(e.b);
        }
        case 'id': { const f = fieldOf(e.v); if (f) { return f; } if (/\./.test(e.v)) { throw new Error(e.v + ' is not supported'); } return nm(e.v); }
        case 'idx': {
          if (lang === 'python' && e.o.t === 'id' && e.o.v === 'df' && e.i.t === 'str') { const f = fieldOf(e.i.v); if (!f) { throw new Error('column ' + e.i.v); } return f; }
          const n = numOf(e.i); if (n == null) { throw new Error('bars-ago offset must be a number'); } return wrap(em(e.o)) + '[' + n + ']';
        }
        case 'mem': throw new Error('.' + e.m + ' is not supported');
        case 'call': return emCall(e);
        default: throw new Error('cannot read this expression');
      }
    };
    const A = (e, i) => em(e.a[i]);
    const emCall = (e) => {
      // python method chains
      if (e.f.t === 'mem') {
        const m = e.f.m.toLowerCase(); const base = e.f.o;
        if (m === 'shift') { return wrap(em(base)) + '[' + (numOf(e.a[0]) || 1) + ']'; }
        if (m === 'abs') { return 'Abs(' + em(base) + ')'; }
        if ((m === 'max' || m === 'min' || m === 'mean' || m === 'std') && base.t === 'call' && base.f.t === 'mem' && base.f.m === 'rolling') { const s = em(base.f.o); const n = A(base, 0); return { max: 'Highest', min: 'Lowest', mean: 'Average', std: 'StdDev' }[m] + '(' + s + ', ' + n + ')'; }
        throw new Error('.' + e.f.m + '() is not supported');
      }
      let f = e.f.t === 'id' ? e.f.v : ''; let fl = f.toLowerCase();
      if (lang === 'python' && /\.(shift|abs)$/.test(fl) && !/^(ta|np|pd|math)\./.test(fl)) { const base = { t: 'id', v: f.slice(0, f.lastIndexOf('.')) }; return emCall({ t: 'call', f: { t: 'mem', o: base, m: f.slice(f.lastIndexOf('.') + 1) }, a: e.a }); }
      const a = e.a.map((x) => (x.t === 'named' ? x : x));
      const pos = a.filter((x) => x.t !== 'named'); const P = (i) => em(pos[i]);
      const map = {
        pine: {
          'ta.sma': () => 'Average(' + P(0) + ', ' + P(1) + ')', 'ta.ema': () => 'XAverage(' + P(0) + ', ' + P(1) + ')', 'ta.wma': () => 'WAverage(' + P(0) + ', ' + P(1) + ')', 'ta.rsi': () => 'RSI(' + P(0) + ', ' + P(1) + ')',
          'ta.crossover': () => wrap(P(0)) + ' crosses above ' + wrap(P(1)), 'ta.crossunder': () => wrap(P(0)) + ' crosses below ' + wrap(P(1)),
          'ta.highest': () => (pos.length === 1 ? 'Highest(High, ' + P(0) + ')' : 'Highest(' + P(0) + ', ' + P(1) + ')'), 'ta.lowest': () => (pos.length === 1 ? 'Lowest(Low, ' + P(0) + ')' : 'Lowest(' + P(0) + ', ' + P(1) + ')'),
          'ta.stdev': () => 'StdDev(' + P(0) + ', ' + P(1) + ')', 'ta.atr': () => { notes.push('ATR: Pine uses Wilder smoothing, Smart Ticker uses a simple average'); return 'ATR(' + P(0) + ')'; }, 'ta.cci': () => 'CCI(' + P(1) + ')', 'ta.roc': () => 'ROC(' + P(0) + ', ' + P(1) + ')', 'ta.mom': () => 'Momentum(' + P(0) + ', ' + P(1) + ')',
          'ta.stoch': () => 'StochK(' + P(3) + ')', 'math.abs': () => 'Abs(' + P(0) + ')', 'math.max': () => 'Max(' + P(0) + ', ' + P(1) + ')', 'math.min': () => 'Min(' + P(0) + ', ' + P(1) + ')', nz: () => P(0)
        },
        ms: {
          mov: () => { const t = (pos[2] && pos[2].t === 'id' ? pos[2].v : 'S').toUpperCase(); return (t[0] === 'E' ? 'XAverage(' : t[0] === 'W' ? 'WAverage(' : 'Average(') + P(0) + ', ' + P(1) + ')'; },
          rsi: () => (pos.length === 1 ? 'RSI(Close, ' + P(0) + ')' : 'RSI(' + P(0) + ', ' + P(1) + ')'), cross: () => wrap(P(0)) + ' crosses above ' + wrap(P(1)),
          ref: () => { const n = numOf(pos[1]); if (n == null || n > 0) { throw new Error('Ref needs a negative number of bars'); } return wrap(P(0)) + '[' + (-n) + ']'; },
          hhv: () => 'Highest(' + P(0) + ', ' + P(1) + ')', llv: () => 'Lowest(' + P(0) + ', ' + P(1) + ')', stdev: () => 'StdDev(' + P(0) + ', ' + P(1) + ')', atr: () => { notes.push('ATR: MetaStock uses Wilder smoothing, Smart Ticker uses a simple average'); return 'ATR(' + P(0) + ')'; },
          cci: () => 'CCI(' + P(0) + ')', roc: () => { if (pos[2] && pos[2].t === 'id' && pos[2].v.toLowerCase() === '$') { throw new Error('ROC in points ($) is not supported; use %'); } return 'ROC(' + P(0) + ', ' + P(1) + ')'; },
          mo: () => { notes.push('Mo(): MetaStock momentum is a ratio; Smart Ticker Momentum is a difference'); return pos.length === 1 ? 'Momentum(Close, ' + P(0) + ')' : 'Momentum(' + P(0) + ', ' + P(1) + ')'; },
          stoch: () => (pos[1] && numOf(pos[1]) > 1 ? 'Average(StochK(' + P(0) + '), ' + P(1) + ')' : 'StochK(' + P(0) + ')'),
          bbandtop: () => 'BollingerBand(' + P(0) + ', ' + P(1) + ', ' + P(3) + ')', bbandbot: () => 'BollingerBand(' + P(0) + ', ' + P(1) + ', -' + wrap(P(3)) + ')',
          abs: () => 'Abs(' + P(0) + ')', max: () => 'Max(' + P(0) + ', ' + P(1) + ')', min: () => 'Min(' + P(0) + ', ' + P(1) + ')'
        },
        afl: {
          ma: () => 'Average(' + P(0) + ', ' + P(1) + ')', ema: () => 'XAverage(' + P(0) + ', ' + P(1) + ')', wma: () => 'WAverage(' + P(0) + ', ' + P(1) + ')',
          rsi: () => 'RSI(Close, ' + (pos.length ? P(0) : '14') + ')', rsia: () => 'RSI(' + P(0) + ', ' + P(1) + ')', cross: () => wrap(P(0)) + ' crosses above ' + wrap(P(1)),
          ref: () => { const n = numOf(pos[1]); if (n == null || n > 0) { throw new Error('Ref needs a negative number of bars'); } return wrap(P(0)) + '[' + (-n) + ']'; },
          hhv: () => 'Highest(' + P(0) + ', ' + P(1) + ')', llv: () => 'Lowest(' + P(0) + ', ' + P(1) + ')', stdev: () => 'StdDev(' + P(0) + ', ' + P(1) + ')', atr: () => { notes.push('ATR: AmiBroker uses Wilder smoothing, Smart Ticker uses a simple average'); return 'ATR(' + P(0) + ')'; },
          cci: () => 'CCI(' + (pos.length ? P(0) : '14') + ')', roc: () => 'ROC(' + P(0) + ', ' + P(1) + ')',
          macd: () => 'MACD(Close, ' + (pos.length ? P(0) : '12') + ', ' + (pos.length > 1 ? P(1) : '26') + ')', signal: () => 'XAverage(MACD(Close, ' + (pos.length ? P(0) : '12') + ', ' + (pos.length > 1 ? P(1) : '26') + '), ' + (pos.length > 2 ? P(2) : '9') + ')',
          bbandtop: () => 'BollingerBand(' + P(0) + ', ' + P(1) + ', ' + P(2) + ')', bbandbot: () => 'BollingerBand(' + P(0) + ', ' + P(1) + ', -' + wrap(P(2)) + ')',
          stochk: () => (pos.length > 1 && numOf(pos[1]) > 1 ? 'Average(StochK(' + P(0) + '), ' + P(1) + ')' : 'StochK(' + (pos.length ? P(0) : '14') + ')'),
          abs: () => 'Abs(' + P(0) + ')', max: () => 'Max(' + P(0) + ', ' + P(1) + ')', min: () => 'Min(' + P(0) + ', ' + P(1) + ')'
        },
        python: {
          'ta.sma': () => 'Average(' + P(0) + ', ' + P(1) + ')', 'ta.ema': () => 'XAverage(' + P(0) + ', ' + P(1) + ')', 'ta.wma': () => 'WAverage(' + P(0) + ', ' + P(1) + ')', 'ta.rsi': () => 'RSI(' + P(0) + ', ' + P(1) + ')',
          'ta.stdev': () => 'StdDev(' + P(0) + ', ' + P(1) + ')', 'ta.roc': () => 'ROC(' + P(0) + ', ' + P(1) + ')', 'ta.mom': () => 'Momentum(' + P(0) + ', ' + P(1) + ')',
          'ta.atr': () => 'ATR(' + P(3) + ')', 'ta.cci': () => 'CCI(' + P(3) + ')', cross_above: () => wrap(P(0)) + ' crosses above ' + wrap(P(1)), cross_below: () => wrap(P(0)) + ' crosses below ' + wrap(P(1)),
          stoch_k: () => 'StochK(' + P(1) + ')', 'np.maximum': () => 'Max(' + P(0) + ', ' + P(1) + ')', 'np.minimum': () => 'Min(' + P(0) + ', ' + P(1) + ')', abs: () => 'Abs(' + P(0) + ')'
        }
      }[lang] || {};
      const fn = map[fl] || map[f];
      if (!fn) { throw new Error((f || 'this function') + '() has no Smart Ticker equivalent yet'); }
      return fn();
    };
    const X = (s) => em(parseX(s));

    const inputs = []; const vars = []; const body = []; const plots = []; const risk = [];
    const addInput = (n, def) => { const k = nm(n); if (!inputs.some((d) => d[0] === k)) { inputs.push([k, def]); } return k; };
    const addVar = (n) => { const k = nm(n); if (!vars.some((d) => d === k) && !inputs.some((d) => d[0] === k)) { vars.push(k); } return k; };
    const lines = src.replace(/\r/g, '').split('\n');

    if (lang === 'pine') {
      const shortIds = {};
      let i = 0;
      const indentOf = (l) => l.match(/^\s*/)[0].replace(/\t/g, '    ').length;
      const action = (t, ln) => {
        let m;
        if ((m = t.match(/^strategy\.entry\s*\(\s*["']([^"']*)["']\s*,\s*strategy\.(long|short)/))) { if (m[2] === 'short') { shortIds[m[1]] = 1; } return (m[2] === 'long' ? 'Buy' : 'SellShort') + ' ("' + m[1] + '") next bar at market;'; }
        if ((m = t.match(/^strategy\.close\s*\(\s*["']([^"']*)["']/))) { return (shortIds[m[1]] ? 'BuyToCover' : 'Sell') + ' ("' + m[1] + ' exit") next bar at market;'; }
        if (/^strategy\.close_all\s*\(/.test(t)) { return 'Sell next bar at market;'; }
        if ((m = t.match(/^alert\s*\(\s*["']([^"']*)["']/))) { return 'Alert("' + m[1] + '");'; }
        if ((m = t.match(/^([A-Za-z_]\w*)\s*:?=\s*(.+)$/))) { const k = addVar(m[1]); return k + ' = ' + X(m[2]) + ';'; }
        throw new Error('this action is not supported');
      };
      while (i < lines.length) {
        const rawL = lines[i]; const ln = i + 1; const t = rawL.replace(/\/\/.*$/, '').trim(); i++;
        if (!t) { if (/^\s*\/\/(?!@)/.test(rawL)) { body.push('{ ' + rawL.trim().replace(/^\/\/\s*/, '').replace(/[{}]/g, '') + ' }'); } continue; }
        try {
          let m;
          if (/^(indicator|strategy|study)\s*\(/.test(t)) { add(ln, 'ok', t, 'Header — Smart Ticker keeps the name and type separately'); continue; }
          if ((m = t.match(/^([A-Za-z_]\w*)\s*=\s*input(?:\.(int|float))?\s*\(\s*(?:defval\s*=\s*)?(-?[0-9.]+)/))) { const k = addInput(m[1], parseFloat(m[3])); add(ln, 'ok', t, 'Input ' + k); continue; }
          if (/^[A-Za-z_]\w*\s*=\s*input\.(source|string|bool|color|timeframe|session)/.test(t)) { add(ln, 'skip', t, 'Only number inputs are supported'); continue; }
          if ((m = t.match(/^\[\s*(\w+)\s*,\s*(\w+)\s*,\s*(\w+)\s*\]\s*=\s*ta\.macd\s*\((.+)\)$/))) {
            const args = m[4].split(',').map((s) => s.trim()); const a = addVar(m[1]); const b = addVar(m[2]); const c = addVar(m[3]);
            body.push(a + ' = MACD(' + X(args[0]) + ', ' + X(args[1]) + ', ' + X(args[2]) + ');'); body.push(b + ' = XAverage(' + a + ', ' + X(args[3]) + ');'); body.push(c + ' = ' + a + ' - ' + b + ';');
            add(ln, 'ok', t, 'MACD split into line, signal and histogram'); continue;
          }
          if ((m = t.match(/^if\s+(.+)$/))) {
            const cond = X(m[1].replace(/^\((.*)\)$/, '$1')); const base = indentOf(rawL); const acts = [];
            while (i < lines.length && (lines[i].trim() === '' || indentOf(lines[i]) > base)) { const a = lines[i].replace(/\/\/.*$/, '').trim(); i++; if (a) { acts.push(action(a, i)); } }
            if (!acts.length) { throw new Error('the if block is empty'); }
            if (acts.length === 1) { body.push('If ' + cond + ' then'); body.push('    ' + acts[0]); } else { body.push('If ' + cond + ' then begin'); acts.forEach((a) => body.push('    ' + a)); body.push('end;'); }
            add(ln, 'ok', t, acts.length + ' action' + (acts.length > 1 ? 's' : '')); continue;
          }
          if ((m = t.match(/^plot\s*\((.+)\)$/))) {
            const parts = this.splitArgs(m[1]); const title = (parts.find((q) => /^title\s*=/.test(q)) || parts[1] || '').replace(/^title\s*=\s*/, '').replace(/["']/g, '');
            plots.push([X(parts[0]), /^[A-Za-z0-9 _%.-]+$/.test(title) && title ? title : 'Line ' + (plots.length + 1)]); add(ln, 'ok', t, 'Plot'); continue;
          }
          if ((m = t.match(/^alertcondition\s*\((.+)\)$/))) { const parts = this.splitArgs(m[1]); const title = ((parts.find((q) => /^title\s*=/.test(q)) || parts[1] || '"Alert"').replace(/^title\s*=\s*/, '')).replace(/["']/g, ''); body.push('If ' + X(parts[0]) + ' then'); body.push('    Alert("' + title + '");'); add(ln, 'ok', t, 'Alert'); continue; }
          if ((m = t.match(/^strategy\.exit\s*\((.+)\)$/))) {
            const sm = m[1].match(/stop\s*=\s*strategy\.position_avg_price\s*\*\s*\(\s*1\s*-\s*([A-Za-z_0-9.]+)\s*\/\s*100\s*\)/); const lm = m[1].match(/limit\s*=\s*strategy\.position_avg_price\s*\*\s*\(\s*1\s*\+\s*([A-Za-z_0-9.]+)\s*\/\s*100\s*\)/);
            if (sm) { risk.push('SetStopLossPct(' + X(sm[1]) + ');'); } if (lm) { risk.push('SetProfitTargetPct(' + X(lm[1]) + ');'); }
            add(ln, sm || lm ? 'ok' : 'skip', t, sm || lm ? 'Stop / target in %' : 'Only % stops based on the entry price are supported'); continue;
          }
          if (/^strategy\.(entry|close)/.test(t) || /^alert\s*\(/.test(t)) { body.push(action(t, ln)); add(ln, 'approx', t, 'Runs on every bar — no condition'); continue; }
          if (/^(bgcolor|barcolor|plotshape|plotchar|hline|fill|label\.|line\.|table\.|var\s+(label|line|table))/.test(t)) { add(ln, 'skip', t, 'Chart decoration — not needed in Smart Ticker'); continue; }
          if ((m = t.match(/^(?:var\s+)?(?:float\s+|int\s+|bool\s+)?([A-Za-z_]\w*)\s*:?=\s*(.+)$/))) { const k = addVar(m[1]); body.push(k + ' = ' + X(m[2]) + ';'); add(ln, 'ok', t, 'Variable ' + k); continue; }
          throw new Error('statement not recognised');
        } catch (err) { add(ln, 'skip', t, err.message); }
      }
    } else if (lang === 'ms' || lang === 'afl') {
      let txt = src.replace(/\r/g, '');
      if (lang === 'afl') { txt = txt.replace(/\/\*[\s\S]*?\*\//g, ''); }
      const stmts = []; let cur = ''; let line = 1; let startLine = 1; let section = '';
      for (let k = 0; k < txt.length; k++) {
        const ch = txt[k];
        if (lang === 'ms' && ch === '{') { const j = txt.indexOf('}', k); const c = txt.slice(k + 1, j < 0 ? txt.length : j); if (cur.trim()) { cur += '{' + c + '}'; } else { stmts.push({ sec: c, line: line }); } line += (c.match(/\n/g) || []).length; k = j < 0 ? txt.length : j; continue; }
        if (lang === 'afl' && ch === '/' && txt[k + 1] === '/') { const j = txt.indexOf('\n', k); k = (j < 0 ? txt.length : j) - 1; continue; }
        if (ch === '\n') { line++; }
        if (ch === ';') { if (cur.trim()) { stmts.push({ t: cur.trim(), line: startLine }); } cur = ''; startLine = line; continue; }
        if (!cur.trim()) { startLine = line; }
        cur += ch;
      }
      if (cur.trim()) { stmts.push({ t: cur.trim(), line: startLine }); }
      const orders = { BUY: [], SELL: [], SELLSHORT: [], BUYTOCOVER: [] }; const bare = []; let filterX = null; let hadAlertIf = false;
      stmts.forEach((s) => {
        if (s.sec != null) {
          const c = s.sec.toLowerCase(); let m;
          if (/buy to cover/.test(c)) { section = 'BUYTOCOVER'; } else if (/sell short/.test(c)) { section = 'SELLSHORT'; } else if (/buy order|\bbuy\b/.test(c) && /order|system/.test(c)) { section = 'BUY'; } else if (/sell order/.test(c)) { section = 'SELL'; } else if (/alert|expert/.test(c)) { section = 'ALERT'; } else if (/plot/.test(c)) { section = 'PLOT'; }
          if ((m = s.sec.match(/maximum loss\s*([A-Za-z0-9_.]+)%/i))) { risk.push('SetStopLossPct(' + (/^[0-9.]+$/.test(m[1]) ? m[1] : nm(m[1])) + ');'); add(s.line, 'ok', s.sec, 'Stop loss %'); }
          if ((m = s.sec.match(/profit target\s*([A-Za-z0-9_.]+)%/i))) { risk.push('SetProfitTargetPct(' + (/^[0-9.]+$/.test(m[1]) ? m[1] : nm(m[1])) + ');'); add(s.line, 'ok', s.sec, 'Profit target %'); }
          return;
        }
        const t = s.t; let m;
        try {
          if (lang === 'ms') {
            if ((m = t.match(/^([A-Za-z_]\w*)\s*:=\s*Input\s*\(\s*"([^"]*)"\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*,\s*(-?[0-9.]+)\s*\)$/i))) { const k = addInput(m[1], parseFloat(m[5])); add(s.line, 'ok', t, 'Input ' + k); return; }
            if ((m = t.match(/^([A-Za-z_]\w*)\s*:=\s*([\s\S]+)$/))) { const k = addVar(m[1]); body.push(k + ' = ' + X(m[2]) + ';'); add(s.line, 'ok', t, 'Variable ' + k); return; }
            const label = (t.match(/\{([^}]*)\}\s*$/) || [])[1]; const expr = t.replace(/\{[^}]*\}\s*$/, '').trim();
            if (section === 'PLOT') { plots.push([X(expr), (label || 'Line ' + (plots.length + 1)).trim()]); add(s.line, 'ok', t, 'Plot'); return; }
            if (orders[section]) { orders[section].push(X(expr)); add(s.line, 'ok', t, { BUY: 'Buy', SELL: 'Sell', SELLSHORT: 'Sell short', BUYTOCOVER: 'Buy to cover' }[section] + ' rule'); return; }
            if (section === 'ALERT') { body.push('If ' + X(expr) + ' then'); body.push('    Alert("' + (label || 'Alert').trim() + '");'); add(s.line, 'ok', t, 'Alert'); return; }
            bare.push({ e: expr, line: s.line, raw: t }); return;
          }
          // AFL
          if ((m = t.match(/^([A-Za-z_]\w*)\s*=\s*(?:Param|Optimize)\s*\(\s*"([^"]*)"\s*,\s*(-?[0-9.]+)/i))) { const k = addInput(m[1], parseFloat(m[3])); add(s.line, 'ok', t, 'Input ' + k); return; }
          if (/^(Buy|Sell|Short|Cover)\s*=\s*(False|0)\s*$/i.test(t)) { return; }
          if (/^(BuyPrice|SellPrice|ShortPrice|CoverPrice)\s*=/i.test(t)) { add(s.line, 'ok', t, 'Fill price — Smart Ticker fills at the next open'); return; }
          if (/^Plot\s*\(\s*C\s*,.*styleCandle/i.test(t)) { return; }
          if ((m = t.match(/^(Buy|Sell|Short|Cover)\s*=\s*([\s\S]+)$/i))) { const key = { buy: 'BUY', sell: 'SELL', short: 'SELLSHORT', cover: 'BUYTOCOVER' }[m[1].toLowerCase()]; orders[key].push(X(m[2])); add(s.line, 'ok', t, m[1] + ' rule'); return; }
          if ((m = t.match(/^Filter\s*=\s*([\s\S]+)$/i))) { filterX = { c: X(m[1]), line: s.line, t: t }; return; }
          if ((m = t.match(/^Plot\s*\(([\s\S]+)\)$/i))) { const parts = this.splitArgs(m[1]); plots.push([X(parts[0]), (parts[1] || '"Line ' + (plots.length + 1) + '"').replace(/["']/g, '') || 'Line']); add(s.line, 'ok', t, 'Plot'); return; }
          if ((m = t.match(/^ApplyStop\s*\(([\s\S]+)\)$/i))) { const parts = this.splitArgs(m[1]); if (/percent/i.test(parts[1] || '') && /loss/i.test(parts[0])) { risk.push('SetStopLossPct(' + X(parts[2]) + ');'); add(s.line, 'ok', t, 'Stop loss %'); } else if (/percent/i.test(parts[1] || '') && /profit/i.test(parts[0])) { risk.push('SetProfitTargetPct(' + X(parts[2]) + ');'); add(s.line, 'ok', t, 'Profit target %'); } else { add(s.line, 'skip', t, 'Only percent stops are supported'); } return; }
          if ((m = t.match(/^AlertIf\s*\(([\s\S]+)\)$/i))) { hadAlertIf = true; const parts = this.splitArgs(m[1]); body.push('If ' + X(parts[0]) + ' then'); body.push('    Alert("' + ((parts[2] || '"Alert"').replace(/["']/g, '') || 'Alert') + '");'); add(s.line, 'ok', t, 'Alert'); return; }
          if (/^(SetTradeDelays|SetPositionSize|SetOption|PlotShapes|SetChartOptions|_SECTION|_N|GraphXSpace|Title|SetBarsRequired)/i.test(t)) { add(s.line, 'skip', t, 'Platform setting — not needed in Smart Ticker'); return; }
          if ((m = t.match(/^([A-Za-z_]\w*)\s*=\s*([\s\S]+)$/))) { const k = addVar(m[1]); body.push(k + ' = ' + X(m[2]) + ';'); add(s.line, 'ok', t, 'Variable ' + k); return; }
          throw new Error('statement not recognised');
        } catch (err) { add(s.line, 'skip', t, err.message); }
      });
      if (filterX) { if (hadAlertIf) { add(filterX.line, 'ok', filterX.t, 'Exploration filter — covered by the alerts'); } else { body.push('If ' + filterX.c + ' then'); body.push('    Alert("Filter");'); add(filterX.line, 'ok', filterX.t, 'Exploration filter → alert'); } }
      if (lang === 'ms' && bare.length) {
        bare.forEach((b, bi) => {
          try {
            const pe = parseX(b.e); const isBool = (pe.t === 'bin' && ['==', '!=', '<>', '<=', '>=', '<', '>', '=', 'and', 'or'].indexOf(pe.o) >= 0) || (pe.t === 'call' && pe.f.t === 'id' && pe.f.v.toLowerCase() === 'cross') || pe.t === 'not';
            if (isBool) { body.push('If ' + em(pe) + ' then'); body.push('    Alert("Condition ' + (bi + 1) + '");'); add(b.line, 'approx', b.raw, 'True/false formula → alert (use it as a scan)'); }
            else { plots.push([em(pe), 'Line ' + (plots.length + 1)]); add(b.line, 'ok', b.raw, 'Indicator line'); }
          } catch (err) { add(b.line, 'skip', b.raw, err.message); }
        });
      }
      Object.keys(orders).forEach((k) => { if (orders[k].length) { body.push('If ' + orders[k].map((c) => (orders[k].length > 1 ? '(' + c + ')' : c)).join(' or ') + ' then'); body.push('    ' + { BUY: 'Buy', SELL: 'Sell', SELLSHORT: 'SellShort', BUYTOCOVER: 'BuyToCover' }[k] + ' next bar at market;'); } });
    } else if (lang === 'python') {
      lines.forEach((rawL, li) => {
        const ln = li + 1; const t = rawL.replace(/#(?![^"]*"\s*$).*$/, '').trim(); const cmt = (rawL.match(/#\s*"([^"]*)"/) || [])[1];
        if (!t) { return; }
        let m;
        try {
          if (/^(import|from)\s/.test(t)) { return; }
          if ((m = t.match(/^def\s+(\w+)\s*\(([^)]*)\)\s*:/))) {
            if (/^(cross_above|cross_below|stoch_k)$/.test(m[1])) { add(ln, 'ok', t, 'Helper — built into Smart Ticker'); return; }
            m[2].split(',').map((s) => s.trim()).forEach((pp) => { const q = pp.match(/^(\w+)\s*=\s*(-?[0-9.]+)$/); if (q) { addInput(q[1], parseFloat(q[2])); } });
            add(ln, 'ok', t, 'Parameters → inputs'); return;
          }
          if (/^return\b/.test(t) || /^out\s*=\s*pd\.DataFrame/.test(t) || /=\s*pd\.Series\(/.test(t) || /^(lo|hi),/.test(t) || /^return 100/.test(t)) { return; }
          if ((m = t.match(/^out\.attrs\[\s*["'](stop_loss_pct|profit_target_pct)["']\s*\]\s*=\s*(.+)$/))) { risk.push((m[1] === 'stop_loss_pct' ? 'SetStopLossPct(' : 'SetProfitTargetPct(') + X(m[2]) + ');'); add(ln, 'ok', t, 'Risk'); return; }
          if ((m = t.match(/^out\[\s*["']([^"']+)["']\s*\]\s*=\s*(.+)$/))) {
            const key = m[1].toLowerCase(); const act = { buy: 'Buy', sell: 'Sell', sell_short: 'SellShort', buy_to_cover: 'BuyToCover', short: 'SellShort', cover: 'BuyToCover', alert: 'ALERT' }[key];
            if (act === 'ALERT') { body.push('If ' + X(m[2]) + ' then'); body.push('    Alert("' + (cmt || 'Alert') + '");'); add(ln, 'ok', t, 'Alert'); return; }
            if (act) { body.push('If ' + X(m[2]) + ' then'); body.push('    ' + act + ' next bar at market;'); add(ln, 'ok', t, act + ' rule'); return; }
            plots.push([X(m[2]), m[1]]); add(ln, 'ok', t, 'Plot'); return;
          }
          if ((m = t.match(/^([A-Za-z_]\w*)\s*=\s*(.+)$/))) { const k = addVar(m[1]); body.push(k + ' = ' + X(m[2]) + ';'); add(ln, 'ok', t, 'Variable ' + k); return; }
          throw new Error('statement not recognised');
        } catch (err) { add(ln, 'skip', t, err.message); }
      });
    }
    // inputs referenced before declaration become inputs, not vars
    const out = [];
    out.push('{ Imported from ' + (this.langCatalog().find((q) => q[0] === lang) || [0, lang])[1] + ' }');
    if (inputs.length) { out.push('Inputs: ' + inputs.map((d) => d[0] + '(' + d[1] + ')').join(', ') + ';'); }
    if (vars.length) { out.push('Vars: ' + vars.map((v) => v + '(0)').join(', ') + ';'); }
    out.push('');
    body.forEach((b) => out.push(b));
    if (risk.length) { out.push(''); risk.forEach((r) => out.push(r)); }
    if (plots.length) { out.push(''); plots.slice(0, 9).forEach((p, k) => out.push('Plot' + (k + 1) + '(' + p[0] + ', "' + p[1].replace(/"/g, '') + '");')); }
    Array.from(new Set(notes)).forEach((n) => add(0, 'approx', 'Note', n));
    return { lang: lang, code: out.join('\n') + '\n', report: report };
  }

  splitArgs(s) {
    const out = []; let depth = 0; let cur = ''; let q = null;
    for (const ch of s) {
      if (q) { cur += ch; if (ch === q) { q = null; } continue; }
      if (ch === '"' || ch === "'") { q = ch; cur += ch; continue; }
      if (ch === '(' || ch === '[') { depth++; } else if (ch === ')' || ch === ']') { depth--; }
      if (ch === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue; }
      cur += ch;
    }
    if (cur.trim()) { out.push(cur.trim()); }
    return out;
  }

  // ===================== Extra exporters: EasyLanguage, AmiBroker AFL, NinjaScript =====================
  exportCode(prog, lang, meta) {
    if (lang === 'english') { return this.english(prog, meta).map((l, i) => (i + 1) + '. ' + l).join('\n') + '\n'; }
    if (lang === 'pine' || lang === 'ms' || lang === 'python') { return this.translate(prog, lang, meta) + '\n'; }
    const fx = (v) => String(Math.round(v * 10000) / 10000);
    const inputU = {}; prog.inputs.forEach((d) => { inputU[d.u] = d; });
    const varU = {}; prog.vars.forEach((d) => { varU[d.u] = d; });
    if (lang === 'script' || lang === 'el') {
      let s = this.translate(prog, 'es', meta);
      if (lang === 'el') {
        s = s.replace(/\bStochK\(/g, 'FastK(').replace(/\bROC\(/g, 'RateOfChange(').replace(/\bATR\(/g, 'AvgTrueRange(').replace(/\bAbs\(/g, 'AbsValue(').replace(/\bMax\(/g, 'MaxList(').replace(/\bMin\(/g, 'MinList(')
          .replace(/\bSellShort\b/g, 'Sell Short').replace(/\bBuyToCover\b/g, 'Buy To Cover')
          .replace(/SetStopLossPct\(([^;]+)\);/g, 'SetStopShare;\nSetStopLoss(EntryPrice * ($1) / 100);  { % of entry price }')
          .replace(/SetProfitTargetPct\(([^;]+)\);/g, 'SetStopShare;\nSetProfitTarget(EntryPrice * ($1) / 100);  { % of entry price }')
          .replace(/\bStochK\b/g, 'FastK');
        return '{ ' + meta.name + ' · TradeStation EasyLanguage (generated by Smart Ticker) }\n' + s + '\n';
      }
      return '{ ' + meta.name + ' · PRO Script }\n' + s + '\n';
    }
    const prec = (e) => (e.t === 'bin' ? ({ or: 1, and: 2, '>': 3, '<': 3, '>=': 3, '<=': 3, '=': 3, '<>': 3, '+': 4, '-': 4, '*': 5, '/': 5 }[e.op]) : 9);
    if (lang === 'afl') {
      const isClose = (e) => e.t === 'field' && e.name === 'Close';
      const ex = (e, pp) => {
        let s;
        switch (e.t) {
          case 'num': s = e.bool ? (e.v ? 'True' : 'False') : fx(e.v); break;
          case 'str': s = '"' + e.v + '"'; break;
          case 'paren': return ex(e.e, pp);
          case 'field': s = e.name.charAt(0); break;
          case 'id': s = (inputU[e.u] || varU[e.u] || e).name; break;
          case 'idx': s = 'Ref(' + ex(e.e, 0) + ', -' + e.n + ')'; break;
          case 'neg': s = '-' + ex(e.e, 6); break;
          case 'not': s = 'NOT ' + ex(e.e, 6); break;
          case 'cross': s = e.dir === 'above' ? 'Cross(' + ex(e.a, 0) + ', ' + ex(e.b, 0) + ')' : 'Cross(' + ex(e.b, 0) + ', ' + ex(e.a, 0) + ')'; break;
          case 'call': {
            const a = e.args.map((q) => ex(q, 0)); const g = e.args;
            s = ({
              AVERAGE: () => 'MA(' + a[0] + ', ' + a[1] + ')', XAVERAGE: () => 'EMA(' + a[0] + ', ' + a[1] + ')', WAVERAGE: () => 'WMA(' + a[0] + ', ' + a[1] + ')',
              RSI: () => (isClose(g[0]) ? 'RSI(' + a[1] + ')' : 'RSIa(' + a[0] + ', ' + a[1] + ')'), MACD: () => (isClose(g[0]) ? 'MACD(' + a[1] + ', ' + a[2] + ')' : '(EMA(' + a[0] + ', ' + a[1] + ') - EMA(' + a[0] + ', ' + a[2] + '))'),
              STOCHK: () => 'StochK(' + a[0] + ', 1)', CCI: () => 'CCI(' + a[0] + ')', ROC: () => 'ROC(' + a[0] + ', ' + a[1] + ')', MOMENTUM: () => '(' + a[0] + ' - Ref(' + a[0] + ', -' + a[1] + '))',
              ATR: () => 'MA(ATR(1), ' + a[0] + ')', STDDEV: () => 'StDev(' + a[0] + ', ' + a[1] + ')',
              BOLLINGERBAND: () => (g[2].t === 'neg' ? 'BBandBot(' + a[0] + ', ' + a[1] + ', ' + ex(g[2].e, 0) + ')' : 'BBandTop(' + a[0] + ', ' + a[1] + ', ' + a[2] + ')'),
              HIGHEST: () => 'HHV(' + a[0] + ', ' + a[1] + ')', LOWEST: () => 'LLV(' + a[0] + ', ' + a[1] + ')', ABS: () => 'abs(' + a[0] + ')', MAX: () => 'Max(' + a[0] + ', ' + a[1] + ')', MIN: () => 'Min(' + a[0] + ', ' + a[1] + ')'
            }[e.name] || (() => e.raw + '(' + a.join(', ') + ')'))();
            break;
          }
          case 'bin': { const p = prec(e); const o = { and: 'AND', or: 'OR', '=': '==', '<>': '!=' }[e.op] || e.op; s = ex(e.a, p) + ' ' + o + ' ' + ex(e.b, p + 0.5); return p < (pp || 0) ? '(' + s + ')' : s; }
          default: s = '?';
        }
        return s;
      };
      const L = ['// ' + meta.name + ' · AmiBroker AFL (generated by Smart Ticker)', '_SECTION_BEGIN("' + meta.name + '");'];
      prog.inputs.forEach((d) => L.push(d.name + ' = Param("' + d.name + '", ' + fx(d.def) + ', ' + fx(Math.min(d.def, 0)) + ', ' + fx(Math.max(d.def * 10, 100)) + ', ' + (Math.round(d.def) === d.def ? '1' : '0.1') + ');'));
      const ord = { BUY: [], SELL: [], SELLSHORT: [], BUYTOCOVER: [] }; const alerts = []; const plots = []; let risk = [];
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { L.push(s.name + ' = ' + ex(s.e, 0) + ';'); }
        else if (s.t === 'if') { const c = s.always ? 'True' : ex(s.cond, 0); s.then.forEach((q) => { if (q.t === 'order') { ord[q.kind].push(c); } else if (q.t === 'alert') { alerts.push([c, q.text]); } else if (q.t === 'assign') { L.push(q.name + ' = IIf(' + c + ', ' + ex(q.e, 0) + ', ' + q.name + ');  // conditional update'); } }); }
        else if (s.t === 'plot') { plots.push([ex(s.e, 0), s.label]); }
        else if (s.t === 'risk') { risk.push('ApplyStop(' + (s.kind === 'stop' ? 'stopTypeLoss' : 'stopTypeProfit') + ', stopModePercent, ' + ex(s.e, 0) + ');'); }
      });
      L.push('');
      [['BUY', 'Buy'], ['SELL', 'Sell'], ['SELLSHORT', 'Short'], ['BUYTOCOVER', 'Cover']].forEach((k) => L.push(k[1] + ' = ' + (ord[k[0]].length ? ord[k[0]].map((c) => (ord[k[0]].length > 1 ? '(' + c + ')' : c)).join(' OR ') : 'False') + ';'));
      L.push('SetTradeDelays(1, 1, 1, 1);  // fill at the next bar, like Smart Ticker');
      L.push('BuyPrice = SellPrice = ShortPrice = CoverPrice = Open;');
      risk.forEach((r) => L.push(r));
      if (alerts.length) { L.push(''); L.push('Filter = ' + alerts.map((a) => '(' + a[0] + ')').join(' OR ') + ';'); alerts.forEach((a) => L.push('AlertIf(' + a[0] + ', "", "' + a[1] + '", 1);')); }
      L.push(''); L.push('Plot(C, "Price", colorDefault, styleCandle);');
      const cols = ['colorBlue', 'colorRed', 'colorViolet', 'colorTeal', 'colorOrange'];
      plots.forEach((p, k) => L.push('Plot(' + p[0] + ', "' + p[1] + '", ' + cols[k % cols.length] + ');'));
      L.push('_SECTION_END();');
      return L.join('\n') + '\n';
    }
    if (lang === 'ninja') {
      const cls = (meta.name || 'STSFormula').replace(/[^A-Za-z0-9 ]/g, ' ').split(' ').filter((w) => w).map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join('') || 'STSFormula';
      const className = /^[0-9]/.test(cls) ? 'F' + cls : cls;
      const series = (e) => {
        if (e.t === 'paren') { return series(e.e); }
        if (e.t === 'field') { return e.name; }
        if (e.t === 'id' && varU[e.u]) { return varU[e.u].name; }
        if (e.t === 'call') { return callN(e, null); }
        return null;
      };
      const callN = (e, k) => {
        const a = e.args; const v = (q) => val(q, 0); const sr = (q) => series(q) || (() => { throw new Error('series'); })();
        const tail = (s) => (k == null ? s : s + '[' + k + ']');
        try {
          switch (e.name) {
            case 'AVERAGE': return tail('SMA(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'XAVERAGE': return tail('EMA(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'WAVERAGE': return tail('WMA(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'RSI': return tail('RSI(' + sr(a[0]) + ', ' + v(a[1]) + ', 1)');
            case 'MACD': return tail('MACD(' + sr(a[0]) + ', ' + v(a[1]) + ', ' + v(a[2]) + ', 9)');
            case 'STOCHK': return tail('StochasticsFast(3, ' + v(a[0]) + ').K');
            case 'CCI': return tail('CCI(' + v(a[0]) + ')');
            case 'ROC': return tail('ROC(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'MOMENTUM': return tail('Momentum(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'ATR': return tail('ATR(' + v(a[0]) + ')');
            case 'STDDEV': return tail('StdDev(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'BOLLINGERBAND': return a[2].t === 'neg' ? tail('Bollinger(' + sr(a[0]) + ', ' + val(a[2].e, 0) + ', ' + v(a[1]) + ').Lower') : tail('Bollinger(' + sr(a[0]) + ', ' + v(a[2]) + ', ' + v(a[1]) + ').Upper');
            case 'HIGHEST': return tail('MAX(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            case 'LOWEST': return tail('MIN(' + sr(a[0]) + ', ' + v(a[1]) + ')');
            default: return null;
          }
        } catch (err) { return null; }
      };
      const val = (e, k) => {
        switch (e.t) {
          case 'num': return e.bool ? (e.v ? 'true' : 'false') : (Math.round(e.v) === e.v ? String(e.v) : fx(e.v));
          case 'paren': return '(' + val(e.e, k) + ')';
          case 'field': return e.name + '[' + k + ']';
          case 'id': return inputU[e.u] ? inputU[e.u].name : varU[e.u] ? varU[e.u].name + '[' + k + ']' : e.name;
          case 'idx': return val(e.e, k + e.n);
          case 'neg': return '-' + val(e.e, k);
          case 'not': return '!(' + val(e.e, k) + ')';
          case 'call': {
            if (e.name === 'ABS') { return 'Math.Abs(' + val(e.args[0], k) + ')'; }
            if (e.name === 'MAX') { return 'Math.Max(' + val(e.args[0], k) + ', ' + val(e.args[1], k) + ')'; }
            if (e.name === 'MIN') { return 'Math.Min(' + val(e.args[0], k) + ', ' + val(e.args[1], k) + ')'; }
            const s = callN(e, k); return s || '0 /* ' + this.fnName(e.name) + ' on a calculated series: add a Series<double> */';
          }
          case 'cross': {
            const sa = series(e.a); const sb = series(e.b); const nb = e.b.t === 'num' || (e.b.t === 'id' && inputU[e.b.u]);
            if (k === 0 && sa && (sb || nb)) { return (e.dir === 'above' ? 'CrossAbove(' : 'CrossBelow(') + sa + ', ' + (sb || val(e.b, 0)) + ', 1)'; }
            return e.dir === 'above' ? '(' + val(e.a, k) + ' > ' + val(e.b, k) + ' && ' + val(e.a, k + 1) + ' <= ' + val(e.b, k + 1) + ')' : '(' + val(e.a, k) + ' < ' + val(e.b, k) + ' && ' + val(e.a, k + 1) + ' >= ' + val(e.b, k + 1) + ')';
          }
          case 'bin': {
            const o = { and: '&&', or: '||', '=': '==', '<>': '!=' }[e.op] || e.op;
            const side = (q) => (q.t === 'bin' && prec(q) < prec(e) ? '(' + val(q, k) + ')' : val(q, k));
            return side(e.a) + ' ' + o + ' ' + side(e.b);
          }
          default: return '0';
        }
      };
      const hasOrders = prog.stmts.some((s) => s.t === 'if' && s.then.some((q) => q.t === 'order'));
      const base = hasOrders ? 'Strategy' : 'Indicator';
      const I = '        '; const II = I + '    '; const III = II + '    ';
      const L = [];
      L.push('// ' + meta.name + ' · NinjaScript 8 ' + base.toLowerCase() + ' (generated by Smart Ticker)');
      L.push('#region Using declarations');
      ['System', 'System.ComponentModel.DataAnnotations', 'System.Windows.Media', 'NinjaTrader.Cbi', 'NinjaTrader.Gui', 'NinjaTrader.NinjaScript', 'NinjaTrader.NinjaScript.Indicators', 'NinjaTrader.NinjaScript.Strategies'].forEach((u) => L.push('using ' + u + ';'));
      L.push('#endregion', '', 'namespace NinjaTrader.NinjaScript.' + (hasOrders ? 'Strategies' : 'Indicators'), '{', '    public class ' + className + ' : ' + base, '    {');
      prog.vars.forEach((d) => L.push(I + 'private Series<double> ' + d.name + ';'));
      if (prog.vars.length) { L.push(''); }
      L.push(I + 'protected override void OnStateChange()', I + '{', II + 'if (State == State.SetDefaults)', II + '{');
      L.push(III + 'Name = "' + meta.name.replace(/"/g, '') + '";', III + 'Calculate = Calculate.OnBarClose;', III + 'IsOverlay = true;');
      if (hasOrders) { L.push(III + 'EntriesPerDirection = 1;', III + 'BarsRequiredToTrade = 20;'); }
      prog.inputs.forEach((d) => L.push(III + d.name + ' = ' + (Math.round(d.def) === d.def ? String(d.def) : fx(d.def)) + ';'));
      const plotsS = prog.stmts.filter((s) => s.t === 'plot');
      const brushes = ['DodgerBlue', 'DeepPink', 'MediumPurple', 'Teal', 'DarkOrange'];
      plotsS.forEach((p, k) => L.push(III + 'AddPlot(Brushes.' + brushes[k % brushes.length] + ', "' + p.label.replace(/"/g, '') + '");'));
      L.push(II + '}');
      const riskS = prog.stmts.filter((s) => s.t === 'risk');
      if (riskS.length) { L.push(II + 'else if (State == State.Configure)', II + '{'); riskS.forEach((r) => L.push(III + (r.kind === 'stop' ? 'SetStopLoss' : 'SetProfitTarget') + '(CalculationMode.Percent, ' + val(r.e, 0) + ' / 100.0);')); L.push(II + '}'); }
      if (prog.vars.length) { L.push(II + 'else if (State == State.DataLoaded)', II + '{'); prog.vars.forEach((d) => L.push(III + d.name + ' = new Series<double>(this);')); L.push(II + '}'); }
      L.push(I + '}', '', I + 'protected override void OnBarUpdate()', I + '{', II + 'if (CurrentBar < ' + (hasOrders ? 'BarsRequiredToTrade' : '20') + ') return;');
      const act = (q, ind) => {
        if (q.t === 'order') { return ind + ({ BUY: 'EnterLong("' + (q.label || 'Long') + '");', SELL: 'ExitLong();', SELLSHORT: 'EnterShort("' + (q.label || 'Short') + '");', BUYTOCOVER: 'ExitShort();' }[q.kind]); }
        if (q.t === 'alert') { return ind + 'Alert("pro13", Priority.Medium, "' + q.text.replace(/"/g, '') + '", "", 10, Brushes.Black, Brushes.Gold);'; }
        if (q.t === 'assign') { return ind + q.name + '[0] = ' + val(q.e, 0) + ';'; }
        return '';
      };
      let pi = 0;
      prog.stmts.forEach((s) => {
        if (s.t === 'assign') { L.push(II + s.name + '[0] = ' + val(s.e, 0) + ';'); }
        else if (s.t === 'if') {
          if (s.always) { s.then.forEach((q) => L.push(act(q, II))); return; }
          L.push(II + 'if (' + val(s.cond, 0) + ')'); L.push(II + '{'); s.then.forEach((q) => L.push(act(q, III))); L.push(II + '}');
          if (s.els) { L.push(II + 'else', II + '{'); s.els.forEach((q) => L.push(act(q, III))); L.push(II + '}'); }
        }
        else if (s.t === 'plot') { L.push(II + 'Values[' + (pi++) + '][0] = ' + val(s.e, 0) + ';'); }
      });
      L.push(I + '}');
      prog.inputs.forEach((d) => { const isInt = Math.round(d.def) === d.def; L.push('', I + '[NinjaScriptProperty]', I + '[Range(' + (isInt ? '1, int.MaxValue' : '0.0, double.MaxValue') + ')]', I + '[Display(Name = "' + d.name + '", GroupName = "Parameters", Order = ' + (prog.inputs.indexOf(d) + 1) + ')]', I + 'public ' + (isInt ? 'int' : 'double') + ' ' + d.name + ' { get; set; }'); });
      L.push('    }', '}');
      return L.join('\n') + '\n';
    }
    return '';
  }
  // ===================== AI assistant + research tools =====================
  aiSpec() {
    const spec = this.fnSpec();
    return [
      'PRO Script is the formula language of Smart Ticker (EasyLanguage-style, case-insensitive). Statements end with ";".',
      'Inputs: Name(default), ...;   Vars: Name(0), ...;   Name = expression;',
      'If condition then Buy ("label") next bar at market;   (also Sell = exit long, SellShort, BuyToCover, Alert("text");)',
      'If condition then begin ... end;   SetStopLossPct(n);   SetProfitTargetPct(n);   Plot1(expression, "name"); ... Plot9',
      'Prices: Open High Low Close (no Volume). Bars ago: Close[1]. Operators: + - * / > < >= <= = <> and or not, "a crosses above b", "a crosses below b". Comments { ... } or //.',
      'Functions: ' + Object.keys(spec).map((k) => spec[k][3]).join(', ') + '.',
      'BollingerBand(Close, 20, -2) is the lower band. MACD(Close, 12, 26) is the MACD line; its signal is XAverage(MACD(Close, 12, 26), 9).'
    ].join('\n');
  }

  // ---- offline assistant: understands common trading descriptions without any network ----
  offlineAI(text, ctx) {
    const t = (text || '').trim(); const low = t.toLowerCase();
    const has = (re) => re.test(low);
    if (!t) { return { reply: 'Type what you want, for example: "Buy when RSI 14 crosses above 30, sell when it crosses above 70, stop loss 3%".', code: '' }; }
    if (has(/\b(explain|what does|describe|meaning)\b/)) {
      if (!ctx.ok) { return { reply: 'The formula has errors, so I cannot explain it yet. Ask me to "fix the errors" first.', code: '' }; }
      return { reply: this.english(ctx.prog, { name: ctx.name, kind: ctx.kind }).join(' '), code: '' };
    }
    if (has(/\b(fix|repair|correct|error)/)) {
      if (ctx.ok) { return { reply: 'There are no errors to fix — the formula compiles.', code: '' }; }
      let code = ctx.code; const done = [];
      for (let pass = 0; pass < 4; pass++) {
        code = code.replace(/crosses\s+(abve|abov|aboe|over)\b/gi, 'crosses above').replace(/crosses\s+(belo|blow|bellow|under)\b/gi, 'crosses below');
        code = code.split('\n').map((l) => (/^\s*(Inputs?|Vars?|Variables)\s*:[^;]*\)\s*$/i.test(l) ? l + ';' : l)).join('\n');
        const errs = this.parse(code).errors; let changed = false;
        errs.forEach((e) => { const m = e.msg.match(/Unknown (?:function|name) "([^"]+)".*did you mean ([A-Za-z0-9_]+)\?/); if (m) { code = code.replace(new RegExp('\\b' + m[1] + '\\b', 'g'), m[2]); done.push(m[1] + ' → ' + m[2]); changed = true; } });
        if (!changed) { break; }
      }
      const p = this.parse(code);
      if (code !== ctx.code) { return { reply: 'I fixed ' + (done.length ? done.join(', ') : 'the syntax') + '. ' + (p.errors.length ? p.errors.length + ' problem(s) remain: ' + p.errors[0].msg : 'It compiles now.'), code: code }; }
      return { reply: 'I could not fix this automatically. First problem: line ' + ctx.errors[0].line + ' — ' + ctx.errors[0].msg, code: '' };
    }
    if (has(/\b(stop|stop-loss|stoploss)\b/) && !has(/\b(buy|long|enter|when|if)\b/) && ctx.ok) {
      const n = (low.match(/(\d+(?:\.\d+)?)\s*%/) || [0, '3'])[1];
      return { reply: 'Added a ' + n + '% stop loss from the entry price.', code: ctx.code.replace(/\s*SetStopLossPct\([^)]*\);?/i, '').replace(/\s*$/, '') + '\nSetStopLossPct(' + n + ');\n' };
    }
    if (has(/trend filter|only in (an )?uptrend|with the trend/) && ctx.ok) {
      const n = (low.match(/(\d+)/) || [0, '10'])[1];
      const code = ctx.code.replace(/If (.+?) then(\s*\n\s*Buy)/i, 'If ($1) and Close > Average(Close, ' + n + ') then$2');
      return code === ctx.code ? { reply: 'I could not find a Buy rule to filter.', code: '' } : { reply: 'Buy signals now need the close above its ' + n + '-bar average (trades only with the trend).', code: code };
    }
    return this.offlineGenerate(t);
  }

  offlineGenerate(desc) {
    const low = ' ' + desc.toLowerCase().replace(/[’']/g, '').replace(/\s+/g, ' ') + ' ';
    const inputs = []; const used = []; const notes = [];
    const lastOf = {};
    const inName = (base, def, explicit) => { if (!explicit && lastOf[base]) { return lastOf[base]; } let nm = base; let k = 2; while (inputs.some((d) => d[0] === nm && d[1] !== def)) { nm = base + k++; } if (!inputs.some((d) => d[0] === nm)) { inputs.push([nm, def]); } lastOf[base] = nm; return nm; };
    let EXPL = false;
    const numAfter = (s, d) => { const m = s.match(/(\d+(?:\.\d+)?)/); EXPL = !!m; return m ? parseFloat(m[1]) : d; };
    const operand = (raw) => {
      const s = ' ' + raw.trim() + ' ';
      if (/^\s*-?\d+(\.\d+)?\s*%?\s*$/.test(s)) { return { code: String(parseFloat(s)), osc: false, num: true }; }
      if (/volume/.test(s)) { notes.push('Volume is not available yet, so it was left out'); return null; }
      let m;
      if (/\brsi\b/.test(s)) { const n = numAfter(s.replace(/\b(above|below|over|under)\s+\d+.*$/, ''), 14); const nm = inName('RsiLen', n, EXPL); used.push(['RSI(Close, ' + nm + ')', 'RSI', true]); return { code: 'RSI(Close, ' + nm + ')', osc: true }; }
      if (/\b(stochastic|stoch)\b/.test(s)) { const n = numAfter(s, 14); const nm = inName('StochLen', n, EXPL); used.push(['StochK(' + nm + ')', '%K', true]); return { code: 'StochK(' + nm + ')', osc: true }; }
      if (/macd/.test(s) && /signal/.test(s)) { return { code: 'XAverage(MACD(Close, 12, 26), 9)', osc: true }; }
      if (/signal line/.test(s)) { return { code: 'XAverage(MACD(Close, 12, 26), 9)', osc: true }; }
      if (/macd/.test(s)) { used.push(['MACD(Close, 12, 26)', 'MACD', true]); return { code: 'MACD(Close, 12, 26)', osc: true }; }
      if (/\bcci\b/.test(s)) { const n = numAfter(s, 20); const nm = inName('CciLen', n, EXPL); return { code: 'CCI(' + nm + ')', osc: true }; }
      if (/\batr\b/.test(s)) { const n = numAfter(s, 14); return { code: 'ATR(' + n + ')', osc: true }; }
      if (/\b(roc|rate of change)\b/.test(s)) { const n = numAfter(s, 10); return { code: 'ROC(Close, ' + n + ')', osc: true }; }
      if (/momentum/.test(s)) { const n = numAfter(s, 10); return { code: 'Momentum(Close, ' + n + ')', osc: true }; }
      if (/(upper|top)\s*(bollinger|band)|bollinger.*upper/.test(s)) { const n = numAfter(s, 20); const nm = inName('BBLen', n, EXPL); used.push(['BollingerBand(Close, ' + nm + ', 2)', 'Upper band', false]); return { code: 'BollingerBand(Close, ' + nm + ', 2)' }; }
      if (/(lower|bottom)\s*(bollinger|band)|bollinger.*lower/.test(s)) { const n = numAfter(s, 20); const nm = inName('BBLen', n, EXPL); used.push(['BollingerBand(Close, ' + nm + ', -2)', 'Lower band', false]); return { code: 'BollingerBand(Close, ' + nm + ', -2)' }; }
      if ((m = s.match(/(\d+)\s*-?\s*(?:day|bar|period)?s?\s*(?:highest high|high)\b/)) || /highest high|new high/.test(s)) { const n = m ? parseFloat(m[1]) : numAfter(s, 20); const nm = inName('BreakLen', n, !!m || EXPL); used.push(['Highest(High, ' + nm + ')', 'Highest high', false]); return { code: 'Highest(High, ' + nm + ')[1]' }; }
      if ((m = s.match(/(\d+)\s*-?\s*(?:day|bar|period)?s?\s*(?:lowest low|low)\b/)) || /lowest low|new low/.test(s)) { const n = m ? parseFloat(m[1]) : numAfter(s, 20); const nm = inName('LowLen', n, !!m || EXPL); used.push(['Lowest(Low, ' + nm + ')', 'Lowest low', false]); return { code: 'Lowest(Low, ' + nm + ')[1]' }; }
      if (/\b(ema|exponential)\b/.test(s)) { const n = numAfter(s, 20); const nm = inName('EmaLen', n, EXPL); used.push(['XAverage(Close, ' + nm + ')', 'EMA ' + n, false]); return { code: 'XAverage(Close, ' + nm + ')' }; }
      if (/\b(wma|weighted)\b/.test(s)) { const n = numAfter(s, 20); const nm = inName('WmaLen', n, EXPL); used.push(['WAverage(Close, ' + nm + ')', 'WMA ' + n, false]); return { code: 'WAverage(Close, ' + nm + ')' }; }
      if (/\b(sma|ma|moving average|average|mean)\b/.test(s)) { const n = numAfter(s, 20); const nm = inName('MaLen', n, EXPL); used.push(['Average(Close, ' + nm + ')', 'SMA ' + n, false]); return { code: 'Average(Close, ' + nm + ')' }; }
      if (/(yesterday|previous|prior|last)\s*(s\s*)?close/.test(s)) { return { code: 'Close[1]' }; }
      if (/(yesterday|previous|prior)\s*(s\s*)?high/.test(s)) { return { code: 'High[1]' }; }
      if (/(yesterday|previous|prior)\s*(s\s*)?low/.test(s)) { return { code: 'Low[1]' }; }
      if (/\bopen\b/.test(s)) { return { code: 'Open' }; }
      if (/\bhigh\b/.test(s)) { return { code: 'High' }; }
      if (/\blow\b/.test(s)) { return { code: 'Low' }; }
      if (/\b(close|price|closing|it closes|stock|share)\b/.test(s)) { return { code: 'Close' }; }
      return null;
    };
    const CMP = [[/\bcross(?:es)?\s+(?:above|over|up through)\b/, 'crosses above'], [/\bcross(?:es)?\s+(?:below|under|down through)\b/, 'crosses below'], [/\b(?:is\s+)?(?:greater than or equal to|at or above|>=)/, '>='], [/\b(?:is\s+)?(?:less than or equal to|at or below|<=)/, '<='], [/\b(?:is\s+)?(?:above|over|greater than|higher than|more than|exceeds)\b|>/, '>'], [/\b(?:is\s+)?(?:below|under|less than|lower than|drops below)\b|</, '<'], [/\b(?:equals|is equal to)\b|=/, '=']];
    let lastLeft = null; let lastRight = null;
    const atom = (a) => {
      let s = a.trim().replace(/^(when|if|once|and|the|a)\s+/g, '').trim();
      const bo = s.match(/\b(?:breakout|breaks? out|breaks?)\s+(?:above|over|through)\s+(.+)$/);
      if (bo) { const r = operand(bo[1]); if (r) { lastLeft = operand('close'); lastRight = r; return 'Close > ' + r.code; } }
      if (/\boversold\b/.test(s)) { const l = operand(s.replace(/oversold/, '')) || operand('rsi 14'); lastLeft = l; const lv = /stoch/.test(s) ? 20 : 30; return l.code + ' < ' + lv; }
      if (/\boverbought\b/.test(s)) { const l = operand(s.replace(/overbought/, '')) || operand('rsi 14'); lastLeft = l; const lv = /stoch/.test(s) ? 80 : 70; return l.code + ' > ' + lv; }
      if (/golden cross/.test(s)) { return operand('sma 5').code + ' crosses above ' + operand('sma 20').code; }
      if (/death cross/.test(s)) { return operand('sma 5').code + ' crosses below ' + operand('sma 20').code; }
      if (/\b(green|up|bullish) (candle|bar|day)\b/.test(s)) { return 'Close > Open'; }
      if (/\b(red|down|bearish) (candle|bar|day)\b/.test(s)) { return 'Close < Open'; }
      for (const c of CMP) {
        const m = s.match(c[0]);
        if (m) {
          const L = s.slice(0, m.index); const R = s.slice(m.index + m[0].length);
          let l = L.trim() && !/^\s*(it|that|price does|this)\s*$/.test(L) ? operand(L) : lastLeft; let r = R.trim() ? operand(R) : lastRight;
          if (!l && /\b(it|that)\b/.test(L)) { l = lastLeft; }
          if (!l && r && !r.num) { l = operand('close'); }
          if (!l || !r) { return null; }
          lastLeft = l; lastRight = r;
          return l.code + ' ' + c[1] + ' ' + r.code;
        }
      }
      if (/breakout|new high/.test(s)) { const r = operand(s.replace(/breakout/, ' ') + ' high') || operand('20 day high'); return 'Close > ' + r.code; }
      return null;
    };
    const cond = (txt) => {
      const joiner = / or /.test(txt) && !/ and /.test(txt) ? ' or ' : ' and ';
      const parts = txt.split(/\s+(?:and|or|but)\s+/).map(atom).filter((x) => x);
      return parts.length ? parts.join(joiner) : null;
    };
    const stop = (low.match(/stop(?:\s*-?\s*loss)?\s*(?:of|at|=)?\s*(\d+(?:\.\d+)?)\s*%/) || [])[1];
    const target = (low.match(/(?:take\s*profit|profit\s*target|target)\s*(?:of|at|=)?\s*(\d+(?:\.\d+)?)\s*%/) || [])[1];
    const body = low.replace(/(?:with\s+(?:a\s+)?)?stop(?:\s*-?\s*loss)?\s*(?:of|at|=)?\s*\d+(?:\.\d+)?\s*%/g, ' ').replace(/(?:and\s+)?(?:a\s+)?(?:take\s*profit|profit\s*target|target)\s*(?:of|at|=)?\s*\d+(?:\.\d+)?\s*%/g, ' ');
    const ACT = /\b(sell short|go short|short|cover|buy to cover|buy|go long|enter long|long|sell|exit|close the position|alert|notify|flag|scan for|find)\b/g;
    const marks = []; let mm;
    while ((mm = ACT.exec(body))) { marks.push({ i: mm.index, w: mm[1] }); }
    const kindOf = (w) => (/short/.test(w) ? 'SellShort' : /cover/.test(w) ? 'BuyToCover' : /^(buy|go long|enter long|long)$/.test(w) ? 'Buy' : /^(sell|exit|close the position)$/.test(w) ? 'Sell' : 'Alert');
    const rules = [];
    marks.forEach((k, idx) => {
      const end = idx + 1 < marks.length ? marks[idx + 1].i : body.length;
      let seg = body.slice(k.i + k.w.length, end);
      let c = null;
      const w = seg.match(/\b(when|if|once|after|as soon as|whenever|on)\b(.*)$/);
      if (w) { c = cond(w[2].replace(/[.,;]\s*$/, '').replace(/\b(then|it)\b/g, ' ')); }
      if (!c) { const before = body.slice(idx ? marks[idx - 1].i + marks[idx - 1].w.length : 0, k.i); const bw = before.match(/\b(when|if|once|whenever)\b(.*)$/); if (bw) { c = cond(bw[2].replace(/[.,;]\s*$/, '').replace(/\bthen\b/g, ' ')); } }
      if (!c && /\b(it|the same)\b/.test(seg) === false) { c = cond(seg.replace(/[.,;]\s*$/, '')); }
      if (c) { rules.push([kindOf(k.w), c]); }
    });
    if (!rules.length) {
      const c = cond(body.replace(/\b(when|if|show me|stocks where|i want|a formula|that|which)\b/g, ' '));
      if (c) { rules.push(['Alert', c]); }
    }
    if (!rules.length) {
      return { reply: 'I could not turn that into a formula yet. Try a sentence like: "Buy when the 9-day EMA crosses above the 21-day SMA and RSI is above 50, sell when the EMA crosses below the SMA, stop loss 3%". I understand RSI, moving averages (SMA/EMA/WMA), MACD and its signal, Bollinger bands, stochastic, CCI, ATR, ROC, momentum, highs/lows, breakouts, crosses, above/below, oversold/overbought, stop loss % and take profit %.' + (notes.length ? ' Note: ' + notes.join('; ') + '.' : ''), code: '' };
    }
    const out = ['{ Written by PRO AI (offline) from: "' + desc.replace(/["{}]/g, '').slice(0, 120) + '" }'];
    if (inputs.length) { out.push('Inputs: ' + inputs.map((d) => d[0] + '(' + d[1] + ')').join(', ') + ';'); }
    out.push('');
    rules.forEach((r) => { out.push('If ' + r[1] + ' then'); out.push('    ' + (r[0] === 'Alert' ? 'Alert("Signal")' : r[0] + ' next bar at market') + ';'); });
    if (stop || target) { out.push(''); }
    if (stop) { out.push('SetStopLossPct(' + stop + ');'); }
    if (target) { out.push('SetProfitTargetPct(' + target + ');'); }
    const seen = {}; const plots = used.filter((u) => (seen[u[0]] ? false : (seen[u[0]] = true))).slice(0, 4);
    if (plots.length) { out.push(''); plots.forEach((u, i) => out.push('Plot' + (i + 1) + '(' + u[0] + ', "' + u[1] + '");')); }
    const code = out.join('\n') + '\n';
    const kinds = rules.map((r) => r[0]);
    const what = kinds.indexOf('Buy') >= 0 || kinds.indexOf('SellShort') >= 0 ? 'strategy' : 'alert';
    return { reply: 'Here is ' + (what === 'alert' ? 'an ' : 'a ') + what + ' with ' + rules.length + ' rule' + (rules.length > 1 ? 's' : '') + (inputs.length ? ' and ' + inputs.length + ' adjustable input' + (inputs.length > 1 ? 's' : '') : '') + (stop ? ', ' + stop + '% stop' : '') + (target ? ', ' + target + '% target' : '') + '. Check it, then press Apply.' + (notes.length ? ' Note: ' + Array.from(new Set(notes)).join('; ') + '.' : ''), code: code };
  }

  // ---- research: optimizer, sensitivity, signal study (all computed here, no network) ----
  withInputs(prog, vals) {
    const p = Object.assign({}, prog, { inputs: prog.inputs.map((d) => (vals[d.u] != null ? Object.assign({}, d, { def: vals[d.u] }) : d)) });
    return p;
  }

  research(prog, bars, optX, optY) {
    const isStrat = prog.stmts.some((s) => s.t === 'if' && s.then.some((q) => q.t === 'order'));
    const score = (p) => { const r = this.run(p, bars); const bt = this.backtest(r, bars); return { net: bt.net, trades: bt.count, alerts: r.alerts.length, win: bt.winRate, mdd: bt.mdd }; };
    const metric = (s) => (isStrat ? s.net : s.alerts);
    const ints = (d) => Math.round(d.def) === d.def;
    const range = (d) => { const base = d.def || 1; const mult = [0.5, 0.75, 1, 1.25, 1.5, 2]; const vals = mult.map((m) => (ints(d) ? Math.max(1, Math.round(base * m)) : Math.round(base * m * 100) / 100)); return Array.from(new Set(vals)).sort((a, b) => a - b); };
    const ins = prog.inputs;
    const X = ins.find((d) => d.u === (optX || '').toUpperCase()) || ins[0];
    const Y = ins.find((d) => d.u === (optY || '').toUpperCase() && d !== X) || ins.find((d) => d !== X);
    const baseScore = score(prog);
    let grid = null;
    if (X) {
      const xs = range(X); const ys = Y ? range(Y) : [null];
      const cells = ys.map((yv) => xs.map((xv) => { const v = {}; v[X.u] = xv; if (Y) { v[Y.u] = yv; } const s = score(this.withInputs(prog, v)); return { x: xv, y: yv, s: s, m: metric(s), cur: xv === X.def && (!Y || yv === Y.def) }; }));
      const flat = cells.reduce((a, r) => a.concat(r), []);
      const best = flat.reduce((b, c) => (b == null || c.m > b.m ? c : b), null); const worst = flat.reduce((b, c) => (b == null || c.m < b.m ? c : b), null);
      const positive = flat.filter((c) => c.m > 0).length;
      grid = { X: X, Y: Y, xs: xs, ys: ys, cells: cells, best: best, worst: worst, positive: positive, total: flat.length };
    }
    const sens = ins.map((d) => {
      const pts = [0.6, 0.8, 1, 1.2, 1.4].map((m) => { const v = {}; v[d.u] = ints(d) ? Math.max(1, Math.round(d.def * m)) : Math.round(d.def * m * 100) / 100; const s = score(this.withInputs(prog, v)); return { m: m, val: v[d.u], s: s, met: metric(s) }; });
      const spread = Math.max(...pts.map((q) => q.met)) - Math.min(...pts.map((q) => q.met));
      return { d: d, pts: pts, spread: spread };
    });
    // signal study: what happened after each entry / alert
    const r = this.run(prog, bars); const C = bars.map((b) => b[5]);
    const sig = []; for (let i = 0; i < bars.length; i++) { if (r.orders.BUY[i] || r.orders.SELLSHORT[i] || r.alerts.some((a) => a.i === i)) { sig.push({ i: i, dir: r.orders.SELLSHORT[i] ? -1 : 1 }); } }
    const fwd = [1, 3, 5].map((k) => { const rets = sig.filter((s) => s.i + k < bars.length).map((s) => ((C[s.i + k] - C[s.i]) / C[s.i]) * 100 * s.dir); return { k: k, n: rets.length, avg: rets.length ? rets.reduce((a, b) => a + b, 0) / rets.length : null, hit: rets.length ? (rets.filter((x) => x > 0).length / rets.length) * 100 : null }; });
    // unconditional baseline: average k-bar move over the whole sample
    const base = [1, 3, 5].map((k) => { const rets = []; for (let i = 0; i + k < bars.length; i++) { rets.push(((C[i + k] - C[i]) / C[i]) * 100); } return rets.reduce((a, b) => a + b, 0) / rets.length; });
    return { isStrat: isStrat, baseScore: baseScore, grid: grid, sens: sens, sig: sig, fwd: fwd, base: base, bars: bars.length };
  }

  setInputDefault(code, name, val) {
    const re = new RegExp('(\\b(?:Inputs?)\\s*:[^;]*?\\b' + name + '\\s*\\(\\s*)-?[0-9.]+(\\s*\\))', 'i');
    return re.test(code) ? code.replace(re, '$1' + val + '$2') : code;
  }

  offlineReview(ctx, rs) {
    const ideas = []; const strengths = []; const risks = [];
    const code = ctx.code; const st = rs.baseScore;
    if (rs.isStrat) {
      if (st.trades) { strengths.push(st.trades + ' trade' + (st.trades > 1 ? 's' : '') + ' on the sample, net ' + (st.net >= 0 ? '+' : '') + st.net.toFixed(2) + '%.'); } else { risks.push('No trades on these 22 bars — the rules may be too strict for this period.'); }
      if (!/SetStopLossPct/i.test(code)) { risks.push('No stop loss: one bad trade can erase many good ones.'); ideas.push({ title: 'Add a 3% stop loss', why: 'Caps the loss of every trade.', code: code.replace(/\s*$/, '') + '\nSetStopLossPct(3);\n' }); }
      if (!/Average\(Close|XAverage\(Close/i.test(code) || !/and Close > /i.test(code)) {
        const c2 = code.replace(/If (.+?) then(\s*\n\s*Buy)/i, 'If ($1) and Close > Average(Close, 10) then$2');
        if (c2 !== code) { ideas.push({ title: 'Trade only with the trend', why: 'Buy signals must close above the 10-bar average — avoids buying into a falling market like this one.', code: c2 }); }
      }
      if (rs.grid && rs.grid.best && !rs.grid.best.cur) {
        let c3 = this.setInputDefault(code, rs.grid.X.name, rs.grid.best.x); if (rs.grid.Y) { c3 = this.setInputDefault(c3, rs.grid.Y.name, rs.grid.best.y); }
        if (c3 !== code) { ideas.push({ title: 'Use the optimizer\'s best settings', why: rs.grid.X.name + ' ' + rs.grid.best.x + (rs.grid.Y ? ', ' + rs.grid.Y.name + ' ' + rs.grid.best.y : '') + ' scored best on this sample — treat it as a hint, not proof.', code: c3 }); }
      }
      if (rs.grid) { const share = rs.grid.positive / rs.grid.total; (share >= 0.5 ? strengths : risks).push(Math.round(share * 100) + '% of the ' + rs.grid.total + ' optimizer settings were profitable' + (share >= 0.5 ? ' — results do not depend on one lucky setting.' : ' — results depend heavily on the exact settings.')); }
    } else {
      strengths.push(ctx.alerts + ' alert' + (ctx.alerts === 1 ? '' : 's') + ' on the sample.');
      if (rs.fwd[2].n) { (rs.fwd[2].avg > rs.base[2] ? strengths : risks).push('After a signal, the price moved ' + rs.fwd[2].avg.toFixed(2) + '% over 5 bars on average vs ' + rs.base[2].toFixed(2) + '% for any day.'); }
      if (!/Buy/i.test(code)) { const c4 = code.replace(/Alert\(([^)]*)\)/i, 'Buy ($1) next bar at market'); if (c4 !== code) { ideas.push({ title: 'Turn the first alert into a strategy', why: 'Lets you backtest the idea and see trades, net profit and drawdown.', code: c4.replace(/\s*$/, '') + '\nSetStopLossPct(3);\n' }); } }
    }
    risks.push('Only ' + rs.bars + ' approximate daily bars: any result here is anecdotal. Test on the full Smart Ticker history before trading.');
    const sens = rs.sens.slice().sort((a, b) => b.spread - a.spread)[0];
    if (sens && sens.spread > 0) { risks.push(sens.d.name + ' is the most sensitive input: changing it ±40% moves the result by ' + sens.spread.toFixed(2) + (rs.isStrat ? ' points.' : ' alerts.')); }
    return { summary: rs.isStrat ? 'Strategy review on the 9408 sample: ' + (st.trades ? st.trades + ' trade(s), net ' + (st.net >= 0 ? '+' : '') + st.net.toFixed(2) + '%, max drawdown ' + st.mdd.toFixed(2) + '%.' : 'no trades.') : 'Signal review on the 9408 sample: ' + ctx.alerts + ' signal(s).', strengths: strengths, risks: risks, ideas: ideas.slice(0, 3) };
  }


  // ===================== visual builder model <-> PRO Script =====================
  toVisual(prog) {
    const inline = {};
    const simpleOperand = (e, depth) => {
      if (!e) { return null; }
      if (e.t === 'paren') { return simpleOperand(e.e, depth); }
      if (e.t === 'num') { return e.bool ? null : { k: 'num', v: e.v, off: 0 }; }
      if (e.t === 'neg' && e.e.t === 'num') { return { k: 'num', v: -e.e.v, off: 0 }; }
      if (e.t === 'field') { return { k: 'field', name: e.name, off: 0 }; }
      if (e.t === 'id') { if (inline[e.u]) { return JSON.parse(JSON.stringify(inline[e.u])); } return { k: 'id', name: e.name, off: 0 }; }
      if (e.t === 'neg' && e.e.t === 'id') { return { k: 'id', name: e.e.name, neg: true, off: 0 }; }
      if (e.t === 'idx') { const o = simpleOperand(e.e, depth); if (!o || o.off) { return null; } o.off = e.n; return o; }
      if (e.t === 'call' && depth === 0) { const args = e.args.map((a) => simpleOperand(a, 1)); if (args.some((a) => !a || a.k === 'fn' || a.off)) { return null; } return { k: 'fn', name: e.name, args: args, off: 0 }; }
      return null;
    };
    const vis = { inputs: prog.inputs.map((d) => ({ name: d.name, def: d.def })), rules: [], stop: null, target: null, plots: [], ok: true, why: '' };
    const flat = (e, op, out) => { if (e.t === 'paren') { return flat(e.e, op, out); } if (e.t === 'bin' && e.op === op) { flat(e.a, op, out); flat(e.b, op, out); } else { out.push(e); } return out; };
    for (const s of prog.stmts) {
      if (s.t === 'assign') { const o = simpleOperand(s.e, 0); if (!o) { vis.ok = false; vis.why = s.name + ' uses a calculation the visual builder cannot show'; return vis; } inline[s.u] = o; continue; }
      if (s.t === 'risk') { const v = s.e.t === 'num' ? s.e.v : s.e.t === 'id' ? (prog.inputs.find((d) => d.u === s.e.u) || {}).def : null; if (v == null) { vis.ok = false; vis.why = 'Stop / target must be a number'; return vis; } vis[s.kind] = s.e.t === 'id' ? s.e.name : v; continue; }
      if (s.t === 'plot') { const o = simpleOperand(s.e, 0); if (!o) { vis.ok = false; vis.why = 'Plot' + s.n + ' uses a calculation the visual builder cannot show'; return vis; } vis.plots.push({ o: o, label: s.label }); continue; }
      if (s.t === 'if') {
        if (s.els || s.then.length !== 1 || s.then[0].t === 'assign') { vis.ok = false; vis.why = 'An If on line ' + s.line + ' has Else / Begin…End blocks'; return vis; }
        const a = s.then[0];
        let join = 'and'; let parts;
        if (s.always) { parts = []; } else {
          const c = s.cond.t === 'paren' ? s.cond.e : s.cond;
          if (c.t === 'bin' && c.op === 'or') { join = 'or'; parts = flat(c, 'or', []); } else { parts = flat(c, 'and', []); }
        }
        const conds = [];
        for (const p of parts) {
          if (p.t === 'cross' || (p.t === 'bin' && ['>', '<', '>=', '<=', '=', '<>'].indexOf(p.op) >= 0)) {
            const l = simpleOperand(p.a, 0); const r = simpleOperand(p.b, 0);
            if (!l || !r) { vis.ok = false; vis.why = 'A condition on line ' + s.line + ' is too complex for the visual builder'; return vis; }
            conds.push({ l: l, op: p.t === 'cross' ? (p.dir === 'above' ? 'xa' : 'xb') : p.op, r: r });
          } else { vis.ok = false; vis.why = 'Line ' + s.line + ' mixes "and" with "or" or uses "not"'; return vis; }
        }
        vis.rules.push({ join: join, conds: conds, act: a.t === 'alert' ? 'ALERT' : a.kind, text: a.t === 'alert' ? a.text : (a.label || '') });
      }
    }
    return vis;
  }

  fromVisual(vis) {
    const fx = (v) => String(Math.round(v * 10000) / 10000);
    const opd = (o) => {
      let s;
      if (o.k === 'num') { s = fx(o.v); }
      else if (o.k === 'field') { s = o.name; }
      else if (o.k === 'id') { s = (o.neg ? '-' : '') + o.name; }
      else { s = this.fnName(o.name) + '(' + o.args.map(opd).join(', ') + ')'; }
      return o.off ? s + '[' + o.off + ']' : s;
    };
    const opS = { xa: 'crosses above', xb: 'crosses below', '>': '>', '<': '<', '>=': '>=', '<=': '<=', '=': '=', '<>': '<>' };
    const out = [];
    if (vis.inputs.length) { out.push('Inputs: ' + vis.inputs.map((d) => d.name + '(' + fx(d.def) + ')').join(', ') + ';'); out.push(''); }
    vis.rules.forEach((r) => {
      const act = r.act === 'ALERT' ? 'Alert("' + (r.text || 'Alert') + '")' : ({ BUY: 'Buy', SELL: 'Sell', SELLSHORT: 'SellShort', BUYTOCOVER: 'BuyToCover' }[r.act]) + (r.text ? ' ("' + r.text + '")' : '') + ' next bar at market';
      if (!r.conds.length) { out.push(act + ';'); return; }
      out.push('If ' + r.conds.map((c) => opd(c.l) + ' ' + opS[c.op] + ' ' + opd(c.r)).join(' ' + r.join + ' ') + ' then');
      out.push('    ' + act + ';');
    });
    if (vis.stop != null || vis.target != null) { out.push(''); }
    if (vis.stop != null) { out.push('SetStopLossPct(' + (typeof vis.stop === 'number' ? fx(vis.stop) : vis.stop) + ');'); }
    if (vis.target != null) { out.push('SetProfitTargetPct(' + (typeof vis.target === 'number' ? fx(vis.target) : vis.target) + ');'); }
    if (vis.plots.length) { out.push(''); vis.plots.forEach((p, i) => out.push('Plot' + (i + 1) + '(' + opd(p.o) + ', "' + p.label + '");')); }
    return out.join('\n') + '\n';
  }

  // ===================== highlighting =====================
  highlight(code, lang, known) {
    const KW = {
      script: ['INPUTS', 'INPUT', 'VARS', 'VARIABLES', 'VAR', 'IF', 'THEN', 'ELSE', 'BEGIN', 'END', 'AND', 'OR', 'NOT', 'CROSSES', 'CROSS', 'ABOVE', 'OVER', 'BELOW', 'UNDER', 'NEXT', 'THIS', 'BAR', 'AT', 'MARKET', 'ON', 'TRUE', 'FALSE'],
      pine: ['IF', 'ELSE', 'AND', 'OR', 'NOT', 'VAR', 'FLOAT', 'INT', 'TRUE', 'FALSE', 'NA', 'STRATEGY', 'INDICATOR', 'INPUT', 'TA', 'MATH', 'PLOT', 'ALERT'],
      ms: ['AND', 'OR', 'NOT', 'INPUT', 'IF', 'PREV', 'CROSS', 'REF', 'MOV', 'S', 'E', 'W'],
      python: ['IMPORT', 'AS', 'DEF', 'RETURN', 'TRUE', 'FALSE', 'NONE', 'AND', 'OR', 'NOT', 'IN', 'FOR', 'IF', 'ELSE'],
      afl: ['AND', 'OR', 'NOT', 'BUY', 'SELL', 'SHORT', 'COVER', 'FILTER', 'TRUE', 'FALSE', 'C', 'O', 'H', 'L', 'BUYPRICE', 'SELLPRICE', 'SHORTPRICE', 'COVERPRICE'],
      ninja: ['USING', 'NAMESPACE', 'PUBLIC', 'PRIVATE', 'PROTECTED', 'OVERRIDE', 'VOID', 'CLASS', 'IF', 'ELSE', 'RETURN', 'NEW', 'INT', 'DOUBLE', 'GET', 'SET', 'TRUE', 'FALSE', 'REGION', 'ENDREGION', 'STATE']
    }[lang === 'el' ? 'script' : lang] || [];
    const ACT = ['BUY', 'SELL', 'SELLSHORT', 'BUYTOCOVER', 'ALERT', 'SETSTOPLOSSPCT', 'SETPROFITTARGETPCT'];
    const spec = this.fnSpec();
    const out = []; let inBrace = false;
    code.split('\n').forEach((line) => {
      const toks = []; let i = 0;
      const push = (t, c) => { if (t) { toks.push({ t: t, c: c }); } };
      while (i < line.length) {
        if (inBrace) { const j = line.indexOf('}', i); if (j < 0) { push(line.slice(i), 'var(--c-com)'); i = line.length; } else { push(line.slice(i, j + 1), 'var(--c-com)'); i = j + 1; inBrace = false; } continue; }
        const ch = line[i];
        if ((lang === 'script' || lang === 'el' || lang === 'ms') && ch === '{') { inBrace = true; continue; }
        if (((lang === 'script' || lang === 'el' || lang === 'pine' || lang === 'afl' || lang === 'ninja') && line.slice(i, i + 2) === '//') || (lang === 'python' && ch === '#') || (lang === 'ninja' && ch === '#')) { push(line.slice(i), 'var(--c-com)'); break; }
        if (ch === '"') { let j = line.indexOf('"', i + 1); if (j < 0) { j = line.length - 1; } push(line.slice(i, j + 1), 'var(--c-str)'); i = j + 1; continue; }
        if (/[0-9]/.test(ch)) { let j = i; while (j < line.length && /[0-9.]/.test(line[j])) { j++; } push(line.slice(i, j), 'var(--c-num)'); i = j; continue; }
        if (/[A-Za-z_]/.test(ch)) {
          let j = i; while (j < line.length && /[A-Za-z0-9_]/.test(line[j])) { j++; } const w = line.slice(i, j); const u = w.toUpperCase();
          let c = 'var(--ink)';
          if (KW.indexOf(u) >= 0) { c = 'var(--c-kw)'; }
          else if ((lang === 'script' || lang === 'el') && (ACT.indexOf(u) >= 0 || /^PLOT[1-9]$/.test(u))) { c = 'var(--c-act)'; }
          else if (spec[u] || ((lang !== 'script' || line[j] === '(') && line[j] === '(')) { c = 'var(--c-fn)'; }
          else if (this.fieldName(u) || ['CLOSE', 'OPEN', 'HIGH', 'LOW'].indexOf(u) >= 0) { c = 'var(--c-fld)'; }
          else if (known && known[u]) { c = 'var(--c-id)'; }
          push(w, c); i = j; continue;
        }
        let j = i; while (j < line.length && !/[A-Za-z0-9_"{#\/]/.test(line[j])) { j++; } if (j === i) { j = i + 1; }
        push(line.slice(i, j), 'var(--ink2)'); i = j;
      }
      out.push(toks);
    });
    return out;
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


  // ---------- Formula builder workspace (design system) ----------
  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "ALBILAD": "البلاد", "ALERT": "تنبيه", "All": "الكل", "ALL": "الكل", "Ask PRO AI": "اسأل PRO AI", "Auctions": "المزادات", "BRIGHT": "فاتح", "BUY": "شراء", "Buy": "شراء", "BUY {0}": "شراء {0}", "BUY {0} · {1} @ {2}": "شراء {0} · {1} @ {2}", "Change": "التغير", "Clear": "مسح", "Close": "إغلاق", "CLOSE": "الإغلاق", "Close menu": "إغلاق القائمة", "Columns…": "الأعمدة…", "Comma": "فاصلة", "Copy": "نسخ", "DARK": "داكن", "Description": "الوصف", "Display": "العرض", "Done": "تم", "ETF": "صندوق متداول", "Exit": "خروج", "Flags": "العلامات", "FORMULA": "معادلة", "Formula builder": "منشئ المعادلات", "High": "الأعلى", "HIGH": "الأعلى", "Index": "المؤشر", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "Layout": "التخطيط", "Low": "الأدنى", "LOW": "الأدنى", "Market": "السوق", "Market Watch": "مراقبة السوق", "Maximize": "تكبير", "Menu map": "خريطة القوائم", "Name": "الاسم", "NEW": "جديد", "OPEN": "الافتتاح", "Open": "الافتتاح", "Options": "عقود الخيارات", "Prev": "السابق", "PREV": "السابق", "PRICE": "السعر", "Price": "السعر", "Pro Chart": "الرسم البياني المتقدم", "Profile": "الملف الشخصي", "Range %": "% النطاق", "Reset": "إعادة ضبط", "Reset layout": "إعادة ضبط التخطيط", "RESULTS · {0}": "النتائج · {0}", "SELL": "بيع", "Sell": "بيع", "SELL {0}": "بيع {0}", "SELL {0} · {1} @ {2}": "بيع {0} · {1} @ {2}", "STOP": "وقف", "Studies library": "مكتبة المؤشرات", "Tick": "وحدة التغير", "Time": "الوقت", "TRADES": "الصفقات", "Trades": "الصفقات", "Trading": "التداول", "VIEW": "العرض", "VOL": "الكمية", "VOLUME": "الكمية", "Volume": "الكمية", "Workspace": "مساحة العمل", "Workspace {0}": "مساحة العمل {0}", "{0} AM": "{0} ص", "{0} rows": "{0} صف", "{0} · PREVIEW": "{0} · معاينة", "✦ Thinking…": "✦ جارٍ التفكير…", "AFTER": "بعد", "Connecting…": "جارٍ الاتصال…", "Describe a formula": "صف المعادلة", "EDIT": "تعديل", "Formula": "معادلة", "LAST ▼": "آخر سعر ▼", "NAME": "الاسم", "need attention": "تحتاج إلى انتباه", "Offline assistant": "المساعد دون اتصال", "{0} of {1}": "{0} من {1}", "{0} weight": "وزن {0}", "ANY": "الكل", "Buy {0}": "شراء {0}", "MOVE": "الحركة", "Other": "أخرى", "Sell {0}": "بيع {0}", "Alert": "تنبيه", "Arrow": "سهم", "AUTO": "تلقائي", "Chart": "الرسم البياني", "Cross": "تقاطع", "EMA {0} close": "EMA {0} الإغلاق", "Explain the {0} OCT candle": "اشرح شمعة {0} أكتوبر", "Explain the {0} SEP candle": "اشرح شمعة {0} سبتمبر", "Flag": "العلم", "Line": "خط", "MACD {0} {1} {2} HIST": "MACD {0} {1} {2} المدرج", "MACD {0} {1} {2} SIG": "MACD {0} {1} {2} الإشارة", "Momentum {0}": "الزخم {0}", "OCT": "أكتوبر", "Range": "النطاق", "SEP": "سبتمبر", "STRENGTH": "القوة", "Support {0}–{1}": "الدعم {0}–{1}", "yes": "نعم", "{0} close": "إغلاق {0}", "{0} OCT": "{0} أكتوبر", "{0} OCT {1}": "{0} أكتوبر {1}", "{0} SEP {1}": "{0} سبتمبر {1}", "Alerts": "التنبيهات", "Analysis": "التحليل", "Charts": "الرسوم البيانية", "Help": "المساعدة", "Search actions…": "البحث في الإجراءات…", "Support": "الدعم", "type": "اكتب", "bars": "شموع", "Brush": "الفرشاة", "Bullish engulfing": "الابتلاعية الصاعدة", "Columns": "الأعمدة", "Comment": "تعليق", "daily": "يومي", "Momentum": "الزخم", "Note": "ملاحظة", "Path": "مسار", "session": "الجلسة", "Stochastic": "ستوكاستيك", "Text": "نص", "{0} lines": "{0} خطوط", ") to let the optimizer try different settings.": ") ليتمكن المُحسِّن من تجربة إعدادات مختلفة.", "+ Add": "+ إضافة", "+ Add rule": "+ إضافة قاعدة", "+ New ▾": "+ جديد ▾", ". Keep editing it in PRO Script — every other view (Pine, MetaStock, Python, Plain English) still works.": ". تابع تحريرها في PRO Script — جميع العروض الأخرى (Pine وMetaStock وPython والإنجليزية المبسطة) تظل تعمل.", "A strategy needs at least one Buy or SellShort rule": "تحتاج الاستراتيجية إلى قاعدة Buy أو SellShort واحدة على الأقل", "Actions ▾": "الإجراءات ▾", "Add a trend filter": "إضافة فلتر للاتجاه", "Add a {0} stop loss": "إضافة وقف خسارة {0}", "Add Inputs (for example": "أضف مدخلات (على سبيل المثال", "After \"then\" write an action: Buy, Sell, SellShort, BuyToCover, Alert(\"…\"), a variable assignment, or Begin … End": "بعد \"then\" اكتب إجراءً: Buy أو Sell أو SellShort أو BuyToCover أو Alert(\"…\") أو إسناد قيمة لمتغير أو Begin … End", "AI review": "مراجعة بالذكاء الاصطناعي", "Albilad MSCI Saudi Growth ETF · sample": "Albilad MSCI Saudi Growth ETF · عينة", "Alert when the close drops below the lower Bollinger band": "نبّهني عندما ينخفض الإغلاق دون نطاق بولينجر السفلي", "AmiBroker formula language": "لغة معادلات AmiBroker", "ANY BAR": "أي شمعة", "Auto-detect": "اكتشاف تلقائي", "AVG MOVE": "متوسط الحركة", "B = buy fill · S = short fill · X = exit · ◆ = alert. Fills at the next bar's open. {0} approximate daily bars read from the PRO {1} chart; real runs use the full Smart Ticker history.": "B = تنفيذ شراء · S = تنفيذ بيع على المكشوف · X = خروج · ◆ = تنبيه. التنفيذ عند افتتاح الشمعة التالية. {0} شمعة يومية تقريبية مقروءة من الرسم البياني PRO {1}؛ التشغيل الفعلي يستخدم السجل التاريخي الكامل في Smart Ticker.", "BACKTEST": "الاختبار التاريخي", "Bars ago": "قبل شموع", "Bollinger band touch": "ملامسة نطاق بولينجر", "Buy on a breakout above the {0} day high, exit below the {1} day low": "اشترِ عند الاختراق فوق أعلى سعر لـ {0} يوم، واخرج دون أدنى سعر لـ {1} يوم", "Buy when RSI {0} crosses above {1}, sell when it crosses above {2}, stop loss {3}": "اشترِ عندما يتقاطع RSI {0} صعودًا فوق {1}، وبع عندما يتقاطع صعودًا فوق {2}، وقف الخسارة {3}", "Calculate a value": "احسب قيمة", "Code to import": "الشيفرة المراد استيرادها", "Condition: crosses above / below, >, <, >=, <=, =, <>, and, or, not": "الشرط: crosses above / below، >، <، >=، <=، =، <>، and، or، not", "Copy or download your formula for another platform": "انسخ معادلتك أو نزّلها لمنصة أخرى", "Copy to My formulas": "نسخ إلى معادلاتي", "Default interval": "الفاصل الزمني الافتراضي", "Default value": "القيمة الافتراضية", "Delete": "حذف", "Describe a formula in your own words, or ask about the one in the editor. Try:": "صف معادلة بكلماتك الخاصة، أو اسأل عن المعادلة الموجودة في المحرر. جرّب:", "Describe it to PRO AI": "صفها لـ PRO AI", "Donchian breakout": "اختراق دونشيان", "Draw a line (Plot1 … Plot9)": "ارسم خطًا (Plot1 … Plot9)", "Draw line {0}, \"Zero\": {1}.": "ارسم الخط {0}، \"Zero\": {1}.", "Duplicate": "تكرار", "e.g. Buy when the {0}-day EMA crosses above the {1}-day SMA and RSI is above {2}, stop loss {3}": "مثال: اشترِ عندما يتقاطع EMA لـ {0} يوم صعودًا فوق SMA لـ {1} يوم ويكون RSI فوق {2}، وقف الخسارة {3}", "each input {0} … {1}": "كل مدخل {0} … {1}", "EDGE": "الأفضلية", "Edit in PRO Script": "تحرير في PRO Script", "Enter long at the next open (Sell exits)": "الدخول في مركز شراء عند الافتتاح التالي (Sell للخروج)", "Enter to send · Shift+Enter for a new line": "Enter للإرسال · Shift+Enter لسطر جديد", "Explain this formula": "اشرح هذه المعادلة", "Export formula": "تصدير المعادلة", "Fast": "سريع", "Fast EMA": "EMA السريع", "Fast stochastic %K, {0}–{1} · OSCILLATOR": "ستوكاستيك سريع %K، {0}–{1} · مذبذب", "Filter formulas": "تصفية المعادلات", "Fix the errors before adding to the chart": "أصلح الأخطاء قبل الإضافة إلى الرسم البياني", "Fix the errors in PRO Script before exporting.": "أصلح الأخطاء في PRO Script قبل التصدير.", "Formatted": "منسق", "FORMULA NAME": "اسم المعادلة", "Formulas are written once in PRO Script and translated automatically. Preview data: {0} · daily · {1} Sep – {2} Oct {3}.": "تُكتب المعادلات مرة واحدة في PRO Script وتُترجم تلقائيًا. بيانات المعاينة: {0} · يومي · {1} سبتمبر – {2} أكتوبر {3}.", "FROM": "من", "From EasyLanguage, Pine Script, MetaStock, AmiBroker AFL or Python — converted to PRO Script": "من EasyLanguage أو Pine Script أو MetaStock أو AmiBroker AFL أو Python — تُحوَّل إلى PRO Script", "FUNCTIONS": "الدوال", "Generated from the same formula, so every language gives the same signals. Verified by exporting and re-importing each template.": "مُولَّدة من المعادلة نفسها، لذا تعطي كل لغة الإشارات نفسها. تم التحقق بتصدير كل قالب وإعادة استيراده.", "HELP": "المساعدة", "HIT RATE": "نسبة النجاح", "How to use ·": "طريقة الاستخدام ·", "Import a formula": "استيراد معادلة", "Import as new formula": "استيراد كمعادلة جديدة", "IND": "مؤشر", "Indicator": "مؤشر فني", "Indicators ▾": "المؤشرات ▾", "Input name": "اسم المدخل", "Input on columns": "المدخلات في الأعمدة", "Inputs": "المدخلات", "Inputs & vars ▾": "المدخلات والمتغيرات ▾", "Insert": "إدراج", "Inserts at the cursor": "يُدرج عند موضع المؤشر", "Len {0} · {1} alerts": "Len {0} · {1} تنبيهات", "Length": "الطول", "Level": "المستوى", "Line name": "اسم الخط", "Line {0}": "الخط {0}", "lines drawn on the chart": "خطوط مرسومة على الرسم البياني", "Load a sample": "تحميل عينة", "Logic ▾": "المنطق ▾", "MA crossover + RSI filter": "تقاطع المتوسطات المتحركة + فلتر RSI", "MACD signal cross": "تقاطع إشارة MACD", "Math ▾": "رياضيات ▾", "Message to PRO AI": "رسالة إلى PRO AI", "MetaStock formula language": "لغة معادلات MetaStock", "Momentum oscillator": "مذبذب الزخم", "MY FORMULAS": "معادلاتي", "Name for the imported formula": "اسم المعادلة المستوردة", "Name for the new formula": "اسم المعادلة الجديدة", "Name your formula": "سمِّ معادلتك", "New alert": "تنبيه جديد", "New indicator": "مؤشر فني جديد", "New scan": "مسح جديد", "New strategy": "استراتيجية جديدة", "NinjaTrader {0} strategy / indicator": "استراتيجية / مؤشر فني NinjaTrader {0}", "No alerts on these {0} bars": "لا توجد تنبيهات على هذه الشموع الـ{0}", "NO CODE": "بدون برمجة", "No problems. The preview and backtest are live.": "لا توجد مشكلات. المعاينة والاختبار التاريخي يعملان مباشرةً.", "Notes that are not run": "ملاحظات لا يتم تنفيذها", "now {0}": "الآن {0}", "Number": "رقم", "off": "متوقف", "Offline analyst ·": "محلل دون اتصال ·", "Only {0} approximate daily bars: any result here is anecdotal. Test on the full Smart Ticker history before trading.": "فقط {0} شمعة يومية تقريبية: أي نتيجة هنا غير موثوقة. اختبرها على كامل سجل Smart Ticker قبل التداول.", "Other languages": "لغات أخرى", "over sold": "تشبع بيعي", "Parameter optimizer": "محسّن المعاملات", "Paste code here — for example a TradingView Pine Script strategy, an AmiBroker AFL system or a MetaStock indicator.": "الصق الكود هنا — على سبيل المثال استراتيجية Pine Script من TradingView أو نظام AFL من AmiBroker أو مؤشر فني من MetaStock.", "Paste code, open a file or try a sample": "الصق الكود أو افتح ملفاً أو جرّب عينة", "Pick a language on the left and press": "اختر لغة من القائمة ثم اضغط", "Pick values from the lists — the PRO Script code is written for you": "اختر القيم من القوائم — يُكتب كود PRO Script تلقائياً", "Plain English": "إنجليزية مبسطة", "Plots": "الرسوم", "PREVIEW": "معاينة", "Price ▾": "السعر ▾", "PRO Script code": "كود PRO Script", "PRO SCRIPT IN ONE MINUTE": "PRO Script في دقيقة واحدة", "PRO Script result": "نتيجة PRO Script", "PROBLEMS": "المشكلات", "Profit target %": "هدف الربح %", "Profit target percent": "نسبة هدف الربح", "Profit target, % from entry": "هدف الربح، % من سعر الدخول", "Raise an alert / scan hit": "إطلاق تنبيه / نتيجة مسح", "Readable description": "وصف مقروء", "Reads the formula and every result below, then proposes tested variants": "يقرأ المعادلة وكل النتائج أدناه، ثم يقترح بدائل مُختبرة", "Ready to run": "جاهز للتشغيل", "Recognises the language for you": "يتعرّف على اللغة تلقائياً", "Redo": "إعادة", "Relative strength index, {0}–{1} · OSCILLATOR": "مؤشر القوة النسبية، {0}–{1} · مذبذب", "Remove input": "إزالة المدخل", "Remove plot": "إزالة الرسم", "RESULTS": "النتائج", "Risk": "المخاطر", "RISKS": "المخاطر", "RSI reversal": "انعكاس RSI", "Rules": "القواعد", "Runs on this computer with built-in rules — no data leaves the page. Open the formula builder inside Claude to get full Claude answers.": "يعمل على هذا الجهاز بقواعد مدمجة — لا تغادر أي بيانات الصفحة. افتح منشئ المعادلات داخل Claude للحصول على إجابات Claude كاملة.", "Runs on {0} · TDWL as you type": "يعمل على {0} · TDWL أثناء الكتابة", "Sample of {0} approximate daily bars — results show the formula works, not how it would perform. Commission and slippage not included.": "عينة من {0} شمعة يومية تقريبية — تُظهر النتائج أن المعادلة تعمل، لا كيف سيكون أداؤها. لا تشمل العمولة والانزلاق السعري.", "Save": "حفظ", "Saved": "تم الحفظ", "SCAN": "مسح", "Scan": "مسح", "Search": "بحث", "Search functions": "البحث في الدوال", "Send ✦": "إرسال ✦", "Sensitivity": "الحساسية", "Settings the user can change": "إعدادات يمكن للمستخدم تغييرها", "settings users can change": "إعدادات يمكن للمستخدمين تغييرها", "Signal review on the {0} sample: {1} signal(s).": "مراجعة الإشارات على عينة {0}: {1} إشارة.", "Signal study": "دراسة الإشارات", "Slow SMA": "SMA البطيء", "Smart Ticker native · EasyLanguage-style": "أصلي في Smart Ticker · بأسلوب EasyLanguage", "Source code": "الكود المصدري", "Stop": "وقف", "Stop loss %": "وقف الخسارة %", "Stop loss percent": "نسبة وقف الخسارة", "Stop loss, % from entry": "وقف الخسارة، % من سعر الدخول", "STRAT": "استراتيجية", "Strategy": "استراتيجية", "STRENGTHS": "نقاط القوة", "Suggest an improvement": "اقترح تحسيناً", "Supported: moving averages, RSI, MACD, stochastic, CCI, ROC, momentum, ATR, standard deviation, Bollinger bands, highest / lowest, crosses, bars-ago offsets, inputs, buy / sell / short / cover rules, alerts, plots and % stops. Anything else is listed as skipped — nothing is dropped silently.": "المدعوم: المتوسطات المتحركة، RSI، MACD، الاستوكاستيك، CCI، ROC، الزخم، ATR، الانحراف المعياري، نطاقات بولينجر، الأعلى / الأدنى، التقاطعات، الإزاحة بعدد الشموع السابقة، المدخلات، قواعد الشراء / البيع / البيع على المكشوف / التغطية، التنبيهات، الرسوم ونسب الوقف %. أي شيء آخر يُدرج كمتجاوَز — لا يُحذف شيء دون إشعار.", "swing {0} alerts": "تأرجح {0} تنبيهات", "TEMPLATES": "القوالب", "The condition was never true on {0} between {1} Sep and {2} Oct": "لم يتحقق الشرط أبداً على {0} بين {1} سبتمبر و{2} أكتوبر", "The converted formula appears here as you paste.": "تظهر المعادلة المحوّلة هنا أثناء اللصق.", "Thinking…": "جارٍ التفكير…", "This formula is too advanced for the visual builder": "هذه المعادلة متقدمة جداً على المنشئ المرئي", "Tip": "نصيحة", "TO": "إلى", "to try it.": "لتجربتها.", "TradingView → Pine Editor → paste → Add to chart.": "TradingView → Pine Editor → الصق → Add to chart.", "TRANSLATE TO": "ترجمة إلى", "Turn stop off": "إيقاف الوقف", "Turn target off": "إيقاف الهدف", "TYPE": "النوع", "Undo": "تراجع", "Use best": "استخدام الأفضل", "Value": "القيمة", "Value {0} bar ago": "القيمة قبل {0} شمعة", "Visual builder": "المنشئ المرئي", "what happened after each buy / alert signal": "ما حدث بعد كل إشارة شراء / تنبيه", "What your formula does, step by step — share it with clients or compliance": "ما تفعله معادلتك خطوة بخطوة — شاركها مع العملاء أو إدارة الالتزام", "Your own calculated values": "قيمك المحسوبة الخاصة", "{0} bar": "{0} شمعة", "{0} bars": "{0} شموع", "{0} SEP": "{0} سبتمبر", "{0} signals on {1} bars. With this little data every number here is a hint, not evidence — re-run on the full Smart Ticker history.": "{0} إشارة على {1} شمعة. مع هذه البيانات القليلة كل رقم هنا مجرد إشارة وليس دليلاً — أعد التشغيل على كامل سجل Smart Ticker.", "{0} trade · {1}": "{0} صفقة · {1}", "— Indicators —": "— المؤشرات الفنية —", "— Inputs —": "— المدخلات —", "— Price —": "— السعر —", "— Value —": "— القيمة —", "● Unsaved changes": "● تغييرات غير محفوظة", "● {0} error": "● {0} خطأ", "✓ Compiled": "✓ تم التجميع", "✦ AI": "✦ ذكاء اصطناعي", "✦ AI Research": "✦ بحث بالذكاء الاصطناعي", "✦ Format": "✦ تنسيق", "✦ Review this formula": "✦ مراجعة هذه المعادلة", "⭱ Export": "⭱ تصدير", "⭳ Download": "⭳ تنزيل", "⭳ Import": "⭳ استيراد", "＋ Add to Pro Chart": "＋ إضافة إلى الرسم البياني المتقدم", "📂 Open file…": "📂 فتح ملف…", "AGE": "العمر", "Broker": "الوسيط", "for": "مقابل", "Portfolio": "المحفظة", "REVIEW": "مراجعة", "{0}–{1} kg": "{0}–{1} كجم", "+ Chart": "+ رسم بياني", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "App ·": "التطبيق ·", "Best": "الأفضل", "Custom": "مخصص", "Date": "التاريخ", "Deleted “": "تم حذف “", "Duplicated": "تم التكرار", "From": "من", "Generated": "تم الإنشاء", "Info": "معلومات", "Interval": "الفاصل", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Live": "مباشر", "Live · {0} s": "مباشر · {0} ث", "Mar": "مارس", "Max drawdown %": "أقصى تراجع %", "Metric": "المقياس", "Mode": "الوضع", "Move down": "تحريك لأسفل", "Move up": "تحريك لأعلى", "Oct": "أكتوبر", "Oct-{0}": "أكتوبر-{0}", "Off": "إيقاف", "Period": "الفترة", "Periods": "الفترات", "Range:": "النطاق:", "Report": "تقرير", "Reports": "التقارير", "Rows": "الصفوف", "Saved “": "تم حفظ “", "Sep": "سبتمبر", "Sep-{0}": "سبتمبر-{0}", "Source": "المصدر", "To": "إلى", "Value ≥ {0}": "القيمة ≥ {0}", "Volume {0}": "الكمية {0}", "the offline assistant": "المساعد دون اتصال", "{0} selected": "{0} محدد", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · ALBILAD": "{0} · البلاد", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1}": "{0}-أكتوبر-{1}", "{0}-Oct-{1} ·": "{0}-أكتوبر-{1} ·", "{0}-Oct-{1} · {2} – {3}": "{0}-أكتوبر-{1} · {2} – {3}", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1}": "{0}-سبتمبر-{1}", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "✦ Claude connected": "✦ Claude متصل", "+ INDICATOR": "+ مؤشر", "+ NEW": "+ جديد", "Condition": "الشرط", "Expected": "متوقع", "IMPORT": "استيراد", "Imported “": "تم استيراد “", "MACD line": "خط MACD", "MACD sig": "إشارة MACD", "MACD signal": "خط إشارة MACD", "Match": "مطابقة", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "Rate of change %": "معدل التغير %", "Remove": "إزالة", "Scan ·": "مسح ·", "Scan:": "مسح:", "Scanner": "الماسح", "Unexpected \"": "غير متوقع \"", "Unexpected \">\"": "غير متوقع \">\"", "Unknown name": "اسم غير معروف", "Within {0} of the {1}-bar high": "ضمن {0} من أعلى {1} شمعة", "a value": "قيمة", "crosses above": "يتقاطع صعوداً مع", "crosses below": "يتقاطع هبوطاً مع", "fast": "سريع", "is above": "أعلى من", "is below": "أدنى من", "sig": "إشارة", "slow": "بطيء", "smooth": "تنعيم", "vs {0}": "مقابل {0}", "{0} / {1} pass": "{0} / {1} مستوفٍ", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "✦ SCAN": "✦ مسح", "Added": "تمت الإضافة", "All · {0}": "الكل · {0}", "Bright": "فاتح", "Columns:": "الأعمدة:", "Dark": "داكن", "Drag to resize": "اسحب لتغيير الحجم", "ETF · {0}": "صندوق متداول · {0}", "Index · {0}": "المؤشر · {0}", "Layout “": "التخطيط “", "List": "القائمة", "None": "بدون", "columns ·": "أعمدة ·", "rules": "قواعد", "shown": "معروض", "” applied": "” تم تطبيقه", "⁦shown⁩": "⁦معروضة⁩", "#{0} %K({1}) is below {2}": "#{0} ‏%K({1}) أقل من {2}", "#{0} RSI({1}) is below {2}": "#{0} RSI({1}) أقل من {2}", "%K({0}) is below {1}": "%K({0}) أقل من {1}", "+ Add condition": "+ إضافة شرط", "AI pair-programming": "البرمجة المشتركة مع الذكاء الاصطناعي", "AI research": "أبحاث الذكاء الاصطناعي", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "AND": "و", "Add to Pro Chart": "إضافة إلى الرسم البياني المتقدم", "Advanced": "متقدم", "Advanced mode · every tool and panel": "الوضع المتقدم · جميع الأدوات واللوحات", "Advanced · {0}-{1}-{2} {3}": "متقدم · {0}-{1}-{2} {3}", "Ask PRO AI →": "اسأل PRO AI ←", "Avg trade": "متوسط الصفقة", "Back to Market Watch": "العودة إلى مراقبة السوق", "Backtest": "الاختبار التاريخي", "Backtest & results": "الاختبار التاريخي والنتائج", "Backtest review": "مراجعة الاختبار التاريخي", "Bars tested": "الشموع المختبرة", "Beginner": "مبتدئ", "Beginner mode · guided steps and the essentials": "وضع المبتدئ · خطوات موجّهة والأساسيات", "Build it without code": "ابنِها بدون كتابة كود", "Built-in views": "طرق العرض المدمجة", "Buy & hold": "شراء واحتفاظ", "Buy (enter long)": "شراء (دخول مركز شراء)", "Buy to cover": "شراء للتغطية", "Choose and order your quick actions": "اختر إجراءاتك السريعة ورتّبها", "Collapse panel": "طي اللوحة", "Command palette": "لوحة الأوامر", "Comparison": "مقارنة", "Customize quick actions": "تخصيص الإجراءات السريعة", "Delete rule": "حذف القاعدة", "Delete view": "حذف العرض", "Describe a formula, ask for fixes or explanations.": "صف معادلة، أو اطلب تصحيحات أو شروحات.", "Duplicate rule": "تكرار القاعدة", "EQUITY · START {0}": "حقوق الملكية · البداية {0}", "Editor": "المحرر", "Editor next to PRO AI and the preview": "المحرر بجانب PRO AI والمعاينة", "Editor with the function reference open": "المحرر مع مرجع الدوال مفتوحاً", "English": "الإنجليزية", "Every function and keyword with syntax and examples.": "كل دالة وكلمة مفتاحية مع الصيغة والأمثلة.", "Every panel, column and tool": "كل لوحة وعمود وأداة", "Expand panel": "توسيع اللوحة", "Experience level": "مستوى الخبرة", "Export": "تصدير", "Format code": "تنسيق الكود", "Formula & Strategy Builder": "منشئ المعادلات والاستراتيجيات", "Formula library": "مكتبة المعادلات", "Function reference": "مرجع الدوال", "Getting started": "البداية", "Go to": "الانتقال إلى", "Guided layout with the essentials": "تخطيط موجّه بالأساسيات", "Help & reference": "المساعدة والمراجع", "Hide panel": "إخفاء اللوحة", "Import": "استيراد", "LONG": "شراء", "Large backtest with the code beside it": "اختبار تاريخي كبير مع الكود بجانبه", "Library, editor, live preview and backtest": "المكتبة والمحرر ومعاينة مباشرة والاختبار التاريخي", "Live preview": "معاينة مباشرة", "Max drawdown": "أقصى تراجع", "Maximize panel": "تكبير اللوحة", "My view {0}": "عرضي {0}", "My views": "طرق العرض الخاصة بي", "Name this view, e.g. Morning review": "سمِّ هذا العرض، مثال: مراجعة الصباح", "Net profit": "صافي الربح", "New formula": "معادلة جديدة", "New here? Follow these steps. Switch to": "جديد هنا؟ اتبع هذه الخطوات. بدّل إلى", "No matching command": "لا يوجد أمر مطابق", "Open library →": "فتح المكتبة ←", "Or describe it to PRO AI": "أو صفه لـ PRO AI", "PLOTS · LAST TWO BARS": "المخططات · آخر شمعتين", "PRO AI assistant": "مساعد PRO AI", "PRO Script editor": "محرر PRO Script", "Panels": "اللوحات", "Panels · drag a panel header to move it, its corner to resize": "اللوحات · اسحب عنوان اللوحة لنقلها، وزاويتها لتغيير الحجم", "Pick a ready-made formula such as \"MA crossover + RSI filter\" and change it.": "اختر معادلة جاهزة مثل \"MA crossover + RSI filter\" وعدّلها.", "Profit factor": "معامل الربح", "QUICK": "سريع", "Quick actions": "الإجراءات السريعة", "RSI({0}) is below {1}": "RSI({0}) أقل من {1}", "RULE {0}": "القاعدة {0}", "Raise alert": "إطلاق تنبيه", "Reference": "المرجع", "Remove condition": "إزالة الشرط", "Restore panel": "استعادة اللوحة", "Results": "النتائج", "Runs on {0} · TDWL as you type ·": "يعمل على {0} · TDWL أثناء الكتابة ·", "Save and use it": "احفظ واستخدمها", "Save current view…": "حفظ العرض الحالي…", "Save the current layout, mode and filters as a view to come back to it in one click.": "احفظ التخطيط والوضع وعوامل التصفية الحالية كعرض للعودة إليه بنقرة واحدة.", "Save to My formulas, then add it to Pro Chart or use it in the Scanner.": "احفظها في معادلاتي، ثم أضفها إلى الرسم البياني المتقدم أو استخدمها في الماسح.", "Save view": "حفظ العرض", "Save →": "حفظ ←", "Saved views": "طرق العرض المحفوظة", "Say what you want in plain words; PRO AI writes the formula for you to check.": "قل ما تريده بكلمات بسيطة؛ يكتب PRO AI المعادلة لتراجعها.", "Search actions, panels, views…": "ابحث في الإجراءات واللوحات وطرق العرض…", "Search commands": "بحث في الأوامر", "Search every action, panel and view (Ctrl+K)": "ابحث في كل الإجراءات واللوحات وطرق العرض (Ctrl+K)", "See it on the chart": "شاهدها على الرسم البياني", "Sell (exit long)": "بيع (إغلاق مركز الشراء)", "Sell short": "بيع على المكشوف", "Show preview →": "عرض المعاينة ←", "Show problems": "عرض المشكلات", "Show, hide and arrange panels": "إظهار اللوحات وإخفاؤها وترتيبها", "Signal name (optional)": "اسم الإشارة (اختياري)", "Signal name or alert message": "اسم الإشارة أو رسالة التنبيه", "Slow": "بطيء", "Start from a template": "ابدأ من قالب", "Start over": "ابدأ من جديد", "Step-by-step guide for new users.": "دليل خطوة بخطوة للمستخدمين الجدد.", "Stop {0}": "وقف {0}", "Switch to Advanced mode": "التبديل إلى الوضع المتقدم", "Switch to Beginner mode": "التبديل إلى وضع المبتدئ", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "THEN": "ثم", "The Visual builder lets you combine conditions like \"Close crosses above the {0}-day average\" from menus.": "يتيح لك المنشئ المرئي الجمع بين شروط مثل \"الإغلاق يتجاوز متوسط {0} يوم للأعلى\" من القوائم.", "The formula drawn on the chart as you type.": "المعادلة مرسومة على الرسم البياني أثناء الكتابة.", "The live preview redraws as you edit; buy and sell signals appear as markers.": "تتحدث المعاينة المباشرة أثناء التحرير، وتظهر إشارات الشراء والبيع كعلامات.", "Tick the actions you use most; ▲▼ sets their order on the bar. Every action is also in Ctrl+K.": "حدد الإجراءات الأكثر استخدامًا؛ ▲▼ يضبط ترتيبها على الشريط. كل إجراء متاح أيضًا في Ctrl+K.", "Time in market": "المدة في السوق", "Today": "اليوم", "Trades, equity curve, alerts and statistics.": "الصفقات ومنحنى رأس المال والتنبيهات والإحصائيات.", "Type an action, panel, view or screen…": "اكتب إجراءً أو لوحة أو عرضًا أو شاشة…", "Undo edit": "تراجع عن التعديل", "View name": "اسم العرض", "Views": "طرق العرض", "Visual builder →": "المنشئ المرئي →", "Visual builder, PRO Script, other languages, plain English and AI research.": "المنشئ المرئي، PRO Script، لغات أخرى، الإنجليزية البسيطة، وبحث الذكاء الاصطناعي.", "Weight": "الوزن", "When": "عندما", "Win rate": "نسبة الربح", "Write & test": "الكتابة والاختبار", "Write once in PRO Script or build visually · live preview and backtest on {0} · translate to {1} platforms": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئيًا · معاينة مباشرة واختبار تاريخي على {0} · ترجمة إلى {1} منصات", "Your formulas and ready-made templates.": "معادلاتك والقوالب الجاهزة.", "above": "أعلى من", "and": "و", "at": "عند", "at or above (≥)": "عند أو أعلى من (≥)", "at or below (≤)": "عند أو أدنى من (≤)", "at the top any time for every tool, or press": "في الأعلى في أي وقت لكل الأدوات، أو اضغط", "bars ago": "شمعات مضت", "below": "أدنى من", "crosses": "يتقاطع", "equals (=)": "يساوي (=)", "for every command": "لكل الأوامر", "is above (>)": "أعلى من (>)", "is below (<)": "أدنى من (<)", "not equal (≠)": "لا يساوي (≠)", "of these are true": "من هذه صحيحة", "then": "ثم", "to find any action.": "للعثور على أي إجراء.", "{0} / {1} done": "{0} / {1} منجز", "{0} OCT @ {1}": "{0} أكتوبر @ {1}", "{0} commands": "{0} أمر", "{0} mine · {1} templates": "{0} خاصة بي · {1} قالب", "{0} of {1} shown": "عرض {0} من {1}", "{0} · cap {1}": "{0} · الحد الأقصى {1}", "▲ above {0} cap": "▲ أعلى من حد {0}", "Big ≥": "كبيرة ≥", "Click": "انقر", "IN {0}": "في {0}", "Mid": "المتوسط", "OUT {0}": "خارج {0}", "Vol": "الكمية", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· loaded": "· تم التحميل", "· now": "· الآن", "· updates": "· تحديثات", "File": "ملف", "Trade": "تداول", "Settings": "الإعدادات", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "Math": "رياضيات", "Logic": "منطق", "Actions": "إجراءات", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "{0} cols": "{0} أعمدة", "{0} shown": "{0} معروض", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "+ SECTION": "+ قسم", "Action": "الإجراء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Default": "الافتراضي", "OK": "موافق", "SECTION": "قسم", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "Orders": "الأوامر", "Windows": "النوافذ", "Research": "الأبحاث", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "commands": "أوامر", "move": "تنقّل", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Export…": "تصدير…", "Me": "حسابي", "Net {0}": "الصافي {0}", "Show": "عرض", "Style": "النمط", "Watch": "المراقبة", "✦ Ask PRO AI": "✦ اسأل PRO AI", "· Trades": "· الصفقات", "Connect": "اتصال", "MARKET": "السوق", "All {0}": "الكل {0}", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "Tools": "الأدوات", "Row menu": "قائمة الصف", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "{0} order signals": "{0} إشارات أوامر", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "{0} symbols": "{0} رمز", "TOTAL": "الإجمالي", "Sector": "القطاع", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "All markets": "كل الأسواق", "BUILD": "إنشاء", "✦ BUILD": "✦ إنشاء", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Account": "الحساب", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "▸ TASI": "▸ تاسي", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "Pro Scanner": "الماسح المتقدم", "Turnover": "القيمة", "Cash flow": "التدفق النقدي", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Password": "كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد"};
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

  __rv0() {
    const v = this.__rvFb();
    const st = this.state || {}; const set = (u) => this.setState(u);
    const dark = (st.theme || 'bright') === 'dark';
    // the right-hand tabs are now separate panels: when the logic switches tab, bring that panel forward
    const rt = st.rtab || 'preview';
    const map = { preview: 'preview', results: 'test', ai: 'aiasst', reference: 'ref' };
    if (this.__fbR !== undefined && this.__fbR !== rt) { const pid = map[rt]; setTimeout(() => this.__kShow(pid), 0); }
    this.__fbR = rt;
    const viewTo = (k) => () => { set({ view: k }); this.__kShow('editor'); };
    const kind = (v.kinds || []).find((k) => k.on);
    const ws = this.__kVals({
      id: 'fb', view: 'formula', title: 'Formula & Strategy Builder', ic: 'fx', theme: () => set({ theme: dark ? 'bright' : 'dark' }),
      sub: 'Write once in PRO Script or build visually · live preview and backtest on 9408 · translate to 6 platforms',
      panels: [
        { id: 'lib', title: 'Formula library', ic: 'list', desc: 'Your formulas and ready-made templates.', size: [2, 20] },
        { id: 'editor', title: 'Editor', ic: 'code', desc: 'Visual builder, PRO Script, other languages, plain English and AI research.', size: [6, 20] },
        { id: 'preview', title: 'Live preview', ic: 'chart', desc: 'The formula drawn on the chart as you type.', size: [4, 9] },
        { id: 'test', title: 'Backtest & results', ic: 'flask', desc: 'Trades, equity curve, alerts and statistics.', size: [4, 11] },
        { id: 'aiasst', title: 'PRO AI assistant', ic: 'ai', desc: 'Describe a formula, ask for fixes or explanations.', size: [4, 10] },
        { id: 'ref', title: 'Help & reference', ic: 'book', desc: 'Every function and keyword with syntax and examples.', size: [4, 10], adv: true },
        { id: 'guide', title: 'Getting started', ic: 'book', desc: 'Step-by-step guide for new users.', size: [3, 20] }
      ],
      layouts: {
        adv: [['lib', 0, 0, 2, 20], ['editor', 2, 0, 6, 20], ['preview', 8, 0, 4, 9], ['test', 8, 9, 4, 11]],
        beg: [['guide', 0, 0, 3, 20], ['editor', 3, 0, 5, 20], ['preview', 8, 0, 4, 10], ['aiasst', 8, 10, 4, 10]]
      },
      views: [
        { name: 'Write & test', ic: 'code', desc: 'Library, editor, live preview and backtest', mode: 'adv', layout: [['lib', 0, 0, 2, 20], ['editor', 2, 0, 6, 20], ['preview', 8, 0, 4, 9], ['test', 8, 9, 4, 11]] },
        { name: 'AI pair-programming', ic: 'ai', desc: 'Editor next to PRO AI and the preview', mode: 'adv', layout: [['editor', 0, 0, 6, 20], ['aiasst', 6, 0, 3, 20], ['preview', 9, 0, 3, 10], ['test', 9, 10, 3, 10]] },
        { name: 'Backtest review', ic: 'flask', desc: 'Large backtest with the code beside it', mode: 'adv', layout: [['editor', 0, 0, 5, 20], ['test', 5, 0, 7, 12], ['preview', 5, 12, 7, 8]] },
        { name: 'Reference', ic: 'book', desc: 'Editor with the function reference open', mode: 'adv', layout: [['lib', 0, 0, 2, 20], ['editor', 2, 0, 6, 20], ['ref', 8, 0, 4, 12], ['preview', 8, 12, 4, 8]] }
      ],
      actions: [
        { id: 'save', label: 'Save', ic: 'save', kind: 'pri', key: 'Alt+S', run: () => v.save() },
        { id: 'chart', label: 'Add to Pro Chart', ic: 'chart', run: () => v.addToChart() },
        { id: 'test', label: 'Backtest', ic: 'flask', key: 'Alt+B', run: () => { set({ rtab: 'results' }); this.__kShow('test'); } },
        { id: 'ai', label: 'Ask PRO AI', ic: 'ai', kind: 'ai', key: 'Alt+A', run: () => { set({ rtab: 'ai' }); this.__kShow('aiasst'); } },
        { id: 'new', label: 'New formula', ic: 'plus', key: 'Alt+N', run: () => { this.__kShow('lib'); set({ menu: 'new' }); } },
        { id: 'import', label: 'Import', ic: 'up', run: () => v.openImport() },
        { id: 'export', label: 'Export', ic: 'down', key: 'Alt+E', run: () => v.openExport() },
        { id: 'format', label: 'Format code', ic: 'wand', run: () => v.format(), adv: true },
        { id: 'undo', label: 'Undo edit', ic: 'refresh', run: () => v.undo(), adv: true },
        { id: 'visual', label: 'Visual builder', ic: 'sliders', run: viewTo('visual') },
        { id: 'script', label: 'PRO Script editor', ic: 'code', run: viewTo('script') },
        { id: 'other', label: 'Other languages', ic: 'globe', run: viewTo('other'), adv: true },
        { id: 'english', label: 'Plain English', ic: 'book', run: viewTo('english') },
        { id: 'research', label: 'AI research', ic: 'wand', kind: 'ai', run: viewTo('research'), adv: true },
        { id: 'ref', label: 'Function reference', ic: 'book', run: () => { set({ rtab: 'reference' }); this.__kShow('ref'); }, adv: true },
        { id: 'problems', label: 'Show problems', ic: 'bug', run: () => { set({ probOpen: true }); this.__kShow('editor'); } }
      ],
      pins: { adv: ['save', 'test', 'chart', 'ai', 'new', 'import', 'export', 'format'], beg: ['save', 'ai', 'visual', 'chart', 'english'] },
      guide: [
        { title: 'Start from a template', text: 'Pick a ready-made formula such as "MA crossover + RSI filter" and change it.', btn: 'Open library', run: () => this.__kShow('lib') },
        { title: 'Build it without code', text: 'The Visual builder lets you combine conditions like "Close crosses above the 20-day average" from menus.', btn: 'Visual builder', run: viewTo('visual') },
        { title: 'Or describe it to PRO AI', text: 'Say what you want in plain words; PRO AI writes the formula for you to check.', btn: 'Ask PRO AI', run: () => { set({ rtab: 'ai' }); this.__kShow('aiasst'); } },
        { title: 'See it on the chart', text: 'The live preview redraws as you edit; buy and sell signals appear as markers.', btn: 'Show preview', run: () => this.__kShow('preview') },
        { title: 'Save and use it', text: 'Save to My formulas, then add it to Pro Chart or use it in the Scanner.', btn: 'Save', run: () => v.save() }
      ],
      info: (id) => ({
        lib: { text: v.mineCount + ' mine · ' + v.tplCount + ' templates' },
        editor: { text: (v.name || 'Untitled') + (kind ? ' · ' + kind.label : '') + ' · ' + v.status },
        preview: { text: v.summary ? String(v.summary.title || '') : '' },
        test: { text: v.resultsBlocked ? 'fix errors to run' : '' },
        aiasst: { text: '' }
      }[id] || {}),
      toast: (t) => { set({ toast: t }); setTimeout(() => { if ((this.state || {}).toast === t) { this.setState({ toast: '' }); } }, 2600); },
      capture: () => { const s = this.state || {}; return { view: s.view || 'script', probOpen: s.probOpen !== false }; },
      apply: (o) => this.setState(Object.assign({}, o))
    });
    return Object.assign(v, { themeClass: v.themeClass + ' k-root', ws: ws, adv: ws.adv });
  }

  __rvFb() {
    this.fxListen();
    const st = this.state || {};
    const theme = st.theme === 'dark' ? 'dark' : 'bright';
    const mine = st.mine || this.starterMine();
    const tpls = this.templates();
    const curId = st.cur || 't_ma';
    const curItem = mine[curId] || tpls.find((t) => t.id === curId) || tpls[0];
    const code = st.code != null ? st.code : curItem.code;
    const name = st.name != null ? st.name : curItem.name;
    const kind = st.kind || curItem.kind;
    const view = st.view || 'script';
    const rtab = st.rtab || 'preview';
    const menu = st.menu || '';
    const drafts = st.drafts || {};
    const UP = 'var(--up)'; const DN = 'var(--dn)';
    const minus = '−';
    const sgn = (v, d) => (v > 0 ? '+' : v < 0 ? minus : '') + Math.abs(v).toFixed(d);
    const fx2 = (v) => (v == null || isNaN(v) ? '—' : (v < 0 ? minus : '') + Math.abs(v).toFixed(2));
    const seg = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', color: on ? 'var(--onacc)' : 'var(--ink)', border: on ? 'var(--acc)' : 'var(--line3)' });
    const hist = this.hist || (this.hist = { stack: [code], pos: 0 });
    const setCode = (c, extra) => {
      const h = this.hist; if (h.stack[h.pos] !== c) { h.stack = h.stack.slice(0, h.pos + 1); h.stack.push(c); if (h.stack.length > 200) { h.stack.shift(); } h.pos = h.stack.length - 1; }
      this.setState(Object.assign({ code: c, drafts: {} }, extra || {}));
    };
    const toast = (t) => { this.setState({ toast: t, menu: '' }); setTimeout(() => { if (this.state && this.state.toast === t) { this.setState({ toast: '' }); } }, 2600); };

    // ---------------- compile & run ----------------
    const parsed = this.parse(code);
    const prog = parsed.prog;
    const errors = parsed.errors; const warnings = parsed.warnings;
    const raw = this.bars(); const n = raw.length;
    const ok = errors.length === 0;
    let res = null; let bt = null;
    if (ok) { try { res = this.run(prog, raw); bt = this.backtest(res, raw); } catch (err) { errors.push({ line: 0, msg: 'Run error: ' + err.message }); } }
    const known = {}; prog.inputs.forEach((d) => { known[d.u] = 1; }); prog.vars.forEach((d) => { known[d.u] = 1; });
    const hasOrders = res ? ['BUY', 'SELL', 'SELLSHORT', 'BUYTOCOVER'].some((k) => res.orders[k].some((v) => v)) || /\b(buy|sell|sellshort|buytocover)\b/i.test(code.replace(/\{[^}]*\}/g, '')) : false;
    const tips = [];
    if (ok && kind === 'Strategy' && !/\b(buy|sellshort)\b/i.test(code.replace(/\{[^}]*\}|"[^"]*"/g, ''))) { tips.push({ line: 0, msg: 'A strategy needs at least one Buy or SellShort rule' }); }
    if (ok && (kind === 'Scan' || kind === 'Alert') && !/\balert\b/i.test(code.replace(/\{[^}]*\}|"[^"]*"/g, ''))) { tips.push({ line: 0, msg: 'Add  If … then Alert("…");  so the ' + kind.toLowerCase() + ' has something to report' }); }
    if (ok && kind === 'Indicator' && !/\bplot[1-9]\b/i.test(code)) { tips.push({ line: 0, msg: 'An indicator needs at least one Plot1(…) line' }); }
    const errLines = {}; errors.forEach((e) => { errLines[e.line] = 'err'; }); warnings.forEach((w) => { if (!errLines[w.line]) { errLines[w.line] = 'warn'; } });

    // ---------------- editor lines ----------------
    const hl = this.highlight(code, 'script', known);
    const lines = hl.map((toks, i) => ({ toks: toks.length ? toks : [{ t: ' ', c: 'var(--ink)' }], bg: errLines[i + 1] === 'err' ? 'var(--errbg)' : errLines[i + 1] === 'warn' ? 'var(--warnbg)' : 'transparent' }));
    const gutter = hl.map((_, i) => ({ n: String(i + 1), color: errLines[i + 1] === 'err' ? DN : errLines[i + 1] === 'warn' ? 'var(--warn)' : 'var(--dim)', mark: errLines[i + 1] === 'err' ? '●' : errLines[i + 1] === 'warn' ? '▲' : '' }));
    const editorH = (Math.max(hl.length, 18) * 20 + 24) + 'px';

    // ---------------- generated languages ----------------
    const meta = { name: name || 'My formula', kind: kind, overlay: true };
    let genCode = ''; let genLines = []; let englishLines = [];
    const cat = this.langCatalog();
    const langOf = (id) => cat.find((q) => q[0] === id) || cat[2];
    const genLang = ['el', 'pine', 'ms', 'afl', 'ninja', 'python'].indexOf(st.genLang) >= 0 ? st.genLang : 'pine';
    const hlLines = (txt, lg) => this.highlight(txt, lg, null).map((toks, i) => ({ n: String(i + 1), toks: toks.length ? toks : [{ t: ' ', c: 'var(--ink)' }] }));
    if (ok && view === 'other') { genCode = this.exportCode(prog, genLang, meta); genLines = hlLines(genCode, genLang); }
    if (ok && view === 'english') { englishLines = this.english(prog, meta).map((t, i) => ({ n: String(i + 1), text: t })); }

    // ---------------- visual builder ----------------
    const vis = ok ? this.toVisual(prog) : { ok: false, why: 'Fix the errors in PRO Script first', inputs: [], rules: [], plots: [] };
    const spec = this.fnSpec();
    const fnKeys = Object.keys(spec);
    const fields = ['Open', 'High', 'Low', 'Close'];
    const commit = (mut) => { const v = JSON.parse(JSON.stringify(vis)); mut(v); setCode(this.fromVisual(v)); };
    const numDraft = (key, cur, apply) => ({
      value: drafts[key] != null ? drafts[key] : String(cur),
      change: (e) => { const t = e.target.value; const d = Object.assign({}, drafts); d[key] = t; if (/^-?\d+(\.\d+)?$/.test(t.trim())) { commit((v) => apply(v, parseFloat(t))); this.setState({ drafts: Object.assign({}, d) }); } else { this.setState({ drafts: d }); } }
    });
    const operandUI = (o, path, get) => {
      const kindVal = o.k === 'fn' ? 'fn:' + o.name : o.k === 'field' ? 'field:' + o.name : o.k === 'id' ? 'id:' + o.name : 'num';
      const opts = [{ v: '', l: '— Price —', dis: true }].concat(fields.map((f) => ({ v: 'field:' + f, l: f })))
        .concat([{ v: '', l: '— Indicators —', dis: true }]).concat(fnKeys.filter((k) => spec[k][4] !== 'math').map((k) => ({ v: 'fn:' + k, l: this.fnName(k) })))
        .concat(vis.inputs.length ? [{ v: '', l: '— Inputs —', dis: true }].concat(vis.inputs.map((d) => ({ v: 'id:' + d.name, l: d.name }))) : [])
        .concat([{ v: '', l: '— Value —', dis: true }, { v: 'num', l: 'Number' }])
        .map((q) => ({ v: q.v, l: q.l, dis: !!q.dis, sel: q.v === kindVal }));
      const pick = (e) => {
        const val = e.target.value;
        commit((v) => {
          const tgt = get(v);
          if (val === 'num') { Object.keys(tgt).forEach((kk) => delete tgt[kk]); Object.assign(tgt, { k: 'num', v: 30, off: 0 }); }
          else if (val.indexOf('field:') === 0) { Object.keys(tgt).forEach((kk) => delete tgt[kk]); Object.assign(tgt, { k: 'field', name: val.slice(6), off: 0 }); }
          else if (val.indexOf('id:') === 0) { Object.keys(tgt).forEach((kk) => delete tgt[kk]); Object.assign(tgt, { k: 'id', name: val.slice(3), off: 0 }); }
          else if (val.indexOf('fn:') === 0) {
            const f = val.slice(3); const sg = spec[f][3]; const params = sg.slice(sg.indexOf('(') + 1, -1).split(',').map((s) => s.trim());
            Object.keys(tgt).forEach((kk) => delete tgt[kk]);
            Object.assign(tgt, { k: 'fn', name: f, off: 0, args: params.map((pn) => (pn === 'Price' ? { k: 'field', name: 'Close', off: 0 } : { k: 'num', v: pn === 'NumDevs' ? 2 : pn === 'Fast' ? 12 : pn === 'Slow' ? 26 : 14, off: 0 })) });
          }
        });
      };
      const argUI = (a, ai) => {
        const av = a.k === 'field' ? 'field:' + a.name : a.k === 'id' ? 'id:' + a.name : 'num';
        const sg = spec[o.name][3]; const pnames = sg.slice(sg.indexOf('(') + 1, -1).split(',').map((s) => s.trim());
        const aopts = fields.map((f) => ({ v: 'field:' + f, l: f })).concat(vis.inputs.map((d) => ({ v: 'id:' + d.name, l: d.name }))).concat([{ v: 'num', l: '#' }]).map((q) => ({ v: q.v, l: q.l, sel: q.v === av, dis: false }));
        const nd = numDraft(path + 'a' + ai, a.k === 'num' ? a.v : 0, (v, x) => { get(v).args[ai] = { k: 'num', v: x, off: 0 }; });
        return {
          label: pnames[ai] || 'Value', opts: aopts, isNum: a.k === 'num', value: nd.value, change: nd.change,
          pick: (e) => { const val = e.target.value; commit((v) => { const g = get(v).args; g[ai] = val === 'num' ? { k: 'num', v: 14, off: 0 } : val.indexOf('field:') === 0 ? { k: 'field', name: val.slice(6), off: 0 } : { k: 'id', name: val.slice(3), off: 0 }; }); }
        };
      };
      const nd = numDraft(path + 'n', o.k === 'num' ? o.v : 0, (v, x) => { Object.assign(get(v), { v: x }); });
      const od = numDraft(path + 'o', o.off || 0, (v, x) => { get(v).off = Math.max(0, Math.round(x)); });
      return { opts: opts, pick: pick, isNum: o.k === 'num', value: nd.value, change: nd.change, isFn: o.k === 'fn', args: o.k === 'fn' ? o.args.map(argUI) : [], off: od.value, offChange: od.change };
    };
    const opOpts = [['xa', 'crosses above'], ['xb', 'crosses below'], ['>', 'is above (>)'], ['<', 'is below (<)'], ['>=', 'at or above (≥)'], ['<=', 'at or below (≤)'], ['=', 'equals (=)'], ['<>', 'not equal (≠)']];
    const actOpts = [['BUY', 'Buy (enter long)'], ['SELL', 'Sell (exit long)'], ['SELLSHORT', 'Sell short'], ['BUYTOCOVER', 'Buy to cover'], ['ALERT', 'Raise alert']];
    const visRules = vis.ok ? vis.rules.map((r, ri) => ({
      num: String(ri + 1),
      joinOpts: [['and', 'ALL'], ['or', 'ANY']].map((j) => ({ v: j[0], l: j[1], sel: j[0] === r.join, dis: false })),
      pickJoin: (e) => commit((v) => { v.rules[ri].join = e.target.value; }),
      conds: r.conds.map((c, ci) => ({
        first: ci === 0, joinWord: r.join.toUpperCase(),
        l: operandUI(c.l, 'r' + ri + 'c' + ci + 'l', (v) => v.rules[ri].conds[ci].l),
        r: operandUI(c.r, 'r' + ri + 'c' + ci + 'r', (v) => v.rules[ri].conds[ci].r),
        opOpts: opOpts.map((q) => ({ v: q[0], l: q[1], sel: q[0] === c.op, dis: false })),
        pickOp: (e) => commit((v) => { v.rules[ri].conds[ci].op = e.target.value; }),
        remove: () => commit((v) => { v.rules[ri].conds.splice(ci, 1); })
      })),
      noConds: r.conds.length === 0,
      addCond: () => commit((v) => { v.rules[ri].conds.push({ l: { k: 'field', name: 'Close', off: 0 }, op: '>', r: { k: 'fn', name: 'AVERAGE', args: [{ k: 'field', name: 'Close', off: 0 }, { k: 'num', v: 10, off: 0 }], off: 0 } }); }),
      actOpts: actOpts.map((q) => ({ v: q[0], l: q[1], sel: q[0] === r.act, dis: false })),
      pickAct: (e) => commit((v) => { v.rules[ri].act = e.target.value; }),
      text: r.text, textPh: r.act === 'ALERT' ? 'Alert message' : 'Signal name (optional)',
      textChange: (e) => { const t = e.target.value.replace(/"/g, ''); commit((v) => { v.rules[ri].text = t; }); },
      actColor: r.act === 'BUY' || r.act === 'BUYTOCOVER' ? UP : r.act === 'ALERT' ? 'var(--acc)' : DN,
      remove: () => commit((v) => { v.rules.splice(ri, 1); }),
      dup: () => commit((v) => { v.rules.splice(ri + 1, 0, JSON.parse(JSON.stringify(v.rules[ri]))); })
    })) : [];
    const visInputs = vis.ok ? vis.inputs.map((d, di) => {
      const nd = numDraft('in' + di, d.def, (v, x) => { v.inputs[di].def = x; });
      return {
        name: d.name, value: nd.value, change: nd.change,
        rename: (e) => { const nn = e.target.value.replace(/[^A-Za-z0-9_]/g, ''); if (!nn || !/^[A-Za-z_]/.test(nn)) { return; } const old = d.name; commit((v) => { v.inputs[di].name = nn; const walk = (o) => { if (!o) { return; } if (o.k === 'id' && o.name === old) { o.name = nn; } if (o.args) { o.args.forEach(walk); } }; v.rules.forEach((r) => r.conds.forEach((c) => { walk(c.l); walk(c.r); })); v.plots.forEach((p) => walk(p.o)); if (v.stop === old) { v.stop = nn; } if (v.target === old) { v.target = nn; } }); },
        remove: () => commit((v) => { v.inputs.splice(di, 1); })
      };
    }) : [];
    const riskVal = (k) => (vis[k] == null ? '' : typeof vis[k] === 'number' ? String(vis[k]) : vis[k] + ' (' + ((vis.inputs.find((d) => d.name === vis[k]) || {}).def) + ')');
    const stopD = numDraft('stop', typeof vis.stop === 'number' ? vis.stop : '', (v, x) => { v.stop = x; });
    const tgtD = numDraft('target', typeof vis.target === 'number' ? vis.target : '', (v, x) => { v.target = x; });
    const visPlots = vis.ok ? vis.plots.map((p, pi) => ({
      label: p.label, o: operandUI(p.o, 'p' + pi, (v) => v.plots[pi].o),
      labelChange: (e) => { const t = e.target.value.replace(/"/g, ''); commit((v) => { v.plots[pi].label = t; }); },
      remove: () => commit((v) => { v.plots.splice(pi, 1); }), color: ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)'][pi % 4]
    })) : [];

    // ---------------- preview chart ----------------
    const O = raw.map((b) => b[2]); const Hh = raw.map((b) => b[3]); const Ll = raw.map((b) => b[4]); const C = raw.map((b) => b[5]);
    const plots = res ? res.plots.slice(0, 6) : [];
    const pmin = Math.min(...Ll); const pmax = Math.max(...Hh);
    const isOverlay = (p) => { const v = p.v.filter((q) => q != null); if (!v.length) { return true; } const a = Math.min(...v); const b = Math.max(...v); return a >= pmin * 0.85 && b <= pmax * 1.15; };
    const ov = plots.filter(isOverlay); const pn = plots.filter((p) => !isOverlay(p));
    const vals = Hh.concat(Ll); ov.forEach((p) => p.v.forEach((q) => { if (q != null) { vals.push(q); } }));
    const lo = Math.min(...vals) - 0.03; const hi = Math.max(...vals) + 0.03;
    const PH = 300; const slot = 1000 / n; const x = (i) => slot * (i + 0.5);
    const y = (p) => 14 + ((hi - p) / (hi - lo)) * (PH - 28);
    const f2 = (v) => v.toFixed(2);
    const pathOf = (arr, yy) => { let s = ''; let pen = false; arr.forEach((v, i) => { if (v == null) { pen = false; return; } s += (pen ? 'L' : 'M') + f2(x(i)) + ' ' + f2(yy(v)); pen = true; }); return s || 'M0 0'; };
    let wU = ''; let wD = ''; let bU = ''; let bD = '';
    raw.forEach((b, i) => { const bw = slot * 0.6; const top = Math.min(y(b[2]), y(b[5])); const bh = Math.max(1.2, Math.abs(y(b[5]) - y(b[2]))); const wk = 'M' + f2(x(i)) + ' ' + f2(y(b[3])) + 'V' + f2(y(b[4])); const bd = 'M' + f2(x(i) - bw / 2) + ' ' + f2(top) + 'h' + f2(bw) + 'v' + f2(bh) + 'h' + f2(-bw) + 'z'; if (b[5] >= b[2]) { wU += wk; bU += bd; } else { wD += wk; bD += bd; } });
    const COLORS = ['var(--s1)', 'var(--s2)', 'var(--s3)', 'var(--s4)', 'var(--s5)', 'var(--s1)'];
    const slotsOf = (list, yy) => { const out = list.map((p) => ({ d: pathOf(p.v, yy), color: COLORS[plots.indexOf(p)], show: 'inline' })); while (out.length < 4) { out.push({ d: 'M0 0', color: 'transparent', show: 'none' }); } return out; };
    const ovSlots = slotsOf(ov, y);
    const pv = []; pn.forEach((p) => p.v.forEach((q) => { if (q != null) { pv.push(q); } }));
    const pLo = pv.length ? Math.min(...pv) : 0; const pHi = pv.length ? Math.max(...pv) : 1; const PP = 110;
    const py = (v) => 8 + ((pHi - v) / ((pHi - pLo) || 1)) * (PP - 16);
    const paneSlots = slotsOf(pn, py);
    const markers = [];
    if (bt) { bt.trades.forEach((t) => { markers.push({ kind: t.dir > 0 ? 'B' : 'S', color: t.dir > 0 ? UP : DN, left: (x(t.inI) / 10).toFixed(2) + '%', top: ((t.dir > 0 ? (y(Ll[t.inI]) + 4) : (y(Hh[t.inI]) - 20)) / PH * 100).toFixed(2) + '%' }); if (!t.open) { markers.push({ kind: 'X', color: 'var(--ink2)', left: (x(t.outI) / 10).toFixed(2) + '%', top: ((t.dir > 0 ? y(Hh[t.outI]) - 20 : y(Ll[t.outI]) + 4) / PH * 100).toFixed(2) + '%' }); } }); }
    if (res) { const seen = {}; res.alerts.forEach((a) => { if (seen[a.i]) { return; } seen[a.i] = 1; markers.push({ kind: '◆', color: 'var(--acc)', left: (x(a.i) / 10).toFixed(2) + '%', top: ((y(Hh[a.i]) - 20) / PH * 100).toFixed(2) + '%' }); }); }
    const legend = plots.map((p, i) => ({ label: p.label, value: fx2(p.v[n - 1]), color: COLORS[i], where: isOverlay(p) ? 'price' : 'pane' }));
    const dateOf = (i) => raw[i][0] + ' ' + (i >= 16 ? 'OCT' : 'SEP');
    const axis = [0, 5, 10, 15, 21].map((i) => ({ left: (x(i) / 10).toFixed(2) + '%', label: dateOf(i) }));
    const pticks = []; for (let pp = Math.ceil(lo * 10) / 10; pp <= hi; pp += 0.1) { pticks.push({ top: ((y(pp) - 7) / PH * 100).toFixed(2) + '%', label: pp.toFixed(2) }); }

    // ---------------- results ----------------
    const tradeRows = bt ? bt.trades.map((t) => ({ side: t.dir > 0 ? 'LONG' : 'SHORT', sideColor: t.dir > 0 ? UP : DN, label: t.label, inD: dateOf(t.inI), inP: t.inP.toFixed(2), outD: t.open ? 'open' : dateOf(t.outI), outP: t.outP.toFixed(2), pct: sgn(t.pct, 2) + '%', color: t.pct >= 0 ? UP : DN, why: t.why })) : [];
    const stats = bt ? [
      ['Net profit', sgn(bt.net, 2) + '%', bt.net >= 0 ? UP : DN], ['Buy & hold', sgn(bt.bh, 2) + '%', bt.bh >= 0 ? UP : DN], ['Trades', String(bt.count), 'var(--ink)'],
      ['Win rate', bt.winRate.toFixed(0) + '%', 'var(--ink)'], ['Profit factor', bt.pf === Infinity ? '∞' : bt.pf.toFixed(2), 'var(--ink)'], ['Max drawdown', minus + bt.mdd.toFixed(2) + '%', DN],
      ['Avg trade', sgn(bt.avg, 2) + '%', bt.avg >= 0 ? UP : DN], ['Time in market', bt.exposure.toFixed(0) + '%', 'var(--ink)'], ['Bars tested', String(n), 'var(--ink)']
    ].map((s) => ({ label: s[0], value: s[1], color: s[2] })) : [];
    const eqMin = bt ? Math.min(...bt.curve, 100) : 99; const eqMax = bt ? Math.max(...bt.curve, 100) : 101;
    const eqPath = bt ? bt.curve.map((v, i) => (i ? 'L' : 'M') + f2((i / (n - 1)) * 1000) + ' ' + f2(6 + ((eqMax - v) / ((eqMax - eqMin) || 1)) * 68)).join('') : 'M0 0';
    const eqBase = bt ? f2(6 + ((eqMax - 100) / ((eqMax - eqMin) || 1)) * 68) : '40';
    const alertRows = res ? res.alerts.slice().reverse().map((a) => ({ date: dateOf(a.i), text: a.text, close: C[a.i].toFixed(2) })) : [];
    const plotRows = plots.map((p, i) => ({ label: p.label, color: COLORS[i], last: fx2(p.v[n - 1]), prev: fx2(p.v[n - 2]), chg: p.v[n - 1] != null && p.v[n - 2] != null ? sgn(p.v[n - 1] - p.v[n - 2], 2) : '—' }));
    const orderCount = res ? ['BUY', 'SELL', 'SELLSHORT', 'BUYTOCOVER'].reduce((a, k) => a + res.orders[k].reduce((q, v) => q + v, 0), 0) : 0;
    const summary = !ok ? { title: 'Fix ' + errors.length + ' problem' + (errors.length > 1 ? 's' : '') + ' to run', color: DN, sub: 'The preview updates as you type' }
      : (hasOrders || kind === 'Strategy') ? { title: (bt.count ? bt.count + ' trade' + (bt.count > 1 ? 's' : '') + ' · ' + sgn(bt.net, 2) + '%' : 'No trades on these 22 bars'), color: bt.net >= 0 ? UP : DN, sub: orderCount + ' order signal' + (orderCount === 1 ? '' : 's') + ' · fills at the next bar\'s open' }
        : res.alerts.length ? { title: res.alerts.length + ' alert' + (res.alerts.length > 1 ? 's' : '') + ' on 22 bars', color: 'var(--acc)', sub: 'Last: ' + dateOf(res.alerts[res.alerts.length - 1].i) + ' · ' + res.alerts[res.alerts.length - 1].text }
          : (kind === 'Scan' || kind === 'Alert' || /\balert\s*\(/i.test(code)) && !plots.length ? { title: 'No alerts on these 22 bars', color: 'var(--mute)', sub: 'The condition was never true on 9408 between 08 Sep and 08 Oct' }
          : { title: plots.length + ' line' + (plots.length === 1 ? '' : 's') + ' plotted', color: 'var(--s1)', sub: plots.length ? plots.map((p) => p.label + ' ' + fx2(p.v[n - 1])).join(' · ') : 'No alerts fired on these bars' };

    // ---------------- reference ----------------
    const refQ = (st.refQ || '').trim().toLowerCase();
    const insertAt = (snip) => { const c = this.caret != null && this.caret <= code.length ? this.caret : code.length; const pre = code.slice(0, c); const post = code.slice(c); const sp = pre && !/[\s(\[,]$/.test(pre) ? ' ' : ''; const nc = pre + sp + snip + post; this.caret = c + sp.length + snip.length; setCode(nc, { menu: '', view: 'script' }); };
    const refItems = fnKeys.map((k) => ({ name: this.fnName(k), sig: spec[k][3], desc: spec[k][2], kind: spec[k][4] === 'osc' ? 'OSCILLATOR' : spec[k][4] === 'math' ? 'MATH' : 'PRICE-SCALE', insert: () => insertAt(spec[k][3].replace('Price', 'Close').replace('Length', '14').replace('NumDevs', '2').replace('Fast', '12').replace('Slow', '26').replace('Value', 'Close').replace('A, B', 'Open, Close')) }))
      .filter((r) => !refQ || (r.name + ' ' + r.desc).toLowerCase().includes(refQ));
    const syntax = [
      ['Inputs: Len(14), Level(30);', 'Settings the user can change'], ['Vars: R(0);', 'Your own calculated values'], ['R = RSI(Close, Len);', 'Calculate a value'],
      ['If R crosses above Level then', 'Condition: crosses above / below, >, <, >=, <=, =, <>, and, or, not'], ['    Buy ("Long") next bar at market;', 'Enter long at the next open (Sell exits)'],
      ['    Alert("RSI turned up");', 'Raise an alert / scan hit'], ['Close[1]', 'Value 1 bar ago'], ['SetStopLossPct(3);', 'Stop loss, % from entry'], ['SetProfitTargetPct(6);', 'Profit target, % from entry'],
      ['Plot1(R, "RSI");', 'Draw a line (Plot1 … Plot9)'], ['{ comment }  // comment', 'Notes that are not run']
    ].map((r) => ({ code: r[0], desc: r[1] }));

    // ---------------- insert menus ----------------
    const menuDefs = {
      price: [['Close', 'Close'], ['Open', 'Open'], ['High', 'High'], ['Low', 'Low'], ['Close 1 bar ago', 'Close[1]'], ['Typical price', '(High + Low + Close) / 3']],
      ind: fnKeys.filter((k) => spec[k][4] !== 'math').map((k) => [this.fnName(k) + ' — ' + spec[k][2], spec[k][3].replace('Price', 'Close').replace('Length', '14').replace('NumDevs', '2').replace('Fast', '12').replace('Slow', '26')]),
      math: [['Abs(x)', 'Abs(Close - Open)'], ['Max(a, b)', 'Max(Open, Close)'], ['Min(a, b)', 'Min(Open, Close)'], ['Highest(x, n)', 'Highest(High, 10)'], ['Lowest(x, n)', 'Lowest(Low, 10)'], ['StdDev(x, n)', 'StdDev(Close, 20)']],
      logic: [['If … then', 'If  then\n    '], ['and', 'and'], ['or', 'or'], ['not', 'not'], ['crosses above', 'crosses above'], ['crosses below', 'crosses below']],
      act: [['Buy next bar', 'Buy next bar at market;'], ['Sell next bar', 'Sell next bar at market;'], ['Sell short', 'SellShort next bar at market;'], ['Buy to cover', 'BuyToCover next bar at market;'], ['Alert', 'Alert("Message");'], ['Plot a line', 'Plot1(Close, "Line");'], ['Stop loss %', 'SetStopLossPct(3);'], ['Profit target %', 'SetProfitTargetPct(6);']],
      decl: [['Inputs: …', 'Inputs: Len(14);'], ['Vars: …', 'Vars: Value1(0);'], ['Comment', '{  }']]
    };
    const insertMenus = [['decl', 'Inputs & vars'], ['price', 'Price'], ['ind', 'Indicators'], ['math', 'Math'], ['logic', 'Logic'], ['act', 'Actions']].map((m) => ({
      label: m[1], open: menu === 'ins:' + m[0], bg: menu === 'ins:' + m[0] ? 'var(--sel)' : 'var(--bg)', color: menu === 'ins:' + m[0] ? 'var(--acc)' : 'var(--ink)',
      pick: () => this.setState({ menu: menu === 'ins:' + m[0] ? '' : 'ins:' + m[0] }),
      items: menuDefs[m[0]].map((it) => ({ label: it[0], snip: it[1].split('\n')[0], insert: () => insertAt(it[1]) }))
    }));
    const opChips = ['+', '−', '×', '÷', '>', '<', '>=', '<=', '=', '<>', '(', ')', '[1]'].map((o) => ({ label: o, insert: () => insertAt({ '−': '-', '×': '*', '÷': '/' }[o] || o) }));

    // ---------------- library sidebar ----------------
    const q = (st.q || '').trim().toLowerCase();
    const kindBadge = { Indicator: ['IND', 'var(--s1)'], Scan: ['SCAN', 'var(--s4)'], Strategy: ['STRAT', 'var(--s2)'], Alert: ['ALERT', 'var(--s5)'] };
    const load = (it) => { this.hist = { stack: [it.code], pos: 0 }; this.caret = null; this.setState({ cur: it.id, code: it.code, name: it.name, kind: it.kind, drafts: {}, menu: '' }); };
    const libRow = (it, isMine) => ({
      name: it.name, badge: kindBadge[it.kind][0], badgeColor: kindBadge[it.kind][1], active: it.id === curId,
      bg: it.id === curId ? 'var(--sel)' : 'transparent', ring: it.id === curId ? 'inset 3px 0 0 var(--acc)' : 'none', color: it.id === curId ? 'var(--acc)' : 'var(--ink)',
      pick: () => load(it), mine: isMine,
      dup: () => { const id = 'm_' + Date.now(); const m = Object.assign({}, mine); m[id] = { id: id, name: it.name + ' copy', kind: it.kind, code: it.code }; this.hist = { stack: [it.code], pos: 0 }; this.setState({ mine: m, cur: id, code: it.code, name: it.name + ' copy', kind: it.kind }); toast('Duplicated "' + it.name + '"'); },
      del: () => { const m = Object.assign({}, mine); delete m[it.id]; const t0 = tpls[0]; this.hist = { stack: [t0.code], pos: 0 }; this.setState({ mine: m, cur: t0.id, code: t0.code, name: t0.name, kind: t0.kind }); toast('Deleted "' + it.name + '"'); }
    });
    const mineRows = Object.keys(mine).map((k) => mine[k]).filter((it) => !q || it.name.toLowerCase().includes(q)).map((it) => libRow(it, true));
    const tplRows = tpls.filter((it) => !q || it.name.toLowerCase().includes(q)).map((it) => libRow(it, false));
    const newMenuBase = ['Indicator', 'Scan', 'Strategy', 'Alert'].map((k) => ({
      label: 'New ' + k.toLowerCase(), badge: kindBadge[k][0], badgeColor: kindBadge[k][1],
      pick: () => { const id = 'm_' + Date.now(); const m = Object.assign({}, mine); const c = this.blank(k); m[id] = { id: id, name: 'New ' + k.toLowerCase(), kind: k, code: c }; this.hist = { stack: [c], pos: 0 }; this.setState({ mine: m, cur: id, code: c, name: m[id].name, kind: k, menu: '', view: 'script' }); }
    }));
    const newMenu = [{ label: 'Describe it to PRO AI', badge: '✦ AI', badgeColor: 'var(--s3)', pick: () => this.setState({ rtab: 'ai', menu: '' }) }].concat(newMenuBase);
    const isMineCur = !!mine[curId];
    const dirty = isMineCur ? (mine[curId].code !== code || mine[curId].name !== name || mine[curId].kind !== kind) : code !== curItem.code;

    const kinds = ['Indicator', 'Scan', 'Strategy', 'Alert'].map((k) => Object.assign({ label: k, on: k === kind, pick: () => this.setState({ kind: k }) }, seg(k === kind)));
    const views = [['visual', 'Visual builder', 'NO CODE'], ['script', 'PRO Script', 'EDIT'], ['other', 'Other languages', '6'], ['english', 'Plain English', 'AUTO'], ['research', '✦ AI Research', 'NEW']].map((v) => ({
      label: v[1], tag: v[2], on: v[0] === view, bg: v[0] === view ? 'var(--bg)' : 'transparent', ring: v[0] === view ? 'inset 0 -2px 0 var(--acc)' : 'none', color: v[0] === view ? 'var(--acc)' : 'var(--ink2)',
      tagColor: v[2] === 'NO CODE' || v[2] === 'EDIT' ? 'var(--up)' : v[2] === 'NEW' ? 'var(--s3)' : 'var(--mute)', pick: () => this.setState({ view: v[0], menu: '' })
    }));
    const rtabs = [['preview', 'PREVIEW'], ['results', hasOrders || kind === 'Strategy' ? 'BACKTEST' : 'RESULTS'], ['ai', '✦ AI'], ['reference', 'HELP']].map((t) => ({
      label: t[1], on: t[0] === rtab, bg: t[0] === rtab ? 'var(--bg)' : 'transparent', ring: t[0] === rtab ? 'inset 0 -2px 0 var(--acc)' : 'none', color: t[0] === rtab ? 'var(--acc)' : 'var(--mute)', pick: () => this.setState({ rtab: t[0] })
    }));
    const intervals = ['1m', '5m', '15m', '1h', '1D', '1W'].map((v) => ({ v: v, l: v, sel: v === (st.interval || '1D'), dis: false }));
    const problems = errors.map((e) => ({ icon: '●', color: DN, where: e.line ? 'Line ' + e.line : 'Formula', msg: e.msg }))
      .concat(warnings.map((w) => ({ icon: '▲', color: 'var(--warn)', where: 'Line ' + w.line, msg: w.msg })))
      .concat(tips.map((w) => ({ icon: 'ℹ', color: 'var(--s1)', where: 'Tip', msg: w.msg })));
    const copyText = (txt, what) => { let done = false; try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(txt); done = true; } } catch (err) { done = false; } toast(done ? what + ' copied to the clipboard' : 'Select the code and press Ctrl+C'); };
    const fileBase = (name || 'formula').replace(/[^A-Za-z0-9]+/g, '_').replace(/^_|_$/g, '') || 'formula';
    const download = (txt, ext) => { const fname = fileBase + '.' + ext; try { const blob = new Blob([txt], { type: 'text/plain' }); const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 800); toast('Downloaded ' + fname); } catch (err) { toast('Download is blocked here — use Copy'); } };
    const howTo = {
      script: 'Open in any Smart Ticker workstation: Formula Builder → Import.', el: 'TradeStation Development Environment → File → New → Strategy (or Indicator) → paste → Verify (F3).',
      pine: 'TradingView → Pine Editor → paste → Add to chart.', ms: 'MetaStock → Indicator Builder (plots) or System Tester (Buy / Sell orders) → paste each section.',
      afl: 'AmiBroker → Formula Editor → paste → Apply Indicator, or Analysis → Backtest.', ninja: 'NinjaTrader 8 → New → NinjaScript Editor → Strategies → new file → paste → Compile (F5).',
      python: 'pip install pandas pandas_ta → call run(df) with columns open, high, low, close.', english: 'A readable description for clients, compliance or documentation.'
    };
    const exportLang = cat.some((q) => q[0] === st.exportLang && q[5]) ? st.exportLang : 'pine';
    const exportText = ok ? (exportLang === 'script' ? code : this.exportCode(prog, exportLang, meta)) : '';
    const exportLangs = cat.filter((q) => q[5]).map((q) => ({ id: q[0], label: q[1], short: q[2], ext: '.' + q[3], desc: q[6], on: q[0] === exportLang, bg: q[0] === exportLang ? 'var(--sel)' : 'transparent', ring: q[0] === exportLang ? 'inset 3px 0 0 var(--acc)' : 'none', color: q[0] === exportLang ? 'var(--acc)' : 'var(--ink)', pick: () => this.setState({ exportLang: q[0] }) }));
    const genLangs = ['el', 'pine', 'ms', 'afl', 'ninja', 'python'].map((id) => { const q = langOf(id); return Object.assign({ label: q[1], on: id === genLang, pick: () => this.setState({ genLang: id }) }, seg(id === genLang)); });
    const copyGen = () => { const txt = view === 'english' ? englishLines.map((l) => l.n + '. ' + l.text).join('\n') : genCode; copyText(txt, view === 'english' ? 'Description' : langOf(genLang)[1]); };
    const downloadGen = () => { if (view === 'english') { download(englishLines.map((l) => l.n + '. ' + l.text).join('\n') + '\n', 'txt'); } else { download(genCode, langOf(genLang)[3]); } };

    // ---------------- import ----------------
    const importLang = st.importLang || 'auto';
    const importText = st.importText || '';
    const imp = importText.trim() ? this.importCode(importText, importLang) : null;
    const impParsed = imp ? this.parse(imp.code) : null;
    const impCounts = imp ? { ok: imp.report.filter((r) => r.status === 'ok').length, approx: imp.report.filter((r) => r.status === 'approx').length, skip: imp.report.filter((r) => r.status === 'skip').length } : { ok: 0, approx: 0, skip: 0 };
    const impKind = imp ? (/\b(buy|sellshort)\b/i.test(imp.code.replace(/\{[^}]*\}|"[^"]*"/g, '')) ? 'Strategy' : /\bplot[1-9]\b/i.test(imp.code) && !/\balert\s*\(/i.test(imp.code) ? 'Indicator' : /\balert\s*\(/i.test(imp.code) ? 'Scan' : 'Indicator') : 'Indicator';
    const importLangs = [['auto', 'Auto-detect', 'AUTO', '', true, true, 'Recognises the language for you']].concat(cat.filter((q) => q[4])).map((q) => ({
      label: q[1], short: q[2], desc: q[6], on: q[0] === importLang, bg: q[0] === importLang ? 'var(--sel)' : 'transparent', ring: q[0] === importLang ? 'inset 3px 0 0 var(--acc)' : 'none', color: q[0] === importLang ? 'var(--acc)' : 'var(--ink)',
      pick: () => this.setState({ importLang: q[0] }), hasSample: q[0] !== 'auto', sample: () => this.setState({ importLang: q[0], importText: this.sampleCode(q[0]), importName: q[1] + ' sample' })
    }));
    const doImport = () => {
      if (!imp) { return; }
      const id = 'm_' + Date.now(); const m = Object.assign({}, mine); const nmI = (st.importName || '').trim() || 'Imported from ' + langOf(imp.lang)[1];
      m[id] = { id: id, name: nmI, kind: impKind, code: imp.code }; this.hist = { stack: [imp.code], pos: 0 };
      this.setState({ mine: m, cur: id, code: imp.code, name: nmI, kind: impKind, menu: '', view: 'script', importText: '', importName: '' });
      toast('Imported "' + nmI + '" · ' + impCounts.ok + ' converted' + (impCounts.skip ? ', ' + impCounts.skip + ' skipped' : ''));
    };
    const openFile = (e) => {
      const f = e && e.target && e.target.files && e.target.files[0]; if (!f) { return; }
      const ext = (f.name.split('.').pop() || '').toLowerCase(); const byExt = { pine: 'pine', afl: 'afl', py: 'python', els: 'el', eld: 'el', pro: 'script', mfl: 'ms' }[ext];
      const done = (t) => this.setState({ importText: t, importName: f.name.replace(/\.[^.]+$/, ''), importLang: byExt || 'auto' });
      if (f.text) { f.text().then(done); } else { const r = new FileReader(); r.onload = () => done(String(r.result)); r.readAsText(f); }
    };

    // ================= PRO AI: assistant chat =================
    if (!this.__aiProbe) {
      this.__aiProbe = true;
      try {
        const w = window;
        if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((smp) => { this.__sample = smp || null; this.setState({ aiReady: !!smp }); }).catch(() => { this.__sample = null; this.setState({ aiReady: false }); }); }
        else { setTimeout(() => this.setState({ aiReady: false }), 0); }
      } catch (e) { setTimeout(() => this.setState({ aiReady: false }), 0); }
    }
    const aiReady = st.aiReady; const aiMode = aiReady ? 'claude' : 'offline';
    const aiCtx = { ok: ok, code: code, errors: errors, prog: prog, name: name || 'Formula', kind: kind, alerts: res ? res.alerts.length : 0 };
    const DISABLE = ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'];
    const statsLine = bt ? 'Backtest on 22 approximate daily bars of 9408 (Albilad MSCI Saudi Growth ETF, 08 Sep - 08 Oct 2026, buy & hold ' + bt.bh.toFixed(2) + '%): ' + bt.count + ' trades, net ' + bt.net.toFixed(2) + '%, win rate ' + bt.winRate.toFixed(0) + '%, max drawdown ' + bt.mdd.toFixed(2) + '%, alerts ' + (res ? res.alerts.length : 0) + '.' : 'Not run (compile errors).';
    const sendAI = (txt) => {
      const q = String(txt != null ? txt : (st.aiInput || '')).trim(); if (!q || st.aiBusy) { return; }
      const msgs = (st.aiMsgs || []).concat([{ role: 'user', text: q }]);
      this.setState({ aiMsgs: msgs, aiInput: '', aiBusy: true, rtab: 'ai' });
      const finish = (reply, newCode, via) => { const cur = (this.state && this.state.aiMsgs) || msgs; this.setState({ aiBusy: false, aiMsgs: cur.concat([{ role: 'ai', text: reply || '(no answer)', code: newCode || '', via: via }]) }); };
      const smp = this.__sample;
      if (!smp) { setTimeout(() => { const r = this.offlineAI(q, aiCtx); finish(r.reply, r.code, 'offline'); }, 300); return; }
      const history = msgs.slice(-8).map((m) => (m.role === 'user' ? 'User: ' : 'PRO AI: ') + m.text + (m.code ? ' [proposed code]' : '')).join('\n');
      const prompt = ['You are PRO AI, the formula and strategy assistant inside Smart Ticker (Saudi market, Tadawul). You help users write, explain, fix, translate ideas into and improve formulas. Write code ONLY in PRO Script, using only the functions listed.', this.aiSpec(), '', 'Current formula "' + aiCtx.name + '" (type ' + kind + '):', '```', code.slice(0, 6000), '```', 'Compile status: ' + (ok ? 'compiles' : errors.slice(0, 5).map((e) => 'line ' + e.line + ': ' + e.msg).join('; ')), statsLine, '', 'Conversation:', history, '', 'Reply with only JSON: {"reply": "plain-text answer for the user, at most 150 words, no markdown", "code": "the COMPLETE PRO Script formula when you propose new or changed code, otherwise empty string"}. Never promise profits; 22 bars prove nothing.'].join('\n');
      this.__aiCtl = new AbortController();
      smp.json(this.__i18nPrompt(prompt), { signal: this.__aiCtl.signal, cache: false }).then((r) => finish(String((r && r.reply) || ''), String((r && r.code) || ''), 'claude')).catch((e) => {
        const c0 = e && e.code;
        if (c0 === 'cancelled') { finish('Stopped.', '', 'claude'); return; }
        const r = this.offlineAI(q, aiCtx);
        if (DISABLE.indexOf(c0) >= 0) { this.__sample = null; this.setState({ aiReady: false }); finish(r.reply + ' (Claude is not available in this view, so the offline assistant answered.)', r.code, 'offline'); return; }
        finish((c0 === 'rate_limited' ? 'Claude is busy (rate limit) — offline answer: ' : 'Claude could not answer (' + (c0 || 'error') + ') — offline answer: ') + r.reply, r.code, 'offline');
      });
    };
    this.__msgCache = this.__msgCache || {};
    const evalCode = (c) => {
      if (this.__msgCache[c]) { return this.__msgCache[c]; }
      const pz = this.parse(c); let info;
      if (pz.errors.length) { info = { ok: false, line: '✕ ' + pz.errors.length + ' error' + (pz.errors.length > 1 ? 's' : '') + ' · ' + pz.errors[0].msg, color: DN }; }
      else { const rr = this.run(pz.prog, raw); const bb = this.backtest(rr, raw); const hasOrd = /\b(buy|sellshort)\b/i.test(c.replace(/\{[^}]*\}|"[^"]*"/g, '')); info = { ok: true, line: '✓ Compiles · ' + (bb.count || hasOrd ? bb.count + ' trade' + (bb.count > 1 ? 's' : '') + ' · ' + sgn(bb.net, 2) + '%' : rr.alerts.length ? rr.alerts.length + ' alert' + (rr.alerts.length > 1 ? 's' : '') : rr.plots.length + ' line' + (rr.plots.length === 1 ? '' : 's')) + ' on the sample', color: UP }; }
      this.__msgCache[c] = info; return info;
    };
    const saveAsNew = (c, nm) => { const id = 'm_' + Date.now(); const m = Object.assign({}, mine); const k2 = /\b(buy|sellshort)\b/i.test(c.replace(/\{[^}]*\}|"[^"]*"/g, '')) ? 'Strategy' : /\bplot[1-9]\b/i.test(c) && !/\balert\s*\(/i.test(c) ? 'Indicator' : 'Scan'; m[id] = { id: id, name: nm, kind: k2, code: c }; this.hist = { stack: [c], pos: 0 }; this.setState({ mine: m, cur: id, code: c, name: nm, kind: k2, view: 'script' }); toast('Saved as "' + nm + '"'); };
    const aiMsgs = (st.aiMsgs || []).map((m, mi) => {
      const info = m.code ? evalCode(m.code) : null;
      return {
        isUser: m.role === 'user', isAi: m.role !== 'user', text: m.text, via: m.via === 'claude' ? '✦ Claude' : 'Offline assistant',
        hasCode: !!m.code, codeLines: m.code ? hlLines(m.code, 'script') : [], status: info ? info.line : '', statusColor: info ? info.color : 'var(--mute)',
        apply: () => { setCode(m.code, { view: 'script' }); toast('Applied to the editor · undo with ↶'); },
        saveNew: () => saveAsNew(m.code, 'AI formula ' + (mi + 1))
      };
    });
    const aiSuggest = (ok ? ['Explain this formula', 'Suggest an improvement', 'Add a trend filter', 'Add a 3% stop loss'] : ['Fix the errors', 'Explain the errors']).concat(['Buy when RSI 14 crosses above 30, sell when it crosses above 70, stop loss 3%', 'Alert when the close drops below the lower Bollinger band', 'Buy on a breakout above the 10 day high, exit below the 5 day low']).map((t) => ({ label: t, pick: () => sendAI(t) }));

    // ================= AI research workspace =================
    let rs = null;
    if (view === 'research' && ok) { try { rs = this.research(prog, raw, st.optX, st.optY); } catch (err) { rs = null; } }
    const fmtM = (v, isS) => (isS ? sgn(v, 2) + '%' : String(v));
    const heat = (v, isS, maxAbs) => { if (!isS) { const a = maxAbs ? Math.min(0.55, 0.08 + (v / maxAbs) * 0.47) : 0; return v ? 'rgba(20, 99, 255, ' + a.toFixed(2) + ')' : 'transparent'; } if (!v) { return 'transparent'; } const a = Math.min(0.6, 0.1 + (Math.abs(v) / (maxAbs || 1)) * 0.5).toFixed(2); return v > 0 ? 'rgba(8, 153, 129, ' + a + ')' : 'rgba(242, 54, 69, ' + a + ')'; };
    const applyInputs = (vals) => { let c = code; Object.keys(vals).forEach((nm) => { c = this.setInputDefault(c, nm, vals[nm]); }); setCode(c); toast('Settings applied · ' + Object.keys(vals).map((k) => k + ' ' + vals[k]).join(', ')); };
    let optRows = []; let optHead = []; let optBest = ''; let optInfo = ''; let optInputsX = []; let optInputsY = []; let hasGrid = false; let sensRows = []; let fwdRows = []; let researchNote = '';
    if (rs) {
      const isS = rs.isStrat;
      if (rs.grid) {
        hasGrid = true; const g = rs.grid; const flat = g.cells.reduce((a, r) => a.concat(r), []); const maxAbs = Math.max(...flat.map((c) => Math.abs(c.m)), 0.0001);
        optHead = g.xs.map((v) => ({ label: String(v) }));
        optRows = g.cells.map((row, ri) => ({ label: g.Y ? String(g.ys[ri]) : '—', cells: row.map((c) => ({ value: fmtM(c.m, isS), bg: heat(c.m, isS, maxAbs), ring: c === g.best ? 'inset 0 0 0 2px var(--acc)' : c.cur ? 'inset 0 0 0 1px var(--ink2)' : 'none', weight: c === g.best || c.cur ? '700' : '500', title: g.X.name + ' ' + c.x + (g.Y ? ', ' + g.Y.name + ' ' + c.y : '') + ' · ' + (isS ? c.s.trades + ' trades, max DD ' + c.s.mdd.toFixed(2) + '%' : c.s.alerts + ' alerts'), pick: () => { const v = {}; v[g.X.name] = c.x; if (g.Y) { v[g.Y.name] = c.y; } applyInputs(v); } })) }));
        optBest = 'Best: ' + g.X.name + ' ' + g.best.x + (g.Y ? ' · ' + g.Y.name + ' ' + g.best.y : '') + ' → ' + fmtM(g.best.m, isS) + ' · worst ' + fmtM(g.worst.m, isS);
        optInfo = (isS ? g.positive + ' of ' + g.total + ' settings profitable' : g.positive + ' of ' + g.total + ' settings fire at least once') + ' · current settings outlined · click any cell to use it';
        optInputsX = prog.inputs.map((d) => ({ v: d.name, l: d.name, sel: d === g.X, dis: false }));
        optInputsY = prog.inputs.filter((d) => d !== g.X).map((d) => ({ v: d.name, l: d.name, sel: d === g.Y, dis: false }));
        this.__applyBest = () => { const v = {}; v[g.X.name] = g.best.x; if (g.Y) { v[g.Y.name] = g.best.y; } applyInputs(v); };
      }
      const maxSp = Math.max(...rs.sens.map((q) => q.spread), 0.0001);
      sensRows = rs.sens.map((q) => ({ name: q.d.name, base: String(q.d.def), pts: q.pts.map((pt) => ({ label: (pt.m === 1 ? 'now ' : (pt.m > 1 ? '+' : '−') + Math.round(Math.abs(pt.m - 1) * 100) + '% ') + pt.val, value: fmtM(pt.met, isS), color: isS ? (pt.met > 0 ? UP : pt.met < 0 ? DN : 'var(--mute)') : 'var(--ink)' })), spread: (isS ? q.spread.toFixed(2) + ' pts' : q.spread + ' alerts'), barW: Math.round((q.spread / maxSp) * 100) + '%' }));
      fwdRows = rs.fwd.map((f, i) => ({ k: f.k + ' bar' + (f.k > 1 ? 's' : ''), n: String(f.n), avg: f.avg == null ? '—' : sgn(f.avg, 2) + '%', avgColor: f.avg == null ? 'var(--mute)' : f.avg >= 0 ? UP : DN, hit: f.hit == null ? '—' : f.hit.toFixed(0) + '%', base: sgn(rs.base[i], 2) + '%', edge: f.avg == null ? '—' : sgn(f.avg - rs.base[i], 2) + ' pts', edgeColor: f.avg == null ? 'var(--mute)' : f.avg - rs.base[i] >= 0 ? UP : DN }));
      researchNote = rs.sig.length + ' signal' + (rs.sig.length === 1 ? '' : 's') + ' on ' + rs.bars + ' bars. With this little data every number here is a hint, not evidence — re-run on the full Smart Ticker history.';
    }
    const review = st.review;
    const runReview = () => {
      if (!rs || st.reviewBusy) { return; }
      this.setState({ reviewBusy: true });
      const off = () => this.offlineReview(Object.assign({}, aiCtx), rs);
      const smp = this.__sample;
      const done = (rv, via) => this.setState({ reviewBusy: false, review: Object.assign({ via: via, forCode: code }, rv) });
      if (!smp) { setTimeout(() => done(off(), 'offline'), 300); return; }
      const g = rs.grid;
      const prompt = ['You are PRO AI, a quantitative research assistant inside Smart Ticker (Saudi market). Review this formula and its research results, then propose up to 3 improved variants written in PRO Script.', this.aiSpec(), '', 'Formula "' + aiCtx.name + '" (' + kind + '):', '```', code.slice(0, 6000), '```', statsLine,
        g ? 'Optimizer grid of ' + g.X.name + (g.Y ? ' x ' + g.Y.name : '') + ': best ' + g.best.x + (g.Y ? '/' + g.best.y : '') + ' = ' + fmtM(g.best.m, rs.isStrat) + ', worst ' + fmtM(g.worst.m, rs.isStrat) + ', ' + g.positive + ' of ' + g.total + ' positive.' : '',
        'Sensitivity (input: results at -40%..+40%): ' + rs.sens.map((q) => q.d.name + ' ' + q.pts.map((pt) => fmtM(pt.met, rs.isStrat)).join('/')).join('; '),
        'Signal study (avg move after signal vs any bar): ' + rs.fwd.map((f, i) => f.k + ' bars ' + (f.avg == null ? 'n/a' : f.avg.toFixed(2) + '%') + ' vs ' + rs.base[i].toFixed(2) + '% (n=' + f.n + ')').join('; '),
        '', 'Reply with only JSON: {"summary": "2-3 sentences", "strengths": ["..."], "risks": ["..."], "ideas": [{"title": "short", "why": "one sentence", "code": "complete PRO Script"}]}. Be honest that 22 bars prove nothing; never promise profits.'].join('\n');
      this.__revCtl = new AbortController();
      smp.json(this.__i18nPrompt(prompt), { signal: this.__revCtl.signal, cache: false }).then((r) => {
        const rv = { summary: String((r && r.summary) || ''), strengths: ((r && r.strengths) || []).map(String).slice(0, 5), risks: ((r && r.risks) || []).map(String).slice(0, 5), ideas: ((r && r.ideas) || []).filter((q) => q && q.code).slice(0, 3).map((q) => ({ title: String(q.title || 'Idea'), why: String(q.why || ''), code: String(q.code) })) };
        done(rv, 'claude');
      }).catch((e) => { if (e && DISABLE.indexOf(e.code) >= 0) { this.__sample = null; this.setState({ aiReady: false }); } done(off(), 'offline'); });
    };
    const reviewOut = review ? {
      via: review.via === 'claude' ? '✦ Claude' : 'Offline analyst', summary: review.summary, stale: review.forCode !== code,
      strengths: review.strengths.map((t) => ({ text: t })), risks: review.risks.map((t) => ({ text: t })),
      ideas: review.ideas.map((q, qi) => { const info = evalCode(q.code); return { title: q.title, why: q.why, status: info.line, statusColor: info.color, codeLines: hlLines(q.code, 'script'), apply: () => { setCode(q.code, { view: 'script' }); toast('Idea applied · undo with ↶'); }, saveNew: () => saveAsNew(q.code, (q.title || 'AI idea ' + (qi + 1)).slice(0, 40)) }; })
    } : null;

    return {
      aiMode: aiMode, aiBadge: aiReady == null ? 'Connecting…' : aiReady ? '✦ Claude connected' : 'Offline assistant', aiBadgeColor: aiReady ? 'var(--s3)' : 'var(--mute)',
      aiNote: aiReady ? 'Answers come from Claude on your own Claude account. Generated code is checked and backtested here before you apply it.' : 'Runs on this computer with built-in rules — no data leaves the page. Open the formula builder inside Claude to get full Claude answers.',
      aiMsgs: aiMsgs, aiEmpty: !aiMsgs.length, aiSuggest: aiSuggest, aiInput: st.aiInput || '', onAiInput: (e) => this.setState({ aiInput: e.target.value }),
      aiKey: (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendAI(e.target.value); } }, sendAI: () => sendAI(), aiBusy: !!st.aiBusy, aiIdle: !st.aiBusy,
      stopAI: () => { try { if (this.__aiCtl) { this.__aiCtl.abort(); } } catch (e) { } }, clearAI: () => this.setState({ aiMsgs: [] }),
      isResearch: view === 'research', researchBlocked: view === 'research' && !ok, hasRs: !!rs, hasGrid: hasGrid, optRows: optRows, optHead: optHead, optBest: optBest, optInfo: optInfo, optXName: rs && rs.grid ? rs.grid.X.name : '', optYName: rs && rs.grid && rs.grid.Y ? rs.grid.Y.name : '',
      optInputsX: optInputsX, optInputsY: optInputsY, hasOptY: optInputsY.length > 0, noInputs: !!rs && !rs.grid,
      pickOptX: (e) => this.setState({ optX: e.target.value, optY: st.optY === e.target.value ? '' : st.optY }), pickOptY: (e) => this.setState({ optY: e.target.value }),
      applyBest: () => { if (this.__applyBest) { this.__applyBest(); } }, optMetric: rs ? (rs.isStrat ? 'Net profit %' : 'Number of alerts') : '',
      sensRows: sensRows, fwdRows: fwdRows, researchNote: researchNote,
      runReview: runReview, reviewBusy: !!st.reviewBusy, reviewIdle: !st.reviewBusy, hasReview: !!reviewOut, review: reviewOut || { via: '', summary: '', stale: false, strengths: [], risks: [], ideas: [] }, reviewStale: !!(reviewOut && reviewOut.stale),
      stopReview: () => { try { if (this.__revCtl) { this.__revCtl.abort(); } } catch (e) { } },
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT', '#FFFFFF'], ['dark', 'DARK', '#000000']].map((t) => Object.assign({ label: t[1], swatch: t[2], on: t[0] === theme, pick: () => this.setState({ theme: t[0] }) }, seg(t[0] === theme))),
      anyOpen: menu !== '' && menu !== 'import' && menu !== 'export',
      closeAll: () => this.setState({ menu: '' }),
      newOpen: menu === 'new', toggleNew: () => this.setState({ menu: menu === 'new' ? '' : 'new' }), newMenu: newMenu,
      importOpen: menu === 'import', openImport: () => this.setState({ menu: 'import' }), importText: importText,
      importChange: (e) => this.setState({ importText: e.target.value }), importLangs: importLangs, doImport: doImport, openFile: openFile,
      importName: st.importName || '', onImportName: (e) => this.setState({ importName: e.target.value }),
      hasImp: !!imp, noImp: !imp, impDetected: imp ? (importLang === 'auto' ? 'Detected: ' : 'Reading as ') + langOf(imp.lang)[1] : 'Paste code, open a file or try a sample',
      impLines: imp ? hlLines(imp.code, 'script') : [], impReport: imp ? imp.report.filter((r) => r.status !== 'ok' || r.line).slice(0, 60).map((r) => ({ icon: r.status === 'ok' ? '✓' : r.status === 'approx' ? '≈' : '✕', color: r.status === 'ok' ? UP : r.status === 'approx' ? 'var(--warn)' : DN, where: r.line ? 'L' + r.line : '', text: r.text, note: r.note })) : [],
      impOk: String(impCounts.ok), impApprox: String(impCounts.approx), impSkip: String(impCounts.skip), impKind: impKind,
      impErrors: impParsed && impParsed.errors.length ? impParsed.errors.length + ' line(s) to fix after import' : 'Ready to run', impErrColor: impParsed && impParsed.errors.length ? 'var(--warn)' : UP,
      clearImport: () => this.setState({ importText: '', importName: '' }),
      exportLangs: exportLangs, exportTitle: langOf(exportLang)[1], exportExt: '.' + langOf(exportLang)[3], exportHow: howTo[exportLang], exportLines: ok ? hlLines(exportText, exportLang === 'english' ? 'none' : exportLang) : [], exportBlocked: !ok,
      copyExport: () => copyText(exportText, langOf(exportLang)[1]), downloadExport: () => download(exportText, langOf(exportLang)[3]), openExport: () => this.setState({ menu: 'export' }),
      genLangs: genLangs, downloadGen: downloadGen, genHow: howTo[view === 'english' ? 'english' : genLang],
      q: st.q || '', onQ: (e) => this.setState({ q: e.target.value }),
      mineRows: mineRows, tplRows: tplRows, mineCount: String(Object.keys(mine).length), tplCount: String(tpls.length),
      name: name, onName: (e) => this.setState({ name: e.target.value }),
      kinds: kinds, intervals: intervals, onInterval: (e) => this.setState({ interval: e.target.value }),
      status: ok ? (warnings.length ? '✓ Compiled · ' + warnings.length + ' note' + (warnings.length > 1 ? 's' : '') : '✓ Compiled') : '● ' + errors.length + ' error' + (errors.length > 1 ? 's' : ''),
      statusColor: ok ? UP : DN, dirtyMark: dirty ? '● Unsaved changes' : 'Saved', dirtyColor: dirty ? 'var(--warn)' : 'var(--mute)',
      views: views, isVisual: view === 'visual', isScript: view === 'script', isGen: view === 'other', isEnglish: view === 'english',
      genTitle: view === 'english' ? 'Plain English' : langOf(genLang)[1], genLines: genLines, englishLines: englishLines, genBlocked: !ok, copyGen: copyGen,
      canUndo: hist.pos > 0, canRedo: hist.pos < hist.stack.length - 1,
      undoColor: hist.pos > 0 ? 'var(--ink)' : 'var(--dim)', redoColor: hist.pos < hist.stack.length - 1 ? 'var(--ink)' : 'var(--dim)',
      undo: () => { const h = this.hist; if (h.pos > 0) { h.pos--; this.setState({ code: h.stack[h.pos], drafts: {} }); } },
      redo: () => { const h = this.hist; if (h.pos < h.stack.length - 1) { h.pos++; this.setState({ code: h.stack[h.pos], drafts: {} }); } },
      format: () => { if (!ok) { toast('Fix the errors before formatting'); return; } const comment = (code.match(/^\s*\{[^}]*\}\s*\n/) || [''])[0]; setCode(comment + this.translate(prog, 'es', meta) + '\n'); toast('Formatted'); },
      clearAll: () => { setCode(''); },
      insertMenus: insertMenus, opChips: opChips,
      code: code, lines: lines, gutter: gutter, editorH: editorH,
      onCode: (e) => { this.caret = e.target.selectionStart; setCode(e.target.value); },
      onCaret: (e) => { this.caret = e.target.selectionStart; },
      visOk: vis.ok, visWhy: vis.why, visBlockDisplay: vis.ok ? 'none' : 'block', visRules: visRules, visInputs: visInputs, visPlots: visPlots, hasVisInputs: visInputs.length > 0, hasVisPlots: visPlots.length > 0, hasVisRules: visRules.length > 0,
      addRule: () => commit((v) => { v.rules.push({ join: 'and', conds: [{ l: { k: 'field', name: 'Close', off: 0 }, op: 'xa', r: { k: 'fn', name: 'AVERAGE', args: [{ k: 'field', name: 'Close', off: 0 }, { k: 'num', v: 10, off: 0 }], off: 0 } }], act: kind === 'Strategy' ? 'BUY' : 'ALERT', text: kind === 'Strategy' ? '' : 'Signal' }); }),
      addInput: () => commit((v) => { let k = 1; while (v.inputs.some((d) => d.name === 'Input' + k)) { k++; } v.inputs.push({ name: 'Input' + k, def: 10 }); }),
      addPlot: () => commit((v) => { v.plots.push({ o: { k: 'fn', name: 'AVERAGE', args: [{ k: 'field', name: 'Close', off: 0 }, { k: 'num', v: 10, off: 0 }], off: 0 }, label: 'Line ' + (v.plots.length + 1) }); }),
      stopVal: stopD.value === 'undefined' ? '' : stopD.value, stopChange: stopD.change, tgtVal: tgtD.value === 'undefined' ? '' : tgtD.value, tgtChange: tgtD.change,
      stopIsInput: typeof vis.stop === 'string', tgtIsInput: typeof vis.target === 'string', stopInputLabel: riskVal('stop'), tgtInputLabel: riskVal('target'),
      clearStop: () => commit((v) => { v.stop = null; }), clearTgt: () => commit((v) => { v.target = null; }),
      editInCode: () => this.setState({ view: 'script' }),
      problems: problems, problemCount: String(problems.length), noProblems: problems.length === 0, probOpen: st.probOpen !== false, toggleProb: () => this.setState({ probOpen: st.probOpen === false }), probArrow: st.probOpen === false ? '▸' : '▾',
      rtabs: rtabs, tabPreview: rtab === 'preview', tabResults: rtab === 'results', tabRef: rtab === 'reference', tabAI: rtab === 'ai',
      summary: summary,
      wU: wU || 'M0 0', wD: wD || 'M0 0', bU: bU || 'M0 0', bD: bD || 'M0 0', ovSlots: ovSlots, paneSlots: paneSlots, hasPane: pn.length > 0,
      paneHi: fx2(pHi), paneLo: fx2(pLo), markers: markers, legend: legend, axis: axis, pticks: pticks,
      isStrategyView: !!bt && (hasOrders || kind === 'Strategy'), stats: stats, tradeRows: tradeRows, noTrades: !tradeRows.length, eqPath: eqPath, eqBase: eqBase,
      alertRows: alertRows, hasAlerts: alertRows.length > 0, plotRows: plotRows, hasPlots: plotRows.length > 0, resultsBlocked: !ok,
      refQ: st.refQ || '', onRefQ: (e) => this.setState({ refQ: e.target.value }), refItems: refItems, syntax: syntax,
      exportOpen: menu === 'export', toggleExport: () => this.setState({ menu: menu === 'export' ? '' : 'export' }),
      save: () => {
        const m = Object.assign({}, mine);
        if (isMineCur) { m[curId] = { id: curId, name: name || 'Untitled', kind: kind, code: code }; this.setState({ mine: m }); toast('Saved "' + (name || 'Untitled') + '"'); }
        else { const id = 'm_' + Date.now(); m[id] = { id: id, name: name || 'Untitled', kind: kind, code: code }; this.setState({ mine: m, cur: id }); toast('Saved to My formulas as "' + (name || 'Untitled') + '"'); }
      },
      addToChart: () => {
        if (!ok) { toast('Fix the errors before adding to the chart'); return; }
        const nx = Object.assign({}, this.fxLoad()); const was = !!nx[curId];
        nx[curId] = { name: name || 'Formula', kind: kind, code: code, on: true, at: Date.now() }; this.fxSave(nx);
        let w = null; try { w = window; } catch (e) { w = null; }
        if (w && w.PRO13 && w.PRO13.has && w.PRO13.has('chart')) { w.PRO13.mount('chart'); }
        else { toast('"' + (name || 'Formula') + '" ' + (was ? 'updated on' : 'added to') + ' Pro Chart · open the Pro Chart to see it'); }
      },
      chartLabel: (this.fxLoad()[curId] ? (this.fxLoad()[curId].code === code ? '✓ On Pro Chart · open' : '↻ Update on Pro Chart') : '＋ Add to Pro Chart'),
      chartBorder: this.fxLoad()[curId] ? 'var(--up)' : 'var(--line3)',
      toast: st.toast || '', hasToast: !!st.toast
    };
  }
}

return Component;
})() };
