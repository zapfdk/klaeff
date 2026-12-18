import type { NoteQuestion } from '../music/exercises';
import type { AnswerStatus } from './ExerciseCard';

interface NoteInputProps {
  question: NoteQuestion;
  selected: string | null;
  status: AnswerStatus;
  onAnswer: (choiceId: string) => void;
}

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];

// The same note name can be spelled as a sharp or a flat. Find the answer
// option that matches a pitch class, or null when this note is not an option.
function optionForPitchClass(question: NoteQuestion, pc: number) {
  const target = ((pc % 12) + 12) % 12;
  return (
    question.options.find((option) => {
      const letter = option.id[0] as keyof typeof LETTER_PC;
      const accidental = option.id.includes('♯') ? 1 : option.id.includes('♭') ? -1 : 0;
      return (LETTER_PC[letter] + accidental + 12) % 12 === target;
    }) ?? null
  );
}

function stateClass(
  optionId: string | null,
  question: NoteQuestion,
  selected: string | null,
  status: AnswerStatus,
): string {
  if (!optionId) return 'is-disabled';
  if (status === 'idle') return '';
  if (optionId === question.correctId) return 'is-correct';
  if (optionId === selected) return 'is-wrong';
  return 'is-dimmed';
}

const WHITE_KEYS = [
  { pc: 0, letter: 'C' },
  { pc: 2, letter: 'D' },
  { pc: 4, letter: 'E' },
  { pc: 5, letter: 'F' },
  { pc: 7, letter: 'G' },
  { pc: 9, letter: 'A' },
  { pc: 11, letter: 'B' },
];

// boundary: how many white keys sit to the left of this black key.
const BLACK_KEYS = [
  { pc: 1, boundary: 1 },
  { pc: 3, boundary: 2 },
  { pc: 6, boundary: 4 },
  { pc: 8, boundary: 5 },
  { pc: 10, boundary: 6 },
];

export function PianoInput({ question, selected, status, onAnswer }: NoteInputProps) {
  const locked = status !== 'idle';

  return (
    <div className="piano-input" role="group" aria-label="Piano keyboard">
      <div className="piano">
        {WHITE_KEYS.map((key) => {
          const option = optionForPitchClass(question, key.pc);
          const label = option?.label ?? key.letter;
          const cls = stateClass(option?.id ?? null, question, selected, status);
          return (
            <button
              key={key.pc}
              type="button"
              className={`piano-key white ${cls}`}
              disabled={!option || locked}
              onClick={() => option && onAnswer(option.id)}
              aria-label={`${label} piano key`}
              title={label}
            >
              <span>{label}</span>
            </button>
          );
        })}

        {BLACK_KEYS.map((key) => {
          const option = optionForPitchClass(question, key.pc);
          const label = option?.label ?? SHARP_NAMES[key.pc];
          const cls = stateClass(option?.id ?? null, question, selected, status);
          return (
            <button
              key={key.pc}
              type="button"
              className={`piano-key black ${cls}`}
              style={{ left: `${(key.boundary / WHITE_KEYS.length) * 100}%` }}
              disabled={!option || locked}
              onClick={() => option && onAnswer(option.id)}
              aria-label={`${label} piano key`}
              title={label}
            >
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// Standard guitar tuning, high string first, as in a chord diagram.
const STRINGS = [
  { name: 'e', pc: 4 },
  { name: 'B', pc: 11 },
  { name: 'G', pc: 7 },
  { name: 'D', pc: 2 },
  { name: 'A', pc: 9 },
  { name: 'E', pc: 4 },
];
const FRETS = [0, 1, 2, 3, 4, 5];

export function FretboardInput({ question, selected, status, onAnswer }: NoteInputProps) {
  const locked = status !== 'idle';

  return (
    <div className="fretboard-input" role="group" aria-label="Guitar fretboard">
      <div className="fret-row fret-header" aria-hidden="true">
        <span className="fret-string-label" />
        {FRETS.map((fret) => (
          <span key={fret} className="fret-number">
            {fret}
          </span>
        ))}
      </div>

      {STRINGS.map((string, stringIndex) => (
        <div className="fret-row" key={stringIndex}>
          <span className="fret-string-label" aria-hidden="true">
            {string.name}
          </span>
          {FRETS.map((fret) => {
            const pc = (string.pc + fret) % 12;
            const option = optionForPitchClass(question, pc);
            const label = option?.label ?? SHARP_NAMES[pc];
            const cls = stateClass(option?.id ?? null, question, selected, status);
            return (
              <button
                key={fret}
                type="button"
                className={`fret-cell ${fret === 0 ? 'is-open' : ''} ${cls}`}
                disabled={!option || locked}
                onClick={() => option && onAnswer(option.id)}
                aria-label={`String ${string.name}, fret ${fret}: ${label}`}
                title={`String ${string.name}, fret ${fret}: ${label}`}
              >
                {label}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
