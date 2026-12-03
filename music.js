/* ═══════════════════════════════════════════════════════════
   Trilha generativa "Maré de São Luís"
   Tocada ao vivo com Web Audio: pad, sinos, baixo e ondas.
   Nenhum arquivo de áudio é baixado.
   ═══════════════════════════════════════════════════════════ */
(() => {
  'use strict';

  const root = document.getElementById('music');
  if (!root) return;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) { root.hidden = true; return; }

  const $ = s => root.querySelector(s);
  const toggleBtn = $('#music-toggle');
  const panel = $('#music-panel');
  const stateEl = $('#music-state');
  const playBtn = $('#music-play');
  const introBtn = $('#music-intro');
  const vol = $('#music-volume');
  const volOut = $('#music-volume-out');

  /* ─── Preferência de volume (só neste navegador) ─── */
  const KEY = 'hc-music-volume';
  try { const v = localStorage.getItem(KEY); if (v !== null) vol.value = v; } catch (_) {}
  volOut.textContent = `${vol.value}%`;

  /* ─── Música: tom de Ré maior, 66 bpm ─── */
  const BEAT = 60 / 66;
  const CHORD_BEATS = 8;
  const CHORD_LEN = BEAT * CHORD_BEATS;
  const midi = m => 440 * Math.pow(2, (m - 69) / 12);
  const CHORDS = [
    [50, 57, 61, 64, 66], // Dmaj9
    [47, 54, 57, 61, 62], // Bm9
    [43, 50, 54, 57, 59], // Gmaj9
    [45, 52, 57, 61, 64], // A6/9 (sus)
    [50, 57, 61, 64, 69], // Dmaj9 aberto
    [52, 55, 59, 62, 66], // Em9
    [43, 50, 54, 59, 62], // Gmaj7
    [45, 52, 55, 61, 64], // A7sus
  ];
  const SCALE = [62, 64, 66, 69, 71, 74, 76, 78, 81]; // Ré pentatônica
  const INTRO_CHORDS = 2; // só pad e ondas no começo

  let ctx = null, master, dry, reverbSend, delayIn, bus = null;
  let waves = null;
  let on = false, timer = 0, chordIdx = 0, nextChord = 0, melodyNote = 4;

  function volumeGain() { const v = vol.value / 100; return v * v * 2.2; }

  function impulse(seconds, decay) {
    const rate = ctx.sampleRate, len = Math.floor(rate * seconds);
    const buf = ctx.createBuffer(2, len, rate);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(c);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function build() {
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3; comp.attack.value = 0.02; comp.release.value = 0.4;
    master.connect(comp).connect(ctx.destination);

    dry = ctx.createGain(); dry.gain.value = 0.75; dry.connect(master);
    const verb = ctx.createConvolver(); verb.buffer = impulse(5.5, 2.6);
    reverbSend = ctx.createGain(); reverbSend.gain.value = 0.55;
    reverbSend.connect(verb).connect(master);

    // eco suave para os sinos
    delayIn = ctx.createGain(); delayIn.gain.value = 0.35;
    const delay = ctx.createDelay(2); delay.delayTime.value = BEAT * 0.75;
    const fb = ctx.createGain(); fb.gain.value = 0.32;
    const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 1800;
    delayIn.connect(delay).connect(tone).connect(fb).connect(delay);
    tone.connect(reverbSend); tone.connect(dry);

    // ondas: ruído marrom filtrado, com volume subindo e descendo devagar
    const len = ctx.sampleRate * 6;
    const nb = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = nb.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.2; }
    const src = ctx.createBufferSource(); src.buffer = nb; src.loop = true;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 520; lp.Q.value = 0.4;
    const g = ctx.createGain(); g.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.075;
    const lfoAmt = ctx.createGain(); lfoAmt.gain.value = 0.04;
    const lfo2Amt = ctx.createGain(); lfo2Amt.gain.value = 260;
    lfo.connect(lfoAmt).connect(g.gain);
    lfo.connect(lfo2Amt).connect(lp.frequency);
    src.connect(lp).connect(g);
    g.connect(dry); g.connect(reverbSend);
    src.start(); lfo.start();
    waves = g;
  }

  // cada "sessão" toca num barramento próprio, que pode ser silenciado de uma vez (Intro)
  function newBus() {
    const old = bus;
    bus = ctx.createGain(); bus.gain.value = 1;
    bus.connect(dry); bus.connect(reverbSend);
    if (old) {
      const t = ctx.currentTime;
      old.gain.cancelScheduledValues(t);
      old.gain.setValueAtTime(old.gain.value, t);
      old.gain.linearRampToValueAtTime(0, t + 0.6);
      setTimeout(() => old.disconnect(), 1500);
    }
  }

  function pad(notes, t) {
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.Q.value = 0.3;
    filter.frequency.setValueAtTime(700, t);
    filter.frequency.linearRampToValueAtTime(1300, t + CHORD_LEN * 0.6);
    filter.frequency.linearRampToValueAtTime(800, t + CHORD_LEN + 3);
    filter.connect(bus);
    const end = t + CHORD_LEN + 3.2;
    notes.forEach((m, i) => {
      const g = ctx.createGain();
      const peak = 0.034 - i * 0.002;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(peak, t + 2.4);
      g.gain.setValueAtTime(peak, t + CHORD_LEN - 0.2);
      g.gain.linearRampToValueAtTime(0, end);
      g.connect(filter);
      [['sine', 0], ['triangle', 6]].forEach(([type, cents]) => {
        const o = ctx.createOscillator();
        o.type = type; o.frequency.value = midi(m); o.detune.value = cents + (Math.random() * 4 - 2);
        o.connect(g); o.start(t); o.stop(end + 0.1);
      });
    });
  }

  function bass(root, t) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = midi(root - 12);
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.11, t + 0.6);
    g.gain.exponentialRampToValueAtTime(0.0008, t + CHORD_LEN + 0.5);
    o.connect(g).connect(dry);
    o.start(t); o.stop(t + CHORD_LEN + 0.6);
  }

  function bell(m, t, vel) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.075 * vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
    g.connect(bus); g.connect(delayIn);
    [[1, 1], [2, 0.16], [3.01, 0.05]].forEach(([mul, amp]) => {
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.type = 'sine'; o.frequency.value = midi(m) * mul; og.gain.value = amp;
      o.connect(og).connect(g); o.start(t); o.stop(t + 3.1);
    });
  }

  function melody(chord, t, sparse) {
    const tones = new Set(chord.map(n => n % 12));
    for (let step = 0; step < CHORD_BEATS * 2; step++) {
      const onBeat = step % 2 === 0;
      const p = (onBeat ? 0.34 : 0.14) * (sparse ? 0.5 : 1);
      if (Math.random() > p) continue;
      // passeio aleatório pela escala, preferindo notas do acorde
      let next = melodyNote + Math.round((Math.random() * 2 - 1) * 2);
      next = Math.max(0, Math.min(SCALE.length - 1, next));
      if (!tones.has(SCALE[next] % 12) && Math.random() < 0.55) {
        const up = Math.min(SCALE.length - 1, next + 1);
        if (tones.has(SCALE[up] % 12)) next = up;
      }
      melodyNote = next;
      const swing = onBeat ? 0 : BEAT * 0.06;
      bell(SCALE[next], t + step * (BEAT / 2) + swing, 0.6 + Math.random() * 0.4);
    }
  }

  function scheduleChord(i, t) {
    const chord = CHORDS[i % CHORDS.length];
    pad(chord, t);
    if (i >= INTRO_CHORDS) {
      bass(chord[0], t);
      melody(chord, t, i % 8 === 7);
    }
  }

  function tick() {
    while (nextChord < ctx.currentTime + 2.5) {
      scheduleChord(chordIdx, nextChord);
      chordIdx++;
      nextChord += CHORD_LEN;
    }
  }

  function startSequence(fromIntro) {
    newBus();
    if (fromIntro) { chordIdx = 0; melodyNote = 4; }
    nextChord = ctx.currentTime + 0.15;
    clearInterval(timer);
    tick();
    timer = setInterval(tick, 400);
  }

  function rampMaster(to, secs) {
    const t = ctx.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setValueAtTime(master.gain.value, t);
    master.gain.linearRampToValueAtTime(to, t + secs);
  }

  async function turnOn() {
    if (!ctx) build();
    await ctx.resume();
    on = true;
    startSequence(chordIdx === 0);
    rampMaster(volumeGain(), 2.5);
    render();
  }

  function turnOff() {
    on = false;
    clearInterval(timer);
    if (ctx) {
      rampMaster(0, 1.2);
      setTimeout(() => { if (!on) ctx.suspend(); }, 1400);
    }
    render();
  }

  /* ─── Interface ─── */
  function render() {
    root.classList.toggle('is-on', on);
    stateEl.textContent = on ? 'ligado' : 'desligado';
    playBtn.textContent = on ? 'Desligar som' : 'Ligar som';
    playBtn.setAttribute('aria-pressed', String(on));
  }

  function setOpen(open) {
    root.classList.toggle('is-open', open);
    panel.hidden = !open;
    toggleBtn.setAttribute('aria-expanded', String(open));
  }

  toggleBtn.addEventListener('click', () => setOpen(panel.hidden));
  playBtn.addEventListener('click', () => (on ? turnOff() : turnOn()));
  introBtn.addEventListener('click', async () => {
    if (!on) { chordIdx = 0; await turnOn(); return; }
    startSequence(true);
  });
  vol.addEventListener('input', () => {
    volOut.textContent = `${vol.value}%`;
    try { localStorage.setItem(KEY, vol.value); } catch (_) {}
    if (on && ctx) rampMaster(volumeGain(), 0.15);
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape' && !panel.hidden) { setOpen(false); toggleBtn.focus(); }
  });
  document.addEventListener('pointerdown', e => {
    if (!panel.hidden && !root.contains(e.target)) setOpen(false);
  });

  render();
})();
