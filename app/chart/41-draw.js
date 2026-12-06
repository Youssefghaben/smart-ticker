/* STS 1.7 — drawing tools on Pro Chart (the tool bar on the left: trend line, ray, horizontal / vertical lines,
 * channels, Fibonacci, rectangles, positions, text, measure, Elliott waves, harmonic and chart patterns, eraser).
 * Before, picking a tool only changed its name ("Click on the chart") and nothing was drawn.
 * Pick a tool, then click the points on the chart. Esc cancels. The drawing stays on the symbol and interval
 * (saved on this computer) and follows zoom and scroll. Eraser: click a drawing to delete it.
 * Remove all drawings (bin icon) clears the drawings of this chart.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.chart) { return; }
  const C = VW.chart.cls.prototype;
  STS.i18n.add({ 'Click the next point': 'انقر النقطة التالية', 'Drawing saved': 'تم حفظ الرسم', 'Text': 'النص', 'Click a drawing to delete it': 'انقر رسماً لحذفه', 'Edit': 'تعديل', 'Copy': 'نسخ', 'Lock': 'قفل', 'Unlock': 'فتح القفل', 'Delete': 'حذف', 'Levels': 'المستويات', 'Prices': 'الأسعار', 'Colour': 'اللون', 'Width': 'السماكة', 'Style': 'النمط', 'Extend': 'التمديد', 'Save': 'حفظ' });
  const NS = 'http://www.w3.org/2000/svg';
  const KEY = 'sts.drawings';
  const inst = () => VW.chart.inst;
  const symKey = () => { const c = inst(); const st = (c && c.state) || {}; return String(window.__stsChartSym || window.__stsSel || '1120').toUpperCase() + '|' + (st.interval || '1D'); };
  const allD = () => STS.store.get(KEY, {}) || {};
  const mine = () => allD()[symKey()] || [];
  const saveMine = (list) => { const a = allD(); if (list.length) { a[symKey()] = list; } else { delete a[symKey()]; } STS.store.set(KEY, a); };

  // ---- what each tool needs ----
  const ONE = /^(Horizontal line|Horizontal ray|Vertical line|Text|Callout|Price label|Arrow marks|Anchored VWAP|Cyclic lines|Anchored note|Balloon|Flag marker)$/;
  const CURSOR = /^(Cross|Dot|Arrow|Eraser|Zoom in|Zoom out)$/;
  function pointsFor(t) {
    if (ONE.test(t)) { return 1; }
    if (/Impulse wave|Leading \/ ending diagonal/.test(t)) { return 6; }
    if (/Correction wave|ABCD pattern/.test(t)) { return 4; }
    if (/Triangle wave|XABCD|Cypher|Triangle$|Wedge|Double top/.test(t)) { return 5; }
    if (/Double combo/.test(t)) { return 4; }
    if (/Triple combo|Head and shoulders|Three drives/.test(t)) { return 7; }
    if (/pitchfork|Parallel channel|Disjoint channel|Trend-based Fibonacci extension|Fibonacci expansion|Fibonacci channel|Fibonacci wedge|Trend-based Fibonacci time|Flag|Cup and handle/.test(t)) { return 3; }
    if (/Wolfe wave|Gartley|Bat pattern|Butterfly pattern|Crab pattern|Shark pattern/.test(t)) { return 5; }
    if (/^(Triangle shape|Curve|Arc|Risk\/Reward|Projection)$/.test(t)) { return 3; }
    if (t === 'Polygon') { return 6; }
    if (t === 'Highlighter') { return 8; }
    if (/Path|Brush/.test(t)) { return 8; }
    return 2;
  }
  const LABELS = (t, n) => (/Shark pattern/.test(t) ? ['0', 'X', 'A', 'B', 'C'] : /Gartley|Bat pattern|Butterfly pattern|Crab pattern/.test(t) ? ['X', 'A', 'B', 'C', 'D'] : /Impulse|diagonal/.test(t) ? ['0', '1', '2', '3', '4', '5'] : /Correction/.test(t) ? ['0', 'A', 'B', 'C'] : /Triangle wave/.test(t) ? ['A', 'B', 'C', 'D', 'E'] : /Double combo/.test(t) ? ['0', 'W', 'X', 'Y'] : /Triple combo/.test(t) ? ['0', 'W', 'X', 'Y', 'X', 'Z', ''] : /XABCD|Cypher/.test(t) ? ['X', 'A', 'B', 'C', 'D'] : /ABCD/.test(t) ? ['A', 'B', 'C', 'D'] : /Head and shoulders/.test(t) ? ['', 'LS', '', 'H', '', 'RS', ''] : Array(n).fill(''));
  const COLOR = (t) => (/Fibonacci|Gann/.test(t) ? '#E08A00' : /wave|combo|diagonal/.test(t) ? '#C9A227' : /XABCD|Cypher|ABCD|Three drives|Head/.test(t) ? '#8B5CF6' : /Long position/.test(t) ? '#12A150' : /Short position/.test(t) ? '#E5484D' : '#1463FF');

  // ---- armed tool (a tool picked in the tool bar) ----
  let armed = ''; let pts = []; let mouse = null;
  STS.draw = { armed: () => armed, arm(t) { armed = CURSOR.test(t) && t !== 'Eraser' ? '' : t; pts = []; paint(); }, cancel() { armed = ''; pts = []; paint(); } };
  const ss = C.setState;
  C.setState = function (u) {
    if (u && Object.prototype.hasOwnProperty.call(u, 'tool') && u.tool) {
      if (u.tool === 'Zoom in' && STS.chart) { STS.chart.zoom(0.8); } else if (u.tool === 'Zoom out' && STS.chart) { STS.chart.zoom(1.25); } else { STS.draw.arm(u.tool); if (STS.draw.hint) { STS.draw.hint.close(); STS.draw.hint = null; } if (armed) { STS.draw.hint = STS.toast(u.tool + ' · ' + STS.i18n.t(armed === 'Eraser' ? 'Click a drawing to delete it' : 'Click the next point') + ' (Esc)', { timeout: 3000 }); } }
    }
    return ss.call(this, u);
  };

  // ---- geometry: data <-> pixels from the chart's last render ----
  function geo() {
    const c = inst(); const h = document.querySelector('#app [data-pc-chart]'); if (!c || !h || STS.view() !== 'chart' || !c.__lastV) { return null; }
    const r = h.getBoundingClientRect(); if (r.width < 50) { return null; }
    const st = c.state || {}; const bars = c.__lastBars || []; const n = bars.length; if (!n) { return null; }
    const LM = st.padL == null ? 1 : st.padL; const RM = st.padR == null ? 5 : st.padR; const slots = n + LM + RM;
    const ticks = (c.__lastV.priceTicks || []).map((t) => [Number(t.y), Number(t.label)]).filter((t) => isFinite(t[0]) && isFinite(t[1]));
    if (ticks.length < 2) { return null; }
    const a = ticks[0]; const b = ticks[ticks.length - 1]; const k = (b[1] - a[1]) / (b[0] - a[0]);
    const off = (c.__view || [0, n])[0];
    const full = c.__fullBars || bars; const idx = new Map(); full.forEach((q, i) => { idx.set(q[6] || q[0] + q[1], i); });
    return {
      r, n, bars, full, off,
      x2i: (x) => ((x - r.left) / r.width) * slots - LM - 0.5 + off,               // fractional index in the full series
      i2x: (i) => r.left + ((i - off + LM + 0.5) / slots) * r.width,
      y2p: (y) => a[1] + (((y - r.top) / r.height) * 420 - a[0]) * k,
      p2y: (p) => r.top + ((a[0] + (p - a[1]) / k) / 420) * r.height,
      key: (i) => { const q = full[Math.max(0, Math.min(full.length - 1, Math.round(i)))]; return q ? (q[6] || q[0] + q[1]) : ''; },
      ix: (pt) => { const j = idx.get(pt.k); return j == null ? pt.i : j + (pt.d || 0); },
    };
  }
  function pointAt(e, G) {
    const fi = G.x2i(e.clientX); const i = Math.round(fi); let p = G.y2p(e.clientY);
    const q = G.full[Math.max(0, Math.min(G.full.length - 1, i))];
    if (q && (STS.store.get('sts.chartPrefs', {}) || {}).magnet !== false) {   // magnet: snap to open / high / low / close within 10 px
      let best = null; [q[2], q[3], q[4], q[5]].forEach((v) => { const d = Math.abs(G.p2y(v) - e.clientY); if (d < 10 && (!best || d < best[0])) { best = [d, v]; } }); if (best) { p = best[1]; }
    }
    return { k: G.key(i), i, d: 0, p: Math.round(p * 1000) / 1000 };
  }

  // ---- overlay ----
  let svg = null;
  function ensure() { if (!svg || !svg.isConnected) { svg = document.createElementNS(NS, 'svg'); svg.setAttribute('class', 'sx-draw'); const L = STS.layer(); L.insertBefore(svg, L.firstChild); } return svg; }
  const mk = (tag, a, parent) => { const e = document.createElementNS(NS, tag); Object.keys(a).forEach((k) => e.setAttribute(k, a[k])); (parent || svg).appendChild(e); return e; };
  function shape(d, G, preview) {
    const g = mk('g', { 'data-id': d.id || '', class: preview ? 'sx-draw-pre' : 'sx-draw-g' });
    const col = d.color || COLOR(d.t); const P = d.pts.map((pt) => [G.i2x(G.ix(pt)), G.p2y(pt.p)]);
    const W = G.r; const line = (x1, y1, x2, y2, extra) => mk('line', Object.assign({ x1, y1, x2, y2, stroke: col, 'stroke-width': d.width || 1.6, 'stroke-dasharray': d.dash || 'none' }, extra || {}), g);
    const text = (x, y, s, extra) => { const t = mk('text', Object.assign({ x, y, fill: col, 'font-size': 11, 'font-family': 'IBM Plex Mono, monospace', 'font-weight': 600 }, extra || {}), g); t.textContent = s; return t; };
    const ext = (p1, p2, both) => { const dx = p2[0] - p1[0]; const dy = p2[1] - p1[1]; if (!dx && !dy) { return [p1, p2]; } const L = Math.max(W.width, W.height) * 3; const n = Math.hypot(dx, dy); return [both ? [p1[0] - (dx / n) * L, p1[1] - (dy / n) * L] : p1, [p2[0] + (dx / n) * L, p2[1] + (dy / n) * L]]; };
    const t = d.t;
    // 1.9.3: Anchored VWAP = the volume-weighted average price from the anchor bar to the last bar
    if (t === 'Anchored VWAP' && d.pts[0]) {
      const i0 = Math.max(0, Math.round(G.ix(d.pts[0]))); let sv = 0; let spv = 0; const pts = [];
      for (let i = i0; i < G.full.length; i++) { const q = G.full[i]; const v = Number(q[7]) || 1; sv += v; spv += ((q[3] + q[4] + q[5]) / 3) * v; pts.push(G.i2x(i).toFixed(1) + ',' + G.p2y(spv / sv).toFixed(1)); }
      if (pts.length > 1) { mk('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': d.width || 1.8 }, g); }
      mk('circle', { cx: P[0][0], cy: P[0][1], r: 3.5, fill: col }, g); text(P[0][0] + 5, P[0][1] - 6, 'AVWAP ' + (sv ? (spv / sv).toFixed(2) : ''), { 'font-size': 10 });
      return g;
    }
    if (P.length === 1 || ONE.test(t)) {
      const [x, y] = P[0];
      if (t === 'Vertical line' || t === 'Cyclic lines') { line(x, W.top, x, W.bottom); }
      else if (t === 'Horizontal ray') { line(x, y, W.right, y); text(W.right - 60, y - 4, d.pts[0].p.toFixed(2)); }
      else if (t === 'Flag marker') { line(x, y, x, y - 26, { 'stroke-width': 1.6 }); mk('path', { d: 'M' + x + ' ' + (y - 26) + 'l16 5l-16 5z', fill: col }, g); if (d.text) { text(x + 18, y - 18, d.text, { 'font-size': 11 }); } }
      else if (t === 'Anchored note' || t === 'Balloon') { const s = d.text || 'Note'; const w0 = Math.max(40, s.length * 7 + 14); const bx = x + 10; const by = y - 34; mk('rect', { x: bx, y: by, width: w0, height: 22, rx: t === 'Balloon' ? 11 : 3, fill: 'var(--panel, #fff)', stroke: col, 'stroke-width': 1.2 }, g); mk('path', { d: 'M' + x + ' ' + y + 'L' + (bx + 8) + ' ' + (by + 22) + 'L' + (bx + 18) + ' ' + (by + 22) + 'z', fill: col, opacity: 0.8 }, g); text(bx + 7, by + 15, s, { 'font-size': 12, 'font-family': 'IBM Plex Sans, sans-serif' }); mk('circle', { cx: x, cy: y, r: 2.5, fill: col }, g); }
      else if (/Text|Callout|Arrow marks/.test(t)) { if (t === 'Arrow marks') { text(x - 6, y + 6, '➜', { 'font-size': 16 }); } else { text(x + 4, y - 4, d.text || 'Text', { 'font-size': 13, 'font-family': 'IBM Plex Sans, sans-serif' }); } mk('circle', { cx: x, cy: y, r: 2.5, fill: col }, g); }
      else { line(W.left, y, W.right, y); text(W.right - 60, y - 4, d.pts[0].p.toFixed(2)); }
      return g;
    }
    if (P.length < 2) { return g; }
    const [p1, p2] = P;
    // 1.9.2: Fibonacci channel / time zones / fan / arcs / circles / spiral / wedge, Gann fan / box / square / grid, Wolfe wave
    if (/Fibonacci (channel|time zones|speed resistance fan|speed resistance arcs|circles|spiral|wedge)|Trend-based Fibonacci time|^Gann|Wolfe wave|^(Circle|Triangle shape|Polygon|Curve|Arc|Highlighter|Risk\/Reward|Projection|Regression trend|Session volume profile|Period volume profile|Fixed range volume profile|Anchored volume profile)$/.test(t)) { extra(t, d, G, g, P, line, text, col, W, ext); return g; }
    if (/Fibonacci/.test(t) && !/time|circle|spiral|arc|fan|wedge/i.test(t)) {
      const isExt = /extension|expansion/.test(t);
      const lv = Array.isArray(d.levels) && d.levels.length ? d.levels : isExt ? [0, 0.618, 1, 1.272, 1.618, 2, 2.618] : [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618];   // 1.9: own levels
      const p0 = d.pts[0].p; const pz = d.pts[1].p; const x0 = Math.min(p1[0], p2[0]); const base = isExt && d.pts[2] ? d.pts[2].p : pz;
      lv.forEach((r) => { const pr = isExt && d.pts[2] ? base + (pz - p0) * r : pz + (p0 - pz) * r; const yy = G.p2y(pr); line(x0, yy, W.right, yy, { 'stroke-width': 1, opacity: r === 0 || r === 1 ? 1 : 0.75 }); text(x0 + 2, yy - 3, r.toFixed(3) + ' · ' + pr.toFixed(2), { 'font-size': 10 }); });
      line(p1[0], p1[1], p2[0], p2[1], { 'stroke-dasharray': '4 4', 'stroke-width': 1 });
      return g;
    }
    if (/Rectangle|Price range|Date range|Date and price range|Ellipse/.test(t)) {
      const x = Math.min(p1[0], p2[0]); const y = Math.min(p1[1], p2[1]); const w = Math.abs(p2[0] - p1[0]); const h = Math.abs(p2[1] - p1[1]);
      if (t === 'Ellipse') { mk('ellipse', { cx: x + w / 2, cy: y + h / 2, rx: w / 2, ry: h / 2, fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': 1.4 }, g); } else { mk('rect', { x, y, width: w, height: h, fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': 1.4 }, g); }
      if (/range/.test(t)) { const dp = d.pts[1].p - d.pts[0].p; text(x + 4, y - 4, (dp >= 0 ? '+' : '') + dp.toFixed(2) + ' (' + ((dp / d.pts[0].p) * 100).toFixed(2) + '%) · ' + Math.abs(Math.round(G.ix(d.pts[1]) - G.ix(d.pts[0]))) + ' bars'); }
      return g;
    }
    if (/Long position|Short position/.test(t)) {
      const long = /Long/.test(t); const entry = d.pts[0].p; const tgt = d.pts[1].p; const stop = entry - (tgt - entry) / 2; const x = p1[0]; const w = Math.max(40, Math.abs(p2[0] - p1[0]));
      const yE = G.p2y(entry); const yT = G.p2y(tgt); const yS = G.p2y(stop);
      mk('rect', { x, y: Math.min(yE, yT), width: w, height: Math.abs(yT - yE), fill: '#12A150', 'fill-opacity': 0.15 }, g); mk('rect', { x, y: Math.min(yE, yS), width: w, height: Math.abs(yS - yE), fill: '#E5484D', 'fill-opacity': 0.15 }, g);
      line(x, yE, x + w, yE, { stroke: '#64748B' }); text(x + 3, yT + (yT < yE ? 12 : -4), 'Target ' + tgt.toFixed(2) + ' (' + (((tgt - entry) / entry) * 100 * (long ? 1 : -1)).toFixed(2) + '%)'); text(x + 3, yS + (yS > yE ? -4 : 12), 'Stop ' + stop.toFixed(2) + ' · R:R 2'); text(x + 3, yE - 4, (long ? 'Long ' : 'Short ') + entry.toFixed(2));
      return g;
    }
    if (t === 'Measure') { line(p1[0], p1[1], p2[0], p2[1], { 'stroke-dasharray': '3 3' }); const dp = d.pts[1].p - d.pts[0].p; text(p2[0] + 6, p2[1], (dp >= 0 ? '+' : '') + dp.toFixed(2) + ' (' + ((dp / d.pts[0].p) * 100).toFixed(2) + '%) · ' + Math.abs(Math.round(G.ix(d.pts[1]) - G.ix(d.pts[0]))) + ' bars'); return g; }
    if (/Parallel channel|Disjoint channel|Regression channel|Standard deviation channel|Flat top/.test(t)) {
      const dy = P[2] ? P[2][1] - p1[1] - ((P[2][0] - p1[0]) * (p2[1] - p1[1])) / ((p2[0] - p1[0]) || 1) : (W.height * 0.06);
      line(p1[0], p1[1], p2[0], p2[1]); line(p1[0], p1[1] + dy, p2[0], p2[1] + dy); line(p1[0], p1[1] + dy / 2, p2[0], p2[1] + dy / 2, { 'stroke-dasharray': '3 4', 'stroke-width': 1 });
      return g;
    }
    if (/pitchfork/.test(t) && P[2]) { const m = [(p2[0] + P[2][0]) / 2, (p2[1] + P[2][1]) / 2]; const [a1, b1] = ext(p1, m); line(a1[0], a1[1], b1[0], b1[1]); [p2, P[2]].forEach((q) => { const e2 = ext(q, [q[0] + (m[0] - p1[0]), q[1] + (m[1] - p1[1])]); line(e2[0][0], e2[0][1], e2[1][0], e2[1][1], { 'stroke-width': 1 }); }); line(p2[0], p2[1], P[2][0], P[2][1], { 'stroke-dasharray': '3 3', 'stroke-width': 1 }); return g; }
    if (P.length > 2 || /wave|combo|diagonal|XABCD|Cypher|ABCD|Three drives|Head|Triangle|Wedge|Double|Flag|Cup|Path|Brush|Gartley|Bat pattern|Butterfly pattern|Crab pattern|Shark pattern/.test(t)) {
      mk('polyline', { points: P.map((q) => q.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.8 }, g);
      const lb = LABELS(t, P.length); P.forEach((q, i) => { if (lb[i]) { mk('circle', { cx: q[0], cy: q[1] + (i % 2 ? -14 : 14), r: 9, fill: 'var(--bg, #fff)', stroke: col, 'stroke-width': 1.4 }, g); text(q[0] - (lb[i].length > 1 ? 7 : 3.5), q[1] + (i % 2 ? -10 : 18), lb[i], { 'font-size': 10.5 }); } });
      if (/XABCD|ABCD|Cypher|Gartley|Bat pattern|Butterfly pattern|Crab pattern/.test(t) && d.pts.length >= 4) { const pp = d.pts.map((q) => q.p); const r1 = Math.abs((pp[2] - pp[1]) / ((pp[1] - pp[0]) || 1)); text(P[2][0] + 6, P[2][1], r1.toFixed(3), { 'font-size': 10 }); }
      return g;
    }
    // trend line family
    let a1 = p1; let b1 = p2;
    if (t === 'Ray') { [a1, b1] = ext(p1, p2, false); } else if (t === 'Extended line') { [a1, b1] = ext(p1, p2, true); }
    line(a1[0], a1[1], b1[0], b1[1]);
    if (t === 'Trend angle') { const ang = Math.atan2(p1[1] - p2[1], p2[0] - p1[0]) * 180 / Math.PI; text(p2[0] + 6, p2[1], ang.toFixed(1) + '°'); }
    [p1, p2].forEach((q) => mk('circle', { cx: q[0], cy: q[1], r: 3, fill: col }, g));
    return g;
  }
  // 1.9.2: the extra Fibonacci / Gann / Wolfe shapes (pixel geometry; P = points in pixels)
  function extra(t, d, G, g, P, line, text, col, W, ext) {
    const [p1, p2] = P; const p3 = P[2]; const R = [0.236, 0.382, 0.5, 0.618, 0.786, 1];
    const arc = (cx, cy, r, half, extraA) => mk('path', Object.assign({ d: half ? 'M' + (cx - r) + ' ' + cy + ' A' + r + ' ' + r + ' 0 0 ' + (half === 'up' ? 1 : 0) + ' ' + (cx + r) + ' ' + cy : 'M' + (cx - r) + ' ' + cy + ' a' + r + ' ' + r + ' 0 1 0 ' + (2 * r) + ' 0 a' + r + ' ' + r + ' 0 1 0 ' + (-2 * r) + ' 0', fill: 'none', stroke: col, 'stroke-width': 1.1 }, extraA || {}), g);
    if (t === 'Fibonacci channel' && p3) {
      const dx = p2[0] - p1[0]; const dy = p2[1] - p1[1]; const off = p3[1] - (p1[1] + (dx ? ((p3[0] - p1[0]) * dy) / dx : 0));
      [0, 0.618, 1, 1.618, 2.618].forEach((r) => { const o = off * r; const e = ext([p1[0], p1[1] + o], [p2[0], p2[1] + o], false); line(e[0][0], e[0][1], e[1][0], e[1][1], { 'stroke-width': r === 0 || r === 1 ? 1.6 : 1, opacity: r === 0 || r === 1 ? 1 : 0.75 }); text(p2[0] + 4, p2[1] + o - 3, String(r), { 'font-size': 10 }); });
      return;
    }
    if (t === 'Fibonacci time zones' || t === 'Trend-based Fibonacci time') {
      const unit = Math.abs(p2[0] - p1[0]) || 20; const x0 = t === 'Trend-based Fibonacci time' && p3 ? p3[0] : p1[0];
      const seq = t === 'Fibonacci time zones' ? [0, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89] : [0, 0.382, 0.5, 0.618, 1, 1.382, 1.618, 2, 2.618];
      seq.forEach((k) => { const x = x0 + Math.sign((p2[0] - p1[0]) || 1) * k * unit; if (x < W.left - 2 || x > W.right + 2) { return; } line(x, W.top, x, W.bottom, { 'stroke-width': 1, opacity: 0.8 }); text(x + 3, W.top + 12, String(k), { 'font-size': 10 }); });
      return;
    }
    if (t === 'Fibonacci speed resistance fan') {
      R.forEach((r) => { const tgt = [p2[0], p1[1] + (p2[1] - p1[1]) * r]; const e = ext(p1, tgt, false); line(p1[0], p1[1], e[1][0], e[1][1], { 'stroke-width': 1 }); text(p2[0] + 4, tgt[1] - 3, String(r), { 'font-size': 10 }); const tg2 = [p1[0] + (p2[0] - p1[0]) * r, p2[1]]; const e2 = ext(p1, tg2, false); line(p1[0], p1[1], e2[1][0], e2[1][1], { 'stroke-width': 0.8, 'stroke-dasharray': '3 3', opacity: 0.7 }); });
      mk('rect', { x: Math.min(p1[0], p2[0]), y: Math.min(p1[1], p2[1]), width: Math.abs(p2[0] - p1[0]), height: Math.abs(p2[1] - p1[1]), fill: 'none', stroke: col, 'stroke-width': 0.8, opacity: 0.5 }, g);
      return;
    }
    if (t === 'Fibonacci speed resistance arcs' || t === 'Fibonacci circles') {
      const r0 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); const c = t === 'Fibonacci circles' ? p1 : p2;
      [0.382, 0.5, 0.618, 1, 1.618, 2.618].forEach((r) => { arc(c[0], c[1], r0 * r, t === 'Fibonacci circles' ? null : (p2[1] < p1[1] ? 'down' : 'up')); text(c[0] + r0 * r + 3, c[1] - 2, String(r), { 'font-size': 10 }); });
      line(p1[0], p1[1], p2[0], p2[1], { 'stroke-dasharray': '4 4', 'stroke-width': 1 });
      return;
    }
    if (t === 'Fibonacci spiral') {
      const a = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]); const r0 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) / Math.pow(1.618, 4); const pts = [];
      for (let k = 0; k <= 240; k++) { const th = (k / 240) * 4 * Math.PI; const r = r0 * Math.pow(1.618, (2 * th) / Math.PI); pts.push((p1[0] + r * Math.cos(a - th)).toFixed(1) + ',' + (p1[1] + r * Math.sin(a - th)).toFixed(1)); }
      mk('polyline', { points: pts.join(' '), fill: 'none', stroke: col, 'stroke-width': 1.3 }, g); return;
    }
    if (t === 'Fibonacci wedge' && p3) {
      const r1 = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]); const a1 = Math.atan2(p2[1] - p1[1], p2[0] - p1[0]); const a2 = Math.atan2(p3[1] - p1[1], p3[0] - p1[0]);
      line(p1[0], p1[1], p2[0], p2[1]); line(p1[0], p1[1], p1[0] + Math.cos(a2) * r1, p1[1] + Math.sin(a2) * r1);
      [0.382, 0.5, 0.618, 0.786, 1].forEach((r) => { const rr = r1 * r; mk('path', { d: 'M' + (p1[0] + Math.cos(a1) * rr) + ' ' + (p1[1] + Math.sin(a1) * rr) + ' A' + rr + ' ' + rr + ' 0 0 ' + (a2 > a1 ? 1 : 0) + ' ' + (p1[0] + Math.cos(a2) * rr) + ' ' + (p1[1] + Math.sin(a2) * rr), fill: 'none', stroke: col, 'stroke-width': 1 }, g); text(p1[0] + Math.cos(a1) * rr + 3, p1[1] + Math.sin(a1) * rr, String(r), { 'font-size': 10 }); });
      return;
    }
    if (t === 'Gann fan') {
      const ux = p2[0] - p1[0] || 40; const uy = p2[1] - p1[1] || -40;
      [[1, 8], [1, 4], [1, 3], [1, 2], [1, 1], [2, 1], [3, 1], [4, 1], [8, 1]].forEach((q) => { const tgt = [p1[0] + ux * q[1], p1[1] + uy * q[0]]; const n = Math.hypot(tgt[0] - p1[0], tgt[1] - p1[1]) || 1; const L = Math.max(W.width, W.height) * 3; line(p1[0], p1[1], p1[0] + ((tgt[0] - p1[0]) / n) * L, p1[1] + ((tgt[1] - p1[1]) / n) * L, { 'stroke-width': q[0] === 1 && q[1] === 1 ? 1.8 : 1, opacity: q[0] === 1 && q[1] === 1 ? 1 : 0.75 }); text(tgt[0] + 3, tgt[1] - 3, q[0] + 'x' + q[1], { 'font-size': 10 }); });
      return;
    }
    if (/^Gann/.test(t)) {
      const x = Math.min(p1[0], p2[0]); const y = Math.min(p1[1], p2[1]); const w = Math.abs(p2[0] - p1[0]) || 40; const h = /square/.test(t) ? w : Math.abs(p2[1] - p1[1]) || 40;
      mk('rect', { x, y, width: w, height: h, fill: col, 'fill-opacity': 0.05, stroke: col, 'stroke-width': 1.3 }, g);
      [0.25, 0.382, 0.5, 0.618, 0.75].forEach((r) => { line(x + w * r, y, x + w * r, y + h, { 'stroke-width': 0.8, opacity: 0.6 }); line(x, y + h * r, x + w, y + h * r, { 'stroke-width': 0.8, opacity: 0.6 }); text(x + w * r + 2, y + h + 11, String(r), { 'font-size': 9 }); });
      line(x, y, x + w, y + h, { 'stroke-width': 1 }); line(x, y + h, x + w, y, { 'stroke-width': 1 });
      return;
    }
    if (t === 'Circle') { mk('circle', { cx: p1[0], cy: p1[1], r: Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': d.width || 1.4 }, g); return; }
    if (t === 'Triangle shape' && p3) { mk('polygon', { points: [p1, p2, p3].map((q) => q.join(',')).join(' '), fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': d.width || 1.4 }, g); return; }
    if (t === 'Polygon') { mk('polygon', { points: P.map((q) => q.join(',')).join(' '), fill: col, 'fill-opacity': 0.08, stroke: col, 'stroke-width': d.width || 1.4 }, g); return; }
    if (t === 'Highlighter') { mk('polyline', { points: P.map((q) => q.join(',')).join(' '), fill: 'none', stroke: d.color || '#F5D90A', 'stroke-width': 14, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.35 }, g); return; }
    if ((t === 'Curve' || t === 'Arc') && p3) { const cx = 2 * p2[0] - (p1[0] + p3[0]) / 2; const cy = 2 * p2[1] - (p1[1] + p3[1]) / 2; mk('path', { d: 'M' + p1[0] + ' ' + p1[1] + ' Q' + cx + ' ' + cy + ' ' + p3[0] + ' ' + p3[1], fill: t === 'Arc' ? col : 'none', 'fill-opacity': t === 'Arc' ? 0.06 : 0, stroke: col, 'stroke-width': d.width || 1.6 }, g); return; }
    if (t === 'Risk/Reward' && p3) {
      // points: entry, stop, target
      const e0 = d.pts[0].p; const sl = d.pts[1].p; const tp = d.pts[2].p; const x = Math.min(p1[0], p3[0]); const w = Math.max(60, Math.abs(p3[0] - p1[0])); const yE = G.p2y(e0); const yS = G.p2y(sl); const yT = G.p2y(tp);
      mk('rect', { x, y: Math.min(yE, yT), width: w, height: Math.abs(yT - yE), fill: '#12A150', 'fill-opacity': 0.15 }, g); mk('rect', { x, y: Math.min(yE, yS), width: w, height: Math.abs(yS - yE), fill: '#E5484D', 'fill-opacity': 0.15 }, g);
      const risk = Math.abs(e0 - sl); const rew = Math.abs(tp - e0); line(x, yE, x + w, yE, { stroke: '#64748B' });
      text(x + 3, yT + (yT < yE ? 12 : -4), 'Target ' + tp.toFixed(2) + ' (' + ((rew / e0) * 100).toFixed(2) + '%)'); text(x + 3, yS + (yS > yE ? -4 : 12), 'Stop ' + sl.toFixed(2) + ' (' + ((risk / e0) * 100).toFixed(2) + '%)'); text(x + 3, yE - 4, 'Entry ' + e0.toFixed(2) + ' · R:R ' + (risk ? (rew / risk).toFixed(2) : '—'));
      return;
    }
    if (t === 'Projection' && p3) { const dp = d.pts[1].p - d.pts[0].p; const di = G.ix(d.pts[1]) - G.ix(d.pts[0]); const tx = G.i2x(G.ix(d.pts[2]) + di); const ty = G.p2y(d.pts[2].p + dp); mk('polyline', { points: [p1, p2, p3].map((q) => q.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.4 }, g); line(p3[0], p3[1], tx, ty, { 'stroke-dasharray': '6 4' }); mk('circle', { cx: tx, cy: ty, r: 4, fill: col }, g); text(tx + 6, ty, 'Projection ' + (d.pts[2].p + dp).toFixed(2), { 'font-size': 11 }); return; }
    if (t === 'Regression trend') {
      const a = Math.round(Math.min(G.ix(d.pts[0]), G.ix(d.pts[1]))); const z = Math.round(Math.max(G.ix(d.pts[0]), G.ix(d.pts[1]))); const ys = []; for (let i = a; i <= z; i++) { if (G.full[i]) { ys.push([i, G.full[i][5]]); } } if (ys.length < 3) { return; }
      const n = ys.length; const sx = ys.reduce((s, q) => s + q[0], 0); const sy = ys.reduce((s, q) => s + q[1], 0); const sxx = ys.reduce((s, q) => s + q[0] * q[0], 0); const sxy = ys.reduce((s, q) => s + q[0] * q[1], 0); const b = (n * sxy - sx * sy) / (n * sxx - sx * sx || 1); const a0 = (sy - b * sx) / n; const sd = Math.sqrt(ys.reduce((s, q) => s + (q[1] - (a0 + b * q[0])) ** 2, 0) / n);
      [[0, 1.6, 'none'], [2, 1, '5 4'], [-2, 1, '5 4']].forEach((q) => line(G.i2x(a), G.p2y(a0 + b * a + q[0] * sd), G.i2x(z), G.p2y(a0 + b * z + q[0] * sd), { 'stroke-width': q[1], 'stroke-dasharray': q[2] }));
      text(G.i2x(z) + 4, G.p2y(a0 + b * z) - 4, 'σ ' + sd.toFixed(2), { 'font-size': 10 }); return;
    }
    if (/volume profile/.test(t)) {
      const a = Math.round(Math.min(G.ix(d.pts[0]), G.ix(d.pts[1]))); const z = Math.round(Math.max(G.ix(d.pts[0]), G.ix(d.pts[1]))); const bs = G.full.slice(Math.max(0, a), z + 1); if (!bs.length) { return; }
      const lo = Math.min(...bs.map((q) => q[4])); const hi = Math.max(...bs.map((q) => q[3])); const rows = 20; const st = (hi - lo) / rows || 1; const up = new Array(rows).fill(0); const dn = new Array(rows).fill(0);
      bs.forEach((q) => { const v = Number(q[7]) || 1; const i0 = Math.max(0, Math.floor((q[4] - lo) / st)); const i1 = Math.min(rows - 1, Math.floor((q[3] - lo) / st)); const k = i1 - i0 + 1; for (let i = i0; i <= i1; i++) { if (q[5] >= q[2]) { up[i] += v / k; } else { dn[i] += v / k; } } });
      const mx = Math.max(1, ...up.map((v, i) => v + dn[i])); const x0 = G.i2x(a); const wmax = Math.max(30, (G.i2x(z) - x0) * 0.6); let poc = 0; up.forEach((v, i) => { if (v + dn[i] > up[poc] + dn[poc]) { poc = i; } });
      for (let i = 0; i < rows; i++) { const y1 = G.p2y(lo + (i + 1) * st); const h = Math.max(1, G.p2y(lo + i * st) - y1 - 1); const wu = (up[i] / mx) * wmax; const wd = (dn[i] / mx) * wmax; mk('rect', { x: x0, y: y1, width: wu, height: h, fill: '#12A150', 'fill-opacity': 0.3 }, g); mk('rect', { x: x0 + wu, y: y1, width: wd, height: h, fill: '#E5484D', 'fill-opacity': 0.3 }, g); }
      const py = G.p2y(lo + (poc + 0.5) * st); line(x0, py, G.i2x(z), py, { 'stroke-dasharray': '5 3', 'stroke-width': 1 }); text(x0 + 2, py - 3, 'POC ' + (lo + (poc + 0.5) * st).toFixed(2), { 'font-size': 10 });
      mk('rect', { x: x0, y: G.p2y(hi), width: Math.max(2, G.i2x(z) - x0), height: Math.max(2, G.p2y(lo) - G.p2y(hi)), fill: 'none', stroke: col, 'stroke-width': 0.8, 'stroke-dasharray': '3 3' }, g); return;
    }
    if (t === 'Wolfe wave' && P.length >= 5) {
      mk('polyline', { points: P.map((q) => q.join(',')).join(' '), fill: 'none', stroke: col, 'stroke-width': 1.8 }, g);
      P.forEach((q, i) => text(q[0] - 3, q[1] + (i % 2 ? -8 : 16), String(i + 1), { 'font-size': 11 }));
      const e14 = ext(P[0], P[3], false); line(P[0][0], P[0][1], e14[1][0], e14[1][1], { 'stroke-dasharray': '6 4', 'stroke-width': 1.3 }); text(P[4][0] + 30, P[0][1] + ((P[3][1] - P[0][1]) * (P[4][0] + 30 - P[0][0])) / ((P[3][0] - P[0][0]) || 1) - 4, 'Target 1-4', { 'font-size': 10 });
      const e13 = ext(P[0], P[2], false); line(P[0][0], P[0][1], e13[1][0], e13[1][1], { 'stroke-width': 0.8, opacity: 0.6 }); const e24 = ext(P[1], P[3], false); line(P[1][0], P[1][1], e24[1][0], e24[1][1], { 'stroke-width': 0.8, opacity: 0.6 });
    }
  }
  function paint() {
    const G = geo(); const s = ensure();
    while (s.firstChild) { s.removeChild(s.firstChild); }
    if (!G) { s.style.display = 'none'; return; }
    s.style.display = ''; Object.assign(s.style, { left: G.r.left + 'px', top: G.r.top + 'px', width: G.r.width + 'px', height: G.r.height + 'px' });
    s.setAttribute('viewBox', G.r.left + ' ' + G.r.top + ' ' + G.r.width + ' ' + G.r.height);
    mine().forEach((d) => shape(d, G, false));
    if (armed && pts.length && mouse && armed !== 'Eraser') { shape({ t: armed, pts: pts.concat([mouse]) }, G, true); }
    // 1.9 (item 11): the selected drawing shows its points as handles you can drag
    const sel = selId && mine().find((d) => d.id === selId);
    if (sel) { sel.pts.forEach((pt) => mk('circle', { cx: G.i2x(G.ix(pt)), cy: G.p2y(pt.p), r: 5, fill: '#fff', stroke: sel.lock ? '#94A3B8' : (sel.color || COLOR(sel.t)), 'stroke-width': 2, class: 'sx-draw-h' })); }
    selBar(sel, G);
  }
  STS.draw.paint = paint;
  // repaint whenever the chart renders, scrolls or resizes
  const rv = C.renderVals;
  C.renderVals = function () { const v = rv.apply(this, arguments); requestAnimationFrame(paint); return v; };
  window.addEventListener('resize', () => requestAnimationFrame(paint)); document.addEventListener('scroll', () => requestAnimationFrame(paint), true);
  STS.on('view', () => setTimeout(paint, 60));

  // ---- clicks on the chart ----
  const inChart = (e) => e.target && e.target.closest && e.target.closest('#app [data-pc-chart]');
  document.addEventListener('mousedown', (e) => {
    if (!armed || e.button !== 0 || !inChart(e)) { return; }
    const G = geo(); if (!G) { return; }
    e.preventDefault(); e.stopPropagation();
    if (armed === 'Eraser') {
      const hit = document.elementsFromPoint(e.clientX, e.clientY).map((x) => x.closest && x.closest('.sx-draw-g')).find(Boolean);
      // the overlay does not take clicks: find the nearest drawing by its points
      let best = null; mine().forEach((d) => d.pts.forEach((pt) => { const dist = Math.hypot(G.i2x(G.ix(pt)) - e.clientX, G.p2y(pt.p) - e.clientY); if (dist < 24 && (!best || dist < best[0])) { best = [dist, d.id]; } }));
      const id = (hit && hit.getAttribute('data-id')) || (best && best[1]);
      if (id) { saveMine(mine().filter((d) => d.id !== id)); paint(); }
      return;
    }
    pts.push(pointAt(e, G));
    if (pts.length >= pointsFor(armed)) {
      const d = { id: STS.uid('dr'), t: armed, pts: pts.slice(), at: Date.now() };
      const finish = () => { saveMine(mine().concat([d])); pts = []; mouse = null; if (!e.shiftKey) { armed = ''; } paint(); };
      if (/^(Text|Callout|Price label|Anchored note|Balloon|Flag marker)$/.test(armed) && armed !== 'Price label') { STS.prompt(STS.i18n.t('Text'), STS.i18n.t('Text'), '').then((v) => { if (v) { d.text = v; finish(); } else { pts = []; paint(); } }); } else { finish(); }
    } else { paint(); }
  }, true);
  document.addEventListener('click', (e) => { if (armed && inChart(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('mousemove', (e) => { if (!armed || !pts.length || !inChart(e)) { return; } const G = geo(); if (!G) { return; } mouse = pointAt(e, G); paint(); }, true);
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && armed) { STS.draw.cancel(); } }, true);
  STS.draw.clear = () => { saveMine([]); pts = []; paint(); };
  // item 34: double-click a drawing to edit it (colour, width, style, text, extend) or delete it
  function nearest(e) { const G = geo(); if (!G) { return null; } let best = null; mine().forEach((d) => { const P = d.pts.map((pt) => [G.i2x(G.ix(pt)), G.p2y(pt.p)]); P.forEach((q, i) => { const dist = Math.hypot(q[0] - e.clientX, q[1] - e.clientY); if (dist < 26 && (!best || dist < best[0])) { best = [dist, d]; } const nx = P[i + 1]; if (nx) { const L2 = (nx[0] - q[0]) ** 2 + (nx[1] - q[1]) ** 2 || 1; const tt = Math.max(0, Math.min(1, ((e.clientX - q[0]) * (nx[0] - q[0]) + (e.clientY - q[1]) * (nx[1] - q[1])) / L2)); const dd = Math.hypot(e.clientX - (q[0] + tt * (nx[0] - q[0])), e.clientY - (q[1] + tt * (nx[1] - q[1]))); if (dd < 10 && (!best || dd < best[0])) { best = [dd, d]; } } }); if (/Horizontal line/.test(d.t) && P[0] && Math.abs(P[0][1] - e.clientY) < 8) { best = [0, d]; } }); return best ? best[1] : null; }
  function editDrawing(d) {
    const T = STS.i18n.t; const el = STS.el;
    const color = el('input', { type: 'color', value: /^#/.test(d.color || '') ? d.color : '#1463ff' });
    const width = el('select', { class: 'sx-select', style: 'width:auto' }, [1, 1.6, 2, 3, 4].map((x) => el('option', { value: x, text: x + ' px' }))); width.value = String(d.width || 1.6);
    const dash = el('select', { class: 'sx-select', style: 'width:auto' }, [['none', '———'], ['6 4', '- - -'], ['2 3', '· · ·']].map((x) => el('option', { value: x[0], text: x[1] }))); dash.value = d.dash || 'none';
    const kind = el('select', { class: 'sx-select', style: 'width:auto' }, ['Trend line', 'Ray', 'Extended line'].map((x) => el('option', { value: x, text: T(x) }))); kind.value = /^(Trend line|Ray|Extended line)$/.test(d.t) ? d.t : '';
    const text = el('input', { class: 'sx-input', value: d.text || '' });
    const rows = [['Colour', color], ['Width', width], ['Style', dash]]; if (kind.value) { rows.push(['Extend', kind]); } if (/Text|Callout/.test(d.t)) { rows.push(['Text', text]); }
    // 1.9 (item 11): amend after creation - Fibonacci levels, the exact price of every point, lock
    const isFib = /Fibonacci/.test(d.t) && !/time|circle|spiral|arc|fan|wedge/i.test(d.t);
    const levels = el('input', { class: 'sx-input', value: (Array.isArray(d.levels) && d.levels.length ? d.levels : /extension/.test(d.t) ? [0, 0.618, 1, 1.272, 1.618, 2, 2.618] : [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1, 1.618]).join(', ') }); if (isFib) { rows.push(['Levels', levels]); }
    const pxIn = d.pts.map((pt) => el('input', { class: 'sx-input', type: 'number', step: '0.01', value: String(pt.p), style: 'width:110px' })); rows.push(['Prices', el('div', { class: 'sx-row' }, pxIn)]);
    const lock = el('input', { type: 'checkbox', checked: !!d.lock }); rows.push(['Lock', lock]);
    STS.dialog({ title: T(d.t), width: 420, body: el('div', { class: 'sx-form' }, rows.map((r) => el('div', { class: 'sx-f' }, [el('span', { text: T(r[0]) }), r[1]]))), buttons: [
      { label: T('Delete'), danger: true, run: () => { saveMine(mine().filter((x) => x.id !== d.id)); paint(); } },
      { label: T('Save'), primary: true, run: () => { const lv = levels.value.split(/[,\s;]+/).map(Number).filter((v) => isFinite(v)); saveMine(mine().map((x) => (x.id === d.id ? Object.assign({}, x, { color: color.value, width: Number(width.value), dash: dash.value, t: kind.value || x.t, text: text.value || x.text, lock: lock.checked, levels: isFib && lv.length ? lv : x.levels, pts: x.pts.map((pt, i) => (pxIn[i].value !== '' && isFinite(Number(pxIn[i].value)) ? Object.assign({}, pt, { p: Number(pxIn[i].value) }) : pt)) }) : x))); paint(); } },
    ] });
  }
  document.addEventListener('dblclick', (e) => { if (armed || !inChart(e)) { return; } const d = nearest(e); if (d) { e.preventDefault(); e.stopPropagation(); editDrawing(d); } }, true);
  STS.draw.edit = editDrawing;

  // ---------------- 1.9 (items 5, 11): select, move, amend and delete drawings after they are made ----------------
  let selId = null; let bar = null;
  function selBar(d, G) {
    if (!d || !G) { if (bar) { bar.style.display = 'none'; } return; }
    const T = STS.i18n.t;
    if (!bar || !bar.isConnected) { bar = STS.el('div', { class: 'sx-draw-bar' }); STS.layer().appendChild(bar); }
    bar.textContent = '';
    [['⚙', 'Edit', () => editDrawing(d)], ['⧉', 'Copy', () => { const c = JSON.parse(JSON.stringify(d)); c.id = STS.uid('dr'); c.pts.forEach((pt) => { pt.p = Math.round(pt.p * 1.01 * 1000) / 1000; }); saveMine(mine().concat([c])); selId = c.id; paint(); }],
      [d.lock ? '🔒' : '🔓', d.lock ? 'Unlock' : 'Lock', () => { saveMine(mine().map((x) => (x.id === d.id ? Object.assign({}, x, { lock: !x.lock }) : x))); paint(); }],
      ['🗑', 'Delete', () => { saveMine(mine().filter((x) => x.id !== d.id)); selId = null; paint(); }]].forEach((b) => bar.appendChild(STS.el('button', { type: 'button', title: T(b[1]), text: b[0] + ' ' + T(b[1]), on: { click: (ev) => { ev.stopPropagation(); b[2](); } } })));
    const xs = d.pts.map((pt) => G.i2x(G.ix(pt))); const ys = d.pts.map((pt) => G.p2y(pt.p));
    bar.style.display = ''; bar.style.left = Math.max(G.r.left + 4, Math.min(G.r.right - 300, Math.min(...xs))) + 'px'; bar.style.top = Math.max(G.r.top + 4, Math.min(...ys) - 40) + 'px';
  }
  // the chart's pan / zoom leave a press on a drawing alone (see 40-chart.js)
  STS.draw.hit = (e) => !armed && !!nearest(e);
  document.addEventListener('mousedown', (e) => {
    if (armed || e.button !== 0 || !inChart(e)) { return; }
    const d = nearest(e); const G = geo();
    if (!d || !G) { if (selId) { selId = null; paint(); } return; }
    e.preventDefault(); e.stopPropagation(); selId = d.id; paint();
    if (d.lock) { return; }
    let k = -1; d.pts.forEach((pt, i) => { if (Math.hypot(G.i2x(G.ix(pt)) - e.clientX, G.p2y(pt.p) - e.clientY) < 10) { k = i; } });
    const sx = e.clientX; const sy = e.clientY; const orig = JSON.parse(JSON.stringify(d.pts)); let moved = false;
    const mv = (ev) => {
      const G2 = geo(); if (!G2) { return; } if (Math.abs(ev.clientX - sx) + Math.abs(ev.clientY - sy) > 3) { moved = true; } if (!moved) { return; }
      const di = G2.x2i(ev.clientX) - G2.x2i(sx); const dp = G2.y2p(ev.clientY) - G2.y2p(sy);
      const np = orig.map((pt, i) => { if (k >= 0 && i !== k) { return pt; } if (k >= 0) { return pointAt(ev, G2); } const idx = Math.round(G2.ix(pt) + di); return { k: G2.key(idx), i: idx, d: 0, p: Math.round((pt.p + dp) * 1000) / 1000 }; });
      saveMine(mine().map((x) => (x.id === d.id ? Object.assign({}, x, { pts: np }) : x))); paint();
    };
    const up = () => { document.removeEventListener('mousemove', mv, true); document.removeEventListener('mouseup', up, true); };
    document.addEventListener('mousemove', mv, true); document.addEventListener('mouseup', up, true);
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!selId || STS.view() !== 'chart') { return; } const a = document.activeElement; if (a && /INPUT|TEXTAREA|SELECT/.test(a.tagName)) { return; }
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); saveMine(mine().filter((x) => x.id !== selId)); selId = null; paint(); }
    else if (e.key === 'Escape') { selId = null; paint(); }
  }, true);
  STS.draw.select = (id) => { selId = id; paint(); };
  STS.draw.geo = geo;
  STS.draw.list = mine;
})();

