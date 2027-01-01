// Text set to both edges: for each paragraph and width, pick the letter spacing (a hair either way)
// that keeps the widest space between two words smallest. An introduction on a phone may also change its size a little.
(() => {
  const widest = p => {
    const size = parseFloat(getComputedStyle(p).fontSize), walk = document.createTreeWalker(p, NodeFilter.SHOW_TEXT), range = document.createRange();
    let node, max = 0;
    while (node = walk.nextNode()) for (const m of node.data.matchAll(/ /g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + 1);
      const box = range.getClientRects()[0];
      if (box && box.width / size > max) max = box.width / size;
    }
    return max;
  };
  const phone = matchMedia('(max-width:800px)');
  const fit = p => {
    p.style.letterSpacing = p.style.fontSize = '';
    let best = widest(p), pick = '';
    if (phone.matches && p.matches('.lead') && best > .38) {
      const size = parseFloat(getComputedStyle(p).fontSize); let to = '';
      for (const k of [.98, 1.02, .96, 1.04, .94, .92]) { p.style.fontSize = `${size * k}px`; const g = widest(p); if (g < best - .03) { best = g; to = p.style.fontSize; } if (best <= .38) break; }
      p.style.fontSize = to;
    }
    if (best <= .42) return;
    const base = parseFloat(getComputedStyle(p).letterSpacing) / parseFloat(getComputedStyle(p).fontSize) || 0;
    for (const d of [-.004, .004, -.008, .008, -.012, .012, -.016, .016, -.02, .02, -.025, .025, .03, .035]) {
      p.style.letterSpacing = `${base + d}em`;
      const g = widest(p);
      if (g < best - .03) { best = g; pick = p.style.letterSpacing; }
      if (best <= .42) break;
    }
    p.style.letterSpacing = pick;
  };
  const seen = new WeakMap();
  const watch = new ResizeObserver(list => { for (const { target: p, contentRect: { width } } of list) if (width && seen.get(p) !== width) { seen.set(p, width); fit(p); } });
  document.fonts.ready.then(() => document.querySelectorAll('main p, footer p, figcaption, .facts dd, .cv dd span').forEach(p => { if (getComputedStyle(p).textAlign === 'justify') watch.observe(p); }));
})();