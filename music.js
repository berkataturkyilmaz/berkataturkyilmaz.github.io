// The sound of each project, synthesised in the browser. 'NU SPOT is a small tune from a Naples lane.
// The other four are not tunes: they are the air of a place, its material, and a few things that happen there.
// Time, including every change of scene, lives on the audio clock.
window.Music = (ctx, out) => {
  const SR = ctx.sampleRate, hz = m => 440 * 2 ** ((m - 69) / 12);
  let seed = 193;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const vary = (v, amount = .07) => v * (1 + amount * (2 * rnd() - 1));
  const gain = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
  const filter = (type, f, q) => {
    const k = ctx.createBiquadFilter(); k.type = type; k.frequency.value = f; k.Q.value = q; return k;
  };
  const master = gain(1); master.connect(out);

  // Each line of four (eight in Naples) is a phrase. Positions and lengths in eighths.
  // Chord letters index voicings locally. First pitch is always the bass.
  const pieces = {
    tracce: { scene: true, bpm: 60, unit: 1, beats: 4, penta: [57,59,62,64,69], level: 1.35, room: [2.8,0.043,1500,0.62] },
    nuspot: {
      bpm: 76, unit: 3, beats: 2, penta: [55,58,60,62,65], level: .91,
      room: [1.24, .019, 2130, .32],
      chords: {
        a:[46,53,62,67], b:[43,53,58,62], c:[39,55,58,62], d:[41,51,57,60],
        e:[46,53,58,62], f:[48,55,58,63], g:[41,53,58,60], h:[50,53,57,60],
        i:[39,55,60,63], j:[45,53,60,65], k:[43,55,58,65]
      },
      score: [
        ['a','1:65:1 2:67:1 3:70:3'], ['b','0:72:1 1:70:2 3:69:1'], ['c','0:67:3 4:62:2'], ['d','1:65:3'],
        ['b','0:62:2 2:65:1 3:67:2'], ['f','1:70:2 3:67:1 4:63:2'], ['g','0:65:4'], ['d',''],
        ['a','0:65:2 2:67:1 3:70:2 5:72:1'], ['b','0:74:3 3:70:2'], ['c','0:67:2 3:70:2'], ['d','0:69:3 4:65:1'],
        ['h','1:65:2 3:69:2'], ['b','0:70:3 4:67:1'], ['f','0:63:2 2:65:1 3:67:2'], ['d','0:65:3'],
        ['i','0:72:4 4:70:1'], ['j','0:69:2 3:65:2'], ['k','0:67:3 3:70:2 5:72:1'], ['h','0:74:4'],
        ['c','1:74:2 3:70:2'], ['f','0:72:3 4:67:2'], ['g','1:65:2 3:60:2'], ['d',''],
        ['a','1:65:1 2:67:1 3:70:3'], ['b','0:72:1 1:70:2 3:69:1 4:67:2'], ['c','0:62:2 3:67:2'], ['d','1:65:3'],
        ['i','0:63:2 2:65:1 3:67:2'], ['d','0:69:2 3:65:2'], ['e','0:62:2 2:60:1 3:58:3'], ['a','']
      ]
    },
    rimadesio: { scene: true, bpm: 60, unit: 1, beats: 4, penta: [56,59,61,64,66], level: 2.8, room: [3.1,0.02,2600,0.7] },
    serin: { scene: true, bpm: 60, unit: 1, beats: 4, penta: [55,57,59,62,64], level: 1.7, room: [1.4,0.03,1900,0.36] },
    aquilonia: { scene: true, bpm: 60, unit: 1, beats: 4, penta: [55,57,60,62,64], level: 2.3, room: [2.1,0.036,1900,0.45] }
  };

  // Sustained voices.
  const wave = a => ctx.createPeriodicWave(new Float32Array(a.length + 1), new Float32Array([0,...a]), { disableNormalization: true });
  const waves = {
    bass: wave([1,.39,.2,.08]), sub: wave([1,.26,.12]), veil: wave([1,.22,.07,.04]),
    flute: wave([1,.14,.08,.018]), reed: wave([1,.17,.42,.09,.13,.04,.05]),
    motor: wave([1,.45,.58,.23,.26,.15,.12])
  };
  const noise = ctx.createBuffer(1, SR * 3, SR);
  const longest = Math.max(...Object.values(pieces).map(p => p.room[0]));
  const data = new Float32Array(2 * Math.ceil(SR * longest));
  for (let i = 0, x = 81717; i < data.length; i++) {
    x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
    data[i] = x / 2147483648;
  }
  noise.copyToChannel(data.subarray(0, noise.length), 0);

  // One continuous stereo IR per score. Loading a long ConvolverNode can block
  // a frame, so load one slice per tick, with exact feed-forward offsets.
  const block = Math.ceil(SR * .35 / 128) * 128;
  function room(b) {
    const p = b.piece, n = Math.round(p.room[0] * SR);
    if (!p.ir) p.ir = { slices: [], low: [0,0] };
    const inputs = [b.mix], send = gain(p.room[3]), mute = gain(0);
    send.connect(b.bus);
    for (let offset = block; offset < n; offset += block) {
      const delay = ctx.createDelay(.5);
      delay.delayTime.value = block / SR;
      inputs[inputs.length - 1].connect(delay); inputs.push(delay);
    }
    // Keep the whole line running while the tail is built.
    inputs[inputs.length - 1].connect(mute); mute.connect(send);
    b.reflections = [...inputs.slice(1), mute, send];
    b.room = { inputs, send, n, next: 0 };
  }
  function impulse(p, offset, n) {
    const [,gap,color] = p.room, { low } = p.ir;
    const ir = ctx.createBuffer(2, Math.min(block, n - offset), SR);
    const start = Math.round(SR * gap), span = n - start;
    const alpha = 1 - Math.exp(-2 * Math.PI * color / SR);
    const scale = .46 * Math.sqrt(42 / span);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch), base = ch * n + offset, end = n - offset;
      let y = low[ch];
      for (let i = Math.max(0, start - offset), len = d.length; i < len; i++) {
        const a = (end - i) / span;
        y += (data[base + i] - y) * alpha * (.19 + .81 * a * a);
        d[i] = y * scale * a * a * a;
      }
      if (!offset) {
        const fade = SR * .012;
        for (let i = 0; i < fade; i++) d[start + i] *= i / fade;
      }
      low[ch] = y;
    }
    return ir;
  }
  function loadRoom(b) {
    // On the very first fade-in, bring in the room one tick after the
    // instruments. During a bridge there is time to prepare it in advance.
    if (!b.room) {
      if (b.at <= ctx.currentTime + .02 && !b.opening) { b.opening = true; return; }
      room(b);
      if (b.opening) {
        const a = b.room.send.gain;
        a.setValueAtTime(0, ctx.currentTime);
        a.linearRampToValueAtTime(b.piece.room[3], ctx.currentTime + .24);
      }
    }
    const r = b.room, slices = b.piece.ir.slices;
    if (r.next === r.inputs.length) return;
    const i = r.next++, hall = ctx.createConvolver();
    hall.normalize = false;
    if (!slices[i]) slices[i] = impulse(b.piece, i * block, r.n);
    hall.buffer = slices[i];
    r.inputs[i].connect(hall); hall.connect(r.send); b.reflections.push(hall);
  }
  function layer(name, at, bridge) {
    const piece = pieces[name], mix = gain(1), bus = gain(bridge ? 1 : piece.level), volume = gain(0);
    mix.connect(bus); bus.connect(volume); volume.connect(master);
    const eighth = 60 / piece.bpm / piece.unit, bar = 60 / piece.bpm * piece.beats;
    const b = { name, piece, at, bridge, mix, bus, volume, eighth, bar, n: 0, live: new Set(), plucks: [], due: {} };
    return b;
  }
  function start(b, s, t, end, dest) {
    b.live.add(s);
    s.onended = () => { s.disconnect(); b.live.delete(s); };
    s.connect(dest);
    if (s.loop) s.start(t, rnd() * (s.buffer.duration - .1)); else s.start(t);
    if (end) s.stop(end);
    return s;
  }
  function dispose(b) {
    b.volume.disconnect(); b.bus.disconnect(); b.mix.disconnect();
    b.reflections?.forEach(n => n.disconnect());
    b.live.forEach(s => { s.stop(); s.disconnect(); s.onended = null; });
    b.live.clear();
  }
  function osc(b, kind, f, t, end, dest, cents = 0) {
    const o = ctx.createOscillator();
    if (kind) o.setPeriodicWave(waves[kind]);
    o.frequency.value = f; o.detune.value = cents;
    return start(b, o, t, end, dest);
  }
  function hiss(b, t, end, dest, f, q = .85) {
    const s = ctx.createBufferSource(), k = filter('bandpass', f, q);
    s.buffer = noise; s.loop = true; k.connect(dest);
    start(b, s, t, end, k); return k;
  }
  function pan(dest, pos) {
    if (!pos) return dest;
    const p = ctx.createStereoPanner(); p.pan.value = pos; p.connect(dest); return p;
  }
  // An exact release, also for the last note before a rest.
  function env(dest, t, d, v, attack, sustain, release) {
    const g = gain(0), a = g.gain, r = Math.min(d * .35, attack);
    a.setValueAtTime(0, t); a.linearRampToValueAtTime(v, t + r);
    a.exponentialRampToValueAtTime(v * sustain, t + d - Math.min(release, (d - r) * .64));
    a.linearRampToValueAtTime(0, t + d); g.connect(dest); return g;
  }
  function hold(b, kind, m, t, d, v, pos = 0) {
    {
      // Tie a pedal across bar lines. Different pitches crossfade for 240 ms.
      const end = t + b.bar, level = v * .86;
      let note = b.bass;
      if (note && note.m === m && Math.abs(t - note.end) < .04 && ctx.currentTime < note.end) {
        note.a.cancelScheduledValues(note.end);
      } else {
        const g = gain(0); g.connect(b.bus);
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(level, t + .24);
        note = b.bass = { m, a: g.gain, o: osc(b, kind, hz(m), t, 0, g) };
      }
      note.end = end;
      note.a.setValueAtTime(level, end); note.a.linearRampToValueAtTime(0, end + .24);
      note.o.stop(end + .24);
      return;
    }
  }
  // A displaced string with a short, noisy pick contact. The comb notch
  // follows the picking position, the loop filter damps the upper partials.
  const strings = {
    nylon: { decay: 3.4, loss: .42, pick: .17, edge: .28, body: 205, cut: 3140, level: 1.19 },
    mando: { decay: 1.5, loss: .22, pick: .11, edge: .62, body: 420, cut: 3650, level: 1.19 }
  };
  const shelf = new Map();
  function string(kind, m) {
    const { decay, loss, pick, edge } = strings[kind], f = hz(m);
    const period = Math.max(8, Math.floor(SR / f - loss)), point = Math.round(period * pick);
    const buffer = ctx.createBuffer(1, Math.ceil(SR * decay * .74), SR);
    const d = buffer.getChannelData(0), raw = new Float32Array(period);
    let y = 0, x = 739 * m + point;
    for (let i = 0; i < period; i++) {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      y += (x / 2147483648 - y) * edge; raw[i] = y;
    }
    for (let i = 0; i < period; i++) {
      const shape = i < point ? i / point : (period - i) / (period - point);
      d[i] = 2 * shape - 1 + .72 * (raw[i] - raw[(i + period - point) % period]);
    }
    const damp = 10 ** (-3 / (f * decay)), a = damp * (1 - loss), b = damp * loss;
    let last = d[period - 1];
    for (let i = period, n = d.length; i < n; i++) {
      const sample = d[i - period];
      d[i] = a * sample + b * last; last = sample;
    }
    // The pick releases before the body reaches its full resonance.
    const contact = kind === 'mando' ? .52 : 1.5;
    for (let i = 0; i < SR * .012; i++) {
      const j = i % period, q = 1 - i / (SR * .012);
      d[i] += contact * q * (raw[j] - raw[(j + period - point) % period]);
    }
    return { buffer, rate: f * (period + loss) / SR };
  }
  function pick(b, note, sound) {
    const { kind, t, d, v, pos, cents } = note, model = strings[kind];
    const body = filter('peaking', model.body, 1.15);
    body.gain.value = 2.6; body.connect(pan(b.mix, pos));
    const pair = kind === 'mando', count = pair && d > .62 ? Math.round(d / .092) : 1;
    const end = t + (count > 1 ? d + .09 : Math.min(sound.buffer.duration * .96, d + .21));
    function stroke(at, strength, tuning, stop) {
      const g = gain(0), a = g.gain, k = filter('lowpass', model.cut * (.32 + .68 * Math.min(1, v / .22)), .45);
      const peak = strength * model.level;
      a.setValueAtTime(0, at); a.linearRampToValueAtTime(peak * 1.18, at + .0014);
      a.exponentialRampToValueAtTime(peak, at + .016);
      a.setValueAtTime(peak, stop - Math.min(.18, (stop - at) * .46));
      a.linearRampToValueAtTime(0, stop);
      k.connect(g); g.connect(body);
      const s = ctx.createBufferSource(); s.buffer = sound.buffer;
      s.playbackRate.value = sound.rate; s.detune.value = tuning;
      start(b, s, at, stop, k);
    }
    if (!pair) stroke(t, v, cents, end);
    else if (count === 1) {
      stroke(t, v * .67, -4, end);
      stroke(t + .00032, v * .57, 4, end);
    } else {
      for (let i = 0; i < count; i++) {
        const at = t + i * d / count + (i % 2 ? .004 : 0);
        const swell = .54 + .37 * Math.sin(Math.PI * (i + .5) / count);
        stroke(at, v * swell * (i % 2 ? .82 : 1), i % 2 ? 4 : -4, Math.min(end, at + .16));
      }
    }
  }
  function loadStrings(b, now) {
    const queue = b.plucks;
    queue.sort((a,b) => a.t - b.t);
    // Prioritise the next 200 ms. Leave room for convolution on cold starts.
    const budget = b.room ? 2 : 0;
    let built = 0;
    while (queue.length) {
      const note = queue[0], key = note.kind + note.m;
      if (!shelf.has(key)) {
        if (built >= budget && note.t > now + .23) break;
        shelf.set(key, string(note.kind, note.m)); built++;
      }
      pick(b, queue.shift(), shelf.get(key));
    }
  }
  function pluck(b, kind, m, t, d, v, pos) {
    b.plucks.push({ kind, m, t, d, v, pos, cents: kind === 'mando' ? 0 : vary(2, .8) * Math.sign(pos) });
  }
  // Low mallet velocity: only a little of the short, inharmonic modes.
  const modes = {
    glass: [[1,1,1],[2.756,.054,.23],[4.12,.013,.09]],
    bell: [[.5,.51,1],[1,1,.81],[1.5,.32,.64],[2.03,.15,.37],[2.7,.1,.24]]
  };
  function strike(b, kind, m, t, d, v, pos) {
    const p = pan(b.mix, pos), glass = kind === 'glass';
    const tail = glass ? d + .49 : d + .43;
    const attack = glass ? .008 : kind === 'bell' ? .005 : .003;
    modes[kind].forEach(([r, a, l]) => {
      const len = tail * l, f = hz(m) * r;
      if (f > 4100) return;
      const g = gain(0), level = v * a;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level * (glass ? 1.15 : 1.24), t + attack);
      g.gain.exponentialRampToValueAtTime(level, t + Math.min(.035, len * .32));
      g.gain.exponentialRampToValueAtTime(level * (glass ? .017 : .037), t + len * .86);
      g.gain.linearRampToValueAtTime(0, t + len); g.connect(p);
      osc(b, null, f, t, t + len, g);
    });
  }
  function rustle(b, t, d, v, f, to, pos, sweep = false) {
    const p = pan(b.mix, pos), g = env(p, t, d, v, d * .36, .72, d * .44);
    const k = hiss(b, t, t + d, g, f);
    k.frequency.setValueAtTime(f, t); k.frequency.exponentialRampToValueAtTime(to, t + d);
    if (sweep) { p.pan.setValueAtTime(pos, t); p.pan.linearRampToValueAtTime(-pos, t + d); }
  }

  // These sounds run past the bar lines.
  function scooter(b, t) {
    const p = pan(b.mix, .82), g = env(p, t, 4.7, .012, 1.52, .79, 2);
    p.pan.setValueAtTime(.82, t); p.pan.linearRampToValueAtTime(-.82, t + 4.7);
    const o = osc(b, 'motor', 119, t, t + 4.7, g);
    o.frequency.setValueAtTime(119, t); o.frequency.linearRampToValueAtTime(146, t + 1.8);
    o.frequency.exponentialRampToValueAtTime(93, t + 4.7);
    rustle(b, t, 4.7, .056, 390, 180, .8, true);
  }
  // Accompaniment and lead share a clock, but the players sit slightly apart.
  const arrange = {
    // Two lilting groups of three. Thumb on the first, a light upstroke on the fourth.
    nuspot(b, c, n, lap, at, sing, support) {
      const t = at(0), d = b.bar;
      hold(b, 'bass', c[0], t, d, .115);
      pluck(b, 'nylon', c[1], t + .033, .73, .143, -.28);
      const off = n % 2 ? 2 : 1, len = (3 - off) * b.eighth - .025;
      pluck(b, 'nylon', support(2,off,len), at(off), len, .125, -.23);
      [3,2].forEach((k,i) => pluck(b, 'nylon', support(k,3,.74), at(3) + i * .028, .74, vary(.109), -.32));
      if (n % 4 === 3 && rnd() > .21) pluck(b, 'nylon', c[1], at(5), .234, .082, -.22);
      sing((m, t, d, v) => {
        const solo = n >= 16 && n < 20 || lap % 3 === 1 && n >= 4 && n < 7;
        pluck(b, solo ? 'nylon' : 'mando', m, t, d, (solo ? .236 : .226) * v, .24);
      });
      rustle(b, at(3), .31, .092, 1460, 870, -.42);
      if (n % 2 === 0) rustle(b, at(0), .43, .06, 840, 1720, -.4);
      if (n % 8 === 6) {
        const cup = t + 1.1 + rnd() * .5;
        strike(b, 'glass', 84, cup, .36, .019, -.6);
        strike(b, 'glass', 77, cup + .127, .27, .012, -.56);
      }
      if (n === 11 || (n === 25 && lap % 2)) scooter(b, t + rnd());
    },
  };

  // ---- scenes
  // Eight seconds of soft noise without a seam: wind, leaves, the air of a room.
  let soft;
  function air() {
    if (soft) return soft;
    const n = SR * 8, over = Math.round(SR * .5), raw = new Float32Array(n + over);
    for (let i = 0, x = 99173, a = 0, c = 0, e = 0; i < raw.length; i++) {
      x ^= x << 13; x ^= x >>> 17; x ^= x << 5;
      const w = x / 2147483648;
      a = .99765 * a + w * .099; c = .963 * c + w * .2965; e = .57 * e + w * 1.0527;
      raw[i] = (a + c + e + w * .185) * .2;
    }
    soft = ctx.createBuffer(1, n, SR); const d = soft.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = i < over ? raw[i] * Math.sqrt(i / over) + raw[n + i] * Math.sqrt(1 - i / over) : raw[i];
    return soft;
  }
  function blowing(b, t, end, dest, type, f, q) {
    const s = ctx.createBufferSource(), k = filter(type, f, q);
    s.buffer = air(); s.loop = true; s.playbackRate.value = vary(1, .12); k.connect(dest);
    start(b, s, t, end, k); k.frequency.setValueAtTime(f, t); return k.frequency;
  }
  // Leaves and gusts tremble: a very slow noise, some eight times a second, moves the level.
  function flutter(b, t, dest, depth) {
    const s = ctx.createBufferSource(), k = filter('lowpass', 8, .5), g = gain(1), v = gain(depth * 12.8);
    s.buffer = noise; s.loop = true; s.playbackRate.value = .02; k.connect(v); v.connect(g.gain); g.connect(dest); start(b, s, t, 0, k); return g;
  }
  // Bands of wind that never stop. A narrow band is a hollow that sings, so it bends only a little.
  function breeze(b, t, bands) {
    b.air = bands.map(([f, q, v, pos, hall]) => {
      const g = gain(0); g.connect(pan(hall ? b.mix : b.bus, pos)); g.gain.setValueAtTime(v * .55, t);
      return { f, v, g: g.gain, k: blowing(b, t, 0, q > 4 ? g : flutter(b, t, g, f > 1200 ? .5 : .28), 'bandpass', f, q), sings: q > 4 };
    });
  }
  // One gust for all bands, and a little of their own. Between gusts it is nearly still. A hollow sounds only when the wind finds it.
  function gust(b, t) {
    b.force = .55 * (b.force ?? .4) * rnd() + .85 * rnd() ** 1.7;
    b.air.forEach(a => {
      const p = a.sings ? rnd() ** 1.6 * (.4 + .6 * b.force) : .25 * rnd() + .75 * b.force;
      a.g.linearRampToValueAtTime(a.v * (.1 + 1.15 * p), t + b.bar);
      a.k.linearRampToValueAtTime(a.f * (a.sings ? .96 + .08 * p : .76 + .5 * p), t + b.bar);
    });
  }
  // Something that happens now and then, never on a beat.
  function sometimes(b, key, t, first, least, most, act) {
    b.due[key] ??= t + first;
    if (b.due[key] < t - .3) b.due[key] = t + least * rnd(); // missed while the page was busy: let it go
    while (b.due[key] < t + b.bar) { act(Math.max(t, b.due[key])); b.due[key] += least + (most - least) * rnd(); }
  }
  // Comes from nothing and goes back to nothing.
  const hump = Float32Array.from({ length: 65 }, (_, i) => { const q = i / 64; return q < .42 ? Math.sin(Math.PI / 2 * q / .42) ** 2 : Math.cos(Math.PI / 2 * (q - .42) / .58) ** 2; });
  function swell(dest, t, d, v) { const g = gain(0); g.gain.setValueCurveAtTime(hump.map(x => x * v), t, d); g.connect(dest); return g; }
  // Two tones almost alike. The second is weaker, so they shimmer and never pulse.
  function pair(b, kind, m, t, end, dest, cents) { const g = gain(.3); g.connect(dest); osc(b, kind, hz(m), t, end, dest); osc(b, kind, hz(m), t, end, g, vary(cents, .5) * (rnd() < .5 ? -1 : 1)); }
  function hum(b, t, kind, m, v, pos) { const g = gain(v); g.connect(pan(b.bus, pos)); pair(b, kind, m, t, 0, g, 5); }
  function tap(b, dest, f, t, d, v) {
    const g = gain(0), a = g.gain; a.setValueAtTime(0, t); a.linearRampToValueAtTime(v, t + .004);
    a.exponentialRampToValueAtTime(v * .02, t + d * .9); a.linearRampToValueAtTime(0, t + d); g.connect(dest); osc(b, null, f, t, t + d, g);
  }
  function call(b, dest, kind, t, d, v, f) {
    const o = osc(b, kind, f[0], t, t + d, swell(dest, t, d, v)); o.frequency.setValueAtTime(f[0], t);
    f.slice(1).forEach((x, i) => o.frequency.linearRampToValueAtTime(x, t + d * (i + 1) / (f.length - 1)));
  }
  function crossing(b, t, d, from) { const p = ctx.createStereoPanner(); p.pan.setValueAtTime(from, t); p.pan.linearRampToValueAtTime(-from, t + d); p.connect(b.mix); return p; }

  // Someone walks along the deck and is gone.
  function walk(b, t) {
    const n = 6 + Math.floor(rnd() * 4), gap = vary(.6, .07), p = crossing(b, t, n * gap, rnd() < .5 ? -.7 : .7);
    for (let i = 0; i < n; i++) {
      const at = t + i * gap + rnd() * .03, v = .3 * Math.sin(Math.PI * (i + .6) / (n + .2)), f = vary(i % 2 ? 126 : 137, .06);
      tap(b, p, f, at, .13, v); tap(b, p, f * 1.12, at + vary(.06, .2), .1, v * .5); tap(b, p, f * 2.31, at, .08, v * .5); tap(b, p, f * 4.2, at, .06, v * .26);
      blowing(b, at, at + .1, swell(p, at, .1, v * .8), 'bandpass', 740, .8);
    }
  }
  function cicadas(b, t) {
    const d = vary(11, .25), g = swell(pan(b.bus, rnd() < .5 ? -.6 : .55), t, d, .17), k = gain(.75), beat = gain(.2);
    beat.connect(k.gain); k.connect(g); osc(b, null, vary(13, .1), t, t + d, beat); osc(b, null, vary(.7, .3), t, t + d, beat); hiss(b, t, t + d, k, vary(4100, .06), 7);
  }
  // A wet finger on the rim of a glass: two tones almost alike, and a trace of skin.
  function rim(b, m, t, d, v, pos) {
    const f = hz(m), g = swell(pan(b.mix, pos), t, d, v), over = gain(.09), skin = gain(.9);
    pair(b, null, m, t, t + d, g, 3); over.connect(g); osc(b, null, f * 2.004, t, t + d, over);
    skin.connect(g); blowing(b, t, t + d, skin, 'bandpass', f, 34);
  }
  // A glass panel glides along its track and settles.
  function slide(b, t) {
    const d = vary(3.8, .12), p = crossing(b, t, d, rnd() < .5 ? -.8 : .8), f = blowing(b, t, t + d, swell(p, t, d, .42), 'bandpass', 420, 1.1);
    f.linearRampToValueAtTime(vary(800, .15), t + d * .62); f.linearRampToValueAtTime(460, t + d);
    blowing(b, t, t + d, swell(p, t, d, .14), 'lowpass', 150, .5);
    tap(b, p, 94, t + d * .94, .3, .11); tap(b, p, 228, t + d * .94, .16, .09);
  }
  // Collared doves call in threes; the others answer from further away.
  function dove(b, t) {
    const p = pan(b.mix, rnd() < .5 ? -.55 : .5), f = vary(500, .05), v = vary(.12, .25), times = 2 + Math.floor(rnd() * 2), tempo = vary(1, .08);
    for (let i = 0; i < times; i++) [[0,.2,.7],[.27,.5,1],[.88,.3,.72]].forEach(([dt, d, a]) => call(b, p, 'flute', t + i * 1.62 + dt * tempo, d * vary(1, .06), v * a, dt === .27 ? [f * .98, f * 1.03, f * 1.02, f * .98] : [f * .95, f * 1.03, f * .96]));
  }
  function bird(b, t) {
    const p = pan(b.mix, 1.5 * rnd() - .75), v = vary(.042, .5), top = vary(2150, .14);
    let at = t;
    if (rnd() < .5) for (let i = 0, n = 2 + Math.floor(rnd() * 3); i < n; i++) { call(b, p, null, at, .1, v, [top * vary(1.3, .04), top * vary(1.52, .04), top * 1.12]); at += vary(.19, .25); }
    else for (let i = 0, n = 3 + Math.floor(rnd() * 3); i < n; i++) { const d = vary(.17, .4), f = top * (.78 + .44 * rnd()); call(b, p, null, at, d, v, [f, f * vary(1.03, .06), f * .97]); at += d + .04; }
  }
  function cup(b, t) {
    const p = pan(b.mix, .35), f = vary(1180, .06);
    tap(b, p, vary(210, .08), t, .09, .16); tap(b, p, f, t, .16, .05); tap(b, p, f * 1.83, t, .08, .024);
    if (rnd() < .5) tap(b, p, f * 1.42, t + .31, .22, .03);
  }
  // A bicycle rolls by, its wheel ticking slower and slower.
  let wheel;
  function bicycle(b, t) {
    const d = 5;
    if (!wheel) {
      wheel = ctx.createBuffer(1, SR * d, SR); const w = wheel.getChannelData(0), n = SR * .006;
      for (let q = .1; q < d - .1; q += 1 / (23 - 2 * q)) for (let i = 0, o = Math.floor(q * SR); i < n; i++) w[o + i] = data[o % 90000 + i] * (1 - i / n) ** 3;
    }
    const p = crossing(b, t, d, rnd() < .5 ? -.85 : .85), s = ctx.createBufferSource(), k = filter('bandpass', 2300, 1.4);
    s.buffer = wheel; s.playbackRate.value = vary(1.12, .1); k.connect(swell(p, t, d, .42)); start(b, s, t, t + d, k);
    blowing(b, t, t + d, swell(p, t, d, .3), 'bandpass', 640, .8);
  }
  // Slats touch in the wind: more of them, and closer, when it blows harder.
  function slats(b, t) {
    const n = 1 + Math.floor(b.force * 4.4), side = 1.1 * rnd() - .55; let at = t, k = Math.floor(rnd() * 6);
    for (let i = 0; i < n; i++) {
      const p = pan(b.mix, Math.max(-.9, Math.min(.9, side + .3 * i))), f = [262,318,371,402,466,548,611][k] * vary(1, .05), v = vary(.15, .4) * (.55 + .45 * b.force);
      tap(b, p, f, at, .13, v); tap(b, p, f * 2.63, at, .06, v * .4); tap(b, p, f * 4.9, at, .03, v * .16); blowing(b, at, at + .03, swell(p, at, .03, v * .9), 'bandpass', f * 3, 1.2);
      at += .09 + .42 * rnd() ** 2; k = Math.max(0, Math.min(6, k + [-2,-1,1,2][Math.floor(rnd() * 4)]));
    }
  }
  function drip(b, t) {
    const p = pan(b.mix, 1.2 * rnd() - .6), f = vary(760, .22), v = vary(.11, .5);
    call(b, p, null, t, .05, v, [f, f * 1.08, f * 1.36]); tap(b, p, f * .42, t + .01, .1, v * .7);
  }

  const scenes = {
    // Pompeii at noon. Hot wind finds the hollows between the walls and they sound, D and A; boards underfoot.
    tracce(b, n, t) {
      if (!b.air) { breeze(b, t, [[260,.7,.3,-.5],[620,.7,.34,.55],[1500,.7,.2,-.2],[hz(62),15,1.9,-.35,1],[hz(69),18,1.6,.5,1]]); hum(b, t, 'bass', 50, .016, 0); }
      gust(b, t);
      sometimes(b, 'walk', t, 7, 24, 40, at => walk(b, at));
      sometimes(b, 'cicadas', t, 3, 17, 30, at => cicadas(b, at));
    },
    // A showroom after hours. Glass sounds under a finger, a panel closes somewhere.
    rimadesio(b, n, t) {
      if (!b.air) { breeze(b, t, [[240,.6,.09,-.5],[900,.6,.04,.5]]); hum(b, t, 'sub', 52, .007, 0); }
      gust(b, t);
      const field = [[64,71,76,68,66,75],[61,68,76,73,64,78]][Math.floor(n / 9) % 2];
      sometimes(b, 'rim', t, .6, 6, 12, at => { b.last = ((b.last ?? 0) + 1 + Math.floor(rnd() * 4)) % 6; const m = field[b.last]; rim(b, m, at, vary(9, .3), .062 * (m > 70 ? .7 : 1), 1.4 * rnd() - .7); });
      sometimes(b, 'slide', t, 9, 21, 34, at => slide(b, at));
    },
    // The porch in Beytepe on a mild afternoon: poplars, doves, a neighbour on a bicycle, a cup put down on the table.
    serin(b, n, t) {
      if (!b.air) breeze(b, t, [[1500,.7,.27,-.6],[2500,.8,.2,.62],[560,.7,.16,0]]);
      gust(b, t);

      sometimes(b, 'dove', t, 5, 16, 29, at => dove(b, at));
      sometimes(b, 'bird', t, 1.5, 4, 13, at => bird(b, at));
      sometimes(b, 'cup', t, 9, 26, 48, at => cup(b, at));
      sometimes(b, 'bicycle', t, 14, 42, 65, at => bicycle(b, at));
    },
    // The timber pavilion on its hill: slats in the wind, water for the plants, a low breath from the ground, one far bell.
    aquilonia(b, n, t) {
      if (!b.air) { breeze(b, t, [[340,.7,.2,.5],[1100,.7,.24,-.55],[2600,.8,.14,.3]]); hum(b, t, 'sub', 48, .005, 0); }
      gust(b, t);
      sometimes(b, 'breath', t, 2, 15, 26, at => { const d = vary(13, .15), k = filter('lowpass', 420, .5); k.connect(swell(pan(b.mix, .6 * rnd() - .3), at, d, .03)); pair(b, 'reed', 48, at, at + d, k, 6); });
      sometimes(b, 'slats', t, 2, 2.2, 6.5, at => slats(b, at));
      sometimes(b, 'drip', t, 4, .9, 7, at => drip(b, at));
      sometimes(b, 'bell', t, 16, 48, 70, at => strike(b, 'bell', 69, at, 6, .055, .6));
    }
  };

  function bar(b, index, t) {
    if (b.piece.scene) return scenes[b.name](b, index, t);
    const { score, chords } = b.piece, n = index % score.length, lap = Math.floor(index / score.length);
    const [key, line] = score[n], phrase = Math.floor(n * 4 / score.length);
    const time = p => p * b.eighth;
    const at = p => t + time(p) + rnd() * .019;
    const notes = line ? line.split(' ').map(s => s.split(':').map(Number)) : [];
    // Drop a doubled accompaniment tone below the singer.
    const chord = chords[key];
    const support = (k,p,d) => {
      const m = chord[k];
      const doubles = notes.some(([q,x,len]) => x === m && time(q) < time(p) + d + .05 && q + len > p);
      return doubles ? (m - 12 <= chord[0] ? chord[1] : m - 12) : m;
    };
    const sing = play => {
      const shape = [1,.93,1.055,.95][phrase];
      notes.forEach(([p,m,len],i) => {
        if (lap && i && i < notes.length - 1 && len === 1 && rnd() < .23) return;
        const d = time(p + len) - time(p) - .035;
        const v = shape * (i && i === notes.length - 1 ? .88 : 1) * (len === 1 ? .92 : 1);
        play(m, at(p), d, vary(v, .09));
      });
    };
    arrange[b.name](b, chord, n, lap, at, sing, support);
  }

  // Voiced intersections of the two modes. E Lydian and C Mixolydian share
  // only E and Bb: open octaves avoid holding a tritone under the reader.
  const bridges = {
    tracce: { nuspot:[50,57,65], rimadesio:[52,59,64], serin:[50,57,64], aquilonia:[48,55,64] },
    nuspot: { rimadesio:[46,63,70], serin:[43,62,69], aquilonia:[46,53,62] },
    rimadesio: { serin:[40,59,66], aquilonia:[40,52,64] },
    serin: { aquilonia:[43,60,64] }
  };
  const shared = (a,b) => bridges[a]?.[b] || bridges[b]?.[a];
  function bridge(name, notes, t) {
    const b = layer(name, t, notes);
    notes.forEach((m,i) => {
      const g = gain([.085,.063,.047][i]);
      g.connect(pan(b.mix, [0,-.37,.39][i]));
      const o = osc(b, i ? 'veil' : 'sub', hz(m), t, 0, g, [0,-5,4][i]);
      o.detune.linearRampToValueAtTime([1,-1,1][i], t + 5);
    });
    rustle(b, t, 5, .052, 450, 960, .23, true);
    return b;
  }

  // At most two connected layers: place -> unmetered bridge -> place.
  // Linear segments allow a new request to shorten a fade at any point.
  let front, tail, fadeStart, fadeEnd, fadeAngle, wanted, requested, notes;
  function fade(t, d, angle = 0) {
    fadeStart = t; fadeEnd = t + d; fadeAngle = angle;
    const a = tail.volume.gain, b = front.volume.gain;
    a.cancelScheduledValues(t); b.cancelScheduledValues(t);
    for (let i = 0; i <= 32; i++) {
      const q = i / 32, x = angle + (Math.PI / 2 - angle) * q;
      a.linearRampToValueAtTime(i === 32 ? 0 : Math.cos(x), t + q * d);
      b.linearRampToValueAtTime(Math.sin(x), t + q * d);
    }
  }
  function change(t) {
    if (tail && t >= fadeEnd) { dispose(tail); tail = null; }
    if (tail || !front) return;
    if (front.name !== wanted && t >= requested - .02) {
      const at = Math.max(requested, t + .008);
      if (front.bridge === notes) front.name = wanted; // back across the same interval
      else if (!front.bridge && front.piece.scene && pieces[wanted].scene) { // one place dissolves into the next
        tail = front; front = layer(wanted, at, null); fade(at, 4.5);
      } else {
        tail = front; front = bridge(wanted, notes, at);
        fade(at, 1);
      }
    }
    if (!tail && front.bridge && t + .45 >= requested + 3) {
      const at = Math.max(requested + 3, t + .008);
      tail = front; front = layer(wanted, at, null);
      fade(at, 2);
    }
  }
  function play(name, t = ctx.currentTime) {
    if (!Object.prototype.hasOwnProperty.call(pieces, name) || wanted === name) return;
    const now = ctx.currentTime;
    requested = Math.max(t, now + .012);
    notes = wanted && shared(wanted, name);
    wanted = name;
    if (!front) {
      front = layer(name, requested, null);
      front.volume.gain.setValueAtTime(0, requested);
      front.volume.gain.linearRampToValueAtTime(1, requested + (front.piece.scene ? 3 : .25));
    } else if (tail && requested < fadeEnd - .14) {
      // If the next downbeat hasn't arrived, keep the uninterrupted bridge.
      if (front.at > now && tail.bridge) {
        dispose(front); front = tail; tail = null;
        front.volume.gain.cancelScheduledValues(now);
        front.volume.gain.setValueAtTime(1, now);
      } else {
        const at = Math.max(requested, fadeStart);
        const progress = (at - fadeStart) / (fadeEnd - fadeStart);
        const angle = fadeAngle + (Math.PI / 2 - fadeAngle) * progress, places = front.piece.scene && tail.piece.scene && !front.bridge && !tail.bridge;
        if (places && tail.name === name) { [front, tail] = [tail, front]; fade(at, 2, Math.PI / 2 - angle); } // back again: the same place returns
        else fade(at, places ? .9 : .135, angle);
      }
    }
    change(now);
  }
  function tick(until = ctx.currentTime + 1.2) {
    const now = ctx.currentTime;
    change(now);
    for (const b of [front, tail]) {
      if (!b || b.bridge) continue;
      const end = b === tail ? Math.min(until, fadeEnd) : until;
      while (b.at + b.n * b.bar < end) {
        const t = b.at + b.n * b.bar;
        if (t > now - .21) bar(b, b.n, Math.max(now + .002, t));
        b.n++;
      }
      if (b.plucks.length) loadStrings(b, now);
      loadRoom(b);
    }
  }
  // The stair can play in the common register even while the next bar is pending.
  function pitch(i) {
    const p = pieces[ctx.currentTime < requested - .02 ? front.name : wanted || 'tracce'].penta;
    let m = p[((i % 5) + 5) % 5] + 12 * (Math.floor(((i % 15) + 15) % 15 / 5));
    if (notes && ctx.currentTime >= requested - .02 && (tail || front.bridge || ctx.currentTime < requested + 5)) {
      const choices = notes.map(k => m + ((k - m + 126) % 12) - 6);
      m = choices.reduce((a,b) => Math.abs(a - m) <= Math.abs(b - m) ? a : b);
    }
    return hz(m);
  }
  return {
    master, play, tick, pitch, get name() { return wanted || null; },
    get BAR() { return front?.bar; }, get BEAT() { return front && front.eighth * front.piece.unit; }
  };
};
