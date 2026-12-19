import {
  ALL_KEYS,
  CLEFS,
  CLEF_IDS,
  INTERVALS,
  KEYS,
  LETTERS,
  LETTER_INDEX,
  DEFAULT_CHORD_SYMBOL_STYLE,
  MAX_LEDGER_LINES,
  MINOR_KEYS,
  PRESETS,
  accidentalSymbol,
  displayKeyName,
  enharmonicRootName,
  displayKeySignature,
  displayNoteName,
  GERMAN_ROOT_WORDS,
  germanNoteRoot,
  getKey,
  guitarPlayableMidis,
  keysForFlavor,
  ledgerRange,
  makeNote,
  notesInKey,
  normalizeIntervals,
  semitonesLabel,
  transposeByInterval,
  type AnswerDirection,
  type CategoryId,
  type ChordSymbolStyle,
  type ClefId,
  type GuitarComplexity,
  type GuitarStyle,
  type IntervalDef,
  type IntervalId,
  type KeyDef,
  type KeyFlavor,
  type Letter,
  type Note,
  type RhythmLevel,
  type RhythmMeasures,
  type RhythmMeter,
  type Settings,
} from './theory';
import { formatChordSuffix, type ChordSuffixId } from './chordSymbols';
import {
  GUITAR_CHORD_DEFS,
  GUITAR_COMPLEXITY_LABELS,
  GUITAR_ROOTS,
  GUITAR_STYLE_LABELS,
  pickGuitarQuestion,
  type GuitarChordDef,
  type GuitarRoot,
} from './guitar';

export interface Choice {
  id: string;
  label: string;
  short?: string;
  hint?: string;
}

export interface NoteValueDef {
  id: string;
  name: string;
  shortName: string;
  beats: number;
  duration: string;
  rest?: boolean;
  triplet?: boolean;
  tied?: boolean;
}

export interface BaseQuestionData {
  id: number;
  category: CategoryId;
  clef: ClefId;
  key: KeyDef;
  correctId: string;
  // Other answer ids that are also correct, such as an enharmonic chord name.
  validIds?: string[];
  options: Choice[];
  feedbackText: string;
  metaLine: string;
  directionLabel: string;
  staffHint: string;
  staffAria: string;
  // When true, the learner reads German note names: B natural is H and B♭ is B.
  germanNoteNames?: boolean;
}

export interface IntervalQuestion extends BaseQuestionData {
  category: 'intervals';
  interval: IntervalDef;
  direction: AnswerDirection;
  lower: Note;
  upper: Note;
  notes: [Note, Note];
}

export interface NoteQuestion extends BaseQuestionData {
  category: 'note-reading';
  note: Note;
}

export interface ChordQuestion extends BaseQuestionData {
  category: 'chords';
  notes: Note[];
  kind: ChordKind;
  degree: number;
  nonDiatonic: boolean;
}

export interface GuitarVoicingQuestion extends BaseQuestionData {
  category: 'guitar-voicings';
  root: GuitarRoot;
  chord: GuitarChordDef;
  chordSymbol: string;
  complexity: GuitarComplexity;
  style: GuitarStyle;
}

export interface RhythmStep {
  valueId: string;
  name: string;
  shortName: string;
  duration: string;
  beats: number;
  onset: number;
  rest?: boolean;
  triplet?: boolean;
  tied?: boolean;
  vexKey?: string;
  midi?: number;
}

export interface RhythmQuestion extends BaseQuestionData {
  category: 'rhythm';
  steps: RhythmStep[];
  beatsPerBar: number;
  measures?: RhythmMeasures;
  level: RhythmLevel;
  grooveName?: string;
}

export interface KeySignatureQuestion extends BaseQuestionData {
  category: 'key-signatures';
}

export type Question =
  | IntervalQuestion
  | NoteQuestion
  | ChordQuestion
  | GuitarVoicingQuestion
  | RhythmQuestion
  | KeySignatureQuestion;

export interface CategoryInfo {
  id: CategoryId;
  label: string;
  title: string;
  intro: string;
  eyebrow: string;
  heading: string;
  tip: string;
}

export const CATEGORIES: CategoryInfo[] = [
  {
    id: 'intervals',
    label: 'Intervals',
    title: 'Interval recognition',
    intro: 'Read the two notes on the staff, then choose the interval between them.',
    eyebrow: 'Interval',
    heading: 'Name that interval',
    tip: 'Find the lower note first. Then count the steps up to the upper note.',
  },
  {
    id: 'note-reading',
    label: 'Note reading',
    title: 'Note reading',
    intro: 'Read the note on the staff, including any sharp or flat sign, then choose its name.',
    eyebrow: 'Note',
    heading: 'Name that note',
    tip: 'Use the clef and the key signature first. Then find the line or space of the note.',
  },
  {
    id: 'chords',
    label: 'Chords',
    title: 'Chord recognition',
    intro: 'Read the three notes on the staff, then choose the type of triad.',
    eyebrow: 'Chord',
    heading: 'Name that chord',
    tip: 'Check the third first: major or minor. Then check the fifth and, for seventh chords, the seventh.',
  },
  {
    id: 'guitar-voicings',
    label: 'Guitar voicings',
    title: 'Guitar voicings',
    intro: 'Read the chord symbol, then build a playable voicing on the guitar fretboard.',
    eyebrow: 'Voicing',
    heading: 'Build that chord',
    tip: 'Start from the root on a low string. Then add the 3rd and the color tones on nearby strings.',
  },
  {
    id: 'rhythm',
    label: 'Rhythm',
    title: 'Rhythm trainer',
    intro: 'Read the rhythm, listen to the metronome, and tap each note on the beat.',
    eyebrow: 'Rhythm',
    heading: 'Tap the rhythm',
    tip: 'Count the beats in your head. Tap each note exactly on its beat.',
  },
  {
    id: 'key-signatures',
    label: 'Key signatures',
    title: 'Key signatures',
    intro: 'Read the key signature on the staff, then choose the key.',
    eyebrow: 'Key signature',
    heading: 'Name the key',
    tip: 'For sharps, go up one semitone from the last sharp. For flats, the second to last flat names the key.',
  },
];

export function categoryInfo(id: CategoryId): CategoryInfo {
  return CATEGORIES.find((item) => item.id === id) ?? CATEGORIES[0];
}

export function hasAudio(question: Question): boolean {
  return question.category !== 'key-signatures' && question.category !== 'guitar-voicings';
}

export const NOTE_VALUES: NoteValueDef[] = [
  { id: 'whole', name: 'Whole note', shortName: 'whole', beats: 4, duration: 'w' },
  { id: 'dotted-half', name: 'Dotted half note', shortName: 'dotted half', beats: 3, duration: 'hd' },
  { id: 'half', name: 'Half note', shortName: 'half', beats: 2, duration: 'h' },
  { id: 'dotted-quarter', name: 'Dotted quarter note', shortName: 'dotted quarter', beats: 1.5, duration: 'qd' },
  { id: 'quarter', name: 'Quarter note', shortName: 'quarter', beats: 1, duration: 'q' },
  { id: 'dotted-eighth', name: 'Dotted eighth note', shortName: 'dotted eighth', beats: 0.75, duration: '8d' },
  { id: 'eighth', name: 'Eighth note', shortName: 'eighth', beats: 0.5, duration: '8' },
  { id: 'sixteenth', name: 'Sixteenth note', shortName: 'sixteenth', beats: 0.25, duration: '16' },
];

export const SPECIAL_RHYTHM_VALUES: NoteValueDef[] = [
  { id: 'rest-half', name: 'Half rest', shortName: 'half rest', beats: 2, duration: 'hr', rest: true },
  { id: 'rest-quarter', name: 'Quarter rest', shortName: 'quarter rest', beats: 1, duration: 'qr', rest: true },
  { id: 'rest-eighth', name: 'Eighth rest', shortName: 'eighth rest', beats: 0.5, duration: '8r', rest: true },
  { id: 'rest-sixteenth', name: 'Sixteenth rest', shortName: 'sixteenth rest', beats: 0.25, duration: '16r', rest: true },
  { id: 'triplet-eighth', name: 'Triplet eighth note', shortName: 'triplet eighth', beats: 1 / 3, duration: '8', triplet: true },
];

// Resolve a pattern token. A leading ~ marks a note tied from the previous note.
export function rhythmValueDef(token: string): NoteValueDef {
  const tied = token.startsWith('~');
  const baseId = tied ? token.slice(1) : token;
  const base =
    NOTE_VALUES.find((value) => value.id === baseId) ??
    SPECIAL_RHYTHM_VALUES.find((value) => value.id === baseId);
  if (!base) throw new Error(`Unknown rhythm token: ${token}`);
  if (!tied) return base;
  return {
    ...base,
    id: token,
    name: `Tied ${base.name.toLowerCase()}`,
    shortName: `tied ${base.shortName}`,
    tied: true,
  };
}

export interface RhythmLevelDef {
  id: RhythmLevel;
  description: string;
  allowedValues: string[];
  meters: number[];
  minNotes: number;
  maxNotes: number;
}

export const RHYTHM_LEVELS: RhythmLevelDef[] = [
  {
    id: 1,
    description: 'Quarter and half notes',
    allowedValues: ['half', 'quarter'],
    meters: [2, 3, 4],
    minNotes: 1,
    maxNotes: 4,
  },
  {
    id: 2,
    description: 'Add eighth notes',
    allowedValues: ['half', 'quarter', 'eighth'],
    meters: [3, 4],
    minNotes: 2,
    maxNotes: 7,
  },
  {
    id: 3,
    description: 'Add dotted notes',
    allowedValues: ['dotted-half', 'half', 'dotted-quarter', 'quarter', 'eighth'],
    meters: [3, 4],
    minNotes: 1,
    maxNotes: 6,
  },
  {
    id: 4,
    description: 'Add sixteenth notes',
    allowedValues: ['half', 'quarter', 'eighth', 'sixteenth'],
    meters: [4],
    minNotes: 2,
    maxNotes: 10,
  },
  {
    id: 5,
    description: 'Add triplets',
    allowedValues: ['half', 'quarter', 'triplet-eighth'],
    meters: [2, 3, 4],
    minNotes: 2,
    maxNotes: 9,
  },
  {
    id: 6,
    description: 'Add rests',
    allowedValues: ['half', 'quarter', 'eighth', 'rest-half', 'rest-quarter', 'rest-eighth'],
    meters: [2, 3, 4],
    minNotes: 2,
    maxNotes: 8,
  },
  {
    id: 7,
    description: 'Add ties and mixed rhythms',
    allowedValues: [
      'half',
      'dotted-quarter',
      'quarter',
      'eighth',
      'sixteenth',
      'triplet-eighth',
      'rest-quarter',
      'rest-eighth',
      '~quarter',
      '~eighth',
    ],
    meters: [2, 3, 4],
    minNotes: 2,
    maxNotes: 10,
  },
  {
    id: 8,
    description: 'Named grooves and claves',
    allowedValues: [
      'whole',
      'dotted-half',
      'half',
      'dotted-quarter',
      'quarter',
      'dotted-eighth',
      'eighth',
      'sixteenth',
      'rest-half',
      'rest-quarter',
      'rest-eighth',
      'rest-sixteenth',
      'triplet-eighth',
      '~quarter',
      '~eighth',
      '~sixteenth',
    ],
    meters: [2, 3, 4],
    minNotes: 1,
    maxNotes: 20,
  },
];

export const RHYTHM_TEMPOS: { bpm: number; label: string }[] = [
  { bpm: 50, label: 'Very slow' },
  { bpm: 60, label: 'Slow' },
  { bpm: 80, label: 'Medium' },
  { bpm: 100, label: 'Fast' },
  { bpm: 120, label: 'Very fast' },
];

export const RHYTHM_METERS: { id: RhythmMeter; label: string }[] = [
  { id: 'auto', label: 'Auto' },
  { id: 2, label: '2/4' },
  { id: 3, label: '3/4' },
  { id: 4, label: '4/4' },
];

export const RHYTHM_MEASURES: { id: RhythmMeasures; label: string }[] = [
  { id: 1, label: '1 bar' },
  { id: 2, label: '2 bars' },
  { id: 4, label: '4 bars' },
];

// How far a tap may fall from the written onset and still count as in time.
// Tapping on a phone has some natural delay, so the window is generous.
export const RHYTHM_TOLERANCE_BEATS = 0.35;
// The swung off-beat eighth needs a tighter window, or a straight tap would pass.
export const RHYTHM_SWING_TOLERANCE_BEATS = 0.15;

export type ChordQuality =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'dom7'
  | 'maj7'
  | 'min7'
  | 'halfdim7'
  | 'dim7';
export type ChordKind = 'triad' | 'seventh';

// label is the full name for explanations; symbol is the suffix used in chord
// symbols on lead sheets (C, Cm, Caug, Cmaj7, Cm7♭5 and so on).
export const CHORD_TYPES: {
  id: ChordQuality;
  label: string;
  symbol: string;
  kind: ChordKind;
}[] = [
  { id: 'major', label: 'Major triad', symbol: '', kind: 'triad' },
  { id: 'minor', label: 'Minor triad', symbol: 'm', kind: 'triad' },
  { id: 'diminished', label: 'Diminished triad', symbol: 'dim', kind: 'triad' },
  { id: 'augmented', label: 'Augmented triad', symbol: 'aug', kind: 'triad' },
  { id: 'dom7', label: 'Dominant 7th', symbol: '7', kind: 'seventh' },
  { id: 'maj7', label: 'Major 7th', symbol: 'maj7', kind: 'seventh' },
  { id: 'min7', label: 'Minor 7th', symbol: 'm7', kind: 'seventh' },
  { id: 'halfdim7', label: 'Half-diminished 7th', symbol: 'm7♭5', kind: 'seventh' },
  { id: 'dim7', label: 'Diminished 7th', symbol: 'dim7', kind: 'seventh' },
];

// Diatonic triads in a major key: I ii iii IV V vi vii°
const DEGREE_QUALITY: ChordQuality[] = [
  'major',
  'minor',
  'minor',
  'major',
  'major',
  'minor',
  'diminished',
];

// Diatonic triads in a natural minor key: i ii° III iv v VI VII
const DEGREE_QUALITY_MINOR: ChordQuality[] = [
  'minor',
  'diminished',
  'major',
  'minor',
  'minor',
  'major',
  'major',
];

// Diatonic seventh chords in a major key: Imaj7 ii7 iii7 IVmaj7 V7 vi7 viiø7
const DEGREE_SEVENTH_MAJOR: ChordQuality[] = [
  'maj7',
  'min7',
  'min7',
  'maj7',
  'dom7',
  'min7',
  'halfdim7',
];

// Diatonic seventh chords in a natural minor key: i7 iiø7 IIImaj7 iv7 v7 VImaj7 VII7
const DEGREE_SEVENTH_MINOR: ChordQuality[] = [
  'min7',
  'halfdim7',
  'maj7',
  'min7',
  'min7',
  'maj7',
  'dom7',
];

// Chord symbols as typed by the user, for example Dm7, G7, F#dim or maj7.
// The root is optional; when it is present it must match the chord root.
const CHORD_SUFFIXES: Record<string, ChordQuality> = {
  '': 'major',
  maj: 'major',
  M: 'major',
  m: 'minor',
  min: 'minor',
  dim: 'diminished',
  '°': 'diminished',
  o: 'diminished',
  aug: 'augmented',
  '+': 'augmented',
  '7': 'dom7',
  maj7: 'maj7',
  M7: 'maj7',
  'Δ7': 'maj7',
  m7: 'min7',
  min7: 'min7',
  '-': 'minor',
  '−': 'minor',
  '-7': 'min7',
  '−7': 'min7',
  'Δ': 'maj7',
  m7b5: 'halfdim7',
  'ø7': 'halfdim7',
  'ø': 'halfdim7',
  hdim7: 'halfdim7',
  halfdim7: 'halfdim7',
  dim7: 'dim7',
  '°7': 'dim7',
};

function qualityForSuffix(suffix: string): ChordQuality | null {
  if (Object.prototype.hasOwnProperty.call(CHORD_SUFFIXES, suffix)) {
    return CHORD_SUFFIXES[suffix];
  }
  const lower = suffix.toLowerCase();
  if (lower === 'm') return 'minor';
  if (Object.prototype.hasOwnProperty.call(CHORD_SUFFIXES, lower)) {
    const quality = CHORD_SUFFIXES[lower];
    // Lowercase "m7" must stay a minor 7th, not become a major 7th.
    if (lower === 'm7') return 'min7';
    return quality;
  }
  return null;
}

export function parseChordInput(
  input: string,
  germanNoteNames = false,
): { root: string | null; quality: ChordQuality } | null {
  const text = input.trim().replace(/♯/g, '#').replace(/♭/g, 'b');
  if (!text) return null;

  if (germanNoteNames) {
    const lowerText = text.toLowerCase();
    for (const word of GERMAN_ROOT_WORDS) {
      if (!lowerText.startsWith(word)) continue;
      const suffix = text.slice(word.length);
      const quality = qualityForSuffix(suffix);
      if (quality) {
        const root = germanNoteRoot(word);
        if (root) return { root, quality };
      }
      break;
    }
  }

  const rootMatch = /^([a-gA-GhH])([#bs]?)(.*)$/.exec(text);
  if (rootMatch) {
    let letter = rootMatch[1].toUpperCase();
    const accidentalChar = rootMatch[2];
    let accidental = accidentalChar === 'b' ? '♭' : accidentalChar ? '♯' : '';
    if (letter === 'H' && !germanNoteNames) {
      // H is not a root letter in English naming. Let the type parser try it.
    } else {
      if (germanNoteNames) {
        if (letter === 'H') {
          letter = 'B';
          if (accidentalChar === 'b') accidental = '♭';
        } else if (letter === 'B') {
          // German B is B♭. B# (B♭ raised) is B natural.
          accidental = accidentalChar === '#' ? '' : '♭';
        }
      }
      const suffix = rootMatch[3];
      const quality = qualityForSuffix(suffix);
      if (quality) return { root: `${letter}${accidental}`, quality };
    }
  }

  const qualityOnly = qualityForSuffix(text);
  if (qualityOnly) return { root: null, quality: qualityOnly };
  return null;
}

const ROMAN_NUMERALS = ['I', 'ii', 'iii', 'IV', 'V', 'vi', 'vii°'];
const ROMAN_NUMERALS_MINOR = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];

function pick<T>(items: T[]): T {
  return items[Math.floor(Math.random() * items.length)];
}

function withArticle(name: string): string {
  const lower = name.toLowerCase();
  const article = lower === 'unison' ? 'a' : /^[aeiou]/.test(lower) ? 'an' : 'a';
  return `${article} ${lower}`;
}

function rangeFor(clef: ClefId, maxLedgerLines: number): { low: number; high: number } {
  return ledgerRange(clef, maxLedgerLines);
}

function pickKey(settings: Settings, previous: Question | null, flavor: KeyFlavor = 'major'): KeyDef {
  const pool = keysForFlavor(flavor);
  if (settings.keyMode === 'fixed') {
    return pool.find((key) => key.id === settings.fixedKey) ?? pool[0];
  }
  const readable = pool.filter((key) => key.accidentals <= 5);
  const randomPool = readable.length > 0 ? readable : pool;
  let key = pick(randomPool);
  if (previous && randomPool.length > 1) {
    let tries = 0;
    while (key.id === previous.key.id && tries < 10) {
      key = pick(randomPool);
      tries += 1;
    }
  }
  return key;
}

function pickClef(settings: Settings, previous: Question | null): ClefId {
  let clef: ClefId = settings.clef === 'mixed' ? pick(CLEF_IDS) : settings.clef;
  if (settings.clef === 'mixed' && previous && CLEF_IDS.length > 1) {
    let tries = 0;
    while (clef === previous.clef && tries < 10) {
      clef = pick(CLEF_IDS);
      tries += 1;
    }
  }
  return clef;
}

function keyPitchClasses(key: KeyDef): Set<number> {
  return new Set(
    key.degrees.map(
      (degree) =>
        (makeNote(LETTER_INDEX[degree.letter], degree.accidental, 4).midi % 12 + 12) % 12,
    ),
  );
}

function fitsFretboardKey(settings: Settings): boolean {
  return settings.questionView === 'fretboard' && settings.fretboardKeyOnly;
}

function inKeyPitchClasses(key: KeyDef, note: Note): boolean {
  return keyPitchClasses(key).has(((note.midi % 12) + 12) % 12);
}

function lowerNoteCandidates(
  key: KeyDef,
  interval: IntervalDef,
  range: { low: number; high: number },
): Note[] {
  return notesInKey(key, range.low, range.high).filter((lower) => {
    const upper = transposeByInterval(lower, interval);
    return upper !== null && upper.midi >= range.low && upper.midi <= range.high;
  });
}

// Other interval names for the same distance. On the fretboard the note
// spelling is not shown, so these are also valid answers.
const INTERVAL_ENHARMONIC_ALIASES: Record<IntervalId, { short: string; name: string }[]> = {
  P1: [{ short: 'd2', name: 'Diminished 2nd' }],
  m2: [{ short: 'A1', name: 'Augmented unison' }],
  M2: [{ short: 'd3', name: 'Diminished 3rd' }],
  m3: [{ short: 'A2', name: 'Augmented 2nd' }],
  M3: [{ short: 'd4', name: 'Diminished 4th' }],
  P4: [{ short: 'A3', name: 'Augmented 3rd' }],
  TT: [
    { short: 'A4', name: 'Augmented 4th' },
    { short: 'd5', name: 'Diminished 5th' },
  ],
  P5: [{ short: 'd6', name: 'Diminished 6th' }],
  m6: [{ short: 'A5', name: 'Augmented 5th' }],
  M6: [{ short: 'd7', name: 'Diminished 7th' }],
  m7: [{ short: 'A6', name: 'Augmented 6th' }],
  M7: [{ short: 'd8', name: 'Diminished octave' }],
  P8: [{ short: 'A7', name: 'Augmented 7th' }],
};

function intervalEnharmonicOptions(correct: IntervalId): Choice[] {
  const interval = INTERVALS[correct];
  return INTERVAL_ENHARMONIC_ALIASES[correct].map((alias) => ({
    id: `enh:${alias.short}`,
    label: alias.name,
    short: alias.short,
    hint: semitonesLabel(interval.semitones),
  }));
}

// Every interval in the selected pool is an answer choice, ordered from
// unison up to octave so the list reads like an interval chart.
function buildIntervalOptions(correct: IntervalId, pool: IntervalId[]): Choice[] {
  const ids = normalizeIntervals(pool.includes(correct) ? pool : [...pool, correct]);
  return ids.map((id) => ({
    id,
    label: INTERVALS[id].name,
    short: INTERVALS[id].short,
    hint: semitonesLabel(INTERVALS[id].semitones),
  }));
}

function generateIntervalQuestion(
  settings: Settings,
  previous: IntervalQuestion | null,
  id: number,
): IntervalQuestion {
  const pool =
    settings.intervals.length > 0 ? normalizeIntervals(settings.intervals) : [...PRESETS.common];
  const fitToKey = fitsFretboardKey(settings);
  const key = pickKey(fitToKey ? { ...settings, keyMode: 'fixed' } : settings, previous);
  const clef = pickClef(settings, previous);
  const german = settings.germanNoteNames;

  // Prefer intervals that fit the allowed ledger lines for this key and clef.
  // Some extreme keys cannot fit every interval without more ledger lines.
  const safePool = pool.filter(
    (item) =>
      lowerNoteCandidates(key, INTERVALS[item], rangeFor(clef, settings.maxLedgerLines)).length >
      0,
  );
  let usablePool = safePool.length > 0 ? safePool : pool;
  // With fixed key mode in fretboard view, the interval must be made of notes
  // from the key. Drop intervals that have no such place in the current range.
  if (fitToKey) {
    const keyPool = usablePool.filter((item) =>
      lowerNoteCandidates(key, INTERVALS[item], rangeFor(clef, settings.maxLedgerLines)).some(
        (lower) => {
          const upper = transposeByInterval(lower, INTERVALS[item]);
          return upper !== null && inKeyPitchClasses(key, upper);
        },
      ),
    );
    if (keyPool.length > 0) usablePool = keyPool;
  }

  let intervalId = pick(usablePool);
  if (usablePool.length > 1 && previous) {
    let tries = 0;
    while (intervalId === previous.interval.id && tries < 20) {
      intervalId = pick(usablePool);
      tries += 1;
    }
  }

  const direction: AnswerDirection =
    settings.direction === 'mixed' ? pick(['up', 'down'] as const) : settings.direction;

  let candidates = lowerNoteCandidates(
    key,
    INTERVALS[intervalId],
    rangeFor(clef, settings.maxLedgerLines),
  );
  if (fitToKey) {
    const keyCandidates = candidates.filter((lower) => {
      const upper = transposeByInterval(lower, INTERVALS[intervalId]);
      return upper !== null && inKeyPitchClasses(key, upper);
    });
    if (keyCandidates.length > 0) candidates = keyCandidates;
  }
  if (candidates.length === 0) {
    candidates = lowerNoteCandidates(key, INTERVALS[intervalId], rangeFor(clef, MAX_LEDGER_LINES));
  }
  if (candidates.length === 0) candidates = notesInKey(key, 0, 127);

  let lower = pick(candidates);
  if (previous && key.id === previous.key.id && clef === previous.clef && candidates.length > 1) {
    const fresh = candidates.filter((note) => note.display !== previous.lower.display);
    if (fresh.length > 0) lower = pick(fresh);
  }

  let interval: IntervalDef = INTERVALS[intervalId];
  let upper = transposeByInterval(lower, interval);
  let usableCorrect: IntervalId = intervalId;

  if (!upper) {
    // Defensive fallback: a unison always fits.
    interval = INTERVALS.P1;
    usableCorrect = 'P1';
    upper = lower;
  }

  if (german) {
    lower = { ...lower, display: `${displayNoteName(lower.name, true)}${lower.octave}` };
    upper = { ...upper, display: `${displayNoteName(upper.name, true)}${upper.octave}` };
  }

  const keyLabel = displayKeyName(key.name, german);
  const notes: [Note, Note] = direction === 'down' ? [upper, lower] : [lower, upper];
  const movement =
    interval.id === 'P1'
      ? `${lower.display} to ${upper.display}`
      : direction === 'together'
        ? `${lower.display} and ${upper.display} sounded together`
        : direction === 'up'
          ? `${lower.display} up to ${upper.display}`
          : `${upper.display} down to ${lower.display}`;
  const directionLabel =
    interval.id === 'P1'
      ? 'Same pitch'
      : direction === 'together'
        ? 'Together'
        : direction === 'up'
          ? 'Ascending'
          : 'Descending';
  const clefName = CLEFS[clef].name.toLowerCase();
  const enharmonicOptions =
    settings.questionView === 'fretboard' && !settings.fretboardKeyOnly
      ? intervalEnharmonicOptions(usableCorrect)
      : [];

  return {
    id,
    category: 'intervals',
    clef,
    key,
    interval,
    direction,
    lower,
    upper,
    notes,
    correctId: usableCorrect,
    validIds: [usableCorrect, ...enharmonicOptions.map((option) => option.id)],
    options: [...buildIntervalOptions(usableCorrect, usablePool), ...enharmonicOptions],
    feedbackText: `${movement} is ${withArticle(interval.name)} (${semitonesLabel(
      interval.semitones,
    )}).`,
    metaLine: `${keyLabel} · ${CLEFS[clef].name} clef · ${directionLabel}`,
    directionLabel,
    staffHint: 'Read the two notes',
    staffAria:
      direction === 'together'
        ? `Music staff with two notes sounded together in ${clefName} clef, key of ${keyLabel}.`
        : `Music staff with two notes in ${clefName} clef, key of ${keyLabel}.`,
    germanNoteNames: german,
  };
}

function accidentalWord(accidental: number): string {
  if (accidental === 1) return 'sharp';
  if (accidental === -1) return 'flat';
  if (accidental === 2) return 'double sharp';
  if (accidental === -2) return 'double flat';
  return 'natural';
}

// Note reading uses all twelve notes of the octave, spelled to fit the key.
// Sharp keys and C major use sharps; flat keys use flats. In flat keys B natural
// is left out, so the "b" key can start a flat without ambiguity.
type ReadingStep = { letter: Letter; accidental: number };

const SHARP_READING_NOTES: ReadingStep[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'C', accidental: 1 },
  { letter: 'D', accidental: 0 },
  { letter: 'D', accidental: 1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'F', accidental: 1 },
  { letter: 'G', accidental: 0 },
  { letter: 'G', accidental: 1 },
  { letter: 'A', accidental: 0 },
  { letter: 'A', accidental: 1 },
  { letter: 'B', accidental: 0 },
];

const FLAT_READING_NOTES: ReadingStep[] = [
  { letter: 'C', accidental: 0 },
  { letter: 'D', accidental: -1 },
  { letter: 'D', accidental: 0 },
  { letter: 'E', accidental: -1 },
  { letter: 'E', accidental: 0 },
  { letter: 'F', accidental: 0 },
  { letter: 'G', accidental: -1 },
  { letter: 'G', accidental: 0 },
  { letter: 'A', accidental: -1 },
  { letter: 'A', accidental: 0 },
  { letter: 'B', accidental: -1 },
];

function readingStepsForKey(key: KeyDef): ReadingStep[] {
  const hasFlats = key.degrees.some((degree) => degree.accidental < 0);
  return hasFlats ? FLAT_READING_NOTES : SHARP_READING_NOTES;
}

function readingNotes(key: KeyDef, lowMidi: number, highMidi: number): Note[] {
  const steps = readingStepsForKey(key);
  const notes: Note[] = [];
  for (let octave = 1; octave <= 6; octave += 1) {
    for (const step of steps) {
      const note = makeNote(LETTER_INDEX[step.letter], step.accidental, octave);
      if (note.midi >= lowMidi && note.midi <= highMidi) notes.push(note);
    }
  }
  return notes.sort((a, b) => a.midi - b.midi);
}

function generateNoteQuestion(
  settings: Settings,
  previous: NoteQuestion | null,
  id: number,
): NoteQuestion {
  const key = pickKey(settings, previous, settings.keyFlavor);
  const clef = pickClef(settings, previous);
  const german = settings.germanNoteNames;

  const rawCollect = (low: number, high: number) =>
    settings.noteAccidentals ? readingNotes(key, low, high) : notesInKey(key, low, high);
  // Guitar sounds an octave below written pitch, so with exact octave answers the
  // note must have a spot on the fretboard an octave lower than the written note.
  const playable =
    settings.noteInput === 'fretboard' && settings.noteOctave
      ? guitarPlayableMidis(settings.fretboardStart, settings.fretboardEnd)
      : null;
  const collect = (low: number, high: number) => {
    const found = rawCollect(low, high);
    return playable ? found.filter((note) => playable.has(note.midi - 12)) : found;
  };
  let candidates = collect(
    rangeFor(clef, settings.maxLedgerLines).low,
    rangeFor(clef, settings.maxLedgerLines).high,
  );
  if (candidates.length === 0) {
    const wide = rangeFor(clef, MAX_LEDGER_LINES);
    candidates = collect(wide.low, wide.high);
  }
  if (candidates.length === 0) candidates = rawCollect(0, 127);

  let note = pick(candidates);
  if (previous && candidates.length > 1) {
    const fresh = candidates.filter((item) => item.display !== previous.note.display);
    if (fresh.length > 0) note = pick(fresh);
  }

  if (german) {
    note = { ...note, display: `${displayNoteName(note.name, true)}${note.octave}` };
  }

  // Ids stay in the standard spelling. Labels and feedback use the chosen naming.
  const correct = note.name;
  // Every note name used by the exercise is a possible answer, in note order C to B.
  const names = settings.noteAccidentals
    ? readingStepsForKey(key).map((step) => `${step.letter}${accidentalSymbol(step.accidental)}`)
    : LETTERS.map((letter) => `${letter}${accidentalSymbol(key.keyAccidentals[letter])}`);
  const options: Choice[] = names.map((name) => ({
    id: name,
    label: displayNoteName(name, german),
  }));

  const keyLabel = displayKeyName(key.name, german);
  const keyAccidental = key.keyAccidentals[note.letter];
  let feedbackText: string;
  if (note.accidental === keyAccidental) {
    feedbackText =
      keyAccidental === 0
        ? `That note is ${note.display}.`
        : german
          ? `That note is ${note.display}. In ${keyLabel}, ${displayNoteName(
              `${note.letter}${accidentalSymbol(keyAccidental)}`,
              true,
            )} is in the key signature.`
          : `That note is ${note.display}. In ${key.name}, ${note.letter} is ${accidentalWord(
              keyAccidental,
            )}.`;
  } else if (note.accidental === 0) {
    feedbackText = `That note is ${note.display}. The natural sign cancels the ${displayNoteName(
      `${note.letter}${accidentalSymbol(keyAccidental)}`,
      german,
    )} in the key signature.`;
  } else {
    feedbackText = `That note is ${note.display}. The ${accidentalWord(
      note.accidental,
    )} sign ${note.accidental > 0 ? 'raises' : 'lowers'} ${displayNoteName(
      note.letter,
      german,
    )}.`;
  }
  const clefName = CLEFS[clef].name.toLowerCase();

  return {
    id,
    category: 'note-reading',
    clef,
    key,
    note,
    correctId: correct,
    options,
    feedbackText,
    metaLine: `${keyLabel} · ${CLEFS[clef].name} clef`,
    directionLabel: 'Note reading',
    staffHint: 'Read the note',
    staffAria: `Music staff with one note in ${clefName} clef, key of ${keyLabel}.`,
    germanNoteNames: german,
  };
}

function chordFor(
  key: KeyDef,
  degreeIndex: number,
  rootOctave: number,
  kind: ChordKind,
): Note[] {
  const offsets = kind === 'seventh' ? [0, 2, 4, 6] : [0, 2, 4];
  return offsets.map((offset) => {
    const index = degreeIndex + offset;
    const degree = key.degrees[index % 7];
    const octave = rootOctave + Math.floor(index / 7);
    return makeNote(LETTER_INDEX[degree.letter], degree.accidental, octave);
  });
}

type ChordCandidate = { degree: number; notes: Note[]; quality?: ChordQuality };

const CHORD_QUALITIES_BY_KIND: Record<ChordKind, ChordQuality[]> = {
  triad: ['major', 'minor', 'diminished', 'augmented'],
  seventh: ['dom7', 'maj7', 'min7', 'halfdim7', 'dim7'],
};

const CHORD_QUALITY_SEMITONES: Record<ChordQuality, number[]> = {
  major: [0, 4, 7],
  minor: [0, 3, 7],
  diminished: [0, 3, 6],
  augmented: [0, 4, 8],
  dom7: [0, 4, 7, 10],
  maj7: [0, 4, 7, 11],
  min7: [0, 3, 7, 10],
  halfdim7: [0, 3, 6, 10],
  dim7: [0, 3, 6, 9],
};

const NATURAL_PCS_BY_LETTER = [0, 2, 4, 5, 7, 9, 11];

// Spell a chord in stacked thirds from a root letter and pitch class.
// Returns null when a tone would need a double sharp or double flat.
function chordFromRootSpelling(
  rootLetterIndex: number,
  rootPc: number,
  rootOctave: number,
  quality: ChordQuality,
): Note[] | null {
  const semitones = CHORD_QUALITY_SEMITONES[quality];
  const notes: Note[] = [];
  for (let index = 0; index < semitones.length; index += 1) {
    const rawLetter = rootLetterIndex + index * 2;
    const letterIndex = rawLetter % 7;
    const octave = rootOctave + Math.floor(rawLetter / 7);
    const targetPc = ((rootPc + semitones[index]) % 12 + 12) % 12;
    let accidental = targetPc - NATURAL_PCS_BY_LETTER[letterIndex];
    if (accidental > 6) accidental -= 12;
    if (accidental < -6) accidental += 12;
    if (Math.abs(accidental) > 1) return null;
    notes.push(makeNote(letterIndex, accidental, octave));
  }
  return notes;
}

function rootSpellingsForPc(pc: number): { letterIndex: number; accidental: number }[] {
  const spellings: { letterIndex: number; accidental: number }[] = [];
  for (let letterIndex = 0; letterIndex < 7; letterIndex += 1) {
    for (const accidental of [-1, 0, 1]) {
      if (
        ((NATURAL_PCS_BY_LETTER[letterIndex] + accidental + 12) % 12) ===
        ((pc % 12) + 12) % 12
      ) {
        spellings.push({ letterIndex, accidental });
      }
    }
  }
  return spellings;
}

// Chords whose notes all belong to the scale of the key.
function collectDiatonicChords(
  key: KeyDef,
  kind: ChordKind,
  range: { low: number; high: number },
): ChordCandidate[] {
  const found: ChordCandidate[] = [];
  for (let degree = 0; degree < 7; degree += 1) {
    for (let octave = 1; octave <= 6; octave += 1) {
      const notes = chordFor(key, degree, octave, kind);
      if (notes.every((note) => note.midi >= range.low && note.midi <= range.high)) {
        found.push({ degree, notes });
      }
    }
  }
  return found;
}

// Chords that use at least one note outside the scale of the key.
function collectNonDiatonicChords(
  key: KeyDef,
  kind: ChordKind,
  range: { low: number; high: number },
): ChordCandidate[] {
  const keyPcs = new Set(
    key.degrees.map(
      (degree) =>
        (NATURAL_PCS_BY_LETTER[LETTER_INDEX[degree.letter]] + degree.accidental + 12) % 12,
    ),
  );
  const keyHasFlats = key.degrees.some((degree) => degree.accidental < 0);
  const qualities = CHORD_QUALITIES_BY_KIND[kind];
  const best = new Map<string, { score: number; notes: Note[]; quality: ChordQuality }>();

  for (let pc = 0; pc < 12; pc += 1) {
    for (const spelling of rootSpellingsForPc(pc)) {
      for (const quality of qualities) {
        for (let octave = 1; octave <= 6; octave += 1) {
          const notes = chordFromRootSpelling(spelling.letterIndex, pc, octave, quality);
          if (!notes) continue;
          if (!notes.every((note) => note.midi >= range.low && note.midi <= range.high)) {
            continue;
          }
          const pcs = notes.map((note) => ((note.midi % 12) + 12) % 12);
          // Keep only chords that have a note outside the key.
          if (pcs.every((item) => keyPcs.has(item))) continue;

          const cost = notes.reduce((sum, note) => sum + Math.abs(note.accidental), 0);
          const directionPenalty =
            spelling.accidental === 0
              ? 0
              : keyHasFlats
                ? spelling.accidental > 0
                  ? 1
                  : 0
                : spelling.accidental < 0
                  ? 1
                  : 0;
          const rootNaturalPenalty = spelling.accidental === 0 ? 0 : 1;
          const score = cost * 100 + directionPenalty * 10 + rootNaturalPenalty;
          const mapKey = `${pc}-${quality}-${notes[0].midi}`;
          const existing = best.get(mapKey);
          if (!existing || score < existing.score) {
            best.set(mapKey, { score, notes, quality });
          }
        }
      }
    }
  }

  return Array.from(best.values()).map((entry) => ({
    degree: -1,
    notes: entry.notes,
    quality: entry.quality,
  }));
}

function chordCandidateKey(notes: Note[]): string {
  return notes.map((note) => note.vexKey).join('|');
}

function generateChordQuestion(
  settings: Settings,
  previous: ChordQuestion | null,
  id: number,
): ChordQuestion {
  const fitToKey = fitsFretboardKey(settings);
  const key = pickKey(
    fitToKey ? { ...settings, keyMode: 'fixed' } : settings,
    previous,
    settings.keyFlavor,
  );
  const clef = pickClef(settings, previous);
  const kind: ChordKind =
    settings.chordSet === 'triads'
      ? 'triad'
      : settings.chordSet === 'sevenths'
        ? 'seventh'
        : pick(['triad', 'seventh'] as const);

  const narrowRange = rangeFor(clef, settings.maxLedgerLines);
  const wideRange = rangeFor(clef, MAX_LEDGER_LINES);
  let useNonDiatonic =
    !fitToKey &&
    (settings.chordPool === 'non-diatonic' ||
      (settings.chordPool === 'both' &&
        pick(['diatonic', 'non-diatonic'] as const) === 'non-diatonic'));
  const collect = (range: { low: number; high: number }) =>
    useNonDiatonic
      ? collectNonDiatonicChords(key, kind, range)
      : collectDiatonicChords(key, kind, range);

  let candidates = collect(narrowRange);
  if (candidates.length === 0) candidates = collect(wideRange);
  if (candidates.length === 0 && useNonDiatonic) {
    useNonDiatonic = false;
    candidates = collectDiatonicChords(key, kind, narrowRange);
    if (candidates.length === 0) candidates = collectDiatonicChords(key, kind, wideRange);
  }
  if (candidates.length === 0) {
    candidates = [{ degree: 0, notes: chordFor(key, 0, 4, kind) }];
  }

  let chosen = pick(candidates);
  if (previous && candidates.length > 1) {
    const previousKey = chordCandidateKey(previous.notes);
    const fresh = candidates.filter((item) => chordCandidateKey(item.notes) !== previousKey);
    if (fresh.length > 0) chosen = pick(fresh);
  }

  const { degree, notes } = chosen;
  const isNonDiatonic = degree < 0;
  const degreeQualities =
    kind === 'seventh'
      ? key.mode === 'minor'
        ? DEGREE_SEVENTH_MINOR
        : DEGREE_SEVENTH_MAJOR
      : key.mode === 'minor'
        ? DEGREE_QUALITY_MINOR
        : DEGREE_QUALITY;
  const romanNumerals = key.mode === 'minor' ? ROMAN_NUMERALS_MINOR : ROMAN_NUMERALS;
  const quality = chosen.quality ?? degreeQualities[degree];
  const root = notes[0];
  const german = settings.germanNoteNames;
  const style = settings.chordSymbolStyle ?? DEFAULT_CHORD_SYMBOL_STYLE;
  const rootDisplay = displayNoteName(root.name, german);
  const chordSymbol = `${rootDisplay}${formatChordSuffix(quality, style)}`;
  const names = notes.map((note) => displayNoteName(note.name, german)).join('–');
  const keyLabel = displayKeyName(key.name, german);
  const clefName = CLEFS[clef].name.toLowerCase();
  let kindOptions = CHORD_TYPES.filter((type) => type.kind === kind);
  // In fixed key mode, only offer chord types that occur in the key.
  if (fitToKey) {
    const allowed = new Set(degreeQualities);
    const keyOptions = kindOptions.filter((type) => allowed.has(type.id));
    if (keyOptions.length > 0) kindOptions = keyOptions;
  }
  // Keep the chord choices in a fixed order so each answer stays in the same place.
  const options: Choice[] = kindOptions.map((type) => ({
    id: type.id,
    label: `${rootDisplay}${formatChordSuffix(type.id, style)}`,
  }));
  const validIds: string[] = [quality];
  // On the fretboard the note spelling is not shown, so an enharmonic root is
  // also a valid answer. Offer it as one extra choice after the main choices.
  // With fixed key mode, only the spelling that fits the key is valid.
  const altRoot =
    settings.questionView === 'fretboard' && !settings.fretboardKeyOnly
      ? enharmonicRootName(root.name)
      : null;
  if (altRoot) {
    const altLabel = `${displayNoteName(altRoot, german)}${formatChordSuffix(quality, style)}`;
    const altId = `${quality}:enh`;
    if (altLabel !== `${rootDisplay}${formatChordSuffix(quality, style)}`) {
      options.push({ id: altId, label: altLabel });
      validIds.push(altId);
    }
  }

  return {
    id,
    category: 'chords',
    clef,
    key,
    notes,
    kind,
    degree,
    nonDiatonic: isNonDiatonic,
    correctId: quality,
    validIds,
    options,
    feedbackText: isNonDiatonic
      ? `${names} make the chord ${chordSymbol}: a non-diatonic chord in ${keyLabel}.`
      : `${names} make the chord ${chordSymbol}: chord ${
          romanNumerals[degree]
        } in ${keyLabel}.`,
    metaLine: `${keyLabel} · ${CLEFS[clef].name} clef`,
    directionLabel: 'Chord',
    staffHint: 'Read the chord',
    staffAria: `Music staff with a ${
      kind === 'seventh' ? 'four-note' : 'three-note'
    } chord in ${clefName} clef, key of ${keyLabel}.`,
    germanNoteNames: german,
  };
}

const TRIPLET_BEAT = ['triplet-eighth', 'triplet-eighth', 'triplet-eighth'];

const TRIPLET_PATTERNS: Record<number, string[][]> = {
  2: [
    [...TRIPLET_BEAT, 'quarter'],
    ['quarter', ...TRIPLET_BEAT],
    [...TRIPLET_BEAT, ...TRIPLET_BEAT],
  ],
  3: [
    ['half', ...TRIPLET_BEAT],
    ['quarter', ...TRIPLET_BEAT, 'quarter'],
    [...TRIPLET_BEAT, 'quarter', 'quarter'],
    ['quarter', 'quarter', ...TRIPLET_BEAT],
    [...TRIPLET_BEAT, 'half'],
    [...TRIPLET_BEAT, ...TRIPLET_BEAT, 'quarter'],
  ],
  4: [
    ['half', ...TRIPLET_BEAT, 'quarter'],
    ['quarter', ...TRIPLET_BEAT, 'quarter', 'quarter'],
    [...TRIPLET_BEAT, 'quarter', 'quarter', 'quarter'],
    ['quarter', 'quarter', 'quarter', ...TRIPLET_BEAT],
    ['half', 'half'],
    ['quarter', 'quarter', 'half'],
    ['quarter', 'quarter', 'quarter', 'quarter'],
    [...TRIPLET_BEAT, ...TRIPLET_BEAT, 'half'],
    ['quarter', ...TRIPLET_BEAT, ...TRIPLET_BEAT, 'quarter'],
    [...TRIPLET_BEAT, ...TRIPLET_BEAT, 'quarter', 'quarter'],
  ],
};

const REST_PATTERNS: Record<number, string[][]> = {
  2: [
    ['quarter', 'rest-quarter'],
    ['rest-quarter', 'quarter'],
    ['eighth', 'rest-eighth', 'quarter'],
    ['quarter', 'rest-eighth', 'eighth'],
    ['rest-eighth', 'eighth', 'rest-quarter'],
    ['eighth', 'eighth', 'rest-quarter'],
    ['rest-quarter', 'eighth', 'eighth'],
    ['rest-eighth', 'eighth', 'rest-eighth', 'eighth'],
  ],
  3: [
    ['quarter', 'rest-quarter', 'quarter'],
    ['half', 'rest-quarter'],
    ['rest-quarter', 'half'],
    ['quarter', 'rest-half'],
    ['rest-half', 'quarter'],
    ['quarter', 'eighth', 'rest-eighth', 'quarter'],
    ['quarter', 'quarter', 'eighth', 'rest-eighth'],
    ['eighth', 'rest-eighth', 'eighth', 'rest-eighth', 'quarter'],
    ['rest-eighth', 'eighth', 'quarter', 'quarter'],
    ['rest-quarter', 'quarter', 'quarter'],
    ['eighth', 'eighth', 'rest-quarter', 'quarter'],
    ['quarter', 'rest-quarter', 'eighth', 'eighth'],
  ],
  4: [
    ['quarter', 'rest-quarter', 'quarter', 'rest-quarter'],
    ['rest-quarter', 'quarter', 'rest-quarter', 'quarter'],
    ['half', 'rest-half'],
    ['rest-half', 'half'],
    ['quarter', 'eighth', 'rest-eighth', 'quarter', 'quarter'],
    ['eighth', 'rest-eighth', 'quarter', 'half'],
    ['quarter', 'quarter', 'eighth', 'eighth', 'rest-quarter'],
    ['rest-eighth', 'eighth', 'quarter', 'quarter', 'quarter'],
    ['quarter', 'rest-eighth', 'eighth', 'quarter', 'quarter'],
    ['half', 'eighth', 'rest-eighth', 'quarter'],
    ['quarter', 'rest-quarter', 'half'],
    ['rest-quarter', 'half', 'quarter'],
  ],
};

// Tie patterns that already follow the engraving rules in normalizeRhythmTokens:
// every tie is needed to show a beat or the middle of the bar.
const TIE_PATTERNS: Record<number, string[][]> = {
  2: [
    ['eighth', 'eighth', '~eighth', 'eighth'],
    ['eighth', 'eighth', '~quarter'],
    ['sixteenth', 'sixteenth', 'eighth', '~eighth', 'eighth'],
  ],
  3: [
    ['quarter', 'quarter', '~eighth', 'eighth'],
    ['eighth', 'eighth', '~quarter', 'quarter'],
    ['eighth', 'eighth', '~eighth', 'eighth', 'quarter'],
    ['quarter', 'eighth', 'eighth', '~quarter'],
  ],
  4: [
    ['quarter', 'quarter', '~eighth', 'eighth', 'quarter'],
    ['eighth', 'eighth', '~quarter', 'quarter', 'quarter'],
    ['quarter', 'quarter', 'eighth', 'eighth', '~quarter'],
    ['eighth', 'eighth', '~eighth', 'eighth', 'quarter', 'quarter'],
    ['eighth', 'eighth', '~eighth', 'eighth', 'half'],
    ['dotted-quarter', 'eighth', '~eighth', 'eighth', 'quarter'],
    ['quarter', ...TRIPLET_BEAT, 'eighth', 'rest-eighth', 'quarter'],
    ['eighth', 'rest-eighth', ...TRIPLET_BEAT, 'quarter', 'quarter'],
  ],
};

export const RHYTHM_FEATURE_PATTERNS: Record<
  'triplets' | 'rests' | 'ties',
  Record<number, string[][]>
> = {
  triplets: TRIPLET_PATTERNS,
  rests: REST_PATTERNS,
  ties: TIE_PATTERNS,
};

export interface RhythmGroove {
  id: string;
  name: string;
  meter: number;
  bars: string[][];
  description: string;
}

// Named grooves and claves that learners meet in real music. Some claves need
// two bars (the 3-side and the 2-side), so each groove stores its bars separately.
export const RHYTHM_GROOVES: RhythmGroove[] = [
  {
    id: 'charleston',
    name: 'Charleston',
    meter: 4,
    bars: [['dotted-quarter', 'eighth', 'rest-half']],
    description: "Hits on beat 1 and the 'and' of 2, then a half rest.",
  },
  {
    id: 'tresillo-4',
    name: 'Tresillo',
    meter: 4,
    bars: [['dotted-quarter', 'dotted-quarter', 'quarter']],
    description: '3+3+2: hits on 1, 2& and 4.',
  },
  {
    id: 'bossa-nova',
    name: 'Bossa nova',
    meter: 4,
    bars: [['dotted-quarter', 'eighth', 'quarter', 'quarter']],
    description: 'Thumb on 1 and 3, fingers on 1, 2& and 4.',
  },
  {
    id: 'dembow',
    name: 'Dembow (reggaeton)',
    meter: 4,
    bars: [
      [
        'rest-eighth',
        'rest-sixteenth',
        'dotted-eighth',
        'quarter',
        'rest-sixteenth',
        'dotted-eighth',
        'eighth',
      ],
    ],
    description: 'Snare on 1a, 2&, 3a and 4&: the reggaeton dembow.',
  },
  {
    id: 'four-on-the-floor',
    name: 'Four-on-the-floor',
    meter: 4,
    bars: [['quarter', 'quarter', 'quarter', 'quarter']],
    description: 'A steady quarter-note pulse on every beat.',
  },
  {
    id: 'samba-4',
    name: 'Samba',
    meter: 4,
    bars: [
      [
        'dotted-eighth',
        'sixteenth',
        'dotted-eighth',
        'sixteenth',
        'dotted-eighth',
        'sixteenth',
        'dotted-eighth',
        'sixteenth',
      ],
    ],
    description: 'Surdo pulse on every beat and its last sixteenth.',
  },
  {
    id: 'cinquillo-4',
    name: 'Cinquillo',
    meter: 4,
    bars: [['quarter', 'eighth', 'quarter', 'eighth', 'quarter']],
    description: 'Doubled cinquillo: quarter, eighth, quarter, eighth, quarter.',
  },
  {
    id: 'son-clave-3-2',
    name: 'Son clave 3-2',
    meter: 4,
    bars: [
      ['dotted-quarter', 'dotted-quarter', 'quarter'],
      ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
    ],
    description: '3-side then 2-side: 1, 2&, 4 | 2, 3.',
  },
  {
    id: 'son-clave-2-3',
    name: 'Son clave 2-3',
    meter: 4,
    bars: [
      ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
      ['dotted-quarter', 'dotted-quarter', 'quarter'],
    ],
    description: '2-side then 3-side: 2, 3 | 1, 2&, 4.',
  },
  {
    id: 'rumba-clave-3-2',
    name: 'Rumba clave 3-2',
    meter: 4,
    bars: [
      ['dotted-quarter', 'half', 'eighth'],
      ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
    ],
    description: '3-side with the last hit on 4&, then 2-side: 1, 2&, 4& | 2, 3.',
  },
  {
    id: 'rumba-clave-2-3',
    name: 'Rumba clave 2-3',
    meter: 4,
    bars: [
      ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
      ['dotted-quarter', 'half', 'eighth'],
    ],
    description: '2-side then 3-side: 2, 3 | 1, 2&, 4&.',
  },
  {
    id: 'bossa-clave-3-2',
    name: 'Bossa nova clave 3-2',
    meter: 4,
    bars: [
      ['dotted-quarter', 'dotted-quarter', 'quarter'],
      ['rest-quarter', 'dotted-quarter', 'dotted-quarter'],
    ],
    description: "3-side then 2-side on beat 2 and the 'and' of 3.",
  },
  {
    id: 'bossa-clave-2-3',
    name: 'Bossa nova clave 2-3',
    meter: 4,
    bars: [
      ['rest-quarter', 'dotted-quarter', 'dotted-quarter'],
      ['dotted-quarter', 'dotted-quarter', 'quarter'],
    ],
    description: "2-side on beat 2 and the 'and' of 3, then 3-side.",
  },
  {
    id: 'habanera',
    name: 'Habanera',
    meter: 2,
    bars: [['dotted-eighth', 'sixteenth', 'eighth', 'eighth']],
    description: 'Dotted habanera: long-short, then two eighths.',
  },
  {
    id: 'cinquillo',
    name: 'Cinquillo',
    meter: 2,
    bars: [['eighth', 'sixteenth', 'eighth', 'sixteenth', 'eighth']],
    description: 'Eighth, sixteenth, eighth, sixteenth, eighth.',
  },
  {
    id: 'tresillo-2',
    name: 'Tresillo',
    meter: 2,
    bars: [['dotted-eighth', 'dotted-eighth', 'eighth']],
    description: "3+3+2 in sixteenths: hits on 1, 1a and 2&.",
  },
  {
    id: 'samba-2',
    name: 'Samba',
    meter: 2,
    bars: [['dotted-eighth', 'sixteenth', 'dotted-eighth', 'sixteenth']],
    description: 'Surdo pulse on beat 1, 1a, beat 2 and 2a.',
  },
  {
    id: 'cumbia',
    name: 'Cumbia',
    meter: 2,
    bars: [['eighth', 'sixteenth', 'sixteenth', 'eighth', 'sixteenth', 'sixteenth']],
    description: "Guacharaca 'a caballo': long-short-short on each beat.",
  },
  {
    id: 'gallop',
    name: 'Gallop',
    meter: 2,
    bars: [['eighth', 'sixteenth', 'sixteenth', 'quarter']],
    description: 'Long-short-short on beat 1, then a quarter note.',
  },
  {
    id: 'reverse-gallop',
    name: 'Reverse gallop',
    meter: 2,
    bars: [['sixteenth', 'sixteenth', 'eighth', 'quarter']],
    description: 'Short-short-long on beat 1, then a quarter note.',
  },
  {
    id: 'waltz',
    name: 'Waltz',
    meter: 3,
    bars: [['quarter', 'quarter', 'quarter']],
    description: 'Three even quarter notes: the waltz pulse.',
  },
];

export function getRhythmGroovesForMeter(meter: number): RhythmGroove[] {
  return RHYTHM_GROOVES.filter((groove) => groove.meter === meter);
}

const oneBarGroovePatterns = (meter: number): string[][] =>
  getRhythmGroovesForMeter(meter)
    .filter((groove) => groove.bars.length === 1)
    .map((groove) => [...groove.bars[0]]);

// Curated one-bar rhythms in common meters, grouped by level. These are
// everyday figures that learners meet in real music, not random note strings.
export const RHYTHM_PATTERNS: Record<RhythmLevel, Record<number, string[][]>> = {
  1: {
    2: [['half'], ['quarter', 'quarter']],
    3: [
      ['half', 'quarter'],
      ['quarter', 'half'],
      ['quarter', 'quarter', 'quarter'],
    ],
    4: [
      ['half', 'half'],
      ['half', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'half'],
      ['quarter', 'quarter', 'quarter', 'quarter'],
    ],
  },
  2: {
    3: [
      ['half', 'quarter'],
      ['quarter', 'half'],
      ['quarter', 'quarter', 'quarter'],
      ['eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth'],
    ],
    4: [
      ['half', 'half'],
      ['half', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'half'],
      ['quarter', 'quarter', 'quarter', 'quarter'],
      ['eighth', 'eighth', 'quarter', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'quarter', 'eighth', 'eighth'],
      ['eighth', 'eighth', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth', 'eighth', 'eighth'],
    ],
  },
  3: {
    3: [
      ['dotted-half'],
      ['half', 'quarter'],
      ['quarter', 'half'],
      ['quarter', 'quarter', 'quarter'],
      ['dotted-quarter', 'eighth', 'quarter'],
      ['eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth'],
    ],
    4: [
      ['half', 'half'],
      ['half', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'half'],
      ['quarter', 'quarter', 'quarter', 'quarter'],
      ['dotted-half', 'quarter'],
      ['half', 'dotted-quarter', 'eighth'],
      ['dotted-quarter', 'eighth', 'half'],
      ['dotted-quarter', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'dotted-quarter', 'eighth'],
      ['dotted-quarter', 'eighth', 'dotted-quarter', 'eighth'],
      ['eighth', 'eighth', 'quarter', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'quarter', 'eighth', 'eighth'],
      ['eighth', 'eighth', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'eighth', 'eighth', 'quarter'],
    ],
  },
  4: {
    4: [
      ['quarter', 'quarter', 'quarter', 'quarter'],
      ['half', 'half'],
      ['half', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'half'],
      ['eighth', 'eighth', 'quarter', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'quarter', 'eighth', 'eighth'],
      ['eighth', 'eighth', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'eighth', 'eighth', 'eighth', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'eighth', 'eighth', 'eighth'],
      ['eighth', 'sixteenth', 'sixteenth', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['sixteenth', 'sixteenth', 'eighth', 'eighth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'eighth', 'sixteenth', 'sixteenth', 'eighth', 'eighth', 'quarter'],
      ['eighth', 'eighth', 'quarter', 'eighth', 'sixteenth', 'sixteenth', 'quarter'],
      ['quarter', 'sixteenth', 'sixteenth', 'eighth', 'eighth', 'eighth', 'quarter'],
      ['eighth', 'sixteenth', 'sixteenth', 'eighth', 'sixteenth', 'sixteenth', 'quarter', 'quarter'],
      ['sixteenth', 'sixteenth', 'eighth', 'sixteenth', 'sixteenth', 'eighth', 'quarter', 'quarter'],
      ['quarter', 'quarter', 'eighth', 'sixteenth', 'sixteenth', 'eighth', 'eighth'],
    ],
  },
  5: {
    2: TRIPLET_PATTERNS[2],
    3: TRIPLET_PATTERNS[3],
    4: TRIPLET_PATTERNS[4],
  },
  6: {
    2: REST_PATTERNS[2],
    3: REST_PATTERNS[3],
    4: REST_PATTERNS[4],
  },
  7: {
    2: TIE_PATTERNS[2],
    3: TIE_PATTERNS[3],
    4: TIE_PATTERNS[4],
  },
  8: {
    2: oneBarGroovePatterns(2),
    3: oneBarGroovePatterns(3),
    4: oneBarGroovePatterns(4),
  },
};

export interface RhythmFeatureOptions {
  triplets?: boolean;
  rests?: boolean;
  ties?: boolean;
}

export function getAvailableRhythmPatterns(
  level: RhythmLevel,
  meter: number,
  features: RhythmFeatureOptions = {},
): string[][] {
  const base = RHYTHM_PATTERNS[level]?.[meter] ?? [];
  const extras: string[][] = [];
  if (features.triplets) extras.push(...(TRIPLET_PATTERNS[meter] ?? []));
  if (features.rests) extras.push(...(REST_PATTERNS[meter] ?? []));
  if (features.ties) extras.push(...(TIE_PATTERNS[meter] ?? []));
  const seen = new Set<string>();
  return [...base, ...extras].filter((pattern) => {
    const signature = pattern.join(' ');
    if (seen.has(signature)) return false;
    seen.add(signature);
    return true;
  });
}

function composeRandomBar(
  beatsPerBar: number,
  level: RhythmLevel,
  features: RhythmFeatureOptions = {},
): string[] {
  const allowDotted = level === 3 || level === 8;
  const allowEighth = level >= 2;
  const allowSixteenth = level === 4 || level === 8;
  const allowTriplets = level === 5 || level === 7 || level === 8 || Boolean(features.triplets);
  const allowRests = level === 6 || level === 7 || level === 8 || Boolean(features.rests);
  const allowTies = level === 7 || level === 8 || Boolean(features.ties);

  for (let attempt = 0; attempt < 200; attempt += 1) {
    const notes: string[] = [];
    let ok = true;
    let beat = 0;

    while (beat < beatsPerBar) {
      const remaining = beatsPerBar - beat;
      const options: string[][] = [['quarter']];

      const halfBeats = beatsPerBar === 2 ? [0] : beatsPerBar === 3 ? [0, 1] : [0, 2];
      if (remaining >= 2 && halfBeats.includes(beat)) {
        options.push(['half']);
      }

      if (allowDotted) {
        if (beat === 0 && remaining >= 3) options.push(['dotted-half']);
        if (beat % 2 === 0 && remaining >= 2) {
          options.push(['dotted-quarter', 'eighth']);
        }
      }

      if (allowEighth) {
        options.push(['eighth', 'eighth']);
      }
      if (allowSixteenth) {
        options.push(['eighth', 'sixteenth', 'sixteenth']);
        options.push(['sixteenth', 'sixteenth', 'eighth']);
        options.push(['sixteenth', 'sixteenth', 'sixteenth', 'sixteenth']);
      }
      if (allowTriplets) {
        options.push([...TRIPLET_BEAT]);
      }
      if (allowRests) {
        options.push(['rest-quarter']);
        options.push(['eighth', 'rest-eighth']);
        options.push(['rest-eighth', 'eighth']);
        if (remaining >= 2) options.push(['rest-half']);
      }

      const figure = pick(options);
      const length = figure.reduce((sum, token) => sum + rhythmValueDef(token).beats, 0);
      if (beat + length > beatsPerBar + 0.001) {
        ok = false;
        break;
      }
      notes.push(...figure);
      beat = Math.round((beat + length) * 1000) / 1000;
    }

    if (!ok) continue;
    if (!notes.some((token) => !token.startsWith('rest'))) continue;
    if (allowTies) {
      for (let index = 0; index < notes.length - 1; index += 1) {
        const current = notes[index];
        const next = notes[index + 1];
        if (
          !current.startsWith('~') &&
          !current.startsWith('rest') &&
          !current.startsWith('triplet') &&
          !next.startsWith('~') &&
          !next.startsWith('rest') &&
          !next.startsWith('triplet') &&
          Math.random() < 0.25
        ) {
          notes[index + 1] = `~${next}`;
          index += 1;
        }
      }
    }
    return notes;
  }

  return Array.from({ length: beatsPerBar }, () => 'quarter');
}

function composeBar(
  beatsPerBar: number,
  level: RhythmLevel,
  patterns: string[][],
  features: RhythmFeatureOptions,
  avoid?: string[],
): string[] {
  // Mix familiar figures with free random bars so the player meets both.
  if (Math.random() < 0.5) return composeRandomBar(beatsPerBar, level, features);

  if (patterns.length === 0) return composeRandomBar(beatsPerBar, level, features);
  let pattern = pick(patterns);
  if (avoid && patterns.length > 1 && pattern.join(' ') === avoid.join(' ')) {
    const fresh = patterns.filter((item) => item.join(' ') !== avoid.join(' '));
    if (fresh.length > 0) pattern = pick(fresh);
  }
  return [...pattern];
}

export function rhythmStepsFromTokens(tokens: string[]): RhythmStep[] {
  // All supported values are multiples of 1/12 beat (sixteenths and triplets),
  // so count in twelfths to keep triplet beats from drifting off the bar line.
  let onsetTwelfths = 0;
  return tokens.map((token) => {
    const def = rhythmValueDef(token);
    const baseId = token.startsWith('~') ? token.slice(1) : token;
    const step: RhythmStep = {
      valueId: baseId,
      name: def.name,
      shortName: def.shortName,
      duration: def.duration,
      beats: def.beats,
      onset: onsetTwelfths / 12,
      ...(def.rest ? { rest: true } : {}),
      ...(def.triplet ? { triplet: true } : {}),
      ...(def.tied ? { tied: true } : {}),
    };
    onsetTwelfths += Math.round(def.beats * 12);
    return step;
  });
}

const RHYTHM_EPS = 1e-6;
const SINGLE_NOTE_VALUES = [...NOTE_VALUES].sort((a, b) => b.beats - a.beats);

function singleNoteValueFor(beats: number): NoteValueDef | null {
  return SINGLE_NOTE_VALUES.find((value) => Math.abs(value.beats - beats) < RHYTHM_EPS) ?? null;
}

function isOnBeat(onset: number): boolean {
  return Math.abs(onset - Math.round(onset)) < RHYTHM_EPS;
}

// Engraving rules for simple meters with a quarter-note beat:
// - A note that starts on a beat is written as one value when that value fits the meter.
// - A note that starts off the beat and crosses the next beat is split at that beat.
// - In 4/4 the middle of the bar (beat 3) stays visible. A half note on beat 2 is
//   written as two tied quarters; a whole note or dotted half on beat 1 is allowed.
// - In 3/4 a half note on beat 2 is allowed, but a dotted quarter on beat 2 is split
//   at beat 3 so beat 3 stays visible.
// - Short values (dotted eighth, eighth, sixteenth) may sit anywhere inside one beat.
function isSingleValueAllowedAt(
  onset: number,
  beats: number,
  beatsPerBar: number,
  valueId: string,
): boolean {
  if (onset < -RHYTHM_EPS || onset + beats > beatsPerBar + RHYTHM_EPS) return false;
  if (beats < 1) {
    const beat = Math.floor(onset + RHYTHM_EPS);
    const endBeat = Math.floor(onset + beats - RHYTHM_EPS);
    return beat === endBeat;
  }
  if (!isOnBeat(onset)) return false;
  const beat = Math.round(onset);
  switch (valueId) {
    case 'whole':
      return beatsPerBar === 4 && beat === 0;
    case 'dotted-half':
      return (beatsPerBar === 3 || beatsPerBar === 4) && beat === 0;
    case 'half':
      if (beatsPerBar === 2) return beat === 0;
      if (beatsPerBar === 3) return beat === 0 || beat === 1;
      if (beatsPerBar === 4) return beat === 0 || beat === 2;
      return false;
    case 'dotted-quarter':
      if (beatsPerBar === 2) return beat === 0;
      if (beatsPerBar === 3) return beat === 0;
      if (beatsPerBar === 4) return beat === 0 || beat === 2;
      return false;
    case 'quarter':
      return beat >= 0 && beat < beatsPerBar;
    default:
      return false;
  }
}

function strongestSplitBeat(onset: number, end: number, beatsPerBar: number): number | null {
  const candidates: number[] = [];
  for (let beat = Math.ceil(onset + RHYTHM_EPS); beat < end - RHYTHM_EPS; beat += 1) {
    if (beat > onset + RHYTHM_EPS) candidates.push(beat);
  }
  if (candidates.length === 0) return null;
  const priority = beatsPerBar === 4 ? [2, 1, 3] : beatsPerBar === 3 ? [2, 1] : [1];
  for (const beat of priority) {
    if (candidates.includes(beat)) return beat;
  }
  return candidates[0];
}

function tieFirstToken(tokens: string[]): string[] {
  if (tokens.length === 0) return tokens;
  return [`~${tokens[0].replace(/^~/, '')}`, ...tokens.slice(1)];
}

function decomposeDuration(duration: number): string[] {
  const tokens: string[] = [];
  let remaining = duration;
  for (const value of SINGLE_NOTE_VALUES) {
    while (remaining + RHYTHM_EPS >= value.beats) {
      tokens.push(value.id);
      remaining = Math.round((remaining - value.beats) * 1e6) / 1e6;
    }
  }
  return tokens.map((token, index) => (index === 0 ? token : `~${token}`));
}

function notateSustainedEvent(onset: number, duration: number, beatsPerBar: number): string[] {
  if (duration <= RHYTHM_EPS) return [];
  const end = onset + duration;
  const single = singleNoteValueFor(duration);
  if (single && isSingleValueAllowedAt(onset, duration, beatsPerBar, single.id)) {
    return [single.id];
  }

  if (!isOnBeat(onset)) {
    const nextBeat = Math.floor(onset + RHYTHM_EPS) + 1;
    if (end > nextBeat + RHYTHM_EPS) {
      const left = notateSustainedEvent(onset, nextBeat - onset, beatsPerBar);
      const right = notateSustainedEvent(nextBeat, end - nextBeat, beatsPerBar);
      return [...left, ...tieFirstToken(right)];
    }
    return decomposeDuration(duration);
  }

  const split = strongestSplitBeat(onset, end, beatsPerBar);
  if (split !== null) {
    const left = notateSustainedEvent(onset, split - onset, beatsPerBar);
    const right = notateSustainedEvent(split, end - split, beatsPerBar);
    return [...left, ...tieFirstToken(right)];
  }
  return decomposeDuration(duration);
}

interface ParsedRhythmEvent {
  onsetTwelfths: number;
  beatsTwelfths: number;
  tokens: string[];
  rest: boolean;
  triplet: boolean;
  tiedChain: boolean;
}

// Normalize ties in one bar. A tied chain that can be written as one note value is
// merged (for example eighth + tied eighth becomes a quarter). A tied chain that
// must cross a beat or the middle of a 4/4 bar is split at the right beat. Single
// notes that are already written as one value are left alone, so syncopated
// grooves such as the tresillo keep their usual spelling.
export function normalizeRhythmTokens(tokens: string[], beatsPerBar: number): string[] {
  const events: ParsedRhythmEvent[] = [];
  let onsetTwelfths = 0;
  for (const token of tokens) {
    const tied = token.startsWith('~');
    const def = rhythmValueDef(token);
    const beatsTwelfths = Math.round(def.beats * 12);
    const baseToken = tied ? token.slice(1) : token;
    const previous = events[events.length - 1];
    const canMerge =
      tied &&
      previous !== undefined &&
      !previous.rest &&
      !previous.triplet &&
      !def.rest &&
      !def.triplet;
    if (canMerge) {
      previous.beatsTwelfths += beatsTwelfths;
      previous.tokens.push(token);
      previous.tiedChain = true;
    } else {
      events.push({
        onsetTwelfths,
        beatsTwelfths,
        tokens: [tied ? baseToken : token],
        rest: Boolean(def.rest),
        triplet: Boolean(def.triplet),
        tiedChain: false,
      });
    }
    onsetTwelfths += beatsTwelfths;
  }

  const result: string[] = [];
  for (const event of events) {
    if (event.rest || event.triplet || !event.tiedChain) {
      result.push(...event.tokens.map((token) => token.replace(/^~/, '')));
    } else {
      result.push(
        ...notateSustainedEvent(
          event.onsetTwelfths / 12,
          event.beatsTwelfths / 12,
          beatsPerBar,
        ),
      );
    }
  }
  return result;
}

function grooveForBars(barTokens: string[][], beatsPerBar: number): RhythmGroove | null {
  const count = barTokens.length;
  if (count === 0) return null;
  const signatures = barTokens.map((bar) => bar.join(' '));
  for (const groove of getRhythmGroovesForMeter(beatsPerBar)) {
    const length = groove.bars.length;
    if (length > count || count % length !== 0) continue;
    const grooveSignatures = groove.bars.map((bar) => bar.join(' '));
    let matches = true;
    for (let index = 0; index < count; index += 1) {
      if (signatures[index] !== grooveSignatures[index % length]) {
        matches = false;
        break;
      }
    }
    if (matches) return groove;
  }
  return null;
}

export function rhythmNameForBars(bars: string[][], beatsPerBar: number): string | null {
  return grooveForBars(bars, beatsPerBar)?.name ?? null;
}

function generateRhythmQuestion(
  settings: Settings,
  previous: RhythmQuestion | null,
  id: number,
): RhythmQuestion {
  const levelDef = RHYTHM_LEVELS.find((item) => item.id === settings.rhythmLevel) ?? RHYTHM_LEVELS[0];

  const meters =
    settings.rhythmMeter === 'auto' ? levelDef.meters : [settings.rhythmMeter as number];
  const measures: RhythmMeasures =
    settings.rhythmMeasures === 2 || settings.rhythmMeasures === 4 ? settings.rhythmMeasures : 1;
  let beatsPerBar = meters[0];
  let steps: RhythmStep[] = [];
  let grooveName: string | undefined;
  const features: RhythmFeatureOptions = {
    triplets: settings.rhythmTriplets,
    rests: settings.rhythmRests,
    ties: settings.rhythmTies,
  };
  const stepSignature = (list: RhythmStep[]) =>
    list.map((step) => `${step.tied ? '~' : ''}${step.valueId}`).join(' ');
  const previousSignature = previous ? stepSignature(previous.steps) : '';

  if (levelDef.id === 8) {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const meter = pick(meters);
      const grooves = getRhythmGroovesForMeter(meter).filter(
        (groove) => groove.bars.length <= measures && measures % groove.bars.length === 0,
      );
      if (grooves.length === 0) continue;
      let groove = pick(grooves);
      if (previous?.grooveName && grooves.length > 1 && groove.name === previous.grooveName) {
        const fresh = grooves.filter((item) => item.name !== previous.grooveName);
        if (fresh.length > 0) groove = pick(fresh);
      }
      const barTokens = Array.from({ length: measures }, (_, bar) =>
        normalizeRhythmTokens(groove.bars[bar % groove.bars.length], meter),
      );
      const candidate = rhythmStepsFromTokens(barTokens.flat());
      if (!candidate.some((step) => !step.rest && !step.tied)) continue;
      if (stepSignature(candidate) === previousSignature) continue;
      beatsPerBar = meter;
      steps = candidate;
      grooveName = groove.name;
      break;
    }
  }

  if (steps.length === 0) {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const meter = pick(meters);
      const patterns = getAvailableRhythmPatterns(levelDef.id, meter, features);
      const librarySignatures = new Set(
        patterns.map((pattern) => normalizeRhythmTokens(pattern, meter).join(' ')),
      );
      const barTokens: string[][] = [];
      let ok = true;
      let previousBar: string[] | undefined;
      for (let bar = 0; bar < measures; bar += 1) {
        const tokens = normalizeRhythmTokens(
          composeBar(meter, levelDef.id, patterns, features, previousBar),
          meter,
        );
        const isLibraryPattern = librarySignatures.has(tokens.join(' '));
        if (
          !isLibraryPattern &&
          (tokens.length < levelDef.minNotes || tokens.length > levelDef.maxNotes)
        ) {
          ok = false;
          break;
        }
        previousBar = tokens;
        barTokens.push(tokens);
      }
      if (!ok) continue;
      const candidate = rhythmStepsFromTokens(barTokens.flat());
      if (!candidate.some((step) => !step.rest && !step.tied)) continue;
      const signature = stepSignature(candidate);
      if (signature !== previousSignature) {
        beatsPerBar = meter;
        steps = candidate;
        break;
      }
    }
  }

  if (steps.length === 0) {
    beatsPerBar = meters[0];
    const fallback = Array.from({ length: measures }, () =>
      Array.from({ length: beatsPerBar }, () => 'quarter'),
    ).flat();
    steps = rhythmStepsFromTokens(fallback);
  }

  if (settings.rhythmDifferentNotes) {
    const pitches = [
      { vexKey: 'e/4', midi: 64 },
      { vexKey: 'f/4', midi: 65 },
      { vexKey: 'g/4', midi: 67 },
      { vexKey: 'a/4', midi: 69 },
      { vexKey: 'b/4', midi: 71 },
      { vexKey: 'c/5', midi: 72 },
      { vexKey: 'd/5', midi: 74 },
      { vexKey: 'e/5', midi: 76 },
      { vexKey: 'f/5', midi: 77 },
    ];
    let previousMidi = -1;
    let previousPitch: { vexKey: string; midi: number } | null = null;
    steps = steps.map((step) => {
      if (step.rest) return step;
      if (step.tied && previousPitch) {
        return { ...step, vexKey: previousPitch.vexKey, midi: previousPitch.midi };
      }
      const choices = pitches.filter((pitch) => pitch.midi !== previousMidi);
      const pitch = pick(choices);
      previousMidi = pitch.midi;
      previousPitch = pitch;
      return { ...step, vexKey: pitch.vexKey, midi: pitch.midi };
    });
  }

  let description = '';
  steps.forEach((step, index) => {
    if (index > 0) {
      const atBarStart = Math.abs(step.onset % beatsPerBar) < 0.001;
      description += atBarStart ? ' | ' : ', ';
    }
    description += step.shortName;
  });
  const barsLabel = measures > 1 ? ` · ${measures} bars` : '';

  return {
    id,
    category: 'rhythm',
    clef: 'treble',
    key: getKey('C'),
    steps,
    beatsPerBar,
    measures,
    level: levelDef.id,
    ...(grooveName ? { grooveName } : {}),
    correctId: 'rhythm',
    options: [],
    feedbackText: grooveName
      ? `The rhythm is ${grooveName}: ${description}.`
      : `The rhythm is: ${description}.`,
    metaLine: `${beatsPerBar}/4 time · Level ${levelDef.id}${grooveName ? ` · ${grooveName}` : ''}${barsLabel}`,
    directionLabel: `${beatsPerBar}/4 time${barsLabel}`,
    staffHint: 'Read the rhythm',
    staffAria: `Music staff in ${beatsPerBar}/4 time with ${steps.length} notes to tap${
      measures > 1 ? ` over ${measures} bars` : ''
    }${grooveName ? `: ${grooveName}` : ''}.`,
  };
}

function barRhythmName(steps: RhythmStep[], beatsPerBar: number): string | null {
  if (steps.some((step) => step.rest || step.triplet || step.tied)) return null;
  for (let index = 0; index < steps.length; index += 1) {
    const step = steps[index];
    const next = steps[index + 1];
    if (
      (step.valueId === 'dotted-quarter' || step.valueId === 'dotted-half') &&
      next &&
      Math.abs(step.beats / next.beats - 3) < 0.01
    ) {
      return 'Dotted rhythm';
    }
  }

  const isBeatStart = (step: RhythmStep) => Math.abs(step.onset % 1) < 0.001;
  const hasGallop = steps.some((step, index) => {
    const next = steps[index + 1];
    const nextNext = steps[index + 2];
    return (
      step.valueId === 'eighth' &&
      isBeatStart(step) &&
      next?.valueId === 'sixteenth' &&
      nextNext?.valueId === 'sixteenth'
    );
  });
  const hasReverseGallop = steps.some((step, index) => {
    const next = steps[index + 1];
    const nextNext = steps[index + 2];
    return (
      step.valueId === 'sixteenth' &&
      isBeatStart(step) &&
      next?.valueId === 'sixteenth' &&
      nextNext?.valueId === 'eighth'
    );
  });
  if (hasGallop) return 'Gallop rhythm';
  if (hasReverseGallop) return 'Reverse gallop';

  if (
    beatsPerBar === 4 &&
    steps.length === 4 &&
    steps.every((step) => step.valueId === 'quarter')
  ) {
    return 'Four-on-the-floor';
  }
  return null;
}

// Return the common name of a rhythm when the whole question fits it.
export function rhythmPatternName(question: RhythmQuestion): string | null {
  if (question.category !== 'rhythm') return null;
  const measures = question.measures ?? 1;
  const barTokens: string[][] = Array.from({ length: measures }, () => []);
  for (const step of question.steps) {
    const bar = Math.min(measures - 1, Math.floor(step.onset / question.beatsPerBar + 1e-6));
    barTokens[bar].push(`${step.tied ? '~' : ''}${step.valueId}`);
  }
  const grooveName = grooveForBars(barTokens, question.beatsPerBar);
  if (grooveName) return grooveName.name;

  const names: string[] = [];
  for (let bar = 0; bar < measures; bar += 1) {
    const barStart = bar * question.beatsPerBar;
    const barEnd = barStart + question.beatsPerBar;
    const barSteps = question.steps.filter(
      (step) => step.onset >= barStart && step.onset < barEnd,
    );
    const name = barRhythmName(barSteps, question.beatsPerBar);
    if (!name) return question.grooveName ?? null;
    names.push(name);
  }
  return names.length > 0 && names.every((name) => name === names[0])
    ? names[0]
    : (question.grooveName ?? null);
}

export function rhythmNameForPattern(valueIds: string[], beatsPerBar: number): string | null {
  return (
    rhythmNameForBars([valueIds], beatsPerBar) ??
    barRhythmName(rhythmStepsFromTokens(valueIds), beatsPerBar)
  );
}

export interface RhythmTiming {
  onset: number;
  beats: number;
  midi?: number;
}

// Where each note sounds and should be tapped, in beats. Rests are silent and a
// tied continuation joins the previous note. With swing, every pair of eighth
// notes inside one beat becomes a long–short pair (2/3 + 1/3 beat).
export function rhythmTiming(question: RhythmQuestion, swing: boolean): RhythmTiming[] {
  const events: (RhythmTiming & {
    valueId: string;
    triplet?: boolean;
    originalOnset: number;
  })[] = [];
  for (const step of question.steps) {
    if (step.rest) continue;
    if (step.tied) {
      const previous = events[events.length - 1];
      if (previous) previous.beats += step.beats;
      continue;
    }
    events.push({
      onset: step.onset,
      beats: step.beats,
      valueId: step.valueId,
      triplet: step.triplet,
      originalOnset: step.onset,
      ...(typeof step.midi === 'number' ? { midi: step.midi } : {}),
    });
  }

  if (swing) {
    for (let index = 1; index < events.length; index += 1) {
      const previous = events[index - 1];
      const current = events[index];
      const isEighthPair =
        previous.valueId === 'eighth' &&
        current.valueId === 'eighth' &&
        !previous.triplet &&
        !current.triplet &&
        Math.abs(previous.originalOnset - Math.round(previous.originalOnset)) < 0.001 &&
        Math.abs(current.originalOnset - previous.originalOnset - 0.5) < 0.001;
      if (isEighthPair) {
        previous.beats = 2 / 3;
        current.beats = 1 / 3;
        current.onset = previous.originalOnset + 2 / 3;
      }
    }
  }

  return events.map((event) => ({
    onset: event.onset,
    beats: event.beats,
    ...(typeof event.midi === 'number' ? { midi: event.midi } : {}),
  }));
}

// The beat positions where the learner must tap. Rest and tied continuations do not
// start a note, so they are not included.
export function rhythmOnsets(question: RhythmQuestion, swing = false): number[] {
  return rhythmTiming(question, swing).map((note) => note.onset);
}

// Compare tapped beat positions with the expected note onsets only. Tapping cannot
// express how long a note is held, so note lengths are not part of the check.
export function evaluateRhythm(
  question: RhythmQuestion,
  tapsInBeats: number[],
  swing = false,
): boolean {
  const expected = rhythmOnsets(question, swing);
  if (tapsInBeats.length !== expected.length) return false;
  const sorted = [...tapsInBeats].sort((a, b) => a - b);
  return expected.every((onset, index) => {
    const fraction = onset - Math.floor(onset);
    const isSwungOffbeat = swing && Math.abs(fraction - 2 / 3) < 0.001;
    const tolerance = isSwungOffbeat ? RHYTHM_SWING_TOLERANCE_BEATS : RHYTHM_TOLERANCE_BEATS;
    return Math.abs(sorted[index] - onset) <= tolerance;
  });
}

function generateKeySignatureQuestion(
  settings: Settings,
  previous: KeySignatureQuestion | null,
  id: number,
): KeySignatureQuestion {
  // With "Both", each question picks one mode and shows that mode's answers.
  const mode: 'major' | 'minor' =
    settings.keyFlavor === 'both' ? pick(['major', 'minor'] as const) : settings.keyFlavor;
  const pool = mode === 'minor' ? MINOR_KEYS : KEYS;
  let key = pick(pool);
  if (previous && pool.length > 1) {
    const fresh = pool.filter((item) => item.id !== previous.key.id);
    if (fresh.length > 0) key = pick(fresh);
  }

  const german = settings.germanNoteNames;
  // Every key of the chosen mode is a possible answer, in circle-of-fifths order.
  const options: Choice[] = pool.map((item) => ({
    id: item.id,
    label: displayKeyName(item.name, german),
  }));

  const keyLabel = displayKeyName(key.name, german);
  const signatureText = displayKeySignature(key, german);
  const signature = signatureText.charAt(0).toLowerCase() + signatureText.slice(1);

  return {
    id,
    category: 'key-signatures',
    clef: 'treble',
    key,
    correctId: key.id,
    options,
    feedbackText: `The key signature has ${signature}: ${keyLabel}.`,
    metaLine: `Treble clef · ${mode === 'minor' ? 'Minor key' : 'Major key'}`,
    directionLabel: 'Key signature',
    staffHint: 'Read the key signature',
    staffAria: `Music staff with the key signature of ${keyLabel} in treble clef.`,
    germanNoteNames: german,
  };
}

function generateGuitarVoicingQuestion(
  settings: Settings,
  previous: GuitarVoicingQuestion | null,
  id: number,
): GuitarVoicingQuestion {
  const complexity = settings.guitarComplexity;
  const german = settings.germanNoteNames;
  const chordStyle = settings.chordSymbolStyle ?? DEFAULT_CHORD_SYMBOL_STYLE;
  const guitarStyle = settings.guitarStyle ?? 'any';
  const picked = pickGuitarQuestion(
    complexity,
    previous?.chordSymbol ?? null,
    chordStyle,
    german,
    guitarStyle,
  );
  const styleLabel = GUITAR_STYLE_LABELS[guitarStyle];
  const metaLabel =
    guitarStyle === 'any' ? GUITAR_COMPLEXITY_LABELS[complexity] : styleLabel;
  return {
    id,
    category: 'guitar-voicings',
    clef: 'treble',
    key: getKey('C'),
    // Keep the key in the standard spelling so weak spots survive style changes.
    correctId: `${picked.root.name}${picked.chord.symbol}`,
    options: [],
    feedbackText:
      guitarStyle === 'any'
        ? `A playable voicing for ${picked.chordSymbol}.`
        : `A playable ${styleLabel.toLowerCase()} for ${picked.chordSymbol}.`,
    metaLine: `${metaLabel} · Standard tuning`,
    directionLabel: 'Guitar voicing',
    staffHint: 'Build the chord on the guitar',
    staffAria:
      guitarStyle === 'any'
        ? `Guitar voicing question: build ${picked.chordSymbol} on the fretboard.`
        : `Guitar voicing question: build ${picked.chordSymbol} as a ${styleLabel.toLowerCase()} on the fretboard.`,
    root: picked.root,
    chord: picked.chord,
    chordSymbol: picked.chordSymbol,
    complexity,
    style: guitarStyle,
    germanNoteNames: german,
  };
}

export function generateQuestion(settings: Settings, previous?: Question | null): Question {
  const prev = previous && previous.category === settings.category ? previous : null;
  const id = (previous?.id ?? 0) + 1;

  switch (settings.category) {
    case 'note-reading':
      return generateNoteQuestion(settings, prev as NoteQuestion | null, id);
    case 'chords':
      return generateChordQuestion(settings, prev as ChordQuestion | null, id);
    case 'guitar-voicings':
      return generateGuitarVoicingQuestion(settings, prev as GuitarVoicingQuestion | null, id);
    case 'rhythm':
      return generateRhythmQuestion(settings, prev as RhythmQuestion | null, id);
    case 'key-signatures':
      return generateKeySignatureQuestion(settings, prev as KeySignatureQuestion | null, id);
    default:
      return generateIntervalQuestion(settings, prev as IntervalQuestion | null, id);
  }
}

// Readable name for a missed answer id, for the weak spots list.
export function weakSpotLabel(
  category: CategoryId,
  id: string,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
  germanNoteNames = false,
): string {
  switch (category) {
    case 'intervals': {
      const interval = INTERVALS[id as IntervalId];
      return interval ? `${interval.short} · ${interval.name}` : id;
    }
    case 'note-reading':
      return displayNoteName(id, germanNoteNames);
    case 'chords': {
      const chord = CHORD_TYPES.find((type) => type.id === id);
      return chord ? formatChordSuffix(chord.id, style) || 'maj' : id;
    }
    case 'guitar-voicings': {
      const roots = [...GUITAR_ROOTS].sort((a, b) => b.name.length - a.name.length);
      const root = roots.find((item) => id.startsWith(item.name));
      if (root) {
        const suffix = id.slice(root.name.length);
        const chord = GUITAR_CHORD_DEFS.find((item) => item.symbol === suffix);
        if (chord) {
          return `${displayNoteName(root.name, germanNoteNames)}${formatChordSuffix(
            chord.id as ChordSuffixId,
            style,
          )}`;
        }
      }
      return id;
    }
    case 'key-signatures': {
      const key = ALL_KEYS.find((item) => item.id === id);
      return key ? displayKeyName(key.name, germanNoteNames) : id;
    }
    default:
      return id;
  }
}

// Weak spots: some questions repeat an answer the learner has missed recently.
export function generateQuestionFocused(
  settings: Settings,
  previous: Question | null | undefined,
  missedIds: string[],
): Question {
  const regular = generateQuestion(settings, previous);
  if (missedIds.length === 0 || settings.category === 'rhythm') return regular;
  if (Math.random() > 0.4) return regular;
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const candidate = generateQuestion(settings, previous);
    if (missedIds.includes(candidate.correctId)) return candidate;
  }
  return regular;
}
