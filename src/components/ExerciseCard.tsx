import {
  ArrowRight,
  AudioLines,
  Check,
  ClefTreble,
  KeyRound,
  Play,
  RefreshCw,
  Timer,
  X,
} from 'lucide-react';
import type { PlayMode } from '../music/audio';
import { categoryInfo, hasAudio, type Question } from '../music/exercises';
import { CLEFS } from '../music/theory';
import { RhythmTrainer } from './RhythmTrainer';
import { Staff } from './Staff';

export type AnswerStatus = 'idle' | 'correct' | 'wrong';

interface ExerciseCardProps {
  question: Question;
  selected: string | null;
  status: AnswerStatus;
  typedPrefix?: 'b' | '#' | null;
  soundOn: boolean;
  rhythmBpm: number;
  rhythmClick: boolean;
  rhythmSwing: boolean;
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
  soundOn,
  rhythmBpm,
  rhythmClick,
  rhythmSwing,
  onAnswer,
  onRhythmResult,
  onRhythmRetry,
  onNext,
  onSkip,
  onPlay,
}: ExerciseCardProps) {
  const meta = categoryInfo(question.category);
  const answered = status !== 'idle';
  const isCorrect = status === 'correct';
  const audio = hasAudio(question);
  const primaryMode = preferredPlayMode(question);
  const showTogetherButton = question.category === 'intervals' && question.direction !== 'together';
  const showsKeyAndClef =
    question.category === 'intervals' ||
    question.category === 'note-reading' ||
    question.category === 'chords';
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
                {question.key.name}
              </span>
              <span className="meta-chip">
                <ClefTreble size={14} aria-hidden="true" />
                {clef.name} clef
              </span>
            </>
          )}
          {question.category === 'rhythm' && (
            <>
              <span className="meta-chip">
                <Timer size={14} aria-hidden="true" />
                {question.beatsPerBar}/4 time
              </span>
              <span className="meta-chip">Level {question.level}</span>
            </>
          )}
          {question.category === 'key-signatures' && (
            <span className="meta-chip">
              <ClefTreble size={14} aria-hidden="true" />
              Treble clef
            </span>
          )}
          <button type="button" className="ghost-button" onClick={onSkip}>
            <RefreshCw size={15} aria-hidden="true" />
            New question
          </button>
        </div>
      </div>

      <div className="staff-card">
        <div className="staff-card-top">
          <span>{question.staffHint}</span>
          <span className="staff-direction">{question.directionLabel}</span>
        </div>

        <Staff question={question} />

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
          <h3>Choose the answer</h3>
          <span>
            {answered
              ? 'Answer locked'
              : typedPrefix
                ? `Typing ${typedPrefix === 'b' ? '♭' : '♯'}…`
                : `${question.options.length} option${question.options.length === 1 ? '' : 's'}`}
          </span>
        </div>

        <div
          className={`options-grid ${question.options.length > 6 ? 'is-many' : ''}`}
          role="group"
          aria-label="Answer options"
        >
          {question.options.map((choice, index) => {
            const isCorrectOption = choice.id === question.correctId;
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

        {question.category === 'note-reading' && (
          <p className="keyboard-hint">
            Type the note name to answer. For accidentals, type the sign first:{' '}
            <kbd>b</kbd> <kbd>B</kbd> for B♭ and <kbd>#</kbd> <kbd>F</kbd> for F♯.
          </p>
        )}

        {question.category === 'key-signatures' && (
          <p className="keyboard-hint">
            Type the key name to answer: <kbd>C</kbd> for C major, <kbd>#</kbd>{' '}
            <kbd>F</kbd> for F♯ major, <kbd>b</kbd> <kbd>B</kbd> for B♭ major. For B
            major, press <kbd>b</kbd> and wait, or press Enter.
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
