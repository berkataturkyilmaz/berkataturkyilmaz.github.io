// All sound is synthesised in the browser, so there are no audio files or licences.
// Kept low and soft: a quiet room with a few felt notes, never louder than the visitor's own setting.
// Pitches sit above 160 Hz so they still carry on laptop and phone speakers.
window.Sound = (() => {
  // the slider: 60 of 100 is the intended level, 100 is about two and a half times as loud
  const reach = matchMedia('(hover: none) and (pointer: coarse)').matches ? 1.8 : 1, loud = v => 0.75 * reach * Math.pow(v / 100, 1.8); // small phone speakers need more; the limiter keeps the peaks down
  let volume = 60; try { const v = localStorage.getItem('volume'); if (v !== null && v >= 0 && v <= 100) volume = +v; } catch {}
  let ctx, out, room, music, project = 'tracce', change, clock, air, airTone, noise, on = false, sleep, lastHover = 0;
  const pitch = i => music.pitch(i);
  let keys;
  function tune() {
    if (music.name === project) return;
    // A card can sound just before mood(). Release its run as the key changes.
    if (keys) keys.gain.setTargetAtTime(0, ctx.currentTime, .085);
    keys = ctx.createGain(); keys.connect(out); keys.connect(room);
    music.play(project);
  }

  function build() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    out = ctx.createGain(); out.gain.value = 0;
    const limit = ctx.createDynamicsCompressor();
    limit.threshold.value = -12; limit.ratio.value = 6; limit.release.value = 0.2;
    out.connect(limit); limit.connect(ctx.destination);
    // reverb of a tall stairwell
    const len = ctx.sampleRate * 2.6, impulse = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) {
      const d = impulse.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    room = ctx.createConvolver(); room.buffer = impulse;
    const wet = ctx.createGain(); wet.gain.value = 0.8;
    const dark = ctx.createBiquadFilter(); dark.type = 'lowpass'; dark.frequency.value = 1500; room.connect(dark); dark.connect(wet); wet.connect(out);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const n = noise.getChannelData(0); for (let i = 0; i < n.length; i++) n[i] = Math.random() * 2 - 1;
    // the music has its own room; see music.js
    music = Music(ctx, out); tune();
    // air that moves with the scroll
    const s = ctx.createBufferSource(); s.buffer = noise; s.loop = true;
    airTone = ctx.createBiquadFilter(); airTone.type = 'bandpass'; airTone.frequency.value = 500; airTone.Q.value = 0.9;
    air = ctx.createGain(); air.gain.value = 0;
    s.connect(airTone); airTone.connect(air); air.connect(out); s.start();
  }
  // An iPhone switched to silent also mutes sound made in the browser. While the visitor has the sound on,
  // the page counts as a music player and is heard; iPhones from before audioSession get a silent loop instead.
  let loop;
  function player(v) {
    try { if (navigator.audioSession) { navigator.audioSession.type = v ? 'playback' : 'auto'; return; } } catch {}
    if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)) return;
    if (!loop) {
      const n = 4000, d = new DataView(new ArrayBuffer(44 + n)), text = (at, s) => [...s].forEach((c, i) => d.setUint8(at + i, c.charCodeAt(0)));
      text(0, 'RIFF'); d.setUint32(4, 36 + n, true); text(8, 'WAVEfmt '); d.setUint32(16, 16, true); d.setUint16(20, 1, true); d.setUint16(22, 1, true);
      d.setUint32(24, 8000, true); d.setUint32(28, 8000, true); d.setUint16(32, 1, true); d.setUint16(34, 8, true); text(36, 'data'); d.setUint32(40, n, true);
      for (let i = 0; i < n; i++) d.setUint8(44 + i, 128);
      loop = new Audio(URL.createObjectURL(new Blob([d.buffer], { type: 'audio/wav' }))); loop.loop = true; loop.setAttribute('playsinline', '');
    }
    if (v) loop.play().catch(() => {}); else loop.pause();
  }
  // a phone can stop the sound by itself (a call, the lock screen, a slider that does not count as a tap): the next touch brings it back
  const wake = () => { if (on && ctx && ctx.state !== 'running' && !document.hidden) { player(true); ctx.resume().catch(() => {}); } };
  ['touchend', 'click', 'keydown'].forEach(t => document.addEventListener(t, wake, true));
  function set(value) {
    player(value);
    if (value && !ctx) build();
    on = value;
    if (!ctx) return;
    clearTimeout(sleep); clearInterval(clock);
    if (on) { ctx.resume(); tune(); music.tick(); clock = setInterval(() => music.tick(), 200); } else sleep = setTimeout(() => ctx.suspend(), 900);
    out.gain.setTargetAtTime(on ? loud(volume) : 0, ctx.currentTime, on ? 0.9 : 0.15); // fades in slowly
  }

  function tone(freq, { at = 0, level = 0.25, length = 1.2, to = freq, type = 'sine', attack = 0.012 } = {}) {
    const t = ctx.currentTime + at, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t); if (to !== freq) o.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g); g.connect(keys); o.start(t); o.stop(t + length + 0.05);
  }
  function burst(freq, { at = 0, level = 0.5, length = 0.08, to = freq, q = 1.2, attack = 0.002, echo = true } = {}) {
    const t = ctx.currentTime + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noise; f.type = 'bandpass'; f.Q.value = q;
    f.frequency.setValueAtTime(freq, t); if (to !== freq) f.frequency.exponentialRampToValueAtTime(to, t + length);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(level, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    s.connect(f); f.connect(g); g.connect(out); if (echo) g.connect(room);
    s.start(t, Math.random()); s.stop(t + length + 0.05);
  }
  const chime = (f, o = {}) => { tone(f, { level: 0.2, length: 2.2, attack: 0.05, ...o }); tone(f * 2, { level: 0.02, length: 0.9, attack: 0.05, ...o, ...(o.level ? { level: o.level / 10 } : {}) }); };
  // On a bridge several stair positions can resolve to the same pitch.
  function run(steps, spacing, level, start = 0) {
    let last;
    steps.forEach((n, i) => {
      const f = pitch(n);
      if (f !== last) chime(f, { at: start + i * spacing, level });
      last = f;
    });
  }
  // silent while the visitor is in another tab
  document.addEventListener('visibilitychange', () => { if (ctx && on) { if (document.hidden) { ctx.suspend(); if (loop) loop.pause(); } else { player(true); ctx.resume().catch(() => {}); } } });
  const when = fn => (...a) => { if (on && ctx) fn(...a); };

  return {
    set, get on() { return on; }, get volume() { return volume; },
    level(v) { volume = v; try { localStorage.setItem('volume', v); } catch {} if (ctx && on) out.gain.setTargetAtTime(loud(v), ctx.currentTime, 0.06); },
    // a wooden tread; brighter going up, duller going down
    step: when(dir => {
      const up = dir >= 0, v = 0.92 + Math.random() * 0.16;
      tone(pitch(up ? 4 : 2), { level: 0.2, length: 0.12, to: pitch(up ? 1 : 0) });
      burst((up ? 700 : 480) * v, { level: 0.14, length: 0.05 });
    }),
    note: when(i => chime(pitch(i))),
    speed: when(v => {
      const a = Math.min(1, Math.abs(v) / 5);
      air.gain.setTargetAtTime(a * 0.09, ctx.currentTime, 0.2);
      airTone.frequency.setTargetAtTime((v >= 0 ? 340 : 280) + a * 260, ctx.currentTime, 0.1);
    }),
    // section stands up, plan lies down, list flips like paper
    view: when(v => {
      if (v === 'list') {
        [0, 0.07, 0.14].forEach((at, i) => burst(1300 + i * 200, { at, level: 0.12, length: 0.06, q: 0.8 }));
        run([5, 7, 9], .07, .16); return;
      }
      const up = v === 'section';
      burst(up ? 300 : 1100, { to: up ? 1100 : 300, level: 0.14, length: 1.3, attack: 0.35, q: 1.4 });
      const steps = [0, 2, 4, 7, 9]; run(up ? steps : steps.reverse(), .13, .22, .1);
    }),
    lights: when(v => {
      burst(1500, { level: 0.2, length: 0.025, q: 2, echo: false }); burst(900, { at: 0.045, level: 0.18, length: 0.035, q: 2 });
      tone(pitch(v ? 5 : 3), { at: 0.05, to: pitch(v ? 8 : 0), level: 0.16, length: 0.7 });
    }),
    hover: when(() => { const t = ctx.currentTime; if (t - lastHover < 0.09) return; lastHover = t; tone(pitch(8), { level: 0.035, length: 0.12, attack: 0.02 }); }),
    open: when(() => { burst(320, { to: 900, level: 0.12, length: 0.6, attack: 0.2 }); run([5, 7, 9], .05, .2); }),
    close: when(() => { burst(900, { to: 320, level: 0.12, length: 0.6, attack: 0.15 }); run([2, 0], .12, .22); }),
    hello: when(() => run([0, 2, 4, 5, 9], .11, .24)),
    // the music of a project; a project that only flies past on the stair does not start its own
    mood(name, inside) {
      project = name || project; if (!ctx) return;
      music.master.gain.setTargetAtTime(inside ? 0.7 : 1, ctx.currentTime, 1.6); // calmer while someone reads
      clearTimeout(change); change = setTimeout(() => { if (on) tune(); }, 350);
    }
  };
})();
