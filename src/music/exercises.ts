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
}

export interface BaseQuestionData {
  id: number;
  category: CategoryId;
  clef: ClefId;
  key: KeyDef;
  correctId: string;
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
}

export interface RhythmQuestion extends BaseQuestionData {
  category: 'rhythm';
  steps: RhythmStep[];
  beatsPerBar: number;
  level: RhythmLevel;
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
  { id: 'eighth', name: 'Eighth note', shortName: 'eighth', beats: 0.5, duration: '8' },
  { id: 'sixteenth', name: 'Sixteenth note', shortName: 'sixteenth', beats: 0.25, duration: '16' },
];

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

// How far a tap may fall from the written onset and still count as in time.
export const RHYTHM_TOLERANCE_BEATS = 0.2;
// The swung off-beat eighth needs a tighter window, or a straight tap would pass.
export const RHYTHM_SWING_TOLERANCE_BEATS = 0.12;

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

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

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
  const key = pickKey(settings, previous);
  const clef = pickClef(settings, previous);
  const german = settings.germanNoteNames;

  // Prefer intervals that fit the allowed ledger lines for this key and clef.
  // Some extreme keys cannot fit every interval without more ledger lines.
  const safePool = pool.filter(
    (item) =>
      lowerNoteCandidates(key, INTERVALS[item], rangeFor(clef, settings.maxLedgerLines)).length >
      0,
  );
  const usablePool = safePool.length > 0 ? safePool : pool;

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
    options: buildIntervalOptions(usableCorrect, usablePool),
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
  const key = pickKey(settings, previous, settings.keyFlavor);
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
    settings.chordPool === 'non-diatonic' ||
    (settings.chordPool === 'both' &&
      pick(['diatonic', 'non-diatonic'] as const) === 'non-diatonic');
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
  const kindOptions = CHORD_TYPES.filter((type) => type.kind === kind);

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
    options: shuffle(kindOptions).map((type) => ({
      id: type.id,
      label: `${rootDisplay}${formatChordSuffix(type.id, style)}`,
    })),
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

function noteValue(id: string): NoteValueDef {
  const found = NOTE_VALUES.find((value) => value.id === id);
  if (!found) throw new Error(`Unknown note value: ${id}`);
  return found;
}

// Build one bar from standard beat figures. Each figure starts on a beat and
// keeps the beat visible: half notes start on beats 1 or 3 (beat 2 in 3/4),
// dotted notes stand on a strong beat, and short notes stay inside one beat.
function composeBar(beatsPerBar: number, level: RhythmLevel): NoteValueDef[] {
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const notes: NoteValueDef[] = [];
    let ok = true;
    let beat = 0;

    while (beat < beatsPerBar) {
      const remaining = beatsPerBar - beat;
      const options: NoteValueDef[][] = [[noteValue('quarter')]];

      const halfBeats = beatsPerBar === 2 ? [0] : beatsPerBar === 3 ? [0, 1] : [0, 2];
      if (remaining >= 2 && halfBeats.includes(beat)) {
        options.push([noteValue('half')]);
      }

      if (level === 3) {
        // Dotted half only at the start of the bar.
        if (beat === 0 && remaining >= 3) options.push([noteValue('dotted-half')]);
        // Classic dotted figure: dotted quarter then eighth, on a strong beat.
        if (beat % 2 === 0 && remaining >= 2) {
          options.push([noteValue('dotted-quarter'), noteValue('eighth')]);
        }
      }

      if (level >= 2) {
        options.push([noteValue('eighth'), noteValue('eighth')]);
      }
      if (level >= 4) {
        options.push([noteValue('eighth'), noteValue('sixteenth'), noteValue('sixteenth')]);
        options.push([noteValue('sixteenth'), noteValue('sixteenth'), noteValue('eighth')]);
        options.push([
          noteValue('sixteenth'),
          noteValue('sixteenth'),
          noteValue('sixteenth'),
          noteValue('sixteenth'),
        ]);
      }

      const figure = pick(options);
      const length = figure.reduce((sum, value) => sum + value.beats, 0);
      if (beat + length > beatsPerBar) {
        ok = false;
        break;
      }
      notes.push(...figure);
      beat += length;
    }

    if (ok) return notes;
  }

  return Array.from({ length: beatsPerBar }, () => noteValue('quarter'));
}

function toRhythmSteps(defs: NoteValueDef[]): RhythmStep[] {
  let onset = 0;
  return defs.map((def) => {
    const step: RhythmStep = {
      valueId: def.id,
      name: def.name,
      shortName: def.shortName,
      duration: def.duration,
      beats: def.beats,
      onset,
    };
    onset = Math.round((onset + def.beats) * 1000) / 1000;
    return step;
  });
}

function generateRhythmQuestion(
  settings: Settings,
  previous: RhythmQuestion | null,
  id: number,
): RhythmQuestion {
  const levelDef = RHYTHM_LEVELS.find((item) => item.id === settings.rhythmLevel) ?? RHYTHM_LEVELS[0];

  const meters =
    settings.rhythmMeter === 'auto' ? levelDef.meters : [settings.rhythmMeter as number];
  let beatsPerBar = meters[0];
  let steps: RhythmStep[] = [];
  const previousSignature = previous ? previous.steps.map((step) => step.valueId).join(' ') : '';

  for (let attempt = 0; attempt < 120; attempt += 1) {
    const meter = pick(meters);
    const defs = composeBar(meter, levelDef.id);
    if (defs.length < levelDef.minNotes || defs.length > levelDef.maxNotes) continue;
    const candidate = toRhythmSteps(defs);
    const signature = candidate.map((step) => step.valueId).join(' ');
    beatsPerBar = meter;
    steps = candidate;
    if (signature !== previousSignature) break;
  }

  if (steps.length === 0) {
    beatsPerBar = meters[0];
    steps = toRhythmSteps(Array.from({ length: beatsPerBar }, () => noteValue('quarter')));
  }

  const description = steps.map((step) => step.shortName).join(', ');

  return {
    id,
    category: 'rhythm',
    clef: 'treble',
    key: getKey('C'),
    steps,
    beatsPerBar,
    level: levelDef.id,
    correctId: 'rhythm',
    options: [],
    feedbackText: `The rhythm is: ${description}.`,
    metaLine: `${beatsPerBar}/4 time · Level ${levelDef.id}`,
    directionLabel: `${beatsPerBar}/4 time`,
    staffHint: 'Read the rhythm',
    staffAria: `Music staff in ${beatsPerBar}/4 time with ${steps.length} notes to tap.`,
  };
}

export interface RhythmTiming {
  onset: number;
  beats: number;
}

// Where each note sounds and should be tapped, in beats. With swing, every pair
// of eighth notes inside one beat becomes a long–short pair (2/3 + 1/3 beat).
export function rhythmTiming(question: RhythmQuestion, swing: boolean): RhythmTiming[] {
  const timing = question.steps.map((step) => ({ onset: step.onset, beats: step.beats }));
  if (!swing) return timing;

  for (let index = 1; index < question.steps.length; index += 1) {
    const previous = question.steps[index - 1];
    const step = question.steps[index];
    const isEighthPair =
      previous.valueId === 'eighth' &&
      step.valueId === 'eighth' &&
      Math.abs(previous.onset - Math.round(previous.onset)) < 0.001;
    if (isEighthPair) {
      timing[index - 1] = { onset: previous.onset, beats: 2 / 3 };
      timing[index] = { onset: previous.onset + 2 / 3, beats: 1 / 3 };
    }
  }

  return timing;
}

// Compare tapped beat positions with the expected note onsets.
export function evaluateRhythm(
  question: RhythmQuestion,
  tapsInBeats: number[],
  swing = false,
): boolean {
  const timing = rhythmTiming(question, swing);
  if (tapsInBeats.length !== timing.length) return false;
  const sorted = [...tapsInBeats].sort((a, b) => a - b);
  return timing.every((note, index) => {
    const isSwungOffbeat = swing && Math.abs(note.beats - 1 / 3) < 0.001;
    const tolerance = isSwungOffbeat ? RHYTHM_SWING_TOLERANCE_BEATS : RHYTHM_TOLERANCE_BEATS;
    return Math.abs(sorted[index] - note.onset) <= tolerance;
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
