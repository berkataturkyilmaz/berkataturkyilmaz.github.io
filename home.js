// Home screen: entry, drawing views, lights, sound, and moving between the stair and the project pages
(() => {
  const T = { project: 'tracce', name: 'Tracce Elevate', color: '#ae5224', rgb: [0.682, 0.322, 0.141] };
  const P = { project: 'nuspot', name: '’NU SPOT', color: '#86640f', rgb: [0.6, 0.47, 0.16] };
  const M = { project: 'rimadesio', name: 'Rimadesio', color: '#40456a', rgb: [0.31, 0.335, 0.505] };
  const A = { project: 'aquilonia', name: 'Aquilonia', color: '#2c5f5a', rgb: [0.2, 0.42, 0.39] };
  const S = { project: 'serin', name: 'Serin', color: '#6b7140', rgb: [0.45, 0.475, 0.28] };
  const phone = matchMedia('(max-width:800px)').matches, thumb = n => `img/t/${phone ? 's/' : ''}${n}.webp?3`; // made from thumbs.js by site-araclar/thumbs_ayir.py
  const cards = [
    [T, 'tr-air', 'The raised deck'], [T, 'tr-axo', 'The deck between the ruins'], [T, 'tr-nets', 'Rope seats'], [T, 'tracce-plan', 'Plan'],
    [P, 'nu-hero', 'A parklet on the street'], [P, 'nu-axo3', 'The third configuration'], [P, 'nu-up', 'The upper level'], [P, 'nu-joint', 'The joint'],
    [M, 'st-hero', 'The stand'], [M, 'st-screens', 'Transparent screens'], [M, 'st-stair', 'The stair'], [M, 'st-axo1', 'Axonometric view'], [M, 'ki-front', 'The kiosk'],
    [S, 'se-house', 'A housing unit'], [S, 'se-work', 'Workspace'], [S, 'se-site', 'The whole neighbourhood'], [S, 'se-porch', 'The porch'], [S, 'se-kitchen', 'Kitchen and seating'],
    [A, 'aq-hero', 'The pavilion'], [A, 'aq-axo', 'Seen from above'], [A, 'aq-ramp', 'The exhibition ramp'], [A, 'aq-night', 'The pavilion in the evening']
  ].map(([p, img, caption]) => ({ ...p, img, caption: say(caption), src: thumb(img) }));

  const $ = q => document.querySelector(q), body = document.body;
  const home = $('.home'), canvas = $('.stair'), gate = $('.gate'), tip = $('.tip');
  const here = $('.here'), hereName = $('.here strong'), hereCap = $('.here-caption'), level = $('.metres');
  const soundBtn = $('.sound'), lightBtn = $('.lights'), viewBtns = [...document.querySelectorAll('.views button')];
  const pages = [...document.querySelectorAll('.page')];
  const small = matchMedia('(max-width: 800px), (max-aspect-ratio: 1/1)');
  const follow = () => document.querySelectorAll('.works a').forEach(a => a.classList.toggle('near', a.hash === here.hash)); // the bar follows the stair
  follow();
  let view = 'section', entered = false, leaving = 0, resting = 0, hovered = null, climbed = 0;

  // the same switch in the bar of the project pages
  const pageBox = Object.assign(document.createElement('div'), { className: 'page-sound' }), pageSound = Object.assign(document.createElement('button'), { type: 'button' });
  pageBox.append(pageSound); $('.menu').before(pageBox); pageSound.addEventListener('click', () => setSound(!Sound.on));
  // the volume; touching it while the sound is off turns the sound on
  const volumes = [soundBtn, pageSound].map(b => { const r = document.createElement('input'); Object.assign(r, { type: 'range', className: 'volume', min: 0, max: 100, step: 1, value: Sound.volume }); r.setAttribute('aria-label', say('Volume')); b.after(r); return r; });
  const fill = r => r.style.setProperty('--v', r.value + '%'); volumes.forEach(fill);
  volumes.forEach(r => r.addEventListener('input', () => { Sound.level(+r.value); volumes.forEach(o => { o.value = r.value; fill(o); }); if (!Sound.on && +r.value) setSound(true); }));
  document.querySelectorAll('[data-thumb]').forEach(im => { im.src = thumb(im.dataset.thumb); });
  const laying = $('.laying'), laid = $('.laid');
  const works = Stair.init(canvas, cards, {
    laid(n, all) { laid.textContent = `${n} / ${all}`; laying.style.setProperty('--n', n / all); laying.classList.toggle('done', n >= all); },
    speed(v) { Sound.speed(v); },
    hover(card, x, y, type) {
      if (card && card !== hovered && type !== 'touch') Sound.hover();
      hovered = card;
      const show = card && type !== 'touch';
      tip.classList.toggle('on', !!show);
      if (!show) return;
      tip.textContent = `${card.name}: ${card.caption}`;
      tip.style.setProperty('--c', card.color);
      tip.style.transform = `translate(${Math.min(x + 18, innerWidth - tip.offsetWidth - 12)}px, ${y + 20}px)`;
    },
    open(card) { location.hash = card.project; },
    tread(dir) { Sound.step(dir); if (entered && ++climbed > 8) $('.hint').style.visibility = 'hidden'; },
    card(card, i) {
      here.href = `#${card.project}`; here.style.setProperty('--c', card.color);
      follow();
      hereName.textContent = card.name; hereCap.textContent = card.caption;
      if (entered) { Sound.note(i); Sound.mood(card.project); }
    },
    level(m) { level.textContent = say(`${m < -0.005 ? '−' : m > 0.005 ? '+' : '±'}${Math.abs(m).toFixed(2)} m`); }
  });

  function layout() {
    // the stair makes room for text on the entry screen and in the list
    const aside = !entered || view === 'list';
    if (small.matches) Stair.shift(0, !entered ? 0.42 : 0); else Stair.shift(aside && view !== 'list' ? 0.42 : 0, 0);
  }
  function setView(v) {
    view = v; home.dataset.view = v; tip.classList.remove('on');
    viewBtns.forEach(b => b.setAttribute('aria-pressed', b.dataset.view === v));
    if (works) { Stair.plan(v === 'plan'); layout(); clearTimeout(resting); if (v === 'list') resting = setTimeout(() => Stair.rest(true), 600); else Stair.rest(false); } // once it has faded out
  }
  const wanted = v => { try { return v === undefined ? localStorage.getItem('sound') === '1' : localStorage.setItem('sound', v ? '1' : '0'); } catch { return false; } };
  function setSound(v, keep = true) {
    if (v && !Sound.volume) { Sound.level(60); volumes.forEach(r => { r.value = 60; fill(r); }); } // turned down to nothing last time: "Sound on" has to be heard
    Sound.set(v); if (keep) wanted(v);
    [soundBtn, pageSound].forEach(b => { b.setAttribute('aria-pressed', v); b.textContent = say(v ? 'Sound on' : 'Sound off'); });
  }
  function setLights(v) {
    lightBtn.setAttribute('aria-pressed', v); lightBtn.textContent = say(v ? 'Lights on' : 'Lights off');
    home.classList.toggle('night', !v); body.classList.toggle('unlit', !v && !body.dataset.page); if (works) Stair.dark(!v);
  }
  // the entry screen is for the first visit; after that the stair opens at once
  const visited = v => { try { return v ? localStorage.setItem('visited', '1') : localStorage.getItem('visited'); } catch { return null; } };
  function enter(withSound, quick, first = 'section') {
    if (entered) return;
    visited(true);
    entered = true; gate.classList.add('gone'); home.classList.add('entered'); body.classList.add('in');
    if (withSound) { setSound(true); Sound.view('section'); }
    if (works) { Stair.goTo('tracce'); Stair.spin(false); }
    setView(works ? first : 'list');
    if (quick) { gate.hidden = true; if (works) Stair.settle(true); return; }
    setTimeout(() => { gate.hidden = true; }, 700);
    (view === 'list' ? $('.index a') : here).focus({ preventScroll: true });
  }

  $('[data-enter="sound"]').addEventListener('click', () => enter(true));
  $('[data-enter="quiet"]').addEventListener('click', () => enter(false));
  $('[data-enter="list"]').addEventListener('click', () => enter(false, false, 'list'));
  viewBtns.forEach(b => b.addEventListener('click', () => { if (b.dataset.view !== view) Sound.view(b.dataset.view); setView(b.dataset.view); }));
  soundBtn.addEventListener('click', () => { setSound(!Sound.on); Sound.hello(); });
  lightBtn.addEventListener('click', () => { const v = lightBtn.getAttribute('aria-pressed') !== 'true'; setLights(v); Sound.lights(v); });
  document.querySelectorAll('.index a').forEach(a => ['pointerenter', 'focus'].forEach(t =>
    a.addEventListener(t, () => { if (works) Stair.goTo(a.hash.slice(1)); })));
  small.addEventListener('change', () => { if (works) layout(); });
  addEventListener('keydown', e => { if (e.key === 'Escape' && Menu.open) { e.stopPropagation(); Menu.close(true); } }, true); // the menu lies on top, so it goes first
  addEventListener('keydown', e => {
    if (body.dataset.page) { const d = $('.page:not([hidden]) .detail:not([hidden]) .detail-close'); if (e.key === 'Escape' && d && !$('.viewer').open) d.click(); else if (e.key === 'Escape' && !$('.viewer').open) { note(); location.hash = ''; } return; }
    if (!entered || !works || e.target.type === 'range') return;
    if (['ArrowUp', 'ArrowRight'].includes(e.key)) { e.preventDefault(); Stair.step(1); }
    if (['ArrowDown', 'ArrowLeft'].includes(e.key)) { e.preventDefault(); Stair.step(-1); }
  });

  // the project name that was clicked travels to the title of its page, and back
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, soft = document.startViewTransition && !calm;
  let from = null;
  document.addEventListener('click', e => { const a = e.target.closest('.here,.index a,.next'); from = a ? a.querySelector('strong') : null; }, true);
  function change(update, a, b) {
    if (!soft || document.hidden) return update();
    const pair = a && b && a.textContent === b.textContent && a.checkVisibility({ visibilityProperty: true });
    if (pair) a.style.viewTransitionName = 'title';
    const key = history.state?.k; // a change that has been overtaken by the next one is dropped
    const t = document.startViewTransition(() => { if (a) a.style.viewTransitionName = ''; if (history.state?.k !== key) return; update(); if (pair) b.style.viewTransitionName = 'title'; });
    t.finished.finally(() => { if (b) b.style.viewTransitionName = ''; });
    [t.ready, t.updateCallbackDone].forEach(p => p.catch(() => {}));
  }
  function mark(hash) {
    document.querySelectorAll('.top nav>a,.works a,.apart-links a').forEach(a => { if (a.getAttribute('href') === `#${hash}`) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
  }

  // another language opens at the chapter you are reading
  document.querySelectorAll('.langs a').forEach(a => a.addEventListener('click', () => { const id = body.dataset.page, part = id && Rail.part; a.hash = id ? id + (part ? '/' + part : '') : ''; }));

  // every step in the history keeps its own place: which part of the page was at the top, and how far it had gone.
  // Counted from a part and not from the top, so drawings that load late cannot move it.
  history.scrollRestoration = 'manual';
  const places = (() => { try { return JSON.parse(sessionStorage.getItem('places')) || {}; } catch { return {}; } })();
  let step = null, noted = null, settle = null;
  const partsOf = page => [...page.children, $('footer')];
  function leave() {
    const page = body.dataset.page && $('.page:not([hidden])'); if (!step || !page) return;
    const tops = partsOf(page).map(p => p.getBoundingClientRect().top), i = Math.max(0, tops.findLastIndex(t => t <= 90));
    places[step] = [i, Math.round(tops[i])];
  }
  function putBack([i, y]) {
    const part = partsOf($('.page:not([hidden])'))[i]; if (!part) return;
    settle?.();
    const go = () => scrollTo({ top: scrollY + part.getBoundingClientRect().top - y, behavior: 'instant' }), late = new ResizeObserver(go), stop = () => { late.disconnect(); clearTimeout(timer); ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => removeEventListener(t, stop)); settle = null; };
    const timer = setTimeout(stop, 1500); settle = stop;
    ['wheel', 'touchstart', 'pointerdown', 'keydown'].forEach(t => addEventListener(t, stop, { passive: true })); go(); late.observe($('main'));
  }
  // a link is noted when it is clicked: the browser may scroll before it tells that the address has changed
  const note = () => { leave(); noted = step; setTimeout(() => { noted = null; }, 300); };
  document.addEventListener('click', e => { if (e.target.closest('a[href^="#"]')) note(); }, true);
  const moved = () => { if (!history.state?.k || history.state.k !== step) route(); };
  addEventListener('popstate', e => { if (e.state?.k || noted !== step) leave(); noted = null; moved(); });
  addEventListener('pagehide', () => { leave(); try { sessionStorage.setItem('places', JSON.stringify(Object.fromEntries(Object.entries(places).slice(-60)))); } catch {} });

  // routing: #tracce, #nuspot, #rimadesio, #serin, #aquilonia, #about, #contact, and #tracce/the-idea for a chapter; empty means the stair
  function show(id, part, hash, place) {
    pages.forEach(p => { p.hidden = p.id !== id; });
    body.dataset.page = id; body.classList.remove('unlit'); home.inert = true; mark(hash);
    tip.classList.remove('on');
    if (works) Stair.stop();
    if (cards.some(c => c.project === id)) Sound.mood(id, true);
    document.title = `${document.getElementById(id).dataset.name}, Berk Ata Türkyılmaz`;
    scrollTo({ top: 0, behavior: 'instant' });
    Rail.read();
    dispatchEvent(new Event('resize'));
    if (place) putBack(place); else if (part) Rail.to(part);
  }
  function route(first) {
    const [hash, sub] = location.hash.slice(1).split('/'), id = hash === 'contact' ? 'about' : hash, part = hash === 'contact' ? 'contact' : sub;
    clearTimeout(leaving); settle?.(); Menu.close();
    if (!history.state?.k) history.replaceState({ ...history.state, k: Date.now().toString(36) + Math.random().toString(36).slice(2, 6) }, '');
    step = history.state.k; const place = places[step];
    const old = $('.page:not([hidden])'), name = body.dataset.page && old ? old.querySelector('h2') : null;
    if (pages.some(p => p.id === id)) {
      if (!entered) enter(false, first === true);
      if (body.dataset.page === id) { mark(hash); if (place) putBack(place); else if (part) Rail.to(part); else scrollTo({ top: 0 }); return; }
      const src = from || (body.dataset.page ? null : hereName), h2 = document.getElementById(id).querySelector('h2'); from = null;
      const go = () => change(() => show(id, part, hash, place), src, h2);
      if (first === true) show(id, part, hash, place);
      else if (body.dataset.page || !works || view === 'list') go();
      else if (calm) { Sound.open(); Sound.speed(0); go(); } // no dive to wait for
      else { Sound.open(); Sound.speed(0); Stair.dive(true); home.classList.add('leaving'); leaving = setTimeout(go, 420); }
    } else {
      if (body.dataset.page) Sound.close();
      const back = () => {
        delete body.dataset.page; pages.forEach(p => { p.hidden = true; });
        body.classList.toggle('unlit', home.classList.contains('night'));
        home.inert = false; home.classList.remove('leaving'); mark(''); Rail.read();
        document.title = say('Berk Ata Türkyılmaz, exhibit and interior designer');
        if (works) { Stair.dive(false); Stair.start(); }
        Sound.mood(here.hash.slice(1), false);
      };
      if (first === true || !name) back(); else change(back, name, hereName);
    }
  }
  addEventListener('hashchange', moved);
  setView('section'); setLights(true); setSound(false, false);
  if (works) { Stair.plan(true); layout(); Stair.settle(); } else body.classList.add('no-stair');
  if (visited()) {
    enter(false, true);
    // someone who had the sound on last time hears it again from the first tap: a browser allows no sound before one
    if (wanted()) {
      const taps = ['touchend', 'click', 'keydown'], again = e => { const own = e.target.closest?.('.sound,.page-sound,.volume'); if (e.key && !['Enter', ' ', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return; taps.forEach(t => document.removeEventListener(t, again, true)); if (!own && !Sound.on) setSound(true); };
      taps.forEach(t => document.addEventListener(t, again, true));
    }
  }
  route(true);
})();
