import {
  DEFAULT_CHORD_SYMBOL_STYLE,
  type ChordSymbolStyle,
} from './theory';

export type ChordSuffixId =
  | 'major'
  | 'minor'
  | 'diminished'
  | 'augmented'
  | 'dom7'
  | 'maj7'
  | 'min7'
  | 'halfdim7'
  | 'dim7'
  | 'add9'
  | 'madd9'
  | '6'
  | 'm6'
  | '69'
  | '9'
  | 'maj9'
  | 'm9'
  | '11'
  | 'm11'
  | '13'
  | 'maj13'
  | 'm13'
  | '7b9'
  | '7s9'
  | '7s11'
  | 'maj7s11'
  | '7b13';

export interface ChordSymbolSettingRow {
  key: keyof ChordSymbolStyle;
  label: string;
  help: string;
  options: { value: string; label: string }[];
}

// Each option shows an example chord with root C, so the preview is exact.
export const CHORD_SYMBOL_SETTING_ROWS: ChordSymbolSettingRow[] = [
  {
    key: 'major',
    label: 'Major triad',
    help: 'Major chords with no extra tone.',
    options: [
      { value: 'none', label: 'C' },
      { value: 'maj', label: 'Cmaj' },
      { value: 'M', label: 'CM' },
    ],
  },
  {
    key: 'minor',
    label: 'Minor triad',
    help: 'Minor chords, minor 6th and minor added 9th.',
    options: [
      { value: 'm', label: 'Cm' },
      { value: 'min', label: 'Cmin' },
      { value: '−', label: 'C−' },
    ],
  },
  {
    key: 'major7',
    label: 'Major 7th',
    help: 'Major 7th, major 9th and major 13th chords.',
    options: [
      { value: 'maj7', label: 'Cmaj7' },
      { value: 'M7', label: 'CM7' },
      { value: 'Δ7', label: 'CΔ7' },
    ],
  },
  {
    key: 'minor7',
    label: 'Minor 7th',
    help: 'Minor 7th, minor 9th, minor 11th and minor 13th chords.',
    options: [
      { value: 'm7', label: 'Cm7' },
      { value: 'min7', label: 'Cmin7' },
      { value: '−7', label: 'C−7' },
    ],
  },
  {
    key: 'diminished',
    label: 'Diminished triad',
    help: 'Diminished chords with three notes.',
    options: [
      { value: 'dim', label: 'Cdim' },
      { value: '°', label: 'C°' },
    ],
  },
  {
    key: 'augmented',
    label: 'Augmented triad',
    help: 'Augmented chords with three notes.',
    options: [
      { value: 'aug', label: 'Caug' },
      { value: '+', label: 'C+' },
    ],
  },
  {
    key: 'halfdim7',
    label: 'Half-diminished 7th',
    help: 'Half-diminished seventh chords.',
    options: [
      { value: 'm7♭5', label: 'Cm7♭5' },
      { value: 'ø7', label: 'Cø7' },
    ],
  },
  {
    key: 'dim7',
    label: 'Diminished 7th',
    help: 'Diminished seventh chords.',
    options: [
      { value: 'dim7', label: 'Cdim7' },
      { value: '°7', label: 'C°7' },
    ],
  },
];

export function sanitizeChordSymbolStyle(raw: unknown): ChordSymbolStyle {
  const result: ChordSymbolStyle = { ...DEFAULT_CHORD_SYMBOL_STYLE };
  if (!raw || typeof raw !== 'object') return result;
  const source = raw as Record<string, unknown>;
  for (const row of CHORD_SYMBOL_SETTING_ROWS) {
    const value = source[row.key];
    if (typeof value === 'string' && row.options.some((option) => option.value === value)) {
      (result as Record<string, string>)[row.key] = value;
    }
  }
  return result;
}

function major7Prefix(style: ChordSymbolStyle): string {
  return style.major7.slice(0, -1);
}

function minor7Prefix(style: ChordSymbolStyle): string {
  return style.minor7.slice(0, -1);
}

// Return the suffix of a chord symbol, such as "m7" or "maj7", in the chosen style.
export function formatChordSuffix(
  id: ChordSuffixId,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
): string {
  switch (id) {
    case 'major':
      return style.major === 'none' ? '' : style.major;
    case 'minor':
      return style.minor;
    case 'diminished':
      return style.diminished;
    case 'augmented':
      return style.augmented;
    case 'dom7':
      return '7';
    case 'maj7':
      return style.major7;
    case 'min7':
      return style.minor7;
    case 'halfdim7':
      return style.halfdim7;
    case 'dim7':
      return style.dim7;
    case 'add9':
      return 'add9';
    case 'madd9':
      return `${style.minor}add9`;
    case '6':
      return '6';
    case 'm6':
      return `${style.minor}6`;
    case '69':
      return '6/9';
    case '9':
      return '9';
    case 'maj9':
      return `${major7Prefix(style)}9`;
    case 'm9':
      return `${minor7Prefix(style)}9`;
    case '11':
      return '11';
    case 'm11':
      return `${minor7Prefix(style)}11`;
    case '13':
      return '13';
    case 'maj13':
      return `${major7Prefix(style)}13`;
    case 'm13':
      return `${minor7Prefix(style)}13`;
    case '7b9':
      return '7♭9';
    case '7s9':
      return '7♯9';
    case '7s11':
      return '7♯11';
    case 'maj7s11':
      return `${style.major7}♯11`;
    case '7b13':
      return '7♭13';
  }
}

export function formatChordSymbol(
  rootName: string,
  id: ChordSuffixId,
  style: ChordSymbolStyle = DEFAULT_CHORD_SYMBOL_STYLE,
): string {
  return `${rootName}${formatChordSuffix(id, style)}`;
}
