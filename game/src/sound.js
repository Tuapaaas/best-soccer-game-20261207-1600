// sound.js — every sound is synthesized with WebAudio: no audio files,
// no network, just oscillators and filtered noise. A kick thumps, the
// whistle trills, and a goal brings the crowd roaring in.

export function createSound() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function blip(freq, dur, type, gain, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const osc = ac.createOscillator();
    const g = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ac.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  // A burst of filtered noise, used for the crowd swell on a goal.
  function noiseBurst(dur, gain, filterFreq) {
    if (muted) return;
    const ac = ensure();
    if (!ac) return;
    const t = ac.currentTime;
    const len = Math.floor(ac.sampleRate * dur);
    const buf = ac.createBuffer(1, len, ac.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buf;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    filter.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(filter).connect(g).connect(ac.destination);
    src.start(t);
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    isMuted() { return muted; },
    kick() { blip(140, 0.09, 'triangle', 0.25, 60); },
    pass() { blip(320, 0.06, 'sine', 0.14, 240); },
    bounce() { blip(90, 0.05, 'sine', 0.1, 70); },
    whistle(long) {
      blip(2100, long ? 0.5 : 0.18, 'square', 0.08);
      setTimeout(() => blip(2100, long ? 0.5 : 0.18, 'square', 0.08), long ? 560 : 220);
      if (long) setTimeout(() => blip(2100, 0.7, 'square', 0.08), 1180);
    },
    click() { blip(660, 0.05, 'sine', 0.12); },
    // Goal: the crowd roars, then a little rising cheer melody.
    goal() {
      noiseBurst(1.6, 0.5, 900);
      noiseBurst(1.2, 0.3, 1400);
      const notes = [523, 659, 784, 1047];
      notes.forEach((f, i) => setTimeout(() => blip(f, 0.22, 'triangle', 0.16), 120 + i * 110));
    },
  };
}
