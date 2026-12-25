/**
 * Short, soft sounds made with the Web Audio API, so there are no sound files.
 * The success sound is Safar's call: a hoopoe says "oop-oop-oop".
 */
let context: AudioContext | null = null;

/** Browsers allow sound only after a key or click, so this starts late. */
function audio(): AudioContext | null {
  if (typeof window === "undefined" || !("AudioContext" in window)) return null;
  context ??= new AudioContext();
  if (context.state === "suspended") void context.resume();
  return context;
}

interface Note {
  /** Seconds from now. */
  at: number;
  frequency: number;
  /** The pitch slides to this one. */
  to?: number;
  length: number;
  volume: number;
  shape?: OscillatorType;
}

function play(notes: Note[]) {
  const ctx = audio();
  if (!ctx) return;
  for (const note of notes) {
    const start = ctx.currentTime + note.at;
    const end = start + note.length;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = note.shape ?? "sine";
    oscillator.frequency.setValueAtTime(note.frequency, start);
    if (note.to) oscillator.frequency.exponentialRampToValueAtTime(note.to, end);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(note.volume, start + Math.min(0.015, note.length / 3));
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(start);
    oscillator.stop(end + 0.02);
  }
}

/** A small tap. The pitch changes a little each time, like real keys. */
export function playKey() {
  const frequency = 190 + Math.random() * 40;
  play([
    { at: 0, frequency, to: frequency * 0.6, length: 0.05, volume: 0.09, shape: "triangle" },
    { at: 0, frequency: 1700 + Math.random() * 300, length: 0.014, volume: 0.012 },
  ]);
}

export function playWrong() {
  play([
    { at: 0, frequency: 233, to: 220, length: 0.14, volume: 0.1, shape: "triangle" },
    { at: 0.13, frequency: 185, to: 165, length: 0.22, volume: 0.1, shape: "triangle" },
  ]);
}

/** "Oop-oop", and one more "oop" from combo 3. It gets higher with the combo. */
export function playSuccess(combo: number) {
  const pitch = 460 * 2 ** (Math.min(combo, 10) / 24);
  const count = combo >= 3 ? 3 : 2;
  play(
    Array.from({ length: count }, (_, i) => ({
      at: i * 0.13,
      frequency: pitch * 1.06 ** i,
      to: pitch * 1.06 ** i * 0.92,
      length: 0.12,
      volume: 0.16,
    })),
  );
}

export function playFinish() {
  play(
    [392, 494, 587, 784].map((frequency, i) => ({
      at: i * 0.11,
      frequency,
      length: i === 3 ? 0.5 : 0.18,
      volume: 0.11,
    })),
  );
}
