// Scrolling assembles a model, frame by frame: the kiosk, then the stand.
// Without this script, or with reduced motion, the five stills stay as a plain list.
document.querySelectorAll('.story').forEach(story => {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) { story.querySelectorAll('li button').forEach(b => b.replaceWith(...b.childNodes)); return; }
  const LAST = Number(story.dataset.last || 108), FIRST = Number(story.dataset.first), STARTS = story.dataset.starts.split(' ').map(Number), DIR = story.dataset.frames;
  const pin = story.querySelector('.story-pin'), items = [...story.querySelectorAll('li')], page = story.closest('.page');
  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = (story.dataset.size || '1200 1080').split(' ').map(Number);
  canvas.style.aspectRatio = canvas.width / canvas.height;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', story.dataset.label);
  const ctx = canvas.getContext('2d');
  pin.append(canvas);
  story.classList.add('live');

  const small = innerWidth < 800, step = small ? 2 : 1;
  let frames = [], started = false, shown = -1, now = FIRST, running = false, last = 0, active = -1;

  // on a phone only the step of the moment is written out, so a counter says how many there are
  const count = document.createElement('div'), told = document.createElement('span');
  const arrow = (sign, name, d) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = sign; b.setAttribute('aria-label', say(name)); b.addEventListener('click', () => jump(Math.max(0, Math.min(items.length - 1, active + d)))); return b; };
  const prev = arrow('←', 'Previous step', -1), next = arrow('→', 'Next step', 1);
  told.setAttribute('role', 'status'); count.className = 'story-count'; count.append(prev, told, next); story.querySelector('ol').before(count);

  // coarse frames first, so a fast scroll always has something to show
  function load() {
    if (started || page.hidden) return;
    started = true;
    const order = [FIRST]; // the frames before it are still empty
    for (const gap of [12, 4, step]) for (let f = 0; f <= LAST; f += gap) if (f > FIRST && !order.includes(f)) order.push(f);
    const mine = frames;
    let at = 0;
    const one = () => {
      if (at >= order.length || mine !== frames) return; // the visitor has left the page: the rest is not needed
      const f = order[at++], im = new Image();
      im.onload = () => { if (mine !== frames) return; frames[f] = im; if (shown < 0 || Math.abs(f - now) < Math.abs(shown - now)) draw(true); one(); };
      im.onerror = one;
      im.src = `img/${DIR}/${String(f).padStart(3, '0')}.jpg?8`;
    };
    for (let i = 0; i < 6; i++) one();
  }
  function draw(force) {
    let best = -1;
    for (const k in frames) if (best < 0 || Math.abs(k - now) < Math.abs(best - now)) best = +k;
    if (best < 0 || (best === shown && !force)) return;
    shown = best;
    ctx.drawImage(frames[best], 0, 0, canvas.width, canvas.height);
  }
  function target() {
    const r = story.getBoundingClientRect(), room = r.height - innerHeight;
    // a short rest at both ends, so the first lines and the finished kiosk can be seen
    const p = Math.min(1, Math.max(0, -r.top / room));
    return FIRST + Math.min(1, Math.max(0, (p - .02) / .9)) * (LAST - FIRST);
  }
  function tick(ms) {
    const t = target(), dt = last ? Math.min(.05, Math.max(0, (ms - last) / 1000)) : 1 / 60; last = ms;
    now += (t - now) * (1 - Math.exp(-dt * 11.9)); // by time, so it moves alike on every screen
    if (Math.abs(t - now) < .3) now = t;
    draw();
    const i = Math.max(0, STARTS.filter(s => now >= s).length - 1);
    if (i !== active) {
      active = i; items.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('done', k < i); });
      told.textContent = say('Step {n}/{all}', { n: i + 1, all: items.length }); prev.disabled = !i; next.disabled = i === items.length - 1;
    }
    if (now !== t) requestAnimationFrame(tick); else running = false;
  }
  function wake() { if (!running && !story.closest('[hidden]')) { running = true; last = 0; requestAnimationFrame(tick); } }
  addEventListener('scroll', wake, { passive: true });
  addEventListener('resize', wake);
  const near = new IntersectionObserver(es => { if (es.some(e => e.isIntersecting)) { load(); wake(); } }, { rootMargin: '150% 0px' });
  near.observe(story);

  // a closed page gives its frames back: decoded, they are the heaviest thing on the site
  new MutationObserver(() => {
    near.unobserve(story);
    if (!page.hidden) near.observe(story); else if (started) { frames = []; started = false; shown = -1; }
  }).observe(page, { attributes: true, attributeFilter: ['hidden'] });

  // a caption is also a way to jump to its moment
  function jump(i) {
    const end = i + 1 < STARTS.length ? STARTS[i + 1] - 1 : LAST, room = story.offsetHeight - innerHeight;
    scrollTo({ top: story.getBoundingClientRect().top + scrollY + room * (.02 + .9 * (end - FIRST) / (LAST - FIRST)), behavior: 'smooth' });
  }
  items.forEach((li, i) => li.querySelector('button').addEventListener('click', () => jump(i)));
});
