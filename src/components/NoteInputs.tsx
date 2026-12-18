import { Fragment, useEffect, useRef, type CSSProperties } from 'react';
import type { NoteQuestion } from '../music/exercises';
import { GUITAR_STRINGS, displayNoteName, ledgerRange } from '../music/theory';
import type { AnswerStatus } from './ExerciseCard';

interface NoteInputProps {
  question: NoteQuestion;
  selected: string | null;
  status: AnswerStatus;
  onAnswer: (choiceId: string) => void;
}

const LETTER_PC: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const NATURAL_WHITE_PCS = [0, 2, 4, 5, 7, 9, 11];
const BLACK_AFTER_WHITE = [0, 2, 5, 7, 9];

// The same note name can be spelled as a sharp or a flat. Find the answer
// option that matches a pitch class, or null when this note is not an option.
export function optionForPitchClass(question: NoteQuestion, pc: number) {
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
  answerId: string | null,
  correctId: string,
  selected: string | null,
  status: AnswerStatus,
): string {
  if (!answerId) return 'is-disabled';
  if (status === 'idle') return '';
  if (answerId === correctId) return 'is-correct';
  if (answerId === selected) return 'is-wrong';
  return 'is-dimmed';
}

function midiDisplay(
  option: { label: string } | null,
  pc: number,
  midi: number,
  germanNoteNames: boolean,
): string {
  const label = option?.label ?? displayNoteName(SHARP_NAMES[pc], germanNoteNames);
  return `${label}${Math.floor(midi / 12) - 1}`;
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

interface PianoInputProps extends NoteInputProps {
  octaveRequired?: boolean;
  showNoteNames?: boolean;
  maxLedgerLines?: number;
}

export function PianoInput({
  question,
  selected,
  status,
  onAnswer,
  octaveRequired = false,
  showNoteNames = true,
  maxLedgerLines = 2,
}: PianoInputProps) {
  const locked = status !== 'idle';
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!octaveRequired) return;
    const el = scrollRef.current;
    // Start in the middle of the keyboard so both sides are close to reach.
    if (el) el.scrollLeft = Math.max(0, (el.scrollWidth - el.clientWidth) / 2);
  }, [octaveRequired, question.id, question.clef]);

  const german = question.germanNoteNames ?? false;
  if (!octaveRequired) {
    return (
      <div className="piano-input" role="group" aria-label="Piano keyboard">
        <div className="piano">
          {WHITE_KEYS.map((key) => {
            const option = optionForPitchClass(question, key.pc);
            const label = option?.label ?? displayNoteName(key.letter, german);
            const cls = stateClass(option?.id ?? null, question.correctId, selected, status);
            return (
              <button
                key={key.pc}
                type="button"
                className={`piano-key white ${cls}`}
                disabled={!option || locked}
                onClick={() => option && onAnswer(option.id)}
                aria-label={`${label} piano key`}
                title={showNoteNames ? label : undefined}
              >
                {showNoteNames && <span>{label}</span>}
              </button>
            );
          })}

          {BLACK_KEYS.map((key) => {
            const option = optionForPitchClass(question, key.pc);
            const label = option?.label ?? displayNoteName(SHARP_NAMES[key.pc], german);
            const cls = stateClass(option?.id ?? null, question.correctId, selected, status);
            return (
              <button
                key={key.pc}
                type="button"
                className={`piano-key black ${cls}`}
                style={{ left: `${(key.boundary / WHITE_KEYS.length) * 100}%` }}
                disabled={!option || locked}
                onClick={() => option && onAnswer(option.id)}
                aria-label={`${label} piano key`}
                title={showNoteNames ? label : undefined}
              >
                {showNoteNames && <span>{label}</span>}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  const range = ledgerRange(question.clef, maxLedgerLines);
  const whites: {
    midi: number;
    pc: number;
    answerId: string | null;
    display: string;
  }[] = [];
  for (let midi = range.low; midi <= range.high; midi += 1) {
    const pc = ((midi % 12) + 12) % 12;
    if (!NATURAL_WHITE_PCS.includes(pc)) continue;
    const option = optionForPitchClass(question, pc);
    const display = midiDisplay(option, pc, midi, german);
    whites.push({ midi, pc, answerId: option ? display : null, display });
  }

  const blacks: {
    midi: number;
    boundary: number;
    answerId: string | null;
    display: string;
  }[] = [];
  whites.forEach((white, index) => {
    if (!BLACK_AFTER_WHITE.includes(white.pc)) return;
    const midi = white.midi + 1;
    if (midi > range.high) return;
    const pc = midi % 12;
    const option = optionForPitchClass(question, pc);
    const display = midiDisplay(option, pc, midi, german);
    blacks.push({ midi, boundary: index + 1, answerId: option ? display : null, display });
  });

  return (
    <div className="piano-input" role="group" aria-label="Piano keyboard">
      <div className="piano-scroll" ref={scrollRef}>
        <div
          className="piano wide"
          style={{ minWidth: `${whites.length * 30}px` }}
        >
          {whites.map((key) => {
            const cls = stateClass(key.answerId, question.note.display, selected, status);
            return (
              <button
                key={key.midi}
                type="button"
                className={`piano-key white ${cls}`}
                disabled={!key.answerId || locked}
                onClick={() => key.answerId && onAnswer(key.answerId)}
                aria-label={`${key.display} piano key`}
                title={showNoteNames ? key.display : undefined}
              >
                {showNoteNames && <span>{key.display}</span>}
              </button>
            );
          })}

          {blacks.map((key) => {
            const cls = stateClass(key.answerId, question.note.display, selected, status);
            return (
              <button
                key={key.midi}
                type="button"
                className={`piano-key black ${cls}`}
                style={{
                  left: `${(key.boundary / whites.length) * 100}%`,
                  width: `${(100 / whites.length) * 0.62}%`,
                }}
                disabled={!key.answerId || locked}
                onClick={() => key.answerId && onAnswer(key.answerId)}
                aria-label={`${key.display} piano key`}
                title={showNoteNames ? key.display : undefined}
              >
                {showNoteNames && <span>{key.display}</span>}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// String thickness in pixels, thin high string first.
const STRING_THICKNESS = [1, 1.3, 1.6, 1.9, 2.3, 2.7];
const INLAY_FRETS = [3, 5, 7, 9, 12, 15, 17, 19, 21, 24];
const FIRST_FRET_OPTIONS = Array.from({ length: 12 }, (_, index) => index);

interface FretboardInputProps extends NoteInputProps {
  octaveRequired?: boolean;
  showNoteNames?: boolean;
  fretStart?: number;
  fretEnd?: number;
  onFretStartChange?: (fret: number) => void;
  onFretEndChange?: (fret: number) => void;
}

export function FretboardInput({
  question,
  selected,
  status,
  onAnswer,
  octaveRequired = false,
  showNoteNames = false,
  fretStart = 0,
  fretEnd = 5,
  onFretStartChange,
  onFretEndChange,
}: FretboardInputProps) {
  const locked = status !== 'idle';
  const german = question.germanNoteNames ?? false;
  const start = Math.max(0, Math.min(11, fretStart));
  const end = Math.max(start + 1, Math.min(12, fretEnd));
  const frets = Array.from({ length: end - start + 1 }, (_, index) => start + index);
  const lastFretOptions = Array.from({ length: 12 - start }, (_, index) => start + 1 + index);
  const hasOpen = start === 0;
  const correctId = octaveRequired ? question.note.display : question.correctId;
  // The open strings sit before the nut, so give them a narrower strip so they
  // do not look like a fret. "fret 0" is not a fret.
  const weights = frets.map((fret) => (hasOpen && fret === 0 ? 0.8 : 1));
  const totalWeight = weights.reduce((sum, weight) => sum + weight, 0);
  const bounds = [0];
  let weightSoFar = 0;
  for (const weight of weights) {
    weightSoFar += weight;
    bounds.push(weightSoFar / totalWeight);
  }
  const gridColumns = weights.map((weight) => `${weight}fr`).join(' ');
  const openWidth = hasOpen ? bounds[1] * 100 : 0;

  return (
    <div className="fretboard-input" role="group" aria-label="Guitar fretboard">
      {onFretStartChange && onFretEndChange && (
        <div className="fretboard-controls">
          <span className="fretboard-controls-label">Frets</span>
          <select
            aria-label="First fret"
            value={start}
            onChange={(event) => onFretStartChange(Number(event.target.value))}
          >
            {FIRST_FRET_OPTIONS.map((fret) => (
              <option key={fret} value={fret}>
                {fret}
              </option>
            ))}
          </select>
          <span>to</span>
          <select
            aria-label="Last fret"
            value={end}
            onChange={(event) => onFretEndChange(Number(event.target.value))}
          >
            {lastFretOptions.map((fret) => (
              <option key={fret} value={fret}>
                {fret}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="fretboard-scroll">
        <div
          className="fretboard"
          style={
            {
              minWidth: `${34 + Math.round(totalWeight * 34)}px`,
            } as CSSProperties
          }
        >
          <div className="fret-header" aria-hidden="true">
            <span className="fret-corner" />
            <div className="fret-numbers" style={{ gridTemplateColumns: gridColumns }}>
              {frets.map((fret) =>
                fret === 0 ? (
                  <span key={fret} className="fret-open-label">
                    open
                  </span>
                ) : (
                  <span key={fret}>{fret}</span>
                ),
              )}
            </div>
          </div>

          <div className="fretboard-body">
            <div className="fret-string-labels" aria-hidden="true">
              {GUITAR_STRINGS.map((string, stringIndex) => (
                <span key={stringIndex}>{displayNoteName(string.name, german)}</span>
              ))}
            </div>

            <div className={`fretboard-board ${hasOpen ? 'has-open' : ''}`}>
              <div className="fret-overlay" aria-hidden="true">
                {hasOpen && (
                  <span className="fret-open-zone" style={{ width: `${openWidth}%` }} />
                )}
                {hasOpen && (
                  <span className="fret-nut" style={{ left: `${openWidth}%` }} />
                )}
                {frets.map((fret, index) => {
                  if (index === 0) return null;
                  // The line after the open strings is the nut, not a fret wire.
                  if (hasOpen && fret === 1) return null;
                  return (
                    <span
                      key={`wire-${fret}`}
                      className="fret-wire"
                      style={{ left: `${bounds[index] * 100}%` }}
                    />
                  );
                })}
                {GUITAR_STRINGS.map((string, index) => (
                  <span
                    key={`string-${string.name}-${index}`}
                    className="fret-string"
                    style={{
                      top: `${((index + 0.5) / GUITAR_STRINGS.length) * 100}%`,
                      height: `${STRING_THICKNESS[index]}px`,
                    }}
                  />
                ))}
                {frets.map((fret) => {
                  if (!INLAY_FRETS.includes(fret)) return null;
                  const column = fret - start;
                  const left = `${((bounds[column] + bounds[column + 1]) / 2) * 100}%`;
                  if (fret === 12 || fret === 24) {
                    return (
                      <Fragment key={`inlay-${fret}`}>
                        <span className="fret-inlay" style={{ left, top: '33.33%' }} />
                        <span className="fret-inlay" style={{ left, top: '66.67%' }} />
                      </Fragment>
                    );
                  }
                  return (
                    <span
                      key={`inlay-${fret}`}
                      className="fret-inlay"
                      style={{ left, top: '50%' }}
                    />
                  );
                })}
              </div>

              <div className="fret-grid">
                {GUITAR_STRINGS.map((string, stringIndex) => (
                  <div
                    className="fret-row"
                    key={stringIndex}
                    style={{ gridTemplateColumns: gridColumns }}
                  >
                    {frets.map((fret) => {
                      // Guitar is written an octave higher than it sounds.
                      const soundingMidi = string.openMidi + fret;
                      const writtenMidi = soundingMidi + 12;
                      const pc = ((writtenMidi % 12) + 12) % 12;
                      const option = optionForPitchClass(question, pc);
                      const writtenOctave = Math.floor(writtenMidi / 12) - 1;
                      const label =
                        option?.label ?? displayNoteName(SHARP_NAMES[pc], german);
                      const display = `${label}${writtenOctave}`;
                      const answerId = option ? (octaveRequired ? display : option.id) : null;
                      const cls = stateClass(answerId, correctId, selected, status);
                      return (
                        <button
                          key={fret}
                          type="button"
                          className={`fret-cell ${fret === 0 ? 'is-open' : ''} ${cls}`}
                          disabled={!answerId || locked}
                          onClick={() => answerId && onAnswer(answerId)}
                          aria-label={`String ${displayNoteName(string.name, german)}, ${
                            fret === 0 ? 'open string' : `fret ${fret}`
                          }: ${octaveRequired ? display : label}`}
                        >
                          {fret === 0 && !showNoteNames && (
                            <span className="fret-open-mark" aria-hidden="true" />
                          )}
                          {showNoteNames && (
                            <span className="fret-note-name">
                              {octaveRequired ? display : label}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
