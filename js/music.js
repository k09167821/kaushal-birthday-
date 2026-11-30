/* Original royal birthday instrumental, generated live with the Web Audio API.
   No audio files, no external songs, works offline.
   Structure: piano intro -> bells + strings -> full celebration rhythm -> finale -> loops back to the build. */
const Music = (() => {
  let ctx, master, musicGain, sfxGain, bus, analyser, noiseBuf;
  let timer = null, playing = false, muted = false, vol = 0.6, bpm = 104;
  let nextT = 0, sb = 0, finaleReq = false;
  const listeners = [];
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

  // chords per bar: [bass midi, chord tones]
  const C = { C: [48, [60, 64, 67]], Am: [45, [57, 60, 64]], F: [41, [53, 57, 60]], G: [43, [55, 59, 62]], Em: [52, [59, 64, 67]] };
  const PROG = [C.C, C.Am, C.F, C.G, C.C, C.Em, C.F, C.G];
  // melody per bar: [beat, midi, length in beats]
  const MEL = [
    [[0, 76, 1], [1, 79, 1], [2, 84, 1.5], [3.5, 79, .5]],
    [[0, 81, 1], [1, 79, 1], [2, 76, 2]],
    [[0, 77, 1], [1, 81, 1], [2, 84, 1.5], [3.5, 81, .5]],
    [[0, 79, 1], [1, 77, 1], [2, 74, 2]],
    [[0, 76, 1], [1, 79, 1], [2, 84, 2]],
    [[0, 83, 1], [1, 79, 1], [2, 76, 1], [3, 79, 1]],
    [[0, 77, 1], [1, 79, 1], [2, 81, 1], [3, 84, 1]],
    [[0, 86, 1.5], [1.5, 83, .5], [2, 79, 2]],
  ];

  function emit() { listeners.forEach(f => f({ playing, muted, vol })); }

  function init() {
    if (ctx) return true;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : vol;
    const comp = ctx.createDynamicsCompressor();
    analyser = ctx.createAnalyser(); analyser.fftSize = 128; analyser.smoothingTimeConstant = 0.8;
    musicGain = ctx.createGain(); musicGain.gain.value = 0;
    sfxGain = ctx.createGain(); sfxGain.gain.value = 0.9;
    bus = ctx.createGain();                       // music bus: dry + reverb
    const rev = ctx.createConvolver(), wet = ctx.createGain(); wet.gain.value = 0.3;
    const len = ctx.sampleRate * 2.2, imp = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = imp.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.6); }
    rev.buffer = imp;
    bus.connect(musicGain); bus.connect(rev); rev.connect(wet); wet.connect(musicGain);
    musicGain.connect(master); sfxGain.connect(master);
    master.connect(comp); comp.connect(analyser); analyser.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const nd = noiseBuf.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1;
    return true;
  }

  // ---------- instruments ----------
  function ad(g, t, a, peak, end) {              // attack/decay envelope
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(0.0001, end);
  }
  function piano(f, t, dur, v = 0.25, out = bus) {
    const g = ctx.createGain(), o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g2 = ctx.createGain();
    o1.type = 'triangle'; o2.type = 'sine'; o1.frequency.value = f; o2.frequency.value = f * 2; g2.gain.value = 0.22;
    o1.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
    const end = t + Math.max(dur, 0.35) + 0.9; ad(g, t, 0.008, v, end);
    o1.start(t); o2.start(t); o1.stop(end + 0.05); o2.stop(end + 0.05);
  }
  function bell(f, t, v = 0.1, out = bus) {
    [[1, 1, 2.6], [2.76, 0.4, 1.6], [5.4, 0.15, 0.9]].forEach(([m, a, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = f * m; o.connect(g); g.connect(out);
      ad(g, t, 0.004, v * a, t + d); o.start(t); o.stop(t + d + 0.05);
    });
  }
  function strings(freqs, t, dur, v = 0.05) {
    freqs.forEach(f => [-6, 6].forEach(det => {
      const o = ctx.createOscillator(), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = det; lp.type = 'lowpass'; lp.frequency.value = 1100;
      o.connect(lp); lp.connect(g); g.connect(bus);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.7);
      g.gain.setValueAtTime(v, t + dur - 0.1); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.9);
      o.start(t); o.stop(t + dur + 1);
    }));
  }
  function noise(t, dur, type, freq, v, out = bus) {
    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = noiseBuf; f.type = type; f.frequency.value = freq; s.connect(f); f.connect(g); g.connect(out);
    ad(g, t, 0.003, v, t + dur); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.05);
  }
  function kick(t, v = 0.7) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
    o.connect(g); g.connect(musicGain); ad(g, t, 0.003, v, t + 0.35); o.start(t); o.stop(t + 0.4);
  }

  // ---------- song ----------
  function schedBar(t) {
    const spb = 60 / bpm;
    if (finaleReq && sb < 24) { sb = 24; finaleReq = false; }
    const phase = sb < 8 ? 0 : sb < 16 ? 1 : sb < 24 ? 2 : 3;
    const fin = phase === 3;
    const [bass, chord] = fin ? [C.C, C.F, C.G, C.C][sb - 24] : PROG[sb % 8];
    const at = b => t + b * spb;

    piano(mtof(bass), at(0), 2 * spb, 0.28);
    if (phase >= 1) piano(mtof(bass), at(2), 2 * spb, 0.2);
    [0, 1, 2, 1, 0, 1, 2, 1].forEach((i, k) => piano(mtof(chord[i]), at(k * 0.5), 0.5 * spb, phase ? 0.1 : 0.14));

    if (!fin) {
      MEL[sb % 8].forEach(([b, m, l]) => {
        piano(mtof(m), at(b), l * spb, 0.2);
        if (phase >= 1) bell(mtof(m + 12), at(b), 0.07);
      });
    } else {
      const last = sb === 27;
      chord.forEach((m, i) => bell(mtof(m + 24), at(i * 0.25), 0.09));
      [0, 1, 2, 3, 4, 5, 6, 7].forEach(k => bell(mtof(chord[k % 3] + 12 + 12 * (k > 4 ? 1 : 0)), at(2 + k * 0.25), 0.08));
      piano(mtof(chord[2] + 12), at(0), last ? 4 * spb : 2 * spb, 0.28);
      if (last) { [72, 76, 79, 84, 88].forEach((m, i) => bell(mtof(m), at(i * 0.12), 0.12)); }
    }
    if (phase >= 1) strings(chord.map(m => mtof(m - 12)), t, 4 * spb, fin ? 0.07 : 0.045);
    if (phase >= 2) {
      for (let b = 0; b < 4; b++) {
        if (b % 2 === 0 || fin) kick(at(b), 0.6);
        noise(at(b + 0.5), 0.05, 'highpass', 7000, 0.12);
        if (b % 2 === 1) noise(at(b), 0.14, 'bandpass', 1600, 0.2);
      }
    }
    sb++; if (sb >= 28) sb = 8;
  }
  function tick() { while (nextT < ctx.currentTime + 1.2) { schedBar(nextT); nextT += 4 * 60 / bpm; } }

  // ---------- public controls ----------
  function play() {
    if (!init()) return;
    ctx.resume();
    if (playing) return;
    playing = true;
    nextT = Math.max(nextT, ctx.currentTime + 0.08);
    musicGain.gain.cancelScheduledValues(ctx.currentTime);
    musicGain.gain.setTargetAtTime(1, ctx.currentTime, 0.15);
    clearInterval(timer); timer = setInterval(tick, 250); tick(); emit();
  }
  function pause() {
    if (!ctx || !playing) return;
    playing = false; clearInterval(timer);
    musicGain.gain.setTargetAtTime(0, ctx.currentTime, 0.12);
    emit();
  }
  const toggle = () => (playing ? pause() : play());
  function setVolume(v) { vol = v; if (master) master.gain.setTargetAtTime(muted ? 0 : v, ctx.currentTime, 0.03); emit(); }
  function mute() { muted = !muted; if (master) master.gain.setTargetAtTime(muted ? 0 : vol, ctx.currentTime, 0.03); emit(); }
  function finale() { finaleReq = true; if (!playing) play(); }
  function levels() { if (!analyser) return null; const d = new Uint8Array(analyser.frequencyBinCount); analyser.getByteFrequencyData(d); return d; }
  function config(o) { if (o.bpm) bpm = o.bpm; if (typeof o.volume === 'number') vol = o.volume; }

  // ---------- sound effects ----------
  const S = {
    sparkle(t) { for (let i = 0; i < 7; i++) bell(1400 + Math.random() * 2400, t + i * 0.05, 0.05, sfxGain); },
    bells(t) { [84, 88, 91, 96].forEach((m, i) => bell(mtof(m), t + i * 0.02, 0.12, sfxGain)); },
    gift(t) { [72, 76, 79, 84, 88].forEach((m, i) => bell(mtof(m), t + i * 0.07, 0.11, sfxGain)); S.sparkle(t + 0.3); },
    firework(t) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.setValueAtTime(500, t); o.frequency.exponentialRampToValueAtTime(1900, t + 0.3);
      o.connect(g); g.connect(sfxGain); ad(g, t, 0.01, 0.05, t + 0.32); o.start(t); o.stop(t + 0.35);
      const b = t + 0.32;
      noise(b, 0.5, 'lowpass', 900, 0.5, sfxGain);
      const k = ctx.createOscillator(), kg = ctx.createGain();
      k.frequency.setValueAtTime(110, b); k.frequency.exponentialRampToValueAtTime(30, b + 0.25);
      k.connect(kg); kg.connect(sfxGain); ad(kg, b, 0.004, 0.6, b + 0.4); k.start(b); k.stop(b + 0.45);
      for (let i = 0; i < 6; i++) noise(b + 0.1 + Math.random() * 0.5, 0.03, 'highpass', 5000, 0.12, sfxGain);
    },
    confetti(t) { noise(t, 0.18, 'bandpass', 2600, 0.4, sfxGain); for (let i = 0; i < 6; i++) noise(t + 0.05 + i * 0.04, 0.03, 'highpass', 4500, 0.2, sfxGain); S.bells(t + 0.05); },
    pop(t) { noise(t, 0.06, 'bandpass', 1800, 0.5, sfxGain); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(320, t); o.frequency.exponentialRampToValueAtTime(70, t + 0.09); o.connect(g); g.connect(sfxGain); ad(g, t, 0.003, 0.4, t + 0.12); o.start(t); o.stop(t + 0.15); },
    blow(t) { noise(t, 0.6, 'lowpass', 1200, 0.35, sfxGain); },
  };
  function sfx(name) { if (!ctx || !S[name]) return; if (ctx.state === 'suspended') ctx.resume(); S[name](ctx.currentTime + 0.01); }

  return { init, play, pause, toggle, setVolume, mute, finale, levels, sfx, config, onchange: f => listeners.push(f), get playing() { return playing; } };
})();
