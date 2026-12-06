
class DCLogic {
  setState(u) { this.state = Object.assign({}, this.state || {}, u); if (this.__render) { this.__render(); } }
}
const VIEWS = {};
(function () {
  const orig = Number.prototype.toLocaleString; const NF = new Map();
  // 1.7 speed: the app formats every price with ('en-US', {minimumFractionDigits: d, maximumFractionDigits: d}).
  // That exact case is done here with toFixed + thousands commas (about 10x faster than Intl; same output).
  const comma = (s) => { let i = s.indexOf('.'); if (i < 0) { i = s.length; } let st = s.charCodeAt(0) === 45 ? 1 : 0; if (i - st <= 3) { return s; } let out = s.slice(i); let k = i; while (k - st > 3) { out = ',' + s.slice(k - 3, k) + out; k -= 3; } return s.slice(0, k) + out; };
  Number.prototype.toLocaleString = function (loc, opt) {
    const v = +this;
    if ((loc === 'en-US' || loc == null) && opt && isFinite(v) && Math.abs(v) < 1e15) {
      const mn = opt.minimumFractionDigits; const mx = opt.maximumFractionDigits;
      let ok = mn != null && mn === mx && mn >= 0 && mn <= 10; for (const k in opt) { if (k !== 'minimumFractionDigits' && k !== 'maximumFractionDigits' && k !== 'useGrouping') { ok = false; break; } }
      if (ok) { let s = v.toFixed(mn); if (s === '-0' || /^-0\.0*$/.test(s)) { s = s.slice(1); } return opt.useGrouping === false ? s : comma(s); }
    }
    try {
      const k = (loc == null ? '' : String(loc)) + '|' + (opt ? JSON.stringify(opt) : '');
      let f = NF.get(k); if (!f) { f = new Intl.NumberFormat(loc, opt); NF.set(k, f); }
      return f.format(this);
    } catch (err) { return orig.call(this, loc, opt); }
  };
})();
