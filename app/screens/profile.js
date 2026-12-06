VIEWS['profile'] = { label: "Profile", cls: (function () {

class Component extends DCLogic {
  state = {
    theme: 'bright', tab: 'account', autoRenew: true, plan: 'annual', remind: 30,
    game: 'pool', poolScore: 0, poolShots: 0, poolFouls: 0, poolMsg: 'Drag back from the white ball, release to shoot',
    ttt: [null, null, null, null, null, null, null, null, null], tttMsg: 'Your move — you are X', tttLevel: 'hard', tttW: 0, tttL: 0, tttD: 0,
    brOn: false, brT: 0,
    age: 34, sex: 'm', height: 175, weight: 82, activity: 'light', goal: 'lose', pref: 'any', meals: 4, dietSeed: 1, diet: null, dietBusy: false, dietVia: '', toast: null
  };

  flash(text) {
    const id = (this.__tid || 0) + 1; this.__tid = id;
    this.setState({ toast: { text: text, id: id } });
    setTimeout(() => { const t = (this.state || {}).toast; if (t && t.id === id) { this.setState({ toast: null }); } }, 3500);
  }

  // ======================= BILLIARDS =======================
  poolReset() {
    const W = 640; const H = 340; const r = 9;
    const balls = [{ x: 160, y: H / 2, vx: 0, vy: 0, c: '#FFFFFF', n: 0, in: false }];
    const cols = ['#F2C200', '#1463FF', '#DC1F26', '#6D28D9', '#F08A00', '#00924A', '#8B1A1A', '#111111', '#F2C200'];
    let k = 1;
    for (let row = 0; row < 4; row++) {
      for (let j = 0; j <= row; j++) {
        if (k > 9) { break; }
        balls.push({ x: 440 + row * (r * 2 - 1.2), y: H / 2 - row * r + j * r * 2, vx: 0, vy: 0, c: cols[k - 1], n: k, in: false, stripe: k === 9 });
        k++;
      }
    }
    this.__pool = { W: W, H: H, r: r, balls: balls, aim: null, moving: false, potThisShot: 0, foul: false };
  }

  poolStep() {
    const P = this.__pool; if (!P) { return; }
    const { W, H, r } = P; const m = 22; const pr = 17;
    const pockets = [[m, m], [W / 2, m - 4], [W - m, m], [m, H - m], [W / 2, H - m + 4], [W - m, H - m]];
    let moving = false;
    const live = P.balls.filter((b) => !b.in);
    for (let s = 0; s < 2; s++) {
      live.forEach((b) => {
        b.x += b.vx / 2; b.y += b.vy / 2;
        if (b.x < m + r) { b.x = m + r; b.vx = -b.vx * 0.86; } if (b.x > W - m - r) { b.x = W - m - r; b.vx = -b.vx * 0.86; }
        if (b.y < m + r) { b.y = m + r; b.vy = -b.vy * 0.86; } if (b.y > H - m - r) { b.y = H - m - r; b.vy = -b.vy * 0.86; }
      });
      for (let i = 0; i < live.length; i++) {
        for (let j = i + 1; j < live.length; j++) {
          const a = live[i]; const b = live[j]; const dx = b.x - a.x; const dy = b.y - a.y; const d = Math.hypot(dx, dy);
          if (d > 0 && d < 2 * r) {
            const nx = dx / d; const ny = dy / d; const ov = (2 * r - d) / 2;
            a.x -= nx * ov; a.y -= ny * ov; b.x += nx * ov; b.y += ny * ov;
            const p = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (p > 0) { a.vx -= p * nx * 0.97; a.vy -= p * ny * 0.97; b.vx += p * nx * 0.97; b.vy += p * ny * 0.97; }
          }
        }
      }
    }
    live.forEach((b) => {
      b.vx *= 0.986; b.vy *= 0.986;
      if (Math.hypot(b.vx, b.vy) < 0.05) { b.vx = 0; b.vy = 0; } else { moving = true; }
      pockets.forEach((q) => {
        if (!b.in && Math.hypot(b.x - q[0], b.y - q[1]) < pr) {
          b.in = true; b.vx = 0; b.vy = 0;
          if (b.n === 0) { P.foul = true; } else { P.potThisShot += 1; }
        }
      });
    });
    if (P.moving && !moving) {
      P.moving = false;
      const st = this.state || {};
      const left = P.balls.filter((b) => !b.in && b.n > 0).length;
      const patch = { poolScore: (st.poolScore || 0) + P.potThisShot };
      if (P.foul) { const cue = P.balls[0]; cue.in = false; cue.x = 160; cue.y = H / 2; patch.poolFouls = (st.poolFouls || 0) + 1; patch.poolMsg = 'Foul — white ball potted. It is back on the spot.'; }
      else if (left === 0) { patch.poolMsg = 'Table cleared in ' + (st.poolShots || 0) + ' shots! Press NEW RACK to play again.'; }
      else { patch.poolMsg = P.potThisShot ? 'Nice — ' + P.potThisShot + ' potted. ' + left + ' left.' : 'No ball potted. ' + left + ' left.'; }
      P.potThisShot = 0; P.foul = false;
      this.setState(patch);
    }
    P.moving = moving || P.moving;
  }

  poolDraw(cv) {
    const P = this.__pool; const g = cv.getContext('2d'); const { W, H, r } = P; const m = 22;
    g.clearRect(0, 0, W, H);
    g.fillStyle = '#5B3A1E'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0E7A4B'; g.fillRect(m - 8, m - 8, W - 2 * m + 16, H - 2 * m + 16);
    g.fillStyle = '#0B8A55'; g.fillRect(m, m, W - 2 * m, H - 2 * m);
    g.strokeStyle = 'rgba(255,255,255,0.18)'; g.beginPath(); g.moveTo(160, m); g.lineTo(160, H - m); g.stroke();
    [[m, m], [W / 2, m - 4], [W - m, m], [m, H - m], [W / 2, H - m + 4], [W - m, H - m]].forEach((q) => { g.fillStyle = '#0A0A0A'; g.beginPath(); g.arc(q[0], q[1], 15, 0, 7); g.fill(); });
    const cue = P.balls[0];
    if (P.aim && !P.moving && !cue.in) {
      const dx = cue.x - P.aim.x; const dy = cue.y - P.aim.y; const d = Math.min(130, Math.hypot(dx, dy)); const a = Math.atan2(dy, dx);
      g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,255,255,0.7)'; g.beginPath(); g.moveTo(cue.x, cue.y); g.lineTo(cue.x + Math.cos(a) * 260, cue.y + Math.sin(a) * 260); g.stroke(); g.setLineDash([]);
      g.strokeStyle = '#E9C88F'; g.lineWidth = 6; g.beginPath(); g.moveTo(cue.x - Math.cos(a) * (14 + d * 0.6), cue.y - Math.sin(a) * (14 + d * 0.6)); g.lineTo(cue.x - Math.cos(a) * (200 + d * 0.6), cue.y - Math.sin(a) * (200 + d * 0.6)); g.stroke(); g.lineWidth = 1;
      g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(W - 150, H - 18, 128, 8); g.fillStyle = d > 100 ? '#DC1F26' : d > 60 ? '#F2C200' : '#2BD67B'; g.fillRect(W - 150, H - 18, (d / 130) * 128, 8);
    }
    P.balls.filter((b) => !b.in).forEach((b) => {
      g.fillStyle = 'rgba(0,0,0,0.25)'; g.beginPath(); g.arc(b.x + 2, b.y + 2, r, 0, 7); g.fill();
      g.fillStyle = b.stripe ? '#FFFFFF' : b.c; g.beginPath(); g.arc(b.x, b.y, r, 0, 7); g.fill();
      if (b.stripe) { g.fillStyle = b.c; g.fillRect(b.x - r, b.y - 4, r * 2, 8); }
      if (b.n) { g.fillStyle = '#FFFFFF'; g.beginPath(); g.arc(b.x, b.y, 4.2, 0, 7); g.fill(); g.fillStyle = '#111'; g.font = 'bold 6px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(b.n), b.x, b.y + 0.5); }
      g.fillStyle = 'rgba(255,255,255,0.45)'; g.beginPath(); g.arc(b.x - 3, b.y - 3, 2.4, 0, 7); g.fill();
    });
  }

  poolLoop() {
    if (this.__poolRun) { return; }
    this.__poolRun = true;
    if (!this.__pool) { this.poolReset(); }
    const frame = () => {
      let cv = null; try { cv = document.querySelector('canvas[data-pool]'); } catch (e) { cv = null; }
      if (!cv) { this.__poolRun = false; return; }
      this.poolStep(); this.poolDraw(cv);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  poolPt(e) {
    const cv = e.currentTarget; const rc = cv.getBoundingClientRect();
    return { x: ((e.clientX - rc.left) / rc.width) * cv.width, y: ((e.clientY - rc.top) / rc.height) * cv.height };
  }

  // ======================= TIC-TAC-TOE (AI opponent) =======================
  tttWin(b) {
    const L = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
    for (const l of L) { if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) { return { w: b[l[0]], line: l }; } }
    return b.every((x) => x) ? { w: 'draw', line: [] } : null;
  }

  tttBest(b) {
    const mm = (bd, me) => {
      const r = this.tttWin(bd);
      if (r) { return r.w === 'O' ? 10 : r.w === 'X' ? -10 : 0; }
      let best = me ? -99 : 99;
      bd.forEach((v, i) => { if (!v) { bd[i] = me ? 'O' : 'X'; const s = mm(bd, !me); bd[i] = null; best = me ? Math.max(best, s) : Math.min(best, s); } });
      return best;
    };
    let bi = -1; let bs = -99;
    b.forEach((v, i) => { if (!v) { b[i] = 'O'; const s = mm(b, false); b[i] = null; if (s > bs) { bs = s; bi = i; } } });
    return bi;
  }

  // ======================= DIET =======================
  foods() {
    // [name, grams, kcal, protein g, carbs g, fat g, vegetarian]
    return {
      breakfast: [
        { t: 'Ful medames breakfast', v: true, items: [['Ful medames (fava beans)', 200, 220, 12, 30, 6], ['Wholegrain bread', 60, 150, 6, 28, 2], ['Cucumber & tomato', 150, 30, 1, 6, 0], ['Boiled egg', 50, 75, 6, 0, 5]] },
        { t: 'Laban, oats & dates', v: true, items: [['Laban / plain yogurt', 250, 150, 15, 10, 5], ['Rolled oats', 50, 190, 7, 33, 3], ['Dates (3 pieces)', 30, 85, 1, 22, 0], ['Almonds', 15, 90, 3, 3, 8]] },
        { t: 'Shakshuka & labneh', v: true, items: [['Shakshuka (2 eggs, tomato, pepper)', 250, 230, 13, 10, 15], ['Wholegrain bread', 60, 150, 6, 28, 2], ['Labneh', 30, 60, 3, 2, 5]] }
      ],
      lunch: [
        { t: 'Chicken kabsa (lighter)', v: false, items: [['Basmati rice, cooked', 180, 230, 4, 50, 1], ['Grilled chicken breast', 150, 250, 46, 0, 5], ['Green salad', 150, 40, 2, 7, 0], ['Yogurt-cucumber sauce', 50, 30, 2, 3, 1]] },
        { t: 'Grilled hamour & rice', v: false, items: [['Grilled hamour (fish)', 180, 190, 40, 0, 3], ['Basmati rice, cooked', 150, 195, 4, 42, 1], ['Grilled vegetables', 200, 90, 3, 14, 3], ['Tahini sauce', 15, 90, 3, 3, 8]] },
        { t: 'Lentil soup & fattoush', v: true, items: [['Lentil soup', 300, 270, 18, 40, 4], ['Fattoush salad', 200, 150, 3, 16, 8], ['Wholegrain bread', 40, 100, 4, 19, 1]] }
      ],
      snack: [
        { t: 'Dates & laban', v: true, items: [['Dates (3 pieces)', 30, 85, 1, 22, 0], ['Laban (low fat)', 200, 120, 8, 10, 4]] },
        { t: 'Apple & almonds', v: true, items: [['Apple', 180, 95, 0, 25, 0], ['Almonds', 20, 120, 4, 4, 10]] },
        { t: 'Hummus & vegetables', v: true, items: [['Hummus', 60, 160, 5, 12, 10], ['Carrot & cucumber sticks', 150, 45, 1, 10, 0]] }
      ],
      dinner: [
        { t: 'Chicken shish & hummus', v: false, items: [['Grilled chicken shish', 120, 200, 36, 0, 5], ['Hummus', 50, 130, 4, 10, 8], ['Green salad', 150, 40, 2, 7, 0], ['Wholegrain bread', 40, 100, 4, 19, 1]] },
        { t: 'Tuna & chickpea salad', v: false, items: [['Tuna in water', 100, 130, 28, 0, 1], ['Chickpeas, cooked', 80, 130, 7, 22, 2], ['Mixed vegetables', 150, 40, 2, 8, 0], ['Olive oil', 10, 90, 0, 0, 10]] },
        { t: 'Mutabbal & grilled halloumi', v: true, items: [['Mutabbal (eggplant dip)', 80, 110, 2, 8, 8], ['Grilled halloumi', 60, 190, 13, 1, 15], ['Green salad', 150, 40, 2, 7, 0], ['Wholegrain bread', 40, 100, 4, 19, 1]] }
      ]
    };
  }

  dietCalc(st) {
    const w = +st.weight; const h = +st.height; const a = +st.age;
    const bmi = w / Math.pow(h / 100, 2);
    const bmr = 10 * w + 6.25 * h - 5 * a + (st.sex === 'f' ? -161 : 5);
    const act = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725 }[st.activity] || 1.375;
    const tdee = bmr * act;
    const floor = st.sex === 'f' ? 1200 : 1500;
    let target = st.goal === 'lose' ? tdee - 500 : st.goal === 'gain' ? tdee + 300 : tdee;
    const floored = target < floor; if (floored) { target = floor; }
    target = Math.round(target / 10) * 10;
    const cat = bmi < 18.5 ? ['Underweight', '#E08A00'] : bmi < 25 ? ['Healthy range', 'var(--up)'] : bmi < 30 ? ['Overweight', '#E08A00'] : ['Obesity range', 'var(--dn)'];
    const water = Math.round(w * 0.033 * 10) / 10;
    const lo = Math.round(18.5 * Math.pow(h / 100, 2)); const hi = Math.round(24.9 * Math.pow(h / 100, 2));
    return { bmi: bmi, bmr: bmr, tdee: tdee, target: target, floored: floored, cat: cat, water: water, lo: lo, hi: hi, protein: Math.round(w * (st.goal === 'gain' ? 1.6 : 1.4)) };
  }

  dietPlan(st, calc) {
    const F = this.foods(); const seed = st.dietSeed || 1;
    const slots = st.meals === 3 ? [['breakfast', 0.3, '07:30'], ['lunch', 0.4, '13:30'], ['dinner', 0.3, '19:30']] : [['breakfast', 0.25, '07:30'], ['lunch', 0.35, '13:30'], ['snack', 0.1, '16:30'], ['dinner', 0.3, '19:30']];
    return slots.map((s, i) => {
      const opts = F[s[0]].filter((o) => st.pref !== 'veg' || o.v);
      const o = opts[(seed + i * 2) % opts.length];
      const base = o.items.reduce((t, x) => t + x[2], 0);
      const goal = calc.target * s[1]; const f = Math.max(0.6, Math.min(1.8, goal / base));
      const items = o.items.map((x) => ({ food: x[0], g: Math.max(5, Math.round((x[1] * f) / 5) * 5), kcal: Math.round(x[2] * f), p: x[3] * f, c: x[4] * f, fat: x[5] * f }));
      return { meal: s[0][0].toUpperCase() + s[0].slice(1), time: s[2], title: o.t, items: items, kcal: items.reduce((t, x) => t + x.kcal, 0) };
    });
  }

  // ---------- Language: English / Arabic (RTL). Shared by every board; the choice is kept in localStorage 'sts.lang'. ----------
  __i18nBoot() {
    const me = this;
    const DICT = {"% Change": "نسبة التغير", "ACTIVITY": "النشاط", "Billiards": "البلياردو", "Bond": "سند", "BRIGHT": "فاتح", "Change": "التغير", "DARK": "داكن", "DATA {0}-Oct-{1}": "البيانات {0}-أكتوبر-{1}", "DATA {0}-Oct-{1} {2}": "البيانات {0}-أكتوبر-{1} {2}", "DATA {0}-Oct-{1} · {2}": "البيانات {0}-أكتوبر-{1} · {2}", "Done": "تم", "Export & Excel": "التصدير و Excel", "FILE": "ملف", "Formula builder": "منشئ المعادلات", "Language": "اللغة", "Last": "آخر سعر", "LAST": "آخر سعر", "LICENSE TILL {0}-DEC-{1}": "الترخيص حتى {0}-ديسمبر-{1}", "LOG OUT": "تسجيل الخروج", "Market": "السوق", "Market Watch": "مراقبة السوق", "Name": "الاسم", "NEW": "جديد", "Offline AI": "ذكاء اصطناعي دون اتصال", "Open": "الافتتاح", "Price": "السعر", "Pro Chart": "الرسم البياني المتقدم", "Profile": "الملف الشخصي", "Reset": "إعادة ضبط", "STOP": "وقف", "Sukuk & Bonds": "الصكوك والسندات", "Time": "الوقت", "Trading": "التداول", "Trading PIN & {0}-step login": "رمز التداول وتسجيل الدخول بـ {0} خطوات", "VIEW": "العرض", "WATCH": "المراقبة", "{0} AM": "{0} ص", "{0} days": "{0} يوم", "{0} days · {1} min": "{0} يوم · {1} دقيقة", "{0} month": "{0} شهر", "{0} months": "{0} أشهر", "{0} rows": "{0} صف", "{0} week": "{0} أسبوع", "{0} year": "{0} سنة", "🔒 Trading PIN ·": "🔒 رمز التداول ·", "Ask AI": "اسأل الذكاء الاصطناعي", "DAY %": "اليوم %", "DAY % ▼": "اليوم % ▼", "EDIT": "تعديل", "Formula": "معادلة", "LAST ▼": "آخر سعر ▼", "MARKET WATCH": "مراقبة السوق", "NOW": "الآن", "WEIGHT": "الوزن", "WEIGHT ▼": "الوزن ▼", "{0} of {1}": "{0} من {1}", "{0} SAR": "{0} ريال", "{0} sh · {1} SAR · {2}": "{0} سهم · {1} ريال · {2}", "{0} weight": "وزن {0}", "✦ Offline AI": "✦ ذكاء اصطناعي دون اتصال", "Baseline": "خط الأساس", "Chart": "الرسم البياني", "Cycles": "الدورات", "DATA": "البيانات", "HIST": "المدرج", "Line": "خط", "LOG": "لوغاريتمي", "✦ Ask AI": "✦ اسأل الذكاء الاصطناعي", "type": "اكتب", "daily": "يومي", "Note": "ملاحظة", "Path": "مسار", "Text": "نص", "+ Add": "+ إضافة", "+ New ▾": "+ جديد ▾", "IND": "مؤشر", "Level": "المستوى", "Line {0}": "الخط {0}", "Logic ▾": "المنطق ▾", "Math ▾": "رياضيات ▾", "now {0}": "الآن {0}", "off": "متوقف", "Price ▾": "السعر ▾", "TO": "إلى", "{0} bar": "{0} شمعة", "{0} trade · {1}": "{0} صفقة · {1}", "— Price —": "— السعر —", "✦ AI": "✦ ذكاء اصطناعي", "⭱ Export": "⭱ تصدير", "/ month": "/ شهرياً", "/ year": "/ سنوياً", "A {0} kcal daily deficit is a steady pace (around {1} kg a week).": "عجز يومي قدره {0} سعرة حرارية هو وتيرة ثابتة (نحو {1} كجم أسبوعياً).", "ACCOUNT": "الحساب", "ACCOUNT DETAILS": "تفاصيل الحساب", "Account type": "نوع الحساب", "Add the extra calories mostly from protein and whole grains.": "أضف السعرات الإضافية غالباً من البروتين والحبوب الكاملة.", "Add-on · US markets ({0} months)": "إضافة · الأسواق الأمريكية ({0} أشهر)", "Adds full depth & market-wide T&S": "يضيف العمق الكامل وسجل الصفقات للسوق بأكمله", "AGE": "العمر", "AI LEVEL": "مستوى الذكاء الاصطناعي", "Almonds": "لوز", "Annual": "سنوي", "Annual + Real-time Pro data": "سنوي + بيانات Pro الفورية", "Annual · PRO {0}": "سنوي · PRO {0}", "Apple": "تفاح", "Apple & almonds": "تفاح ولوز", "Auto-renew": "التجديد التلقائي", "Avoid heavy meals right before the market opens at {0}; a light breakfast keeps you alert.": "تجنّب الوجبات الثقيلة قبل افتتاح السوق مباشرة عند {0}؛ فالإفطار الخفيف يبقيك متيقظاً.", "Basmati rice, cooked": "أرز بسمتي مطبوخ", "Billed every month": "يُفوتر شهرياً", "Billed once a year": "يُفوتر مرة سنوياً", "Billiards table. Drag back from the white ball and release to shoot.": "طاولة البلياردو. اسحب للخلف من الكرة البيضاء وأفلت للتسديد.", "BILLING HISTORY (DEMO)": "سجل الفواتير (تجريبي)", "Boiled egg": "بيض مسلوق", "Breakfast": "الإفطار", "Broker": "الوسيط", "Carrot & cucumber sticks": "أصابع جزر وخيار", "CHANGE": "تغيير", "Changed {0} days ago": "تم التغيير قبل {0} أيام", "Chicken kabsa (lighter)": "كبسة دجاج (خفيفة)", "Chickpeas, cooked": "حمص حب مطبوخ", "CHOOSE A RENEWAL PLAN": "اختر باقة التجديد", "Cucumber & tomato": "خيار وطماطم", "CURRENT LICENSE": "الترخيص الحالي", "Customer ID": "رقم العميل", "Daily burn (TDEE)": "الحرق اليومي (TDEE)", "Dates & laban": "تمر ولبن", "Dates ({0} pieces)": "تمر ({0} حبات)", "days left": "أيام متبقية", "days remaining · expires": "أيام متبقية · ينتهي في", "Delayed {0} min": "متأخر {0} دقيقة", "Demo broker · account {0}-{1}": "وسيط تجريبي · حساب {0}-{1}", "Desk only": "سطح المكتب فقط", "DFM / ADX / Boursa Kuwait": "DFM / ADX / بورصة الكويت", "DFN-{0}-{1} (demo)": "DFN-{0}-{1} (تجريبي)", "Drag back from the white ball, release to shoot": "اسحب للخلف من الكرة البيضاء، ثم أفلت للتسديد", "Drink about {0} L of water a day — keep a bottle next to your trading screen.": "اشرب نحو {0} لتر من الماء يومياً — احتفظ بزجاجة بجانب شاشة التداول.", "EASY": "سهل", "Expired {0}-{1}-{2}": "انتهى في {0}-{1}-{2}", "Fattoush salad": "سلطة فتوش", "Female": "أنثى", "Floating windows": "النوافذ العائمة", "FOOD & MEALS": "الطعام والوجبات", "for": "مقابل", "For general wellbeing and entertainment only — not medical or nutrition advice. Calories use the Mifflin-St Jeor formula and typical food values; check with a doctor or dietitian before changing your diet, especially with a health condition.": "للعافية العامة والترفيه فقط — وليست نصيحة طبية أو غذائية. تُحسب السعرات بمعادلة Mifflin-St Jeor وقيم غذائية نموذجية؛ استشر طبيباً أو أخصائي تغذية قبل تغيير نظامك الغذائي، خاصة إذا كانت لديك حالة صحية.", "FOULS": "الأخطاء", "Free mini-games for a short break between trades": "ألعاب مصغرة مجانية لاستراحة قصيرة بين الصفقات", "From the PRO {0} status bar: LICENSE TILL {1}-DEC-{2}": "من شريط الحالة في PRO {0}: الترخيص حتى {1}-ديسمبر-{2}", "Ful medames (fava beans)": "فول مدمس", "Ful medames breakfast": "إفطار فول مدمس", "Full name": "الاسم الكامل", "Gain muscle": "بناء العضلات", "GOAL": "الهدف", "Green salad": "سلطة خضراء", "Grilled chicken breast": "صدر دجاج مشوي", "Grilled halloumi": "حلومي مشوي", "HARD": "صعب", "Healthy weight range": "نطاق الوزن الصحي", "HEIGHT cm": "الطول سم", "Hummus": "حمص", "Hummus & vegetables": "حمص وخضار", "Individual · Professional": "فردي · محترف", "kcal": "سعرة", "Keep portions steady; adjust if your weight drifts over a few weeks.": "حافظ على ثبات الحصص، وعدّلها إذا تغيّر وزنك على مدى بضعة أسابيع.", "Laban (low fat)": "لبن (قليل الدسم)", "Laban / plain yogurt": "لبن / زبادي سادة", "Laban, oats & dates": "لبن وشوفان وتمر", "Labneh": "لبنة", "Last login": "آخر تسجيل دخول", "Lentil soup": "شوربة عدس", "Lentil soup & fattoush": "شوربة عدس وفتوش", "LICENSE": "الترخيص", "Light": "خفيف", "Locks after {0} min idle": "يُقفل بعد {0} دقيقة من الخمول", "Lose weight": "إنقاص الوزن", "Maintain": "المحافظة على الوزن", "Male": "ذكر", "MANAGE": "إدارة", "MARKET DATA ENTITLEMENTS": "صلاحيات بيانات السوق", "Mixed vegetables": "خضار مشكلة", "Moderate": "معتدل", "Monthly": "شهري", "MOST DATA": "أكثر بيانات", "Mutabbal & grilled halloumi": "متبل وحلومي مشوي", "Mutabbal (eggplant dip)": "متبل (باذنجان)", "Name, username and license date are from your PRO {0} screen; other account values are demo data until linked to the DirectFN account service.": "الاسم واسم المستخدم وتاريخ الترخيص مأخوذة من شاشة PRO {0}؛ وقيم الحساب الأخرى بيانات تجريبية حتى الربط بخدمة حسابات DirectFN.", "NEW GAME": "لعبة جديدة", "New plan generated (offline AI)": "تم إنشاء خطة جديدة (ذكاء اصطناعي دون اتصال)", "NEW RACK": "ترتيب جديد للكرات", "No restriction": "بلا قيود", "NOMU · Parallel market": "نمو · السوق الموازية", "Not subscribed": "غير مشترك", "Obesity range": "نطاق السمنة", "Offline AI plan": "خطة ذكاء اصطناعي دون اتصال", "Olive oil": "زيت زيتون", "On · SMS to {0} {1}•• ••• •{2}": "مفعّل · رسالة نصية إلى {0} {1}•• ••• •{2}", "Overweight": "زيادة الوزن", "Paid": "مدفوع", "Password": "كلمة المرور", "Plan prices are sample values · prototype: no payment is taken": "أسعار الباقات قيم نموذجية · نموذج أولي: لا يتم تحصيل أي مبلغ", "Plan target": "هدف الخطة", "Portfolio": "المحفظة", "Pot all {0} balls in as few shots as you can. Click near the white ball, drag back to set power (green → red), release to shoot. Potting the white ball is a foul.": "أدخل جميع الكرات الـ{0} في الجيوب بأقل عدد ممكن من الضربات. انقر قرب الكرة البيضاء، واسحب للخلف لتحديد القوة (أخضر → أحمر)، ثم أفلت للتسديد. إدخال الكرة البيضاء يُعد خطأ.", "POTTED": "المُدخلة", "Protein": "البروتين", "Real-time": "فوري", "Real-time · Level {0}": "فوري · المستوى {0}", "RELAX ZONE": "منطقة الاسترخاء", "REMIND ME": "ذكّرني", "Renew": "تجديد", "RENEW NOW": "جدّد الآن", "Resting burn (BMR)": "الحرق أثناء الراحة (BMR)", "REVIEW": "مراجعة", "Riyadh (UTC+{0})": "الرياض (UTC+{0})", "Rolled oats": "شوفان", "Rolling…": "جارٍ الاختيار…", "Saudi derivatives": "المشتقات السعودية", "SAVE {0}": "وفّر {0}", "SECURITY": "الأمان", "SEX": "الجنس", "Shakshuka & labneh": "شكشوكة ولبنة", "Shakshuka ({0} eggs, tomato, pepper)": "شكشوكة ({0} بيض، طماطم، فلفل)", "SHOTS": "الضربات", "Signed-in devices": "الأجهزة المسجّل دخولها", "Stand up and stretch during the closing auction ({0}–{1}) — {2} minutes away from the screen helps focus.": "قف وتمدّد خلال مزاد الإغلاق ({0}–{1}) — الابتعاد عن الشاشة {2} دقائق يساعد على التركيز.", "SUBSCRIPTION & RENEWAL": "الاشتراك والتجديد", "TDWL · Main market": "TDWL · السوق الرئيسية", "Tic-tac-toe vs AI": "إكس-أو ضد الذكاء الاصطناعي", "Time zone": "المنطقة الزمنية", "TIPS FOR TRADING DAYS": "نصائح لأيام التداول", "TODAY'S MEAL PLAN": "خطة وجبات اليوم", "Total": "الإجمالي", "Trading PIN": "الرقم السري للتداول", "Tuna & chickpea salad": "سلطة تونة وحمص", "Tuna in water": "تونة بالماء", "Two-step verification": "التحقق بخطوتين", "US markets": "الأسواق الأمريكية", "USAGE · LAST {0} DAYS": "الاستخدام · آخر {0} يوم", "USER PROFILE": "الملف الشخصي للمستخدم", "Username": "اسم المستخدم", "Valid until": "صالح حتى", "Vegetarian": "نباتي", "Very active": "نشيط جداً", "Water": "الماء", "WEIGHT kg": "الوزن كجم", "Wholegrain bread": "خبز الحبوب الكاملة", "Windows PC (this) · iPhone {0}": "جهاز Windows (هذا) · iPhone {0}", "Yogurt-cucumber sauce": "صلصة اللبن بالخيار", "You are X. On Hard the AI plays perfectly (minimax) — a draw is a good result. Easy makes mistakes half the time.": "أنت X. في المستوى الصعب يلعب الذكاء الاصطناعي بإتقان تام (minimax) — التعادل نتيجة جيدة. في المستوى السهل يخطئ نصف الوقت.", "You {0} · AI {1} · Draws {2}": "أنت {0} · الذكاء الاصطناعي {1} · تعادل {2}", "YOUR DETAILS": "بياناتك", "Your move": "دورك", "Your move — you are X": "دورك — أنت X", "YOUR NUMBERS": "أرقامك", "{0} days before": "قبل {0} أيام", "{0} meals": "{0} وجبات", "{0}-minute breathing": "تنفس لمدة {0} دقائق", "{0}-{1}-{2} {3} · Riyadh": "{0}-{1}-{2} {3} · الرياض", "{0}–{1} kg": "{0}–{1} كجم", "· new expiry": "· تاريخ الانتهاء الجديد", "↻ OTHER MEALS": "↻ وجبات أخرى", "✦ AI DIET PLANNER": "✦ مخطط النظام الغذائي بالذكاء الاصطناعي", "✦ AI RENEWAL ADVISOR": "✦ مستشار التجديد بالذكاء الاصطناعي", "✦ GENERATE WITH AI": "✦ إنشاء بالذكاء الاصطناعي", "✦ RELAX ZONE": "✦ منطقة الاسترخاء", "+ Chart": "+ رسم بياني", "+ Table": "+ جدول", "+ Text": "+ نص", "+ ✦ AI": "+ ✦ ذكاء اصطناعي", "App ·": "التطبيق ·", "Best": "الأفضل", "Custom": "مخصص", "Daily": "يومي", "Daily {0}": "يومي {0}", "Date": "التاريخ", "From": "من", "HISTORY": "السجل التاريخي", "Last {0} min": "آخر {0} دقيقة", "Last {0} min · {1} cols": "آخر {0} دقيقة · {1} أعمدة", "Mar": "مارس", "Mode": "الوضع", "Month": "الشهر", "Off": "إيقاف", "Open the Market Watch board on the canvas": "افتح لوحة مراقبة السوق على مساحة العمل", "Rows": "الصفوف", "Table": "جدول", "To": "إلى", "{0} up · {1} down": "{0} مرتفع · {1} منخفض", "{0} · daily · {1} cols": "{0} · يومي · {1} أعمدة", "{0}-Apr-{1} → {2}-Oct-{3} · daily": "{0}-أبريل-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jan-{1} → {2}-Oct-{3} · daily": "{0}-يناير-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Jul-{1} → {2}-Oct-{3} · daily": "{0}-يوليو-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Oct-{1} → {2}-Oct-{3} · daily": "{0}-أكتوبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1} → {2}-Oct-{3} · daily": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · يومي", "{0}-Sep-{1} → {2}-Oct-{3} · monthly": "{0}-سبتمبر-{1} → {2}-أكتوبر-{3} · شهري", "{0}–{1} · {2} cols": "{0}–{1} · {2} أعمدة", "+ NEW": "+ جديد", "RSI({0}) between {1} and {2}": "RSI({0}) بين {1} و {2}", "fast": "سريع", "sig": "إشارة", "vs {0}": "مقابل {0}", "{0} HI": "{0} الأعلى", "{0} LO": "{0} الأدنى", "{0} min": "{0} دقيقة", "Bond · {0}": "سند · {0}", "Cell": "خلية", "columns ·": "أعمدة ·", "AI ≥ {0}": "ذكاء اصطناعي ≥ {0}", "English": "الإنجليزية", "Export": "تصدير", "T&S": "سجل الصفقات", "TDWL · {0}-Oct-{1} {2}": "TDWL · {0}-أكتوبر-{1} {2}", "Weight": "الوزن", "and": "و", "at": "عند", "below": "أدنى من", "then": "ثم", "today −{0}": "اليوم −{0}", "{0} BJAZ · {1} SAR · {2} · P&L {3} · today {4}": "{0} BJAZ · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "{0} SNB · {1} SAR · {2} · P&L {3} · today {4}": "{0} الأهلي · {1} ريال · {2} · الربح والخسارة {3} · اليوم {4}", "Click": "انقر", "IN {0}": "في {0}", "OUT {0}": "خارج {0}", "Time & Sales": "سجل الصفقات", "{0} s": "{0} ث", "{0} tr": "{0} صفقة", "· now": "· الآن", "Trade": "تداول", "Math": "رياضيات", "Logic": "منطق", "{0} trade": "{0} صفقة", "{0} trades": "{0} صفقات", "{0} cols": "{0} أعمدة", "{0} columns · {1} rules": "{0} أعمدة · {1} قواعد", "OK": "موافق", "panel": "لوحة", "{0} hidden": "{0} مخفي", "✦ Claude": "✦ Claude", "Account": "الحساب", "Windows": "النوافذ", "move": "تنقّل", "Export…": "تصدير…", "Me": "حسابي", "Style": "النمط", "Watch": "المراقبة", "MARKET": "السوق", "Portfolio ✦ AI": "المحفظة ✦ ذكاء اصطناعي", "Auctions": "المزادات", "Menu map": "خريطة القوائم", "Studies library": "مكتبة المؤشرات", "DirectFN · TDWL design prototype · data from {0}-Oct-{1} screenshots": "DirectFN · نموذج تصميم لتداول · بيانات من لقطات شاشة {0}-أكتوبر-{1}", "File": "ملف", "Tools": "الأدوات", "Settings": "الإعدادات", "Row menu": "قائمة الصف", "RIBL": "الرياض", "NASEEJ": "نسيج", "SHAKER": "شاكر", "ASLAK": "أسلاك", "SHL": "دار التمليك", "BCI": "الكيميائية الأساسية", "EIC": "صناعات كهربائية", "{0} holding shows strong net cash outflow": "سهم واحد ({0}) يُظهر تدفقاً نقدياً خارجاً قوياً", "{0} positions are more than {1} below cost": "{0} مراكز تقل بأكثر من {1} عن التكلفة", "Price set by rule {0}: Smallest surplus among equal volumes": "السعر محدد بالقاعدة {0}: أقل فائض بين الكميات المتساوية", "Price set by rule {0}: Market pressure (surplus all on one side)": "السعر محدد بالقاعدة {0}: ضغط السوق (الفائض كله في جانب واحد)", "Price set by rule {0}: Closest to the reference price": "السعر محدد بالقاعدة {0}: الأقرب إلى السعر المرجعي", "ALL SECTORS": "كل القطاعات", "Inputs & vars": "المدخلات والمتغيرات", "Indicators": "المؤشرات", "Actions": "إجراءات", "{0} order signals": "{0} إشارات أوامر", "fills at the next bar's open": "التنفيذ عند افتتاح الشمعة التالية", "HEAVY INFLOW": "دخول سيولة كبير", "CLOSE AT HIGH": "إغلاق عند الأعلى", "LAST PIVOT STILL FORMING": "آخر قمة/قاع لم يكتمل بعد", "REGULAR FLAT": "تصحيح مسطح منتظم", "FIT {0}": "التطابق {0}", "Albilad MSCI Saudi Growth ETF": "صندوق البلاد إم إس سي آي للنمو السعودي المتداول", "{0} holdings show strong net cash outflow": "{0} أسهم تظهر صافي تدفق نقدي خارج قوي", "{0} position is more than {1} below cost": "مركز {0} أقل من التكلفة بأكثر من {1}", "{0} unchanged vs prev close": "{0} دون تغيير مقابل الإغلاق السابق", "Price set by rule {0}: Highest executable volume": "تم تحديد السعر بالقاعدة {0}: أعلى كمية قابلة للتنفيذ", "Surplus buy {0}": "فائض شراء {0}", "Surplus sell {0}": "فائض بيع {0}", "Quote": "الأسعار", "Analyze": "تحليل", "Help": "المساعدة", "Buy {0} SAR": "شراء {0} ريال", "Sell {0} SAR": "بيع {0} ريال", "Export…  XLSX · CSV · JSON · PDF": "تصدير…  XLSX · CSV · JSON · PDF", "Link to Excel (live)": "ربط مع Excel (مباشر)", "Reports": "التقارير", "Report list": "قائمة التقارير", "Build your report": "أنشئ تقريرك", "✦ Build a report with AI": "✦ أنشئ تقريراً بالذكاء الاصطناعي", "Open the Smart Ticker · Reports board on the canvas": "افتح لوحة التقارير في Smart Ticker على مساحة التصميم", "Scanner": "الماسح", "Screener": "الماسح", "{0} criteria": "{0} شروط", "{0} added to My Watch": "تمت إضافة {0} إلى قائمتي", "Open the Smart Ticker · Scanner board on the canvas": "افتح لوحة الماسح في Smart Ticker على مساحة التصميم", "last {0} daily bars (SAMPLE history)": "آخر {0} شمعة يومية (سجل تاريخي تجريبي)", "today, {0}-minute bars (prototype feed)": "اليوم، شموع {0} دقيقة (بيانات النموذج الأولي)", "e.g. Banks above the {0}-day SMA with RSI under {1} and net inflow": "مثال: البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "Banks above the {0}-day SMA with RSI under {1} and net inflow": "البنوك فوق متوسط {0} يوماً مع RSI أقل من {1} وتدفق نقدي داخل", "{0} symbols": "{0} رمز", "TOTAL": "الإجمالي", "shown": "معروض", "{0} shown": "{0} معروض", "Sector": "القطاع", "Description": "الوصف", "Flags": "العلامات", "Cash Out T/O": "قيمة السيولة الخارجة", "{0} of {1} columns shown": "{0} من {1} عمود معروض", "Filter: ALL · {0}": "تصفية: الكل · {0}", "View size": "حجم العرض", "Small view: compact rows and small text": "عرض صغير: صفوف مضغوطة ونص صغير", "Medium view: standard rows and text": "عرض متوسط: صفوف ونص قياسيان", "Large view: tall rows and large text": "عرض كبير: صفوف أطول ونص كبير", "+ ADD ITEM": "+ إضافة عنصر", "+ NEW MENU": "+ قائمة جديدة", "+ SECTION": "+ قسم", "+ SUB-ITEM": "+ عنصر فرعي", "AI market summary": "ملخص السوق بالذكاء الاصطناعي", "ALT KEY LETTER (UNDERLINED)": "حرف مفتاح Alt (المسطّر)", "APPLY {0}": "تطبيق {0}", "Action": "الإجراء", "All markets": "كل الأسواق", "BUILD": "إنشاء", "✦ BUILD": "✦ إنشاء", "Bright / dark theme": "المظهر الفاتح / الداكن", "Bright theme": "المظهر الفاتح", "Dark theme": "المظهر الداكن", "Built-in trading panel: its contents are fixed.": "لوحة التداول المدمجة: محتواها ثابت.", "Buy order ticket": "تذكرة أمر شراء", "Sell order ticket": "تذكرة أمر بيع", "Cash flow detail quote window": "نافذة عرض أسعار التدفق النقدي", "Clear shortcut": "مسح الاختصار", "Click, then press the keys": "انقر ثم اضغط المفاتيح", "Clicking it opens a clear “not connected yet” notice instead of made-up data. Point it at a working action to make it useful, or hide it.": "عند النقر عليه يظهر تنبيه واضح «غير متصل بعد» بدلاً من بيانات مختلقة. اربطه بإجراء يعمل ليصبح مفيداً، أو أخفِه.", "Close (Esc)": "إغلاق (Esc)", "Close Menu Studio": "إغلاق استوديو القوائم", "Close all windows": "إغلاق كل النوافذ", "DELETE": "حذف", "DELETE MENU": "حذف القائمة", "DELETE SECTION": "حذف القسم", "DISCARD": "تجاهل", "Default": "الافتراضي", "Delete profile": "حذف الملف", "Depth by order window": "نافذة العمق حسب الأوامر", "Depth by price window": "نافذة العمق حسب السعر", "Detail quote window": "نافذة عرض السعر التفصيلي", "Time and Sales window": "نافذة سجل الصفقات", "Describe the menu you want": "صف القائمة التي تريدها", "Describe the menu you want, in English or Arabic… e.g. “Create a Research menu with News, Corporate actions and Scanner”": "صف القائمة التي تريدها بالعربية أو الإنجليزية… مثال: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات والماسح»", "Design your own main menu and sub menus · saved for you on this computer · the menu bar above updates live": "صمّم قائمتك الرئيسية وقوائمك الفرعية · تُحفظ لك على هذا الجهاز · شريط القوائم في الأعلى يتحدث مباشرة", "EXPORT .JSON": "تصدير JSON.", "IMPORT .JSON": "استيراد JSON.", "Edit this menu's name": "تعديل اسم هذه القائمة", "Empty section · drop an item here or add one": "قسم فارغ · أسقط عنصراً هنا أو أضف عنصراً", "Export your menu as a .json file to keep a backup or give it to a colleague. Importing replaces your current menu; Undo brings it back.": "صدّر قائمتك كملف ‎.json‎ للاحتفاظ بنسخة احتياطية أو مشاركتها مع زميل. الاستيراد يستبدل قائمتك الحالية، ويمكن استعادتها بالتراجع.", "Export… XLSX · CSV · JSON · PDF": "تصدير… XLSX · CSV · JSON · PDF", "Focus mode": "وضع التركيز", "Full Smart Ticker menu": "قائمة Smart Ticker الكاملة", "Go back to the Smart Ticker default menu": "العودة إلى القائمة الافتراضية", "Grid view": "عرض الجدول", "HIDE": "إخفاء", "HIDE FROM MENU BAR": "إخفاء من شريط القوائم", "HIDE FROM MY MENU": "إخفاء من قائمتي", "HIDE SECTION": "إخفاء القسم", "SHOW": "إظهار", "SHOW ON MENU BAR": "إظهار في شريط القوائم", "SHOW SECTION": "إظهار القسم", "Heat map view": "عرض الخريطة الحرارية", "Hide everything not connected yet": "إخفاء كل ما هو غير متصل بعد", "Hide from the menu": "إخفاء من القائمة", "Hide from the menu bar": "إخفاء من شريط القوائم", "Show in the menu": "إظهار في القائمة", "Show on the menu bar": "إظهار في شريط القوائم", "Hide or show this section": "إخفاء أو إظهار هذا القسم", "Highlight rules": "قواعد التمييز", "Interface": "الواجهة", "KEYBOARD SHORTCUT": "اختصار لوحة المفاتيح", "Keyboard shortcut": "اختصار لوحة المفاتيح", "Large (L)": "كبير (L)", "Medium (M)": "متوسط (M)", "Small (S)": "صغير (S)", "Live from Excel workbook…": "مباشر من ملف Excel…", "MENU": "قائمة", "MENU BAR": "شريط القوائم", "MENU ITEM": "عنصر قائمة", "MENU · BUILT-IN TRADING PANEL": "قائمة · لوحة التداول المدمجة", "MY MENU PROFILES": "ملفات قوائمي", "Market Watch columns": "أعمدة مراقبة السوق", "Market Watch layouts": "تخطيطات مراقبة السوق", "Market Watch look & space": "مظهر ومساحة مراقبة السوق", "Market, Trade, Quote, Tools and Settings with working items": "السوق والتداول والأسعار والأدوات والإعدادات مع العناصر العاملة فقط", "Menu Studio": "استوديو القوائم", "Menu Studio…": "استوديو القوائم…", "Menu Studio: design your own menus (Ctrl+Shift+M)": "استوديو القوائم: صمّم قوائمك بنفسك (Ctrl+Shift+M)", "Menu reset to the Smart Ticker default": "أُعيدت القائمة إلى الوضع الافتراضي", "Minimal": "مختصرة", "Move left": "تحريك لليسار", "Move right": "تحريك لليمين", "Move section down": "تحريك القسم لأسفل", "Move section up": "تحريك القسم لأعلى", "Move up": "تحريك لأعلى", "Move down": "تحريك لأسفل", "NAME · ARABIC": "الاسم · بالعربية", "NAME · ENGLISH": "الاسم · بالإنجليزية", "NOT CONNECTED YET": "غير متصل بعد", "Name in Arabic": "الاسم بالعربية", "Name in English": "الاسم بالإنجليزية", "New menu": "قائمة جديدة", "New section": "قسم جديد", "New item": "عنصر جديد", "New sub item": "عنصر فرعي جديد", "No saved profiles yet. Save your current menu to switch between set-ups in one click.": "لا توجد ملفات محفوظة بعد. احفظ قائمتك الحالية لتتنقل بين الإعدادات بنقرة واحدة.", "Not connected yet": "غير متصل بعد", "Open a web link": "فتح رابط ويب", "PRESS KEYS…": "اضغط المفاتيح…", "PROFILES & TEMPLATES": "الملفات والقوالب", "PROPOSAL · Offline assistant": "المقترح · المساعد دون اتصال", "PROPOSAL": "المقترح", "Offline assistant": "المساعد دون اتصال", "Profile name": "اسم الملف", "Profile name, e.g. Morning session": "اسم الملف، مثل: جلسة الصباح", "Put it in the sub-menu of the item above": "ضعه في القائمة الفرعية للعنصر الذي فوقه", "SECTION": "قسم", "SHARE OR BACK UP": "مشاركة أو نسخ احتياطي", "START FROM A TEMPLATE": "ابدأ من قالب", "Show My Watch": "عرض قائمتي", "Show all symbols": "عرض كل الرموز", "Switch English / Arabic": "التبديل بين الإنجليزية والعربية", "Switch bright / dark theme": "التبديل بين المظهر الفاتح والداكن", "THINKING…": "جارٍ التفكير…", "Take it out of the sub-menu": "إخراجه من القائمة الفرعية", "This function is not connected to a data source in this version of Smart Ticker, so nothing is shown rather than made-up numbers. It will work once its DirectFN feed is linked. You can hide it, or point the menu item at something that works, in Menu Studio.": "هذه الوظيفة غير مربوطة بمصدر بيانات في هذا الإصدار من Smart Ticker، لذلك لا يُعرض شيء بدلاً من أرقام مختلقة. ستعمل عند ربط خدمة بيانات DirectFN الخاصة بها. يمكنك إخفاؤها، أو ربط عنصر القائمة بوظيفة تعمل، من استوديو القوائم.", "This is the built-in trading panel (BUY / SELL, account figures, live/paper mode and {0}+ order functions). You can rename it, give it an Alt letter, move it on the menu bar or hide it. Its contents stay fixed so order entry always works the same way.": "هذه لوحة التداول المدمجة (شراء / بيع، أرقام الحساب، الوضع الحقيقي/التجريبي وأكثر من {0} وظيفة للأوامر). يمكنك إعادة تسميتها أو تحديد حرف Alt لها أو نقلها في شريط القوائم أو إخفاؤها. يبقى محتواها ثابتاً لتعمل عملية إدخال الأوامر دائماً بالطريقة نفسها.", "Theoretical auctions": "المزادات النظرية", "Trading layout (restore windows)": "تخطيط التداول (استعادة النوافذ)", "Try it": "جرّبه", "View size L": "حجم العرض L", "View size M": "حجم العرض M", "View size S": "حجم العرض S", "WHAT IT DOES": "ماذا يفعل", "WORKING": "يعمل", "Working": "يعمل", "Watch lists": "قوائم المراقبة", "Working only": "العاملة فقط", "click a row to edit · drag rows between sections and onto menus at the left": "انقر على سطر لتعديله · اسحب الأسطر بين الأقسام أو إلى القوائم في الجانب", "drag to reorder": "اسحب لإعادة الترتيب", "e.g. Ctrl+Shift+S": "مثال: Ctrl+Shift+S", "{0} change applied to your menu": "تم تطبيق {0} تغيير على قائمتك", "{0} menu items are marked “not connected” · they show a ○ in the menus.": "{0} عنصراً معلّمة «غير متصل» · تظهر بعلامة ○ في القوائم.", "{0} menus · {1} items · {2} working · {3} not connected": "{0} قوائم · {1} عنصر · {2} يعمل · {3} غير متصل", "← OUT OF SUB-MENU": "← خارج القائمة الفرعية", "→ INTO SUB-MENU": "→ إلى قائمة فرعية", "↶ UNDO": "↶ تراجع", "↷ REDO": "↷ إعادة", "⌨ RECORD": "⌨ تسجيل", "▶ TRY IT": "▶ جرّبه", "○ NOT CONNECTED": "○ غير متصل", "○ NOT CONNECTED YET": "○ غير متصل بعد", "● WORKING": "● يعمل", "✎ MENU STUDIO": "✎ استوديو القوائم", "✎ OPEN MENU STUDIO": "✎ فتح استوديو القوائم", "✦ AI MENU BUILDER": "✦ منشئ القوائم بالذكاء الاصطناعي", "RESET TO DEFAULT": "إعادة الضبط إلى الافتراضي", "SAVE CURRENT": "حفظ الحالي", "APPLY": "تطبيق", "Orders": "الأوامر", "Order list": "قائمة الأوامر", "Executed trades": "الصفقات المنفذة", "Buying power": "القوة الشرائية", "Workspace {0}": "مساحة العمل {0}", "Hidden from your menu · Menu Studio can show it again": "أُخفي من قائمتك · يمكن إظهاره من استوديو القوائم", "Right-click menu": "قائمة الزر الأيمن", "Deleted · Undo is in Menu Studio (Ctrl+Z there)": "تم الحذف · التراجع متاح في استوديو القوائم", "Menu layout imported": "تم استيراد تخطيط القوائم", "That file is not a Smart Ticker menu layout": "هذا الملف ليس تخطيط قوائم لـ Smart Ticker", "This item has no web link yet. Add one in Menu Studio.": "لا يوجد رابط لهذا العنصر بعد. أضفه من استوديو القوائم.", "WEB LINK": "رابط الويب", "Web link": "رابط ويب", "Menu Studio · design your own menus": "استوديو القوائم", "Screens": "الشاشات", "Markets": "الأسواق", "Excel & export": "Excel والتصدير", "Display": "العرض", "Not connected": "غير متصل", "Customize Market Watch": "تخصيص مراقبة السوق", "Ask PRO AI": "اسأل PRO AI", "Print": "طباعة", "The offline assistant did not understand that. Try: “Create a Research menu with News, Corporate actions and Scanner”, “Hide everything not connected”, “Move Reports to Market”, “Give Scanner the shortcut Ctrl+Shift+S”, “Put Tools first”.": "لم يفهم المساعد دون اتصال الطلب. جرّب: «أنشئ قائمة الأبحاث تضم الأخبار وإجراءات الشركات»، «Hide everything not connected»، «Move Reports to Market»، «Give Scanner the shortcut Ctrl+Shift+S»، «Put Tools first». (يفهم Claude أي صياغة عند توفره.)", "Theme": "المظهر", "Row density": "كثافة الصفوف", "Research": "الأبحاث", "Panel hidden": "تم إخفاء اللوحة", "Panels menu brings it back": "يمكن إعادتها من قائمة اللوحات", "View": "العرض", "View saved": "تم حفظ العرض", "Layout reset": "تمت إعادة ضبط التخطيط", "My view": "عرضي", "Focus panel": "إبراز اللوحة", "Show panel": "إظهار اللوحة", "Hide panel": "إخفاء اللوحة", "Holdings exported · STS_portfolio_holdings.csv": "تم تصدير الأسهم المملوكة · STS_portfolio_holdings.csv", "Download blocked in this view": "التنزيل محظور في هذا العرض", "commands": "أوامر", "{0} commands": "{0} أمر", "run": "تنفيذ", "close": "إغلاق", "done": "منجز", "{0} / {1} done": "{0} / {1} منجز", "Values in SAR · drag panel headers to arrange ·": "القيم بالريال · اسحب عناوين اللوحات لترتيبها ·", "for every command": "لكل الأوامر", "Technical indicators": "المؤشرات الفنية", "ƒx formulas": "معادلات ƒx", "daily bars, SAMPLE history ending {0}-Oct-{1}": "شموع يومية، بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "1-minute bars, prototype feed": "شموع دقيقة، بيانات النموذج الأولي", "Write once in PRO Script or build visually": "اكتب مرة واحدة بلغة PRO Script أو ابنِ مرئياً", "live preview and backtest on {0}": "معاينة مباشرة واختبار تاريخي على {0}", "translate to {0} platforms": "ترجمة إلى {0} منصات", "Demo portfolio {0}-{1}": "محفظة تجريبية {0}-{1}", "prices TDWL {0}-Oct-{1} {2}": "أسعار تداول {0}-أكتوبر-{1} {2}", "quantities and costs are demo values": "الكميات والتكاليف قيم تجريبية", "Runs on {0}": "يعمل على {0}", "TDWL as you type": "تداول أثناء الكتابة", "Daily bars": "شموع يومية", "SAMPLE history ending {0}-Oct-{1}": "بيانات تاريخية تجريبية حتى {0}-أكتوبر-{1}", "Stress test ALRAJHI −{0}%": "اختبار ضغط الراجحي −{0}%", "Stress test BJAZ −{0}%": "اختبار ضغط الجزيرة −{0}%", "Stress test SNB −{0}%": "اختبار ضغط الأهلي −{0}%", "Stress test MAADEN −{0}%": "اختبار ضغط معادن −{0}%", "Stress test ALINMA −{0}%": "اختبار ضغط الإنماء −{0}%", "Stress test TADAWUL GROUP −{0}%": "اختبار ضغط مجموعة تداول −{0}%", "Stress test ASTRA INDUSTRIAL −{0}%": "اختبار ضغط أسترا الصناعية −{0}%", "Stress test MEPCO −{0}%": "اختبار ضغط ميبكو −{0}%", "✦ Ask PRO AI about": "✦ اسأل PRO AI عن", "Spread —": "الفارق —", "Spread {0} · {1}%": "الفارق {0} · {1}%", "Market Time & Sales": "سجل صفقات السوق", "US Market": "السوق الأمريكية", "{0} bought at the offer · {1} sold at the bid": "{0} شراء عند العرض · {1} بيع عند الطلب", "{0} advancing · {1} declining": "{0} مرتفعة · {1} منخفضة", "Advancing, declining and unchanged symbols": "الرموز المرتفعة والمنخفضة والثابتة", "Breadth": "اتساع السوق", "Breadth (advancing / declining)": "اتساع السوق (مرتفعة / منخفضة)", "Cards": "بطاقات", "Cards (clear, two lines)": "بطاقات (واضحة، سطران)", "Cash flow (net cash, cash map)": "التدفق النقدي (صافي السيولة، خريطة السيولة)", "Cash map = value bought at the offer as % of turnover · net cash = cash in minus cash out, as % of turnover": "خريطة السيولة = قيمة الشراء عند العرض كنسبة من القيمة · صافي السيولة = السيولة الداخلة ناقص الخارجة كنسبة من القيمة", "Charts & scans": "الرسوم والمسح", "Choose what the panel shows": "اختر ما تعرضه اللوحة", "Classic PRO 12 (full)": "PRO 12 الكلاسيكية (كاملة)", "Compact line": "سطر مختصر", "Compact line (one row)": "سطر مختصر (صف واحد)", "Customize Market Watch…": "تخصيص مراقبة السوق…", "Hide TASI panel": "إخفاء لوحة تاسي", "Hide the TASI panel (View › TASI index panel, or Alt+I, shows it again)": "إخفاء لوحة تاسي (العرض › لوحة مؤشر تاسي، أو Alt+I، لإظهارها مجدداً)", "Highlight rules…": "قواعد التمييز…", "Lists & rules": "القوائم والقواعد", "Live market": "السوق المباشر", "Main market index": "مؤشر السوق الرئيسية", "Map {0}": "الخريطة {0}", "Market analysis": "تحليل السوق", "Menu reset to the simple Smart Ticker default": "تمت إعادة القائمة إلى الوضع البسيط الافتراضي لـ Smart Ticker", "NOMUC index": "مؤشر نمو", "NOMUC · Snapshot {0}-Oct-{1} {2}": "NOMUC · لقطة {0}-أكتوبر-{1} {2}", "TASI · Snapshot {0}-Oct-{1} {2}": "TASI · لقطة {0}-أكتوبر-{1} {2}", "Net {0}": "الصافي {0}", "Nomu-Parallel index": "مؤشر نمو الموازي", "Prev close {0}": "الإغلاق السابق {0}", "Remove TASI line": "إزالة سطر تاسي", "Remove this line too (View › TASI index panel shows the panel again)": "إزالة هذا السطر أيضاً (العرض › لوحة مؤشر تاسي يعيد اللوحة)", "Saved layouts…": "التخطيطات المحفوظة…", "Screen": "الشاشة", "Show": "عرض", "Show / hide TASI index panel": "إظهار / إخفاء لوحة مؤشر تاسي", "Show / hide the TASI index panel (Alt+I)": "إظهار / إخفاء لوحة مؤشر تاسي (Alt+I)", "Show the TASI index panel (Alt+I)": "إظهار لوحة مؤشر تاسي (Alt+I)", "Simple (default)": "بسيطة (افتراضية)", "Six clear menus: Market, Trade, Quote, Analyze, Tools, View · only working items": "ست قوائم واضحة: السوق، تداول، الأسعار، تحليل، الأدوات، العرض · العناصر العاملة فقط", "Slim TASI line when the panel is hidden": "سطر تاسي رفيع عند إخفاء اللوحة", "Snapshot {0}-Oct-{1} {2} · whole market": "لقطة {0}-أكتوبر-{1} {2} · السوق كاملة", "TASI index": "مؤشر تاسي", "TASI index panel": "لوحة مؤشر تاسي", "TASI line removed · View › TASI index panel shows the panel again": "تمت إزالة سطر تاسي · العرض › لوحة مؤشر تاسي لإظهار اللوحة", "TASI panel hidden · View › TASI index panel (Alt+I) shows it again": "تم إخفاء لوحة تاسي · العرض › لوحة مؤشر تاسي (Alt+I) لإظهارها", "TASI panel settings": "إعدادات لوحة تاسي", "The full PRO 12 style menu, including items not connected yet": "قائمة PRO 12 الكاملة، بما فيها العناصر غير المتصلة بعد", "Trading layout": "تخطيط التداول", "Turnover {0} SAR · volume {1} · trades {2}": "القيمة {0} ريال · الكمية {1} · الصفقات {2}", "Turnover, volume, trades": "القيمة، الكمية، الصفقات", "Watch lists…": "قوائم المراقبة…", "YTD {0}": "منذ بداية العام {0}", "Trades": "الصفقات", "▸ TASI": "▸ تاسي", "✦ AI market summary": "✦ ملخص السوق بالذكاء الاصطناعي", "✦ Ask PRO AI": "✦ اسأل PRO AI", "Pro Scanner": "الماسح المتقدم", "Volume": "الكمية", "Turnover": "القيمة", "Cash flow": "التدفق النقدي", "· Trades": "· الصفقات", "(nothing yet)": "(لا شيء بعد)", "1 · Sign in": "1 · تسجيل الدخول", "2 · Real-time data": "2 · البيانات اللحظية", "3 · Backlog (history)": "3 · البيانات التاريخية", "Authentication": "المصادقة", "Authentication path": "مسار المصادقة", "Authentication · real-time data · backlog (history) — live prices for every screen": "المصادقة · البيانات اللحظية · البيانات التاريخية — أسعار مباشرة لكل الشاشات", "Backlog data": "البيانات التاريخية", "Backlog path": "مسار البيانات التاريخية", "Backlog query": "استعلام البيانات التاريخية", "Backlog query · {symbol} {exchange} {token}": "استعلام البيانات التاريخية · {symbol} {exchange} {token}", "Basic header": "ترويسة Basic", "Close DFN API": "إغلاق واجهة DFN", "Connect": "اتصال", "Connect first": "اتصل أولاً", "Copy raw response (token masked)": "نسخ الاستجابة الخام (الرمز المميز مخفي)", "Custom list": "قائمة مخصصة", "Custom symbols": "رموز مخصصة", "DFN CLIENT API": "واجهة DFN البرمجية للعملاء", "DFN Client API": "واجهة DFN البرمجية", "DFN Client API (live data)": "واجهة DFN البرمجية (بيانات مباشرة)", "DFN Client API: connect live data": "واجهة DFN البرمجية: ربط البيانات المباشرة", "DFN Client API…": "واجهة DFN البرمجية…", "Diagnostics": "التشخيص", "Endpoints": "نقاط الاتصال", "Fields not used": "حقول غير مستخدمة", "Fields used": "الحقول المستخدمة", "Form fields": "حقول نموذج", "History is loaded per symbol and kept for Pro Chart and the scanner.": "تُحمَّل البيانات التاريخية لكل رمز وتُحفظ للرسم البياني المتقدم والماسح.", "JSON body": "محتوى JSON", "Last request": "آخر طلب", "Last update": "آخر تحديث", "Live data & export": "البيانات المباشرة والتصدير", "Load history for {0}": "تحميل البيانات التاريخية لـ {0}", "Login field name": "اسم حقل الدخول", "Login name": "اسم الدخول", "Market Watch symbols": "رموز مراقبة السوق", "Password field name": "اسم حقل كلمة المرور", "Prices from the API replace the sample data in Market Watch, TASI panel, windows, Pro Scanner, Portfolio and Reports — the same way as the Excel link.": "تحل أسعار الواجهة البرمجية محل بيانات العينة في مراقبة السوق ولوحة تاسي والنوافذ والماسح الاحترافي والمحفظة والتقارير — بالطريقة نفسها لربط Excel.", "Real-time data": "البيانات اللحظية", "Real-time method": "طريقة الطلب اللحظي", "Real-time path": "مسار البيانات اللحظية", "Real-time query": "الاستعلام اللحظي", "Real-time query · {symbols} {exchange} {token}": "الاستعلام اللحظي · {symbols} {exchange} {token}", "Remember the login name on this computer (the password is never saved)": "تذكّر اسم الدخول على هذا الجهاز (لا تُحفظ كلمة المرور أبداً)", "Request format": "صيغة الطلب", "Requested": "المطلوبة", "Requests": "الطلبات", "Server": "الخادم", "Sign-in sends": "يرسل تسجيل الدخول", "Symbols received": "الرموز المستلمة", "Token header": "ترويسة الرمز المميز", "Token prefix": "بادئة الرمز المميز", "Update every": "التحديث كل", "The password goes only to https://dfnclient-api.directfn.sa/auth. The session token is kept in memory and is lost when the app closes.": "تُرسل كلمة المرور فقط إلى https://dfnclient-api.directfn.sa/auth. يُحفظ رمز الجلسة في الذاكرة ويُفقد عند إغلاق التطبيق.", "adjust to the DirectFN API specification": "عدّلها حسب مواصفات واجهة DirectFN", "↺ Reset to defaults": "↺ استعادة الإعدادات الافتراضية", "○ Not connected": "○ غير متصل", "○ Type the login name and password first": "○ اكتب اسم الدخول وكلمة المرور أولاً", "↻ Refresh now": "↻ تحديث الآن", "Disconnect": "قطع الاتصال", "Saudi · TDWL {0}": "السعودية · TDWL {0}", "US · USD {0}": "أمريكا · دولار {0}", "All {0}": "الكل {0}", "Saudi market · TDWL": "السوق السعودية · TDWL", "US market · USD": "السوق الأمريكية · دولار", "Saudi + US": "السعودية + أمريكا", "○ NO LIVE FEED": "○ لا توجد بيانات مباشرة", "● DFN API": "● واجهة DFN", "● EXCEL FEED": "● بيانات Excel", "❚❚ PAUSED · DFN API": "❚❚ متوقف · واجهة DFN", "❚❚ PAUSED · EXCEL FEED": "❚❚ متوقف · بيانات Excel", "Value SAR": "القيمة ريال", "Value USD": "القيمة دولار", "Value SAR*": "القيمة ريال*", "Market Time & Sales shows real trades only. Connect the DFN Client API (Tools › DFN Client API…) or link your PRO 12 Excel workbook (Tools › Live from Excel workbook…) to start.": "يعرض سجل صفقات السوق الصفقات الحقيقية فقط. اربط واجهة DFN البرمجية (الأدوات › واجهة DFN البرمجية…) أو مصنف Excel من PRO 12 (الأدوات › بيانات مباشرة من مصنف Excel…) للبدء.", "No US trades yet — add US symbols to the DFN Client API list or to your Excel workbook. Prints appear as their volume changes.": "لا توجد صفقات أمريكية بعد — أضف رموزاً أمريكية إلى قائمة واجهة DFN أو إلى مصنف Excel. تظهر الصفقات عند تغير كمياتها.", "Waiting for the first trades — a print appears each time a symbol's volume changes between two updates.": "بانتظار أولى الصفقات — تظهر صفقة كلما تغيرت كمية الرمز بين تحديثين.", "No live feed connected · real trades only, nothing is simulated.": "لا يوجد اتصال ببيانات مباشرة · صفقات حقيقية فقط، دون أي محاكاة.", "From the DFN Client API: each print is the volume added between two updates, at the new last price.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد.", "From the DFN Client API: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من واجهة DFN البرمجية: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "From your Excel / DFN feed: each print is the volume added between two updates, at the new last price · * US values converted to SAR at {0}.": "من بيانات Excel / DFN: كل صفقة هي الكمية المضافة بين تحديثين، بآخر سعر جديد · * القيم الأمريكية محوّلة إلى ريال بسعر {0}.", "Prints derived from DFN Client API updates": "صفقات مستخلصة من تحديثات واجهة DFN", "Prints derived from Excel feed updates": "صفقات مستخلصة من تحديثات بيانات Excel", "LIVE DEPTH FROM YOUR FEED · {0} LEVELS": "عمق مباشر من بياناتك · {0} مستويات", "Also request US market symbols": "طلب رموز السوق الأمريكية أيضاً", "US symbols (IBM.NYSE for another exchange)": "الرموز الأمريكية (IBM.NYSE لسوق آخر)", "US exchange code": "رمز السوق الأمريكية", "No live trades to export yet": "لا توجد صفقات مباشرة للتصدير بعد"};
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
    const st = this.state || {};
    try { if (window.__pro13profileTab) { const t = window.__pro13profileTab; window.__pro13profileTab = null; setTimeout(() => this.setState({ tab: t }), 0); } } catch (e) { /* canvas */ }
    const theme = st.theme || 'bright'; const tab = st.tab || 'account';
    const set = (p) => this.setState(p);
    const num = (n, d) => Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
    const chip = (on) => ({ bg: on ? 'var(--acc)' : 'var(--bg)', ink: on ? 'var(--onacc)' : 'var(--ink2)', bd: on ? 'var(--acc)' : 'var(--line3)' });
    if (!this.__probe) { this.__probe = true; try { const w = window; if (w.claude && typeof w.claude.use === 'function') { w.claude.use('sample').then((s) => { this.__s = s || null; this.setState({ aiReady: !!s }); }).catch(() => { this.__s = null; this.setState({ aiReady: false }); }); } else { setTimeout(() => this.setState({ aiReady: false }), 0); } } catch (e) { setTimeout(() => this.setState({ aiReady: false }), 0); } }

    // ---------------- account & subscription ----------------
    // days left counted from today's date in Riyadh (was a fixed 15-Oct-2026, so it always said 77)
    const ry = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000);
    const today = new Date(Date.UTC(ry.getFullYear(), ry.getMonth(), ry.getDate())); const exp = new Date('2026-12-31T00:00:00Z');
    const daysLeft = Math.max(0, Math.round((exp - today) / 864e5));
    const usage = [['Market Watch', 41.5], ['Pro Chart', 18.2], ['Floating windows', 9.6], ['Formula builder', 6.1], ['✦ Ask AI', 5.4], ['Portfolio', 4.8], ['Export & Excel', 2.2]];
    const uMax = Math.max(...usage.map((u) => u[1]));
    const plans = [['monthly', 'Monthly', 299, 1, 'Billed every month'], ['annual', 'Annual', 2990, 12, 'Billed once a year'], ['annualpro', 'Annual + Real-time Pro data', 4490, 12, 'Adds full depth & market-wide T&S']];
    const plan = plans.find((p) => p[0] === st.plan) || plans[1];
    const saving = 1 - 2990 / (299 * 12);
    const newExp = new Date(exp.getTime()); newExp.setUTCMonth(newExp.getUTCMonth() + plan[3]);
    const fmtD = (d) => d.toISOString().slice(0, 10).split('-').reverse().join('-');
    const aiAdvice = 'You used Smart Ticker on 19 of the last 22 trading days, mostly Market Watch and Pro Chart. ' + (st.plan === 'monthly' ? 'At that usage the Annual plan costs ' + Math.round(saving * 100) + '% less than 12 monthly payments.' : 'Annual is the better fit: it saves ' + Math.round(saving * 100) + '% vs paying monthly.') + ' Your heavy use of Time & Sales and depth windows suggests the Real-time Pro data add-on if you trade intraday. Renewal opens ' + Math.max(0, daysLeft - 30) + ' days from now; auto-renew is ' + (st.autoRenew ? 'on' : 'off') + '.';
    const invoices = [['INV-2025-1218', '18-12-2025', 'Annual · PRO 12', '2,990.00', 'Paid'], ['INV-2024-1220', '20-12-2024', 'Annual · PRO 12', '2,790.00', 'Paid'], ['INV-2024-0605', '05-06-2024', 'Add-on · US markets (6 months)', '450.00', 'Paid']];

    // ---------------- games ----------------
    const game = st.game || 'pool';
    if (tab === 'relax' && game === 'pool') { setTimeout(() => this.poolLoop(), 0); }
    const pool = {
      down: (e) => { const P = this.__pool; if (!P || P.moving || P.balls[0].in) { return; } P.aim = this.poolPt(e); },
      move: (e) => { const P = this.__pool; if (P && P.aim) { P.aim = this.poolPt(e); } },
      up: () => {
        const P = this.__pool; if (!P || !P.aim) { return; }
        const cue = P.balls[0]; const dx = cue.x - P.aim.x; const dy = cue.y - P.aim.y; const d = Math.min(130, Math.hypot(dx, dy));
        P.aim = null; if (d < 6) { return; }
        const a = Math.atan2(dy, dx); const sp = (d / 130) * 15;
        cue.vx = Math.cos(a) * sp; cue.vy = Math.sin(a) * sp; P.moving = true;
        this.setState({ poolShots: ((this.state || {}).poolShots || 0) + 1, poolMsg: 'Rolling…' });
      },
      reset: () => { this.poolReset(); this.setState({ poolScore: 0, poolShots: 0, poolFouls: 0, poolMsg: 'New rack. Drag back from the white ball, release to shoot' }); }
    };
    const ttt = st.ttt || Array(9).fill(null); const tw = this.tttWin(ttt);
    const tttCells = ttt.map((v, i) => ({
      v: v || '', ink: v === 'X' ? 'var(--acc)' : 'var(--ai)', bg: tw && tw.line.indexOf(i) >= 0 ? 'var(--sel)' : 'var(--bg)',
      pick: () => {
        const b = ((this.state || {}).ttt || Array(9).fill(null)).slice(); if (b[i] || this.tttWin(b)) { return; }
        b[i] = 'X'; let r = this.tttWin(b); const patch = {};
        if (!r) { const empties = b.map((x, k) => (x ? -1 : k)).filter((k) => k >= 0); const mv = (st.tttLevel === 'easy' && Math.random() < 0.5) ? empties[Math.floor(Math.random() * empties.length)] : this.tttBest(b); b[mv] = 'O'; r = this.tttWin(b); }
        patch.ttt = b;
        if (r) { if (r.w === 'X') { patch.tttW = (st.tttW || 0) + 1; patch.tttMsg = 'You win!'; } else if (r.w === 'O') { patch.tttL = (st.tttL || 0) + 1; patch.tttMsg = 'AI wins this one. New game?'; } else { patch.tttD = (st.tttD || 0) + 1; patch.tttMsg = 'Draw — the AI plays perfectly on Hard.'; } } else { patch.tttMsg = 'Your move'; }
        this.setState(patch);
      }
    }));
    // breathing (box 4-4-4-4)
    if (st.brOn && !this.__brT) { const tick = () => { if (!(this.state || {}).brOn) { this.__brT = null; return; } this.setState({ brT: ((this.state || {}).brT || 0) + 1 }); this.__brT = setTimeout(tick, 1000); }; this.__brT = setTimeout(tick, 1000); }
    const brPhase = ['Breathe in', 'Hold', 'Breathe out', 'Hold'][Math.floor((st.brT || 0) / 4) % 4]; const brSec = 4 - ((st.brT || 0) % 4);
    const brScale = brPhase === 'Breathe in' ? 0.6 + ((st.brT || 0) % 4) * 0.13 : brPhase === 'Breathe out' ? 1 - ((st.brT || 0) % 4) * 0.13 : brPhase === 'Hold' && Math.floor((st.brT || 0) / 4) % 4 === 1 ? 1 : 0.6;

    // ---------------- diet ----------------
    const calc = this.dietCalc(st);
    const offlinePlan = this.dietPlan(st, calc);
    const plan2 = st.diet && st.diet.key === [st.age, st.sex, st.height, st.weight, st.activity, st.goal, st.pref, st.meals].join('|') ? st.diet.meals : offlinePlan;
    const tot = plan2.reduce((t, m) => ({ k: t.k + m.kcal, p: t.p + m.items.reduce((s, x) => s + (x.p || 0), 0), c: t.c + m.items.reduce((s, x) => s + (x.c || 0), 0), f: t.f + m.items.reduce((s, x) => s + (x.fat || 0), 0) }), { k: 0, p: 0, c: 0, f: 0 });
    const macroK = tot.p * 4 + tot.c * 4 + tot.f * 9 || 1;
    const fieldNum = (k, mn, mx) => (e) => { const v = parseFloat(e.target.value); if (!isNaN(v)) { set({ [k]: Math.max(mn, Math.min(mx, v)), diet: null }); } };
    const genAI = () => {
      const s = this.__s; const key = [st.age, st.sex, st.height, st.weight, st.activity, st.goal, st.pref, st.meals].join('|');
      if (!s) { set({ dietSeed: (st.dietSeed || 1) + 1, diet: null, dietVia: 'offline' }); this.flash('New plan generated (offline AI)'); return; }
      set({ dietBusy: true });
      const prompt = ['Create a one-day meal plan for a Saudi user, as light entertainment inside a trading app (not medical advice). Use foods common in Saudi Arabia / the Gulf.',
        'Profile: age ' + st.age + ', ' + (st.sex === 'f' ? 'female' : 'male') + ', height ' + st.height + ' cm, weight ' + st.weight + ' kg, activity ' + st.activity + ', goal ' + st.goal + ', diet ' + (st.pref === 'veg' ? 'vegetarian' : 'no restriction') + ', ' + st.meals + ' meals.',
        'Daily target ' + calc.target + ' kcal, protein about ' + calc.protein + ' g. Never go below ' + (st.sex === 'f' ? 1200 : 1500) + ' kcal.',
        'Reply only JSON: {"meals":[{"meal":"Breakfast","time":"07:30","title":"short","items":[{"food":"name","g":120,"kcal":200,"p":10,"c":20,"fat":5}]}],"tips":["short tip"]}'].join('\n');
      s.json(this.__i18nPrompt(prompt), { cache: false }).then((r) => {
        const meals = ((r && r.meals) || []).map((m) => ({ meal: String(m.meal || ''), time: String(m.time || ''), title: String(m.title || ''), items: (m.items || []).map((x) => ({ food: String(x.food || ''), g: +x.g || 0, kcal: +x.kcal || 0, p: +x.p || 0, c: +x.c || 0, fat: +x.fat || 0 })), kcal: (m.items || []).reduce((t, x) => t + (+x.kcal || 0), 0) }));
        if (!meals.length) { throw new Error('empty'); }
        this.setState({ dietBusy: false, diet: { key: key, meals: meals, tips: ((r && r.tips) || []).map(String).slice(0, 4) }, dietVia: 'claude' });
      }).catch(() => { this.setState({ dietBusy: false, dietSeed: (st.dietSeed || 1) + 1, diet: null, dietVia: 'offline' }); this.flash('Claude unavailable — offline plan generated'); });
    };
    const tips = (st.diet && st.diet.tips && st.diet.tips.length) ? st.diet.tips : [
      'Drink about ' + calc.water + ' L of water a day — keep a bottle next to your trading screen.',
      st.goal === 'lose' ? 'A 500 kcal daily deficit is a steady pace (around 0.5 kg a week).' : st.goal === 'gain' ? 'Add the extra calories mostly from protein and whole grains.' : 'Keep portions steady; adjust if your weight drifts over a few weeks.',
      'Stand up and stretch during the closing auction (15:00–15:10) — 10 minutes away from the screen helps focus.',
      'Avoid heavy meals right before the market opens at 10:00; a light breakfast keeps you alert.'
    ];

    const tabs = [['account', 'ACCOUNT'], ['sub', 'SUBSCRIPTION & RENEWAL'], ['relax', '✦ RELAX ZONE'], ['diet', '✦ AI DIET PLANNER']].map((t) => ({ label: t[1], ink: tab === t[0] ? 'var(--acc)' : 'var(--mute)', line: tab === t[0] ? 'var(--acc)' : 'transparent', bg: tab === t[0] ? 'var(--sel)' : 'transparent', pick: () => set({ tab: t[0] }) }));
    const goto = (v) => { try { if (window.PRO13 && window.PRO13.has(v)) { window.PRO13.mount(v); return; } } catch (e) { /* canvas */ } this.flash('Open the Market Watch board on the canvas'); };

    return {
      themeClass: (theme === 'dark' ? 't-dark' : 't-bright') + ' pro',
      themes: [['bright', 'BRIGHT'], ['dark', 'DARK']].map((t) => ({ label: t[1], bg: theme === t[0] ? 'var(--acc)' : 'var(--bg)', ink: theme === t[0] ? 'var(--onacc)' : 'var(--ink2)', pick: () => set({ theme: t[0] }) })),
      tabs: tabs, isAcc: tab === 'account', isSub: tab === 'sub', isRelax: tab === 'relax', isDiet: tab === 'diet',
      aiBadge: st.aiReady ? '✦ Claude' : '✦ Offline AI', daysLeft: String(daysLeft), daysInk: daysLeft <= 30 ? 'var(--dn)' : daysLeft <= 90 ? '#E08A00' : 'var(--up)', daysW: Math.min(100, (daysLeft / 365) * 100).toFixed(1) + '%',
      me: (window.STS && window.STS.user) ? window.STS.user.info() : { name: 'Guest', full: 'Guest', login: '', ini: 'G' },
      accRows: (() => { const me = (window.STS && window.STS.user) ? window.STS.user.info() : { full: 'Guest', login: '' }; return [['Full name', me.full], ['Username', me.login || '—'], ['Customer ID', me.id || '—'], ['Account type', me.type || '—'], ['Broker', me.broker || '—'], ['Language', 'English / العربية'], ['Time zone', (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local time'; } catch (e) { return 'Local time'; } })()]]; })().map((r) => ({ l: r[0], v: r[1] })),
      entRows: [['TDWL · Main market', 'Real-time · Level 2', true], ['NOMU · Parallel market', 'Real-time', true], ['Sukuk & Bonds', 'Real-time', true], ['Saudi derivatives', 'Delayed 15 min', false], ['DFM / ADX / Boursa Kuwait', 'Not subscribed', false], ['US markets', 'Expired 05-12-2024', false]].map((r) => ({ l: r[0], v: r[1], ink: r[2] ? 'var(--up)' : 'var(--mute)', dot: r[2] ? 'var(--up)' : 'var(--line3)' })),
      secRows: [['Password', 'Changed 62 days ago', 'CHANGE'], ['Two-step verification', 'On · SMS to +966 5•• ••• •12', 'MANAGE'], ['Trading PIN', 'Locks after 15 min idle', 'EDIT'], ['Signed-in devices', 'Windows PC (this) · iPhone 15', 'REVIEW'], ['Last login', '15-10-2026 09:41 · Riyadh', '']].map((r) => ({ l: r[0], v: r[1], act: r[2], has: !!r[2], pick: () => this.flash(r[0] + ' — prototype') })),
      usage: usage.map((u) => ({ l: u[0], v: num(u[1], 1) + ' h', w: ((u[1] / uMax) * 100).toFixed(0) + '%' })),
      expiry: '31-12-2026', expiryNote: 'From the PRO 12 status bar: LICENSE TILL 31-DEC-2026',
      plans: plans.map((p) => ({ name: p[1], price: num(p[2], 0), per: p[3] === 1 ? '/ month' : '/ year', note: p[4], save: p[0] === 'annual' ? 'SAVE ' + Math.round(saving * 100) + '%' : p[0] === 'annualpro' ? 'MOST DATA' : '', bd: st.plan === p[0] ? 'var(--acc)' : 'var(--line)', bg: st.plan === p[0] ? 'var(--sel)' : 'var(--bg)', mark: st.plan === p[0] ? '●' : '○', pick: () => set({ plan: p[0] }) })),
      planName: plan[1], newExpiry: fmtD(newExp), planPrice: num(plan[2], 0),
      autoMark: st.autoRenew ? '☑' : '☐', toggleAuto: () => set({ autoRenew: !st.autoRenew }),
      reminds: [7, 14, 30].map((d) => Object.assign({ label: d + ' days before', pick: () => set({ remind: d }) }, chip(st.remind === d))),
      renew: () => this.flash('Prototype — renewal ' + plan[1] + ' SAR ' + num(plan[2], 0) + ' not charged'),
      aiAdvice: aiAdvice, invoices: invoices.map((r) => ({ id: r[0], d: r[1], what: r[2], amt: r[3], st: r[4] })),
      games: [['pool', 'Billiards'], ['ttt', 'Tic-tac-toe vs AI'], ['breath', '1-minute breathing']].map((g) => Object.assign({ label: g[1], pick: () => set({ game: g[0], brOn: false }) }, chip(game === g[0]))),
      isPool: game === 'pool', isTtt: game === 'ttt', isBreath: game === 'breath',
      pool: pool, poolScore: String(st.poolScore || 0), poolShots: String(st.poolShots || 0), poolFouls: String(st.poolFouls || 0), poolMsg: st.poolMsg || '',
      tttCells: tttCells, tttMsg: st.tttMsg, tttScore: 'You ' + (st.tttW || 0) + ' · AI ' + (st.tttL || 0) + ' · Draws ' + (st.tttD || 0),
      tttNew: () => set({ ttt: Array(9).fill(null), tttMsg: 'Your move — you are X' }),
      tttLevels: [['easy', 'EASY'], ['hard', 'HARD']].map((l) => Object.assign({ label: l[1], pick: () => set({ tttLevel: l[0] }) }, chip(st.tttLevel === l[0]))),
      brPhase: st.brOn ? brPhase : 'Ready', brSec: st.brOn ? String(brSec) : '4', brSize: Math.round((st.brOn ? brScale : 0.6) * 200) + 'px', brCycles: 'Cycle ' + (Math.floor((st.brT || 0) / 16) + 1) + ' of 4',
      brToggle: () => set({ brOn: !st.brOn, brT: st.brOn ? st.brT : 0 }), brLabel: st.brOn ? 'STOP' : 'START', brDone: (st.brT || 0) >= 64,
      age: String(st.age), height: String(st.height), weight: String(st.weight),
      onAge: fieldNum('age', 16, 90), onHeight: fieldNum('height', 130, 220), onWeight: fieldNum('weight', 35, 250),
      sexes: [['m', 'Male'], ['f', 'Female']].map((s) => Object.assign({ label: s[1], pick: () => set({ sex: s[0], diet: null }) }, chip(st.sex === s[0]))),
      acts: [['sedentary', 'Desk only'], ['light', 'Light'], ['moderate', 'Moderate'], ['active', 'Very active']].map((s) => Object.assign({ label: s[1], pick: () => set({ activity: s[0], diet: null }) }, chip(st.activity === s[0]))),
      goals: [['lose', 'Lose weight'], ['keep', 'Maintain'], ['gain', 'Gain muscle']].map((s) => Object.assign({ label: s[1], pick: () => set({ goal: s[0], diet: null }) }, chip(st.goal === s[0]))),
      prefs: [['any', 'No restriction'], ['veg', 'Vegetarian']].map((s) => Object.assign({ label: s[1], pick: () => set({ pref: s[0], diet: null }) }, chip(st.pref === s[0]))),
      mealsOpts: [3, 4].map((n) => Object.assign({ label: n + ' meals', pick: () => set({ meals: n, diet: null }) }, chip(st.meals === n))),
      bmi: num(calc.bmi, 1), bmiCat: calc.cat[0], bmiInk: calc.cat[1], bmiPos: Math.min(100, Math.max(0, ((calc.bmi - 15) / 25) * 100)).toFixed(1) + '%',
      healthy: calc.lo + '–' + calc.hi + ' kg', bmr: num(calc.bmr, 0), tdee: num(calc.tdee, 0), target: num(calc.target, 0), water: num(calc.water, 1) + ' L', protein: calc.protein + ' g',
      floorNote: calc.floored ? 'Target raised to the safe minimum of ' + (st.sex === 'f' ? 1200 : 1500) + ' kcal.' : '',
      dietMeals: plan2.map((m) => ({ meal: m.meal, time: m.time, title: m.title, kcal: num(m.kcal, 0), items: m.items.map((x) => ({ food: x.food, g: x.g + ' g', kcal: num(x.kcal, 0) })) })),
      totK: num(tot.k, 0), totP: num(tot.p, 0) + ' g', totC: num(tot.c, 0) + ' g', totF: num(tot.f, 0) + ' g',
      pW: ((tot.p * 4) / macroK * 100).toFixed(1) + '%', cW: ((tot.c * 4) / macroK * 100).toFixed(1) + '%', fW: ((tot.f * 9) / macroK * 100).toFixed(1) + '%',
      dietVia: st.diet ? '✦ Claude plan' : (st.dietVia === 'offline' || !st.aiReady ? 'Offline AI plan' : 'Starter plan'), genAI: genAI, dietBusy: !!st.dietBusy,
      shuffle: () => set({ dietSeed: (st.dietSeed || 1) + 1, diet: null }), tips: tips.map((t) => ({ t: t })),
      openWatch: () => goto('watch'), logout: () => this.flash('Prototype — log out'),
      toastOn: !!st.toast, toastText: st.toast ? st.toast.text : ''
    };
  }
}


return Component;
})() };
