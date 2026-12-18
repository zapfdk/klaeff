import {
  DEFAULT_CHORD_SYMBOL_STYLE,
  GUITAR_STRINGS,
  displayNoteName,
  type ChordSymbolStyle,
  type GuitarComplexity,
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

export function pickGuitarQuestion(
  complexity: GuitarComplexity,
  previousSymbol: string | null = null,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
  germanNoteNames = false,
): { root: GuitarRoot; chord: GuitarChordDef; chordSymbol: string } {
  const chords = chordsForComplexity(complexity);
  let root = GUITAR_ROOTS[Math.floor(Math.random() * GUITAR_ROOTS.length)];
  let chord = chords[Math.floor(Math.random() * chords.length)];
  let chordSymbol = guitarChordSymbol(root, chord, style, germanNoteNames);
  for (let tries = 0; tries < 20 && chordSymbol === previousSymbol; tries += 1) {
    root = GUITAR_ROOTS[Math.floor(Math.random() * GUITAR_ROOTS.length)];
    chord = chords[Math.floor(Math.random() * chords.length)];
    chordSymbol = guitarChordSymbol(root, chord, style, germanNoteNames);
  }
  return { root, chord, chordSymbol };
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

  const bass = notes[0];
  const fifth = chord.tones.find((entry) => entry.role === 'fifth');
  const bassAllowed =
    bass.pc === root.pc || (fifth !== undefined && bass.pc === (root.pc + fifth.semitone) % 12);
  if (toneByPc.has(bass.pc) && !bassAllowed) {
    issues.push(`The lowest note should be the root or fifth of ${symbol}.`);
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
