import {
  DEFAULT_CHORD_SYMBOL_STYLE,
  GUITAR_STRINGS,
  displayNoteName,
  type ChordSymbolStyle,
  type GuitarComplexity,
  type GuitarStyle,
} from './theory';
import { formatChordSuffix, type ChordSuffixId } from './chordSymbols';

export type GuitarToneRole =
  | 'root'
  | 'third'
  | 'fifth'
  | 'seventh'
  | 'ninth'
  | 'eleventh'
  | 'thirteenth'
  | 'color';

export interface GuitarTone {
  semitone: number;
  role: GuitarToneRole;
  label: string;
  required: boolean;
}

export interface GuitarChordDef {
  id: string;
  symbol: string;
  name: string;
  complexity: GuitarComplexity;
  tones: GuitarTone[];
}

export interface GuitarRoot {
  name: string;
  pc: number;
}

export interface GuitarVoicingNote {
  stringIndex: number;
  fret: number;
}

export interface EvaluatedGuitarNote extends GuitarVoicingNote {
  midi: number;
  pc: number;
  noteName: string;
  display: string;
  role?: GuitarToneRole;
}

export interface GuitarVoicingResult {
  valid: boolean;
  issues: string[];
  notes: EvaluatedGuitarNote[];
}

export const GUITAR_COMPLEXITIES: {
  id: GuitarComplexity;
  label: string;
  description: string;
}[] = [
  { id: 'triads', label: 'Triads', description: 'Major, minor, diminished and augmented triads.' },
  { id: 'sevenths', label: '7th chords', description: 'Triads and seventh chords.' },
  {
    id: 'extensions',
    label: 'Extensions',
    description: 'Triads, seventh chords and extended chords with 9ths, 11ths and 13ths.',
  },
];

export const GUITAR_COMPLEXITY_LABELS: Record<GuitarComplexity, string> = {
  triads: 'Triads',
  sevenths: '7th chords',
  extensions: 'Extensions',
};

export const GUITAR_STYLES: {
  id: GuitarStyle;
  label: string;
  description: string;
  rule: string;
  chordTypes: string;
}[] = [
  {
    id: 'any',
    label: 'Any voicing',
    description: 'Play any playable, musical voicing. The chord complexity setting decides the chord types.',
    rule: 'Any playable voicing that follows the chord-tone, span and finger rules.',
    chordTypes: 'Uses the Chord complexity setting.',
  },
  {
    id: 'shell',
    label: 'Shell voicing',
    description: 'Three notes only: root, 3rd and 7th. Leave out the 5th and put the root in the bass.',
    rule: 'Play exactly three notes: root, 3rd and 7th. Leave out the 5th. The root is the lowest note.',
    chordTypes: 'Uses dominant, major and minor seventh chords.',
  },
  {
    id: 'drop2',
    label: 'Drop 2',
    description: 'Four chord tones on four neighbouring strings. Take a close voicing and drop the second-highest note by an octave.',
    rule: 'Play all four chord tones on four neighbouring strings in drop 2 order. The second-highest note of a close voicing drops one octave.',
    chordTypes: 'Uses seventh chords: dominant, major, minor, half-diminished and diminished.',
  },
  {
    id: 'drop3',
    label: 'Drop 3',
    description: 'Four chord tones with the bass on string 6 or 5, one skipped string, then three notes on the next strings.',
    rule: 'Take a close voicing and drop the third-highest note by an octave. Play the bass on string 6 or 5, skip one string, then play three notes on the next strings.',
    chordTypes: 'Uses seventh chords: dominant, major, minor, half-diminished and diminished.',
  },
  {
    id: 'close',
    label: 'Close voicing',
    description: 'Four chord tones in close position, all within one octave, on four neighbouring strings.',
    rule: 'Play all four chord tones within one octave in close position on four neighbouring strings.',
    chordTypes: 'Uses seventh chords: dominant, major, minor, half-diminished and diminished.',
  },
  {
    id: 'triad',
    label: 'Close triad',
    description: 'Three chord tones in close position on three neighbouring strings.',
    rule: 'Play all three chord tones in close position within one octave on three neighbouring strings.',
    chordTypes: 'Uses major, minor, diminished and augmented triads.',
  },
];

export const GUITAR_STYLE_LABELS: Record<GuitarStyle, string> = {
  any: 'Any voicing',
  shell: 'Shell voicing',
  drop2: 'Drop 2',
  drop3: 'Drop 3',
  close: 'Close voicing',
  triad: 'Close triad',
};

export const GUITAR_ROOTS: GuitarRoot[] = [
  { name: 'C', pc: 0 },
  { name: 'C♯', pc: 1 },
  { name: 'D', pc: 2 },
  { name: 'E♭', pc: 3 },
  { name: 'E', pc: 4 },
  { name: 'F', pc: 5 },
  { name: 'F♯', pc: 6 },
  { name: 'G', pc: 7 },
  { name: 'A♭', pc: 8 },
  { name: 'A', pc: 9 },
  { name: 'B♭', pc: 10 },
  { name: 'B', pc: 11 },
];

function tone(
  semitone: number,
  role: GuitarToneRole,
  label: string,
  required = false,
): GuitarTone {
  return { semitone, role, label, required };
}

const ROOT = tone(0, 'root', 'root', true);
const MAJOR_THIRD = tone(4, 'third', '3rd', true);
const MINOR_THIRD = tone(3, 'third', '3rd', true);
const FIFTH = tone(7, 'fifth', '5th');
const FLAT_FIFTH = tone(6, 'fifth', '♭5', true);
const SHARP_FIFTH = tone(8, 'fifth', '♯5', true);
const SEVENTH = tone(10, 'seventh', '7th', true);
const MAJOR_SEVENTH = tone(11, 'seventh', '7th', true);
const DIM_SEVENTH = tone(9, 'seventh', '7th', true);
const NINTH = tone(2, 'ninth', '9th');
const ELEVENTH = tone(5, 'eleventh', '11th');
const THIRTEENTH = tone(9, 'thirteenth', '13th');

export const GUITAR_CHORD_DEFS: GuitarChordDef[] = [
  // Triads
  { id: 'major', symbol: '', name: 'Major triad', complexity: 'triads', tones: [ROOT, MAJOR_THIRD, FIFTH] },
  { id: 'minor', symbol: 'm', name: 'Minor triad', complexity: 'triads', tones: [ROOT, MINOR_THIRD, FIFTH] },
  {
    id: 'diminished',
    symbol: 'dim',
    name: 'Diminished triad',
    complexity: 'triads',
    tones: [ROOT, MINOR_THIRD, FLAT_FIFTH],
  },
  {
    id: 'augmented',
    symbol: 'aug',
    name: 'Augmented triad',
    complexity: 'triads',
    tones: [ROOT, MAJOR_THIRD, SHARP_FIFTH],
  },
  // Seventh chords
  {
    id: 'dom7',
    symbol: '7',
    name: 'Dominant 7th',
    complexity: 'sevenths',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH],
  },
  {
    id: 'maj7',
    symbol: 'maj7',
    name: 'Major 7th',
    complexity: 'sevenths',
    tones: [ROOT, MAJOR_THIRD, FIFTH, MAJOR_SEVENTH],
  },
  {
    id: 'min7',
    symbol: 'm7',
    name: 'Minor 7th',
    complexity: 'sevenths',
    tones: [ROOT, MINOR_THIRD, FIFTH, SEVENTH],
  },
  {
    id: 'halfdim7',
    symbol: 'm7♭5',
    name: 'Half-diminished 7th',
    complexity: 'sevenths',
    tones: [ROOT, MINOR_THIRD, FLAT_FIFTH, SEVENTH],
  },
  {
    id: 'dim7',
    symbol: 'dim7',
    name: 'Diminished 7th',
    complexity: 'sevenths',
    tones: [ROOT, MINOR_THIRD, FLAT_FIFTH, DIM_SEVENTH],
  },
  // Extensions and added tones
  {
    id: 'add9',
    symbol: 'add9',
    name: 'Added 9th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, tone(2, 'ninth', '9th', true)],
  },
  {
    id: 'madd9',
    symbol: 'madd9',
    name: 'Minor added 9th',
    complexity: 'extensions',
    tones: [ROOT, MINOR_THIRD, FIFTH, tone(2, 'ninth', '9th', true)],
  },
  {
    id: '6',
    symbol: '6',
    name: 'Major 6th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, tone(9, 'color', '6th', true)],
  },
  {
    id: 'm6',
    symbol: 'm6',
    name: 'Minor 6th',
    complexity: 'extensions',
    tones: [ROOT, MINOR_THIRD, FIFTH, tone(9, 'color', '6th', true)],
  },
  {
    id: '69',
    symbol: '6/9',
    name: 'Six-nine',
    complexity: 'extensions',
    tones: [
      ROOT,
      MAJOR_THIRD,
      FIFTH,
      tone(9, 'color', '6th', true),
      tone(2, 'ninth', '9th', true),
    ],
  },
  {
    id: '9',
    symbol: '9',
    name: 'Dominant 9th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, tone(2, 'ninth', '9th', true)],
  },
  {
    id: 'maj9',
    symbol: 'maj9',
    name: 'Major 9th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, MAJOR_SEVENTH, tone(2, 'ninth', '9th', true)],
  },
  {
    id: 'm9',
    symbol: 'm9',
    name: 'Minor 9th',
    complexity: 'extensions',
    tones: [ROOT, MINOR_THIRD, FIFTH, SEVENTH, tone(2, 'ninth', '9th', true)],
  },
  {
    id: '11',
    symbol: '11',
    name: 'Dominant 11th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, NINTH, tone(5, 'eleventh', '11th', true)],
  },
  {
    id: 'm11',
    symbol: 'm11',
    name: 'Minor 11th',
    complexity: 'extensions',
    tones: [ROOT, MINOR_THIRD, FIFTH, SEVENTH, NINTH, tone(5, 'eleventh', '11th', true)],
  },
  {
    id: '13',
    symbol: '13',
    name: 'Dominant 13th',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, NINTH, ELEVENTH, { ...THIRTEENTH, required: true }],
  },
  {
    id: 'maj13',
    symbol: 'maj13',
    name: 'Major 13th',
    complexity: 'extensions',
    tones: [
      ROOT,
      MAJOR_THIRD,
      FIFTH,
      MAJOR_SEVENTH,
      NINTH,
      ELEVENTH,
      { ...THIRTEENTH, required: true },
    ],
  },
  {
    id: 'm13',
    symbol: 'm13',
    name: 'Minor 13th',
    complexity: 'extensions',
    tones: [ROOT, MINOR_THIRD, FIFTH, SEVENTH, NINTH, ELEVENTH, { ...THIRTEENTH, required: true }],
  },
  {
    id: '7b9',
    symbol: '7♭9',
    name: 'Dominant 7th flat 9',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, tone(1, 'ninth', '♭9', true)],
  },
  {
    id: '7s9',
    symbol: '7♯9',
    name: 'Dominant 7th sharp 9',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, tone(3, 'ninth', '♯9', true)],
  },
  {
    id: '7s11',
    symbol: '7♯11',
    name: 'Dominant 7th sharp 11',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, NINTH, tone(6, 'eleventh', '♯11', true)],
  },
  {
    id: 'maj7s11',
    symbol: 'maj7♯11',
    name: 'Major 7th sharp 11',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, MAJOR_SEVENTH, NINTH, tone(6, 'eleventh', '♯11', true)],
  },
  {
    id: '7b13',
    symbol: '7♭13',
    name: 'Dominant 7th flat 13',
    complexity: 'extensions',
    tones: [ROOT, MAJOR_THIRD, FIFTH, SEVENTH, NINTH, ELEVENTH, tone(8, 'thirteenth', '♭13', true)],
  },
];

const COMPLEXITY_RANK: Record<GuitarComplexity, number> = {
  triads: 0,
  sevenths: 1,
  extensions: 2,
};

export function chordsForComplexity(complexity: GuitarComplexity): GuitarChordDef[] {
  const max = COMPLEXITY_RANK[complexity] ?? 0;
  return GUITAR_CHORD_DEFS.filter((chord) => COMPLEXITY_RANK[chord.complexity] <= max);
}

export function guitarChordsForStyle(guitarStyle: GuitarStyle): GuitarChordDef[] {
  if (guitarStyle === 'any') return GUITAR_CHORD_DEFS;
  if (guitarStyle === 'shell') {
    return GUITAR_CHORD_DEFS.filter(
      (chord) => chord.id === 'dom7' || chord.id === 'maj7' || chord.id === 'min7',
    );
  }
  if (guitarStyle === 'triad') {
    return GUITAR_CHORD_DEFS.filter((chord) => chord.complexity === 'triads');
  }
  return GUITAR_CHORD_DEFS.filter(
    (chord) => chord.complexity === 'sevenths',
  );
}

const STYLE_TONE_ORDER: GuitarToneRole[] = ['root', 'third', 'fifth', 'seventh'];

function styleToneSemitones(chord: GuitarChordDef, count: 3 | 4): number[] | null {
  const roles = STYLE_TONE_ORDER.slice(0, count);
  const byRole = new Map(chord.tones.map((item) => [item.role, item.semitone]));
  const values = roles.map((role) => byRole.get(role));
  if (values.some((value) => value === undefined)) return null;
  return values as number[];
}

function closeInversions(tones: number[]): number[][] {
  const patterns: number[][] = [];
  for (let inversion = 0; inversion < tones.length; inversion += 1) {
    const close = tones
      .map((value, index) => (index < inversion ? value + 12 : value))
      .sort((a, b) => a - b);
    patterns.push(close);
  }
  return patterns;
}

function normalizeOffsets(offsets: number[]): number[] {
  const min = offsets[0];
  return offsets.map((value) => value - min);
}

function dropPattern(close: number[], dropFromTop: 2 | 3): number[] {
  const dropped = [...close];
  dropped[dropped.length - dropFromTop] -= 12;
  dropped.sort((a, b) => a - b);
  return normalizeOffsets(dropped);
}

type FourNoteStyle = 'drop2' | 'drop3' | 'close';

function styleOffsetPatterns(style: FourNoteStyle | 'triad', tones: number[]): number[][] {
  if (style === 'triad') return closeInversions(tones).map(normalizeOffsets);
  if (style === 'close') return closeInversions(tones).map(normalizeOffsets);
  if (style === 'drop2') return closeInversions(tones).map((close) => dropPattern(close, 2));
  return closeInversions(tones).map((close) => dropPattern(close, 3));
}

function sortedStringIndices(notes: EvaluatedGuitarNote[]): number[] {
  return notes.map((note) => note.stringIndex).sort((a, b) => a - b);
}

function isConsecutiveStrings(indices: number[]): boolean {
  return indices.every((value, index) => index === 0 || value === indices[index - 1] + 1);
}

function sameOffsets(a: number[], b: number[]): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index]);
}

function evaluateGuitarStyle(
  chord: GuitarChordDef,
  notes: EvaluatedGuitarNote[],
  guitarStyle: GuitarStyle,
): string[] {
  if (guitarStyle === 'any') return [];
  const issues: string[] = [];

  if (guitarStyle === 'shell') {
    const roles = notes.map((note) => note.role);
    const exactlyShell =
      notes.length === 3 &&
      roles.includes('root') &&
      roles.includes('third') &&
      roles.includes('seventh') &&
      !roles.includes('fifth');
    if (!exactlyShell) {
      issues.push('Shell voicings need exactly three notes: root, 3rd and 7th. Leave out the 5th.');
    }
    if (notes[0]?.role !== 'root') {
      issues.push('Shell voicings put the root in the bass.');
    }
    return issues;
  }

  if (guitarStyle === 'triad') {
    const tones = styleToneSemitones(chord, 3);
    const roles = new Set(notes.map((note) => note.role));
    if (
      notes.length !== 3 ||
      !tones ||
      !roles.has('root') ||
      !roles.has('third') ||
      !roles.has('fifth')
    ) {
      issues.push('Close triads need exactly three chord tones: root, 3rd and 5th.');
      return issues;
    }
    const offsets = notes.map((note) => note.midi - notes[0].midi);
    const patterns = styleOffsetPatterns('triad', tones);
    if (!patterns.some((pattern) => sameOffsets(pattern, offsets))) {
      issues.push('Not a close triad. Keep the three chord tones within one octave in thirds.');
    }
    const indices = sortedStringIndices(notes);
    if (indices.length !== 3 || !isConsecutiveStrings(indices)) {
      issues.push('Play close triads on three neighbouring strings.');
    }
    return issues;
  }

  const label = guitarStyle === 'drop2' ? 'Drop 2' : guitarStyle === 'drop3' ? 'Drop 3' : 'Close';
  const tones = styleToneSemitones(chord, 4);
  const roles = new Set(notes.map((note) => note.role));
  if (
    notes.length !== 4 ||
    !tones ||
    !roles.has('root') ||
    !roles.has('third') ||
    !roles.has('fifth') ||
    !roles.has('seventh')
  ) {
    issues.push(`${label} voicings need all four chord tones: root, 3rd, 5th and 7th.`);
    return issues;
  }
  const offsets = notes.map((note) => note.midi - notes[0].midi);
  const patterns = styleOffsetPatterns(guitarStyle, tones);
  if (!patterns.some((pattern) => sameOffsets(pattern, offsets))) {
    issues.push(
      guitarStyle === 'drop2'
        ? 'Not a drop 2 voicing. Lower the second-highest note of a close voicing by an octave.'
        : guitarStyle === 'drop3'
          ? 'Not a drop 3 voicing. Lower the third-highest note of a close voicing by an octave.'
          : 'Not a close voicing. Keep all four chord tones within one octave.',
    );
  }
  const indices = sortedStringIndices(notes);
  if (guitarStyle === 'drop3') {
    const key = indices.join(',');
    if (key !== '1,2,3,5' && key !== '0,1,2,4') {
      issues.push(
        'Play drop 3 voicings with the bass on string 6 or 5, skip one string, then play three notes on the next strings.',
      );
    }
  } else if (indices.length !== 4 || !isConsecutiveStrings(indices)) {
    issues.push(
      guitarStyle === 'drop2'
        ? 'Play drop 2 voicings on four neighbouring strings.'
        : 'Play close voicings on four neighbouring strings.',
    );
  }
  return issues;
}

export function pickGuitarQuestion(
  complexity: GuitarComplexity,
  previousSymbol: string | null = null,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
  germanNoteNames = false,
  guitarStyle: GuitarStyle = 'any',
): { root: GuitarRoot; chord: GuitarChordDef; chordSymbol: string } {
  const chords =
    guitarStyle === 'any' ? chordsForComplexity(complexity) : guitarChordsForStyle(guitarStyle);
  const randomPick = () => ({
    root: GUITAR_ROOTS[Math.floor(Math.random() * GUITAR_ROOTS.length)],
    chord: chords[Math.floor(Math.random() * chords.length)],
  });
  let picked = randomPick();
  let chordSymbol = guitarChordSymbol(picked.root, picked.chord, style, germanNoteNames);
  const viable = (root: GuitarRoot, chord: GuitarChordDef) =>
    guitarStyle === 'any' || findGuitarStyleVoicing(root, chord, guitarStyle) !== null;

  for (let tries = 0; tries < 60; tries += 1) {
    if (!viable(picked.root, picked.chord)) {
      picked = randomPick();
      chordSymbol = guitarChordSymbol(picked.root, picked.chord, style, germanNoteNames);
      continue;
    }
    if (chordSymbol === previousSymbol && tries < 40) {
      picked = randomPick();
      chordSymbol = guitarChordSymbol(picked.root, picked.chord, style, germanNoteNames);
      continue;
    }
    break;
  }
  return { ...picked, chordSymbol };
}

const SHARP_NAMES = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'];
const FLAT_NAMES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];
const LETTER_NAMES = ['C', 'D', 'E', 'F', 'G', 'A', 'B'];
const NATURAL_PCS = [0, 2, 4, 5, 7, 9, 11];
const ROLE_LETTER_OFFSET: Record<GuitarToneRole, number> = {
  root: 0,
  third: 2,
  fifth: 4,
  seventh: 6,
  ninth: 1,
  eleventh: 3,
  thirteenth: 5,
  color: 5,
};

export function guitarNoteName(pc: number, useFlats: boolean, germanNoteNames = false): string {
  const index = ((pc % 12) + 12) % 12;
  const name = useFlats ? FLAT_NAMES[index] : SHARP_NAMES[index];
  return displayNoteName(name, germanNoteNames);
}

// Spell a chord tone with the letter its chord degree needs, so C7 shows B♭
// and C7♯9 shows D♯.
export function spellChordTone(root: GuitarRoot, chordTone: GuitarTone): string {
  const rootLetterIndex = Math.max(0, LETTER_NAMES.indexOf(root.name[0]));
  const letterIndex = (rootLetterIndex + ROLE_LETTER_OFFSET[chordTone.role]) % 7;
  const naturalPc = NATURAL_PCS[letterIndex];
  const desiredPc = ((root.pc + chordTone.semitone) % 12 + 12) % 12;
  let difference = (desiredPc - naturalPc + 12) % 12;
  if (difference > 6) difference -= 12;
  const accidental =
    difference === 1
      ? '♯'
      : difference === -1
        ? '♭'
        : difference === 2
          ? '𝄪'
          : difference === -2
            ? '𝄫'
            : '';
  if (Math.abs(difference) > 2) return guitarNoteName(desiredPc, root.name.includes('♭'));
  return `${LETTER_NAMES[letterIndex]}${accidental}`;
}

export function chordToneSpellingMap(
  root: GuitarRoot,
  chord: GuitarChordDef,
  germanNoteNames = false,
): Map<number, string> {
  const map = new Map<number, string>();
  for (const item of chord.tones) {
    map.set(
      (root.pc + item.semitone) % 12,
      displayNoteName(spellChordTone(root, item), germanNoteNames),
    );
  }
  return map;
}

export function guitarChordSymbol(
  root: GuitarRoot,
  chord: GuitarChordDef,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
  germanNoteNames = false,
): string {
  return `${displayNoteName(root.name, germanNoteNames)}${formatChordSuffix(
    chord.id as ChordSuffixId,
    style,
  )}`;
}

export function requiredToneLabels(
  root: GuitarRoot,
  chord: GuitarChordDef,
  germanNoteNames = false,
): string[] {
  return chord.tones
    .filter((item) => item.required)
    .map(
      (item) =>
        `${displayNoteName(spellChordTone(root, item), germanNoteNames)} (${item.label})`,
    );
}

// Check a fretboard voicing against playability and chord-tone heuristics.
export function evaluateGuitarVoicing(
  root: GuitarRoot,
  chord: GuitarChordDef,
  voicing: GuitarVoicingNote[],
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
  germanNoteNames = false,
  guitarStyle: GuitarStyle = 'any',
): GuitarVoicingResult {
  const symbol = guitarChordSymbol(root, chord, style, germanNoteNames);
  const useFlats = root.name.includes('♭') || chord.symbol.includes('♭');
  const issues: string[] = [];

  const seenStrings = new Set<number>();
  const validVoicing: GuitarVoicingNote[] = [];
  for (const note of voicing) {
    if (
      !Number.isInteger(note.stringIndex) ||
      note.stringIndex < 0 ||
      note.stringIndex >= GUITAR_STRINGS.length ||
      !Number.isInteger(note.fret) ||
      note.fret < 0 ||
      note.fret > 12
    ) {
      continue;
    }
    if (seenStrings.has(note.stringIndex)) {
      if (!issues.includes('Play only one note on each string.')) {
        issues.push('Play only one note on each string.');
      }
      continue;
    }
    seenStrings.add(note.stringIndex);
    validVoicing.push(note);
  }

  const toneByPc = new Map<number, GuitarTone>();
  for (const item of chord.tones) {
    toneByPc.set((root.pc + item.semitone) % 12, item);
  }
  const spelling = chordToneSpellingMap(root, chord, germanNoteNames);

  const notes: EvaluatedGuitarNote[] = validVoicing
    .map((note) => {
      const midi = GUITAR_STRINGS[note.stringIndex].openMidi + note.fret;
      const pc = ((midi % 12) + 12) % 12;
      const noteName = spelling.get(pc) ?? guitarNoteName(pc, useFlats, germanNoteNames);
      const octave = Math.floor(midi / 12) - 1;
      return {
        ...note,
        midi,
        pc,
        noteName,
        display: `${noteName}${octave}`,
        role: toneByPc.get(pc)?.role,
      };
    })
    .sort((a, b) => a.midi - b.midi);

  if (notes.length === 0) {
    return { valid: false, issues: ['Place at least three notes on the fretboard.'], notes };
  }

  const playedPcs = new Set(notes.map((note) => note.pc));
  const outside = Array.from(
    new Set(notes.filter((note) => !toneByPc.has(note.pc)).map((note) => note.noteName)),
  );
  if (outside.length > 0) {
    issues.push(`Not a chord tone of ${symbol}: ${outside.join(', ')}.`);
  }

  const missing = chord.tones
    .filter((item) => item.required)
    .filter((item) => !playedPcs.has((root.pc + item.semitone) % 12))
    .map(
      (item) =>
        `${displayNoteName(spellChordTone(root, item), germanNoteNames)} (${item.label})`,
    );
  if (missing.length > 0) {
    issues.push(`Missing required chord tones: ${missing.join(', ')}.`);
  }

  const chordToneCount = Array.from(playedPcs).filter((pc) => toneByPc.has(pc)).length;
  if (chordToneCount < 3) {
    issues.push('Play at least three different chord tones.');
  }

  // Doubling the third is common in open chords (G major, Cadd9), so only the
  // seventh is kept single.
  const seventh = chord.tones.find((entry) => entry.role === 'seventh');
  if (seventh) {
    const pc = (root.pc + seventh.semitone) % 12;
    const count = notes.filter((note) => note.pc === pc).length;
    if (count > 1) {
      issues.push(
        `Avoid doubling the 7th (${displayNoteName(spellChordTone(root, seventh), germanNoteNames)}).`,
      );
    }
  }

  if (guitarStyle !== 'any') {
    issues.push(...evaluateGuitarStyle(chord, notes, guitarStyle));
  }

  const fretted = notes.filter((note) => note.fret > 0);
  if (fretted.length > 0) {
    const frets = fretted.map((note) => note.fret);
    const minFret = Math.min(...frets);
    const maxFret = Math.max(...frets);
    const span = maxFret - minFret;
    if (span > 3) {
      issues.push(
        `Fret span is ${span + 1} frets; keep fretted notes within 4 frets.`,
      );
    }
    if (fretted.length > 4) {
      const counts = new Map<number, number>();
      for (const fret of frets) counts.set(fret, (counts.get(fret) ?? 0) + 1);
      const barre = Math.max(...counts.values()) >= 3;
      if (!barre) {
        issues.push('Too many fretted notes without a barre; use at most four fingers or barre one fret.');
      }
    }
  }

  return { valid: issues.length === 0, issues, notes };
}

const styleVoicingCache = new Map<string, GuitarVoicingNote[] | null>();

function styleStringSets(guitarStyle: GuitarStyle): number[][] {
  if (guitarStyle === 'shell') {
    const sets: number[][] = [];
    for (let a = 0; a < 6; a += 1) {
      for (let b = a + 1; b < 6; b += 1) {
        for (let c = b + 1; c < 6; c += 1) {
          sets.push([a, b, c]);
        }
      }
    }
    return sets;
  }
  if (guitarStyle === 'drop3') return [[1, 2, 3, 5], [0, 1, 2, 4]];
  if (guitarStyle === 'triad') return [[0, 1, 2], [1, 2, 3], [2, 3, 4], [3, 4, 5]];
  return [[0, 1, 2, 3], [1, 2, 3, 4], [2, 3, 4, 5]];
}

// Find a playable shape for a required voicing style. Used to make sure each
// generated question has at least one valid answer.
export function findGuitarStyleVoicing(
  root: GuitarRoot,
  chord: GuitarChordDef,
  guitarStyle: GuitarStyle,
): GuitarVoicingNote[] | null {
  if (guitarStyle === 'any') return null;
  const cacheKey = `${guitarStyle}-${root.pc}-${chord.id}`;
  if (styleVoicingCache.has(cacheKey)) return styleVoicingCache.get(cacheKey) ?? null;

  const allowedRoles =
    guitarStyle === 'shell'
      ? new Set<GuitarToneRole>(['root', 'third', 'seventh'])
      : null;
  const chordFrets: { fret: number; role: GuitarToneRole }[][] = [];
  for (let stringIndex = 0; stringIndex < GUITAR_STRINGS.length; stringIndex += 1) {
    const options: { fret: number; role: GuitarToneRole }[] = [];
    for (const tone of chord.tones) {
      if (allowedRoles && !allowedRoles.has(tone.role)) continue;
      const pc = (root.pc + tone.semitone) % 12;
      for (let fret = 0; fret <= 12; fret += 1) {
        if (((GUITAR_STRINGS[stringIndex].openMidi + fret) % 12) === pc) {
          options.push({ fret, role: tone.role });
        }
      }
    }
    options.sort((a, b) => a.fret - b.fret);
    chordFrets.push(options);
  }

  let found: GuitarVoicingNote[] | null = null;
  const current: GuitarVoicingNote[] = [];
  for (const stringSet of styleStringSets(guitarStyle)) {
    const search = (position: number, minFret: number | null, maxFret: number | null): boolean => {
      if (position === stringSet.length) {
        const result = evaluateGuitarVoicing(
          root,
          chord,
          current,
          DEFAULT_CHORD_SYMBOL_STYLE,
          false,
          guitarStyle,
        );
        if (result.valid) {
          found = current.map((note) => ({ ...note }));
          return true;
        }
        return false;
      }
      const stringIndex = stringSet[position];
      for (const option of chordFrets[stringIndex]) {
        let nextMin = minFret;
        let nextMax = maxFret;
        if (option.fret > 0) {
          nextMin = nextMin === null ? option.fret : Math.min(nextMin, option.fret);
          nextMax = nextMax === null ? option.fret : Math.max(nextMax, option.fret);
          if (nextMax - nextMin > 3) continue;
        }
        current.push({ stringIndex, fret: option.fret });
        if (search(position + 1, nextMin, nextMax)) return true;
        current.pop();
      }
      return false;
    };
    if (search(0, null, null)) break;
  }

  styleVoicingCache.set(cacheKey, found);
  return found;
}
