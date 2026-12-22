/* Dagsplan — start: setting up a family (other devices join with the link from the parent's Settings), the PIN pad, and which screen this tab shows.
   The address says the screen: #child (the child's screen) or #parent; #child?k=CODE joins a family from a link. */
'use strict';
const App = (() => {
  let cur = null;
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const put = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} };
  const route = () => { const [r, q] = location.hash.slice(1).split('?'); return { r: r || '', q: new URLSearchParams(q || '') }; };
  // which parent this device's parent screen is open for: 'mom' or 'dad'
  const whoAmI = code => sessionStorage.getItem('dp-who-' + code) || get('dp-who-' + code) || '';
  const parentOk = code => (get('dp-parent-' + code) === '1' || sessionStorage.getItem('dp-parent-' + code) === '1') && !!whoAmI(code);
  // the child's own lock: its PIN (or the parent's) opens the child's screen until the app is closed
  const childOk = code => parentOk(code) || sessionStorage.getItem('dp-child-' + code) === '1';

  // a few activities and lists to start from, in the chosen language (the parent changes or deletes them)
  function examples() {
    const d = today(), L = { morning: rid(), bag: rid(), swim: rid() };
    const items = a => a.map(([e, t]) => ({ id: rid(6), emoji: e, text: T(t) }));
    const lists = {
      [L.morning]: { title: T('Morning routine'), emoji: '☀️', items: items([['🪥', 'Brush your teeth'], ['👕', 'Get dressed'], ['🥣', 'Eat breakfast'], ['💊', 'Take your medicine']]) },
      [L.bag]: { title: T('School bag'), emoji: '🎒', items: items([['📚', 'Books'], ['✏️', 'Pencil case'], ['🥪', 'Packed lunch'], ['💻', 'Laptop'], ['🥤', 'Water bottle']]) },
      [L.swim]: { title: T('Swimming bag'), emoji: '🏊', items: items([['🩱', 'Swimsuit'], ['🥽', 'Goggles'], ['🧴', 'Shampoo'], ['🧺', 'Towel']]) },
    };
    const A = (title, emoji, cat, start, end, rep, days, more) => ({ title: T(title), emoji, cat, date: d, start, end, repeat: rep, days, remind: 'sound', before: 0, stars: 1, ...more });
    const acts = {};
    for (const a of [
      A('Get up', '☀️', 'home', '07:00', '07:20', 'daily', undefined, { list: L.morning }),
      A('Breakfast', '🥣', 'home', '07:20', '07:40', 'daily'),
      A('Pack the school bag', '🎒', 'school', '07:40', '07:50', 'weekly', '12345', { list: L.bag, note: T('Check the list before you go') }),
      A('School', '🏫', 'school', '08:15', '14:00', 'weekly', '12345', { remind: 'silent', before: 10 }),
      A('Homework', '📚', 'school', '15:30', '16:15', 'weekly', '1234', { stars: 2 }),
      A('Swimming', '🏊', 'training', '17:00', '18:00', 'weekly', '3', { list: L.swim, before: 30 }),
      A('Dinner', '🍽️', 'family', '18:30', '19:00', 'daily'),
      A('Screen off', '📺', 'home', '20:30', '', 'daily', undefined, { stars: 1 }),
      A('Bedtime', '😴', 'home', '21:15', '', 'daily', undefined, { remind: 'sound', before: 15 }),
    ]) { if (!a.days) delete a.days; if (!a.end) delete a.end; acts[rid()] = a; }
    return { acts, lists };
  }

  /* ---- installing: on a phone or tablet the first screen offers the app, before the password or a new plan. Android's
     browsers give an install question to open; an iPhone has none, so the steps are shown. Pages opened inside another app
     (Instagram, Facebook …) cannot install: they are sent to Chrome or Safari. ---- */
  const UA = navigator.userAgent;
  const iOS = /iPhone|iPad|iPod/.test(UA) || (/Macintosh/.test(UA) && navigator.maxTouchPoints > 1), android = /Android/.test(UA);
  const inApp = /FBAN|FBAV|FB_IAB|Instagram|Line\/|; wv\)/.test(UA) || (iOS && !/Safari\//.test(UA));
  const installed = () => matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const isNew = () => route().r === 'new' || new URLSearchParams(location.search).get('ny') === '1';
  let ask = null, done = false;
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; if (setup.step === 'install') setup('install'); });
  addEventListener('appinstalled', () => { ask = null; done = true; if (setup.step === 'install') setup('install'); });
  const offerInstall = () => (iOS || android) && !installed() && !sessionStorage.getItem('dp-noinst');
  const pageUrl = () => location.origin + location.pathname + (isNew() ? '#new' : '');
  function installHtml() {
    const copy = `<button class="btn ghost" data-su="copyurl">📋 ${T('Copy the address')}</button>`;
    const steps = a => `<ol class="inst">${a.map(x => `<li>${x}</li>`).join('')}</ol>`;
    let h = `<h2>📲 ${T('Install the app')}</h2>`;
    if (done) return h + `<p class="ok-box">✓ ${T('Installed! Open Dagsplan from its icon on your Home screen.')}</p>`;
    if (iOS && inApp) h += `<p class="warn">${T('The app cannot be installed from here. Copy the address and open it in Safari.')}</p>` + copy;
    else if (iOS) h += (/CriOS|FxiOS|EdgiOS/.test(UA) ? '' : `<p class="muted">${T('On an iPhone it takes three taps:')}</p>`)
      + steps([`${T('Tap the Share button')} <svg class="ios-share" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3m0 0L8 7m4-4 4 4M7 11H5v10h14V11h-2"/></svg> ${T('(in Safari it may be under ⋯)')}`, `${T('Choose “Add to Home Screen”')} ＋`, T('Tap “Add”, then open Dagsplan from its icon')])
      + `<p class="muted small">${T('No “Add to Home Screen”? Copy the address and open it in Safari.')}</p>` + copy;
    else if (inApp) h += `<p class="warn">${T('The app cannot be installed from here. Open the page in Chrome.')}</p><a class="btn big" href="intent://${location.host}${location.pathname}${isNew() ? '?ny=1' : ''}#Intent;scheme=https;package=com.android.chrome;end">${T('Open in Chrome')}</a>` + copy;
    else if (ask) h += `<button class="btn big" data-su="install">⬇️ ${T('Install the app')}</button>`;
    else h += steps([T('Tap ⋮ at the top of the browser'), T('Choose “Add to Home screen” or “Install app”'), T('Open Dagsplan from its icon')])
      + `<p class="muted small">${T('Not in the menu? Copy the address and open it in Chrome.')}</p>` + copy;
    return h + `<button class="link" data-su="noinst">${T('Continue without installing')}</button>`;
  }

  function langRow() { return `<div class="langs">${Object.entries(LANGS).map(([k, v]) => `<button data-lang="${k}" class="${k === LANG ? 'on' : ''}">${v}</button>`).join('')}</div>`; }
  function setup(step = 'start', err = '') {
    document.body.dataset.role = 'setup';
    const app = $('#app'); app.className = 'setup';
    let h = `<div class="su"><div class="logo">🗓️</div><h1>Dagsplan</h1><p class="muted">${T('A visual day plan with reminders, for the child’s screen and the parent’s phone.')}</p>${langRow()}`;
    // only the family password opens Dagsplan on a new device; a new plan is made at the address #new
    if (step === 'install') h += installHtml();
    else if (step === 'start') h += `<label>🔑 ${T('Family password')}<input id="su-pw" type="password" autocomplete="current-password" autocapitalize="off"></label>`
      + `<button class="btn big" data-su="pw">${T('Open')}</button><p class="muted small">${T('Ask a parent for the family password.')}</p>`;
    else if (step === 'device') h += `<p>${T('Who uses this device?')}</p><button class="btn big" data-su="asChild">👧 ${T('The child')}</button><button class="btn big ghost" data-su="asParent">👨‍👩‍👧 ${T('A parent')}</button>`;
    else if (step === 'kid') h += `<p>${T('Which child uses this device?')}</p>` + (setup.kids || []).map(k => `<button class="btn big" data-su="kid" data-kid="${esc(k.id)}">👧 ${esc(k.name || T('the child'))}</button>`).join('');
    else if (step === 'new') h += `<label>🔑 ${T('Family password (at least 6 letters; opens Dagsplan on a new device)')}<input id="su-gpw" type="password" autocomplete="new-password" autocapitalize="off"></label>`
      + `<label>${T('The child’s name')}<input id="su-name" maxlength="30" autocomplete="off"></label>`
      + `<label>${T('Mother’s name')}<input id="su-mom" maxlength="30" autocomplete="off"></label>`
      + `<label>${T('Mother’s PIN (4 digits; opens the parent screen)')}<input id="su-pin" inputmode="numeric" maxlength="8" autocomplete="off"></label>`
      + `<label>${T('Father’s name (optional)')}<input id="su-dad" maxlength="30" autocomplete="off"></label>`
      + `<label>${T('Father’s PIN (optional, 4 digits; opens the parent screen)')}<input id="su-pin2" inputmode="numeric" maxlength="8" autocomplete="off"></label>`
      + `<label>${T('Child PIN (optional, 4 digits; opens the child’s screen)')}<input id="su-cpin" inputmode="numeric" maxlength="8" autocomplete="off"></label>`
      + `<label>${T('This phone belongs to')}<select id="su-me"><option value="mom">👩 ${T('Mother')}</option><option value="dad">👨 ${T('Father')}</option></select></label>`
      + `<label class="chk"><input type="checkbox" id="su-ex" checked> ${T('Start with examples (morning, school, swimming)')}</label>`
      + `<button class="btn big" data-su="create">${T('Make the plan')}</button><button class="link" data-su="tostart">${T('I already have a family password')}</button>`;
    if (err) h += `<p class="warn">${esc(err)}</p>`;
    if (!Store.cloud) h += `<p class="muted small">${T('Local mode: the plan is kept in this browser only. Add the Firebase settings to sync between devices (see README).')}</p>`;
    app.innerHTML = h + '</div>';
    setup.step = step;
  }
  // the setup page can itself be at #parent or #child, where setting the same hash fires no hashchange
  const go = h => { if (location.hash === h) show(); else location.hash = h; };
  async function onSetup(b) {
    const s = b.dataset.su;
    if (s === 'install') { const e = ask; ask = null; if (e) { e.prompt(); try { await e.userChoice; } catch (x) {} } setup('install'); return; }
    if (s === 'noinst') { sessionStorage.setItem('dp-noinst', '1'); show(); return; }
    if (s === 'tostart') { setup('start'); return; }
    if (s === 'copyurl') { try { await navigator.clipboard.writeText(pageUrl()); toast(T('Copied')); } catch (x) { prompt(T('Copy the address'), pageUrl()); } return; }
    if (s === 'pw') {
      const pw = $('#su-pw').value; if (!pw.trim()) return;
      b.disabled = true;
      let code = null; try { code = await Store.gate(await gateHash(pw)); } catch (e) { setup('start', T('No connection — try again')); return; }
      if (!code) { setup('start', T('Wrong family password')); return; }
      put('dp-code', code); Store.open(code); setup('device'); return;
    }
    if (s === 'asChild') {
      // with several children: which one this device is for
      let set = Store.data.settings; if (!set) try { set = await Store.fetchSettings(Store.code); } catch (e) {}
      const kids = kidsOf(set);
      if (kids.length > 1) { setup.kids = kids; setup('kid'); return; }
      put('dp-kid', 'child'); put('dp-home', 'child'); go('#child'); return;
    }
    if (s === 'kid') { put('dp-kid', b.dataset.kid); put('dp-home', 'child'); go('#child'); return; }
    if (s === 'asParent') { put('dp-home', 'parent'); go('#parent'); return; }
    if (s === 'create') {
      const name = $('#su-name').value.trim(), pin = $('#su-pin').value.trim(), pin2 = $('#su-pin2').value.trim(), cpin = $('#su-cpin').value.trim(), gpw = $('#su-gpw').value;
      // keeps what was typed when the form is shown again with a message
      const again = msg => { const keep = ['#su-gpw', '#su-name', '#su-mom', '#su-dad'].map(i => [i, $(i).value]); setup('new', msg); keep.forEach(([i, v]) => { $(i).value = v; }); };
      if (gpw.trim().length < 6) { again(T('The family password must have at least 6 letters')); return; }
      if (!name) { again(T('Write the child’s name')); return; }
      const me = $('#su-me').value === 'dad' && pin2 ? 'dad' : 'mom';
      const bad = pinsBad(pin, pin2, cpin) || (pin ? '' : T('The PIN must be 4–8 digits'));
      if (bad) { again(bad); return; }
      const code = rid(12), ex = $('#su-ex').checked, gh = await gateHash(gpw);
      b.disabled = true;
      try { if ((await Store.gate(gh)) || !(await Store.setGate(gh, code))) { again(T('This family password is taken — choose another')); return; } }
      catch (e) { again(T('No connection — try again')); return; }
      put('dp-code', code); put('dp-parent-' + code, '1'); put('dp-who-' + code, me); put('dp-home', 'parent');
      Store.open(code);
      const set = { child: name, pin: await pinHash(code, pin), goal: 20, created: Date.now(), gate: gh };
      const mom = $('#su-mom').value.trim(), dad = $('#su-dad').value.trim();
      if (mom) set.mom = mom;
      if (dad) set.dad = dad;
      if (pin2) set.pin2 = await pinHash(code, pin2);
      if (cpin) set.cpin = await pinHash(code, cpin);
      Store.set('settings', set);
      if (ex) { const e = examples(); Store.set('acts', e.acts); Store.set('lists', e.lists); }
      go('#parent');
    }
  }

  // the PINs typed (empty = not set): each 4–8 digits and all different; the message, or '' when they are fine
  function pinsBad(...pins) {
    pins = pins.filter(Boolean);
    if (pins.some(p => !/^\d{4,8}$/.test(p))) return T('The PIN must be 4–8 digits');
    return new Set(pins).size < pins.length ? T('The PINs must all be different') : '';
  }
  // the parents' PIN hashes: the mother's (pin) and the father's (pin2); either opens the parent screen
  const parentPins = s => [s && s.pin, s && s.pin2].filter(Boolean);

  // a family member's name ('mom', 'dad', or a child: 'child' or a further child's id), or the word for them when no name was given
  const nameOf = (w, s = Store.data.settings || {}) => !w ? '' : w === 'mom' ? (s.mom || T('Mother')) : w === 'dad' ? (s.dad || T('Father')) : ((kidsOf(s).find(k => k.id === w) || {}).name || T('the child'));
  // the child this device's child screen is for (Settings → This device; the first child when not chosen)
  const kidOf = s => { const k = get('dp-kid'); return kidsOf(s).some(x => x.id === k) ? k : 'child'; };

  /* ---- the PIN pad (resolves true when the right PIN is typed). For the parent screen it first asks who you are (when
     both parents have a PIN), then takes only that parent's PIN. For the child's lock (kind 'child') it takes the child's
     PIN or a parent's; a parent's PIN opens both screens. ---- */
  function askPin(code = Store.code, kind = 'parent', set = Store.data.settings) {
    const s = set || {}, hashOf = { mom: s.pin, dad: s.pin2, child: s.cpin };
    const parents = ['mom', 'dad'].filter(w => hashOf[w]);
    let who = kind === 'child' ? 'child' : parents.length === 1 ? parents[0] : '';
    return new Promise(done => {
      if (kind === 'child' ? !s.cpin : !parents.length) { done(true); return; }
      const p = document.createElement('div'); p.className = 'pinpad'; let v = '';
      const draw = (bad) => {
        if (!who) { p.innerHTML = `<div class="pp-in"><h2>${T('Who are you?')}</h2><div class="pp-who">${parents.map(w => `<button data-who="${w}">${w === 'mom' ? '👩' : '👨'} ${esc(nameOf(w, s))}</button>`).join('')}</div><button class="link" data-k="✕">${T('Cancel')}</button></div>`; return; }
        p.innerHTML = `<div class="pp-in${bad ? ' bad' : ''}"><h2>${esc(T('PIN for {0}', nameOf(who, s)))}</h2><div class="pp-dots">${'●'.repeat(v.length) || '&nbsp;'}</div><div class="pp-keys">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '✕', 0, '⌫'].map(k => `<button data-k="${k}">${k}</button>`).join('')}</div><button class="link" data-k="ok">${T('OK')}</button></div>`;
      };
      const finish = r => { p.remove(); done(r); };
      // a parent's PIN opens the parent screen for that parent until the app is closed (or the child's screen is opened)
      const unlockAs = w => { if (w === 'child') sessionStorage.setItem('dp-child-' + code, '1'); else { sessionStorage.setItem('dp-parent-' + code, '1'); sessionStorage.setItem('dp-who-' + code, w); } };
      p.addEventListener('click', async e => {
        const b = e.target.closest('button'); if (!b) return; const k = b.dataset.k;
        if (b.dataset.who) { who = b.dataset.who; draw(); return; }
        if (k === '✕') return finish(false);
        if (k === '⌫') { v = v.slice(0, -1); draw(); return; }
        if (k !== 'ok') { if (v.length < 8) v += k; draw(); }
        if (v.length >= 4) {
          const h = await pinHash(code, v);
          // the child's lock also opens with either parent's PIN
          const w = h === hashOf[who] ? who : kind === 'child' ? parents.find(x => hashOf[x] === h) : '';
          if (w) { unlockAs(w); return finish(true); }
        }
        if (k === 'ok' || v.length >= 8) { v = ''; draw(true); }
      });
      draw(); document.body.appendChild(p);
    });
  }

  // the child's screen while its PIN has not been typed
  function locked() {
    document.body.dataset.role = 'setup';
    const app = $('#app'); app.className = 'setup';
    app.innerHTML = `<div class="su"><div class="logo">🔒</div><h1>${T('The child’s screen is locked')}</h1><button class="btn big" id="unlock">${T('Unlock')}</button></div>`;
    $('#unlock').onclick = show;
  }
  async function show() {
    const { r, q } = route();
    const k = (q.get('k') || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    if (k && k !== get('dp-code')) { put('dp-code', k); location.replace('#' + (r || 'child')); location.reload(); return; }
    const code = get('dp-code');
    if (cur) { cur.stop(); cur = null; }
    if (!code) { setup(offerInstall() ? 'install' : isNew() ? 'new' : 'start'); return; }
    if (Store.code !== code) Store.open(code);
    if (r === 'parent') {
      if (!parentOk(code)) {
        // the PIN from the database when this device has not got the plan yet
        let s = Store.data.settings; if (!parentPins(s).length) try { s = await Store.fetchSettings(code); } catch (e) {}
        if (!(await askPin(code, 'parent', s))) { location.hash = '#child'; return; }
      }
      put('dp-role', 'parent'); cur = Parent;
    } else if (r === 'child') {
      if (!childOk(code)) {
        let s = Store.data.settings; if (!s) try { s = await Store.fetchSettings(code); } catch (e) {}
        // this device's child: its own PIN (settings as that child sees them)
        if (s) s = kidView({ settings: s }, kidOf(s)).settings;
        if (s && s.cpin && !(await askPin(code, 'child', s))) { locked(); return; }
      }
      // the child's screen locks the parent's: back to the parent screen only with a parent's name and PIN
      sessionStorage.setItem('dp-child-' + code, '1');
      for (const k of ['dp-parent-', 'dp-who-']) { sessionStorage.removeItem(k + code); put(k + code, null); }
      put('dp-role', 'child'); cur = Child;
    }
    // the bare address opens the screen chosen for this device (Settings → This device), else the last one shown
    else { location.replace('#' + (get('dp-home') || get('dp-role') || 'child')); return; }
    cur.start();
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.lang) { setLang(b.dataset.lang); setup(setup.step); return; }
    if (b.dataset.su) onSetup(b);
  });
  return {
    askPin, pinsBad, nameOf,
    // the parent whose parent screen this is ('mom' or 'dad'), and their name
    who: () => whoAmI(Store.code),
    // the screen the bare address opens on this device: 'child' or 'parent'
    get home() { return get('dp-home') || get('dp-role') || 'child'; },
    set home(v) { put('dp-home', v); },
    get kid() { return kidOf(Store.data.settings); },
    set kid(v) { put('dp-kid', v); },
    whoName: () => nameOf(whoAmI(Store.code)),
    leave() { const c = get('dp-code'); put('dp-code', null); put('dp-role', null); put('dp-parent-' + c, null); put('dp-who-' + c, null); location.hash = ''; location.reload(); },
    start() {
      setLang(LANG, false);
      // the app moved to another database: a device that belonged to a family in the old one starts afresh (its saved copy of the plan stays)
      if (Store.cloud && get('dp-db') !== FIREBASE.databaseURL) { for (const k of ['dp-code', 'dp-role', 'dp-home', 'dp-kid', 'dp-auth-rt']) put(k, null); put('dp-db', FIREBASE.databaseURL); }
      addEventListener('hashchange', show);
      show();
      if ('serviceWorker' in navigator && location.protocol !== 'file:') navigator.serviceWorker.register('sw.js').catch(() => {});
    },
  };
})();
App.start();
