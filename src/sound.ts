// Little sounds made from oscillators, so there are no audio files.

let desk: { audio: AudioContext; master: GainNode } | null = null;
let muted = false;

/** Everything goes through one volume knob, so that mute silences the music too. */
export function mixer(): { audio: AudioContext; master: GainNode } {
  if (!desk) {
    const audio = new AudioContext();
    const master = audio.createGain();
    master.gain.value = muted ? 0 : 1;
    master.connect(audio.destination);
    desk = { audio, master };
  }
  if (desk.audio.state === 'suspended') void desk.audio.resume();
  return desk;
}

export function toggleMute(): boolean {
  muted = !muted;
  mixer().master.gain.value = muted ? 0 : 1;
  return muted;
}

interface Note {
  freq: number;
  to?: number;
  at?: number;
  length: number;
  type?: OscillatorType;
  volume?: number;
}

function play(...notes: Note[]): void {
  if (muted) return;
  const { audio, master } = mixer();
  for (const { freq, to = freq, at = 0, length, type = 'triangle', volume = 0.12 } of notes) {
    const start = audio.currentTime + at;
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + length);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
    osc.connect(gain).connect(master);
    osc.start(start);
    osc.stop(start + length);
  }
}

export const sound = {
  step: () => play({ freq: 110, to: 60, length: 0.05, volume: 0.05 }),
  rustle: () => play({ freq: 240, to: 120, length: 0.12, type: 'sawtooth', volume: 0.03 }),
  pickUp: () => play({ freq: 520, length: 0.08 }, { freq: 780, at: 0.08, length: 0.12 }),
  munch: () => play(...[0, 0.13, 0.26].map((at): Note => ({ freq: 210, to: 90, at, length: 0.08, type: 'sawtooth', volume: 0.05 }))),
  work: () => play({ freq: 170, to: 130, length: 0.07, type: 'triangle', volume: 0.05 }, { freq: 900, to: 500, at: 0.05, length: 0.03, volume: 0.02 }),
  done: () => play({ freq: 587, length: 0.12 }, { freq: 740, at: 0.11, length: 0.12 }, { freq: 880, at: 0.22, length: 0.3 }),
  key: () => play({ freq: 880, length: 0.1 }, { freq: 1175, at: 0.09, length: 0.1 }, { freq: 1568, at: 0.18, length: 0.25 }),
  locked: () => play({ freq: 160, length: 0.08, type: 'square', volume: 0.05 }, { freq: 130, at: 0.1, length: 0.12, type: 'square', volume: 0.05 }),
  gate: () => play({ freq: 180, to: 420, length: 0.5, type: 'sawtooth', volume: 0.05 }),
  throw: () => play({ freq: 700, to: 250, length: 0.3, type: 'sine' }, { freq: 120, to: 50, at: 0.3, length: 0.12, volume: 0.2 }),
  raspberry: () => play(...Array.from({ length: 11 }, (_, i): Note => ({
    freq: 105 - i * 3, to: 70 - i * 2, at: i * 0.045, length: 0.045, type: 'sawtooth', volume: 0.13,
  }))),
  bell: () => play(...[0, 0.35, 0.7, 1.05].flatMap((at): Note[] => [
    { freq: 990, at, length: 0.5, type: 'sine', volume: 0.14 },
    { freq: 2480, at, length: 0.25, type: 'sine', volume: 0.05 },
  ])),
  /** The big clock in the hall. */
  chime: (strokes: number) => play(...Array.from({ length: strokes }, (_, i): Note[] => [
    { freq: 262, at: i * 0.7, length: 1.1, type: 'sine', volume: 0.16 },
    { freq: 659, at: i * 0.7, length: 0.6, type: 'sine', volume: 0.05 },
  ]).flat()),
  whistle: () => play({ freq: 1500, to: 2300, length: 0.13, type: 'sine', volume: 0.06 }, { freq: 2300, to: 1500, at: 0.15, length: 0.2, type: 'sine', volume: 0.06 }),
  clatter: () => play(...[820, 560, 990, 430, 700, 350].map((freq, i): Note => ({ freq, to: freq * 0.7, at: i * 0.07, length: 0.09, type: 'square', volume: 0.05 }))),
  taunt: () => play(...[392, 330, 440, 392, 330].map((freq, i): Note => ({ freq, at: i * 0.15, length: 0.15, type: 'square', volume: 0.05 }))),
  huh: () => play({ freq: 300, to: 420, length: 0.16, volume: 0.07 }),
  oi: () => play({ freq: 440, to: 660, length: 0.1, type: 'square', volume: 0.07 }, { freq: 660, to: 880, at: 0.1, length: 0.18, type: 'square', volume: 0.07 }),
  caught: () => play(...[311, 294, 277].map((freq, i): Note => ({ freq, at: i * 0.28, length: 0.26, type: 'sawtooth', volume: 0.07 })),
    { freq: 262, to: 200, at: 0.84, length: 0.8, type: 'sawtooth', volume: 0.07 }),
  coin: () => play({ freq: 1319, length: 0.07, type: 'square', volume: 0.05 }, { freq: 1760, at: 0.07, length: 0.22, type: 'square', volume: 0.05 }),
  woof: () => play({ freq: 420, to: 210, length: 0.09, type: 'sawtooth', volume: 0.09 }, { freq: 460, to: 220, at: 0.17, length: 0.1, type: 'sawtooth', volume: 0.09 }),
  miaow: () => play({ freq: 520, to: 880, length: 0.16, type: 'sawtooth', volume: 0.035 }, { freq: 880, to: 430, at: 0.16, length: 0.34, type: 'sawtooth', volume: 0.035 }),
  squeak: () => play({ freq: 1900, to: 2700, length: 0.07, type: 'sine', volume: 0.06 }, { freq: 2300, to: 3000, at: 0.1, length: 0.08, type: 'sine', volume: 0.05 }),
  clink: () => play({ freq: 2100, length: 0.16, type: 'sine', volume: 0.07 }, { freq: 3150, at: 0.02, length: 0.22, type: 'sine', volume: 0.04 }),
  wobble: () => play(...[0, 0.1, 0.19, 0.27, 0.34].map((at, i): Note => ({ freq: i % 2 ? 620 : 780, to: i % 2 ? 560 : 700, at, length: 0.08, type: 'triangle', volume: 0.08 }))),
  scratch: () => play({ freq: 1900, to: 1300, length: 0.05, type: 'sawtooth', volume: 0.012 }, { freq: 1500, to: 2000, at: 0.06, length: 0.05, type: 'sawtooth', volume: 0.012 }),
  thump: () => play({ freq: 120, to: 55, length: 0.12, volume: 0.22 }, { freq: 700, to: 300, length: 0.04, type: 'sawtooth', volume: 0.03 }),
  trickle: () => play(...[0, 0.08, 0.17, 0.27, 0.38].map((at, i): Note => ({ freq: 2100 - i * 180, to: 1500 - i * 120, at, length: 0.05, volume: 0.025 }))),
  win: () => play(...[523, 659, 784, 1047, 784, 1047].map((freq, i): Note => ({ freq, at: i * 0.13, length: 0.24 }))),
};
