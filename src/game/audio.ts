import { SoundMaterial } from './types';

export type CreatureSoundKind = 'sheep' | 'pig' | 'slime' | 'crawler';

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private rainGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private rainSource: AudioBufferSourceNode | null = null;
  private windSource: AudioBufferSourceNode | null = null;
  private windLfo: OscillatorNode | null = null;
  private ambienceStarted = false;
  private stepParity = 0;
  public muted = false;

  unlock() {
    if (this.muted) return;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();

      // Master bus with gentle compression so overlapping breaks/steps stay crisp and clip-free
      this.compressor = this.ctx.createDynamicsCompressor();
      this.compressor.threshold.setValueAtTime(-16, this.ctx.currentTime);
      this.compressor.knee.setValueAtTime(14, this.ctx.currentTime);
      this.compressor.ratio.setValueAtTime(4, this.ctx.currentTime);
      this.compressor.attack.setValueAtTime(0.004, this.ctx.currentTime);
      this.compressor.release.setValueAtTime(0.12, this.ctx.currentTime);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(0.92, this.ctx.currentTime);

      this.compressor.connect(this.masterGain).connect(this.ctx.destination);
      this.createNoiseBuffer();
    }
    this.ensureAmbience();
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  setMuted(muted: boolean) {
    this.muted = muted;
    if (this.ctx && muted) {
      const t = this.ctx.currentTime;
      this.rainGain?.gain.setTargetAtTime(0, t, 0.08);
      this.windGain?.gain.setTargetAtTime(0, t, 0.08);
    }
  }

  private ensureAmbience() {
    const out = this.out;
    if (this.ambienceStarted || !this.ctx || !out) return;
    this.ambienceStarted = true;

    const ctx = this.ctx;
    const len = Math.floor(ctx.sampleRate * 2.2);
    const ambBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = ambBuf.getChannelData(0);
    // Soft pink-weighted noise for smooth rain & wind ambience
    let b0 = 0;
    let b1 = 0;
    let b2 = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.997 * b0 + white * 0.029;
      b1 = 0.985 * b1 + white * 0.032;
      b2 = 0.950 * b2 + white * 0.048;
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.22) * 1.15));
    }

    // Rain bed: crisp patter bandpass + soft warm lowpass body
    const rainSrc = ctx.createBufferSource();
    rainSrc.buffer = ambBuf;
    rainSrc.loop = true;

    const rainBp = ctx.createBiquadFilter();
    rainBp.type = 'bandpass';
    rainBp.frequency.setValueAtTime(1750, ctx.currentTime);
    rainBp.Q.setValueAtTime(0.55, ctx.currentTime);

    const rainLp = ctx.createBiquadFilter();
    rainLp.type = 'lowpass';
    rainLp.frequency.setValueAtTime(4200, ctx.currentTime);

    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(0, ctx.currentTime);

    rainSrc.connect(rainBp).connect(rainLp).connect(rainGain).connect(out);
    rainSrc.start();
    this.rainSource = rainSrc;
    this.rainGain = rainGain;

    // Wind / snow howl bed: slow LFO sweeping bandpass
    const windSrc = ctx.createBufferSource();
    windSrc.buffer = ambBuf;
    windSrc.loop = true;

    const windBp = ctx.createBiquadFilter();
    windBp.type = 'bandpass';
    windBp.frequency.setValueAtTime(380, ctx.currentTime);
    windBp.Q.setValueAtTime(2.6, ctx.currentTime);

    const windLfo = ctx.createOscillator();
    windLfo.type = 'sine';
    windLfo.frequency.setValueAtTime(0.14, ctx.currentTime);
    const lfoGain = ctx.createGain();
    lfoGain.gain.setValueAtTime(135, ctx.currentTime);
    windLfo.connect(lfoGain).connect(windBp.frequency);

    const windGain = ctx.createGain();
    windGain.gain.setValueAtTime(0, ctx.currentTime);

    windSrc.connect(windBp).connect(windGain).connect(out);
    windSrc.start();
    windLfo.start();
    this.windSource = windSrc;
    this.windLfo = windLfo;
    this.windGain = windGain;
  }

  updateWeatherAmbience(rainIntensity: number, snowIntensity: number, stormIntensity: number, active: boolean) {
    if (!this.ctx || !this.rainGain || !this.windGain) return;
    const t = this.ctx.currentTime;
    if (!active || this.muted) {
      this.rainGain.gain.setTargetAtTime(0, t, 0.2);
      this.windGain.gain.setTargetAtTime(0, t, 0.2);
      return;
    }
    const targetRain = Math.min(0.15, rainIntensity * 0.085 + stormIntensity * 0.055);
    const targetWind = Math.min(0.12, snowIntensity * 0.055 + stormIntensity * 0.065);
    this.rainGain.gain.setTargetAtTime(targetRain, t, 0.25);
    this.windGain.gain.setTargetAtTime(targetWind, t, 0.35);
  }

  private get out(): AudioNode | null {
    return this.compressor ?? this.ctx?.destination ?? null;
  }

  private createNoiseBuffer() {
    if (!this.ctx) return;
    const len = Math.floor(this.ctx.sampleRate * 0.8);
    const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    // Slightly textured white noise
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      data[i] = white * 0.86 + last * 0.14;
      last = white;
    }
    this.noiseBuffer = buf;
  }

  private playFilteredNoise(
    freq: number,
    q: number,
    duration: number,
    gainPeak: number,
    filterType: BiquadFilterType = 'bandpass',
    freqEnd?: number,
    delay = 0,
    attack = 0.006
  ) {
    const out = this.out;
    if (this.muted || !this.ctx || !this.noiseBuffer || !out) return;
    const start = this.ctx.currentTime + delay;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    // Randomize buffer start offset so consecutive grains never sound identical
    const maxOffset = Math.max(0.01, this.noiseBuffer.duration - duration - 0.05);
    const offset = Math.random() * maxOffset;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(40, freq), start);
    if (freqEnd !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), start + duration);
    }
    filter.Q.setValueAtTime(q, start);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    src.connect(filter).connect(gain).connect(out);
    src.start(start, offset, duration + 0.03);
  }

  private playTone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    gainPeak: number,
    type: OscillatorType = 'triangle',
    delay = 0,
    attack = 0.006,
    filterFreq?: number
  ) {
    const out = this.out;
    if (this.muted || !this.ctx || !out) return;
    const start = this.ctx.currentTime + delay;
    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(30, freqStart), start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(30, freqEnd), start + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(gainPeak, start + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    if (filterFreq) {
      const lpf = this.ctx.createBiquadFilter();
      lpf.type = 'lowpass';
      lpf.frequency.setValueAtTime(filterFreq, start);
      osc.connect(lpf).connect(gain).connect(out);
    } else {
      osc.connect(gain).connect(out);
    }

    osc.start(start);
    osc.stop(start + duration + 0.03);
  }

  playStep(mat: SoundMaterial) {
    this.stepParity = 1 - this.stepParity;
    const parityShift = this.stepParity === 0 ? 0.96 : 1.04;
    const jitter = (0.9 + Math.random() * 0.2) * parityShift;

    switch (mat) {
      case 'grass':
        // Soft turf tap + fibrous grass rustle
        this.playTone(95 * jitter, 58 * jitter, 0.055, 0.045, 'sine');
        this.playFilteredNoise(1350 * jitter, 1.3, 0.075, 0.05, 'bandpass', 720 * jitter);
        break;
      case 'leaves':
        // Airy crisp foliage brush
        this.playFilteredNoise(2100 * jitter, 1.1, 0.09, 0.05, 'bandpass', 1100 * jitter);
        this.playFilteredNoise(3600 * jitter, 1.8, 0.05, 0.025, 'highpass', undefined, 0.025);
        break;
      case 'dirt':
        // Soft soil crunch + subtle pebble
        this.playTone(110 * jitter, 62 * jitter, 0.05, 0.05, 'triangle');
        this.playFilteredNoise(680 * jitter, 1.0, 0.085, 0.06, 'bandpass', 360 * jitter);
        break;
      case 'sand':
        // Dry granular hiss step
        this.playFilteredNoise(1050 * jitter, 0.8, 0.095, 0.055, 'bandpass', 580 * jitter);
        this.playFilteredNoise(2400 * jitter, 1.5, 0.05, 0.025, 'highpass', undefined, 0.02);
        break;
      case 'snow':
        // Crisp muffled powder crunch
        this.playFilteredNoise(1500 * jitter, 1.2, 0.095, 0.055, 'bandpass', 880 * jitter);
        this.playFilteredNoise(3400 * jitter, 1.6, 0.07, 0.032, 'highpass', undefined, 0.015);
        break;
      case 'stone':
        // Hard heel clack + short rocky scrape
        this.playTone(195 * jitter, 98 * jitter, 0.05, 0.072, 'triangle', 0, 0.003, 900);
        this.playFilteredNoise(1750 * jitter, 2.2, 0.042, 0.048, 'bandpass', 920 * jitter);
        break;
      case 'wood':
        // Warm hollow timber knock
        this.playTone(235 * jitter, 128 * jitter, 0.065, 0.085, 'triangle', 0, 0.003, 1200);
        this.playTone(465 * jitter, 260 * jitter, 0.04, 0.032, 'sine');
        break;
      case 'glass':
        // Crisp light glass tap
        this.playTone(1480 * jitter, 1020 * jitter, 0.05, 0.04, 'sine');
        this.playTone(2950 * jitter, 2100 * jitter, 0.035, 0.018, 'sine');
        break;
      case 'water':
        // Soft slosh + splash tail
        this.playFilteredNoise(460 * jitter, 0.85, 0.16, 0.085, 'bandpass', 1280 * jitter);
        this.playFilteredNoise(1800 * jitter, 1.4, 0.09, 0.035, 'highpass', undefined, 0.04);
        break;
    }
  }

  playMineTick(mat: SoundMaterial) {
    const j = 0.88 + Math.random() * 0.24;
    switch (mat) {
      case 'stone':
        this.playTone(320 * j, 155 * j, 0.045, 0.06, 'triangle', 0, 0.003);
        this.playFilteredNoise(2200 * j, 2.1, 0.038, 0.042, 'bandpass', 1100 * j);
        break;
      case 'wood':
        this.playTone(215 * j, 108 * j, 0.055, 0.075, 'triangle', 0, 0.003, 1100);
        this.playFilteredNoise(880 * j, 1.6, 0.04, 0.03);
        break;
      case 'glass':
        this.playTone(1850 * j, 1250 * j, 0.045, 0.045, 'sine');
        break;
      case 'snow':
      case 'sand':
        this.playFilteredNoise(1200 * j, 1.1, 0.055, 0.048, 'bandpass', 620 * j);
        break;
      default:
        this.playTone(145 * j, 82 * j, 0.04, 0.038, 'sine');
        this.playFilteredNoise(920 * j, 1.3, 0.055, 0.05, 'bandpass', 480 * j);
        break;
    }
  }

  playBlockBreak(mat: SoundMaterial) {
    const j = 0.9 + Math.random() * 0.22;
    switch (mat) {
      case 'glass':
        // Bright crystalline shatter with staggered shard chimes
        this.playFilteredNoise(3600 * j, 1.4, 0.16, 0.11, 'highpass', 1800);
        this.playTone(2400 * j, 1100 * j, 0.11, 0.07, 'triangle', 0, 0.002);
        this.playTone(3120 * j, 1640 * j, 0.09, 0.055, 'sine', 0.028, 0.002);
        this.playTone(2780 * j, 1380 * j, 0.08, 0.045, 'sine', 0.058, 0.002);
        this.playTone(3580 * j, 2200 * j, 0.07, 0.035, 'sine', 0.092, 0.002);
        break;
      case 'stone':
        // Heavy crack + sub-thud + staggered falling rock chips
        this.playTone(165 * j, 58 * j, 0.14, 0.14, 'triangle', 0, 0.003);
        this.playFilteredNoise(1650 * j, 1.2, 0.12, 0.13, 'bandpass', 480 * j);
        this.playFilteredNoise(2150 * j, 2.0, 0.06, 0.07, 'bandpass', 920 * j, 0.045);
        this.playFilteredNoise(1380 * j, 1.8, 0.07, 0.055, 'bandpass', 620 * j, 0.09);
        break;
      case 'wood':
        // Hollow snap + timber splinter crackle
        this.playTone(265 * j, 96 * j, 0.12, 0.13, 'triangle', 0, 0.003, 1300);
        this.playTone(145 * j, 72 * j, 0.1, 0.08, 'square', 0, 0.004, 650);
        this.playFilteredNoise(920 * j, 1.6, 0.09, 0.085, 'bandpass', 480 * j, 0.015);
        this.playFilteredNoise(1620 * j, 2.2, 0.055, 0.045, 'bandpass', 880 * j, 0.06);
        break;
      case 'grass':
      case 'leaves':
        // Soft fibrous rip + leafy scatter
        this.playTone(150 * j, 78 * j, 0.08, 0.075, 'sine');
        this.playFilteredNoise(1420 * j, 1.0, 0.14, 0.11, 'bandpass', 420 * j);
        this.playFilteredNoise(2400 * j, 1.5, 0.1, 0.05, 'bandpass', 1100 * j, 0.04);
        break;
      case 'sand':
      case 'dirt':
        // Earthy puff + cascading grit tail
        this.playTone(132 * j, 62 * j, 0.11, 0.1, 'triangle');
        this.playFilteredNoise(880 * j, 0.85, 0.14, 0.11, 'bandpass', 320 * j);
        this.playFilteredNoise(1650 * j, 1.2, 0.11, 0.055, 'bandpass', 580 * j, 0.05);
        break;
      case 'snow':
        // Crisp muffled collapse
        this.playTone(170 * j, 84 * j, 0.09, 0.07, 'sine');
        this.playFilteredNoise(1950 * j, 1.0, 0.15, 0.1, 'bandpass', 720 * j);
        break;
      default:
        this.playFilteredNoise(980 * j, 0.9, 0.14, 0.11, 'bandpass', 340 * j);
        break;
    }
  }

  playBlockPlace(mat: SoundMaterial) {
    const j = 0.92 + Math.random() * 0.16;
    switch (mat) {
      case 'stone':
        this.playTone(215 * j, 118 * j, 0.08, 0.12, 'triangle', 0, 0.003, 950);
        this.playFilteredNoise(1500 * j, 2.0, 0.045, 0.055, 'bandpass', 780 * j);
        break;
      case 'wood':
        this.playTone(295 * j, 150 * j, 0.085, 0.13, 'triangle', 0, 0.003, 1300);
        this.playTone(540 * j, 310 * j, 0.045, 0.038, 'sine');
        break;
      case 'glass':
        this.playTone(1120 * j, 760 * j, 0.075, 0.075, 'sine', 0, 0.003);
        this.playFilteredNoise(2800 * j, 2.4, 0.035, 0.03, 'highpass');
        break;
      case 'grass':
      case 'leaves':
        this.playTone(185 * j, 96 * j, 0.07, 0.085, 'sine');
        this.playFilteredNoise(1280 * j, 1.2, 0.075, 0.068, 'bandpass', 620 * j);
        break;
      case 'sand':
      case 'dirt':
      case 'snow':
        this.playTone(170 * j, 86 * j, 0.075, 0.09, 'triangle');
        this.playFilteredNoise(740 * j, 1.0, 0.075, 0.065, 'bandpass', 390 * j);
        break;
      default:
        this.playTone(185 * j, 95 * j, 0.07, 0.085, 'sine');
        this.playFilteredNoise(650 * j, 1.0, 0.07, 0.06);
        break;
    }
  }

  playCreatureHit(kind: CreatureSoundKind, died: boolean) {
    const j = 0.92 + Math.random() * 0.16;

    // Tactile melee impact thwack
    this.playTone(175 * j, 68 * j, 0.095, 0.14, 'triangle', 0, 0.002);
    this.playFilteredNoise(1350 * j, 1.3, 0.06, 0.09, 'bandpass', 520 * j);

    // Distinct creature vocalization
    switch (kind) {
      case 'sheep':
        this.playTone(360 * j, 275 * j, 0.19, 0.095, 'sawtooth', 0.015, 0.012, 950);
        this.playTone(345 * j, 260 * j, 0.14, 0.045, 'triangle', 0.06, 0.015, 850);
        break;
      case 'pig':
        this.playTone(320 * j, 470 * j, 0.085, 0.085, 'sawtooth', 0.01, 0.008, 1100);
        this.playTone(465 * j, 250 * j, 0.11, 0.075, 'sawtooth', 0.08, 0.008, 920);
        break;
      case 'slime':
        this.playTone(260 * j, 115 * j, 0.15, 0.11, 'sine', 0.008, 0.004);
        this.playTone(420 * j, 190 * j, 0.11, 0.055, 'triangle', 0.045, 0.005, 880);
        this.playFilteredNoise(920 * j, 2.2, 0.09, 0.065, 'bandpass', 360 * j, 0.02);
        break;
      case 'crawler':
        this.playTone(210 * j, 92 * j, 0.16, 0.11, 'sawtooth', 0.01, 0.006, 820);
        this.playFilteredNoise(2100 * j, 1.4, 0.15, 0.085, 'bandpass', 760 * j, 0.01);
        break;
    }

    if (died) {
      this.playTone(480 * j, 180 * j, 0.16, 0.09, 'triangle', 0.09, 0.005);
      this.playFilteredNoise(1800 * j, 0.9, 0.18, 0.075, 'bandpass', 620 * j, 0.09);
    }
  }

  playPickup() {
    this.playTone(580, 980, 0.085, 0.07, 'sine');
    this.playTone(880, 1260, 0.07, 0.04, 'sine', 0.045);
  }

  playCraft() {
    this.playTone(440, 560, 0.08, 0.07, 'triangle');
    this.playTone(660, 880, 0.12, 0.08, 'triangle', 0.065);
  }

  playJump() {
    this.playTone(165, 290, 0.11, 0.055, 'sine');
  }

  playLand(intensity = 1) {
    const amp = Math.min(0.14, 0.055 * intensity);
    this.playTone(115, 52, 0.11, amp, 'triangle');
    this.playFilteredNoise(420, 0.8, 0.09, amp * 0.7);
  }

  playHurt() {
    this.playTone(210, 75, 0.2, 0.16, 'sawtooth', 0, 0.004, 1100);
    this.playFilteredNoise(540, 0.8, 0.16, 0.1);
  }

  playSplash() {
    this.playFilteredNoise(420, 0.7, 0.28, 0.12, 'bandpass', 1100);
    this.playFilteredNoise(1900, 1.2, 0.16, 0.05, 'highpass', undefined, 0.04);
  }

  playEat() {
    this.playFilteredNoise(920, 1.6, 0.08, 0.08);
    this.playFilteredNoise(1080, 1.6, 0.08, 0.08, 'bandpass', undefined, 0.11);
  }

  playSizzle() {
    this.playFilteredNoise(2400, 1.2, 0.28, 0.08, 'highpass', 1100);
  }

  playExplosion() {
    this.playTone(110, 32, 0.42, 0.24, 'sawtooth', 0, 0.004, 720);
    this.playFilteredNoise(480, 0.6, 0.48, 0.22, 'lowpass', 90);
  }

  playThunder() {
    const out = this.out;
    if (this.muted || !this.ctx || !out) return;
    const j = 0.88 + Math.random() * 0.24;
    // Initial distant crack
    this.playFilteredNoise(1150 * j, 0.7, 0.26, 0.14, 'bandpass', 240, 0, 0.012);
    // Low sub impact swell
    this.playTone(86 * j, 34 * j, 1.45, 0.18, 'triangle', 0.04, 0.08, 220);
    // Multi-layered rolling rumble tail (using longer oscillators + filtered noise bursts)
    this.playFilteredNoise(210 * j, 0.6, 0.78, 0.22, 'lowpass', 72, 0.08, 0.06);
    this.playFilteredNoise(165 * j, 0.8, 0.72, 0.15, 'lowpass', 58, 0.52, 0.14);
    this.playFilteredNoise(125 * j, 0.9, 0.7, 0.11, 'lowpass', 48, 1.08, 0.16);
    this.playTone(62 * j, 28, 1.9, 0.09, 'sawtooth', 0.35, 0.22, 130);
  }

  dispose() {
    try {
      this.rainSource?.stop();
      this.windSource?.stop();
      this.windLfo?.stop();
    } catch {
      // Already stopped
    }
    this.rainSource = null;
    this.windSource = null;
    this.windLfo = null;
    this.rainGain = null;
    this.windGain = null;
    this.ambienceStarted = false;
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.compressor = null;
      this.masterGain = null;
    }
  }
}
