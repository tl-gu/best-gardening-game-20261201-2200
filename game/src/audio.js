// Verdant Vale — audio: every sound is synthesized live with WebAudio.
// No audio files, no network: a plip for planting, a splash for watering,
// a chime for harvest, a buzz for pests, a ding for coins.
export function createSounds() {
  let ctx = null;
  let muted = false;

  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, ac.currentTime);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
    gain.gain.setValueAtTime(vol || 0.12, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    osc.connect(gain).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + dur);
  }

  function noise(dur, vol, filterFreq) {
    if (muted) return;
    const ac = audio();
    if (!ac) return;
    const len = Math.floor(ac.sampleRate * dur);
    const buffer = ac.createBuffer(1, len, ac.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    const filter = ac.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = filterFreq || 1200;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(vol || 0.15, ac.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
    src.connect(filter).connect(gain).connect(ac.destination);
    src.start();
  }

  return {
    get muted() { return muted; },
    toggleMute() { muted = !muted; return muted; },
    plant() { tone(520, 0.12, 'sine', 0.14, 780); },
    water() { noise(0.35, 0.16, 900); tone(300, 0.2, 'sine', 0.05, 180); },
    harvest() { tone(660, 0.1, 'triangle', 0.14); setTimeout(() => tone(880, 0.16, 'triangle', 0.14), 80); },
    coin() { tone(990, 0.1, 'square', 0.07); setTimeout(() => tone(1320, 0.18, 'square', 0.07), 70); },
    pest() { tone(180, 0.3, 'sawtooth', 0.06, 120); },
    shoo() { noise(0.15, 0.12, 2400); },
    weed() { noise(0.12, 0.1, 600); },
    refill() { noise(0.4, 0.14, 700); tone(440, 0.25, 'sine', 0.06, 660); },
    season() { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.1), i * 110)); },
    festival() { [523, 659, 784, 1046, 1318].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.12), i * 130)); },
    click() { tone(700, 0.06, 'sine', 0.08); },
  };
}
