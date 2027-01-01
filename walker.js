// A person climbing the stair. Feet are planted on real treads and the legs are solved from there,
// so the silhouette reads correctly from every side, including from above in the plan.
window.Walker = (() => {
  const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  const len = a => Math.hypot(a[0], a[1], a[2]);
  const smooth = t => t * t * (3 - 2 * t);
  const THIGH = 0.45, SHIN = 0.44, STANCE = 0.6, REACH = 0.54;

  // u: position in treads (moves up by one per step). place(tread, radius, height) returns a point in the world.
  function pose(u, radius, place, opt) {
    const limbs = [], limb = (a, b, ra, rb) => limbs.push([a, b, ra, rb]);
    const body = u + 0.5 - REACH, line = body - 0.5; // smooth ramp through the tread centres
    const bob = Math.cos(u * 2 * Math.PI) * -0.014;
    const at = (tread, side, h) => place(tread, radius + side, h, line);
    const up = [0, 1, 0], here = at(body, 0, 0), ahead = sub(at(body + 0.3, 0, 0), here); ahead[1] = 0;
    const fwd = ahead.map(v => v / len(ahead)), out = sub(at(body, 1, 0), here);
    const point = (f, s, h) => add(add(add(here, fwd, f), out, s), up, h + bob);

    const hip = 0.9, sway = Math.sin(u * Math.PI) * 0.018;
    [0, 1].forEach(o => {
      const side = o ? 0.085 : -0.085, cyc = (u - o) / 2, n = Math.floor(cyc) * 2 + o, p = cyc - Math.floor(cyc);
      let tread = n + 0.5, lift = 0, base = n, heel = 0;
      if (p > STANCE) {
        const t = (p - STANCE) / (1 - STANCE), m = smooth(t);
        tread += 2 * m; base = n + 2 * smooth(Math.min(1, t * 1.35)); lift = Math.sin(t * Math.PI) * 0.09; heel = (1 - t) * 0.11;
      } else heel = Math.max(0, (p - 0.32) / (STANCE - 0.32)) * 0.11;
      const sole = place(tread, radius + side, lift, base);
      const ankle = add(add(sole, up, 0.075 + heel), fwd, heel * 0.55 - 0.05);
      const toe = add(add(sole, up, 0.03), fwd, 0.13);
      const root = point(0, side + sway, hip);
      // two-bone leg, knee forward
      let d = sub(ankle, root), L = Math.min(len(d), THIGH + SHIN - 0.004); d = d.map(v => v / len(d));
      const foot = add(root, d, L), x = (THIGH * THIGH - SHIN * SHIN + L * L) / (2 * L), y = Math.sqrt(Math.max(0, THIGH * THIGH - x * x));
      const dot = fwd[0] * d[0] + fwd[1] * d[1] + fwd[2] * d[2]; let bend = add(fwd, d, -dot); bend = bend.map(v => v / len(bend));
      const knee = add(add(root, d, x), bend, y);
      limb(root, knee, 0.102, 0.071); limb(knee, foot, 0.071, 0.056); limb(add(foot, fwd, -0.03), toe, 0.052, 0.036);
      // opposite arm
      const swing = -Math.cos((u - o) * Math.PI) * 0.36, sh = o ? 0.165 : -0.165;
      const shoulder = point(0.115, sh + sway, 1.36);
      const elbow = add(add(shoulder, up, -0.28 * Math.cos(swing)), fwd, 0.28 * Math.sin(swing));
      const hand = add(add(elbow, up, -0.25 * Math.cos(swing + 0.45)), fwd, 0.25 * Math.sin(swing + 0.45));
      limb(shoulder, elbow, 0.066, 0.053); limb(elbow, hand, 0.05, 0.036);
    });
    const pelvis = point(0, sway, hip + 0.02), chest = point(0.1, sway, 1.29);
    limb(point(0, -0.07 + sway, hip), point(0, 0.07 + sway, hip), 0.115, 0.115);
    limb(pelvis, chest, opt.coat ? 0.14 : 0.13, 0.142);
    limb(point(0.115, -0.13 + sway, 1.35), point(0.115, 0.13 + sway, 1.35), 0.078, 0.078);
    limb(point(0.11, sway, 1.375), point(0.155, sway, 1.51), 0.098, 0.058);
    limb(point(0.2, sway, 1.545), point(0.17, sway, 1.615), 0.066, 0.1);
    if (opt.coat) limb(point(0, sway, hip + 0.06), point(-0.02, sway, 0.64), 0.12, 0.165);
    if (opt.bun) limb(point(0.075, sway, 1.67), point(0.055, sway, 1.68), 0.052, 0.052);
    if (opt.pack) limb(point(-0.1, sway, 1.06), point(-0.04, sway, 1.3), 0.115, 0.095);
    return limbs;
  }

  // each limb becomes a rounded, tapered shape facing the camera; view() maps world to camera space
  function shapes(limbs, view, into) {
    const S = 7;
    for (const [a, b, ra, rb] of limbs) {
      const A = view(a), B = view(b), dx = B[0] - A[0], dy = B[1] - A[1], ang = Math.atan2(dy, dx), ring = [];
      for (let i = 0; i <= S; i++) { const t = ang + Math.PI / 2 + i / S * Math.PI; ring.push([A[0] + Math.cos(t) * ra, A[1] + Math.sin(t) * ra, A[2]]); }
      for (let i = 0; i <= S; i++) { const t = ang - Math.PI / 2 + i / S * Math.PI; ring.push([B[0] + Math.cos(t) * rb, B[1] + Math.sin(t) * rb, B[2]]); }
      for (let i = 1; i < ring.length - 1; i++) for (const q of [ring[0], ring[i], ring[i + 1]]) into.push(q[0], q[1], q[2], 0, 0, 0);
    }
    return into;
  }
  return { pose, shapes };
})();
