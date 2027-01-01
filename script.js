// The line under the bar is drawn like a dimension line: one tick for each chapter (data-ch), filled as far as you have read.
(() => {
  const rail = document.querySelector('.rail'), top = document.querySelector('.top'), parts = document.querySelector('.menu-parts');
  const calm = matchMedia('(prefers-reduced-motion:reduce)');
  let page = null, list = [], links = [], fill = null, now = 0, at = -1, raf = 0, last = 0, hush = 0;
  const slug = s => s.dataset.slug || s.dataset.ch.toLowerCase().replace(/[^a-z0-9]+/g, '-'); // data-slug: a chapter keeps its address in every language

  function read() {
    page = document.querySelector('.page:not([hidden])');
    const on = document.body.dataset.page;
    list = on && page ? [...page.querySelectorAll('[data-ch]'), document.getElementById('contact')] : [];
    rail.replaceChildren(); links = []; at = -1;
    rail.hidden = parts.hidden = !list.length;
    const ol = parts.querySelector('ol'); ol.replaceChildren();
    if (!list.length) return;
    rail.style.setProperty('--c', page.dataset.color);
    fill = document.createElement('i'); rail.append(fill);
    list.forEach((s, i) => {
      const a = document.createElement('a'), name = document.createElement('span');
      a.href = `#${page.id}/${slug(s)}`; name.textContent = s.dataset.ch; a.append(name);
      const b = a.cloneNode(true), li = document.createElement('li'); li.append(b); ol.append(li);
      [a, b].forEach(l => l.addEventListener('click', e => { e.preventDefault(); window.Menu.close(); go(i); history.replaceState(history.state, '', a.getAttribute('href')); }));
      a.style.left = `${100 * i / (list.length - 1)}%`; a.style.width = `${100 / (list.length - 1)}%`;
      rail.append(a); links.push(a);
    });
    now = where(); tick();
  }
  // how far down the page, in chapters
  function where() {
    const line = innerHeight * .4, max = document.documentElement.scrollHeight - innerHeight;
    if (scrollY >= max - 2 && max > 0) return list.length - 1;
    if (scrollY <= 2) return 0;
    // a short chapter keeps its turn: the next one waits until most of it has gone under the bar
    const y = list.map(s => s.getBoundingClientRect().top), tops = y.map((t, k) => t - (k ? Math.min(line, 100 + .75 * (t - y[k - 1])) : line));
    let i = 0; while (i < tops.length - 1 && tops[i + 1] <= 0) i++;
    if (i === tops.length - 1) return i;
    const from = i ? tops[i] : -scrollY; // the first chapter starts with the page
    return i + Math.min(1, Math.max(0, -from / (tops[i + 1] - from))) * .999;
  }
  function tick(ms = performance.now()) {
    raf = 0; if (!list.length) return;
    const dt = last ? Math.min(.05, Math.max(0, (ms - last) / 1000)) : 1 / 60; last = ms; // by time, so it moves alike on every screen
    const to = where(); now = calm.matches || Math.abs(to - now) < .004 ? to : now + (to - now) * (1 - Math.exp(-dt * 13.4));
    fill.style.transform = `scaleX(${now / (list.length - 1)})`;
    const i = Math.min(list.length - 1, Math.floor(to + .001));
    if (i !== at) {
      const first = at < 0, small = innerWidth <= 660; at = i; // the name stays beside its tick; on a phone it would cover the text, so it only passes by
      links.forEach((a, k) => { if (k === i) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); a.classList.toggle('past', k <= i); a.classList.toggle('told', k === i && !(first && small)); });
      clearTimeout(hush); if (small) hush = setTimeout(() => links.forEach(a => a.classList.remove('told')), 1200);
    }
    if (now !== to) raf = requestAnimationFrame(tick);
  }
  function wake() { if (!raf && list.length) { last = 0; raf = requestAnimationFrame(tick); } }
  function go(i, jump) {
    if (!list[i]) return;
    const how = { behavior: jump || calm.matches ? 'instant' : 'smooth' };
    if (i === 0) return scrollTo({ top: 0, ...how });
    list[i].scrollIntoView(how);
    // pictures that load on the way can push the chapter: settle once the movement ends
    if (!jump) addEventListener('scrollend', () => { if (!list[i]) return; const m = parseFloat(getComputedStyle(list[i]).scrollMarginTop) || 0, d = list[i].getBoundingClientRect().top - m; if (Math.abs(d) > 24 && Math.abs(d) < innerHeight * 1.5) list[i].scrollIntoView({ behavior: 'instant' }); }, { once: true });
  }
  window.Rail = { read, get part() { return list.length && at > 0 ? slug(list[at]) : ''; }, to(part) { const i = list.findIndex(s => slug(s) === part); if (i >= 0) go(i, true); return i >= 0; } };
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', () => { if (list.length) tick(); });

  // phone: the bar gives way while reading down and comes back on the way up
  let lastY = 0;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - lastY) < 6 && scrollY > 0) return;
    top.classList.toggle('away', scrollY > lastY && scrollY > 80); lastY = scrollY;
  }, { passive: true });
  const btn = top.querySelector('.menu');
  const set = v => { top.classList.toggle('open', v); document.body.classList.toggle('menu-open', v); btn.setAttribute('aria-expanded', v); btn.textContent = say(v ? 'Close' : 'Menu'); document.querySelectorAll('main,footer,.rail').forEach(x => { x.inert = v; }); }; // what lies under the menu cannot be reached with the keyboard
  window.Menu = { close(back) { set(false); if (back) btn.focus({ preventScroll: true }); }, get open() { return top.classList.contains('open'); } };
  btn.addEventListener('click', () => set(!window.Menu.open));
  addEventListener('resize', () => { if (window.Menu.open && !btn.offsetParent && !btn.getClientRects().length) set(false); });
  top.querySelectorAll('a').forEach(a => a.addEventListener('click', () => set(false)));
})();

// Turn a model by dragging it. Every model is a ring of pictures, one step apart, drawn on a canvas; the stand has a second ring with its floors lifted.
document.querySelectorAll('.turn').forEach(section => {
  const stage = section.querySelector('.turn-stage'), first = stage.querySelector('img'), lift = section.querySelector('.lift');
  const N = Number(stage.dataset.count), canvas = document.createElement('canvas'), pen = canvas.getContext('2d'), rings = {};
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mod = n => ((n % N) + N) % N;
  let ring = stage.dataset.spin, from = null, mix = 1, pos = 0, speed = 0, held = null, raf = 0, last = 0, shown = '';
  stage.append(canvas);
  function load(name) {
    if (rings[name]) return;
    const small = stage.clientWidth * Math.min(devicePixelRatio, 2) < 900 ? 's/' : '', order = [];
    for (const step of [8, 4, 2, 1]) for (let i = 0; i < N; i += step) if (!order.includes(i)) order.push(i);
    const pics = rings[name] = [];
    let next = 0;
    const more = () => {
      if (next >= order.length) return;
      const i = order[next++], pic = new Image();
      pic.onload = () => { pics[i] = pic; if (name === ring) { draw(); if (mix < 1) run(); } more(); };
      pic.onerror = more;
      pic.src = `img/spin/${name}/${small}${String(i).padStart(2, '0')}.webp?1`;
    };
    for (let k = 0; k < 4; k++) more();
  }
  function pick(name) {
    const pics = rings[name] || [];
    for (let d = 0; d <= N / 2; d++) for (const i of [mod(Math.round(pos) + d), mod(Math.round(pos) - d)]) if (pics[i]) return pics[i];
  }
  function draw() {
    const now = pick(ring), old = from && pick(from);
    if (!now && !old) return;
    const key = [now && now.src, old && old.src, mix].join();
    if (key === shown) return;
    shown = key;
    const size = now || old;
    if (canvas.width !== size.naturalWidth) { canvas.width = size.naturalWidth; canvas.height = size.naturalHeight; }
    pen.clearRect(0, 0, canvas.width, canvas.height);
    if (old && mix < 1) { pen.globalAlpha = now ? 1 - mix : 1; pen.drawImage(old, 0, 0, canvas.width, canvas.height); }
    if (old && now) pen.globalCompositeOperation = 'lighter'; // the two shares add up, so the model never turns see-through
    if (now) { pen.globalAlpha = old ? mix : 1; pen.drawImage(now, 0, 0, canvas.width, canvas.height); }
    pen.globalAlpha = 1; pen.globalCompositeOperation = 'source-over';
    first.style.visibility = 'hidden';
    const deg = Math.round(mod(pos) * 360 / N) % 360;
    stage.setAttribute('aria-valuenow', deg);
    stage.setAttribute('aria-valuetext', say('{n} degrees', { n: deg }));
  }
  function tick(t) {
    const dt = Math.min(50, Math.max(0, t - last)); last = t; // a frame can carry a time from just before the click
    if (held === null && speed) { pos += speed * dt; speed *= Math.exp(-dt / 260); if (Math.abs(speed) < .0015) speed = 0; }
    const ready = mix < 1 && pick(ring); // the first picture of the other ring may still be on its way
    if (ready) { mix = Math.min(1, mix + dt / 200); if (mix === 1) from = null; }
    draw();
    raf = speed || (ready && mix < 1) || held !== null ? requestAnimationFrame(tick) : 0;
  }
  function run() { if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } }
  stage.addEventListener('pointerdown', e => { if (e.button) return; load(ring); held = e.clientX; speed = 0; stage.setPointerCapture(e.pointerId); stage.classList.add('held'); run(); });
  let moved = 0;
  stage.addEventListener('pointermove', e => {
    if (held === null) return;
    const dx = e.clientX - held, dt = Math.max(1, e.timeStamp - moved), by = -dx / Math.min(stage.clientWidth, 1100) * N;
    held = e.clientX; moved = e.timeStamp; pos += by; speed = calm ? 0 : speed * .6 + by / Math.max(8, dt) * .4;
    section.classList.add('turned');
  });
  ['pointerup', 'pointercancel'].forEach(k => stage.addEventListener(k, e => { if (held === null) return; held = null; stage.classList.remove('held'); if (e.timeStamp - moved > 90) speed = 0; }));
  stage.addEventListener('keydown', e => {
    const by = { ArrowLeft: 1, ArrowRight: -1, Home: -mod(pos) }[e.key];
    if (by === undefined) return;
    e.preventDefault(); load(ring); speed = 0; pos = Math.round(pos + by); run();
  });
  if (lift) lift.addEventListener('click', () => {
    const up = ring !== 'lift';
    mix = calm ? 1 : from ? 1 - mix : 0; from = calm ? null : ring; ring = up ? 'lift' : stage.dataset.spin; // pressed again halfway, it goes back from where it is
    load(ring); lift.setAttribute('aria-pressed', up); lift.textContent = say(up ? 'Put it back' : 'Lift the floors'); run();
  });
  new IntersectionObserver((seen, eye) => { if (seen.some(s => s.isIntersecting)) { load(ring); eye.disconnect(); } }, { rootMargin: '120% 0px' }).observe(stage);
  // a short swing when it comes into view shows that it turns
  if (!calm) new IntersectionObserver((seen, eye) => { if (seen.some(s => s.isIntersecting)) { eye.disconnect(); if (held === null && !pos) { speed = .021; run(); } } }, { threshold: .55 }).observe(stage);
});
// One kit, several configurations: the buttons change the model, the section and the plans together
document.querySelectorAll('.kit').forEach(kit => {
  const sets = [...kit.querySelectorAll('.kit-set')], tabs = kit.querySelector('.tabs');
  const pick = n => { sets.forEach((s, i) => { s.hidden = i !== n; }); [...tabs.children].forEach((b, i) => b.setAttribute('aria-pressed', i === n)); };
  sets.forEach((s, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = s.dataset.tab || say(['First', 'Second', 'Third'][i]); b.addEventListener('click', () => { pick(i); kit.parentNode.querySelector('.technical')?.dispatchEvent(new CustomEvent('part', { detail: i })); }); tabs.append(b); });
  pick(Number(kit.dataset.pick || sets.length - 1));
});
// One view, two times of day
document.querySelectorAll('.dusk').forEach(box => {
  const buttons = [...box.querySelectorAll('[data-time]')];
  const set = t => { box.dataset.now = t; buttons.forEach(b => b.setAttribute('aria-pressed', b.dataset.time === t)); };
  buttons.forEach(b => b.addEventListener('click', () => set(b.dataset.time)));
  set('night');
});
// Enlarge any project image; click again for full size
const viewer = document.querySelector('.viewer');
const viewerBox = viewer.querySelector('.viewer-scroll');
function enlarge(target, name, copy) {
  target.classList.add('zoom');
  target.tabIndex = 0;
  target.setAttribute('role', 'button');
  target.setAttribute('aria-label', say('Enlarge: {name}', { name }));
  const open = () => {
    const big = copy(); if (!big || viewer.open) return; // a drawing may still be on its way
    viewerBox.replaceChildren(big);
    viewer.classList.remove('big');
    viewer.showModal();
    history.pushState({ ...history.state, viewer: true }, ''); // Back closes the picture, not the page
  };
  target.addEventListener('click', open);
  target.addEventListener('keydown', e => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); }
  });
}
document.querySelectorAll('.project figure img').forEach(img => enlarge(img, img.alt, () => {
  const big = new Image(); big.src = img.src; big.alt = img.alt; return big;
}));
document.querySelectorAll('.sheet').forEach(sheet => {
  enlarge(sheet, sheet.dataset.label || sheet.querySelector('svg').getAttribute('aria-label'), () => {
    const box = document.createElement('div'); box.className = sheet.className; box.style.width = '100%'; const svg = sheet.querySelector('svg')?.cloneNode(true); if (!svg) return null;
    if (svg.dataset.full) { svg.setAttribute('viewBox', svg.dataset.full); svg.style.removeProperty('--z'); }
    box.append(svg); return box;
  });
});
viewerBox.addEventListener('click', e => { if (e.target !== viewerBox) viewer.classList.toggle('big'); });
viewer.querySelector('.viewer-close').addEventListener('click', () => viewer.close());
viewer.addEventListener('close', () => { if (history.state?.viewer) history.back(); });
addEventListener('popstate', e => { if (viewer.open && !e.state?.viewer) viewer.close(); });
viewerBox.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); viewer.classList.toggle('big'); } });