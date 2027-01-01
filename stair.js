// A spiral staircase drawn in WebGL2. One panel per project image, three treads per panel.
// Everything is stored in polar form (angle, radius, height) and placed in the vertex shader.
window.Stair = (() => {
  const PER_TURN = 8, STEP = Math.PI * 2 / PER_TURN, RISE = 0.56, R = 3.6, CORE = 0.32;
  const CARD_ANGLE = STEP * 0.9, CARD_H = R * CARD_ANGLE * 560 / 896, TREADS = 3, STEPS = PER_TURN * TREADS, FOV = Math.tan(17.5 * Math.PI / 180);
  const LOOP = 18, PEOPLE = [{ at: 0, radius: 2.2, pack: true }, { at: 9, radius: 2.05, coat: true, bun: true }];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const VS = `#version 300 es
  layout(location=0) in vec4 p; layout(location=1) in vec2 uv;
  uniform float uA,uY,uOut,uFold,uPitch,uD,uAspect; uniform vec2 uShift; uniform int uMode;
  out vec2 vUv; out float vDist;
  void main(){
    float a=p.x+uA, r=p.y+uOut+p.w*sin(uFold), y=p.z+uY+p.w*cos(uFold);
    vec3 q=vec3(r*sin(a),y,r*cos(a));
    float c=cos(uPitch),s=sin(uPitch);
    vec3 v=vec3(q.x,q.y*c-q.z*s,q.y*s+q.z*c-uD);
    if(uMode==2) v=p.xyz;
    vDist=-v.z; vUv=uv;
    float f=${(1 / FOV).toFixed(5)}, n=.5, z=80.;
    gl_Position=vec4(v.x*f/uAspect-uShift.x*v.z,v.y*f-uShift.y*v.z,(z+n)/(n-z)*v.z+2.*z*n/(n-z),-v.z);
  }`;
  const FS = `#version 300 es
  precision highp float; precision highp int; in vec2 vUv; in float vDist; out vec4 o;
  uniform sampler2D uTex; uniform vec4 uCol; uniform vec3 uBg; uniform float uFog,uD; uniform int uMode;
  void main(){
    vec4 c=uCol;
    if(uMode==1){ vec2 u=vUv; if(!gl_FrontFacing) u.x=1.-u.x; c=vec4(texture(uTex,u).rgb,uCol.a); }
    float k=clamp((vDist-(uD-${R.toFixed(2)}))/${(2 * R).toFixed(2)},0.,1.)*uFog;
    o=vec4(mix(c.rgb,uBg,k),c.a);
  }`;

  let resting = false, gl, U = {}, geo = {}, cards = [], tex = {}, ready = {}, begun = 0, canvas, W = 1, H = 1, running = false, last = 0, raf = 0;
  const st = { s: 0, target: 0, plan: 1, planTo: 1, dive: 0, diveTo: 0, sx: 0, sy: 0, sxTo: 0, syTo: 0, spin: true, hover: -1, dark: 0, darkTo: 0, walk: 2.4, lastInput: 0, laid: 0 };
  const cb = {};
  const mod = (n, m) => ((n % m) + m) % m;

  function mesh(data, mode) {
    const vao = gl.createVertexArray(); gl.bindVertexArray(vao);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 24, 0);
    gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 24, 16);
    return { vao, buf, mode, n: data.length / 6 };
  }
  function buildGeometry() {
    const N = 14, card = [], edge = [];
    const cv = (t, h) => [(t - 0.5) * CARD_ANGLE, R, 0.12, h * CARD_H, t, 1 - h];
    for (let i = 0; i < N; i++) {
      const a = i / N, b = (i + 1) / N;
      card.push(...cv(a, 0), ...cv(b, 0), ...cv(b, 1), ...cv(a, 0), ...cv(b, 1), ...cv(a, 1));
    }
    for (let i = 0; i <= N; i++) edge.push(...cv(i / N, 0));
    for (let i = N; i >= 0; i--) edge.push(...cv(i / N, 1));
    const tread = [], lines = [], S = 4, T = 0.05;
    for (let k = 0; k < TREADS; k++) {
      const a0 = (k / TREADS - 0.5) * STEP, da = STEP / TREADS, y = (k / TREADS - 0.5) * RISE;
      const v = (t, r, yy) => [a0 + da * t, r, yy, 0, 0, 0];
      for (let i = 0; i < S; i++) {
        const a = i / S, b = (i + 1) / S;
        tread.push(...v(a, CORE, y), ...v(a, R, y), ...v(b, R, y), ...v(a, CORE, y), ...v(b, R, y), ...v(b, CORE, y));
        tread.push(...v(a, R, y - T), ...v(b, R, y - T), ...v(b, R, y), ...v(a, R, y - T), ...v(b, R, y), ...v(a, R, y));
        lines.push(...v(a, R, y), ...v(b, R, y), ...v(a, R, y - T), ...v(b, R, y - T));
      }
      lines.push(...v(0, CORE, y), ...v(0, R, y), ...v(1, CORE, y), ...v(1, R, y), ...v(0, R, y), ...v(0, R, y - T), ...v(1, R, y), ...v(1, R, y - T));
      lines.push(...v(0, R - 0.02, y), ...v(0, R - 0.02, y - RISE / TREADS));
    }
    const core = [], ring = [];
    for (let i = 0; i < 24; i++) {
      const a = i / 24 * Math.PI * 2, b = (i + 1) / 24 * Math.PI * 2, v = (t, y) => [t, CORE, y, 0, 0, 0];
      core.push(...v(a, -9), ...v(b, -9), ...v(b, 9), ...v(a, -9), ...v(b, 9), ...v(a, 9));
      if (i % 3 === 0) ring.push(...v(a, -9), ...v(a, 9));
    }
    geo = { card: mesh(card, gl.TRIANGLES), edge: mesh(edge, gl.LINE_LOOP), tread: mesh(tread, gl.TRIANGLES), lines: mesh(lines, gl.LINES), core: mesh(core, gl.TRIANGLES), ring: mesh(ring, gl.LINES), people: mesh([], gl.TRIANGLES) };
  }
  // the pictures of the turn that is in view come first, then the others, a few at a time
  function loadTextures() {
    const n = cards.length, far = i => { const d = mod(-i, n); return d < PER_TURN ? d : PER_TURN + Math.min(d, n - d); };
    const queue = cards.map((c, i) => i).sort((a, b) => far(a) - far(b));
    const one = () => { const i = queue.shift(); if (i !== undefined) loadTexture(cards[i], one); };
    for (let k = 0; k < 6; k++) one();
  }
  function loadTexture(card, done) {
    const name = card.img, t = gl.createTexture(), im = new Image();
    im.onerror = () => { ready[name] = 0; done(); }; // its panel stays blank paper
    im.onload = () => {
      tex[name] = t; ready[name] = reduced ? 1 : 0.001;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      const an = gl.getExtension('EXT_texture_filter_anisotropic');
      if (an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      done();
    };
    im.src = card.src;
  }

  function init(el, list, callbacks) {
    canvas = el; cards = list; Object.assign(cb, callbacks);
    gl = canvas.getContext('webgl2', { antialias: true, alpha: false });
    if (!gl) return false;
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(s)); return false; }
      gl.attachShader(prog, s);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(prog)); return false; }
    gl.useProgram(prog);
    for (const n of ['uA', 'uY', 'uOut', 'uFold', 'uPitch', 'uD', 'uAspect', 'uShift', 'uMode', 'uCol', 'uBg', 'uFog']) U[n] = gl.getUniformLocation(prog, n);
    buildGeometry();
    loadTextures(); begun = performance.now();
    gl.enable(gl.DEPTH_TEST); gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    new ResizeObserver(resize).observe(canvas); resize();
    bindInput();
    return true;
  }
  function resize() {
    const d = Math.min(devicePixelRatio || 1, 2);
    W = canvas.clientWidth || 1; H = canvas.clientHeight || 1;
    canvas.width = W * d; canvas.height = H * d;
  }

  // camera: section looks slightly down, plan looks straight down with the panels folded flat
  function camera() {
    const asp = W / H, fit = Math.min(asp, 1 - Math.abs(st.sy)), e = st.plan * st.plan * (3 - 2 * st.plan);
    const section = Math.max(12.2, 3.6 + 3.5 / (2 * FOV * asp));
    const plan = 13.4 / (2 * FOV * fit) * (st.sy ? 1 : H / Math.max(1, H - 156)); // the plan keeps clear of the bar and the title block
    return { asp, e, pitch: 0.13 + e * (Math.PI / 2 - 0.13), D: (section + (plan - section) * e) * (1 - st.dive * 0.42), turn: e * Math.PI, fold: e * Math.PI / 2 };
  }
  const visible = (k, e) => 1 - e * (k > 0.6 || k < -7.45 ? 1 : 0);

  function use(g, tx, from = 0, part = 1) { gl.bindVertexArray(g.vao); if (tx) gl.bindTexture(gl.TEXTURE_2D, tx); gl.drawArrays(g.mode, Math.round(g.n * from), Math.round(g.n * part)); }
  function draw() {
    const cam = camera(), mix = (a, b) => a.map((v, i) => v + (b[i] - v) * st.dark);
    const bg = mix([0.941, 0.941, 0.937], [0.125, 0.133, 0.184]);
    const paper = mix([0.985, 0.985, 0.98], [0.19, 0.2, 0.267]);
    const ink = mix([0.29, 0.29, 0.29], [0.66, 0.7, 0.77]);
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.clearColor(...bg, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.uniform1f(U.uPitch, cam.pitch); gl.uniform1f(U.uD, cam.D); gl.uniform1f(U.uAspect, cam.asp);
    gl.uniform2f(U.uShift, st.sx, st.sy); gl.uniform3f(U.uBg, ...bg); gl.uniform1f(U.uFog, 0.72 * (1 - cam.e));
    const base = -CARD_H / 2 - 0.12;
    const set = (mode, a, y, out, fold, col, alpha) => {
      gl.uniform1i(U.uMode, mode); gl.uniform1f(U.uA, a); gl.uniform1f(U.uY, y); gl.uniform1f(U.uOut, out); gl.uniform1f(U.uFold, fold); gl.uniform4f(U.uCol, ...col, alpha);
    };
    gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 2);
    if (cam.e < 0.98) { set(0, 0, 0, 0, 0, paper, 1 - cam.e); use(geo.core); }
    const c = Math.round(st.s);
    const laid = i => st.laid >= STEPS ? TREADS : Math.max(0, Math.min(TREADS, st.laid - (i - c + PER_TURN - 1) * TREADS)); // how many treads of this group are in place
    for (let i = c - 13; i <= c + 13; i++) {
      const k = i - st.s, v = visible(k, cam.e), n = laid(i), whole = Math.floor(n);
      if (v < 0.02 || !n) continue;
      const a = k * STEP + cam.turn, y = k * RISE + base, card = cards[mod(i, cards.length)];
      const near = Math.max(0, 1 - Math.abs(k) * 1.4), tint = paper.map((p, j) => p + (card.rgb[j] - p) * near);
      if (whole) { set(0, a, y, 0, 0, tint, v); use(geo.tread, null, 0, whole / TREADS); set(0, a, y, 0, 0, ink, v * 0.9); use(geo.lines, null, 0, whole / TREADS); }
      if (n > whole) { set(0, a, y, 0, 0, tint, v * (n - whole)); use(geo.tread, null, whole / TREADS, 1 / TREADS); set(0, a, y, 0, 0, ink, v * 0.9 * (n - whole)); use(geo.lines, null, whole / TREADS, 1 / TREADS); }
    }
    if (cam.e < 0.98) { set(0, 0, 0, 0, 0, ink, 0.5 * (1 - cam.e)); use(geo.ring); }
    for (let i = c - 13; i <= c + 13; i++) {
      const k = i - st.s, v = visible(k, cam.e) * Math.max(0, laid(i) - TREADS + 1);
      if (v < 0.02) continue;
      const a = k * STEP + cam.turn, y = k * RISE + base, card = cards[mod(i, cards.length)], out = i === st.hover ? 0.28 : 0, seen = ready[card.img] || 0;
      if (seen < 1) { set(0, a, y, out, cam.fold, paper, v); use(geo.card); } // blank paper until the picture is there
      if (seen) { set(1, a, y, out, cam.fold, ink, v * seen); use(geo.card, tex[card.img]); }
      set(0, a, y, out, cam.fold, ink, v * 0.55); use(geo.edge);
    }
    // people climbing: they keep their own place on the stair and loop far above and below the view
    const cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch), data = [];
    const place = (tread, r, h, level) => {
      const k = tread / TREADS - 0.5 - st.s, a = k * STEP + cam.turn;
      return [r * Math.sin(a), (level / TREADS - 0.5 - st.s) * RISE + base + h, r * Math.cos(a)];
    };
    const view = q => [q[0], q[1] * cp - q[2] * sp, q[1] * sp + q[2] * cp - cam.D];
    if (st.laid >= STEPS) PEOPLE.forEach(p => {
      const k = mod(st.walk + p.at - st.s + LOOP / 2, LOOP) - LOOP / 2;
      if (visible(k, cam.e) < 0.5) return;
      Walker.shapes(Walker.pose((k + st.s + 0.5) * TREADS, p.radius, place, p), view, data);
    });
    if (data.length) {
      gl.bindVertexArray(geo.people.vao); gl.bindBuffer(gl.ARRAY_BUFFER, geo.people.buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
      set(2, 0, 0, 0, 0, ink, 1); gl.uniform1f(U.uFog, 0.4 * (1 - cam.e));
      gl.drawArrays(gl.TRIANGLES, 0, data.length / 6);
    }
  }
  function project(ang, r, y, cam) {
    const x = r * Math.sin(ang), z = r * Math.cos(ang), c = Math.cos(cam.pitch), s = Math.sin(cam.pitch);
    const vy = y * c - z * s, vz = y * s + z * c - cam.D;
    return [((x / FOV / cam.asp - st.sx * vz) / -vz * 0.5 + 0.5) * W, (0.5 - (vy / FOV - st.sy * vz) / -vz * 0.5) * H, -vz];
  }
  function pick(px, py) {
    const cam = camera(), c = Math.round(st.s), base = -CARD_H / 2; let best = -1, bd = 1e9;
    for (let i = c - 13; i <= c + 13; i++) {
      const k = i - st.s; if (visible(k, cam.e) < 0.5) continue;
      const poly = [], a = k * STEP + cam.turn, y = k * RISE + base;
      const pt = (t, h) => project(a + (t - 0.5) * CARD_ANGLE, R + h * CARD_H * Math.sin(cam.fold), y + h * CARD_H * Math.cos(cam.fold), cam);
      for (let j = 0; j <= 4; j++) poly.push(pt(j / 4, 0));
      for (let j = 4; j >= 0; j--) poly.push(pt(j / 4, 1));
      let inside = false;
      for (let m = 0, n = poly.length - 1; m < poly.length; n = m++) {
        const A = poly[m], B = poly[n];
        if ((A[1] > py) !== (B[1] > py) && px < (B[0] - A[0]) * (py - A[1]) / (B[1] - A[1]) + A[0]) inside = !inside;
      }
      const d = (poly[2][2] + poly[7][2]) / 2;
      if (inside && d < bd) { bd = d; best = i; }
    }
    return best;
  }

  function bindInput() {
    let down = null, moved = 0;
    canvas.addEventListener('wheel', e => {
      if (e.ctrlKey) return; // zooming the page
      e.preventDefault(); if (st.spin) return;
      const unit = e.deltaMode === 1 ? 30 : 1;
      move(Math.max(-140, Math.min(140, (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * unit)) * 0.0042);
    }, { passive: false });
    canvas.addEventListener('pointerdown', e => { if (st.spin) return; down = [e.clientX, e.clientY]; moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', e => {
      if (st.spin) return;
      if (down) {
        const dx = e.clientX - down[0], dy = e.clientY - down[1]; down = [e.clientX, e.clientY];
        moved += Math.abs(dx) + Math.abs(dy);
        if (moved > 6) { canvas.classList.add('dragging'); move((-dx - dy) / Math.max(150, Math.min(W * 0.2, 260))); }
      }
      const r = canvas.getBoundingClientRect();
      st.hover = down && moved > 6 ? -1 : pick(e.clientX - r.left, e.clientY - r.top);
      canvas.style.cursor = st.hover !== -1 ? 'pointer' : '';
      cb.hover(st.hover === -1 ? null : cards[mod(st.hover, cards.length)], e.clientX, e.clientY, e.pointerType);
    });
    const up = e => {
      if (down && moved <= 6 && e.type === 'pointerup') {
        const r = canvas.getBoundingClientRect(), i = pick(e.clientX - r.left, e.clientY - r.top);
        if (i !== -1) { st.target = i; cb.open(cards[mod(i, cards.length)]); }
      }
      down = null; canvas.classList.remove('dragging');
    };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => { st.hover = -1; cb.hover(null); });
  }
  function move(d) { st.target += d; st.lastInput = performance.now(); }
  function step(n) { st.target = Math.round(st.target) + n; }
  // shortest way round to the first panel of a project
  function goTo(project) {
    const n = cards.length, i = cards.findIndex(c => c.project === project), here = Math.round(st.s);
    let d = mod(i - here, n); if (d > n / 2) d -= n;
    st.target = here + d;
  }

  let lastTread = 0, lastCard = null;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now;
    const ease = r => reduced ? 1 : 1 - Math.exp(-dt * r);
    // the first turn is laid tread by tread, three for every picture that has arrived; a slow line does not hold it for ever
    for (const n in ready) if (ready[n] && ready[n] < 1) ready[n] = Math.min(1, ready[n] + dt * 2.4);
    if (st.laid < STEPS) {
      let have = 0; for (let i = 0; i < PER_TURN; i++) if (cards[mod(-i, cards.length)].img in ready) have++;
      st.laid = reduced || now - begun > 7000 ? STEPS : Math.min(have * TREADS, st.laid + dt * 17); cb.laid(Math.floor(st.laid), STEPS);
    }
    if (st.spin) { if (!reduced && st.laid >= STEPS) st.target += dt * 0.22; }
    else if (now - st.lastInput > 220) st.target += (Math.round(st.target) - st.target) * ease(9);
    const before = st.s;
    st.s += (st.target - st.s) * ease(6.5);
    const speed = (st.s - before) / dt;
    if (!reduced) st.walk += dt * (0.3 + Math.min(0.5, Math.max(0, speed) * 0.12));
    if (!st.spin) cb.speed(speed);
    st.plan += (st.planTo - st.plan) * ease(2.6);
    st.dive += (st.diveTo - st.dive) * ease(5);
    st.sx += (st.sxTo - st.sx) * ease(3); st.sy += (st.syTo - st.sy) * ease(3);
    st.dark += (st.darkTo - st.dark) * ease(5);
    const tread = Math.floor(st.s * TREADS + 0.5), cur = Math.round(st.s);
    if (tread !== lastTread) { const dir = tread - lastTread; lastTread = tread; if (!st.spin) cb.tread(dir); }
    if (cur !== lastCard) { lastCard = cur; cb.card(cards[mod(cur, cards.length)], cur); }
    cb.level(st.s * RISE);
    if (!resting) draw();
  }
  return {
    init, move, step, goTo, state: st, mod,
    start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } },
    stop() { running = false; cancelAnimationFrame(raf); },
    rest(v) { resting = v; }, // behind the list nothing is painted; the stair still keeps its place
    plan(v) { st.planTo = v ? 1 : 0; }, shift(x, y) { st.sxTo = x; st.syTo = y; }, settle(all) { st.sx = st.sxTo; st.sy = st.syTo; if (all) { st.plan = st.planTo; st.s = st.target; st.laid = STEPS; } },
    dive(v) { st.diveTo = v ? 1 : 0; }, dark(v) { st.darkTo = v ? 1 : 0; }, spin(v) { st.spin = v; if (!v) { st.laid = STEPS; cb.laid(STEPS, STEPS); st.target = Math.round(st.target); st.walk = st.target + 2.4; } }
  };
})();
