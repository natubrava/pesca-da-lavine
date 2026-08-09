/**
 * AudioSynthesizer - lightweight procedural Web Audio engine.
 * All core sounds work offline without downloading samples.
 */
export class AudioSynthesizer {
  constructor() {
    this.ctx = null;
    this.engineGain = null;
    this.engineOsc = null;
    this.engineSub = null;
    this.engineFilter = null;
    this.engineLfo = null;
    this.isEnginePlaying = false;

    // Continuous Water Wash Sound (Hull moving through water)
    this.waterWashGain = null;
    this.waterWashSource = null;
    this.waterWashFilter = null;
    this.isWaterWashActive = false;

    // Rowing cadence & alternating stereo position
    this.lastRowTime = 0;
    this.rowSide = -1;
  }

  init() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    this.initWaterWash();
  }

  createNoiseBuffer(duration) {
    const frameCount = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, frameCount, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let previous = 0;
    for (let i = 0; i < frameCount; i++) {
      const white = Math.random() * 2 - 1;
      previous = previous * 0.72 + white * 0.28;
      data[i] = previous;
    }
    return buffer;
  }

  // --- Hull Water Wash Sound (Constant background hydrodynamic water slosh) ---
  initWaterWash() {
    if (this.isWaterWashActive || !this.ctx) return;

    // Generate 2 seconds of pinkish noise for ocean water spray
    const bufferSize = this.ctx.sampleRate * 2.0;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99886 * b0 + white * 0.0555179;
      b1 = 0.99332 * b1 + white * 0.0750759;
      b2 = 0.96900 * b2 + white * 0.1538520;
      b3 = 0.86650 * b3 + white * 0.3104856;
      b4 = 0.55000 * b4 + white * 0.5329522;
      b5 = -0.7616 * b5 - white * 0.0168980;
      data[i] = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362;
      data[i] *= 0.05; // smooth gain scale
      b6 = white * 0.115926;
    }

    this.waterWashSource = this.ctx.createBufferSource();
    this.waterWashSource.buffer = buffer;
    this.waterWashSource.loop = true;

    this.waterWashFilter = this.ctx.createBiquadFilter();
    this.waterWashFilter.type = 'lowpass';
    this.waterWashFilter.frequency.setValueAtTime(450, this.ctx.currentTime);

    this.waterWashGain = this.ctx.createGain();
    this.waterWashGain.gain.setValueAtTime(0.001, this.ctx.currentTime);

    this.waterWashSource.connect(this.waterWashFilter);
    this.waterWashFilter.connect(this.waterWashGain);
    this.waterWashGain.connect(this.ctx.destination);

    this.waterWashSource.start(0);
    this.isWaterWashActive = true;
  }

  setWaterWashSpeed(speedRatio) {
    if (!this.waterWashGain || !this.ctx) return;
    const absSpeed = Math.abs(speedRatio);
    // Soft soothing water slosh, max volume 0.14
    const targetVol = Math.max(0.001, Math.min(0.14, absSpeed * 0.12));
    const targetCutoff = 350 + absSpeed * 700;

    this.waterWashGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.2);
    this.waterWashFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.2);
  }

  // --- Realistic Ignition Key Switch & Starter Crank ---
  playIgnitionKey() {
    this.init();
    const now = this.ctx.currentTime;

    // 1. Key Turn Mechanical Metallic Snap ("Click-clack")
    const keyOsc = this.ctx.createOscillator();
    const keyGain = this.ctx.createGain();
    keyOsc.type = 'triangle';
    keyOsc.frequency.setValueAtTime(1400, now);
    keyOsc.frequency.exponentialRampToValueAtTime(400, now + 0.05);

    keyGain.gain.setValueAtTime(0.2, now);
    keyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    keyOsc.connect(keyGain);
    keyGain.connect(this.ctx.destination);
    keyOsc.start(now);
    keyOsc.stop(now + 0.06);

    // 2. Starter Electric Motor Crank (Whirring crank up before firing)
    const starterOsc = this.ctx.createOscillator();
    const starterGain = this.ctx.createGain();
    starterOsc.type = 'sawtooth';
    starterOsc.frequency.setValueAtTime(45, now + 0.06);
    starterOsc.frequency.exponentialRampToValueAtTime(160, now + 0.32);

    const starterFilter = this.ctx.createBiquadFilter();
    starterFilter.type = 'lowpass';
    starterFilter.frequency.setValueAtTime(320, now + 0.06);

    starterGain.gain.setValueAtTime(0.001, now + 0.06);
    starterGain.gain.linearRampToValueAtTime(0.15, now + 0.15);
    starterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    starterOsc.connect(starterFilter);
    starterFilter.connect(starterGain);
    starterGain.connect(this.ctx.destination);

    starterOsc.start(now + 0.06);
    starterOsc.stop(now + 0.35);
  }

  startEngine() {
    this.init();
    if (this.isEnginePlaying) return;

    this.playIgnitionKey();
    const now = this.ctx.currentTime + 0.32;

    // Warm, Soothing Marine Diesel Engine
    // Filtered lowpass to keep it pleasant and realistic without high ear-fatiguing frequency buzz
    this.engineOsc = this.ctx.createOscillator();
    this.engineSub = this.ctx.createOscillator();
    this.engineFilter = this.ctx.createBiquadFilter();
    this.engineGain = this.ctx.createGain();

    this.engineOsc.type = 'sawtooth';
    this.engineOsc.frequency.setValueAtTime(48, now); // Warm 48Hz idle pitch

    this.engineSub.type = 'sine';
    this.engineSub.frequency.setValueAtTime(24, now); // Sub-bass body

    // Lowpass cutoff at 200Hz for smooth, comfortable marine motor thrum
    this.engineFilter.type = 'lowpass';
    this.engineFilter.frequency.setValueAtTime(210, now);

    // LFO for periodic engine cylinder chug (7 chugs/sec)
    this.engineLfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    this.engineLfo.frequency.setValueAtTime(7, now);
    lfoGain.gain.setValueAtTime(25, now);
    this.engineLfo.connect(lfoGain);
    lfoGain.connect(this.engineFilter.frequency);
    this.engineLfo.start(now);

    // Master engine gain tuned to smooth comfort (0.11 max volume)
    this.engineGain.gain.setValueAtTime(0.001, now);
    this.engineGain.gain.linearRampToValueAtTime(0.11, now + 0.4);

    this.engineOsc.connect(this.engineFilter);
    this.engineSub.connect(this.engineFilter);
    this.engineFilter.connect(this.engineGain);
    this.engineGain.connect(this.ctx.destination);

    this.engineOsc.start(now);
    this.engineSub.start(now);
    this.isEnginePlaying = true;
  }

  setEngineSpeed(speedRatio) {
    if (!this.isEnginePlaying || !this.engineOsc || !this.ctx) return;
    const absSpeed = Math.abs(speedRatio);

    // Soft pitch shift: 48Hz idle -> 78Hz max speed
    const targetFreq = 48 + absSpeed * 30;
    // Lowpass cutoff expands slightly with speed: 210Hz -> 340Hz
    const targetCutoff = 210 + absSpeed * 130;
    // Volume stays comfortably level: 0.11 idle -> 0.14 max throttle
    const targetVol = 0.11 + absSpeed * 0.03;

    this.engineOsc.frequency.setTargetAtTime(targetFreq, this.ctx.currentTime, 0.15);
    this.engineFilter.frequency.setTargetAtTime(targetCutoff, this.ctx.currentTime, 0.15);
    this.engineGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.15);
  }

  stopEngine() {
    if (!this.isEnginePlaying || !this.engineGain || !this.ctx) return;
    const now = this.ctx.currentTime;
    this.engineGain.gain.linearRampToValueAtTime(0.001, now + 0.35);
    setTimeout(() => {
      if (this.engineOsc) {
        try {
          this.engineOsc.stop();
          this.engineSub.stop();
          this.engineLfo?.stop();
          this.engineOsc.disconnect();
          this.engineSub.disconnect();
          this.engineLfo?.disconnect();
        } catch (e) {}
      }
      this.isEnginePlaying = false;
    }, 380);
  }

  // --- Rowing / oar entering, pulling and leaving the water ---
  playRowStroke(intensity = 1) {
    this.init();
    const now = this.ctx.currentTime;

    if (now - this.lastRowTime < 0.82) return;
    this.lastRowTime = now;
    this.rowSide *= -1;

    const source = this.ctx.createBufferSource();
    source.buffer = this.createNoiseBuffer(0.62);
    source.playbackRate.setValueAtTime(0.96 + Math.random() * 0.08, now);

    // Soft splash as the wooden blade touches the water.
    const splashFilter = this.ctx.createBiquadFilter();
    splashFilter.type = 'lowpass';
    splashFilter.frequency.setValueAtTime(1700, now);
    splashFilter.frequency.exponentialRampToValueAtTime(420, now + 0.48);
    splashFilter.Q.setValueAtTime(0.7, now);

    const splashGain = this.ctx.createGain();
    splashGain.gain.setValueAtTime(0.001, now);
    splashGain.gain.linearRampToValueAtTime(0.14 * intensity, now + 0.035);
    splashGain.gain.exponentialRampToValueAtTime(0.035, now + 0.34);
    splashGain.gain.exponentialRampToValueAtTime(0.001, now + 0.60);

    // Low water pull gives the sense of somebody rowing behind the player.
    const pullFilter = this.ctx.createBiquadFilter();
    pullFilter.type = 'bandpass';
    pullFilter.frequency.setValueAtTime(310 + Math.random() * 45, now);
    pullFilter.Q.setValueAtTime(0.8, now);

    const pullGain = this.ctx.createGain();
    pullGain.gain.setValueAtTime(0.001, now);
    pullGain.gain.linearRampToValueAtTime(0.055 * intensity, now + 0.11);
    pullGain.gain.linearRampToValueAtTime(0.035 * intensity, now + 0.42);
    pullGain.gain.exponentialRampToValueAtTime(0.001, now + 0.62);

    const mix = this.ctx.createGain();
    mix.gain.setValueAtTime(0.9, now);
    const panner = this.ctx.createStereoPanner ? this.ctx.createStereoPanner() : null;
    if (panner) panner.pan.setValueAtTime(this.rowSide * 0.22, now);

    source.connect(splashFilter);
    source.connect(pullFilter);
    splashFilter.connect(splashGain);
    pullFilter.connect(pullGain);
    splashGain.connect(mix);
    pullGain.connect(mix);
    if (panner) {
      mix.connect(panner);
      panner.connect(this.ctx.destination);
    } else {
      mix.connect(this.ctx.destination);
    }

    // Quiet wooden oarlock movement, intentionally subtle and non-squeaky.
    const wood = this.ctx.createOscillator();
    const woodFilter = this.ctx.createBiquadFilter();
    const woodGain = this.ctx.createGain();
    wood.type = 'triangle';
    wood.frequency.setValueAtTime(185 + Math.random() * 18, now + 0.07);
    wood.frequency.exponentialRampToValueAtTime(118, now + 0.24);
    woodFilter.type = 'lowpass';
    woodFilter.frequency.setValueAtTime(430, now);
    woodGain.gain.setValueAtTime(0.001, now + 0.07);
    woodGain.gain.linearRampToValueAtTime(0.018 * intensity, now + 0.11);
    woodGain.gain.exponentialRampToValueAtTime(0.001, now + 0.27);
    wood.connect(woodFilter);
    woodFilter.connect(woodGain);
    woodGain.connect(mix);

    source.start(now);
    source.stop(now + 0.64);
    wood.start(now + 0.07);
    wood.stop(now + 0.28);
  }

  // --- Anchor Drop Sound (Chain & Water Splash) ---
  playAnchor() {
    this.init();
    const now = this.ctx.currentTime;

    // Metal chain noise pulses
    const bufferSize = this.ctx.sampleRate * 0.6;
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const output = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = Math.random() * 2 - 1;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.Q.setValueAtTime(5, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.6);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);

    noise.start(now);
  }

  // --- Fishing Spot Arrival Chime ---
  playFishingChime() {
    this.init();
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((freq, index) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + index * 0.1);

      gain.gain.setValueAtTime(0.3, now + index * 0.1);
      gain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.1 + 0.6);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + index * 0.1);
      osc.stop(now + index * 0.1 + 0.6);
    });
  }

  // --- Seagull Chirp ---
  playSeagull() {
    this.init();
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(1800, now);
    osc.frequency.linearRampToValueAtTime(2400, now + 0.15);
    osc.frequency.linearRampToValueAtTime(1900, now + 0.3);

    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.01, now + 0.35);

    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    osc.stop(now + 0.35);
  }

  // --- Victory Fanfare ---
  playVictory() {
    this.init();
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, d: 0.15 },
      { f: 659.25, d: 0.15 },
      { f: 783.99, d: 0.15 },
      { f: 1046.50, d: 0.5 }
    ];
    let timeOffset = 0;
    melody.forEach((note) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(note.f, now + timeOffset);

      gain.gain.setValueAtTime(0.35, now + timeOffset);
      gain.gain.exponentialRampToValueAtTime(0.001, now + timeOffset + note.d);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now + timeOffset);
      osc.stop(now + timeOffset + note.d);
      timeOffset += note.d * 0.8;
    });
  }

  // --- Collision Hard Impact (Wood smashing into rock/stone) ---
  playCollisionHard(intensity) {
    this.init();
    const now = this.ctx.currentTime;
    const vol = 0.15 + intensity * 0.4;

    // Low-frequency thud from impact body
    const thudOsc = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thudOsc.type = 'sine';
    thudOsc.frequency.setValueAtTime(80 + intensity * 40, now);
    thudOsc.frequency.exponentialRampToValueAtTime(30, now + 0.25);
    thudGain.gain.setValueAtTime(vol, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    thudOsc.connect(thudGain);
    thudGain.connect(this.ctx.destination);
    thudOsc.start(now);
    thudOsc.stop(now + 0.35);

    // High-frequency crack/breaking burst
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.15);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.15));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const crackFilter = this.ctx.createBiquadFilter();
    crackFilter.type = 'bandpass';
    crackFilter.frequency.setValueAtTime(2500, now);
    crackFilter.Q.setValueAtTime(2, now);

    const crackGain = this.ctx.createGain();
    crackGain.gain.setValueAtTime(vol * 0.8, now);
    crackGain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    noise.connect(crackFilter);
    crackFilter.connect(crackGain);
    crackGain.connect(this.ctx.destination);
    noise.start(now);
  }

  // --- Collision Soft / Scraping (Boat scraping along rock surface) ---
  playCollisionSoft(intensity) {
    this.init();
    const now = this.ctx.currentTime;
    const vol = 0.08 + intensity * 0.2;

    // Grinding scrape noise with bandpass filtering
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.4);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.4));
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(800 + intensity * 600, now);
    filter.Q.setValueAtTime(3, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }

  // --- Wood Creak (Post-impact structural creaking sound) ---
  playWoodCreak() {
    this.init();
    const now = this.ctx.currentTime;

    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    // Wavering pitch simulates wood fibers bending
    osc1.type = 'sine';
    osc1.frequency.setValueAtTime(220, now);
    osc1.frequency.linearRampToValueAtTime(180, now + 0.2);
    osc1.frequency.linearRampToValueAtTime(240, now + 0.35);
    osc1.frequency.linearRampToValueAtTime(160, now + 0.5);

    osc2.type = 'triangle';
    osc2.frequency.setValueAtTime(330, now);
    osc2.frequency.linearRampToValueAtTime(280, now + 0.3);

    gain.gain.setValueAtTime(0.06, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.1);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(this.ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.55);
    osc2.stop(now + 0.55);
  }

  // --- Water Splash on Collision Impact ---
  playSplash(intensity) {
    this.init();
    const now = this.ctx.currentTime;
    const vol = 0.1 + intensity * 0.25;

    // White noise with decaying lowpass = water splash
    const bufferSize = Math.floor(this.ctx.sampleRate * 0.5);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3000, now);
    filter.frequency.exponentialRampToValueAtTime(400, now + 0.4);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    noise.start(now);
  }
}
