/* STS 1.7 — the signed-in customer.
 *  - STS.user.info(): the profile name shown in the top bar, the user menu and Profile is the customer's own DFN login
 *    name (and full name / customer id when DFN's sign-in answer carries them). Nothing is hard-coded any more.
 *  - Sign-in screen at start (from the enhanced 1.6.2 build), real "Log out", live Riyadh clock in the Market Watch header.
 * The password goes only to DFN through the app's existing sign-in (__apiLogin); it is never stored here.
 */
(function () {
  'use strict';
  const STS = window.STS; const VW = typeof VIEWS !== 'undefined' ? VIEWS : null; if (!STS || !VW || !VW.watch) { return; }
  STS.i18n.add({
    'Welcome to DirectFN': 'مرحباً بك في DirectFN', 'Sign in with your DirectFN account': 'سجّل الدخول بحساب DirectFN', 'Login name': 'اسم المستخدم', 'Password': 'كلمة المرور',
    'Sign in': 'تسجيل الدخول', 'Signing in…': 'جارٍ تسجيل الدخول…', 'Continue with demo data': 'المتابعة ببيانات تجريبية', 'Guest': 'زائر', 'Not signed in': 'غير مسجل الدخول',
    'Log out': 'تسجيل الخروج', 'Log out of DirectFN?': 'تسجيل الخروج من DirectFN؟', 'Also forget the saved sign-in on this computer': 'احذف أيضاً بيانات الدخول المحفوظة على هذا الجهاز',
    'Signed out': 'تم تسجيل الخروج', 'Sign-in failed. Check your login name and password.': 'تعذر تسجيل الدخول. تحقق من اسم المستخدم وكلمة المرور.',
    'Your password goes only to DirectFN. It is not stored by this screen.': 'تُرسل كلمة المرور إلى DirectFN فقط ولا تحفظها هذه الشاشة.',
    'Signing in with the saved sign-in for {0}…': 'جارٍ الدخول بالبيانات المحفوظة لـ {0}…', 'Save the sign-in on this computer': 'احفظ بيانات الدخول على هذا الجهاز',
  });
  const D = () => window.__STS_DESKTOP || null;
  const desk = () => !!(D() && D().shell !== 'web');
  const api = () => window.__stsApi || {};
  const signedIn = () => !!api().token;
  const watch = () => VW.watch.inst || (VW.watch.inst = new VW.watch.cls());
  const pick = (o, keys) => { for (const k of keys) { if (o && o[k] != null && String(o[k]).trim()) { return String(o[k]).trim(); } } return ''; };

  function riyadhTime() { const d = new Date(Date.now() + (new Date().getTimezoneOffset() + 180) * 60000); return [d.getHours(), d.getMinutes(), d.getSeconds()].map((x) => String(x).padStart(2, '0')).join(':'); }

  STS.user = {
    info() {
      const saved = STS.store.get('sts.user', null) || {};
      const clock = riyadhTime();
      if (!signedIn()) { const g = STS.i18n.t('Guest'); return { name: g, full: g + ' · ' + STS.i18n.t('Not signed in'), login: '', ini: g.charAt(0).toUpperCase(), id: '', type: '', broker: '', signedIn: false, clock }; }
      const a = api().auth || {};
      const login = pick(a, ['USER_NAME', 'LOGIN_NAME', 'LOGIN_ID', 'userName', 'username', 'login']) || saved.login || (String(api().msg || '').match(/Signed in as (\S+)/) || [])[1] || '';
      const first = pick(a, ['FIRST_NAME', 'firstName']); const last = pick(a, ['LAST_NAME', 'lastName']);
      const full = pick(a, ['CUSTOMER_NAME', 'CUST_NAME', 'FULL_NAME', 'NAME', 'DISP_NAME', 'displayName', 'name']) || (first ? (first + ' ' + last).trim() : '') || login;
      return {
        name: login || full || 'DFN user', full: full || login, login, ini: (full || login || '?').trim().charAt(0).toUpperCase(),
        id: pick(a, ['CUST_ID', 'CUSTOMER_ID', 'MUBASHER_NO', 'USER_ID', 'customerId']), type: pick(a, ['ACCOUNT_TYPE', 'USER_TYPE', 'CUST_TYPE']),
        broker: pick(a, ['INST_NAME', 'BROKER', 'BROKER_NAME', 'INSTITUTION']), signedIn: true, clock,
      };
    },
    logout() {
      const box = STS.el('div', {}, [STS.el('div', { class: 'sx-dlg-text', text: STS.i18n.t('Log out of DirectFN?') })]);
      const forget = STS.el('input', { type: 'checkbox' });
      if (desk() && window.__stsVault && window.__stsVault.saved) { box.appendChild(STS.el('label', { class: 'sx-check', style: 'margin-top:10px' }, [forget, STS.el('span', { text: STS.i18n.t('Also forget the saved sign-in on this computer') })])); }
      STS.dialog({ title: STS.i18n.t('Log out'), body: box, width: 420, buttons: [{ label: STS.i18n.t('Cancel') }, { label: STS.i18n.t('Log out'), danger: true, run: () => {
        const w = watch();
        try { w.__apiLogout(); } catch (e) { console.error(e); }
        if (forget.checked && w.__apiVaultPost) { w.__apiVaultPost('/__cred/clear', {}).then(() => w.__apiVault && w.__apiVault()); }
        STS.store.del('sts.user'); STS.emit('signout', {}); repaint(); STS.toast(STS.i18n.t('Signed out'), 'info');
        gate(true);
      } }] });
    },
  };

  // remember who signed in (login name only), repaint the name everywhere
  const P = VW.watch.cls.prototype;
  if (P.__apiLogin && !P.__stsUser) {
    const li = P.__apiLogin;
    P.__apiLogin = function (user, pass) {
      const p = li.apply(this, arguments);
      Promise.resolve(p).then((ok) => { if (ok) { const u = user || (window.__stsVault || {}).user || ''; STS.store.set('sts.user', { login: u, at: Date.now() }); repaint(); const g = document.getElementById('sx-gate'); if (g) { closeGate(); } } }).catch(() => { });
      return p;
    };
    P.__stsUser = 1;
  }
  function repaint() { ['watch', 'profile'].forEach((id) => { const c = VW[id] && VW[id].inst; if (c && STS.view() === id && c.__render) { c.__render(); } }); paintBadge(); }

  // top-bar badge with the customer's login name (visible on every screen)
  let badge = null;
  function paintBadge() {
    if (!badge) { return; }
    const u = STS.user.info(); badge.querySelector('.sx-ub-i').textContent = u.ini; badge.querySelector('.sx-ub-n').textContent = u.name;
    badge.title = u.signedIn ? u.full + (u.login && u.login !== u.full ? ' (' + u.login + ')' : '') : STS.i18n.t('Not signed in');
    badge.classList.toggle('sx-ub-off', !u.signedIn);
  }
  function badgeMenu(ev) {
    const r = ev.currentTarget.getBoundingClientRect(); const u = STS.user.info();
    STS.menu(STS.i18n.rtl() ? r.right : r.left, r.bottom + 2, [{ header: u.full }].concat(u.signedIn ? [
      { label: STS.i18n.t('Profile'), icon: '◉', run: () => STS.open('profile') },
      '-', { label: STS.i18n.t('Log out'), icon: '⎋', danger: true, run: () => STS.user.logout() },
    ] : [{ label: STS.i18n.t('Sign in'), icon: '→', run: () => gate(true) }]));
  }

  // ---------------- sign-in screen ----------------
  let gateEl = null; let gateT = null;
  function closeGate() { if (!gateEl) { return; } const g = gateEl; gateEl = null; clearInterval(gateT); STS.anim.out(g, 'fade', 200).then(() => g.remove()); }
  function gate(force) {
    if (gateEl || (signedIn() && !force)) { return; }
    if (!force && (STS.__noGate || STS.store.get('sts.gate', true) === false)) { return; }   // detached window, or Settings: no sign-in screen
    const T = STS.i18n.t;
    const user = STS.el('input', { class: 'sx-input', autocomplete: 'username', spellcheck: 'false', value: (window.__stsVault || {}).user || (STS.store.get('sts.user', {}) || {}).login || '' });
    const pass = STS.el('input', { class: 'sx-input', type: 'password', autocomplete: 'current-password' });
    const save = STS.el('input', { type: 'checkbox', checked: true });
    const status = STS.el('div', { class: 'sx-gate-st', role: 'status' });
    const btn = STS.el('button', { type: 'submit', class: 'sx-btn sx-primary sx-gate-go', text: T('Sign in') });
    const form = STS.el('form', { class: 'sx-gate-card' }, [
      STS.el('div', { class: 'sx-gate-brand' }, [STS.el('span', { class: 'sx-gate-logo', style: 'padding:0;overflow:hidden;background:none' }, [STS.el('img', { src: (document.querySelector('link[rel=icon]') || {}).href || '', alt: '', style: 'width:100%;height:100%;display:block' })]), STS.el('b', { text: 'SMART TICKER' })]),
      STS.el('h1', { text: T('Welcome to DirectFN') }), STS.el('p', { class: 'sx-muted', text: T('Sign in with your DirectFN account') }),
      STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: T('Login name') }), user]),
      STS.el('label', { class: 'sx-field' }, [STS.el('span', { text: T('Password') }), pass]),
      desk() ? STS.el('label', { class: 'sx-check' }, [save, STS.el('span', { text: T('Save the sign-in on this computer') })]) : null,
      btn, status,
      STS.el('button', { type: 'button', class: 'sx-btn sx-gate-demo', text: T('Continue with demo data'), on: { click: () => { STS.store.set('sts.gate.skip', Date.now()); closeGate(); } } }),
      STS.el('div', { class: 'sx-muted sx-gate-help', text: T('Your password goes only to DirectFN. It is not stored by this screen.') }),
    ]);
    form.addEventListener('submit', (e) => {
      e.preventDefault(); const u = user.value.trim(); const p = pass.value; if (!u || !p) { (u ? pass : user).focus(); return; }
      const w = watch(); btn.disabled = true; btn.textContent = T('Signing in…'); status.className = 'sx-gate-st'; status.textContent = '';
      try { w.setState({ apiSave: save.checked }); } catch (err) { /* ignore */ }
      Promise.resolve(w.__apiLogin(u, p)).then((ok) => {
        pass.value = '';
        if (ok && signedIn()) { closeGate(); return; }
        status.className = 'sx-gate-st sx-err'; status.textContent = (api().msg && api().status === 'err' ? api().msg : '') || T('Sign-in failed. Check your login name and password.');
      }).catch((err) => { pass.value = ''; status.className = 'sx-gate-st sx-err'; status.textContent = String((err && err.message) || T('Sign-in failed. Check your login name and password.')); })
        .then(() => { btn.disabled = false; btn.textContent = T('Sign in'); });
    });
    gateEl = STS.el('div', { id: 'sx-gate', class: 'sx-gate', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'DirectFN sign in' }, [form]);
    STS.layer().appendChild(gateEl); STS.anim.in(form, 'zoom', 240);
    setTimeout(() => { (user.value ? pass : user).focus(); }, 60);
    // the saved sign-in (desktop) connects by itself: the screen closes as soon as the session is on
    gateT = setInterval(() => { if (signedIn()) { closeGate(); } else if (api().status === 'busy' && !btn.disabled) { status.className = 'sx-gate-st'; status.textContent = T('Signing in…'); } }, 400);
  }
  STS.signIn = () => gate(true);

  STS.ready(() => {
    // badge before the theme / language switches
    const lang = document.getElementById('nav-lang');
    badge = STS.el('button', { type: 'button', class: 'sx-userbadge', on: { click: badgeMenu } }, [STS.el('span', { class: 'sx-ub-i' }), STS.el('span', { class: 'sx-ub-n', 'data-noi18n': '1' })]);
    if (lang && lang.parentNode) { lang.parentNode.insertBefore(badge, lang); }
    paintBadge(); STS.on('lang', paintBadge); STS.on('signin', paintBadge); STS.on('signout', paintBadge);
    // desktop: the saved sign-in connects even when Market Watch is not open (all tabs start closed)
    const w = watch();
    if (D() && !window.__stsVaultAsked && w.__apiVault) {
      window.__stsVaultAsked = true;
      setTimeout(() => w.__apiVault((v) => { if (v && v.saved && v.auto && !signedIn()) { w.__apiLogin(v.user, ''); } }), 500);
    }
    setTimeout(() => gate(false), 700);
    // live clock (Riyadh) in the Market Watch header, without re-rendering the screen
    // 2.2: the time flashes on every tick. 2.3: updated right after each second turns (a plain 1 s timer drifted and
    // sometimes skipped a second), and the flash restarts by swapping two animations instead of forcing a page layout
    const clockTick = () => {
      const t = riyadhTime();
      document.querySelectorAll('[data-sts-local-clock]').forEach((el) => {
        if (el.textContent === t) { return; }
        el.textContent = t; el.classList.remove('sts-ck-a', 'sts-ck-b', 'sts-clock-tick');
        // 2.4: element.animate, so a redraw of the header does not cut the flash (a class was taken off by each redraw)
        // 2.5.3: the time no longer flashes solid blue every second; it does only with Settings › Price flash = strong
        if (el.__ck) { try { el.__ck.cancel(); } catch (e) { /* gone */ } el.__ck = null; }
        if (el.animate && STS.flashCfg && STS.flashCfg().mode === 'strong') { try { const cs = getComputedStyle(document.documentElement); const acc = (cs.getPropertyValue('--acc') || '').trim() || '#1a6dff'; const on = (cs.getPropertyValue('--onacc') || '').trim() || '#fff';
          const RMq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          el.__ck = el.animate([{ backgroundColor: acc, color: on, boxShadow: '0 0 8px ' + acc, offset: 0 }, { backgroundColor: acc, color: on, boxShadow: '0 0 8px ' + acc, offset: 0.25 }, { backgroundColor: 'transparent', boxShadow: '0 0 0 transparent' }], { duration: RMq ? 300 : 700, easing: 'ease-out' }); } catch (e) { /* none */ } }
      });
      setTimeout(clockTick, 1010 - (Date.now() % 1000));
    };
    clockTick();
    setInterval(paintBadge, 5000);
  });
})();

