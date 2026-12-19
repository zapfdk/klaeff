import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  AudioLines,
  BookOpen,
  Check,
  ClefTreble,
  Guitar,
  KeyRound,
  Play,
  RefreshCw,
  Timer,
  X,
} from 'lucide-react';
import type { PlayMode } from '../music/audio';
import { categoryInfo, hasAudio, type Question } from '../music/exercises';
import { CLEFS, displayKeyName, type NoteInputMode, type QuestionView } from '../music/theory';
import {
  GUITAR_COMPLEXITY_LABELS,
  GUITAR_STYLE_LABELS,
  type GuitarVoicingNote,
} from '../music/guitar';
import { GuitarVoicingInput } from './GuitarVoicingInput';
import { AudioInput, MidiInput } from './LiveInputs';
import { FretboardInput, PianoInput } from './NoteInputs';
import { QuestionFretboard } from './QuestionFretboard';
import { RhythmReference } from './RhythmReference';
import { RhythmTrainer } from './RhythmTrainer';
import { Staff } from './Staff';

const NOTE_INPUTS: { id: NoteInputMode; label: string }[] = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'piano', label: 'Piano' },
  { id: 'fretboard', label: 'Fretboard' },
  { id: 'midi', label: 'MIDI' },
  { id: 'audio', label: 'Audio' },
];


export type AnswerStatus = 'idle' | 'correct' | 'wrong';

interface ExerciseCardProps {
  question: Question;
  selected: string | null;
  status: AnswerStatus;
  typedPrefix?: string | null;
  noteInput?: NoteInputMode;
  onNoteInputChange?: (mode: NoteInputMode) => void;
  questionView?: QuestionView;
  onQuestionViewChange?: (view: QuestionView) => void;
  fretboardKeyOnly?: boolean;
  onFretboardKeyOnlyChange?: (value: boolean) => void;
  octaveRequired?: boolean;
  onOctaveChange?: (value: boolean) => void;
  showNoteNames?: boolean;
  onNoteNamesChange?: (value: boolean) => void;
  onChordSubmit?: (text: string) => void;
  refocusChordInput?: boolean;
  onChordInputFocused?: () => void;
  voicingFeedback?: string[] | null;
  onGuitarCheck?: (notes: GuitarVoicingNote[]) => void;
  onLiveRecognized?: (text: string) => void;
  maxLedgerLines?: number;
  fretboardStart?: number;
  fretboardEnd?: number;
  onFretboardStartChange?: (fret: number) => void;
  onFretboardEndChange?: (fret: number) => void;
  soundOn: boolean;
  rhythmBpm: number;
  rhythmClick: boolean;
  rhythmSwing: boolean;
  rhythmTriplets: boolean;
  rhythmRests: boolean;
  rhythmTies: boolean;
  onAnswer: (choiceId: string) => void;
  onRhythmResult: (correct: boolean) => void;
  onRhythmRetry: () => void;
  onNext: () => void;
  onSkip: () => void;
  onPlay: (mode: PlayMode) => void;
}

function playLabel(question: Question): string {
  switch (question.category) {
    case 'intervals':
      return question.direction === 'together' ? 'Play together' : 'Play notes';
    case 'note-reading':
      return 'Play note';
    case 'chords':
      return 'Play chord';
    case 'rhythm':
      return 'Play length';
    default:
      return '';
  }
}

export function preferredPlayMode(question: Question): PlayMode {
  if (question.category === 'chords') return 'harmonic';
  if (question.category === 'intervals' && question.direction === 'together') return 'harmonic';
  return 'melodic';
}

export function ExerciseCard({
  question,
  selected,
  status,
  typedPrefix = null,
  noteInput = 'buttons',
  onNoteInputChange,
  questionView = 'staff',
  onQuestionViewChange,
  fretboardKeyOnly = false,
  onFretboardKeyOnlyChange,
  octaveRequired = false,
  onOctaveChange,
  showNoteNames = false,
  onNoteNamesChange,
  onChordSubmit,
  refocusChordInput = false,
  onChordInputFocused,
  voicingFeedback = null,
  onGuitarCheck,
  onLiveRecognized,
  maxLedgerLines = 2,
  fretboardStart = 0,
  fretboardEnd = 5,
  onFretboardStartChange,
  onFretboardEndChange,
  soundOn,
  rhythmBpm,
  rhythmClick,
  rhythmSwing,
  rhythmTriplets,
  rhythmRests,
  rhythmTies,
  onAnswer,
  onRhythmResult,
  onRhythmRetry,
  onNext,
  onSkip,
  onPlay,
}: ExerciseCardProps) {
  const meta = categoryInfo(question.category);
  const [chordText, setChordText] = useState('');
  const [showCommonRhythms, setShowCommonRhythms] = useState(false);
  const chordInputRef = useRef<HTMLInputElement>(null);

  // After a correct typed chord, put the cursor back in the box for the next one.
  useEffect(() => {
    if (!refocusChordInput) return;
    const input = chordInputRef.current;
    if (input && !input.disabled) {
      input.focus();
      onChordInputFocused?.();
    }
  }, [refocusChordInput, onChordInputFocused, question.id]);

  if (question.category === 'guitar-voicings') {
    return (
      <section className="exercise-card" aria-labelledby="exercise-title">
        <div className="exercise-top">
          <div>
            <p className="eyebrow">
              {meta.eyebrow} {String(question.id).padStart(2, '0')}
            </p>
            <h2 id="exercise-title">{meta.heading}</h2>
          </div>

          <div className="exercise-meta">
            <span className="meta-chip">
              <Guitar size={14} aria-hidden="true" />
              {question.style !== 'any'
                ? GUITAR_STYLE_LABELS[question.style]
                : GUITAR_COMPLEXITY_LABELS[question.complexity]}
            </span>
            <span className="meta-chip">Standard tuning</span>
            <button type="button" className="ghost-button" onClick={onSkip}>
              <RefreshCw size={15} aria-hidden="true" />
              New question
            </button>
          </div>
        </div>

        <GuitarVoicingInput
          question={question}
          status={status}
          feedback={voicingFeedback}
          onCheck={onGuitarCheck ?? (() => {})}
          onNext={onNext}
        />
      </section>
    );
  }

  const answered = status !== 'idle';
  const isCorrect = status === 'correct';
  const audio = hasAudio(question);
  const primaryMode = preferredPlayMode(question);
  const showTogetherButton = question.category === 'intervals' && question.direction !== 'together';
  const canUseFretboardView =
    question.category === 'intervals' || question.category === 'chords';
  const fretboardNotes = canUseFretboardView ? question.notes : null;
  const showsFretboard = canUseFretboardView && questionView === 'fretboard';
  const showsKeyAndClef =
    !showsFretboard &&
    (question.category === 'intervals' ||
      question.category === 'note-reading' ||
      question.category === 'chords');
  const clef = CLEFS[question.clef];

  return (
    <section className="exercise-card" aria-labelledby="exercise-title">
      <div className="exercise-top">
        <div>
          <p className="eyebrow">
            {meta.eyebrow} {String(question.id).padStart(2, '0')}
          </p>
          <h2 id="exercise-title">{meta.heading}</h2>
        </div>

        <div className="exercise-meta">
          {showsKeyAndClef && (
            <>
              <span className="meta-chip">
                <KeyRound size={14} aria-hidden="true" />
                {displayKeyName(question.key.name, question.germanNoteNames ?? false)}
              </span>
              <span className="meta-chip">
                <ClefTreble size={14} aria-hidden="true" />
                {clef.name} clef
              </span>
            </>
          )}
          {showsFretboard && fretboardKeyOnly && (
            <span className="meta-chip">
              <KeyRound size={14} aria-hidden="true" />
              {displayKeyName(question.key.name, question.germanNoteNames ?? false)}
            </span>
          )}
          {question.category === 'rhythm' && (
            <>
              <span className="meta-chip">
                <Timer size={14} aria-hidden="true" />
                {question.beatsPerBar}/4 time
              </span>
              <span className="meta-chip">Level {question.level}</span>
              {(question.measures ?? 1) > 1 && (
                <span className="meta-chip">{question.measures} bars</span>
              )}
            </>
          )}
          {question.category === 'key-signatures' && (
            <>
              <span className="meta-chip is-key-mode">
                <KeyRound size={14} aria-hidden="true" />
                {question.key.mode === 'minor' ? 'Minor key' : 'Major key'}
              </span>
              <span className="meta-chip">
                <ClefTreble size={14} aria-hidden="true" />
                Treble clef
              </span>
            </>
          )}
          {question.category === 'rhythm' && (
            <button
              type="button"
              className={`ghost-button rhythm-common-button ${showCommonRhythms ? 'is-active' : ''}`}
              onClick={() => setShowCommonRhythms((open) => !open)}
              aria-expanded={showCommonRhythms}
              aria-controls="rhythm-reference-panel"
            >
              <BookOpen size={15} aria-hidden="true" />
              Common rhythms
            </button>
          )}
          <button type="button" className="ghost-button" onClick={onSkip}>
            <RefreshCw size={15} aria-hidden="true" />
            New question
          </button>
        </div>
      </div>

      <div className="staff-card">
        <div className="staff-card-top">
          <span>{showsFretboard ? 'Read the notes on the fretboard' : question.staffHint}</span>
          <span className="staff-direction">{question.directionLabel}</span>
        </div>

        {showsFretboard && fretboardNotes ? (
          <QuestionFretboard
            notes={fretboardNotes}
            germanNoteNames={question.germanNoteNames}
          />
        ) : (
          <Staff question={question} />
        )}

        {audio && question.category !== 'rhythm' && (
          <div className="play-row">
            <button
              type="button"
              className="play-button primary"
              onClick={() => onPlay(primaryMode)}
              disabled={!soundOn}
            >
              {primaryMode === 'harmonic' ? (
                <AudioLines size={16} aria-hidden="true" />
              ) : (
                <Play size={16} fill="currentColor" aria-hidden="true" />
              )}
              {playLabel(question)}
              <kbd>Space</kbd>
            </button>
            {showTogetherButton && (
              <button
                type="button"
                className="play-button secondary"
                onClick={() => onPlay('harmonic')}
                disabled={!soundOn}
              >
                <AudioLines size={16} aria-hidden="true" />
                Play together
              </button>
            )}
            {!soundOn && <span className="sound-off-note">Sound is off</span>}
          </div>
        )}
      </div>

      {question.category === 'rhythm' && showCommonRhythms && (
        <RhythmReference
          id="rhythm-reference-panel"
          level={question.level}
          beatsPerBar={question.beatsPerBar}
          triplets={rhythmTriplets}
          rests={rhythmRests}
          ties={rhythmTies}
        />
      )}

      {question.category === 'rhythm' ? (
        <RhythmTrainer
          question={question}
          bpm={rhythmBpm}
          clickWhileTapping={rhythmClick}
          swing={rhythmSwing}
          soundOn={soundOn}
          onResult={onRhythmResult}
          onRetry={onRhythmRetry}
        />
      ) : (
      <div className="answer-section">
        <div className="answer-heading">
          <h3>
            {question.category === 'key-signatures'
              ? `Choose the ${question.key.mode} key`
              : 'Choose the answer'}
          </h3>
          <span>
            {answered
              ? 'Answer locked'
              : typedPrefix
                ? `Typing ${typedPrefix === 'b' ? '♭' : typedPrefix === '#' ? '♯' : typedPrefix}…`
                : `${question.options.length} option${question.options.length === 1 ? '' : 's'}`}
          </span>
        </div>

        {canUseFretboardView && onQuestionViewChange && (
          <div className="input-switch-row">
            <div className="input-switch" role="group" aria-label="Show notes on">
              <button
                type="button"
                className={questionView === 'staff' ? 'is-active' : ''}
                onClick={() => onQuestionViewChange('staff')}
                aria-pressed={questionView === 'staff'}
              >
                Staff
              </button>
              <button
                type="button"
                className={questionView === 'fretboard' ? 'is-active' : ''}
                onClick={() => onQuestionViewChange('fretboard')}
                aria-pressed={questionView === 'fretboard'}
              >
                Fretboard
              </button>
            </div>
            {questionView === 'fretboard' && onFretboardKeyOnlyChange && (
              <button
                type="button"
                className={`octave-toggle ${fretboardKeyOnly ? 'is-active' : ''}`}
                onClick={() => onFretboardKeyOnlyChange(!fretboardKeyOnly)}
                aria-pressed={fretboardKeyOnly}
                title="Use the fixed key and only answers that fit it"
              >
                <span className="octave-toggle-dot" aria-hidden="true" />
                Fixed key
              </button>
            )}
          </div>
        )}

        {question.category === 'note-reading' && onNoteInputChange && (
          <div className="input-switch-row">
            <div className="input-switch" role="group" aria-label="Answer input">
              {NOTE_INPUTS.map((mode) => (
                <button
                  key={mode.id}
                  type="button"
                  className={noteInput === mode.id ? 'is-active' : ''}
                  onClick={() => onNoteInputChange(mode.id)}
                  aria-pressed={noteInput === mode.id}
                >
                  {mode.label}
                </button>
              ))}
            </div>
            {noteInput !== 'buttons' && onOctaveChange && (
              <button
                type="button"
                className={`octave-toggle ${octaveRequired ? 'is-active' : ''}`}
                onClick={() => onOctaveChange(!octaveRequired)}
                aria-pressed={octaveRequired}
                title="Require the answer to match the written note and its octave"
              >
                <span className="octave-toggle-dot" aria-hidden="true" />
                Exact octave
              </button>
            )}
            {(noteInput === 'piano' || noteInput === 'fretboard') && onNoteNamesChange && (
              <button
                type="button"
                className={`octave-toggle ${showNoteNames ? 'is-active' : ''}`}
                onClick={() => onNoteNamesChange(!showNoteNames)}
                aria-pressed={showNoteNames}
                title={
                  noteInput === 'piano'
                    ? 'Show note names on the piano keys'
                    : 'Show note names on the fretboard'
                }
              >
                <span className="octave-toggle-dot" aria-hidden="true" />
                Note names
              </button>
            )}
          </div>
        )}

        {question.category === 'note-reading' && noteInput === 'piano' ? (
          <PianoInput
            question={question}
            selected={selected}
            status={status}
            onAnswer={onAnswer}
            octaveRequired={octaveRequired}
            showNoteNames={showNoteNames}
            maxLedgerLines={maxLedgerLines}
          />
        ) : question.category === 'note-reading' && noteInput === 'fretboard' ? (
          <FretboardInput
            question={question}
            selected={selected}
            status={status}
            onAnswer={onAnswer}
            octaveRequired={octaveRequired}
            showNoteNames={showNoteNames}
            fretStart={fretboardStart}
            fretEnd={fretboardEnd}
            onFretStartChange={onFretboardStartChange}
            onFretEndChange={onFretboardEndChange}
          />
        ) : question.category === 'note-reading' && noteInput === 'midi' ? (
          <MidiInput
            question={question}
            status={status}
            octaveRequired={octaveRequired}
            onRecognized={onLiveRecognized}
            onAnswer={onAnswer}
          />
        ) : question.category === 'note-reading' && noteInput === 'audio' ? (
          <AudioInput
            question={question}
            status={status}
            octaveRequired={octaveRequired}
            onRecognized={onLiveRecognized}
            onAnswer={onAnswer}
          />
        ) : (
        <div
          className={`options-grid ${question.options.length > 6 ? 'is-many' : ''}`}
          role="group"
          aria-label="Answer options"
        >
          {question.options.map((choice, index) => {
            const isCorrectOption =
              choice.id === question.correctId ||
              Boolean(question.validIds?.includes(choice.id));
            const isSelected = choice.id === selected;
            const stateClass = answered
              ? isCorrectOption
                ? 'is-correct'
                : isSelected
                  ? 'is-wrong'
                  : 'is-dimmed'
              : '';

            return (
              <button
                key={choice.id}
                type="button"
                className={`option-button ${stateClass}`}
                onClick={() => onAnswer(choice.id)}
                disabled={answered}
                aria-label={choice.hint ? `${choice.label}, ${choice.hint}` : choice.label}
              >
                <span className="option-key" aria-hidden="true">
                  {index + 1}
                </span>
                {choice.short ? (
                  <>
                    <span className="option-short">{choice.short}</span>
                    <span className="option-name">{choice.label}</span>
                  </>
                ) : (
                  <span className="option-label">{choice.label}</span>
                )}
                {answered && isCorrectOption && (
                  <Check size={18} className="option-icon" aria-hidden="true" />
                )}
                {answered && isSelected && !isCorrectOption && (
                  <X size={18} className="option-icon" aria-hidden="true" />
                )}
              </button>
            );
          })}
        </div>
        )}

        {question.category === 'note-reading' &&
          !(octaveRequired && noteInput !== 'buttons') &&
          noteInput !== 'midi' &&
          noteInput !== 'audio' && (
            <p className="keyboard-hint">
              {question.germanNoteNames ? (
                <>
                  Type the note name to answer. Use <kbd>H</kbd> for B natural and{' '}
                  <kbd>B</kbd> for B♭. You can also type full names like <kbd>cis</kbd>,{' '}
                  <kbd>es</kbd> or <kbd>ges</kbd>. For other accidentals, type the sign first:{' '}
                  <kbd>#</kbd> or <kbd>s</kbd> <kbd>F</kbd> for F♯.
                </>
              ) : (
                <>
                  Type the note name to answer. For accidentals, type the sign first:{' '}
                  <kbd>b</kbd> <kbd>B</kbd> for B♭ and <kbd>#</kbd> or <kbd>s</kbd>{' '}
                  <kbd>F</kbd> for F♯.
                </>
              )}
            </p>
          )}

        {question.category === 'note-reading' && noteInput === 'midi' && (
          <p className="keyboard-hint">
            Play the note on a MIDI keyboard. The note name follows the key.
            {octaveRequired ? ' The octave must match the written note.' : ''}
          </p>
        )}

        {question.category === 'note-reading' && noteInput === 'audio' && (
          <p className="keyboard-hint">
            Play or sing the note into the microphone. Hold one steady pitch for a moment.
            {octaveRequired ? ' The octave must match the written note.' : ''}
          </p>
        )}

        {question.category === 'note-reading' && octaveRequired && noteInput === 'piano' && (
          <p className="keyboard-hint">
            Pick the key with the right note and octave. Scroll sideways to reach more keys.
          </p>
        )}

        {question.category === 'note-reading' &&
          octaveRequired &&
          noteInput === 'fretboard' && (
            <p className="keyboard-hint">
              Guitar music sounds an octave lower than written. Pick a string and fret that
              sounds the written note an octave lower.
            </p>
          )}

        {question.category === 'chords' && onChordSubmit && (
          <form
            className="chord-input-form"
            onSubmit={(event) => {
              event.preventDefault();
              const value = chordText.trim();
              if (!value || answered) return;
              onChordSubmit(value);
              setChordText('');
            }}
          >
            <input
              ref={chordInputRef}
              type="text"
              className="chord-input"
              placeholder={
                question.germanNoteNames
                  ? 'Type chord name, e.g. Dm7, H7 or Cism7'
                  : 'Type chord name, e.g. Dm7 or G7'
              }
              aria-label="Chord name"
              value={chordText}
              onChange={(event) => setChordText(event.target.value)}
              disabled={answered}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
            />
            <button
              type="submit"
              className="chord-submit"
              disabled={answered || !chordText.trim()}
            >
              Check
            </button>
          </form>
        )}

        {question.category === 'key-signatures' && (
          <p className="keyboard-hint">
            {question.germanNoteNames ? (
              <>
                Type the key name to answer: <kbd>H</kbd> for B natural and <kbd>B</kbd> for
                B♭. You can also type full names like <kbd>fis</kbd>, <kbd>ges</kbd> or{' '}
                <kbd>as</kbd>. For a key on B, press <kbd>b</kbd> and wait, or press Enter.
              </>
            ) : (
              <>
                Type the key name to answer: a letter such as <kbd>C</kbd>, a sharp as{' '}
                <kbd>#</kbd> or <kbd>s</kbd> then <kbd>F</kbd>, a flat as <kbd>b</kbd>{' '}
                <kbd>B</kbd>. For a key on B, press <kbd>b</kbd> and wait, or press Enter.
              </>
            )}
          </p>
        )}

        {question.category === 'intervals' && (
          <p className="keyboard-hint">
            Type an interval short name, for example <kbd>m</kbd>
            <kbd>3</kbd> or <kbd>P</kbd>
            <kbd>5</kbd>, or press its number.
          </p>
        )}

        {question.category === 'chords' && (
          <p className="keyboard-hint">
            Press <kbd>1</kbd>–<kbd>{question.options.length}</kbd> to choose an answer, or type
            the chord name with its root, for example{' '}
            {question.germanNoteNames ? (
              <>
                <kbd>Dm7</kbd>, <kbd>H7</kbd>, <kbd>Cis7</kbd> or <kbd>B7</kbd>
              </>
            ) : (
              <>
                <kbd>Dm7</kbd> or <kbd>G7</kbd>
              </>
            )}
            , and press Enter. You can also type only the type: <kbd>m7</kbd>,{' '}
            <kbd>maj7</kbd>, <kbd>7</kbd>, <kbd>dim</kbd>, <kbd>aug</kbd>.
          </p>
        )}
      </div>
      )}

      {answered && (
        <div
          className={`feedback ${isCorrect ? 'is-correct' : 'is-wrong'}`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback-icon" aria-hidden="true">
            {isCorrect ? <Check size={20} /> : <X size={20} />}
          </div>
          <div className="feedback-copy">
            <p className="feedback-title">{isCorrect ? 'Correct.' : 'Not quite.'}</p>
            <p className="feedback-text">{question.feedbackText}</p>
            <p className="feedback-meta">{question.metaLine}</p>
          </div>
          <button type="button" className="next-button" onClick={onNext}>
            Next question
            <ArrowRight size={16} aria-hidden="true" />
            <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </section>
  );
}
