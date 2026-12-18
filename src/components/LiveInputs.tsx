import { useEffect, useRef, useState } from 'react';
import type { NoteQuestion } from '../music/exercises';
import { displayNoteName } from '../music/theory';
import {
  connectMidi,
  getMidiDevices,
  getMidiError,
  getMicrophoneError,
  isMidiConnected,
  isMicrophoneRunning,
  isMicrophoneStarting,
  isMicrophoneSupported,
  midiSupported,
  startMicrophone,
  stopMicrophone,
  subscribeMidi,
  subscribeMidiState,
  subscribeMicrophone,
  subscribeMicrophoneState,
} from '../music/liveInput';
import type { AnswerStatus } from './ExerciseCard';
import { optionForPitchClass } from './NoteInputs';

interface LiveInputProps {
  question: NoteQuestion;
  status: AnswerStatus;
  octaveRequired?: boolean;
  onRecognized?: (text: string) => void;
  onAnswer: (choiceId: string) => void;
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

function answerFromMidi(
  midi: number,
  question: NoteQuestion,
  octaveRequired: boolean,
): { answerId: string | null; display: string } {
  const pc = ((midi % 12) + 12) % 12;
  const option = optionForPitchClass(question, pc);
  const octave = Math.floor(midi / 12) - 1;
  const fallback = displayNoteName(SHARP_NAMES[pc], question.germanNoteNames ?? false);
  const display = `${option?.label ?? fallback}${octave}`;
  if (!option) return { answerId: null, display };
  return {
    answerId: octaveRequired ? display : option.id,
    display,
  };
}

export function MidiInput({
  question,
  status,
  octaveRequired = false,
  onRecognized,
  onAnswer,
}: LiveInputProps) {
  const [, setTick] = useState(0);
  const [connecting, setConnecting] = useState(false);
  const [message, setMessage] = useState('');
  const latest = useRef({ question, status, octaveRequired, onRecognized, onAnswer });
  latest.current = { question, status, octaveRequired, onRecognized, onAnswer };

  useEffect(() => {
    const unsubscribeNote = subscribeMidi((midi) => {
      const current = latest.current;
      if (current.status !== 'idle') return;
      const { answerId, display } = answerFromMidi(
        midi,
        current.question,
        current.octaveRequired,
      );
      if (!answerId) {
        setMessage(`${display} is not an option here.`);
        current.onRecognized?.(`Played ${display}.`);
        return;
      }
      setMessage(`Played ${display}.`);
      current.onRecognized?.(`Played ${display}.`);
      current.onAnswer(answerId);
    });
    const unsubscribeState = subscribeMidiState(() => setTick((tick) => tick + 1));
    return () => {
      unsubscribeNote();
      unsubscribeState();
    };
  }, []);

  if (!midiSupported()) {
    return (
      <div className="live-input" role="group" aria-label="MIDI input">
        <p className="live-input-status is-error">
          MIDI input is not supported in this browser. Try Chrome or Edge.
        </p>
      </div>
    );
  }

  const connected = isMidiConnected();
  const error = getMidiError();
  const devices = getMidiDevices();

  async function handleConnect() {
    setConnecting(true);
    try {
      await connectMidi();
    } catch {
      // The error text is shown from the MIDI service.
    } finally {
      setConnecting(false);
    }
  }

  let statusText = message;
  if (!statusText && status !== 'idle') {
    statusText = 'Answer given.';
  } else if (!statusText) {
    statusText = connected
      ? devices.length > 0
        ? 'Play a note on your MIDI keyboard.'
        : 'No MIDI device found yet. Connect one and play a note.'
      : 'Connect a MIDI keyboard to answer by playing.';
  }

  return (
    <div className="live-input" role="group" aria-label="MIDI input">
      <div className="live-input-row">
        {connected ? (
          <>
            <span className="live-status-pill is-live">MIDI connected</span>
            <span className="live-devices">
              {devices.length > 0 ? devices.join(', ') : 'Waiting for a device'}
            </span>
          </>
        ) : (
          <button
            type="button"
            className="live-input-button"
            onClick={handleConnect}
            disabled={connecting}
          >
            {connecting ? 'Connecting…' : 'Connect MIDI keyboard'}
          </button>
        )}
      </div>
      {error && <p className="live-input-status is-error">{error}</p>}
      <p className="live-input-status">{statusText}</p>
    </div>
  );
}

export function AudioInput({
  question,
  status,
  octaveRequired = false,
  onRecognized,
  onAnswer,
}: LiveInputProps) {
  const [, setTick] = useState(0);
  const [starting, setStarting] = useState(isMicrophoneStarting());
  const [message, setMessage] = useState('');
  const latest = useRef({ question, status, octaveRequired, onRecognized, onAnswer });
  latest.current = { question, status, octaveRequired, onRecognized, onAnswer };

  useEffect(() => {
    const unsubscribeNote = subscribeMicrophone((midi) => {
      const current = latest.current;
      if (current.status !== 'idle') return;
      const { answerId, display } = answerFromMidi(
        midi,
        current.question,
        current.octaveRequired,
      );
      if (!answerId) {
        setMessage(`${display} is not an option here.`);
        current.onRecognized?.(`Heard ${display}.`);
        return;
      }
      setMessage(`Heard ${display}.`);
      current.onRecognized?.(`Heard ${display}.`);
      current.onAnswer(answerId);
    });
    const unsubscribeState = subscribeMicrophoneState(() => {
      setStarting(isMicrophoneStarting());
      setTick((tick) => tick + 1);
    });
    return () => {
      unsubscribeNote();
      unsubscribeState();
    };
  }, []);

  if (!isMicrophoneSupported()) {
    return (
      <div className="live-input" role="group" aria-label="Microphone input">
        <p className="live-input-status is-error">
          Microphone input is not supported in this browser.
        </p>
      </div>
    );
  }

  const running = isMicrophoneRunning();
  const busy = starting || isMicrophoneStarting();
  const error = getMicrophoneError();

  async function handleStart() {
    setMessage('');
    setStarting(true);
    try {
      await startMicrophone();
    } catch {
      // The error text is shown from the microphone service.
    } finally {
      setStarting(false);
    }
  }

  function handleStop() {
    stopMicrophone();
    setMessage('');
  }

  let statusText = message;
  if (!statusText && status !== 'idle') {
    statusText = 'Answer given.';
  } else if (!statusText) {
    statusText = running
      ? 'Listening… play or sing one steady note.'
      : 'The microphone listens for one steady note.';
  }

  return (
    <div className="live-input" role="group" aria-label="Microphone input">
      <div className="live-input-row">
        {running ? (
          <>
            <span className="live-status-pill is-live">Listening</span>
            <button type="button" className="live-input-button secondary" onClick={handleStop}>
              Stop microphone
            </button>
          </>
        ) : (
          <button
            type="button"
            className="live-input-button"
            onClick={handleStart}
            disabled={busy}
          >
            {busy ? 'Starting…' : 'Start microphone'}
          </button>
        )}
      </div>
      {error && <p className="live-input-status is-error">{error}</p>}
      <p className="live-input-status">{statusText}</p>
    </div>
  );
}
