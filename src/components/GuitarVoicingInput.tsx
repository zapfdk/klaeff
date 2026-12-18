import { useState } from 'react';
import { ArrowRight, Check, HelpCircle, RotateCcw, X } from 'lucide-react';
import type { GuitarVoicingQuestion } from '../music/exercises';
import {
  GUITAR_COMPLEXITY_LABELS,
  GUITAR_STYLES,
  chordToneSpellingMap,
  guitarNoteName,
  requiredToneLabels,
  type GuitarVoicingNote,
} from '../music/guitar';
import { GUITAR_STRINGS, displayNoteName } from '../music/theory';
import type { AnswerStatus } from './ExerciseCard';

interface GuitarVoicingInputProps {
  question: GuitarVoicingQuestion;
  status: AnswerStatus;
  feedback: string[] | null;
  onCheck: (notes: GuitarVoicingNote[]) => void;
  onNext: () => void;
}

const STRING_THICKNESS = [1, 1.3, 1.6, 1.9, 2.3, 2.7];
const INLAY_FRETS = [3, 5, 7, 9, 12];
const OPEN_WEIGHT = 0.8;
const FRET_COUNT = 12;
const TOTAL_WEIGHT = OPEN_WEIGHT + FRET_COUNT;
const OPEN_WIDTH = (OPEN_WEIGHT / TOTAL_WEIGHT) * 100;
const GRID_COLUMNS = `${OPEN_WEIGHT}fr repeat(${FRET_COUNT}, 1fr)`;

function fretCenter(fret: number): number {
  return ((OPEN_WEIGHT + fret - 0.5) / TOTAL_WEIGHT) * 100;
}

function wirePosition(fret: number): number {
  // Boundary between fret `fret` and the next fret.
  return ((OPEN_WEIGHT + fret) / TOTAL_WEIGHT) * 100;
}

export function GuitarVoicingInput({
  question,
  status,
  feedback,
  onCheck,
  onNext,
}: GuitarVoicingInputProps) {
  const [voicing, setVoicing] = useState<Record<number, number>>({});
  const [helpOpen, setHelpOpen] = useState(false);
  const locked = status !== 'idle';
  const german = question.germanNoteNames ?? false;
  const useFlats = question.root.name.includes('♭') || question.chord.symbol.includes('♭');
  const spelling = chordToneSpellingMap(question.root, question.chord, german);
  const frets = Array.from({ length: FRET_COUNT + 1 }, (_, index) => index);

  const selectedNotes: GuitarVoicingNote[] = Object.entries(voicing)
    .map(([stringIndex, fret]) => ({ stringIndex: Number(stringIndex), fret }))
    .sort(
      (a, b) =>
        GUITAR_STRINGS[a.stringIndex].openMidi +
        a.fret -
        (GUITAR_STRINGS[b.stringIndex].openMidi + b.fret),
    );

  const selectedLabels = selectedNotes.map((note) => {
    const midi = GUITAR_STRINGS[note.stringIndex].openMidi + note.fret;
    const pc = ((midi % 12) + 12) % 12;
    return `${spelling.get(pc) ?? guitarNoteName(pc, useFlats, german)}${Math.floor(midi / 12) - 1}`;
  });

  function toggleNote(stringIndex: number, fret: number) {
    if (locked) return;
    setVoicing((current) => {
      const next = { ...current };
      if (next[stringIndex] === fret) {
        delete next[stringIndex];
      } else {
        next[stringIndex] = fret;
      }
      return next;
    });
  }

  function clearVoicing() {
    if (locked) return;
    setVoicing({});
  }

  function checkVoicing() {
    if (locked || selectedNotes.length === 0) return;
    onCheck(selectedNotes);
  }

  const required = requiredToneLabels(question.root, question.chord, german);
  const styleDef = GUITAR_STYLES.find((item) => item.id === question.style) ?? GUITAR_STYLES[0];
  const complexityLabel =
    question.style === 'any'
      ? GUITAR_COMPLEXITY_LABELS[question.complexity]
      : styleDef.label;

  return (
    <div className="voicing-panel">
      <div className="voicing-chord-card">
        <div className="voicing-chord-top">
          <div>
            <p className="eyebrow">Chord symbol</p>
            <div className="voicing-chord-symbol">{question.chordSymbol}</div>
            <p className="voicing-chord-name">
              {question.chord.name} · {complexityLabel} · Standard tuning
            </p>
          </div>
          <button
            type="button"
            className={`voicing-help-button ${helpOpen ? 'is-active' : ''}`}
            onClick={() => setHelpOpen((open) => !open)}
            aria-expanded={helpOpen}
            aria-label="How voicings are checked"
            title="How voicings are checked"
          >
            <HelpCircle size={21} aria-hidden="true" />
          </button>
        </div>

        {helpOpen && (
          <div className="voicing-help" role="note">
            <h4>How we check your voicing</h4>
            <ul>
              {question.style !== 'any' && (
                <li>
                  <strong>Required style: {styleDef.label}.</strong> {styleDef.rule}
                </li>
              )}
              <li>Use one note per string. Play at least three different chord tones.</li>
              <li>
                Keep fretted notes within 4 frets: highest fret minus lowest fret is 3 or less.
                Open strings do not count.
              </li>
              <li>
                With more than four fretted notes, barre one fret: at least three notes on the
                same fret.
              </li>
              <li>
                Play only chord tones. Required tones for {question.chordSymbol}:{' '}
                {required.join(', ')}. The 5th is optional except in diminished and augmented
                chords. In 11th and 13th chords, the 9th and 11th are optional unless the symbol
                names them.
              </li>
              <li>Do not double the 7th.</li>
              <li>
                {question.style === 'shell'
                  ? 'Shell voicings put the root in the bass.'
                  : question.style === 'any'
                    ? 'Any chord tone can be the lowest note.'
                    : 'The style pattern decides the order. Any chord-tone inversion is allowed.'}
              </li>
              <li>Standard tuning E A D G B e, frets 0 to 12.</li>
              <li>
                See the Voicing guide below the exercise for fretboard examples with marked
                chord tones.
              </li>
            </ul>
          </div>
        )}
      </div>

      <p className="voicing-instructions">
        Click a string and fret to add a note. Click the same spot again to remove it. Click
        another fret on the same string to move the note.
      </p>

      <div className="fretboard-scroll voicing-scroll">
        <div
          className="fretboard voicing-fretboard"
          style={{ minWidth: `${34 + Math.round(TOTAL_WEIGHT * 34)}px` }}
        >
          <div className="fret-header" aria-hidden="true">
            <span className="fret-corner" />
            <div className="fret-numbers" style={{ gridTemplateColumns: GRID_COLUMNS }}>
              <span className="fret-open-label">open</span>
              {frets.slice(1).map((fret) => (
                <span key={fret}>{fret}</span>
              ))}
            </div>
          </div>

          <div className="fretboard-body">
            <div className="fret-string-labels" aria-hidden="true">
              {GUITAR_STRINGS.map((string, index) => (
                <span key={index}>{displayNoteName(string.name, german)}</span>
              ))}
            </div>

            <div className="fretboard-board has-open">
              <div className="fret-overlay" aria-hidden="true">
                <span className="fret-open-zone" style={{ width: `${OPEN_WIDTH}%` }} />
                <span className="fret-nut" style={{ left: `${OPEN_WIDTH}%` }} />
                {frets.slice(1, -1).map((fret) => (
                  <span
                    key={`wire-${fret}`}
                    className="fret-wire"
                    style={{ left: `${wirePosition(fret)}%` }}
                  />
                ))}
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
                {INLAY_FRETS.map((fret) => {
                  const left = `${fretCenter(fret)}%`;
                  if (fret === 12) {
                    return (
                      <span key={`inlay-${fret}`}>
                        <span className="fret-inlay" style={{ left, top: '33.33%' }} />
                        <span className="fret-inlay" style={{ left, top: '66.67%' }} />
                      </span>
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
                    style={{ gridTemplateColumns: GRID_COLUMNS }}
                  >
                    {frets.map((fret) => {
                      const midi = string.openMidi + fret;
                      const pc = ((midi % 12) + 12) % 12;
                      const noteName = spelling.get(pc) ?? guitarNoteName(pc, useFlats, german);
                      const display = `${noteName}${Math.floor(midi / 12) - 1}`;
                      const selected = voicing[stringIndex] === fret;
                      return (
                        <button
                          key={fret}
                          type="button"
                          className={`fret-cell voicing-cell ${selected ? 'is-selected' : ''}`}
                          disabled={locked}
                          onClick={() => toggleNote(stringIndex, fret)}
                          aria-pressed={selected}
                          aria-label={`String ${displayNoteName(string.name, german)}, ${
                            fret === 0 ? 'open string' : `fret ${fret}`
                          }: ${display}`}
                        >
                          {selected && <span className="voicing-dot">{noteName}</span>}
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

      <div className="voicing-footer">
        <div className="voicing-selected" aria-live="polite">
          <span>Selected notes</span>
          <strong>
            {selectedLabels.length > 0 ? selectedLabels.join(' · ') : 'None yet'}
          </strong>
        </div>
        <div className="voicing-actions">
          <button
            type="button"
            className="ghost-button"
            onClick={clearVoicing}
            disabled={locked || selectedNotes.length === 0}
          >
            <RotateCcw size={14} aria-hidden="true" />
            Clear
          </button>
          <button
            type="button"
            className="schedule-start voicing-check"
            onClick={checkVoicing}
            disabled={locked || selectedNotes.length === 0}
          >
            <Check size={16} aria-hidden="true" />
            Check voicing
          </button>
        </div>
      </div>

      {status !== 'idle' && (
        <div
          className={`feedback ${status === 'correct' ? 'is-correct' : 'is-wrong'}`}
          role="status"
          aria-live="polite"
        >
          <div className="feedback-icon" aria-hidden="true">
            {status === 'correct' ? <Check size={20} /> : <X size={20} />}
          </div>
          <div className="feedback-copy">
            <p className="feedback-title">
              {status === 'correct' ? 'Correct.' : 'Not quite.'}
            </p>
            <p className="feedback-text">
              {status === 'correct'
                ? `Playable ${question.chordSymbol} voicing.`
                : `This voicing does not pass the checks for ${question.chordSymbol} yet.`}
            </p>
            {feedback && feedback.length > 0 && (
              <ul className="voicing-issues">
                {feedback.map((issue, index) => (
                  <li key={`${issue}-${index}`}>{issue}</li>
                ))}
              </ul>
            )}
          </div>
          <button type="button" className="next-button" onClick={onNext}>
            Next question
            <ArrowRight size={16} aria-hidden="true" />
            <kbd>Enter</kbd>
          </button>
        </div>
      )}
    </div>
  );
}
