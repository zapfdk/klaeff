import { GUITAR_STRINGS, displayNoteName } from '../music/theory';
import { fretboardShapeForNotes } from '../music/fretboardDisplay';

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
  return ((OPEN_WEIGHT + fret) / TOTAL_WEIGHT) * 100;
}

interface QuestionFretboardProps {
  notes: { midi: number }[];
  germanNoteNames?: boolean;
}

// A read-only fretboard that shows the question notes as dots. The dots have no
// note names: the learner reads the interval or chord from their positions.
export function QuestionFretboard({ notes, germanNoteNames = false }: QuestionFretboardProps) {
  const dots = fretboardShapeForNotes(notes.map((note) => note.midi));
  const frets = Array.from({ length: FRET_COUNT + 1 }, (_, index) => index);
  const dotAt = new Map<string, number>();
  dots.forEach((dot) => {
    const key = `${dot.stringIndex}-${dot.fret}`;
    dotAt.set(key, (dotAt.get(key) ?? 0) + 1);
  });
  const positions = dots
    .map((dot) => {
      const stringName = displayNoteName(GUITAR_STRINGS[dot.stringIndex].name, germanNoteNames);
      return `string ${stringName}, ${dot.fret === 0 ? 'open string' : `fret ${dot.fret}`}`;
    })
    .join('; ');
  const ariaLabel =
    dots.length > 0
      ? `Guitar fretboard with ${dots.length} marked note${dots.length === 1 ? '' : 's'}: ${positions}.`
      : 'Guitar fretboard with no marked notes.';

  return (
    <div
      className="question-fretboard fretboard-scroll"
      role="img"
      aria-label={ariaLabel}
    >
      <div
        className="fretboard voicing-fretboard question-fretboard-board"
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
              <span key={index}>{displayNoteName(string.name, germanNoteNames)}</span>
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
              {GUITAR_STRINGS.map((_, stringIndex) => (
                <div
                  className="fret-row"
                  key={stringIndex}
                  style={{ gridTemplateColumns: GRID_COLUMNS }}
                >
                  {frets.map((fret) => {
                    const marked = dotAt.has(`${stringIndex}-${fret}`);
                    return (
                      <div
                        key={fret}
                        className={`fret-cell question-fret-cell ${marked ? 'is-marked' : ''}`}
                      >
                        {marked && <span className="question-fret-dot" aria-hidden="true" />}
                      </div>
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
