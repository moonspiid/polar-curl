// Polar Curl — procedural WebAudio sounds, no external assets, no download.
// Every sound is synthesized: stone glide, granite clack, brush swish, magnet hum, end chime.
export function createAudio() {
  let ctx = null;
  let master = null;
  let unlocked = false; // browsers block WebAudio until the first click or key press
  let muted = false;
  let sweep = null;
  let sweepGain = null;
  let glide = null;
  let glideGain = null;
  let glideFilter = null;

  function ensure() {
    if (muted || !unlocked) return null;
    if (!ctx) {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
      } catch {
        return null;
      }
      master = ctx.createGain();
      master.gain.value = 0.9;
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }

  function out(ac) {
    return master ?? ac.destination;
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
    osc.connect(g).connect(out(ac));
    osc.start();
    osc.stop(ac.currentTime + duration);
  }

  function noise(duration, volume = 0.12, filterFreq = 1200, filterType = 'bandpass', delay = 0) {
    const ac = ensure();
    if (!ac) return;
    const len = Math.max(1, Math.floor(ac.sampleRate * duration));
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.value = filterFreq;
    const g = ac.createGain();
    g.gain.setValueAtTime(volume, ac.currentTime + delay);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + delay + duration);
    src.connect(filter).connect(g).connect(out(ac));
    src.start(ac.currentTime + delay);
    src.stop(ac.currentTime + delay + duration + 0.02);
  }

  function loopingNoise(ac, type, freq) {
    const len = ac.sampleRate * 2;
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = last * 0.82 + white * 0.18; // slight low-pass for a softer, ice-like hiss
      d[i] = last * 2.2;
    }
    const src = ac.createBufferSource();
    src.buffer = buf;
    src.loop = true;
    const filter = ac.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    const g = ac.createGain();
    g.gain.value = 0;
    src.connect(filter).connect(g).connect(out(ac));
    src.start();
    return { src, filter, gain: g };
  }

  return {
    unlock() {
      // Called from the first click or key press: create/resume the AudioContext only then.
      unlocked = true;
      ensure();
    },
    setMuted(v) {
      muted = v;
      if (master) master.gain.value = muted ? 0 : 0.9;
      if (muted) {
        this.sweepStop();
        this.glideStop();
      }
    },
    toggle() {
      muted = !muted;
      if (muted) {
        this.sweepStop();
        this.glideStop();
        if (master) master.gain.value = 0;
      } else {
        unlocked = true;
        const ac = ensure();
        if (ac && master) master.gain.value = 0.9;
      }
      return muted;
    },
    release(polarity) {
      // Stone leaves the hand: soft push plus a short scrape on the pebble.
      tone(polarity === 1 ? 330 : 294, 0.28, 'triangle', 0.11, polarity === 1 ? 495 : 220);
      noise(0.2, 0.07, 700);
    },
    glide(speed) {
      // Continuous stone-on-ice slide, louder and brighter at speed; call every frame with px/s.
      const ac = ensure();
      if (!ac) return;
      if (!(speed > 12)) {
        this.glideStop();
        return;
      }
      if (!glide) glide = loopingNoise(ac, 'lowpass', 420);
      const k = Math.min(1, speed / 420);
      glide.gain.gain.setTargetAtTime(0.035 + k * 0.075, ac.currentTime, 0.06);
      glide.filter.frequency.setTargetAtTime(180 + k * 520, ac.currentTime, 0.08);
    },
    glideStop() {
      if (glide && ctx) {
        glide.gain.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
        const node = glide;
        setTimeout(() => {
          try { node.src.stop(); } catch {}
        }, 260);
      }
      glide = null;
      glideGain = null;
      glideFilter = null;
    },
    impact(strength) {
      // Granite clack: low body thump, bright crack and a short ring.
      const s = Math.min(1, strength / 900);
      tone(145, 0.17, 'triangle', 0.07 + s * 0.17, 56);
      noise(0.09, 0.06 + s * 0.16, 2400);
      noise(0.16, 0.04 + s * 0.09, 950, 'bandpass', 0.015);
      tone(880 + s * 240, 0.1, 'sine', 0.025 + s * 0.03, 520);
    },
    magnet(attract) {
      // Magnet hum: warm rising fifth (attract) or falling dissonant drone (repel).
      const ac = ensure();
      if (!ac) return;
      const t = ac.currentTime;
      const dur = 1.15;
      const base = attract ? 104 : 118;
      const peak = attract ? 156 : 74;
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.075, t + 0.09);
      gain.gain.setValueAtTime(0.075, t + dur - 0.3);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(attract ? 520 : 360, t);
      filter.frequency.exponentialRampToValueAtTime(attract ? 900 : 260, t + dur);
      gain.connect(filter).connect(out(ac));

      const oscA = ac.createOscillator();
      oscA.type = attract ? 'sawtooth' : 'square';
      oscA.frequency.setValueAtTime(base * 0.82, t);
      oscA.frequency.exponentialRampToValueAtTime(peak, t + dur * 0.72);
      // slow vibrato gives the hum its wobble
      const lfo = ac.createOscillator();
      const lfoGain = ac.createGain();
      lfo.frequency.value = attract ? 10.5 : 5.5;
      lfoGain.gain.value = attract ? 5.5 : 8;
      lfo.connect(lfoGain).connect(oscA.frequency);
      const gA = ac.createGain();
      gA.gain.value = 0.55;
      oscA.connect(gA).connect(gain);

      const oscB = ac.createOscillator();
      oscB.type = 'sine';
      oscB.frequency.setValueAtTime(base * (attract ? 1.48 : 1.03), t);
      oscB.frequency.exponentialRampToValueAtTime(peak * (attract ? 1.5 : 0.98), t + dur * 0.72);
      const gB = ac.createGain();
      gB.gain.value = attract ? 0.6 : 0.75;
      oscB.connect(gB).connect(gain);

      for (const o of [oscA, oscB, lfo]) {
        o.start(t);
        o.stop(t + dur + 0.02);
      }
    },
    bell() {
      // Small end-of-end chime: two soft bell partials and a quiet answer.
      tone(660, 0.6, 'sine', 0.12);
      tone(990, 0.5, 'sine', 0.07);
      tone(1320, 0.36, 'sine', 0.04);
    },
    sweepStart() {
      const ac = ensure();
      if (!ac || sweep) return;
      sweep = loopingNoise(ac, 'bandpass', 2600);
      sweepGain = sweep.gain;
      sweepGain.gain.setTargetAtTime(0.05, ac.currentTime, 0.04);
    },
    sweepStop() {
      if (sweep && ctx) {
        sweepGain.gain.setTargetAtTime(0, ctx.currentTime, 0.04);
        const node = sweep;
        setTimeout(() => {
          try { node.src.stop(); } catch {}
        }, 200);
      }
      sweep = null;
      sweepGain = null;
    },
  };
}
