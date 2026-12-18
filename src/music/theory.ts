export type Letter = 'C' | 'D' | 'E' | 'F' | 'G' | 'A' | 'B';
export type ClefId = 'treble' | 'bass' | 'alto' | 'tenor';
export type ClefSetting = ClefId | 'mixed';
export type KeyMode = 'fixed' | 'random';
export type Direction = 'up' | 'down' | 'mixed' | 'together';
export type AnswerDirection = 'up' | 'down' | 'together';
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
  keyMode: KeyMode;
  fixedKey: string;
  clef: ClefSetting;
  intervals: IntervalId[];
  direction: Direction;
  staffOnly: boolean;
  autoPlay: boolean;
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

export interface Question {
  id: number;
  key: KeyDef;
  clef: ClefId;
  interval: IntervalDef;
  direction: AnswerDirection;
  lower: Note;
  upper: Note;
  notes: [Note, Note];
  options: IntervalId[];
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

export const CLEF_IDS: ClefId[] = ['treble', 'bass', 'alto', 'tenor'];

export const CLEFS: Record<
  ClefId,
  {
    id: ClefId;
    name: string;
    symbol: string;
    bottomMidi: number;
    topMidi: number;
    ledgerLowMidi: number;
    ledgerHighMidi: number;
  }
> = {
  treble: {
    id: 'treble',
    name: 'Treble',
    symbol: '𝄞',
    bottomMidi: 64,
    topMidi: 77,
    ledgerLowMidi: 60,
    ledgerHighMidi: 84,
  },
  bass: {
    id: 'bass',
    name: 'Bass',
    symbol: '𝄢',
    bottomMidi: 43,
    topMidi: 57,
    ledgerLowMidi: 36,
    ledgerHighMidi: 60,
  },
  alto: {
    id: 'alto',
    name: 'Alto',
    symbol: '𝄡',
    bottomMidi: 53,
    topMidi: 67,
    ledgerLowMidi: 48,
    ledgerHighMidi: 72,
  },
  tenor: {
    id: 'tenor',
    name: 'Tenor',
    symbol: '𝄡',
    bottomMidi: 50,
    topMidi: 64,
    ledgerLowMidi: 47,
    ledgerHighMidi: 71,
  },
};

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
  keyMode: 'fixed',
  fixedKey: 'C',
  clef: 'treble',
  intervals: [...PRESETS.common],
  direction: 'mixed',
  staffOnly: true,
  autoPlay: false,
};

export function accidentalSymbol(accidental: number): string {
  if (accidental === 1) return '♯';
  if (accidental === -1) return '♭';
  if (accidental === 2) return '𝄪';
  if (accidental === -2) return '𝄫';
  return '';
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

function buildKey(spec: { id: string; tonic: string; vex: string }): KeyDef {
  const tonicLetter = spec.tonic[0] as Letter;
  const tonicAccidental = spec.tonic[1] === '#' ? 1 : spec.tonic[1] === 'b' ? -1 : 0;
  const tonicIndex = LETTER_INDEX[tonicLetter];
  const tonicPc = (NATURAL_PC[tonicLetter] + tonicAccidental + 12) % 12;

  const degrees = MAJOR_STEPS.map((step, degreeIndex) => {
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
    name: `${tonicLetter}${tonicAccidental === 1 ? '♯' : tonicAccidental === -1 ? '♭' : ''} major`,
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

export const KEYS: KeyDef[] = KEY_SPECS.map(buildKey);
const KEYS_BY_ID = new Map(KEYS.map((key) => [key.id, key]));
// Random practice uses the more readable keys. Extreme signatures stay available
// in the fixed-key list, where the learner chooses them on purpose.
const RANDOM_KEYS = KEYS.filter((key) => key.accidentals <= 5);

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

function getRange(clef: ClefId, staffOnly: boolean): { low: number; high: number } {
  const config = CLEFS[clef];
  return staffOnly
    ? { low: config.bottomMidi, high: config.topMidi }
    : { low: config.ledgerLowMidi, high: config.ledgerHighMidi };
}

function getLowerNoteCandidates(
  key: KeyDef,
  interval: IntervalDef,
  range: { low: number; high: number },
): Note[] {
  return notesInKey(key, range.low, range.high).filter((lower) => {
    const upper = transposeByInterval(lower, interval);
    return upper !== null && upper.midi >= range.low && upper.midi <= range.high;
  });
}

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

function pickLowerNote(key: KeyDef, clef: ClefId, interval: IntervalDef, staffOnly: boolean): Note {
  let candidates = getLowerNoteCandidates(key, interval, getRange(clef, staffOnly));
  if (candidates.length === 0) {
    candidates = getLowerNoteCandidates(key, interval, getRange(clef, false));
  }
  if (candidates.length === 0) {
    // This should not happen for the supported keys and clefs, but keeps the app usable.
    return makeNote(LETTER_INDEX[key.degrees[0].letter], key.degrees[0].accidental, 4);
  }
  return pick(candidates);
}

export function buildOptions(correct: IntervalId, pool: IntervalId[]): IntervalId[] {
  const inPool = shuffle(pool.filter((id) => id !== correct));
  const outsidePool = shuffle(INTERVAL_ORDER.filter((id) => id !== correct && !pool.includes(id)));
  const distractors = [...inPool, ...outsidePool].slice(0, 3);
  return shuffle([correct, ...distractors]);
}

export function generateQuestion(settings: Settings, previous?: Question | null): Question {
  const pool = settings.intervals.length > 0 ? normalizeIntervals(settings.intervals) : [...PRESETS.common];

  let key = settings.keyMode === 'fixed' ? getKey(settings.fixedKey) : pick(RANDOM_KEYS);
  if (settings.keyMode === 'random' && previous && RANDOM_KEYS.length > 1) {
    let tries = 0;
    while (key.id === previous.key.id && tries < 10) {
      key = pick(RANDOM_KEYS);
      tries += 1;
    }
  }

  let clef: ClefId = settings.clef === 'mixed' ? pick(CLEF_IDS) : settings.clef;
  if (settings.clef === 'mixed' && previous && CLEF_IDS.length > 1) {
    let tries = 0;
    while (clef === previous.clef && tries < 10) {
      clef = pick(CLEF_IDS);
      tries += 1;
    }
  }

  // With "Staff only" on, prefer intervals that fit inside the five lines for this
  // key and clef. Some extreme keys cannot fit every interval without ledger lines.
  const staffSafePool = settings.staffOnly
    ? pool.filter(
        (id) => getLowerNoteCandidates(key, INTERVALS[id], getRange(clef, true)).length > 0,
      )
    : pool;
  const usablePool = staffSafePool.length > 0 ? staffSafePool : pool;

  let intervalId = pick(usablePool);
  if (usablePool.length > 1 && previous) {
    let tries = 0;
    while (intervalId === previous.interval.id && tries < 20) {
      intervalId = pick(usablePool);
      tries += 1;
    }
  }

  const interval = INTERVALS[intervalId];
  const direction: AnswerDirection =
    settings.direction === 'mixed' ? pick(['up', 'down'] as const) : settings.direction;

  let lower = pickLowerNote(key, clef, interval, settings.staffOnly);
  if (previous && key.id === previous.key.id && clef === previous.clef) {
    let candidates = getLowerNoteCandidates(key, interval, getRange(clef, settings.staffOnly));
    if (candidates.length === 0) candidates = getLowerNoteCandidates(key, interval, getRange(clef, false));
    if (candidates.length > 1) {
      const fresh = candidates.filter((note) => note.display !== previous.lower.display);
      if (fresh.length > 0) lower = pick(fresh);
    }
  }

  const upper = transposeByInterval(lower, interval);
  if (!upper) {
    // Defensive fallback: use a unison if a spelling cannot be represented.
    return generateQuestion({ ...settings, intervals: ['P1'] }, previous);
  }

  const notes: [Note, Note] = direction === 'down' ? [upper, lower] : [lower, upper];

  return {
    id: (previous?.id ?? 0) + 1,
    key,
    clef,
    interval,
    direction,
    lower,
    upper,
    notes,
    options: buildOptions(intervalId, usablePool),
  };
}

export function describeMovement(question: Question): string {
  if (question.interval.id === 'P1') {
    return `${question.lower.display} to ${question.upper.display}`;
  }
  if (question.direction === 'together') {
    return `${question.lower.display} and ${question.upper.display} sounded together`;
  }
  return question.direction === 'up'
    ? `${question.lower.display} up to ${question.upper.display}`
    : `${question.upper.display} down to ${question.lower.display}`;
}

export function semitonesLabel(semitones: number): string {
  return `${semitones} semitone${semitones === 1 ? '' : 's'}`;
}
