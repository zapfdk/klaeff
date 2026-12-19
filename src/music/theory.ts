export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type ClefId = 'treble' | 'bass' | 'alto' | 'tenor';
export type ClefSetting = ClefId | 'mixed';
export type KeyMode = 'fixed' | 'random';
export type KeyFlavor = 'major' | 'minor' | 'both';
export type NoteInputMode = 'buttons' | 'piano' | 'fretboard' | 'midi' | 'audio';
// How interval and chord questions show their notes.
export type QuestionView = 'staff' | 'fretboard';
export type ChordSet = 'triads' | 'mixed' | 'sevenths';
export type ChordPool = 'diatonic' | 'both' | 'non-diatonic';
export type ChordSymbolStyle = {
  major: 'none' | 'maj' | 'M';
  minor: 'm' | 'min' | '−';
  major7: 'maj7' | 'M7' | 'Δ7';
  minor7: 'm7' | 'min7' | '−7';
  diminished: 'dim' | '°';
  augmented: 'aug' | '+';
  halfdim7: 'm7♭5' | 'ø7';
  dim7: 'dim7' | '°7';
};
export const DEFAULT_CHORD_SYMBOL_STYLE: ChordSymbolStyle = {
  major: 'none',
  minor: 'm',
  major7: 'maj7',
  minor7: 'm7',
  diminished: 'dim',
  augmented: 'aug',
  halfdim7: 'm7♭5',
  dim7: 'dim7',
};
export type Direction = 'up' | 'down' | 'mixed' | 'together';
export type AnswerDirection = 'up' | 'down' | 'together';
export type CategoryId =
  | 'intervals'
  | 'note-reading'
  | 'chords'
  | 'guitar-voicings'
  | 'rhythm'
  | 'key-signatures';
export type GuitarComplexity = 'triads' | 'sevenths' | 'extensions';
export type GuitarStyle = 'any' | 'shell' | 'drop2' | 'drop3' | 'close' | 'triad';
export type RhythmMeasures = 1 | 2 | 4;
export type RhythmLevel = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
// 'auto' uses the meters of the chosen level. A number fixes the time signature.
export type RhythmMeter = 'auto' | 2 | 3 | 4;
export type IntervalId =
  | 'P1'
  | 'm2'
  | 'M2'
  | 'm3'
  | 'M3'
  | 'P4'
  | 'TT'
  | 'P5'
  | 'm6'
  | 'M6'
  | 'm7'
  | 'M7'
  | 'P8';
export type IntervalPresetId = 'starter' | 'common' | 'all';

export interface Settings {
  category: CategoryId;
  keyMode: KeyMode;
  fixedKey: string;
  keyFlavor: KeyFlavor;
  clef: ClefSetting;
  intervals: IntervalId[];
  direction: Direction;
  // How many ledger lines are allowed above and below the staff. 0 keeps notes on the staff.
  maxLedgerLines: number;
  // Show interval and chord questions on the staff or on a guitar fretboard.
  questionView: QuestionView;
  // In fretboard view, keep the key fixed and only use answers that fit the key.
  fretboardKeyOnly: boolean;
  noteAccidentals: boolean;
  // Which chord kinds the Chords exercise uses: triads, seventh chords, or both.
  chordSet: ChordSet;
  // Whether Chords uses chords from the key, chords outside the key, or both.
  chordPool: ChordPool;
  // How chord types are written in symbols, used across all modes.
  chordSymbolStyle: ChordSymbolStyle;
  // German note names: B natural is H and B♭ is B.
  germanNoteNames: boolean;
  // How complex the chord symbols are in Guitar voicings.
  guitarComplexity: GuitarComplexity;
  // Required voicing style in Guitar voicings. 'any' uses guitarComplexity.
  guitarStyle: GuitarStyle;
  noteInput: NoteInputMode;
  // When on, piano and fretboard answers must match the note's octave.
  noteOctave: boolean;
  // Show note names on the piano keys and on the fretboard.
  pianoNoteNames: boolean;
  fretboardNoteNames: boolean;
  // First and last fret shown on the guitar fretboard input.
  fretboardStart: number;
  fretboardEnd: number;
  autoPlay: boolean;
  rhythmLevel: RhythmLevel;
  rhythmBpm: number;
  rhythmMeter: RhythmMeter;
  rhythmMeasures: RhythmMeasures;
  rhythmClick: boolean;
  rhythmSwing: boolean;
  // Use changing staff pitches in rhythm questions instead of only B.
  rhythmDifferentNotes: boolean;
  // Add special rhythm figures to any level.
  rhythmTriplets: boolean;
  rhythmRests: boolean;
  rhythmTies: boolean;
  // Daily practice reminder. The time is local, in 24-hour HH:MM form.
  dailyReminder: boolean;
  reminderTime: string;
}

export interface Note {
  letter: Letter;
  letterIndex: number;
  accidental: number;
  octave: number;
  midi: number;
  vexKey: string;
  display: string;
  name: string;
}

export interface KeyDef {
  id: string;
  name: string;
  mode: 'major' | 'minor';
  vex: string;
  accidentals: number;
  signature: string;
  keyAccidentals: Record<Letter, number>;
  degrees: { letter: Letter; accidental: number }[];
}

export interface IntervalDef {
  id: IntervalId;
  short: string;
  name: string;
  semitones: number;
  steps: number;
}

export const LETTERS: Letter[] = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
export const LETTER_INDEX: Record<Letter, number> = {
  C: 0,
  D: 1,
  E: 2,
  F: 3,
  G: 4,
  A: 5,
  B: 6,
};
const NATURAL_PC: Record<Letter, number> = {
  C: 0,
  D: 2,
  E: 4,
  F: 5,
  G: 7,
  A: 9,
  B: 11,
};
const MAJOR_STEPS = [0, 2, 4, 5, 7, 9, 11];
const MINOR_STEPS = [0, 2, 3, 5, 7, 8, 10];

export const CLEF_IDS: ClefId[] = ['treble', 'bass', 'alto', 'tenor'];

export const CLEFS: Record<
  ClefId,
  {
    id: ClefId;
    name: string;
    symbol: string;
    bottomMidi: number;
    topMidi: number;
  }
> = {
  treble: {
    id: 'treble',
    name: 'Treble',
    symbol: '𝄞',
    bottomMidi: 64,
    topMidi: 77,
  },
  bass: {
    id: 'bass',
    name: 'Bass',
    symbol: '𝄢',
    bottomMidi: 43,
    topMidi: 57,
  },
  alto: {
    id: 'alto',
    name: 'Alto',
    symbol: '𝄡',
    bottomMidi: 53,
    topMidi: 67,
  },
  tenor: {
    id: 'tenor',
    name: 'Tenor',
    symbol: '𝄡',
    bottomMidi: 50,
    topMidi: 64,
  },
};

export const LEDGER_LINE_OPTIONS = [0, 1, 2, 3, 4, 5];
export const MAX_LEDGER_LINES = LEDGER_LINE_OPTIONS[LEDGER_LINE_OPTIONS.length - 1];

// Standard guitar tuning with sounding MIDI pitches, high string first.
export const GUITAR_STRINGS = [
  { name: 'e', pc: 4, openMidi: 64 },
  { name: 'B', pc: 11, openMidi: 59 },
  { name: 'G', pc: 7, openMidi: 55 },
  { name: 'D', pc: 2, openMidi: 50 },
  { name: 'A', pc: 9, openMidi: 45 },
  { name: 'E', pc: 4, openMidi: 40 },
];

// Sounding pitches that can be played between two frets on a standard guitar.
export function guitarPlayableMidis(startFret: number, endFret: number): Set<number> {
  const midis = new Set<number>();
  const start = Math.max(0, Math.max(0, Math.floor(startFret)));
  const end = Math.min(24, Math.max(start, Math.floor(endFret)));
  for (const string of GUITAR_STRINGS) {
    for (let fret = start; fret <= end; fret += 1) {
      midis.add(string.openMidi + fret);
    }
  }
  return midis;
}

const NATURAL_STEP_PC: Record<number, number> = { 0: 0, 2: 1, 4: 2, 5: 3, 7: 4, 9: 5, 11: 6 };
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];

// Move a natural note up or down by a number of letter steps (C to D is one step).
function shiftNaturalSteps(midi: number, steps: number): number {
  const letter = NATURAL_STEP_PC[((midi % 12) + 12) % 12] ?? 0;
  const octave = Math.floor(midi / 12) - 1;
  const total = octave * 7 + letter + steps;
  const nextOctave = Math.floor(total / 7);
  const nextLetter = ((total % 7) + 7) % 7;
  return (nextOctave + 1) * 12 + NATURAL_PCS[nextLetter];
}

// Range of notes that fits the staff with up to maxLedgerLines ledger lines above and below.
// Each ledger line sits two letter steps away from the edge of the staff.
export function ledgerRange(clef: ClefId, maxLedgerLines: number): { low: number; high: number } {
  const config = CLEFS[clef];
  const lines = Math.max(0, Math.min(MAX_LEDGER_LINES, Math.floor(maxLedgerLines)));
  return {
    low: shiftNaturalSteps(config.bottomMidi, -lines * 2),
    high: shiftNaturalSteps(config.topMidi, lines * 2),
  };
}

export const INTERVALS: Record<IntervalId, IntervalDef> = {
  P1: { id: 'P1', short: 'P1', name: 'Unison', semitones: 0, steps: 0 },
  m2: { id: 'm2', short: 'm2', name: 'Minor 2nd', semitones: 1, steps: 1 },
  M2: { id: 'M2', short: 'M2', name: 'Major 2nd', semitones: 2, steps: 1 },
  m3: { id: 'm3', short: 'm3', name: 'Minor 3rd', semitones: 3, steps: 2 },
  M3: { id: 'M3', short: 'M3', name: 'Major 3rd', semitones: 4, steps: 2 },
  P4: { id: 'P4', short: 'P4', name: 'Perfect 4th', semitones: 5, steps: 3 },
  TT: { id: 'TT', short: 'TT', name: 'Tritone', semitones: 6, steps: 3 },
  P5: { id: 'P5', short: 'P5', name: 'Perfect 5th', semitones: 7, steps: 4 },
  m6: { id: 'm6', short: 'm6', name: 'Minor 6th', semitones: 8, steps: 5 },
  M6: { id: 'M6', short: 'M6', name: 'Major 6th', semitones: 9, steps: 5 },
  m7: { id: 'm7', short: 'm7', name: 'Minor 7th', semitones: 10, steps: 6 },
  M7: { id: 'M7', short: 'M7', name: 'Major 7th', semitones: 11, steps: 6 },
  P8: { id: 'P8', short: 'P8', name: 'Octave', semitones: 12, steps: 7 },
};

export const INTERVAL_ORDER: IntervalId[] = [
  'P1',
  'm2',
  'M2',
  'm3',
  'M3',
  'P4',
  'TT',
  'P5',
  'm6',
  'M6',
  'm7',
  'M7',
  'P8',
];

export const PRESETS: Record<IntervalPresetId, IntervalId[]> = {
  starter: ['m3', 'M3', 'P4', 'P5', 'P8'],
  common: ['m2', 'M2', 'm3', 'M3', 'P4', 'P5', 'm6', 'M6', 'P8'],
  all: INTERVAL_ORDER,
};

export const PRESET_LABELS: Record<IntervalPresetId, string> = {
  starter: 'Starter',
  common: 'Common',
  all: 'All',
};

export const MIN_INTERVALS = 3;

export const DEFAULT_SETTINGS: Settings = {
  category: 'intervals',
  keyMode: 'fixed',
  fixedKey: 'C',
  keyFlavor: 'major',
  clef: 'treble',
  intervals: [...PRESETS.common],
  direction: 'mixed',
  maxLedgerLines: 2,
  questionView: 'staff',
  fretboardKeyOnly: false,
  noteAccidentals: true,
  chordSet: 'mixed',
  chordPool: 'diatonic',
  chordSymbolStyle: { ...DEFAULT_CHORD_SYMBOL_STYLE },
  germanNoteNames: false,
  guitarComplexity: 'triads',
  guitarStyle: 'any',
  noteInput: 'buttons',
  noteOctave: false,
  pianoNoteNames: true,
  fretboardNoteNames: false,
  fretboardStart: 0,
  fretboardEnd: 5,
  autoPlay: false,
  rhythmLevel: 1,
  rhythmBpm: 80,
  rhythmMeter: 'auto',
  rhythmMeasures: 1,
  rhythmClick: true,
  rhythmSwing: false,
  rhythmDifferentNotes: false,
  rhythmTriplets: false,
  rhythmRests: false,
  rhythmTies: false,
  dailyReminder: false,
  reminderTime: '09:00',
};

export function accidentalSymbol(accidental: number): string {
  if (accidental === 1) return '♯';
  if (accidental === -1) return '♭';
  if (accidental === 2) return '𝄪';
  if (accidental === -2) return '𝄫';
  return '';
}

// Show a note name in the chosen naming system. With German names, B natural
// is H and B♭ is B.
// The other common spelling of a note name, for example C♯ and D♭.
// Natural notes return null because their enharmonic spellings are rare.
const ENHARMONIC_NAMES: Record<string, string> = {
  'C♯': 'D♭',
  'D♭': 'C♯',
  'D♯': 'E♭',
  'E♭': 'D♯',
  'F♯': 'G♭',
  'G♭': 'F♯',
  'G♯': 'A♭',
  'A♭': 'G♯',
  'A♯': 'B♭',
  'B♭': 'A♯',
};

export function enharmonicRootName(name: string): string | null {
  return ENHARMONIC_NAMES[name] ?? null;
}

// Pitch class of a spelled note name such as C, F♯ or B♭.
export function pitchClassOfNoteName(name: string): number | null {
  const match = /^([A-Ga-g])([♯♭#b]?)$/.exec(name.trim());
  if (!match) return null;
  const letter = match[1].toUpperCase();
  if (!(letter in LETTER_INDEX)) return null;
  const accidental =
    match[2] === '♯' || match[2] === '#' ? 1 : match[2] === '♭' || match[2] === 'b' ? -1 : 0;
  return (NATURAL_PC[letter as Letter] + accidental + 12) % 12;
}

export function displayNoteName(name: string, germanNoteNames: boolean): string {
  if (!germanNoteNames || name.length === 0) return name;
  const letter = name[0].toUpperCase();
  if (letter !== 'B') return name;
  const accidental = name.slice(1);
  if (accidental === '') return 'H';
  if (accidental === '♭') return 'B';
  return `H${accidental}`;
}

// German note names as typed without accidental symbols: Cis, Ges, Es and so on.
export const GERMAN_SYLLABLE_ROOTS: Record<string, string> = {
  ces: 'C♭',
  cis: 'C♯',
  des: 'D♭',
  dis: 'D♯',
  es: 'E♭',
  eis: 'E♯',
  fes: 'F♭',
  fis: 'F♯',
  ges: 'G♭',
  gis: 'G♯',
  as: 'A♭',
  ais: 'A♯',
};

export const GERMAN_ROOT_WORDS = [
  ...Object.keys(GERMAN_SYLLABLE_ROOTS),
  'h',
  'b',
  'c',
  'd',
  'e',
  'f',
  'g',
  'a',
].sort((a, b) => b.length - a.length);

// Parse a German note name typed as text, such as Cis, Ges, Es, H or B.
export function germanNoteRoot(input: string): string | null {
  const lower = input.trim().toLowerCase();
  if (Object.prototype.hasOwnProperty.call(GERMAN_SYLLABLE_ROOTS, lower)) {
    return GERMAN_SYLLABLE_ROOTS[lower];
  }
  if (lower === 'h') return 'B';
  if (lower === 'b') return 'B♭';
  if (/^[a-g]$/.test(lower)) return lower.toUpperCase();
  return null;
}

// Key names look like "B major" or "B♭ minor". Localize only the tonic.
export function displayKeyName(name: string, germanNoteNames: boolean): string {
  if (!germanNoteNames) return name;
  const space = name.indexOf(' ');
  if (space === -1) return displayNoteName(name, true);
  return `${displayNoteName(name.slice(0, space), true)}${name.slice(space)}`;
}

export function displayKeySignature(key: KeyDef, germanNoteNames: boolean): string {
  if (!germanNoteNames) return key.signature;
  const altered = key.degrees.filter((item) => item.accidental !== 0);
  if (altered.length === 0) return 'No sharps or flats';
  return `${altered.length} ${altered[0].accidental > 0 ? 'sharp' : 'flat'}${altered.length === 1 ? '' : 's'} (${altered
    .map((item) => displayNoteName(`${item.letter}${accidentalSymbol(item.accidental)}`, true))
    .join(', ')})`;
}

export function accidentalToVex(accidental: number): string {
  if (accidental === 1) return '#';
  if (accidental === -1) return 'b';
  if (accidental === 2) return '##';
  if (accidental === -2) return 'bb';
  return 'n';
}

export function makeNote(letterIndex: number, accidental: number, octave: number): Note {
  const normalizedIndex = ((letterIndex % 7) + 7) % 7;
  const letter = LETTERS[normalizedIndex];
  const midi = (octave + 1) * 12 + NATURAL_PC[letter] + accidental;
  return {
    letter,
    letterIndex: normalizedIndex,
    accidental,
    octave,
    midi,
    vexKey: `${letter.toLowerCase()}${accidentalToVex(accidental).replace('n', '')}/${octave}`,
    display: `${letter}${accidentalSymbol(accidental)}${octave}`,
    name: `${letter}${accidentalSymbol(accidental)}`,
  };
}

function buildKey(spec: {
  id: string;
  tonic: string;
  vex: string;
  mode?: 'major' | 'minor';
}): KeyDef {
  const mode = spec.mode ?? 'major';
  const tonicLetter = spec.tonic[0] as Letter;
  const tonicAccidental = spec.tonic[1] === '#' ? 1 : spec.tonic[1] === 'b' ? -1 : 0;
  const tonicIndex = LETTER_INDEX[tonicLetter];
  const tonicPc = (NATURAL_PC[tonicLetter] + tonicAccidental + 12) % 12;
  const steps = mode === 'minor' ? MINOR_STEPS : MAJOR_STEPS;

  const degrees = steps.map((step, degreeIndex) => {
    const letterIndex = (tonicIndex + degreeIndex) % 7;
    const letter = LETTERS[letterIndex];
    const targetPc = (tonicPc + step) % 12;
    let accidental = targetPc - NATURAL_PC[letter];
    if (accidental > 6) accidental -= 12;
    if (accidental < -6) accidental += 12;
    return { letter, accidental };
  });

  const keyAccidentals = Object.fromEntries(LETTERS.map((letter) => [letter, 0])) as Record<
    Letter,
    number
  >;
  for (const degree of degrees) {
    keyAccidentals[degree.letter] = degree.accidental;
  }

  const altered = degrees.filter((degree) => degree.accidental !== 0);
  const kind = altered.every((degree) => degree.accidental > 0) ? 'sharp' : 'flat';
  const signature =
    altered.length === 0
      ? 'No sharps or flats'
      : `${altered.length} ${kind}${altered.length === 1 ? '' : 's'} (${altered
          .map((degree) => `${degree.letter}${accidentalSymbol(degree.accidental)}`)
          .join(', ')})`;

  return {
    id: spec.id,
    name: `${tonicLetter}${tonicAccidental === 1 ? '♯' : tonicAccidental === -1 ? '♭' : ''} ${mode}`,
    mode,
    vex: spec.vex,
    accidentals: altered.length,
    signature,
    keyAccidentals,
    degrees,
  };
}

const KEY_SPECS = [
  { id: 'C', tonic: 'C', vex: 'C' },
  { id: 'G', tonic: 'G', vex: 'G' },
  { id: 'D', tonic: 'D', vex: 'D' },
  { id: 'A', tonic: 'A', vex: 'A' },
  { id: 'E', tonic: 'E', vex: 'E' },
  { id: 'B', tonic: 'B', vex: 'B' },
  { id: 'F#', tonic: 'F#', vex: 'F#' },
  { id: 'C#', tonic: 'C#', vex: 'C#' },
  { id: 'F', tonic: 'F', vex: 'F' },
  { id: 'Bb', tonic: 'Bb', vex: 'Bb' },
  { id: 'Eb', tonic: 'Eb', vex: 'Eb' },
  { id: 'Ab', tonic: 'Ab', vex: 'Ab' },
  { id: 'Db', tonic: 'Db', vex: 'Db' },
  { id: 'Gb', tonic: 'Gb', vex: 'Gb' },
];

// Relative minors of the major keys above, in the same circle-of-fifths order.
// Each minor key uses its relative major's key signature on the staff.
const MINOR_SPECS = [
  { id: 'Am', tonic: 'A', vex: 'C' },
  { id: 'Em', tonic: 'E', vex: 'G' },
  { id: 'Bm', tonic: 'B', vex: 'D' },
  { id: 'F#m', tonic: 'F#', vex: 'A' },
  { id: 'C#m', tonic: 'C#', vex: 'E' },
  { id: 'G#m', tonic: 'G#', vex: 'B' },
  { id: 'D#m', tonic: 'D#', vex: 'F#' },
  { id: 'A#m', tonic: 'A#', vex: 'C#' },
  { id: 'Dm', tonic: 'D', vex: 'F' },
  { id: 'Gm', tonic: 'G', vex: 'Bb' },
  { id: 'Cm', tonic: 'C', vex: 'Eb' },
  { id: 'Fm', tonic: 'F', vex: 'Ab' },
  { id: 'Bbm', tonic: 'Bb', vex: 'Db' },
  { id: 'Ebm', tonic: 'Eb', vex: 'Gb' },
];

export const KEYS: KeyDef[] = KEY_SPECS.map(buildKey);
export const MINOR_KEYS: KeyDef[] = MINOR_SPECS.map((spec) => buildKey({ ...spec, mode: 'minor' }));
export const ALL_KEYS: KeyDef[] = [...KEYS, ...MINOR_KEYS];
const KEYS_BY_ID = new Map(ALL_KEYS.map((key) => [key.id, key]));
// Random practice uses the more readable keys. Extreme signatures stay available
// in the fixed-key list, where the learner chooses them on purpose.
export function keysForFlavor(flavor: KeyFlavor): KeyDef[] {
  if (flavor === 'minor') return MINOR_KEYS;
  if (flavor === 'both') return ALL_KEYS;
  return KEYS;
}

export function getKey(id: string): KeyDef {
  return KEYS_BY_ID.get(id) ?? KEYS[0];
}

export function normalizeIntervals(intervals: IntervalId[]): IntervalId[] {
  return INTERVAL_ORDER.filter((id) => intervals.includes(id));
}

export function getPresetFor(intervals: IntervalId[]): IntervalPresetId | null {
  const normalized = normalizeIntervals(intervals);
  for (const preset of ['starter', 'common', 'all'] as const) {
    const presetIds = normalizeIntervals(PRESETS[preset]);
    if (
      normalized.length === presetIds.length &&
      normalized.every((id, index) => id === presetIds[index])
    ) {
      return preset;
    }
  }
  return null;
}

export function shouldShowAccidental(note: Note, key: KeyDef): boolean {
  return note.accidental !== key.keyAccidentals[note.letter];
}

export function transposeByInterval(lower: Note, interval: IntervalDef): Note | null {
  const rawIndex = lower.letterIndex + interval.steps;
  const letterIndex = rawIndex % 7;
  const octave = lower.octave + Math.floor(rawIndex / 7);
  const targetMidi = lower.midi + interval.semitones;
  const naturalMidi = (octave + 1) * 12 + NATURAL_PC[LETTERS[letterIndex]];
  const accidental = targetMidi - naturalMidi;
  if (accidental < -1 || accidental > 1) return null;
  return makeNote(letterIndex, accidental, octave);
}

export function notesInKey(key: KeyDef, lowMidi: number, highMidi: number): Note[] {
  const notes: Note[] = [];
  for (let octave = 1; octave <= 6; octave += 1) {
    for (const degree of key.degrees) {
      const note = makeNote(LETTER_INDEX[degree.letter], degree.accidental, octave);
      if (note.midi >= lowMidi && note.midi <= highMidi) notes.push(note);
    }
  }
  return notes.sort((a, b) => a.midi - b.midi);
}

export function semitonesLabel(semitones: number): string {
  return `${semitones} semitone${semitones === 1 ? '' : 's'}`;
}
