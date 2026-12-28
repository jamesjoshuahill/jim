// Background music, composed here note by note and played with oscillators.
// It plans a moment ahead, so it can change mood on the very next beat.
import { mixer } from './sound.ts';

export type Mood = 'silent' | 'creepy' | 'peril' | 'jaunty' | 'grand' | 'circus';

/** Notes are MIDI numbers (69 is the A above middle C); 0 is a rest. */
interface Tune {
  /** Seconds per step. */
  step: number;
  /** Steps in one time round. */
  length: number;
  play: (step: number, at: number) => void;
}

// A slow, lopsided music-box waltz in D minor: one row per bar of six steps.
const BOX = [
  74, 0, 77, 0, 81, 0, 80, 0, 0, 77, 0, 0,
  74, 0, 77, 0, 82, 0, 81, 0, 0, 0, 0, 0,
  79, 0, 76, 0, 73, 0, 74, 0, 0, 70, 0, 0,
  69, 0, 73, 0, 76, 0, 74, 0, 0, 0, 0, 0,
];
const BOX_BASS = [38, 38, 34, 38, 43, 34, 33, 38];

// The chase: a galloping bass that climbs, with stabs on top.
const RUN = [
  38, 38, 45, 38, 41, 38, 44, 45, 38, 38, 45, 38, 41, 38, 48, 45,
  39, 39, 46, 39, 42, 39, 45, 46, 37, 37, 45, 37, 40, 43, 45, 49,
];
const STABS = [62, 0, 0, 65, 0, 0, 68, 0, 0, 0, 69, 0, 68, 0, 65, 0, 63, 0, 0, 66, 0, 0, 70, 0, 69, 0, 73, 0, 76, 0, 79, 81];

// Out and about: a bouncy oom-pah in G, whistled over the top.
const WHISTLE = [
  79, 0, 78, 79, 83, 0, 79, 0, 76, 0, 79, 0, 74, 0, 0, 0,
  72, 0, 74, 76, 79, 0, 76, 0, 74, 0, 71, 0, 69, 0, 0, 0,
  79, 0, 78, 79, 83, 0, 86, 0, 84, 0, 83, 0, 81, 0, 79, 0,
  78, 0, 81, 0, 74, 76, 78, 0, 79, 0, 74, 0, 79, 0, 0, 0,
];
/** Bass note and the chord above it, one for every four steps. */
const OOMPAH = [[43, 59, 62], [43, 59, 62], [40, 59, 64], [38, 57, 62], [36, 60, 64], [36, 60, 64], [43, 59, 62], [38, 57, 60],
  [43, 59, 62], [43, 59, 62], [36, 60, 64], [45, 60, 64], [38, 57, 60], [38, 57, 60], [43, 59, 62], [43, 59, 62]] as const;

// Indoors, and minding its manners: a minuet in F for a harpsichord somewhere upstairs.
const MINUET = [
  72, 0, 77, 79, 81, 0, 82, 0, 81, 79, 77, 0, 79, 0, 76, 77, 79, 0, 81, 0, 77, 0, 72, 0,
  74, 0, 82, 0, 81, 79, 77, 0, 81, 0, 77, 0, 76, 77, 79, 0, 76, 0, 77, 0, 0, 0, 0, 0,
];
/** The left hand: three notes for each bar of six steps. */
const LEFT_HAND = [[53, 57, 60], [53, 58, 62], [48, 55, 58], [53, 57, 60], [46, 53, 58], [53, 57, 60], [48, 52, 58], [41, 53, 57]] as const;

// The circus: a galop that slides about by semitones, as if on a banana skin.
const GALOP = [
  79, 78, 79, 0, 76, 75, 76, 0, 72, 73, 74, 75, 76, 0, 72, 0,
  77, 76, 77, 0, 74, 73, 74, 0, 71, 72, 73, 74, 71, 0, 67, 0,
  79, 78, 79, 0, 76, 75, 76, 0, 81, 80, 79, 78, 77, 0, 74, 0,
  71, 72, 74, 77, 76, 75, 74, 71, 72, 0, 67, 0, 72, 0, 0, 0,
];
/** Bass note and chord, one for every eight steps. */
const UMPAH = [[48, 64, 67], [48, 64, 67], [50, 65, 69], [43, 62, 65], [48, 64, 67], [50, 65, 69], [43, 62, 65], [48, 64, 67]] as const;

const hertz = (note: number): number => 440 * 2 ** ((note - 69) / 12);

let output: GainNode | null = null;
let noise: AudioBuffer | null = null;

function note(midi: number, at: number, length: number, type: OscillatorType, volume: number, attack = 0.005, cutoff = 4000): void {
  const { audio } = mixer();
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  const filter = audio.createBiquadFilter();
  osc.type = type;
  osc.frequency.value = hertz(midi);
  osc.detune.value = (Math.random() - 0.5) * 9; // nobody has tuned it lately
  filter.type = 'lowpass';
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(filter).connect(gain).connect(output!);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** A puff of filtered noise: a drum, a ticking clock, or the wind. */
function puff(at: number, length: number, cutoff: number, volume: number, attack = 0.002): void {
  const { audio } = mixer();
  if (!noise) {
    noise = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const source = audio.createBufferSource();
  const filter = audio.createBiquadFilter();
  const gain = audio.createGain();
  source.buffer = noise;
  source.loop = true;
  filter.type = 'bandpass';
  filter.frequency.value = cutoff;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + attack);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  source.connect(filter).connect(gain).connect(output!);
  source.start(at);
  source.stop(at + length + 0.02);
}

const TUNES: Record<Exclude<Mood, 'silent'>, Tune> = {
  creepy: {
    step: 0.31,
    length: BOX.length * 2,
    play(step, at) {
      const i = step % BOX.length;
      const second = step >= BOX.length;
      const tune = BOX[i]!;
      // Second time round the music box is an octave lower, with a sour echo.
      if (tune) {
        note(second ? tune - 12 : tune, at, 1.5, 'sine', 0.075);
        note((second ? tune - 12 : tune) + 12, at, 0.7, 'sine', 0.02);
        if (second) note(tune - 11, at + 0.31, 0.9, 'sine', 0.018);
      }
      if (i % 6 === 0) {
        const bass = BOX_BASS[i / 6]!;
        note(bass, at, 1.9, 'triangle', 0.13, 0.05, 420);
        note(bass + 12, at, 1.9, 'sawtooth', 0.022, 0.7, 500);
        note(bass + 18, at, 1.8, 'sawtooth', 0.012, 0.9, 600);
      }
      if (i % 6 === 2 || i % 6 === 4) note(BOX_BASS[Math.floor(i / 6)]! + 24, at, 0.3, 'triangle', 0.035, 0.005, 900);
      // A clock ticking somewhere, and now and then the wind.
      if (i % 3 === 0) puff(at, 0.03, i % 6 ? 2600 : 3300, 0.035);
      if (step % 32 === 10) puff(at, 5, 420, 0.05, 2.2);
    },
  },
  jaunty: {
    step: 0.19,
    length: WHISTLE.length * 2,
    play(step, at) {
      const i = step % WHISTLE.length;
      const tune = WHISTLE[i]!;
      // Whistled first, then taken up by a squeeze-box an octave lower.
      if (tune && step < WHISTLE.length) note(tune, at, 0.26, 'sine', 0.045, 0.02);
      else if (tune) note(tune - 12, at, 0.3, 'sawtooth', 0.026, 0.03, 1500);
      const [bass, ...chord] = OOMPAH[Math.floor(i / 4)]!;
      if (i % 4 === 0) note(bass, at, 0.3, 'triangle', 0.12, 0.008, 700);
      if (i % 4 === 2) for (const n of chord) note(n, at, 0.13, 'triangle', 0.035, 0.005, 1800);
      if (i % 4 === 2) puff(at, 0.03, 4200, 0.02);
    },
  },
  grand: {
    step: 0.24,
    length: MINUET.length * 2,
    play(step, at) {
      const i = step % MINUET.length;
      const tune = MINUET[i]!;
      // Second time round there are twiddly bits.
      if (tune) {
        note(tune, at, 0.5, 'sawtooth', 0.026, 0.003, 3000);
        note(tune + 12, at, 0.25, 'triangle', 0.016, 0.003);
        if (step >= MINUET.length && i % 6 === 0) note(tune + 2, at + 0.08, 0.1, 'sawtooth', 0.014, 0.003, 3000);
      }
      if (i % 2 === 0) note(LEFT_HAND[Math.floor(i / 6)]![(i % 6) / 2]!, at, 0.45, 'triangle', i % 6 ? 0.04 : 0.075, 0.004, 1300);
    },
  },
  circus: {
    step: 0.115,
    length: GALOP.length,
    play(step, at) {
      const tune = GALOP[step]!;
      if (tune) {
        note(tune, at, 0.16, 'square', 0.022, 0.006, 2600);
        note(tune + 12, at, 0.14, 'sine', 0.02, 0.006);
      }
      const [bass, ...chord] = UMPAH[Math.floor(step / 8)]!;
      if (step % 4 === 0) note(step % 8 ? bass - 5 : bass, at, 0.18, 'triangle', 0.12, 0.006, 700);
      if (step % 4 === 2) for (const n of chord) note(n, at, 0.1, 'triangle', 0.034, 0.005, 1900);
      if (step % 32 === 28) puff(at, 0.4, 5200, 0.05);
    },
  },
  peril: {
    step: 60 / 172 / 2,
    length: RUN.length * 2,
    play(step, at) {
      const i = step % RUN.length;
      const up = step >= RUN.length ? 12 : 0;
      note(RUN[i]!, at, 0.16, 'sawtooth', 0.1, 0.004, 750);
      const stab = STABS[i]!;
      if (stab) {
        note(stab + up, at, 0.2, 'square', 0.035, 0.004, 2600);
        note(stab + up - 6, at, 0.2, 'square', 0.022, 0.004, 2200);
      }
      if (i % 4 === 0) note(26, at, 0.14, 'sine', 0.3, 0.003);
      if (i % 4 === 2) puff(at, 0.09, 1700, 0.13);
      puff(at, 0.025, 6500, i % 2 ? 0.03 : 0.05);
    },
  },
};

let mood: Mood = 'silent';
let step = 0;
let nextAt = 0;
let timer: ReturnType<typeof setInterval> | null = null;

const AHEAD = 0.12;

function plan(): void {
  const { audio } = mixer();
  if (mood === 'silent' || audio.state !== 'running') return;
  // After a pause or a hidden tab, carry on from now and don't rush to catch up.
  if (nextAt < audio.currentTime) nextAt = audio.currentTime + 0.03;
  const tune = TUNES[mood];
  while (nextAt < audio.currentTime + AHEAD) {
    tune.play(step, nextAt);
    step = (step + 1) % tune.length;
    nextAt += tune.step;
  }
}

/** Changes the music. Asking for the mood already playing does nothing. */
export function setMood(next: Mood): void {
  if (next === mood) return;
  mood = next;
  step = 0;
  const { audio, master } = mixer();
  // Let the old tune's long notes go quickly, so the change is sharp.
  if (output) {
    output.gain.setTargetAtTime(0, audio.currentTime, next === 'peril' ? 0.04 : 0.35);
  }
  output = audio.createGain();
  output.connect(master);
  nextAt = audio.currentTime + (next === 'creepy' ? 0.5 : 0.03);
  timer ??= setInterval(plan, 40);
}

export const currentMood = (): Mood => mood;
