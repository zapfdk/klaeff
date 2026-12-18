import {
  ArrowRight,
  AudioLines,
  Check,
  ClefTreble,
  KeyRound,
  Play,
  RefreshCw,
  X,
} from 'lucide-react';
import type { PlayMode } from '../music/audio';
import {
  CLEFS,
  INTERVALS,
  describeMovement,
  semitonesLabel,
  type IntervalId,
  type Question,
} from '../music/theory';
import { Staff } from './Staff';

export type AnswerStatus = 'idle' | 'correct' | 'wrong';

interface ExerciseCardProps {
  question: Question;
  selected: IntervalId | null;
  status: AnswerStatus;
  soundOn: boolean;
  onAnswer: (interval: IntervalId) => void;
  onNext: () => void;
  onSkip: () => void;
  onPlay: (mode: PlayMode) => void;
}

function withArticle(name: string): string {
  const lower = name.toLowerCase();
  const article = lower === 'unison' ? 'a' : /^[aeiou]/.test(lower) ? 'an' : 'a';
  return `${article} ${lower}`;
}

export function ExerciseCard({
  question,
  selected,
  status,
  soundOn,
  onAnswer,
  onNext,
  onSkip,
  onPlay,
}: ExerciseCardProps) {
  const answered = status !== 'idle';
  const isCorrect = status === 'correct';
  const correctOption = question.interval.id;
  const clef = CLEFS[question.clef];
  const together = question.direction === 'together';
  const directionLabel =
    question.interval.id === 'P1'
      ? 'Same pitch'
      : together
        ? 'Together'
        : question.direction === 'up'
          ? 'Ascending'
          : 'Descending';

  const movement = describeMovement(question);
  const feedbackSentence = `${movement} is ${withArticle(question.interval.name)} (${semitonesLabel(
    question.interval.semitones,
  )}).`;

  return (
    <section className="exercise-card" aria-labelledby="exercise-title">
      <div className="exercise-top">
        <div>
          <p className="eyebrow">Interval {String(question.id).padStart(2, '0')}</p>
          <h2 id="exercise-title">Name that interval</h2>
        </div>

        <div className="exercise-meta">
          <span className="meta-chip">
            <KeyRound size={14} aria-hidden="true" />
            {question.key.name}
          </span>
          <span className="meta-chip">
            <ClefTreble size={14} aria-hidden="true" />
            {clef.name} clef
          </span>
          <button type="button" className="ghost-button" onClick={onSkip}>
            <RefreshCw size={15} aria-hidden="true" />
            New interval
          </button>
        </div>
      </div>

      <div className="staff-card">
        <div className="staff-card-top">
          <span>Read the two notes</span>
          <span className="staff-direction">{directionLabel}</span>
        </div>

        <Staff question={question} />

        <div className="play-row">
          <button
            type="button"
            className="play-button primary"
            onClick={() => onPlay(together ? 'harmonic' : 'melodic')}
            disabled={!soundOn}
          >
            {together ? (
              <AudioLines size={16} aria-hidden="true" />
            ) : (
              <Play size={16} fill="currentColor" aria-hidden="true" />
            )}
            {together ? 'Play together' : 'Play notes'}
            <kbd>Space</kbd>
          </button>
          {!together && (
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
      </div>

      <div className="answer-section">
        <div className="answer-heading">
          <h3>Choose the interval</h3>
          <span>{answered ? 'Answer locked' : '4 options'}</span>
        </div>

        <div className="options-grid" role="group" aria-label="Interval options">
          {question.options.map((id, index) => {
            const interval = INTERVALS[id];
            const isCorrectOption = id === correctOption;
            const isSelected = id === selected;
            const stateClass = answered
              ? isCorrectOption
                ? 'is-correct'
                : isSelected
                  ? 'is-wrong'
                  : 'is-dimmed'
              : '';

            return (
              <button
                key={id}
                type="button"
                className={`option-button ${stateClass}`}
                onClick={() => onAnswer(id)}
                disabled={answered}
                aria-label={`${interval.name}, ${semitonesLabel(interval.semitones)}`}
              >
                <span className="option-key" aria-hidden="true">
                  {index + 1}
                </span>
                <span className="option-short">{interval.short}</span>
                <span className="option-name">{interval.name}</span>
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
      </div>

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
            <p className="feedback-text">{feedbackSentence}</p>
            <p className="feedback-meta">
              {question.key.name} · {clef.name} clef · {directionLabel}
            </p>
          </div>
          <button type="button" className="next-button" onClick={onNext}>
            Next interval
            <ArrowRight size={16} aria-hidden="true" />
            <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </section>
  );
}
