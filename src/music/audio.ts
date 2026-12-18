import type { Question } from './theory';

export type PlayMode = 'melodic' | 'harmonic';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio is not available in this browser.');
    audioContext = new AudioContextClass();
  }
  return audioContext;
}

function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function scheduleTone(
  context: AudioContext,
  midi: number,
  startTime: number,
  duration: number,
  level: number,
): void {
  const frequency = midiToFrequency(midi);

  const fundamental = context.createOscillator();
  const overtone = context.createOscillator();
  const fundamentalGain = context.createGain();
  const overtoneGain = context.createGain();
  const envelope = context.createGain();
  const filter = context.createBiquadFilter();

  fundamental.type = 'triangle';
  fundamental.frequency.value = frequency;
  overtone.type = 'sine';
  overtone.frequency.value = frequency * 2;

  fundamentalGain.gain.value = 1;
  overtoneGain.gain.value = 0.1;

  filter.type = 'lowpass';
  filter.frequency.value = Math.min(4200, Math.max(700, frequency * 5.5));
  filter.Q.value = 0.4;

  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(level, startTime + 0.018);
  envelope.gain.exponentialRampToValueAtTime(level * 0.55, startTime + Math.min(0.22, duration * 0.45));
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  fundamental.connect(fundamentalGain).connect(envelope);
  overtone.connect(overtoneGain).connect(envelope);
  envelope.connect(filter).connect(context.destination);

  fundamental.start(startTime);
  overtone.start(startTime);
  fundamental.stop(startTime + duration + 0.04);
  overtone.stop(startTime + duration + 0.04);
}

export function playInterval(question: Question, mode: PlayMode): void {
  try {
    const context = getAudioContext();
    if (context.state === 'suspended') {
      void context.resume();
    }

    const start = context.currentTime + 0.035;
    const [first, second] = question.notes;

    if (mode === 'harmonic') {
      scheduleTone(context, question.lower.midi, start, 1.35, 0.12);
      if (question.upper.midi !== question.lower.midi) {
        scheduleTone(context, question.upper.midi, start, 1.35, 0.12);
      }
      return;
    }

    const noteLength = 0.62;
    const gap = 0.54;
    scheduleTone(context, first.midi, start, noteLength, 0.17);
    scheduleTone(context, second.midi, start + gap, noteLength, 0.17);
  } catch {
    // Audio is an optional aid. The exercise still works if the browser blocks it.
  }
}
