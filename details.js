// Tracce Elevate: eight construction details in millimetres, in ink only.
// Sections: heavy line where a part is cut, light line beyond, hatching by material, dimensions, numbers for the list.
// Axonometric views: the same parts as solids, taken apart and put together with a slider.
(() => {
  let uid = 0;
  const n1 = v => Math.round(v * 10) / 10;
  const p = (d, c = 'k-see') => `<path class="${c}" d="${d}"/>`;
  const line = (x1, y1, x2, y2, c) => p(`M${n1(x1)} ${n1(y1)}L${n1(x2)} ${n1(y2)}`, c);
  const rect = (x, y, w, h, c) => p(`M${x} ${y}h${w}v${h}h${-w}z`, c);
  const K = (k, ...s) => `<g data-k="${k}">${s.join('')}</g>`;

  // ---- hatching by material, always clipped to the part
  const marks = {
    end(x, y, w, h) { let d = ''; const cx = x + w * .38, cy = y + h * 1.35; for (let r = h * .42; r < h * 1.7 + w; r += Math.max(5, Math.min(w, h) * .09)) d += `M${n1(cx - r)} ${n1(cy)}a${n1(r)} ${n1(r)} 0 0 1 ${n1(2 * r)} 0`; return d; },
    long(x, y, w, h) { let d = ''; const up = h > w, L = up ? h : w, D = up ? w : h, m = Math.max(3, Math.round(D / 14)); for (let i = 1; i < m; i++) { const o = D * i / m, a = D * .035; d += up ? `M${n1(x + o)} ${y}q${n1(a)} ${n1(L / 4)} 0 ${n1(L / 2)}t0 ${n1(L / 2)}` : `M${x} ${n1(y + o)}q${n1(L / 4)} ${n1(a)} ${n1(L / 2)} 0t${n1(L / 2)} 0`; } return d; },
    ply(x, y, w, h) { let d = ''; const up = h > w; for (let i = 1; i < 4; i++) d += up ? `M${n1(x + w * i / 4)} ${y}v${h}` : `M${x} ${n1(y + h * i / 4)}h${w}`; return d; },
    solid(x, y, w, h) { let d = ''; const up = h > w, D = up ? w : h, L = up ? h : w; for (const i of [1, 2]) d += up ? `M${n1(x + D * i / 3)} ${y}v${h}` : `M${x} ${n1(y + D * i / 3)}h${w}`; for (let q = 0; q < L; q += D / 5) d += up ? `M${n1(x + D / 3)} ${n1(y + q + D / 3)}l${n1(D / 3)} ${n1(-D / 3)}` : `M${n1(x + q)} ${n1(y + D * 2 / 3)}l${n1(D / 3)} ${n1(-D / 3)}`; return d; },
    wool(x, y, w, h) { const up = h > w, L = up ? h : w, D = up ? w : h, m = Math.max(2, 2 * Math.round(L / D * 1.05)), s = L / m, at = (a, b) => up ? `${n1(x + b)} ${n1(y + a)}` : `${n1(x + a)} ${n1(y + b)}`; let d = `M${at(0, 0)}`; for (let i = 0; i < m; i++) { const a = i % 2 ? D : 0, b = D - a; d += `C${at(i * s + s * 1.75, a)} ${at(i * s - s * .75, b)} ${at((i + 1) * s, b)}`; } return d; },
    concrete(x, y, w, h) { let d = ''; const m = Math.round(w * h / 900); for (let i = 0; i < m; i++) { const a = x + 5 + (i * .7549 % 1) * (w - 16), b = y + 5 + (i * .5698 % 1) * (h - 16), s = 3 + i % 4; d += i % 4 ? `M${n1(a)} ${n1(b)}h1` : `M${n1(a)} ${n1(b + s * 1.6)}l${s} ${n1(-s * 1.6)}l${s} ${n1(s * 1.6)}z`; } return d; },
    glaze(x, y, w, h) { let d = ''; for (let q = -h; q < w; q += 14) d += `M${n1(x + q)} ${y + h}l${h} ${-h}`; return d; },
  };
  const hatch = (kind, shape, x, y, w, h) => `<clipPath id="kc${++uid}"><path d="${shape}"/></clipPath><path class="k-hatch" clip-path="url(#kc${uid})" d="${marks[kind](x, y, w, h)}"/>`;
  // a cut part; 'open' names the sides where it carries on beyond the drawing
  function cut(kind, x, y, w, h, open = '', c = 'k-cut') {
    const box = `M${x} ${y}h${w}v${h}h${-w}z`, s = { t: [x, y, x + w, y], r: [x + w, y, x + w, y + h], b: [x + w, y + h, x, y + h], l: [x, y + h, x, y] };
    return `<path class="k-white" d="${box}"/>${kind ? hatch(kind, box, x, y, w, h) : ''}<path class="${c}" d="${Object.keys(s).filter(q => !open.includes(q)).map(q => `M${s[q][0]} ${s[q][1]}L${s[q][2]} ${s[q][3]}`).join('')}"/>`;
  }
  const seen = (kind, x, y, w, h, open) => cut(kind, x, y, w, h, open, 'k-see');
  const steel = (...r) => r.map(q => rect(...q, 'k-steel')).join('');
  const zig = (x1, x2, y, s = 9) => { const m = (x1 + x2) / 2; return p(`M${x1} ${y}H${m - s}l${s / 2} ${-s * 1.1}l${s} ${s * 2.2}l${s / 2} ${-s * 1.1}H${x2}`, 'k-fine'); };
  const zag = (y1, y2, x, s = 9) => { const m = (y1 + y2) / 2; return p(`M${x} ${y1}V${m - s}l${-s * 1.1} ${s / 2}l${s * 2.2} ${s}l${-s * 1.1} ${s / 2}V${y2}`, 'k-fine'); };
  const axis = (x1, y1, x2, y2) => line(x1, y1, x2, y2, 'k-axis');
  // a bolt seen from the side: shank, thread, head and nut
  const bolt = (x1, x2, y, r = 5) => rect(x1, y - r, x2 - x1, 2 * r, 'k-white k-line') + steel([x1 - r * 1.4, y - r * 1.9, r * 1.4, r * 3.8], [x2, y - r * 1.9, r * 1.6, r * 3.8]) + axis(x1 - r * 4, y, x2 + r * 4, y);
  const screw = (x, y1, y2) => p(`M${x} ${y1}V${y2}`, 'k-screw') + steel([x - 6, y1 - 3, 12, 4]);

  // ---- dimensions: a chain of numbers in millimetres
  const text = (f, x, y, s, r = 0, a = 'middle') => `<text style="font-size:${n1(f)}px;text-anchor:${a}" transform="translate(${n1(x)} ${n1(y)})${r ? ` rotate(${r})` : ''}">${s}</text>`;
  function dimH(f, y, xs, names = [], ext = 0) {
    const s = f * .42; let o = line(xs[0], y, xs[xs.length - 1], y, 'k-dim');
    xs.forEach((x, i) => { o += line(x - s, y + s, x + s, y - s, 'k-tick') + (ext ? line(x, y - Math.sign(ext) * s, x, y + ext, 'k-dim') : ''); if (i) { const w = x - xs[i - 1], t = String(names[i - 1] ?? Math.round(w)), tight = xs.length > 2 && w < t.length * f * .8; o += text(f, (x + xs[i - 1]) / 2, y + f * (tight ? 1.3 : -.45), t); } }); return o;
  }
  function dimV(f, x, ys, names = [], ext = 0) {
    const s = f * .42; let o = line(x, ys[0], x, ys[ys.length - 1], 'k-dim');
    ys.forEach((y, i) => { o += line(x - s, y + s, x + s, y - s, 'k-tick') + (ext ? line(x - Math.sign(ext) * s, y, x + ext, y, 'k-dim') : ''); if (i) { const w = Math.abs(y - ys[i - 1]), t = String(names[i - 1] ?? Math.round(w)), tight = w < t.length * f * .62; o += text(f, x - f * (tight ? 1.5 : .45), (y + ys[i - 1]) / 2, t, -90); } }); return o;
  }

  // ---- numbers in a column on both sides, spread so that no two touch
  function keys(f, left, right, list, order) {
    let o = '';
    for (const side of [-1, 1]) {
      const col = list.filter(q => q[1] === side); if (order) col.sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])); else col.sort((a, b) => a[3] - b[3]);
      const gap = f * 1.75, y = col.map(q => q[3]);
      for (let t = 0; t < 60; t++) for (let i = 1; i < y.length; i++) { const d = gap - (y[i] - y[i - 1]); if (d > 0) { y[i] += d / 2; y[i - 1] -= d / 2; } }
      col.forEach(([k, , px, py], i) => { const x = side < 0 ? left : right, a = x - side * f * .75, b = x - side * f * 1.9;
        o += `<g data-k="${k}" class="k-key"><path class="k-lead" d="M${n1(a)} ${n1(y[i])}H${n1(b)}L${n1(px)} ${n1(py)}"/><circle class="k-dot" cx="${n1(px)}" cy="${n1(py)}" r="${n1(f * .15)}"/>${text(f * 1.08, x, y[i] + f * .36, k)}</g>`; });
    }
    return o;
  }
  const size = ([, , w, h]) => Math.max(w / 600, h / 440) * 13;

  // ---- the sections
  const roof = f => K(5, cut('wool', -450, -80, 145, 60, 'l'), cut('wool', -245, -80, 290, 60), cut('wool', 105, -62, 60, 42), cut('wool', 20, 0, 35, 410, 'b')) + K(4, cut('end', -305, -80, 60, 60), cut('end', 45, -80, 60, 60)) + K(6, cut('ply', -450, -20, 615, 20, 'l')) +
    K(3, cut('end', -305, -100, 60, 20), cut('end', 45, -98, 60, 18)) + K(2, p('M-450 -83H-309M-241 -83H41', 'k-membrane')) +
    K(9, cut('ply', 0, 0, 20, 410, 'b')) + K(10, cut('solid', 55, 0, 50, 410, 'b')) + K(11, cut('ply', 105, 0, 20, 410, 'b')) + K(8, cut('ply', 165, -106, 20, 106)) +
    K(7, p('M104 -78V-66H162V-110H193V-92', 'k-sheet')) + K(1, p('M-450 -113L118 -101V-84', 'k-sheet'), screw(-275, -110, -45), screw(75, -103, -45)) +
    zig(-18, 143, 410) + zag(-130, 14, -450) + line(-430, -140, -300, -137.4, 'k-dim') + p('M-312 -144L-300 -137.4L-313 -131', 'k-dim') + text(f, -365, -150, '2%') +
    dimH(f, 458, [0, 20, 55, 105, 125], [], -28);

  const wc = f => { const bowl = 'M-376 -400H-925C-930 -310 -860 -240 -790 -205C-752 -184 -742 -100 -748 0H-376z'; return K(11, seen('long', -1000, 40, 737, 80, 'l'), seen('long', -178, 40, 298, 80, 'r')) + K(10, cut('long', -1000, 0, 737, 40, 'l'), cut('long', -178, 0, 102, 40), cut('long', -14, 0, 134, 40, 'r')) +
    K(12, line(-420, -790, -376, -790, 'k-see'), '<circle class="k-white k-line" cx="-436" cy="-790" r="52"/><circle class="k-see" cx="-436" cy="-790" r="18"/>') +
    K(3, cut('wool', -356, -1103, 40, 1103), cut('wool', -316, -1103, 246, 36), cut('wool', -105, -1300, 35, 177, 't')) + K(4, cut('ply', -376, -1103, 20, 1103), cut('ply', -316, -1067, 20, 1067), cut('ply', -376, -1123, 306, 20), cut('ply', -316, -1067, 246, 20), cut('ply', -125, -1300, 20, 177, 't')) +
    K(2, cut('solid', -70, -1300, 50, 1336, 't')) + K(1, cut('ply', -20, -1300, 20, 1295, 't')) +
    K(6, p('M-376 -400H-250Q-234 -400 -234 -416V-466H-190V-400Q-190 -357 -234 -357H-376z', 'k-white k-line'), rect(-342, -408, 14, 59, 'k-white k-line')) + K(5, rect(-292, -753, 150, 287, 'k-white k-line'), rect(-280, -742, 126, 265, 'k-fine'), p('M-280 -690H-154', 'k-dash'), rect(-262, -466, 90, 16, 'k-white k-line')) +
    K(8, p('M-376 -194H-222Q-178 -194 -178 -150V235H-263V-107H-376z', 'k-white k-line'), rect(-350, -202, 16, 103, 'k-white k-line'), axis(-400, -150.5, -240, -150.5), axis(-220.5, -130, -220.5, 262), zig(-288, -153, 235)) +
    K(7, `<path class="k-white" d="${bowl}"/>`, p(bowl, 'k-line'), p('M-895 -400C-885 -300 -790 -262 -700 -240C-640 -225 -640 -130 -580 -130C-520 -130 -540 -215 -480 -215H-376M-840 -400C-800 -330 -700 -320 -640 -300C-590 -282 -590 -190 -575 -190C-550 -190 -560 -300 -470 -300H-376', 'k-dash'), p('M-930 -400H-420Q-410 -400 -410 -412T-420 -424H-905Q-930 -424 -930 -400z', 'k-white k-line')) +
    K(9, steel([-75, 36, 59, 5], [-75, -14, 5, 55], [-21, -14, 5, 55]), bolt(-75, -16, 12, 5)) + zig(-150, 25, -1300, 14) + zag(-25, 145, -1000, 12) + zag(-25, 145, 120, 12) +
    dimH(f, -1410, [-376, -296, -70, 0], [], 60) + dimV(f, -1048, [-400, 0], [], 30); };

  const joint = f => K(1, cut('long', -230, -240, 460, 40, 'lr')) + K(2, seen('long', -230, -200, 460, 80, 'lr')) + K(3, screw(-28, -238, -150), screw(28, -238, -150)) + K(4, cut('end', -50, -120, 100, 120)) + K(9, cut('long', -60, 6, 120, 330, 'b')) +
    K(7, steel([-4, 6, 8, 170])) + K(8, ...[62, 128].map(y => bolt(-60, 60, y, 4))) + K(5, steel([-60, 0, 120, 6], [-56, -96, 6, 96], [50, -96, 6, 96])) + K(6, bolt(-56, 56, -52, 5)) + zig(-85, 85, 336) + zag(-262, -98, -230) + zag(-262, -98, 230) +
    dimH(f, 372, [-60, 60], [], -22) + dimV(f, -262, [-240, -200, -120, 0], [], 24) + dimH(f, -272, [-50, 50], [], 20);

  const ground = (x1, x2, y) => { let d = ''; for (let x = x1; x < x2 - 20; x += 46) d += `M${x} ${y + 4}l-16 22M${x + 11} ${y + 4}l-16 22M${x + 22} ${y + 4}l-16 22`; return p(d, 'k-hatch') + p(`M${x1} ${y - 14}C${x1 + 40} ${y - 6} ${x1 + 60} ${y + 2} ${x1 + 90} ${y}H${x2 - 90}C${x2 - 60} ${y - 2} ${x2 - 40} ${y - 10} ${x2} ${y - 4}`, 'k-ground'); };
  const foot = f => K(11, ground(-270, 270, 431)) + K(1, cut('long', -60, -190, 120, 190, 't')) + K(3, ...[-42, 42].map(x => p(`M${x} 14V-62`, 'k-screw') + steel([x - 7, 12, 14, 5]))) + K(9, cut('concrete', -150, 167, 300, 260)) + K(8, ...[-75, 75].map(x => rect(x - 5, 136, 10, 116, 'k-white k-line') + p([...Array(7)].map((_, i) => `M${x - 5} ${178 + i * 11}l10 -4`).join(''), 'k-fine') + steel([x - 10, 142, 20, 8]) + axis(x, 118, x, 270))) +
    K(4, rect(-15, 12, 30, 100, 'k-white k-line'), p([...Array(9)].map((_, i) => `M-15 ${18 + i * 6}l30 -5`).join(''), 'k-fine')) + K(5, rect(-27, 42, 54, 18, 'k-white k-line'), line(-11, 42, -11, 60, 'k-fine'), line(11, 42, 11, 60, 'k-fine')) +
    K(6, rect(-30, 62, 60, 88, 'k-white k-line'), p('M-15 62V126H15V62', 'k-dash'), steel([-100, 150, 200, 12])) + K(2, steel([-70, 0, 140, 12])) + K(7, rect(-100, 162, 200, 5, 'k-white k-line')) + K(10, p('M-172 429H172', 'k-membrane k-heavy')) + axis(0, -215, 0, 446) + zig(-85, 85, -190) +
    line(128, 18, 128, 132, 'k-dim') + p('M122 30L128 18L134 30M122 120L128 132L134 120', 'k-dim') + dimH(f, 482, [-150, 150], [], -24) + dimH(f, -222, [-60, 60], [], 20) + dimV(f, -196, [167, 427], [], 30);

  const shade = f => { const side = s => { const X = x => s * x, q = d => d.replace(/(-?[\d.]+) (-?[\d.]+)/g, (_, a, b) => `${s * a} ${b}`), r = (x, y, w, h) => [s > 0 ? x : -x - w, y, w, h];
      return K(2, cut('end', ...r(50, 0, 70, 100))) + K(3, steel(r(50, 100, 60, 5), r(50, 100, 5, 60))) + K(4, p(`M${X(84)} 108V40`, 'k-screw'), steel(r(77, 105, 14, 5))) +
        K(5, p(q('M54 -3 L110 -3 C122 -3 124 6 125 14 C150 90 240 150 380 176'), 'k-cloth')) + K(6, steel(r(62, -11, 44, 6)), screw(X(84), -12, 34)); };
    return K(1, cut('long', -50, -90, 100, 400, 'b')) + side(-1) + side(1) + K(4, bolt(-55, 55, 136, 5)) + zig(-75, 75, 310) + dimH(f, -132, [-120, -50, 50, 120], [], 26); };

  const rail = f => { const cable = y => K(2, p(`M-230 ${y - 3}H-22M22 ${y - 3}H230M-230 ${y + 3}H-22M22 ${y + 3}H230`, 'k-see'), steel([-32, y - 6, 10, 12], [22, y - 6, 10, 12])); return K(6, seen('long', -230, 120, 460, 120, 'lr')) + K(5, cut('end', 110, 40, 50, 80)) + K(4, cut('long', -230, 0, 203, 40, 'l'), cut('long', 27, 0, 203, 40, 'r')) +
    K(1, cut('long', -22.5, -340, 45, 456, 't'), cut('long', -22.5, -590, 45, 205, 'b')) + zig(-48, 48, -340) + zig(-48, 48, -385) + cable(-300) + cable(-530) + K(3, steel([-27, 116, 54, 4], [-27, 56, 4, 64], [23, 56, 4, 64]), bolt(-27, 27, 86, 4)) + zag(-22, 262, -230) + zag(-22, 262, 230) +
    dimV(f, -270, [0, -300, -530, -590], ['300', '540', '60'], 24) + dimV(f, 272, [0, 40, 120, 240], [], -24) + dimH(f, -622, [-22.5, 22.5], [45], 22); };

  // ---- solids for the axonometric views: [x, y, z, dx, dy, dz]; rods stand upright: [x, y, z, r, h]
  const S3 = Math.sqrt(3) / 2, iso = (x, y, z) => [(x - y) * S3, (x + y) / 2 - z];
  function scene(parts, t, active, seenAt) {
    const items = [];
    parts.forEach((q, i) => { const [a, b, c] = (q.go || [0, 0, 0]).map(v => v * t);
      const [ox, oz, oy = -1e9] = q.out ? q.out(t) : [-1e9, -1e9];
      (q.box || []).forEach(([x, y, z, u, v, w]) => { const m = { i, k: q.k, lo: [Math.max(ox, x + a), Math.max(oy, y + b), Math.max(oz, z + c)], hi: [x + a + u, y + b + v, z + c + w], tone: q.tone }; if (m.lo[0] < m.hi[0] && m.lo[1] < m.hi[1] && m.lo[2] < m.hi[2]) items.push(m); });
      (q.rod || []).forEach(([x, y, z, r, h, thread]) => { const cut = Math.max(0, oz - z - c); z += cut; h -= cut; if (h > 0) items.push({ i, k: q.k, rod: [x + a, y + b, z + c, r, h, thread], lo: [x + a - r, y + b - r, z + c], hi: [x + a + r, y + b + r, z + c + h] }); }); });
    items.forEach(m => { m.s = [[0, 1], [0, 2], [1, 2]].map(([a, b]) => [m.lo[a] - m.hi[b], m.hi[a] - m.lo[b]]); m.after = []; });
    // whatever lies behind, to the left or below is drawn first
    const behind = (a, b) => [0, 1, 2].some(j => a.hi[j] <= b.lo[j] + .01);
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) { const a = items[i], b = items[j];
      if (a.s.some((r, q) => r[1] <= b.s[q][0] + .01 || b.s[q][1] <= r[0] + .01)) continue;
      const ab = behind(a, b), ba = behind(b, a); if (ab && !ba) b.after.push(a); else if (ba && !ab) a.after.push(b); else if (!ab && !ba) b.after.push(a); }
    const out = [], visit = m => { if (m.done) return; m.done = true; m.after.forEach(visit); out.push(m); }; items.forEach(visit);
    if (seenAt) seenAt.push(...out);
    return out.map(m => { const c = active === String(m.k) ? ' class="k-on"' : '', P = (...v) => iso(...v).map(n1).join(' '); let s;
      if (m.rod) { const [x, y, z, r, h, thread] = m.rod, [a, b] = iso(x, y, z), w = r * 1.2247, e = r * .7071, top = b - h;
        s = p(`M${n1(a - w)} ${n1(top)}V${n1(b)}A${n1(w)} ${n1(e)} 0 0 0 ${n1(a + w)} ${n1(b)}V${n1(top)}`, 'k-body') + (thread ? p([...Array(Math.floor(h / 9))].map((_, i) => `M${n1(a - w)} ${n1(top + 5 + i * 9)}A${n1(w)} ${n1(e)} 0 0 0 ${n1(a + w)} ${n1(top + 5 + i * 9)}`).join(''), 'k-fine') : '') + `<ellipse class="k-body" cx="${n1(a)}" cy="${n1(top)}" rx="${n1(w)}" ry="${n1(e)}"/>`;
      } else { const [x0, y0, z0] = m.lo, [x1, y1, z1] = m.hi;
        s = `<path class="k-side${m.tone ? ' k-dark' : ''}" d="M${P(x1, y0, z1)}L${P(x1, y1, z1)}L${P(x1, y1, z0)}L${P(x1, y0, z0)}z"/><path class="k-front${m.tone ? ' k-dark' : ''}" d="M${P(x0, y1, z1)}L${P(x1, y1, z1)}L${P(x1, y1, z0)}L${P(x0, y1, z0)}z"/><path class="k-top" d="M${P(x0, y0, z1)}L${P(x1, y0, z1)}L${P(x1, y1, z1)}L${P(x0, y1, z1)}z"/>` +
          p(`M${P(x0, y1, z1)}L${P(x1, y1, z1)}L${P(x1, y0, z1)}M${P(x1, y1, z1)}L${P(x1, y1, z0)}`, 'k-edge') + p(`M${P(x0, y0, z1)}L${P(x1, y0, z1)}L${P(x1, y0, z0)}L${P(x1, y1, z0)}L${P(x0, y1, z0)}L${P(x0, y1, z1)}z`, 'k-outline'); }
      return `<g data-k="${m.k}"${c}>${s}</g>`; }).join('');
  }
  const many = (from, step, count, make) => [...Array(count)].map((_, i) => make(from + step * i));
  const support = (x, y, up) => [ // one foot of the deck, simplified for the large views
    { k: 7, box: [[x - 150, y - 150, -660, 300, 300, 260]] }, { k: 6, go: [0, 0, up * .5], tone: 1, box: [[x - 100, y - 100, -400, 200, 200, 12]], rod: [[x, y, -388, 30, 100]] }, { k: 6, go: [0, 0, up * .5], rod: [[x, y, -288, 15, 50, 1]] }, { k: 6, go: [0, 0, up * .5], tone: 1, box: [[x - 70, y - 70, -238, 140, 140, 12]] },
    { k: 5, go: [0, 0, up], box: [[x - 60, y - 60, -226, 120, 120, 220]] }, { k: 4, go: [0, 0, up * 1.45], tone: 1, box: [[x - 60, y - 60, -6, 120, 120, 6], [x - 56, y - 60, 0, 6, 120, 90], [x + 50, y - 60, 0, 6, 120, 90]] }];
  const axo = {
    3: { axes: [[0, 0]], parts: [{ k: 7, go: [0, 0, 190], out: () => [-1e9, 0], tone: 1, box: [[-4, -45, -170, 8, 90, 170]] }, { k: 9, box: [[-60, -60, -330, 120, 120, 330]] }, { k: 5, go: [0, 0, 190], tone: 1, box: [[-60, -60, 0, 120, 120, 6], [-56, -60, 6, 6, 120, 90], [50, -60, 6, 6, 120, 90]] }, { k: 8, go: [170, 0, 0], out: () => [60, -1e9], box: [[-62, -6, -66, 128, 12, 12], [-62, -6, -132, 128, 12, 12]] }, { k: 6, go: [190, 0, 190], out: () => [56, -1e9], tone: 1, box: [[-64, -36, 46, 130, 12, 12], [-64, 24, 46, 130, 12, 12]] },
      { k: 4, go: [0, 0, 470], box: [[-50, -330, 6, 100, 660, 120]] }, { k: 2, go: [0, 0, 610], box: [[-330, -275, 126, 660, 50, 80], [-330, 225, 126, 660, 50, 80]] }, { k: 1, go: [0, 0, 750], box: many(-330, 145, 5, x => [x, -330, 206, 140, 660, 40]) }],
      at: [[1, 1, 180, 0, 246], [2, 1, 330, 250, 170], [4, 1, 50, 300, 70], [5, -1, -20, 60, 40], [6, 1, 66, 30, 52], [7, -1, 4, 45, -120], [8, 1, 66, 0, -60], [9, -1, 0, 60, -260]] },
    4: { axes: [[0, 0]], parts: [{ k: 10, go: [0, 0, -90], tone: 1, box: [[-190, -190, -430, 380, 380, 3]] }, { k: 9, box: [[-150, -150, -427, 300, 300, 260]] }, { k: 8, go: [0, 0, 250], out: t => [-1e9, -150 + 120 * t], rod: [-75, 75].flatMap(x => [-75, 75].flatMap(y => [[x, y, -262, 5, 112, 1], [x, y, -150, 9, 8]])) }, { k: 7, go: [0, 0, 60], tone: 1, box: [[-100, -100, -167, 200, 200, 5]] }, { k: 6, go: [0, 0, 120], tone: 1, box: [[-100, -100, -162, 200, 200, 12]] }, { k: 6, go: [0, 0, 120], rod: [[0, 0, -150, 30, 88]] },
      { k: 4, go: [0, 0, 420], out: t => [-1e9, -62 + 120 * t], rod: [[0, 0, -110, 15, 50, 1]] }, { k: 5, go: [0, 0, 310], rod: [[0, 0, -60, 27, 18]] }, { k: 4, go: [0, 0, 420], rod: [[0, 0, -42, 15, 30, 1]] }, { k: 2, go: [0, 0, 480], tone: 1, box: [[-70, -70, -12, 140, 140, 12]] }, { k: 1, go: [0, 0, 570], box: [[-60, -60, 0, 120, 120, 260]] }],
      at: [[1, 1, 60, 0, 130], [2, 1, 70, 40, -6], [4, -1, -10, 15, -80], [5, 1, 24, 12, -50], [6, -1, -80, 100, -156], [7, 1, 100, 60, -164], [8, 1, 75, 75, -200], [9, 1, 150, 20, -300], [10, -1, -120, 190, -428]] },
    6: { axes: [[0, 0]], parts: [{ k: 6, box: [[-60, -400, 0, 120, 800, 120]] }, { k: 5, go: [0, 0, 110], box: [[-420, 215, 120, 840, 50, 80], [-420, -265, 120, 840, 50, 80]] }, { k: 3, go: [0, 0, 440], tone: 1, box: [[-27, -60, 120, 54, 120, 4], [-27, -60, 124, 4, 120, 60], [23, -60, 124, 4, 120, 60]] }, { k: 4, go: [0, 0, 230], box: [...many(-420, 145, 2, x => [x, -400, 200, 140, 800, 40]), [-130, -400, 200, 103, 800, 40], [27, -400, 200, 103, 800, 40], ...many(135, 145, 2, x => [x, -400, 200, 140, 800, 40])] },
      { k: 1, go: [0, 0, 640], box: [[-22.5, -22.5, 124, 45, 45, 980]] }, { k: 2, go: [0, 0, 640], tone: 1, box: [500, 770, 1040].flatMap(z => [[-4, -400, z - 4, 8, 377, 8], [-4, 23, z - 4, 8, 377, 8]]) }],
      at: [[1, 1, 22, 0, 900], [2, -1, 0, 260, 770], [3, -1, -23, 56, 122], [4, 1, 380, 100, 240], [5, 1, 420, 240, 160], [6, -1, 0, 400, 60]] },
    7: { axes: [[0, 250], [0, 1750]], parts: [...support(0, 250, 250), ...support(0, 1750, 250), { k: 3, go: [0, 0, 700], box: [[-50, 0, 0, 100, 2000, 120]] }, { k: 2, go: [0, 0, 1060], box: many(0, 487, 5, y => [-870, y, 120, 1740, 50, 80]) }, { k: 1, go: [0, 0, 1500], box: many(-870, 145, 12, x => [x, 0, 200, 140, 2000, 40]) }],
      at: [[1, 1, 600, 500, 240], [2, 1, 870, 20, 160], [3, -1, -20, 2000, 60], [4, -1, 0, 1810, 40], [5, -1, -20, 1810, -110], [6, -1, -40, 1850, -392], [7, -1, -80, 1900, -540]] },
    8: { axes: [], parts: [{ k: 9, box: [[-20, -500, -200, 100, 1000, 120]] }, { k: 8, box: many(-450, 425, 3, y => [-420, y, -80, 900, 50, 80]) }, { k: 7, go: [0, 0, 120], box: [...many(-420, 145, 2, x => [x, -500, 0, 140, 1000, 40]), [-130, -500, 0, 128, 1000, 40], [60, -500, 0, 128, 1000, 40], ...many(193, 145, 2, x => [x, -500, 0, 140, 1000, 40])] },
      { k: 5, go: [0, 0, 230], tone: 1, box: [[0, -500, 0, 58, 1000, 4], [0, -500, 4, 4, 1000, 56], [54, -500, 4, 4, 1000, 56]] }, { k: 6, go: [220, 0, 230], out: () => [58, -1e9], tone: 1, box: [-350, 0, 350].map(y => [-12, y - 6, 26, 82, 12, 12]) },
      { k: 4, go: [-560, 0, 420], box: [[-51, -500, 60, 20, 1000, 1000]] }, { k: 3, go: [-330, 0, 420], box: [[-31, -500, 60, 35, 1000, 1000]] }, { k: 2, go: [0, 0, 420], box: [[4, -500, 4, 50, 1000, 1056]] }, { k: 1, go: [330, 0, 420], box: [[60, -500, 45, 20, 1000, 1015]] }],
      at: [[1, 1, 80, 100, 700], [2, 1, 50, -500, 1040], [3, -1, -20, 500, 760], [4, -1, -44, 500, 500], [5, -1, 20, 500, 30], [6, 1, 70, 0, 32], [7, 1, 440, 300, 40], [8, 1, 480, 0, -40], [9, -1, 20, 500, -140]] },
  };

  // name, what it does, scale on A3, view box and drawing of the section, names of the parts, numbers of the section [part, side, x, y]
  const list = {
    1: { title: 'Roof edge', note: 'The roof falls two per cent to a steel gutter hidden behind the fascia. A gap under the sheet lets the heat out.', scale: 5, box: [-545, -200, 815, 700], draw: roof,
      parts: { 1: 'Galvanized steel sheet', 2: 'Waterproof membrane', 3: 'Batten, 20 mm air gap', 4: 'Timber beam, 60 × 60 mm', 5: 'Insulation, 60 and 35 mm', 6: 'Soffit panel, 20 mm', 7: 'Steel gutter with drip edge', 8: 'Fascia panel, 20 mm', 9: 'Inner wood panel, 20 mm', 10: 'Solid wood panel, 50 mm', 11: 'Outer wood panel, 20 mm' },
      at: [[1, 1, -60, -105], [2, -1, -350, -83], [3, -1, -262, -92], [4, -1, -270, -50], [5, -1, -385, -45], [6, -1, -200, -8], [7, 1, 150, -66], [8, 1, 177, -40], [9, -1, 10, 180], [10, 1, 80, 230], [11, 1, 116, 120]] },
    2: { title: 'Toilet wall', note: 'The water tank and the pipes of the off-grid toilet are hidden in the wall and under the deck.', scale: 10, box: [-1190, -1490, 1510, 1775], draw: wc,
      parts: { 1: 'Outer wood panel, 20 mm', 2: 'Solid wood panel, 50 mm', 3: 'Insulation, 35 and 40 mm', 4: 'Inner wood panel, 20 mm', 5: 'Water tank', 6: 'Water supply', 7: 'Toilet', 8: 'Waste pipe, 85 mm', 9: 'Steel U profile, bolted', 10: 'Deck board, 40 mm', 11: 'Beam, 50 × 80 mm', 12: 'Paper holder' },
      at: [[1, 1, -10, -1180], [2, 1, -45, -1000], [3, -1, -336, -960], [4, -1, -366, -1060], [5, 1, -165, -610], [6, 1, -212, -400], [7, -1, -800, -330], [8, 1, -200, -120], [9, 1, -18, 28], [10, -1, -930, 20], [11, -1, -900, 90], [12, -1, -470, -790]] },
    3: { title: 'Beam and column joint', note: 'One steel bracket holds the main beam and slides into the head of the post. Bolts and pins come out again.', scale: 5, box: [-345, -335, 690, 740], draw: joint,
      parts: { 1: 'Deck board, 40 mm', 2: 'Beam, 50 × 80 mm', 3: 'Stainless steel screw', 4: 'Main beam, 100 × 120 mm', 5: 'Steel bracket, 6 mm', 6: 'Through bolt', 7: 'Steel plate in a slot, 8 mm', 8: 'Steel pin', 9: 'Post, 120 × 120 mm' },
      at: [[1, 1, 140, -220], [2, 1, 150, -160], [3, -1, -28, -186], [4, -1, -30, -96], [5, 1, 53, -80], [6, 1, 60, -52], [7, -1, 0, 100], [8, 1, 58, 62], [9, 1, 35, 230]] },
    4: { title: 'Adjustable foot', note: 'The threaded rod finds the level. The block only rests on the ground, so nothing is dug.', scale: 5, box: [-330, -290, 660, 815], draw: foot,
      parts: { 1: 'Post, 120 × 120 mm', 2: 'Steel head plate, 12 mm', 3: 'Wood screw', 4: 'Threaded rod', 5: 'Lock nut', 6: 'Steel tube on a base plate', 7: 'Rubber pad', 8: 'Anchor', 9: 'Precast concrete ballast', 10: 'Geotextile layer', 11: 'Ancient ground, untouched' },
      at: [[1, 1, 35, -120], [2, 1, 66, 6], [3, -1, -42, -30], [4, -1, -12, 30], [5, 1, 24, 52], [6, -1, -26, 100], [7, 1, 96, 165], [8, 1, 75, 215], [9, 1, 130, 320], [10, 1, 165, 429], [11, -1, -230, 432]] },
    5: { title: 'Fabric fixing', note: 'Two beams grip the post. The fabric folds over their rounded edge and is clamped under a steel strip.', scale: 5, box: [-450, -190, 900, 535], draw: shade,
      parts: { 1: 'Post, 100 × 100 mm', 2: 'Twin beams, 70 × 100 mm', 3: 'Steel angle, 60 × 60 mm', 4: 'Bolt', 5: 'Shade fabric', 6: 'Clamping strip' },
      at: [[1, 1, 30, 240], [2, 1, 100, 60], [3, -1, -100, 103], [4, -1, -62, 136], [5, 1, 209, 114], [6, 1, 95, -8]] },
    6: { title: 'Cable railing', note: 'The baluster drops into a steel profile on the main beam, and three cables run through it.', scale: 5, box: [-345, -690, 700, 970], draw: rail,
      parts: { 1: 'Timber baluster, 45 × 45 mm', 2: 'Steel cable', 3: 'Steel U profile, 4 mm', 4: 'Deck board, 40 mm', 5: 'Beam, 50 × 80 mm', 6: 'Main beam, 100 × 120 mm' },
      at: [[1, 1, 12, -200], [2, 1, 120, -300], [3, -1, -26, 80], [4, -1, -150, 20], [5, 1, 140, 106], [6, -1, -140, 190]] },
    7: { title: 'Deck build-up', note: 'Every layer rests on the one below and is held by bolts, so the deck comes apart in the order it went up.', scale: 0, parts: { 1: 'Deck boards, 140 × 40 mm', 2: 'Beams, 50 × 80 mm, every 50 cm', 3: 'Main beam, 100 × 120 mm', 4: 'Steel bracket', 5: 'Post, 120 × 120 mm', 6: 'Adjustable foot', 7: 'Precast concrete ballast' } },
    8: { title: 'Wall on the deck', note: 'The solid panel slots into a steel profile. Insulation and thin panels close it on both sides.', scale: 0, parts: { 1: 'Outer wood panel, 20 mm', 2: 'Solid wood panel, 50 mm', 3: 'Insulation, 35 mm', 4: 'Inner wood panel, 20 mm', 5: 'Steel U profile, 4 mm', 6: 'Through bolt', 7: 'Deck boards, 40 mm', 8: 'Beams, 50 × 80 mm', 9: 'Main beam, 100 × 120 mm' } },
  };
  // where each detail sits on each drawing
  const pins = {
    t_plan: { 1: [880, 640], 2: [818, 575], 5: [643, 770], 6: [1122, 740], 7: [545, 640], 8: [860, 697] },
    t_frame: { 3: [709, 503], 4: [510, 641], 7: [545, 740] },
    t_long: { 1: [1320, 8], 2: [1231, 130], 3: [1064, 172], 4: [866, 192], 5: [423, 10], 6: [585, 130], 7: [690, 156], 8: [1021, 150] },
    t_cross: { 1: [842, 8], 3: [755, 172], 4: [1040, 200], 5: [1156, 10], 6: [410, 130], 7: [500, 156], 8: [1047, 150] },
    t_ramp: { 3: [776, 172], 4: [1388, 205], 5: [1064, 10], 6: [267, 152], 7: [700, 156] },
    t_shade: { 4: [911, 400], 5: [650, 20], 6: [981, 250], 7: [800, 311] },
    t_wcplan: { 2: [4205, 3745], 8: [5022, 3560] },
    t_wc: { 1: [5275, 35], 2: [4905, 560], 3: [4168, 645], 4: [4255, 790], 7: [4500, 622], 8: [5025, 610] },
  };
  const near = { t_plan: 260, t_frame: 260, t_long: 360, t_cross: 360, t_ramp: 360, t_shade: 420, t_wcplan: 900, t_wc: 900 };

  // one set of details for each project
  function kit(list, axo, pins, near, first) {
  // the frame of an axonometric view: room for the parts both together and apart, and for the numbers
  Object.values(axo).forEach(a => {
    const b = [1e9, 1e9, -1e9, -1e9];
    for (const t of [0, 1]) for (const q of a.parts) { const g = (q.go || [0, 0, 0]).map(v => v * t); for (const [x, y, z, u, v, w] of [...(q.box || []), ...(q.rod || []).map(([x, y, z, r, h]) => [x - r, y - r, z, 2 * r, 2 * r, h])]) for (const i of [0, 1]) for (const j of [0, 1]) for (const k of [0, 1]) { const [X, Y] = iso(x + g[0] + u * i, y + g[1] + v * j, z + g[2] + w * k); b[0] = Math.min(b[0], X); b[1] = Math.min(b[1], Y); b[2] = Math.max(b[2], X); b[3] = Math.max(b[3], Y); } }
    const w = b[2] - b[0], h = b[3] - b[1], f = size([0, 0, w * 1.12, h * 1.04]); a.f = f; a.box = [b[0] - f * 3.6, b[1] - f, w + f * 7.2, h + f * 2].map(n1); a.sides = [b[0] - f * 2.6, b[2] + f * 2.6];
    const spot = (q, t) => { const g = (a.parts.find(r => r.k === q[0]).go || [0, 0, 0]).map(v => v * t); return [q[0], q[1], ...iso(q[2] + g[0], q[3] + g[1], q[4] + g[2])]; };
    a.spots = t => a.at.map(q => spot(q, t));
    a.inSight = (t, order) => new Set(a.at.filter(q => { const g = (a.parts.find(r => r.k === q[0]).go || [0, 0, 0]).map(v => v * t), [x, y, z] = [2, 3, 4].map((c, i) => q[c] + g[i]), at = [x - y, x - z, y - z]; const top = order.filter(m => m.s.every((r, i) => at[i] > r[0] + 2 && at[i] < r[1] - 2)).pop(); return !top || top.k === q[0]; }).map(q => q[0])); a.order = a.spots(1).sort((u, v) => u[3] - v[3]).map(q => q[0]);
  });
  const axoInner = (n, t, active) => { const a = axo[n], lines = a.axes.map(([x, y]) => { const [X, Y] = iso(x, y, -400), top = iso(x, y, 200 + Math.max(...a.parts.map(q => q.go?.[2] || 0)) * t)[1]; return line(X, Y, X, top, 'k-axis'); }).join(''); const order = [], solids = scene(a.parts, t, active, order), clear = a.inSight(t, order); return lines + solids + keys(a.f, ...a.sides, a.spots(t).filter(q => clear.has(q[0])), a.order); };
  const has = (n, view) => view === 'axo' ? !!axo[n] : !!list[n].draw;
  function svg(n, view = list[n].draw ? 'section' : 'axo', t = 1, style = '') {
    const d = list[n], b = view === 'axo' ? axo[n].box : d.box, f = size(b);
    return `<svg class="k" ${style} viewBox="${b.join(' ')}" role="img" aria-label="${say('Detail {n}', { n })}, ${low(say(d.title))}, ${say(view === 'axo' ? 'axonometric view' : 'section with dimensions in millimetres')}">${view === 'axo' ? axoInner(n, t) : d.draw(f) + keys(f, b[0] + f * .9, b[0] + b[2] - f * .9, d.at)}</svg>`;
  }
  const shown = (n, view) => (view === 'axo' ? axo[n].at : list[n].at).map(q => q[0]).sort((a, b) => a - b);

  function mount(board, go) {
    const $ = s => board.querySelector(s), bench = $('.bench'), sheet = bench.querySelector('.sheet'), layer = $('.pins'), panel = $('.detail'), row = $('[data-group=Details]');
    const drawing = panel.querySelector('.sheet'), parts = panel.querySelector('.detail-parts'), views = [...panel.querySelectorAll('[data-view]')], apart = panel.querySelector('.detail-apart'), slider = apart.querySelector('input');
    const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
    let name, open = null, view = 'section', active = null, art, full, now, frame, spin;
    const place = () => {
      if (!art) return;
      const k = art.getScreenCTM(), o = layer.getBoundingClientRect(), s = sheet.getBoundingClientRect();
      [...layer.children].forEach(b => {
        const [x, y] = pins[name][b.dataset.n], X = k.a * x + k.e, Y = k.d * y + k.f;
        b.style.transform = `translate(${X - o.left}px,${Y - o.top}px)`;
        b.hidden = X < s.left - 4 || X > s.right + 4 || (open && (Y < s.top || Y > s.bottom));
      });
    };
    const look = v => { now = v; art.setAttribute('viewBox', v.join(' ')); art.style.setProperty('--z', open ? Math.min(1, v[2] / (art.clientWidth || 1300) / (full[2] / 1300)) : 1); place(); };
    // widen a box until it has the proportions of the space it is shown in
    const fit = ([x, y, w, h]) => { const a = art.clientWidth / art.clientHeight || 1.6, W = Math.max(w, h * a), H = W / a; return [x + (w - W) / 2, y + (h - H) / 2, W, H]; };
    const around = () => { const [x, y] = pins[name][open], w = near[name], h = w * (art.clientHeight / art.clientWidth || .6); return [x - w / 2, y - h / 2, w, h]; };
    const run = (ms, each) => { const t0 = performance.now(), step = t => { const q = Math.min(1, (t - t0) / ms); each(1 - (1 - q) ** 3); return q < 1; }; return step; };
    const fly = to => {
      cancelAnimationFrame(frame);
      if (calm || document.hidden) return look(to);
      const from = fit(now), step = run(700, e => look(from.map((v, i) => v + (to[i] - v) * e))), loop = t => { if (step(t)) frame = requestAnimationFrame(loop); };
      frame = requestAnimationFrame(loop);
    };

    // the detail itself: one drawing, its list of parts, and the slider for the axonometric view
    const light = k => {
      active = k;
      drawing.querySelectorAll('[data-k]').forEach(g => g.classList.toggle('k-on', g.dataset.k === k));
      parts.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k));
    };
    const pose = t => { slider.value = Math.round(t * 100); const s = drawing.querySelector('svg'); if (s) { s.innerHTML = axoInner(open, t, active); } };
    const draw = play => {
      cancelAnimationFrame(spin); active = null;
      if (!has(open, view)) view = view === 'axo' ? 'section' : 'axo';
      const d = list[open], both = has(open, 'axo') && has(open, 'section'), axon = view === 'axo';
      views.forEach(b => { b.parentNode.hidden = !both; b.setAttribute('aria-pressed', b.dataset.view === view); });
      panel.querySelector('.detail-no').textContent = `${say('Detail {n}', { n: open })}, ${axon ? say('axonometric view') : say('1:{n} on A3, dimensions in millimetres', { n: d.scale })}`;
      drawing.innerHTML = svg(open, view, axon && play && !calm ? 0 : 1);
      parts.innerHTML = shown(open, view).map(k => `<li><button type="button" data-k="${k}"><span>${k}</span><span>${say(d.parts[k])}</span></button></li>`).join('');
      apart.hidden = !axon; slider.value = 100;
      if (axon && play && !calm) { slider.value = 0; const step = run(1300, pose), wait = performance.now() + 350, loop = t => { if (t < wait) { spin = requestAnimationFrame(loop); return; } spin = requestAnimationFrame(q => { const s = run(1300, pose), go2 = r => { if (s(r)) spin = requestAnimationFrame(go2); }; go2(q); }); }; spin = requestAnimationFrame(loop); }
    };
    const over = e => { const g = e.target.closest?.('[data-k]'); light(g && panel.contains(g) ? g.dataset.k : null); };
    for (const box of [drawing, parts]) { box.addEventListener('pointerover', over); box.addEventListener('pointerleave', () => light(null)); }
    parts.addEventListener('focusin', over); parts.addEventListener('focusout', () => light(null)); parts.addEventListener('click', over);
    slider.addEventListener('input', () => { cancelAnimationFrame(spin); pose(slider.value / 100); });
    views.forEach(b => b.addEventListener('click', () => { view = b.dataset.view; draw(true); }));

    const mark = () => {
      row.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.n === open));
      [...layer.children].forEach(b => b.setAttribute('aria-expanded', b.dataset.n === open));
      board.dispatchEvent(new CustomEvent('detail', { detail: open }));
    };
    const show = (n, fresh = true) => {
      open = String(n);
      bench.classList.add('open'); panel.hidden = false;
      panel.querySelector('h4').textContent = say(list[open].title); panel.querySelector('.detail-note').textContent = say(list[open].note);
      if (fresh) { view = 'section'; draw(true); }
      mark(); if (art) fly(around());
    };
    const close = () => { if (!open) return; cancelAnimationFrame(spin); open = null; bench.classList.remove('open'); panel.hidden = true; mark(); if (art) { cancelAnimationFrame(frame); look(full); } };
    let asked = null;
    const pick = n => { if (pins[name]?.[n]) show(n); else { asked = n; go(first); } };
    Object.keys(list).forEach(n => { const b = document.createElement('button'); b.type = 'button'; b.dataset.n = b.textContent = n; b.title = say(list[n].title); b.setAttribute('aria-label', `${say('Detail {n}', { n })}, ${low(say(list[n].title))}`); b.addEventListener('click', () => pick(n)); row.append(b); });
    panel.querySelector('.detail-close').addEventListener('click', () => { const n = open; close(); layer.querySelector(`[data-n="${n}"]`)?.focus({ preventScroll: true }); });
    board.addEventListener('keydown', e => { if (e.key === 'Escape' && open && !document.querySelector('.viewer').open) { e.stopPropagation(); close(); } });
    sheet.addEventListener('scroll', place, { passive: true });
    new ResizeObserver(() => { if (!art) return; if (open) { cancelAnimationFrame(frame); look(around()); } else place(); }).observe(sheet);
    mark();
    // called whenever the board has drawn another sheet
    const redraw = sheetName => {
      cancelAnimationFrame(frame);
      name = sheetName; art = sheet.querySelector('svg'); if (!art) return;
      full = now = art.getAttribute('viewBox').split(' ').map(Number); art.dataset.full = full.join(' ');
      layer.replaceChildren(...Object.keys(pins[name]).map(n => {
        const b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.innerHTML = `<i>${n}</i><span>${say(list[n].title)}</span>`; b.setAttribute('aria-label', `${say('Open detail {n}', { n })}, ${low(say(list[n].title))}`);
        b.addEventListener('click', () => open === n ? close() : show(n)); return b;
      }));
      if (asked) { const n = asked; asked = null; show(n); } else if (open && pins[name][open]) show(open, false); else { if (open) close(); mark(); look(full); }
    };
    return Object.assign(redraw, { pick, close });
  }
  return { list, svg, has, shown, axo, mount };
  }
  const tracce = kit(list, axo, pins, near, 't_long');
  window.DETAILS = { ...tracce, tracce, kit, tools: { p, line, rect, K, cut, steel, zig, zag, axis, screw, hatch, dimH, dimV, many } };
})();
