import { RHYTHM_LEVELS, RHYTHM_MEASURES, RHYTHM_METERS, RHYTHM_TEMPOS } from './exercises';
import { GUITAR_COMPLEXITY_LABELS, GUITAR_STYLE_LABELS } from './guitar';
import {
  ALL_KEYS,
  CLEF_IDS,
  DEFAULT_SETTINGS,
  INTERVAL_ORDER,
  MAX_LEDGER_LINES,
  MIN_INTERVALS,
  PRESETS,
  keysForFlavor,
  normalizeIntervals,
  type CategoryId,
  type ChordPool,
  type ChordSet,
  type ClefSetting,
  type Direction,
  type GuitarComplexity,
  type GuitarStyle,
  type IntervalId,
  type KeyFlavor,
  type KeyMode,
  type NoteInputMode,
  type RhythmLevel,
  type RhythmMeasures,
  type RhythmMeter,
  type Settings,
} from './theory';

export const CATEGORY_ORDER: CategoryId[] = [
  'intervals',
  'note-reading',
  'chords',
  'guitar-voicings',
  'rhythm',
  'key-signatures',
];

export interface ModeOptions {
  intervals?: IntervalId[];
  direction?: Direction;
  clef?: ClefSetting;
  maxLedgerLines?: number;
  noteAccidentals?: boolean;
  noteInput?: NoteInputMode;
  noteOctave?: boolean;
  chordSet?: ChordSet;
  chordPool?: ChordPool;
  guitarComplexity?: GuitarComplexity;
  guitarStyle?: GuitarStyle;
  rhythmLevel?: RhythmLevel;
  rhythmBpm?: number;
  rhythmMeter?: RhythmMeter;
  rhythmMeasures?: RhythmMeasures;
  rhythmClick?: boolean;
  rhythmSwing?: boolean;
  rhythmDifferentNotes?: boolean;
  rhythmTriplets?: boolean;
  rhythmRests?: boolean;
  rhythmTies?: boolean;
  keyMode?: KeyMode;
  keyFlavor?: KeyFlavor;
  fixedKey?: string;
}

export interface ScheduleMode {
  category: CategoryId;
  minutes: number;
  options: ModeOptions;
}

export interface TrainingSchedule {
  id: string;
  name: string;
  templateId: string | null;
  sessionMinutes: number;
  modes: ScheduleMode[];
}

export type ScheduleLevel = 'Beginner' | 'Intermediate' | 'Advanced' | 'All levels';

export interface ScheduleTemplate {
  id: string;
  name: string;
  level: ScheduleLevel;
  focus: string;
  description: string;
  sessionMinutes: number;
  modes: ScheduleMode[];
}

const VALID_CLEFS: ClefSetting[] = [...CLEF_IDS, 'mixed'];
const VALID_DIRECTIONS: Direction[] = ['up', 'down', 'mixed', 'together'];
const VALID_NOTE_INPUTS: NoteInputMode[] = ['buttons', 'piano', 'fretboard', 'midi', 'audio'];
const VALID_CHORD_SETS: ChordSet[] = ['triads', 'mixed', 'sevenths'];
const VALID_CHORD_POOLS: ChordPool[] = ['diatonic', 'both', 'non-diatonic'];
const VALID_KEY_FLAVORS: KeyFlavor[] = ['major', 'minor', 'both'];
const VALID_GUITAR_STYLES: GuitarStyle[] = ['any', 'shell', 'drop2', 'drop3', 'close', 'triad'];

function optionsFromSettings(category: CategoryId, settings: Settings): ModeOptions {
  switch (category) {
    case 'intervals':
      return {
        intervals: normalizeIntervals(settings.intervals),
        direction: settings.direction,
        clef: settings.clef,
        maxLedgerLines: settings.maxLedgerLines,
        keyMode: settings.keyMode,
        fixedKey: settings.fixedKey,
      };
    case 'note-reading':
      return {
        clef: settings.clef,
        maxLedgerLines: settings.maxLedgerLines,
        noteAccidentals: settings.noteAccidentals,
        noteInput: settings.noteInput,
        noteOctave: settings.noteOctave,
        keyMode: settings.keyMode,
        keyFlavor: settings.keyFlavor,
        fixedKey: settings.fixedKey,
      };
    case 'chords':
      return {
        chordSet: settings.chordSet,
        chordPool: settings.chordPool,
        clef: settings.clef,
        keyMode: settings.keyMode,
        keyFlavor: settings.keyFlavor,
        fixedKey: settings.fixedKey,
      };
    case 'guitar-voicings':
      return { guitarComplexity: settings.guitarComplexity, guitarStyle: settings.guitarStyle };
    case 'rhythm':
      return {
        rhythmLevel: settings.rhythmLevel,
        rhythmBpm: settings.rhythmBpm,
        rhythmMeter: settings.rhythmMeter,
        rhythmMeasures: settings.rhythmMeasures,
        rhythmClick: settings.rhythmClick,
        rhythmSwing: settings.rhythmSwing,
        rhythmDifferentNotes: settings.rhythmDifferentNotes,
        rhythmTriplets: settings.rhythmTriplets,
        rhythmRests: settings.rhythmRests,
        rhythmTies: settings.rhythmTies,
      };
    default:
      return {
        keyMode: settings.keyMode,
        keyFlavor: settings.keyFlavor,
        fixedKey: settings.fixedKey,
      };
  }
}

export function defaultModeOptions(category: CategoryId, settings: Settings = DEFAULT_SETTINGS): ModeOptions {
  return optionsFromSettings(category, settings);
}

// Put a mode's options onto a copy of the current settings.
export function applyModeOptions(base: Settings, category: CategoryId, options: ModeOptions): Settings {
  const next: Settings = {
    ...base,
    category,
    intervals: [...base.intervals],
  };
  if (options.intervals && options.intervals.length >= MIN_INTERVALS) {
    next.intervals = normalizeIntervals(options.intervals);
  }
  if (options.direction && VALID_DIRECTIONS.includes(options.direction)) next.direction = options.direction;
  if (options.clef && VALID_CLEFS.includes(options.clef)) next.clef = options.clef;
  if (
    typeof options.maxLedgerLines === 'number' &&
    Number.isInteger(options.maxLedgerLines) &&
    options.maxLedgerLines >= 0 &&
    options.maxLedgerLines <= MAX_LEDGER_LINES
  ) {
    next.maxLedgerLines = options.maxLedgerLines;
  }
  if (typeof options.noteAccidentals === 'boolean') next.noteAccidentals = options.noteAccidentals;
  if (options.noteInput && VALID_NOTE_INPUTS.includes(options.noteInput)) next.noteInput = options.noteInput;
  if (typeof options.noteOctave === 'boolean') next.noteOctave = options.noteOctave;
  if (options.chordSet && VALID_CHORD_SETS.includes(options.chordSet)) next.chordSet = options.chordSet;
  if (options.chordPool && VALID_CHORD_POOLS.includes(options.chordPool)) {
    next.chordPool = options.chordPool;
  }
  if (
    options.guitarComplexity === 'triads' ||
    options.guitarComplexity === 'sevenths' ||
    options.guitarComplexity === 'extensions'
  ) {
    next.guitarComplexity = options.guitarComplexity;
  }
  if (options.guitarStyle && VALID_GUITAR_STYLES.includes(options.guitarStyle)) {
    next.guitarStyle = options.guitarStyle;
  }
  if (options.rhythmLevel && RHYTHM_LEVELS.some((level) => level.id === options.rhythmLevel)) {
    next.rhythmLevel = options.rhythmLevel;
  }
  if (
    typeof options.rhythmBpm === 'number' &&
    RHYTHM_TEMPOS.some((item) => item.bpm === options.rhythmBpm)
  ) {
    next.rhythmBpm = options.rhythmBpm;
  }
  if (options.rhythmMeter !== undefined && RHYTHM_METERS.some((item) => item.id === options.rhythmMeter)) {
    next.rhythmMeter = options.rhythmMeter;
  }
  if (
    options.rhythmMeasures !== undefined &&
    RHYTHM_MEASURES.some((item) => item.id === options.rhythmMeasures)
  ) {
    next.rhythmMeasures = options.rhythmMeasures;
  }
  if (typeof options.rhythmClick === 'boolean') next.rhythmClick = options.rhythmClick;
  if (typeof options.rhythmSwing === 'boolean') next.rhythmSwing = options.rhythmSwing;
  if (typeof options.rhythmDifferentNotes === 'boolean') {
    next.rhythmDifferentNotes = options.rhythmDifferentNotes;
  }
  if (typeof options.rhythmTriplets === 'boolean') next.rhythmTriplets = options.rhythmTriplets;
  if (typeof options.rhythmRests === 'boolean') next.rhythmRests = options.rhythmRests;
  if (typeof options.rhythmTies === 'boolean') next.rhythmTies = options.rhythmTies;
  if (options.keyMode === 'fixed' || options.keyMode === 'random') next.keyMode = options.keyMode;
  if (options.keyFlavor && VALID_KEY_FLAVORS.includes(options.keyFlavor)) next.keyFlavor = options.keyFlavor;
  if (typeof options.fixedKey === 'string' && ALL_KEYS.some((key) => key.id === options.fixedKey)) {
    next.fixedKey = options.fixedKey;
  }
  // Keep the fixed key valid for the chosen key flavor.
  const pool = keysForFlavor(next.keyFlavor);
  if (!pool.some((key) => key.id === next.fixedKey)) next.fixedKey = pool[0].id;
  return next;
}

export function cloneModeOptions(options: ModeOptions): ModeOptions {
  return {
    ...options,
    intervals: options.intervals ? [...options.intervals] : undefined,
  };
}

const STARTER_INTERVALS = PRESETS.starter;

const rawTemplates: (Omit<ScheduleTemplate, 'modes'> & {
  modes: { category: CategoryId; minutes: number; options: ModeOptions }[];
})[] = [
  {
    id: 'first-steps',
    name: 'First steps',
    level: 'Beginner',
    focus: 'Staff basics',
    description: 'Simple treble-clef notes, starter intervals and slow quarter notes.',
    sessionMinutes: 10,
    modes: [
      {
        category: 'note-reading',
        minutes: 5,
        options: {
          clef: 'treble',
          maxLedgerLines: 1,
          noteAccidentals: false,
          noteInput: 'buttons',
          noteOctave: false,
          keyMode: 'fixed',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'intervals',
        minutes: 3,
        options: {
          intervals: [...STARTER_INTERVALS],
          direction: 'up',
          clef: 'treble',
          maxLedgerLines: 1,
          keyMode: 'fixed',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'rhythm',
        minutes: 2,
        options: {
          rhythmLevel: 1,
          rhythmBpm: 60,
          rhythmMeter: 'auto',
          rhythmClick: true,
          rhythmSwing: false,
        },
      },
    ],
  },
  {
    id: 'note-reading-focus',
    name: 'Note reading focus',
    level: 'Beginner',
    focus: 'Read every note',
    description: 'Extra note reading with accidentals, plus key signatures and interval checks.',
    sessionMinutes: 15,
    modes: [
      {
        category: 'note-reading',
        minutes: 8,
        options: {
          clef: 'mixed',
          maxLedgerLines: 2,
          noteAccidentals: true,
          noteInput: 'buttons',
          noteOctave: false,
          keyMode: 'random',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'key-signatures',
        minutes: 4,
        options: { keyMode: 'random', keyFlavor: 'major', fixedKey: 'C' },
      },
      {
        category: 'intervals',
        minutes: 3,
        options: {
          intervals: [...PRESETS.starter],
          direction: 'up',
          clef: 'treble',
          maxLedgerLines: 2,
          keyMode: 'random',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
    ],
  },
  {
    id: 'interval-eye',
    name: 'Interval eye',
    level: 'Intermediate',
    focus: 'Intervals and ears',
    description: 'Common intervals up, down and together across several keys and clefs.',
    sessionMinutes: 15,
    modes: [
      {
        category: 'intervals',
        minutes: 8,
        options: {
          intervals: [...PRESETS.common],
          direction: 'mixed',
          clef: 'mixed',
          maxLedgerLines: 2,
          keyMode: 'random',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'note-reading',
        minutes: 4,
        options: {
          clef: 'mixed',
          maxLedgerLines: 2,
          noteAccidentals: true,
          noteInput: 'piano',
          noteOctave: false,
          keyMode: 'random',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'key-signatures',
        minutes: 3,
        options: { keyMode: 'random', keyFlavor: 'major', fixedKey: 'C' },
      },
    ],
  },
  {
    id: 'chord-workshop',
    name: 'Chord workshop',
    level: 'Intermediate',
    focus: 'Triads and 7ths',
    description: 'Mixed triads and seventh chords, with key signatures and intervals alongside.',
    sessionMinutes: 15,
    modes: [
      {
        category: 'chords',
        minutes: 8,
        options: { chordSet: 'mixed', clef: 'treble', keyMode: 'random', keyFlavor: 'major', fixedKey: 'C' },
      },
      {
        category: 'key-signatures',
        minutes: 4,
        options: { keyMode: 'random', keyFlavor: 'major', fixedKey: 'C' },
      },
      {
        category: 'intervals',
        minutes: 3,
        options: {
          intervals: [...PRESETS.common],
          direction: 'up',
          clef: 'treble',
          maxLedgerLines: 2,
          keyMode: 'random',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
    ],
  },
  {
    id: 'rhythm-lab',
    name: 'Rhythm lab',
    level: 'Intermediate',
    focus: 'Tap and count',
    description: 'Eighth notes at a medium tempo, with a short warm-up in notes and intervals.',
    sessionMinutes: 12,
    modes: [
      {
        category: 'rhythm',
        minutes: 7,
        options: {
          rhythmLevel: 2,
          rhythmBpm: 80,
          rhythmMeter: 'auto',
          rhythmClick: true,
          rhythmSwing: false,
        },
      },
      {
        category: 'note-reading',
        minutes: 3,
        options: {
          clef: 'treble',
          maxLedgerLines: 1,
          noteAccidentals: false,
          noteInput: 'buttons',
          noteOctave: false,
          keyMode: 'fixed',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
      {
        category: 'intervals',
        minutes: 2,
        options: {
          intervals: [...PRESETS.starter],
          direction: 'up',
          clef: 'treble',
          maxLedgerLines: 1,
          keyMode: 'fixed',
          keyFlavor: 'major',
          fixedKey: 'C',
        },
      },
    ],
  },
  {
    id: 'guitar-shapes',
    name: 'Guitar shapes',
    level: 'Intermediate',
    focus: 'Fretboard chords',
    description: 'Build triads and seventh chords on the guitar fretboard from chord symbols.',
    sessionMinutes: 12,
    modes: [
      {
        category: 'guitar-voicings',
        minutes: 12,
        options: { guitarComplexity: 'sevenths' },
      },
    ],
  },
  {
    id: 'all-round',
    name: 'All-round exam',
    level: 'Advanced',
    focus: 'Everything, harder settings',
    description: 'All five modes with wider ranges, minor keys, 7th chords and sixteenth notes.',
    sessionMinutes: 25,
    modes: [
      {
        category: 'intervals',
        minutes: 5,
        options: {
          intervals: [...PRESETS.all],
          direction: 'mixed',
          clef: 'mixed',
          maxLedgerLines: 3,
          keyMode: 'random',
          keyFlavor: 'both',
          fixedKey: 'C',
        },
      },
      {
        category: 'note-reading',
        minutes: 5,
        options: {
          clef: 'mixed',
          maxLedgerLines: 3,
          noteAccidentals: true,
          noteInput: 'piano',
          noteOctave: true,
          keyMode: 'random',
          keyFlavor: 'both',
          fixedKey: 'C',
        },
      },
      {
        category: 'chords',
        minutes: 5,
        options: { chordSet: 'sevenths', clef: 'mixed', keyMode: 'random', keyFlavor: 'both', fixedKey: 'C' },
      },
      {
        category: 'rhythm',
        minutes: 5,
        options: {
          rhythmLevel: 4,
          rhythmBpm: 100,
          rhythmMeter: 4,
          rhythmClick: false,
          rhythmSwing: false,
        },
      },
      {
        category: 'key-signatures',
        minutes: 5,
        options: { keyMode: 'random', keyFlavor: 'both', fixedKey: 'C' },
      },
    ],
  },
  {
    id: 'key-signature-sprint',
    name: 'Key signature sprint',
    level: 'Beginner',
    focus: 'Keys and chords',
    description: 'Quick key signature drill paired with simple triads.',
    sessionMinutes: 10,
    modes: [
      {
        category: 'key-signatures',
        minutes: 5,
        options: { keyMode: 'random', keyFlavor: 'major', fixedKey: 'C' },
      },
      {
        category: 'chords',
        minutes: 5,
        options: { chordSet: 'triads', clef: 'treble', keyMode: 'fixed', keyFlavor: 'major', fixedKey: 'C' },
      },
    ],
  },
];

export const SCHEDULE_TEMPLATES: ScheduleTemplate[] = rawTemplates;

export function templateToSchedule(template: ScheduleTemplate): TrainingSchedule {
  return {
    id: template.id,
    name: template.name,
    templateId: template.id,
    sessionMinutes: template.sessionMinutes,
    modes: template.modes
      .map((mode) => ({
        category: mode.category,
        minutes: mode.minutes,
        options: cloneModeOptions(mode.options),
      }))
      .sort((a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)),
  };
}

export function defaultSchedule(): TrainingSchedule {
  const balanced = SCHEDULE_TEMPLATES.find((template) => template.id === 'note-reading-focus');
  if (!balanced) return templateToSchedule(SCHEDULE_TEMPLATES[0]);
  const schedule = templateToSchedule(balanced);
  return { ...schedule, id: 'custom', name: 'My schedule', templateId: null };
}

export function scheduleModeMinutes(schedule: TrainingSchedule): number {
  return schedule.modes.reduce((sum, mode) => sum + Math.max(0, mode.minutes), 0);
}

// Validate a schedule loaded from storage. The mode list stays in category order.
export function sanitizeSchedule(input: unknown): TrainingSchedule | null {
  if (!input || typeof input !== 'object') return null;
  const raw = input as Record<string, unknown>;
  const rawSession = Number(raw.sessionMinutes);
  if (!Number.isFinite(rawSession) || rawSession < 1 || rawSession > 240) return null;
  const sessionMinutes = Math.round(rawSession);
  if (!Array.isArray(raw.modes)) return null;

  const modes: ScheduleMode[] = [];
  for (const category of CATEGORY_ORDER) {
    const entry = raw.modes.find(
      (item): item is Record<string, unknown> =>
        Boolean(item) && typeof item === 'object' && (item as Record<string, unknown>).category === category,
    );
    if (!entry) continue;
    const rawMinutes = Number(entry.minutes);
    if (!Number.isFinite(rawMinutes) || rawMinutes < 1 || rawMinutes > 120) continue;
    modes.push({
      category,
      minutes: Math.round(rawMinutes),
      options: sanitizeModeOptions(category, entry.options),
    });
  }
  if (modes.length === 0) return null;

  return {
    id: typeof raw.id === 'string' && raw.id ? raw.id : 'custom',
    name:
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, 60)
        : 'My schedule',
    templateId: typeof raw.templateId === 'string' ? raw.templateId : null,
    sessionMinutes,
    modes,
  };
}

function sanitizeModeOptions(category: CategoryId, input: unknown): ModeOptions {
  const base = optionsFromSettings(category, DEFAULT_SETTINGS);
  if (!input || typeof input !== 'object') return base;
  const raw = input as Record<string, unknown>;
  const result: ModeOptions = { ...base };

  if (Array.isArray(raw.intervals)) {
    const ids = raw.intervals.filter(
      (id): id is IntervalId =>
        typeof id === 'string' && (INTERVAL_ORDER as string[]).includes(id),
    );
    const normalized = normalizeIntervals(ids);
    if (normalized.length >= MIN_INTERVALS) result.intervals = normalized;
  }
  if (typeof raw.direction === 'string' && VALID_DIRECTIONS.includes(raw.direction as Direction)) {
    result.direction = raw.direction as Direction;
  }
  if (typeof raw.clef === 'string' && VALID_CLEFS.includes(raw.clef as ClefSetting)) {
    result.clef = raw.clef as ClefSetting;
  }
  if (
    typeof raw.maxLedgerLines === 'number' &&
    Number.isInteger(raw.maxLedgerLines) &&
    raw.maxLedgerLines >= 0 &&
    raw.maxLedgerLines <= MAX_LEDGER_LINES
  ) {
    result.maxLedgerLines = raw.maxLedgerLines;
  }
  if (typeof raw.noteAccidentals === 'boolean') result.noteAccidentals = raw.noteAccidentals;
  if (typeof raw.noteInput === 'string' && VALID_NOTE_INPUTS.includes(raw.noteInput as NoteInputMode)) {
    result.noteInput = raw.noteInput as NoteInputMode;
  }
  if (typeof raw.noteOctave === 'boolean') result.noteOctave = raw.noteOctave;
  if (typeof raw.chordSet === 'string' && VALID_CHORD_SETS.includes(raw.chordSet as ChordSet)) {
    result.chordSet = raw.chordSet as ChordSet;
  }
  if (typeof raw.chordPool === 'string' && VALID_CHORD_POOLS.includes(raw.chordPool as ChordPool)) {
    result.chordPool = raw.chordPool as ChordPool;
  }
  if (
    raw.guitarComplexity === 'triads' ||
    raw.guitarComplexity === 'sevenths' ||
    raw.guitarComplexity === 'extensions'
  ) {
    result.guitarComplexity = raw.guitarComplexity;
  }
  if (typeof raw.guitarStyle === 'string' && VALID_GUITAR_STYLES.includes(raw.guitarStyle as GuitarStyle)) {
    result.guitarStyle = raw.guitarStyle as GuitarStyle;
  }
  if (
    typeof raw.rhythmLevel === 'number' &&
    RHYTHM_LEVELS.some((level) => level.id === raw.rhythmLevel)
  ) {
    result.rhythmLevel = raw.rhythmLevel as RhythmLevel;
  }
  if (
    typeof raw.rhythmBpm === 'number' &&
    RHYTHM_TEMPOS.some((item) => item.bpm === raw.rhythmBpm)
  ) {
    result.rhythmBpm = raw.rhythmBpm;
  }
  if (
    (raw.rhythmMeter === 'auto' || typeof raw.rhythmMeter === 'number') &&
    RHYTHM_METERS.some((item) => item.id === raw.rhythmMeter)
  ) {
    result.rhythmMeter = raw.rhythmMeter as RhythmMeter;
  }
  if (
    typeof raw.rhythmMeasures === 'number' &&
    RHYTHM_MEASURES.some((item) => item.id === raw.rhythmMeasures)
  ) {
    result.rhythmMeasures = raw.rhythmMeasures as RhythmMeasures;
  }
  if (typeof raw.rhythmClick === 'boolean') result.rhythmClick = raw.rhythmClick;
  if (typeof raw.rhythmSwing === 'boolean') result.rhythmSwing = raw.rhythmSwing;
  if (typeof raw.rhythmDifferentNotes === 'boolean') {
    result.rhythmDifferentNotes = raw.rhythmDifferentNotes;
  }
  if (typeof raw.rhythmTriplets === 'boolean') result.rhythmTriplets = raw.rhythmTriplets;
  if (typeof raw.rhythmRests === 'boolean') result.rhythmRests = raw.rhythmRests;
  if (typeof raw.rhythmTies === 'boolean') result.rhythmTies = raw.rhythmTies;
  if (raw.keyMode === 'fixed' || raw.keyMode === 'random') result.keyMode = raw.keyMode;
  if (typeof raw.keyFlavor === 'string' && VALID_KEY_FLAVORS.includes(raw.keyFlavor as KeyFlavor)) {
    result.keyFlavor = raw.keyFlavor as KeyFlavor;
  }
  if (typeof raw.fixedKey === 'string' && ALL_KEYS.some((key) => key.id === raw.fixedKey)) {
    result.fixedKey = raw.fixedKey;
  }
  return result;
}

export function modeOptionSummary(category: CategoryId, options: ModeOptions): string {
  switch (category) {
    case 'intervals': {
      const preset =
        options.intervals?.length === PRESETS.starter.length &&
        options.intervals.every((id) => STARTER_INTERVALS.includes(id))
          ? 'Starter pool'
          : options.intervals?.length === PRESETS.all.length
            ? 'All intervals'
            : 'Common pool';
      return `${preset} · ${options.direction ?? 'mixed'} · ${options.clef ?? 'treble'} clef`;
    }
    case 'note-reading':
      return `${options.clef ?? 'treble'} clef · ${options.noteInput ?? 'buttons'} · ${
        options.noteAccidentals ? 'accidentals' : 'key notes only'
      }`;
    case 'chords': {
      const pool =
        options.chordPool === 'non-diatonic'
          ? 'non-diatonic'
          : options.chordPool === 'both'
            ? 'diatonic + non-diatonic'
            : 'diatonic';
      return `${options.chordSet === 'sevenths' ? '7th chords' : options.chordSet === 'triads' ? 'triads' : 'triads and 7ths'} · ${
        options.clef ?? 'treble'
      } clef · ${pool}`;
    }
    case 'guitar-voicings': {
      const styleLabel =
        options.guitarStyle && options.guitarStyle !== 'any'
          ? GUITAR_STYLE_LABELS[options.guitarStyle]
          : GUITAR_COMPLEXITY_LABELS[options.guitarComplexity ?? 'triads'];
      return `${styleLabel} · standard tuning`;
    }
    case 'rhythm': {
      const measures = options.rhythmMeasures ?? 1;
      return `Level ${options.rhythmLevel ?? 1} · ${options.rhythmBpm ?? 80} BPM${
        measures > 1 ? ` · ${measures} bars` : ''
      }${options.rhythmDifferentNotes ? ' · different notes' : ''}${
        options.rhythmTriplets ? ' · triplets' : ''
      }${options.rhythmRests ? ' · rests' : ''}${options.rhythmTies ? ' · ties' : ''}`;
    }
    default:
      return `${options.keyFlavor ?? 'major'} keys · ${options.keyMode === 'random' ? 'random' : 'same key'}`;
  }
}

