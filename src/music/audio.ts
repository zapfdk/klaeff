import { rhythmTiming, type Question } from './exercises';

export type PlayMode = 'melodic' | 'harmonic';

// Salamander Grand Piano V3 by Alexander Holm (CC BY 3.0).
// One recording every minor third from A1 to C7. Nearby notes are pitch-shifted.
const PIANO_SAMPLES: { name: string; midi: number }[] = [
  { name: 'A1', midi: 33 },
  { name: 'C2', midi: 36 },
  { name: 'Ds2', midi: 39 },
  { name: 'Fs2', midi: 42 },
  { name: 'A2', midi: 45 },
  { name: 'C3', midi: 48 },
  { name: 'Ds3', midi: 51 },
  { name: 'Fs3', midi: 54 },
  { name: 'A3', midi: 57 },
  { name: 'C4', midi: 60 },
  { name: 'Ds4', midi: 63 },
  { name: 'Fs4', midi: 66 },
  { name: 'A4', midi: 69 },
  { name: 'C5', midi: 72 },
  { name: 'Ds5', midi: 75 },
  { name: 'Fs5', midi: 78 },
  { name: 'A5', midi: 81 },
  { name: 'C6', midi: 84 },
  { name: 'Ds6', midi: 87 },
  { name: 'Fs6', midi: 90 },
  { name: 'A6', midi: 93 },
  { name: 'C7', midi: 96 },
];

let audioContext: AudioContext | null = null;
let masterGain: GainNode | null = null;
let volume = 0.85;

type AudioSessionNavigator = Navigator & { audioSession?: { type: string } };

// On iOS, Web Audio counts as ambient sound and is muted by the silent switch.
// Asking for the playback session keeps the app audible, like a music player.
function configureAudioSession(): void {
  try {
    const nav = window.navigator as AudioSessionNavigator;
    if (nav.audioSession) nav.audioSession.type = 'playback';
  } catch {
    // Audio Session API is optional.
  }
}
const pianoBuffers = new Map<number, AudioBuffer>();
let pianoLoad: Promise<void> | null = null;
let pianoReady = false;

function getAudioContext(): AudioContext {
  configureAudioSession();
  if (!audioContext) {
    const AudioContextClass =
      window.AudioContext ??
      (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) throw new Error('Web Audio is not available in this browser.');
    audioContext = new AudioContextClass();
  }
  return audioContext;
}

function getMasterGain(context: AudioContext): GainNode {
  if (!masterGain) {
    masterGain = context.createGain();
    masterGain.gain.value = volume;
    masterGain.connect(context.destination);
  }
  return masterGain;
}

// Volume from 0 (silent) to 1 (full). Applies to notes and metronome clicks.
export function setVolume(value: number): void {
  volume = Math.min(1, Math.max(0, value));
  if (masterGain) masterGain.gain.value = volume;
}

function midiToFrequency(midi: number): number {
  return 440 * 2 ** ((midi - 69) / 12);
}

function sampleUrl(name: string): string {
  return `${import.meta.env.BASE_URL}piano/${name}.mp3`;
}

function loadPiano(context: AudioContext): Promise<void> {
  if (!pianoLoad) {
    pianoLoad = Promise.all(
      PIANO_SAMPLES.map(async (sample) => {
        try {
          const response = await fetch(sampleUrl(sample.name));
          if (!response.ok) return;
          const data = await response.arrayBuffer();
          const buffer = await context.decodeAudioData(data);
          pianoBuffers.set(sample.midi, buffer);
        } catch {
          // Skip a sample that cannot load. The synth fallback covers a full failure.
        }
      }),
    )
      .then(() => {
        if (pianoBuffers.size === 0) throw new Error('Piano samples are not available.');
        pianoReady = true;
      })
      .catch((error: unknown) => {
        pianoReady = false;
        pianoLoad = null;
        throw error;
      });
  }
  return pianoLoad;
}

// Play a silent sample inside the user gesture. Some mobile browsers, especially
// iOS home screen apps, only unlock sound after an audio source starts.
function unlockAudio(context: AudioContext): void {
  try {
    const buffer = context.createBuffer(1, 1, 22050);
    const source = context.createBufferSource();
    source.buffer = buffer;
    source.connect(context.destination);
    source.start(0);
  } catch {
    // The silent unlock is optional.
  }
}

// Start loading the piano in the background after the first user action.
export function preloadPiano(): void {
  try {
    configureAudioSession();
    const context = getAudioContext();
    if (context.state !== 'running') void context.resume().catch(() => {});
    unlockAudio(context);
    void loadPiano(context).catch(() => {
      // The synth fallback takes over if the samples cannot load.
    });
  } catch {
    // Audio is an optional aid.
  }
}

// Wake the audio engine when the app comes back to the screen.
// iOS can leave a home screen app's audio context silent after it was in the background.
export function resumeAudio(): void {
  if (!audioContext) return;
  configureAudioSession();
  if (audioContext.state !== 'running') void audioContext.resume().catch(() => {});
}

function findPianoSample(midi: number): { midi: number; buffer: AudioBuffer } | null {
  let best: { midi: number; buffer: AudioBuffer } | null = null;
  let bestDistance = Infinity;
  for (const sample of PIANO_SAMPLES) {
    const buffer = pianoBuffers.get(sample.midi);
    if (!buffer) continue;
    const distance = Math.abs(sample.midi - midi);
    if (distance < bestDistance) {
      bestDistance = distance;
      best = { midi: sample.midi, buffer };
    }
  }
  return best;
}

function playPianoNote(
  context: AudioContext,
  midi: number,
  startTime: number,
  duration: number,
  level: number,
): void {
  const sample = findPianoSample(midi);
  if (!sample) throw new Error('No piano sample is loaded.');

  const source = context.createBufferSource();
  source.buffer = sample.buffer;
  source.playbackRate.value = 2 ** ((midi - sample.midi) / 12);

  const envelope = context.createGain();
  const release = Math.min(0.4, Math.max(0.18, duration * 0.3));
  const end = startTime + Math.max(duration, release + 0.05);
  envelope.gain.setValueAtTime(level, startTime);
  envelope.gain.setValueAtTime(level, end - release);
  envelope.gain.linearRampToValueAtTime(0.0001, end);

  source.connect(envelope).connect(getMasterGain(context));
  source.start(startTime);
  source.stop(end + 0.06);
}

// Older synth tone, used only if the piano samples fail to load.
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
  envelope.connect(filter).connect(getMasterGain(context));

  fundamental.start(startTime);
  overtone.start(startTime);
  fundamental.stop(startTime + duration + 0.04);
  overtone.stop(startTime + duration + 0.04);
}

function scheduleClick(
  context: AudioContext,
  startTime: number,
  level: number,
  frequency: number,
): OscillatorNode {
  const oscillator = context.createOscillator();
  const envelope = context.createGain();

  oscillator.type = 'sine';
  oscillator.frequency.value = frequency;
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(level, startTime + 0.004);
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.07);

  oscillator.connect(envelope).connect(getMasterGain(context));
  oscillator.start(startTime);
  oscillator.stop(startTime + 0.09);
  return oscillator;
}

function scheduleMetronomeClick(
  context: AudioContext,
  startTime: number,
  accent: boolean,
): OscillatorNode {
  return accent
    ? scheduleClick(context, startTime, 0.18, 1500)
    : scheduleClick(context, startTime, 0.1, 1000);
}

type NotePlayer = (
  context: AudioContext,
  midi: number,
  startTime: number,
  duration: number,
  level: number,
) => void;

function scheduleQuestion(
  context: AudioContext,
  playNote: NotePlayer,
  question: Question,
  mode: PlayMode,
  bpm: number,
  start: number,
  swing: boolean,
  countIn = true,
): void {
  switch (question.category) {
    case 'intervals': {
      const [first, second] = question.notes;
      if (mode === 'harmonic') {
        if (question.upper.midi === question.lower.midi) {
          playNote(context, question.lower.midi, start, 1.6, 0.75);
        } else {
          playNote(context, question.lower.midi, start, 1.6, 0.55);
          playNote(context, question.upper.midi, start, 1.6, 0.55);
        }
      } else {
        playNote(context, first.midi, start, 0.62, 0.75);
        playNote(context, second.midi, start + 0.54, 0.8, 0.75);
      }
      return;
    }
    case 'note-reading':
      playNote(context, question.note.midi, start, 1.3, 0.75);
      return;
    case 'chords':
      question.notes.forEach((note) => playNote(context, note.midi, start, 1.7, 0.45));
      return;
    case 'rhythm': {
      // Optionally one bar of metronome count-in, then the rhythm with clicks on each beat.
      const beatSec = 60 / bpm;
      const leadIn = countIn ? question.beatsPerBar : 0;
      const playBeats = question.beatsPerBar * (question.measures ?? 1);
      const totalBeats = leadIn + playBeats;

      for (let beat = 0; beat < totalBeats; beat += 1) {
        const accent = beat === 0 || (leadIn > 0 && beat === leadIn);
        scheduleMetronomeClick(context, start + beat * beatSec, accent);
      }

      const timing = rhythmTiming(question, swing);
      timing.forEach((note) => {
        playNote(
          context,
          note.midi ?? 69,
          start + (leadIn + note.onset) * beatSec,
          Math.max(0.18, note.beats * beatSec * 0.92),
          0.7,
        );
      });
      return;
    }
  }
}

function playQuestionWithFallback(
  context: AudioContext,
  question: Question,
  mode: PlayMode,
  bpm: number,
  swing: boolean,
  countIn: boolean,
): void {
  try {
    scheduleQuestion(
      context,
      scheduleTone,
      question,
      mode,
      bpm,
      context.currentTime + 0.035,
      swing,
      countIn,
    );
  } catch {
    // Audio is an optional aid. The exercise still works if the browser blocks it.
  }
}

export function playQuestion(
  question: Question,
  mode: PlayMode,
  bpm = 80,
  swing = false,
  countIn = true,
): void {
  if (question.category === 'key-signatures' || question.category === 'guitar-voicings') return;

  let context: AudioContext;
  try {
    configureAudioSession();
    context = getAudioContext();
    unlockAudio(context);
  } catch {
    return;
  }

  const play = () => {
    if (context.state !== 'running') void context.resume().catch(() => {});
    if (pianoReady) {
      try {
        scheduleQuestion(
          context,
          playPianoNote,
          question,
          mode,
          bpm,
          context.currentTime + 0.05,
          swing,
          countIn,
        );
        return;
      } catch {
        // Fall through to the synth if a piano sample cannot play.
      }
    }
    // Play right away with the synth if the piano is still loading. This keeps
    // sound working on a first tap, especially in an installed PWA.
    playQuestionWithFallback(context, question, mode, bpm, swing, countIn);
    if (!pianoReady) void loadPiano(context).catch(() => {});
  };

  if (context.state === 'running') {
    play();
    return;
  }

  // Resume inside the tap or click, then play once the context runs.
  context
    .resume()
    .then(play)
    .catch(play);
}

export interface RhythmSessionOptions {
  bpm: number;
  countInBeats: number;
  playBeats: number;
  clickDuringPlay: boolean;
  onRecordingStart: () => void;
  onFinished: () => void;
}

export interface RhythmSession {
  stop: () => void;
}

// Metronome count-in followed by one bar of clicks while the learner taps.
export function startRhythmSession(options: RhythmSessionOptions): RhythmSession {
  const { bpm, countInBeats, playBeats, clickDuringPlay, onRecordingStart, onFinished } = options;
  const beatSec = 60 / bpm;
  const beatMs = beatSec * 1000;
  const leadMs = 60;
  const timers: number[] = [];
  const oscillators: OscillatorNode[] = [];
  let stopped = false;

  const scheduleTimers = (latencySec: number) => {
    if (stopped) return;
    const offsetMs = leadMs + latencySec * 1000;
    timers.push(
      window.setTimeout(() => {
        if (!stopped) onRecordingStart();
      }, offsetMs + countInBeats * beatMs),
    );
    timers.push(
      window.setTimeout(() => {
        if (!stopped) onFinished();
      }, offsetMs + (countInBeats + playBeats) * beatMs),
    );
  };

  const scheduleAudio = (context: AudioContext) => {
    if (stopped) return;
    let latencySec = 0;
    try {
      const base = context.currentTime + leadMs / 1000;
      const clickBeats = clickDuringPlay ? countInBeats + playBeats : countInBeats;
      for (let beat = 0; beat < clickBeats; beat += 1) {
        const accent = beat === 0 || (clickDuringPlay && beat === countInBeats);
        oscillators.push(scheduleMetronomeClick(context, base + beat * beatSec, accent));
      }
      // The tap window should start when the first beat is heard, not when it
      // is scheduled. Include the audio output delay on phones.
      latencySec = Math.min(
        0.25,
        Math.max(0, (context.outputLatency || 0) + (context.baseLatency || 0)),
      );
    } catch {
      // Silent fallback: the trainer still counts and accepts taps.
    }
    scheduleTimers(latencySec);
  };

  try {
    configureAudioSession();
    const context = getAudioContext();
    unlockAudio(context);
    if (context.state === 'running') {
      scheduleAudio(context);
    } else {
      // Resume inside the user gesture, then schedule the clicks and the tap
      // window together so they stay aligned.
      context
        .resume()
        .then(() => scheduleAudio(context))
        .catch(() => scheduleTimers(0));
    }
  } catch {
    // Silent fallback: the trainer still counts and accepts taps.
    scheduleTimers(0);
  }

  return {
    stop() {
      stopped = true;
      timers.forEach((timer) => window.clearTimeout(timer));
      oscillators.forEach((oscillator) => {
        try {
          oscillator.stop();
        } catch {
          // Oscillator already stopped.
        }
      });
    },
  };
}
