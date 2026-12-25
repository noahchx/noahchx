// 소리: 파일 없이 컴퓨터가 직접 만들어 내는 효과음과 음악
const Sound = (() => {
  let ac = null, master, musicBus, noiseBuf, on = true, theme = null, step = 0, nextT = 0;
  const midi = n => 440 * Math.pow(2, (n - 69) / 12);

  function start() {
    if (ac) { if (ac.state === 'suspended') ac.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    try {
      ac = new AC();
      const comp = ac.createDynamicsCompressor(); comp.connect(ac.destination);
      master = ac.createGain(); master.gain.value = on ? 0.55 : 0; master.connect(comp);
      musicBus = ac.createGain(); musicBus.gain.value = 0.4; musicBus.connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      nextT = ac.currentTime + 0.1;
      setInterval(tick, 60);
    } catch (e) { ac = null; }
  }
  function setOn(v) { on = v; if (ac) master.gain.setTargetAtTime(v ? 0.55 : 0, ac.currentTime, 0.02); }

  function tone(f0, f1, dur, type = 'sine', vol = 0.3, t = 0, bus) {
    if (!ac) return;
    const o = ac.createOscillator(), g = ac.createGain(), s = Math.max(t || 0, ac.currentTime);
    o.type = type; o.frequency.setValueAtTime(f0, s);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), s + dur);
    g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(vol, s + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    o.connect(g); g.connect(bus || master); o.start(s); o.stop(s + dur + 0.02);
  }
  function noise(dur, f0, f1, vol = 0.3, t = 0, bus, q = 0.8, type = 'bandpass') {
    if (!ac) return;
    const n = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), s = Math.max(t || 0, ac.currentTime);
    n.buffer = noiseBuf; n.loop = true; f.type = type; f.Q.value = q;
    f.frequency.setValueAtTime(f0, s); f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), s + dur);
    g.gain.setValueAtTime(vol, s); g.gain.exponentialRampToValueAtTime(0.0001, s + dur);
    n.connect(f); f.connect(g); g.connect(bus || master); n.start(s, Math.random() * 0.5); n.stop(s + dur + 0.02);
  }

  const fx = {
    jump: () => tone(300, 620, 0.16, 'triangle', 0.25),
    jump2: () => { tone(420, 900, 0.18, 'triangle', 0.25); noise(0.15, 1500, 4000, 0.06); },
    land: () => noise(0.1, 300, 90, 0.2, 0, 0, 0.8, 'lowpass'),
    swing: () => noise(0.16, 900, 3200, 0.2, 0, 0, 1.4),
    hit: () => { tone(260, 90, 0.12, 'square', 0.16); noise(0.09, 1800, 500, 0.25); },
    clang: () => { tone(1250, 1180, 0.35, 'triangle', 0.16); tone(1890, 1800, 0.25, 'sine', 0.1); noise(0.06, 4000, 2000, 0.2); },
    hurt: () => { tone(420, 130, 0.28, 'sawtooth', 0.2); },
    coin: () => { tone(988, 988, 0.07, 'square', 0.07); tone(1319, 1319, 0.2, 'square', 0.07, ac && ac.currentTime + 0.07); },
    pop: () => { tone(500, 1100, 0.1, 'sine', 0.25); noise(0.12, 2000, 600, 0.15); },
    boom: () => { noise(0.7, 900, 50, 0.8, 0, 0, 0.5, 'lowpass'); tone(130, 32, 0.5, 'sine', 0.6); },
    splash: () => noise(0.6, 2200, 350, 0.3, 0, 0, 0.6),
    screech: () => { tone(2100, 850, 0.75, 'sawtooth', 0.13); tone(2180, 900, 0.75, 'square', 0.05); noise(0.6, 3500, 1500, 0.12, 0, 0, 3); },
    flap: () => noise(0.25, 500, 120, 0.35, 0, 0, 0.6, 'lowpass'),
    bounce: () => tone(180, 760, 0.3, 'sine', 0.35),
    roar: () => { tone(170, 60, 0.9, 'sawtooth', 0.35); noise(0.9, 500, 120, 0.5, 0, 0, 0.6, 'lowpass'); },
    dash: () => noise(0.4, 400, 2600, 0.3, 0, 0, 1),
    flag: () => [72, 76, 79].forEach((n, i) => tone(midi(n), midi(n), 0.18, 'triangle', 0.18, ac && ac.currentTime + i * 0.07)),
    win: () => [67, 72, 76, 79, 76, 79, 84].forEach((n, i) => tone(midi(n), midi(n), 0.35, 'triangle', 0.22, ac && ac.currentTime + i * 0.12)),
    warn: () => { tone(740, 740, 0.1, 'square', 0.08); tone(740, 740, 0.1, 'square', 0.08, ac && ac.currentTime + 0.16); },
  };
  const play = n => { if (ac && on && fx[n]) fx[n](); };

  // 음악: 코드 진행 + 멜로디 (한 줄 = 8박, 숫자는 음 높이, 0은 쉼)
  const songs = {
    sea:     { bpm: 132, bass: [38, 38, 45, 43], chord: [0, 7, 12], lead: [74, 0, 77, 79, 81, 0, 79, 77, 76, 0, 77, 0, 74, 0, 0, 0, 72, 0, 76, 77, 79, 0, 77, 76, 74, 0, 76, 0, 69, 0, 0, 0], wave: 'triangle', drum: 1 },
    village: { bpm: 100, bass: [48, 45, 41, 43], chord: [0, 7, 16], lead: [76, 0, 79, 0, 84, 0, 79, 0, 81, 0, 79, 76, 72, 0, 0, 0, 77, 0, 81, 0, 79, 0, 76, 0, 74, 0, 76, 74, 71, 0, 0, 0], wave: 'sine', drum: 0 },
    tutorial:{ bpm: 140, bass: [43, 48, 50, 43], chord: [0, 7, 12], lead: [79, 0, 83, 86, 0, 83, 79, 0, 84, 0, 88, 86, 84, 0, 0, 0, 86, 0, 84, 81, 0, 78, 81, 0, 83, 0, 79, 0, 74, 0, 0, 0], wave: 'square', drum: 1 },
    forest:  { bpm: 118, bass: [45, 41, 48, 43], chord: [0, 7, 12], lead: [69, 0, 72, 76, 0, 74, 72, 0, 69, 0, 72, 0, 77, 76, 0, 0, 79, 0, 76, 72, 0, 74, 76, 0, 74, 0, 71, 0, 67, 0, 0, 0], wave: 'triangle', drum: 1 },
    ice:     { bpm: 104, bass: [40, 48, 43, 50], chord: [0, 7, 12], lead: [83, 0, 0, 88, 0, 0, 86, 0, 84, 0, 0, 83, 0, 0, 79, 0, 83, 0, 0, 79, 0, 0, 74, 0, 78, 0, 81, 0, 86, 0, 0, 0], wave: 'sine', drum: 0.5 },
    lava:    { bpm: 146, bass: [40, 40, 41, 38], chord: [0, 7, 12], lead: [64, 64, 0, 67, 0, 65, 64, 0, 64, 64, 0, 71, 0, 70, 67, 0, 65, 65, 0, 69, 0, 72, 69, 0, 62, 0, 65, 0, 68, 0, 71, 0], wave: 'sawtooth', drum: 1.4 },
    ocean:   { bpm: 126, bass: [45, 48, 41, 43], chord: [0, 7, 12], lead: [69, 72, 76, 0, 81, 0, 79, 76, 72, 0, 76, 79, 0, 84, 83, 0, 81, 0, 77, 72, 0, 77, 81, 0, 79, 0, 74, 71, 74, 0, 0, 0], wave: 'triangle', drum: 1.1 },
    boss:    { bpm: 158, bass: [38, 41, 36, 45], chord: [0, 7, 12], lead: [74, 0, 74, 77, 0, 74, 81, 0, 80, 0, 77, 0, 74, 0, 72, 0, 72, 0, 72, 76, 0, 72, 79, 0, 77, 76, 74, 73, 69, 0, 0, 0], wave: 'sawtooth', drum: 1.6 },
  };
  function tick() {
    if (!ac || ac.state !== 'running') return;
    if (nextT < ac.currentTime - 0.5) nextT = ac.currentTime + 0.05;
    while (nextT < ac.currentTime + 0.18) {
      const s = songs[theme];
      if (!s) { nextT += 0.2; continue; }
      const e = 30 / s.bpm, i = step % 32, bar = (step >> 3) % 4, b = s.bass[bar];
      if (i % 4 === 0 || (s.drum > 1 && i % 2 === 0)) tone(midi(b), midi(b), e * 1.8, 'triangle', 0.42, nextT, musicBus);
      if (i % 2 === 1 || !s.drum) { const c = b + 12 + s.chord[(step >> 1) % 3]; tone(midi(c), midi(c), e * 1.4, 'sine', 0.16, nextT, musicBus); }
      const l = s.lead[i];
      if (l) tone(midi(l), midi(l), e * 1.9, s.wave, s.wave === 'sawtooth' ? 0.09 : s.wave === 'square' ? 0.07 : 0.2, nextT, musicBus);
      if (s.drum) {
        if (i % 8 === 0 || (s.drum > 1 && i % 8 === 5)) tone(120, 42, 0.16, 'sine', 0.55 * s.drum, nextT, musicBus);
        if (i % 8 === 4) noise(0.12, 2200, 1200, 0.28 * s.drum, nextT, musicBus);
        if (i % 2 === 1) noise(0.03, 7000, 7000, 0.1 * s.drum, nextT, musicBus, 1, 'highpass');
      }
      step++; nextT += e;
    }
  }
  const music = n => { if (theme !== n) { theme = n; step = 0; } };
  return { start, setOn, play, music, get on() { return on; }, suspend: () => ac && ac.suspend(), resume: () => ac && ac.resume() };
})();
