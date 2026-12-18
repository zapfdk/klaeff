import { useEffect, useRef, useState } from 'react';
import { AudioLines, Play, RotateCcw, Square } from 'lucide-react';
import { playQuestion, startRhythmSession, type RhythmSession } from '../music/audio';
import {
  evaluateRhythm,
  rhythmTiming,
  type RhythmQuestion,
} from '../music/exercises';

type Phase = 'ready' | 'counting' | 'recording' | 'done';

interface RhythmTrainerProps {
  question: RhythmQuestion;
  bpm: number;
  clickWhileTapping: boolean;
  swing: boolean;
  soundOn: boolean;
  onResult: (correct: boolean) => void;
  onRetry: () => void;
}

function BeatRow({ count, active }: { count: number; active: number }) {
  return (
    <div className="rhythm-beats" aria-hidden="true">
      {Array.from({ length: count }, (_, index) => (
        <span
          key={index}
          className={`beat-dot ${index === 0 ? 'is-first' : ''} ${index === active ? 'is-active' : ''}`}
        />
      ))}
    </div>
  );
}

export function RhythmTrainer({
  question,
  bpm,
  clickWhileTapping,
  swing,
  soundOn,
  onResult,
  onRetry,
}: RhythmTrainerProps) {
  const [phase, setPhase] = useState<Phase>('ready');
  const [beat, setBeat] = useState(-1);
  const [measureIndex, setMeasureIndex] = useState(0);
  const [tapCount, setTapCount] = useState(0);
  const [result, setResult] = useState<boolean | null>(null);

  const phaseRef = useRef<Phase>('ready');
  const sessionRef = useRef<RhythmSession | null>(null);
  const tickerRef = useRef<number | null>(null);
  const countStartRef = useRef(0);
  const windowStartRef = useRef(0);
  const tapsRef = useRef<number[]>([]);
  const lastTapRef = useRef(0);
  const finishedRef = useRef(false);
  const tapButtonRef = useRef<HTMLButtonElement>(null);

  const beatMs = 60000 / bpm;
  const beatsPerBar = question.beatsPerBar;
  const measures = question.measures ?? 1;
  const totalBeats = beatsPerBar * measures;
  const countInBeats = beatsPerBar;
  const timing = rhythmTiming(question, swing);
  const expectedTaps = timing.length;
  const hasRests = question.steps.some((step) => step.rest);
  const hasTies = question.steps.some((step) => step.tied);

  function changePhase(next: Phase) {
    phaseRef.current = next;
    setPhase(next);
  }

  function clearTicker() {
    if (tickerRef.current !== null) {
      window.clearInterval(tickerRef.current);
      tickerRef.current = null;
    }
  }

  function start() {
    if (phaseRef.current !== 'ready' || !soundOn) return;

    tapsRef.current = [];
    lastTapRef.current = 0;
    finishedRef.current = false;
    setResult(null);
    setTapCount(0);
    setBeat(0);
    setMeasureIndex(0);
    countStartRef.current = performance.now() + 60;
    changePhase('counting');

    sessionRef.current = startRhythmSession({
      bpm,
      countInBeats,
      playBeats: totalBeats,
      clickDuringPlay: clickWhileTapping,
      onRecordingStart: () => {
        windowStartRef.current = performance.now();
        changePhase('recording');
        setBeat(0);
        setMeasureIndex(0);
      },
      onFinished: finish,
    });

    clearTicker();
    tickerRef.current = window.setInterval(() => {
      const now = performance.now();
      if (phaseRef.current === 'counting') {
        const index = Math.floor((now - countStartRef.current) / beatMs);
        setBeat(Math.max(0, Math.min(countInBeats - 1, index)));
      } else if (phaseRef.current === 'recording') {
        const index = Math.max(0, Math.min(totalBeats - 1, Math.floor((now - windowStartRef.current) / beatMs)));
        setBeat(index % beatsPerBar);
        setMeasureIndex(Math.min(measures - 1, Math.floor(index / beatsPerBar)));
      }
    }, 50);
  }

  function finish() {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sessionRef.current = null;
    clearTicker();
    setBeat(-1);
    setMeasureIndex(0);
    changePhase('done');
    const correct = evaluateRhythm(question, tapsRef.current, swing);
    setResult(correct);
    onResult(correct);
  }

  // Try the same rhythm again after a wrong result.
  function retry() {
    if (phaseRef.current !== 'done') return;
    tapsRef.current = [];
    lastTapRef.current = 0;
    finishedRef.current = false;
    setResult(null);
    setTapCount(0);
    setBeat(-1);
    setMeasureIndex(0);
    changePhase('ready');
    onRetry();
  }

  function stop() {
    if (phaseRef.current !== 'counting' && phaseRef.current !== 'recording') return;
    sessionRef.current?.stop();
    sessionRef.current = null;
    clearTicker();
    finishedRef.current = false;
    tapsRef.current = [];
    setTapCount(0);
    setBeat(-1);
    setMeasureIndex(0);
    changePhase('ready');
  }

  function tap() {
    if (phaseRef.current !== 'recording') return;
    const now = performance.now();
    if (now - lastTapRef.current < 60) return;
    lastTapRef.current = now;

    const offset = (now - windowStartRef.current) / beatMs;
    if (offset < 0 || offset > totalBeats + 0.25) return;

    tapsRef.current = [...tapsRef.current, offset];
    setTapCount(tapsRef.current.length);
  }

  useEffect(() => {
    return () => {
      sessionRef.current?.stop();
      if (tickerRef.current !== null) window.clearInterval(tickerRef.current);
    };
  }, []);

  useEffect(() => {
    if (phase === 'recording') {
      tapButtonRef.current?.focus({ preventScroll: true });
    }
  }, [phase]);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (
        event.code !== 'Space' ||
        event.repeat ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      // Buttons handle their own Space key (Start, Stop, Tap pad).
      if (tag === 'BUTTON') return;

      event.preventDefault();
      if (phaseRef.current === 'ready') start();
      else if (phaseRef.current === 'recording') tap();
    }

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  return (
    <div className="rhythm-panel" data-onsets={timing.map((note) => note.onset).join(',')}>
      <div className="answer-heading">
        <h3>Tap the rhythm</h3>
        <span>
          {phase === 'recording'
            ? 'Tap now'
            : phase === 'counting'
              ? 'Count-in'
              : phase === 'done'
                ? 'Finished'
                : `${expectedTaps} tap${expectedTaps === 1 ? '' : 's'}`}
        </span>
      </div>

      {phase === 'ready' && (
        <>
          <p className="rhythm-instructions">
            Listen to the count-in, then tap the start of each note.
            {hasRests ? ' Skip rests.' : ''}
            {hasTies ? ' Tied notes are one tap.' : ''} Only the tap positions count, so you
            do not need to hold notes for their full length. Use the Space key or the tap pad.
          </p>
          <div className="rhythm-controls">
            <button
              type="button"
              className="play-button primary"
              onClick={start}
              disabled={!soundOn}
            >
              <Play size={16} fill="currentColor" aria-hidden="true" />
              Start
              <kbd>Space</kbd>
            </button>
            <button
              type="button"
              className="play-button secondary"
              onClick={() => playQuestion(question, 'melodic', bpm, swing, false)}
              disabled={!soundOn}
            >
              <AudioLines size={16} aria-hidden="true" />
              Hear the rhythm
            </button>
            {!soundOn && <span className="sound-off-note">Sound is off</span>}
          </div>
        </>
      )}

      {phase === 'counting' && (
        <>
          <p className="rhythm-instructions">
            Count-in at {bpm} beats per minute. Get ready to tap.
          </p>
          <BeatRow count={countInBeats} active={beat} />
        </>
      )}

      {phase === 'recording' && (
        <>
          <p className="rhythm-instructions">
            Tap each note now.{measures > 1 ? ` Bar ${measureIndex + 1} of ${measures}.` : ''}{' '}
            {tapCount} of {expectedTaps} taps.
          </p>
          <BeatRow count={beatsPerBar} active={beat} />
        </>
      )}

      <button
        ref={tapButtonRef}
        type="button"
        className="tap-pad"
        disabled={phase !== 'recording'}
        onPointerDown={(event) => {
          if (event.pointerType === 'mouse' && event.button !== 0) return;
          event.preventDefault();
          tap();
        }}
        onClick={(event) => {
          // Keyboard activation (Enter) has no pointer event. Mouse and touch
          // taps are recorded on pointerdown so the touch delay does not count.
          if (event.detail === 0 || typeof window.PointerEvent === 'undefined') tap();
        }}
        onKeyDown={(event) => {
          if (event.code === 'Space' || event.key === ' ') {
            if (event.repeat) return;
            event.preventDefault();
            tap();
          }
        }}
      >
        <span>Tap</span>
        <kbd>Space</kbd>
      </button>

      {(phase === 'counting' || phase === 'recording') && (
        <div className="rhythm-controls">
          <button type="button" className="play-button secondary" onClick={stop}>
            <Square size={14} fill="currentColor" aria-hidden="true" />
            Stop
          </button>
        </div>
      )}

      {phase === 'done' && (
        <>
          <p className="rhythm-instructions">Rhythm finished.</p>
          {result === false && (
            <div className="rhythm-controls">
              <button type="button" className="play-button primary" onClick={retry}>
                <RotateCcw size={15} aria-hidden="true" />
                Try again
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
