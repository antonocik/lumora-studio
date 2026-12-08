import type { Mood } from './types';

type Chord = number[];

const PROGRESSIONS: Record<Mood, Chord[]> = {
  warm: [
    [60, 64, 67, 71],
    [57, 60, 64, 67],
    [53, 57, 60, 64],
    [55, 59, 62, 65],
  ],
  epic: [
    [50, 53, 57, 62],
    [46, 50, 53, 58],
    [41, 45, 48, 53],
    [43, 47, 50, 55],
  ],
  playful: [
    [55, 59, 62, 67],
    [52, 55, 59, 64],
    [48, 52, 55, 60],
    [50, 54, 57, 62],
  ],
  dark: [
    [45, 48, 52, 55],
    [41, 45, 48, 52],
    [38, 41, 45, 50],
    [40, 44, 47, 50],
  ],
  calm: [
    [53, 57, 60, 64],
    [48, 52, 55, 59],
    [43, 47, 50, 55],
    [45, 49, 52, 57],
  ],
};

const TEMPO: Record<Mood, number> = {
  warm: 4.2,
  epic: 3.6,
  playful: 3.2,
  dark: 4.6,
  calm: 5,
};

const midiToFreq = (midi: number): number => 440 * Math.pow(2, (midi - 69) / 12);

function createImpulse(ctx: AudioContext, seconds: number, decay: number): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
  for (let channel = 0; channel < 2; channel += 1) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < length; i += 1) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, decay);
    }
  }
  return buffer;
}

export class ScoreEngine {
  private ctx: AudioContext | null = null;
  private bus: GainNode | null = null;
  private master: GainNode | null = null;
  private captureDest: MediaStreamAudioDestinationNode | null = null;
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private running = false;
  private voices = new Set<OscillatorNode>();

  constructor(private readonly mood: Mood) {}

  get stream(): MediaStream | null {
    return this.captureDest?.stream ?? null;
  }

  private ensure(capture: boolean): AudioContext {
    if (this.ctx) {
      if (capture && !this.captureDest && this.master) {
        this.captureDest = this.ctx.createMediaStreamDestination();
        this.master.connect(this.captureDest);
      }
      return this.ctx;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const bus = ctx.createGain();
    bus.gain.value = 0.7;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 2400;
    filter.Q.value = 0.4;
    const dry = ctx.createGain();
    dry.gain.value = 0.85;
    const convolver = ctx.createConvolver();
    convolver.buffer = createImpulse(ctx, 2.6, 2.4);
    const wet = ctx.createGain();
    wet.gain.value = 0.32;
    const master = ctx.createGain();
    master.gain.value = 0;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -22;
    compressor.ratio.value = 3;

    bus.connect(filter);
    filter.connect(dry);
    filter.connect(convolver);
    convolver.connect(wet);
    dry.connect(master);
    wet.connect(master);
    master.connect(compressor);
    compressor.connect(ctx.destination);
    if (capture) {
      this.captureDest = ctx.createMediaStreamDestination();
      master.connect(this.captureDest);
    }

    this.ctx = ctx;
    this.bus = bus;
    this.master = master;
    return ctx;
  }

  start(capture = false): void {
    const ctx = this.ensure(capture);
    void ctx.resume();
    if (this.running) return;
    this.running = true;
    this.step = 0;
    this.nextTime = ctx.currentTime + 0.12;
    if (this.master) {
      this.master.gain.cancelScheduledValues(ctx.currentTime);
      this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), ctx.currentTime);
      this.master.gain.linearRampToValueAtTime(0.7, ctx.currentTime + 1.4);
    }
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 420);
  }

  private tick(): void {
    const ctx = this.ctx;
    if (!ctx || !this.running) return;
    while (this.nextTime < ctx.currentTime + 1.4) {
      const progression = PROGRESSIONS[this.mood];
      const chord = progression[this.step % progression.length];
      const duration = TEMPO[this.mood];
      this.scheduleChord(this.nextTime, chord, duration);
      this.nextTime += duration;
      this.step += 1;
    }
  }

  private voice(
    frequency: number,
    type: OscillatorType,
    level: number,
    attack: number,
    release: number,
    start: number,
    duration: number,
    detune = 0,
  ): void {
    const ctx = this.ctx;
    if (!ctx || !this.bus) return;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    osc.detune.value = detune;
    const end = start + duration;
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(level, start + attack);
    gain.gain.setValueAtTime(level, Math.max(start + attack, end - release));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    osc.connect(gain);
    gain.connect(this.bus);
    osc.start(start);
    osc.stop(end + 0.05);
    this.voices.add(osc);
    osc.onended = () => this.voices.delete(osc);
  }

  private scheduleChord(start: number, chord: Chord, duration: number): void {
    const padLevel = 0.06;
    chord.forEach((note, index) => {
      this.voice(midiToFreq(note), 'sine', padLevel, 1.1, 1.2, start, duration + 0.4, index === 0 ? -4 : 4);
      if (index === 2) {
        this.voice(midiToFreq(note + 12), 'triangle', padLevel * 0.32, 1.6, 1.4, start, duration + 0.2);
      }
    });
    this.voice(midiToFreq(chord[0] - 12), 'sine', 0.1, 0.08, 0.8, start, duration, 0);

    const pluckPattern = [0, 2, 1, 3, 2, 1, 3, 2];
    const stepDuration = duration / pluckPattern.length;
    pluckPattern.forEach((noteIndex, i) => {
      const note = chord[noteIndex % chord.length] + (i % 4 === 3 ? 12 : 0);
      this.voice(
        midiToFreq(note),
        'triangle',
        0.03,
        0.012,
        stepDuration * 1.4,
        start + i * stepDuration,
        stepDuration * 1.8,
      );
    });
  }

  stop(): void {
    const ctx = this.ctx;
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    if (!ctx || !this.master) return;
    const now = ctx.currentTime;
    this.master.gain.cancelScheduledValues(now);
    this.master.gain.setValueAtTime(Math.max(0.0001, this.master.gain.value), now);
    this.master.gain.exponentialRampToValueAtTime(0.0001, now + 0.5);
    const voices = Array.from(this.voices);
    voices.forEach((osc) => {
      try {
        osc.stop(now + 0.6);
      } catch {
        /* already stopped */
      }
    });
    this.voices.clear();
  }

  dispose(): void {
    this.stop();
    const ctx = this.ctx;
    if (ctx) {
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 700);
    }
    this.ctx = null;
    this.master = null;
    this.bus = null;
    this.captureDest = null;
  }
}
