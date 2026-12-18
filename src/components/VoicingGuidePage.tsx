import { Guitar } from 'lucide-react';
import {
  GUITAR_CHORD_DEFS,
  GUITAR_ROOTS,
  GUITAR_STYLES,
  evaluateGuitarVoicing,
  guitarChordSymbol,
  type GuitarVoicingNote,
} from '../music/guitar';
import {
  DEFAULT_CHORD_SYMBOL_STYLE,
  GUITAR_STRINGS,
  displayNoteName,
  type GuitarStyle,
} from '../music/theory';

interface GuideExample {
  rootName: string;
  chordId: string;
  voicing: GuitarVoicingNote[];
}

const GUIDE_SECTIONS: { style: GuitarStyle; examples: GuideExample[] }[] = [
  {
    style: 'shell',
    examples: [
      {
        rootName: 'C',
        chordId: 'maj7',
        voicing: [
          { stringIndex: 4, fret: 3 },
          { stringIndex: 3, fret: 2 },
          { stringIndex: 2, fret: 4 },
        ],
      },
      {
        rootName: 'G',
        chordId: 'dom7',
        voicing: [
          { stringIndex: 5, fret: 3 },
          { stringIndex: 3, fret: 3 },
          { stringIndex: 2, fret: 4 },
        ],
      },
    ],
  },
  {
    style: 'drop2',
    examples: [
      {
        rootName: 'C',
        chordId: 'maj7',
        voicing: [
          { stringIndex: 3, fret: 5 },
          { stringIndex: 2, fret: 5 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 7 },
        ],
      },
      {
        rootName: 'D',
        chordId: 'min7',
        voicing: [
          { stringIndex: 3, fret: 0 },
          { stringIndex: 2, fret: 2 },
          { stringIndex: 1, fret: 1 },
          { stringIndex: 0, fret: 1 },
        ],
      },
    ],
  },
  {
    style: 'drop3',
    examples: [
      {
        rootName: 'C',
        chordId: 'maj7',
        voicing: [
          { stringIndex: 4, fret: 3 },
          { stringIndex: 2, fret: 4 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 3 },
        ],
      },
      {
        rootName: 'G',
        chordId: 'dom7',
        voicing: [
          { stringIndex: 5, fret: 3 },
          { stringIndex: 3, fret: 3 },
          { stringIndex: 2, fret: 4 },
          { stringIndex: 1, fret: 3 },
        ],
      },
    ],
  },
  {
    style: 'close',
    examples: [
      {
        rootName: 'F',
        chordId: 'maj7',
        voicing: [
          { stringIndex: 3, fret: 3 },
          { stringIndex: 2, fret: 2 },
          { stringIndex: 1, fret: 1 },
          { stringIndex: 0, fret: 0 },
        ],
      },
      {
        rootName: 'C',
        chordId: 'maj7',
        voicing: [
          { stringIndex: 3, fret: 10 },
          { stringIndex: 2, fret: 9 },
          { stringIndex: 1, fret: 8 },
          { stringIndex: 0, fret: 7 },
        ],
      },
    ],
  },
  {
    style: 'triad',
    examples: [
      {
        rootName: 'C',
        chordId: 'major',
        voicing: [
          { stringIndex: 2, fret: 5 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 3 },
        ],
      },
      {
        rootName: 'A',
        chordId: 'minor',
        voicing: [
          { stringIndex: 2, fret: 2 },
          { stringIndex: 1, fret: 1 },
          { stringIndex: 0, fret: 0 },
        ],
      },
    ],
  },
];

const ROLE_SHORT: Record<string, string> = {
  root: 'R',
  third: '3',
  fifth: '5',
  seventh: '7',
};

const ROLE_LONG: Record<string, string> = {
  root: 'Root',
  third: 'Third',
  fifth: 'Fifth',
  seventh: 'Seventh',
};

interface VoicingGuidePageProps {
  germanNoteNames: boolean;
}

function fretWindow(voicing: GuitarVoicingNote[]): number[] {
  const frets = voicing.map((note) => note.fret);
  const maxFret = Math.max(...frets);
  const fretted = frets.filter((fret) => fret > 0);
  if (maxFret <= 5) return [0, 1, 2, 3, 4, 5];
  const minFretted = Math.min(...fretted);
  const start = Math.max(1, minFretted - 1);
  if (frets.includes(0)) {
    return [0, start, start + 1, start + 2, start + 3];
  }
  return Array.from({ length: 5 }, (_, index) => start + index);
}

function GuideDiagram({
  example,
  style,
  germanNoteNames,
}: {
  example: GuideExample;
  style: GuitarStyle;
  germanNoteNames: boolean;
}) {
  const root = GUITAR_ROOTS.find((item) => item.name === example.rootName)!;
  const chord = GUITAR_CHORD_DEFS.find((item) => item.id === example.chordId)!;
  const symbol = guitarChordSymbol(
    root,
    chord,
    DEFAULT_CHORD_SYMBOL_STYLE,
    germanNoteNames,
  );
  const result = evaluateGuitarVoicing(
    root,
    chord,
    example.voicing,
    DEFAULT_CHORD_SYMBOL_STYLE,
    germanNoteNames,
    style,
  );
  const frets = fretWindow(example.voicing);
  const noteAt = new Map<string, (typeof result.notes)[number]>();
  for (const note of result.notes) {
    noteAt.set(`${note.stringIndex}-${note.fret}`, note);
  }
  const gridColumns = `0.8fr repeat(${frets.length}, 1fr)`;

  return (
    <figure className="guide-diagram">
      <figcaption className="guide-diagram-head">
        <strong>{symbol}</strong>
        <span>{chord.name}</span>
      </figcaption>
      <div
        className="guide-board"
        role="img"
        aria-label={`${symbol} in ${GUITAR_STYLES.find((item) => item.id === style)?.label ?? ''} style: ${result.notes
          .map((note) => `${ROLE_LONG[note.role ?? ''] ?? ''} ${note.display}`)
          .join(', ')}`}
      >
        <div className="guide-board-row guide-board-head" style={{ gridTemplateColumns: gridColumns }}>
          <span />
          {frets.map((fret) => (
            <span key={`fret-${fret}`}>{fret === 0 ? 'open' : fret}</span>
          ))}
        </div>
        {GUITAR_STRINGS.map((string, stringIndex) => (
          <div
            className="guide-board-row"
            key={stringIndex}
            style={{ gridTemplateColumns: gridColumns }}
          >
            <span className="guide-string-name">{displayNoteName(string.name, germanNoteNames)}</span>
            {frets.map((fret) => {
              const note = noteAt.get(`${stringIndex}-${fret}`);
              return (
                <span key={fret} className={`guide-cell ${note ? 'has-note' : ''}`}>
                  {note && (
                    <span
                      className={`guide-note role-${note.role ?? 'color'}`}
                      title={`${note.noteName} · ${ROLE_LONG[note.role ?? ''] ?? ''}`}
                    >
                      {ROLE_SHORT[note.role ?? ''] ?? ''}
                    </span>
                  )}
                </span>
              );
            })}
          </div>
        ))}
      </div>
      <div className="guide-note-list">
        {result.notes.map((note, index) => (
          <span key={`${note.stringIndex}-${note.fret}-${index}`}>
            <b className={`role-text role-${note.role ?? 'color'}`}>
              {ROLE_SHORT[note.role ?? ''] ?? ''}
            </b>{' '}
            {note.noteName}
          </span>
        ))}
      </div>
    </figure>
  );
}

export function VoicingGuidePage({ germanNoteNames }: VoicingGuidePageProps) {
  return (
    <div className="voicing-guide-page">
      <div className="guide-legend" aria-label="Chord tone marks">
        {(['root', 'third', 'fifth', 'seventh'] as const).map((role) => (
          <span key={role} className="guide-legend-item">
            <b className={`guide-note role-${role}`}>{ROLE_SHORT[role]}</b>
            {ROLE_LONG[role]}
          </span>
        ))}
      </div>

      {GUIDE_SECTIONS.map((section, index) => {
        const style = GUITAR_STYLES.find((item) => item.id === section.style);
        if (!style) return null;
        return (
          <section className="schedule-card guide-style-card" key={section.style}>
            <div className="schedule-card-head">
              <div>
                <p className="schedule-eyebrow">Style {index + 1}</p>
                <h2>{style.label}</h2>
              </div>
              <Guitar size={20} aria-hidden="true" />
            </div>
            <p className="schedule-help">{style.description}</p>
            <p className="guide-rule">
              <strong>Rule:</strong> {style.rule}
            </p>
            <p className="guide-chord-types">{style.chordTypes}</p>
            <div className="guide-examples">
              {section.examples.map((example) => (
                <GuideDiagram
                  key={`${example.rootName}-${example.chordId}`}
                  example={example}
                  style={section.style}
                  germanNoteNames={germanNoteNames}
                />
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
