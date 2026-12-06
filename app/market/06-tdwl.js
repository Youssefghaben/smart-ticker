/* STS 1.7 — G7 Saudi Exchange (Tadawul) classification for the watch-list filters.
 * STS.tdwl.sector(sym) -> sector key, .market(row) -> 'main'|'nomu'|'sukuk'|'futures'|'options', .type(row) -> eq|idx|etf|bond|trust|cef|fut
 * Source order: DFN's own ticker metadata (window.__stsTickers, loaded after sign-in) when it names a sector or market,
 * otherwise the built-in table of Tadawul's 22 sectors below (main-market and Nomu equities).
 */
(function () {
  'use strict';
  const STS = window.STS; if (!STS) { return; }
  const SECT = [
    ['energy', 'Energy', 'الطاقة', '2030 2222 2223 2380 2381 2382 4030 4200'],
    ['mat', 'Materials', 'المواد الأساسية', '1201 1202 1210 1211 1301 1304 1320 1321 1322 1324 2001 2010 2020 2060 2090 2150 2170 2180 2200 2210 2220 2250 2290 2300 2310 2330 2350 2360 3002 3003 3004 3005 3007 3008 3010 3020 3030 3040 3050 3060 3080 3090 3091 3092'],
    ['cap', 'Capital Goods', 'السلع الرأسمالية', '1212 1214 1302 1303 1323 2040 2110 2160 2240 2320 2370 4110 4140 4141 4142 4143 4144 4145 4146 4147 4148'],
    ['comm', 'Commercial & Professional Svc', 'الخدمات التجارية والمهنية', '1831 1832 1833 1834 1835 4270 6004'],
    ['trans', 'Transportation', 'النقل', '2190 4031 4040 4260 4261 4262 4263 4264'],
    ['cons', 'Consumer Durables & Apparel', 'السلع طويلة الأجل', '1213 2130 2340 4011 4012 4180'],
    ['csvc', 'Consumer Services', 'الخدمات الاستهلاكية', '1810 1820 1830 4170 4290 4291 4292 6002 6012 6013 6014 6015 6016 6017 6018 6019'],
    ['media', 'Media & Entertainment', 'الإعلام والترفيه', '4070 4071 4072 4210'],
    ['dret', 'Consumer Discretionary Distribution & Retail', 'توزيع السلع الكمالية وتجزئتها', '4003 4008 4050 4051 4190 4191 4192 4193 4194 4240'],
    ['sret', 'Consumer Staples Distribution & Retail', 'توزيع السلع الاستهلاكية وتجزئتها', '4001 4006 4061 4160 4161 4162 4163 4164'],
    ['food', 'Food & Beverages', 'إنتاج الأغذية', '2050 2100 2270 2280 2281 2282 2283 2284 2285 2286 2287 2288 6001 6010 6020 6040 6050 6060 6070 6090'],
    ['hce', 'Health Care Equipment & Svc', 'الرعاية الصحية', '2140 2230 4002 4004 4005 4007 4009 4013 4017 4018 4019'],
    ['pharma', 'Pharma, Biotech & Life Science', 'الأدوية', '2070 4014 4015 4016'],
    ['banks', 'Banks', 'البنوك', '1010 1020 1030 1050 1060 1080 1120 1140 1150 1180'],
    ['fin', 'Financial Services', 'الخدمات المالية', '1111 1182 1183 2120 4081 4082 4083 4084 4130 4280'],
    ['ins', 'Insurance', 'التأمين', '8010 8012 8020 8030 8040 8050 8060 8070 8100 8120 8150 8160 8170 8180 8190 8200 8210 8230 8240 8250 8260 8280 8300 8310 8311 8313'],
    ['tel', 'Telecommunication Services', 'الاتصالات', '7010 7020 7030 7040'],
    ['util', 'Utilities', 'المرافق العامة', '2080 2081 2082 2083 2084 5110'],
    ['reit', 'REITs', 'صناديق الاستثمار العقارية', ''],
    ['re', 'Real Estate Mgmt & Dev', 'إدارة وتطوير العقارات', '4020 4090 4100 4150 4220 4230 4250 4300 4310 4320 4321 4322 4323 4324 4325 4326 4327 4328'],
    ['soft', 'Software & Services', 'التطبيقات وخدمات التقنية', '7200 7201 7202 7203 7204 7205 7211'],
    ['hpp', 'Household & Personal Products', 'المنتجات المنزلية والشخصية', '4165'],
  ];
  const BY = Object.create(null);
  SECT.forEach((s) => s[3].split(/\s+/).filter(Boolean).forEach((c) => { BY[c] = s[0]; }));
  const NAMES = {}; SECT.forEach((s) => { NAMES[s[0]] = s[1]; });
  const AR = {}; SECT.forEach((s) => { AR[s[1]] = s[2]; });
  STS.i18n.add(Object.assign(AR, { 'All sectors': 'كل القطاعات' }));

  const code = (sym) => String(sym || '').split('.')[0].toUpperCase();
  const isIdx = (s) => /^(TASI|NOMUC|T[A-Z]{3}I?|MT30|TMSI)$/.test(s);
  // DFN ticker metadata, when the service sends it (field names differ between DFN versions)
  let metaFor = null; let metaN = -1;
  function meta(sym) {
    const T = window.__stsTickers; if (!Array.isArray(T)) { return null; }
    if (metaN !== T.length) { metaFor = Object.create(null); T.forEach((x) => { if (x && x.tickerId != null) { metaFor[String(x.tickerId).toUpperCase()] = x; } }); metaN = T.length; }
    return metaFor[sym] || null;
  }
  const pick = (o, keys) => { for (const k of keys) { if (o && o[k] != null && o[k] !== '') { return String(o[k]); } } return ''; };
  function sectorFromMeta(m) {
    const s = pick(m, ['sectorName', 'sectorDesc', 'sector', 'sectorId', 'sec', 'secCode', 'gics']).toLowerCase(); if (!s) { return null; }
    const hit = SECT.find((x) => s === x[0] || s.indexOf(x[1].toLowerCase().split(/[ ,&]/)[0]) >= 0);
    return hit ? hit[0] : null;
  }
  function sector(sym) {
    const s = code(sym);
    const m = meta(s); const fm = m && sectorFromMeta(m); if (fm) { return fm; }
    if (BY[s]) { return BY[s]; }
    const n = Number(s); if (!isFinite(n)) { return 'other'; }
    if (n >= 4330 && n <= 4349) { return 'reit'; }
    if (n >= 8000 && n < 9000) { return 'ins'; }
    if (n >= 3000 && n < 3100) { return 'mat'; }
    return 'other';
  }
  function market(r) {
    const s = code(r[0]); const name = String(r[1] || '');
    const m = meta(s); const mk = pick(m, ['subMkt', 'subMarket', 'market', 'mkt', 'mktCode']).toLowerCase();
    if (mk) { if (/nomu|parallel|^2$|nom/.test(mk)) { return 'nomu'; } if (/sukuk|bond|debt|fixed|^3$/.test(mk)) { return 'sukuk'; } if (/deriv|fut|^4$/.test(mk)) { return 'futures'; } if (/opt/.test(mk)) { return 'options'; } }
    // 1.9 (item 10): sukuk and bonds never count as Main Market — DFN's instrument type / sector / long name, Arabic
    // and English words, and the debt-instrument code ranges all send them to the Sukuk & Bonds market
    const it = pick(m, ['instTyp', 'insTyp', 'instrumentType', 'secType', 'type', 'sectorName', 'sectorDesc', 'sector', 'longDesc', 'shortDesc']).toLowerCase();
    if (/sukuk|bond|debt|debenture|fixed income|treasury|صك|سند|دين/.test(it)) { return 'sukuk'; }
    if (/sukuk|bond|\bsgs\b|govt|government|treasury|debenture|\btier\s?[12]\b|\bat1\b|صك|سند/i.test(name)) { return 'sukuk'; }
    if (/^(SGS|GDS|SUK|TB)\w*/i.test(s) || /^\d{4,}[-_]\d+/.test(s)) { return 'sukuk'; }
    if (/^SF\d|future/i.test(s + ' ' + name)) { return 'futures'; }
    if (s === 'NOMUC') { return 'nomu'; }
    const n = Number(s); if (isFinite(n) && n >= 9500 && n < 9800) { return 'nomu'; }
    if (isFinite(n) && n >= 10000) { return 'sukuk'; }
    return 'main';
  }
  function type(r) {
    const s = code(r[0]); const name = String(r[1] || '');
    const m = meta(s); const t = pick(m, ['instTyp', 'insTyp', 'instrumentType', 'secType', 'type']).toLowerCase();
    if (t) { if (/idx|index/.test(t)) { return 'idx'; } if (/etf/.test(t)) { return 'etf'; } if (/reit|trust/.test(t)) { return 'trust'; } if (/bond|sukuk|debt/.test(t)) { return 'bond'; } if (/fund|cef/.test(t)) { return 'cef'; } if (/fut/.test(t)) { return 'fut'; } }
    if (isIdx(s)) { return 'idx'; }
    const n = Number(s);
    if (isFinite(n) && n >= 9400 && n < 9500) { return 'etf'; }
    if (/\bETF\b/i.test(name)) { return 'etf'; }
    if (isFinite(n) && n >= 4330 && n <= 4349) { return 'trust'; }
    if (/REIT|ريت/i.test(name)) { return 'trust'; }
    if (market(r) === 'sukuk') { return 'bond'; }
    if (market(r) === 'futures') { return 'fut'; }
    return 'eq';
  }
  // speed: Market Watch asks for every row several times per redraw while prices stream in; answers only change when
  // DFN's metadata arrives, so they are kept per symbol
  const memo = (fn) => { const M = new Map(); let n0 = -2; return (r) => { const T0 = window.__stsTickers; const n = Array.isArray(T0) ? T0.length : -1; if (n !== n0) { M.clear(); n0 = n; } const k = r[0] + '|' + (r[1] || ''); let v = M.get(k); if (v === undefined) { v = fn(r); M.set(k, v); } return v; }; };
  const sectorM = memo((r) => sector(r[0]));
  const marketM = memo(market); const typeM = memo(type);
  let mapCache = null; let mapKey = '';
  STS.tdwl = {
    SECT, sector: (sym) => sectorM([sym, '']), market: marketM, type: typeM,
    names() { const o = Object.assign({}, NAMES, { other: 'Other' }); return o; },
    sectors() { return SECT.map((s) => [s[0], s[1]]); },
    nameAr(k) { const s = SECT.find((x) => x[0] === k); return s ? s[2] : k; },
    // { sym: sectorKey } for every symbol on the board (what the app's sectorOf() returns)
    map() {
      const F = window.__stsFeed || {}; const rows = (F.rows || []); const w = STS.inst('watch'); const q0 = w && w.__quotes0 ? w.__quotes0() : [];
      const k = rows.length + '|' + q0.length + '|' + metaN; if (mapCache && mapKey === k) { return mapCache; }
      const o = {}; rows.concat(q0).forEach((r) => { o[r[0]] = sectorM([r[0], '']); }); Object.keys(BY).forEach((c) => { if (!o[c]) { o[c] = BY[c]; } });
      mapCache = o; mapKey = k; return o;
    },
  };
})();

