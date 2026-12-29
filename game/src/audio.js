// Polar Curl — procedural WebAudio sounds, no external assets.
export function createAudio() {
  let ctx = null;
  let slide = null;
  let slideGain = null;
  let muted = false;

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, duration, type = 'sine', volume = 0.14, endFreq = null) {
    const ac = ensure();
    if (!ac) return;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, ac.currentTime + duration);
    g.gain.setValueAtTime(volume, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + duration);
    osc.connect(g).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function noise(duration, volume = 0.12, filterFreq = 1200) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * duration);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.value = volume;
    src.connect(filter).connect(g).connect(ac.destination);
    src.start();
  }

  return {
    unlock() {
      // Browsers block WebAudio before a user gesture; call this from the first click/key.
      ensure();
    },
    setMuted(v) {
      muted = v;
      if (slideGain && ctx) slideGain.gain.value = 0;
    },
    toggle() {
      muted = !muted;
      if (muted) this.sweepStop();
      else ensure();
      return muted;
    },
    release(polarity) {
      tone(polarity === 1 ? 330 : 294, 0.28, 'triangle', 0.12, polarity === 1 ? 495 : 220);
      noise(0.18, 0.07, 700);
    },
    impact(strength) {
      tone(145, 0.16, 'triangle', Math.min(0.24, 0.06 + strength / 3000), 58);
      noise(0.11, Math.min(0.22, 0.05 + strength / 3500), 2200);
    },
    magnet(attract) {
      tone(attract ? 520 : 390, 0.22, 'sine', 0.07, attract ? 780 : 260);
    },
    bell() {
      tone(660, 0.55, 'sine', 0.14);
      tone(990, 0.45, 'sine', 0.08);
    },
    sweepStart() {
      const ac = ensure();
      if (!ac || slide) return;
      const len = ac.sampleRate;
      const buf = ac.createBuffer(1, len, ac.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      slide = ac.createBufferSource();
      slide.buffer = buf;
      slide.loop = true;
      const filter = ac.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 2600;
      slideGain = ac.createGain();
      slideGain.gain.value = 0.045;
      slide.connect(filter).connect(slideGain).connect(ac.destination);
      slide.start();
    },
    sweepStop() {
      if (slideGain && ctx) slideGain.gain.value = 0;
      if (slide) {
        try { slide.stop(); } catch {}
        slide = null;
        slideGain = null;
      }
    },
  };
}
