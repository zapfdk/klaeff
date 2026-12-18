import { detectPitch, frequencyToMidi } from './pitch';

// Live input services for note reading: MIDI keyboards and the microphone.
// The services live outside React so they keep running when a new question starts.

type NoteListener = (midi: number) => void;
type StateListener = () => void;

// ---- MIDI input ----

interface MidiMessageEventLike {
  data: Uint8Array | null;
}

interface MidiInputLike {
  id: string;
  name?: string | null;
  manufacturer?: string | null;
  onmidimessage: ((event: MidiMessageEventLike) => void) | null;
}

interface MidiAccessLike {
  inputs: Map<string, MidiInputLike>;
  onstatechange: (() => void) | null;
}

type MidiNavigator = Navigator & {
  requestMIDIAccess?: (options?: { sysex?: boolean }) => Promise<MidiAccessLike>;
};

let midiAccess: MidiAccessLike | null = null;
let midiConnecting: Promise<void> | null = null;
let midiError: string | null = null;
let midiDevices: MidiInputLike[] = [];
const midiListeners = new Set<NoteListener>();
const midiStateListeners = new Set<StateListener>();

function notifyMidiState(): void {
  midiStateListeners.forEach((listener) => listener());
}

function onMidiMessage(event: MidiMessageEventLike): void {
  const data = event.data;
  if (!data || data.length < 3) return;
  const command = data[0] & 0xf0;
  // Note on with a velocity above zero.
  if (command !== 0x90 || data[2] === 0) return;
  midiListeners.forEach((listener) => listener(data[1]));
}

function attachMidiInputs(access: MidiAccessLike): void {
  midiDevices.forEach((input) => {
    input.onmidimessage = null;
  });
  midiDevices = Array.from(access.inputs.values());
  midiDevices.forEach((input) => {
    input.onmidimessage = onMidiMessage;
  });
}

export function midiSupported(): boolean {
  return typeof (navigator as MidiNavigator).requestMIDIAccess === 'function';
}

export function isMidiConnected(): boolean {
  return midiAccess !== null;
}

export function getMidiError(): string | null {
  return midiError;
}

export function getMidiDevices(): string[] {
  return midiDevices.map((input) => input.name || input.manufacturer || 'MIDI device');
}

export function subscribeMidi(listener: NoteListener): () => void {
  midiListeners.add(listener);
  return () => {
    midiListeners.delete(listener);
  };
}

export function subscribeMidiState(listener: StateListener): () => void {
  midiStateListeners.add(listener);
  return () => {
    midiStateListeners.delete(listener);
  };
}

export async function connectMidi(): Promise<void> {
  if (midiAccess) return;
  const request = (navigator as MidiNavigator).requestMIDIAccess;
  if (!request) {
    midiError = 'This browser does not support MIDI input.';
    notifyMidiState();
    throw new Error(midiError);
  }
  if (!midiConnecting) {
    midiError = null;
    notifyMidiState();
    midiConnecting = request
      .call(navigator, { sysex: false })
      .then((access) => {
        midiAccess = access;
        attachMidiInputs(access);
        access.onstatechange = () => {
          attachMidiInputs(access);
          notifyMidiState();
        };
        notifyMidiState();
      })
      .catch(() => {
        midiError = 'MIDI access was not allowed.';
        notifyMidiState();
        throw new Error(midiError);
      })
      .finally(() => {
        midiConnecting = null;
      });
  }
  await midiConnecting;
}

// ---- Microphone input ----

let micStream: MediaStream | null = null;
let micContext: AudioContext | null = null;
let micSource: MediaStreamAudioSourceNode | null = null;
let micAnalyser: AnalyserNode | null = null;
let micBuffer: Float32Array<ArrayBuffer> | null = null;
let micTimer: number | null = null;
let micRunning = false;
let micStarting = false;
let micError: string | null = null;
let stableMidi = -1;
let stableCount = 0;
let silenceCount = 0;
let emittedMidi = -1;
const micListeners = new Set<NoteListener>();
const micStateListeners = new Set<StateListener>();

function notifyMicState(): void {
  micStateListeners.forEach((listener) => listener());
}

function analyzeMicrophone(): void {
  if (!micAnalyser || !micBuffer || !micContext) return;
  micAnalyser.getFloatTimeDomainData(micBuffer);
  const frequency = detectPitch(micBuffer, micContext.sampleRate);
  if (frequency === null) {
    stableCount = 0;
    stableMidi = -1;
    silenceCount += 1;
    // After a short silence the same note can be played again.
    if (silenceCount >= 4) emittedMidi = -1;
    return;
  }
  silenceCount = 0;
  const midi = frequencyToMidi(frequency);
  if (midi === null) {
    stableCount = 0;
    stableMidi = -1;
    return;
  }
  if (midi === stableMidi) {
    stableCount += 1;
  } else {
    stableMidi = midi;
    stableCount = 1;
  }
  // Wait for a steady pitch before it counts as an answer.
  if (stableCount >= 5 && midi !== emittedMidi) {
    emittedMidi = midi;
    micListeners.forEach((listener) => listener(midi));
  }
}

export function isMicrophoneSupported(): boolean {
  return typeof navigator.mediaDevices?.getUserMedia === 'function';
}

export function isMicrophoneRunning(): boolean {
  return micRunning;
}

export function isMicrophoneStarting(): boolean {
  return micStarting;
}

export function getMicrophoneError(): string | null {
  return micError;
}

export function subscribeMicrophone(listener: NoteListener): () => void {
  micListeners.add(listener);
  return () => {
    micListeners.delete(listener);
  };
}

export function subscribeMicrophoneState(listener: StateListener): () => void {
  micStateListeners.add(listener);
  return () => {
    micStateListeners.delete(listener);
  };
}

export async function startMicrophone(): Promise<void> {
  if (micRunning || micStarting) return;
  if (!isMicrophoneSupported()) {
    micError = 'This browser does not support microphone input.';
    notifyMicState();
    throw new Error(micError);
  }
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) {
    micError = 'Audio input is not available in this browser.';
    notifyMicState();
    throw new Error(micError);
  }

  micStarting = true;
  micError = null;
  notifyMicState();

  let stream: MediaStream;
  try {
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        autoGainControl: false,
        noiseSuppression: false,
      },
    });
  } catch (error) {
    const name = error instanceof DOMException ? error.name : '';
    micError =
      name === 'NotAllowedError'
        ? 'Microphone permission was denied.'
        : name === 'NotFoundError'
          ? 'No microphone was found.'
          : 'The microphone could not be started.';
    micStarting = false;
    notifyMicState();
    throw new Error(micError);
  }

  try {
    const context = new AudioContextClass();
    const source = context.createMediaStreamSource(stream);
    const analyser = context.createAnalyser();
    analyser.fftSize = 2048;
    source.connect(analyser);
    void context.resume().catch(() => {});

    micStream = stream;
    micContext = context;
    micSource = source;
    micAnalyser = analyser;
    micBuffer = new Float32Array(analyser.fftSize);
    stableMidi = -1;
    stableCount = 0;
    silenceCount = 0;
    emittedMidi = -1;
    micRunning = true;
    micTimer = window.setInterval(analyzeMicrophone, 60);
  } catch {
    stream.getTracks().forEach((track) => track.stop());
    micError = 'The microphone could not be started.';
    micStarting = false;
    notifyMicState();
    throw new Error(micError);
  }

  micStarting = false;
  notifyMicState();
}

export function stopMicrophone(): void {
  if (micTimer !== null) {
    window.clearInterval(micTimer);
    micTimer = null;
  }
  micSource?.disconnect();
  micStream?.getTracks().forEach((track) => track.stop());
  if (micContext) void micContext.close().catch(() => {});
  micSource = null;
  micStream = null;
  micContext = null;
  micAnalyser = null;
  micBuffer = null;
  micRunning = false;
  micStarting = false;
  stableMidi = -1;
  stableCount = 0;
  silenceCount = 0;
  emittedMidi = -1;
  notifyMicState();
}
