import { describe, expect, it } from 'vitest';
import {
  ALL_KEYS,
  DEFAULT_CHORD_SYMBOL_STYLE,
  DEFAULT_SETTINGS,
  INTERVALS,
  KEYS,
  LETTER_INDEX,
  MINOR_KEYS,
  accidentalSymbol,
  displayKeyName,
  displayKeySignature,
  displayNoteName,
  germanNoteRoot,
  getKey,
  guitarPlayableMidis,
  enharmonicRootName,
  keysForFlavor,
  pitchClassOfNoteName,
  ledgerRange,
  makeNote,
  notesInKey,
  transposeByInterval,
  type Settings,
} from '../src/music/theory';
import { detectPitch, frequencyToMidi } from '../src/music/pitch';
import { fretboardShapeForNotes } from '../src/music/fretboardDisplay';
import {
  NOTE_VALUES,
  RHYTHM_GROOVES,
  RHYTHM_LEVELS,
  RHYTHM_PATTERNS,
  evaluateRhythm,
  generateQuestion,
  getAvailableRhythmPatterns,
  generateQuestionFocused,
  parseChordInput,
  rhythmNameForBars,
  rhythmOnsets,
  rhythmPatternName,
  rhythmStepsFromTokens,
  rhythmValueDef,
  rhythmTiming,
  weakSpotLabel,
  type ChordQuality,
  type ChordQuestion,
  type KeySignatureQuestion,
  type IntervalQuestion,
  type NoteQuestion,
  type Question,
  type RhythmQuestion,
} from '../src/music/exercises';
import {
  SCHEDULE_TEMPLATES,
  applyModeOptions,
  defaultModeOptions,
  defaultSchedule,
  sanitizeSchedule,
  scheduleModeMinutes,
  templateToSchedule,
} from '../src/music/schedule';
import {
  formatReminderTime,
  isReminderDue,
  localDateKey,
  nextReminderAt,
  parseReminderTime,
} from '../src/music/reminder';
import {
  GUITAR_CHORD_DEFS,
  GUITAR_ROOTS,
  GUITAR_STYLES,
  chordsForComplexity,
  evaluateGuitarVoicing,
  findGuitarStyleVoicing,
  guitarChordsForStyle,
  requiredToneLabels,
} from '../src/music/guitar';
import {
  formatChordSuffix,
  sanitizeChordSymbolStyle,
  type ChordSuffixId,
} from '../src/music/chordSymbols';

function settings(patch: Partial<Settings> = {}): Settings {
  return {
    ...DEFAULT_SETTINGS,
    intervals: [...DEFAULT_SETTINGS.intervals],
    ...patch,
  };
}

describe('intervals', () => {
  it('spells intervals from the lower note', () => {
    const c4 = makeNote(LETTER_INDEX.C, 0, 4);
    expect(transposeByInterval(c4, INTERVALS.M3)?.display).toBe('E4');
    expect(transposeByInterval(c4, INTERVALS.m3)?.display).toBe('E♭4');
    expect(transposeByInterval(c4, INTERVALS.P5)?.display).toBe('G4');
    expect(transposeByInterval(c4, INTERVALS.P8)?.display).toBe('C5');

    const b3 = makeNote(LETTER_INDEX.B, 0, 3);
    expect(transposeByInterval(b3, INTERVALS.M2)?.display).toBe('C♯4');

    const bb3 = makeNote(LETTER_INDEX.B, -1, 3);
    expect(transposeByInterval(bb3, INTERVALS.M2)?.display).toBe('C4');
  });

  it('has matching semitone counts for every interval', () => {
    expect(INTERVALS.m2.semitones).toBe(1);
    expect(INTERVALS.TT.semitones).toBe(6);
    expect(INTERVALS.M7.semitones).toBe(11);
    expect(INTERVALS.P8.semitones).toBe(12);
  });
});

describe('keys', () => {
  it('has 14 major keys and 14 relative minor keys', () => {
    expect(KEYS).toHaveLength(14);
    expect(MINOR_KEYS).toHaveLength(14);
    expect(ALL_KEYS).toHaveLength(28);
    expect(keysForFlavor('major')).toHaveLength(14);
    expect(keysForFlavor('minor')).toHaveLength(14);
    expect(keysForFlavor('both')).toHaveLength(28);
  });

  it('sets key signature accidentals for major and minor keys', () => {
    expect(getKey('G').keyAccidentals.F).toBe(1);
    expect(getKey('F').keyAccidentals.B).toBe(-1);
    expect(getKey('C').accidentals).toBe(0);
    expect(getKey('Am').name).toBe('A minor');
    expect(getKey('Am').accidentals).toBe(0);
    expect(getKey('Dm').keyAccidentals.B).toBe(-1);
    expect(getKey('Em').keyAccidentals.F).toBe(1);
    expect(getKey('Dm').mode).toBe('minor');
  });

  it('gives a relative minor the same key signature as its major key', () => {
    const pairs: [string, string][] = [
      ['C', 'Am'],
      ['G', 'Em'],
      ['F', 'Dm'],
      ['Bb', 'Gm'],
      ['F#', 'D#m'],
      ['Gb', 'Ebm'],
    ];
    for (const [majorId, minorId] of pairs) {
      const major = getKey(majorId);
      const minor = getKey(minorId);
      expect(minor.keyAccidentals).toEqual(major.keyAccidentals);
      expect(minor.vex).toBe(major.vex);
    }
  });

  it('builds the natural minor scale for minor keys', () => {
    const aMinor = getKey('Am');
    expect(aMinor.degrees.map((degree) => degree.letter).join('')).toBe('ABCDEFG');
    expect(aMinor.degrees.map((degree) => degree.accidental)).toEqual([0, 0, 0, 0, 0, 0, 0]);
    const dMinor = getKey('Dm');
    expect(dMinor.degrees.map((degree) => degree.letter).join('')).toBe('DEFGABC');
    expect(dMinor.degrees[5]).toEqual({ letter: 'B', accidental: -1 });
    expect(notesInKey(aMinor, 69, 69)).toHaveLength(1);
  });
});

describe('note reading', () => {
  it('offers 12 answers with accidentals on in C major', () => {
    const question = generateQuestion(
      settings({ category: 'note-reading', keyMode: 'fixed', fixedKey: 'C', noteAccidentals: true }),
      null,
    ) as NoteQuestion;
    expect(question.options).toHaveLength(12);
    expect(question.options.map((option) => option.id)).toContain('F♯');
    expect(question.options.map((option) => option.id)).toContain('C♯');
    expect(question.options.map((option) => option.id)).not.toContain('D♭');
    expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
  });

  it('offers the 7 key notes with accidentals off', () => {
    const question = generateQuestion(
      settings({
        category: 'note-reading',
        keyMode: 'fixed',
        fixedKey: 'G',
        noteAccidentals: false,
      }),
      null,
    ) as NoteQuestion;
    expect(question.options.map((option) => option.id)).toEqual([
      'C',
      'D',
      'E',
      'F♯',
      'G',
      'A',
      'B',
    ]);
    expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
  });

  it('uses flats in flat keys, including minor flat keys', () => {
    const fMajor = generateQuestion(
      settings({ category: 'note-reading', keyMode: 'fixed', fixedKey: 'F', noteAccidentals: true }),
      null,
    ) as NoteQuestion;
    expect(fMajor.options).toHaveLength(11);
    expect(fMajor.options.map((option) => option.id)).toContain('D♭');
    expect(fMajor.options.map((option) => option.id)).not.toContain('B');

    const dMinor = generateQuestion(
      settings({
        category: 'note-reading',
        keyMode: 'fixed',
        fixedKey: 'Dm',
        keyFlavor: 'minor',
        noteAccidentals: true,
      }),
      null,
    ) as NoteQuestion;
    expect(dMinor.key.name).toBe('D minor');
    expect(dMinor.options).toHaveLength(11);
    expect(dMinor.options.map((option) => option.id)).toContain('B♭');
  });

  it('keeps every generated note reading answer inside the options', () => {
    for (const fixedKey of ['C', 'F', 'G', 'Bb', 'Am', 'Dm']) {
      const pool = keysForFlavor(getKey(fixedKey).mode === 'minor' ? 'minor' : 'major');
      expect(pool.some((key) => key.id === fixedKey)).toBe(true);
      for (let i = 0; i < 25; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'note-reading',
            keyMode: 'fixed',
            fixedKey,
            keyFlavor: getKey(fixedKey).mode === 'minor' ? 'minor' : 'major',
            clef: 'treble',
            noteAccidentals: true,
          }),
          null,
        ) as NoteQuestion;
        expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
        expect(question.feedbackText).toContain(question.note.display);
      }
    }
  });

  it('supports random keys in both major and minor', () => {
    const seen = new Set<string>();
    for (let i = 0; i < 60; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'note-reading',
          keyMode: 'random',
          keyFlavor: 'both',
          clef: 'treble',
        }),
        null,
      ) as NoteQuestion;
      seen.add(question.key.mode);
      expect(ALL_KEYS.some((key) => key.id === question.key.id)).toBe(true);
    }
    expect(seen.has('major')).toBe(true);
    expect(seen.has('minor')).toBe(true);
  });
});

describe('chords', () => {
  it('keeps chord answer choices in the same order for every question', () => {
    for (const chordSet of ['triads', 'sevenths'] as const) {
      let firstOrder: string[] | null = null;
      for (let i = 0; i < 20; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'chords',
            keyMode: 'fixed',
            fixedKey: 'C',
            keyFlavor: 'major',
            clef: 'treble',
            chordSet,
          }),
          null,
        ) as ChordQuestion;
        const order = question.options.map((option) => option.id);
        if (firstOrder === null) firstOrder = order;
        expect(order).toEqual(firstOrder);
      }
    }
  });

  it('offers and accepts enharmonic chord roots in fretboard view', () => {
    let sawEnharmonic = false;
    for (let i = 0; i < 120; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'Db',
          keyFlavor: 'major',
          clef: 'treble',
          chordSet: 'triads',
          chordPool: 'diatonic',
          questionView: 'fretboard',
        }),
        null,
      ) as ChordQuestion;
      const rootName = question.notes[0].name;
      const alt = enharmonicRootName(rootName);
      const altOption = question.options.find((option) => option.id.endsWith(':enh'));
      if (alt) {
        sawEnharmonic = true;
        expect(altOption).toBeDefined();
        expect(altOption?.label).toContain(displayNoteName(alt, false));
        expect(question.validIds).toContain(altOption?.id);
        // The main choices keep their fixed order and the enharmonic choice is last.
        expect(question.options.indexOf(altOption!)).toBe(question.options.length - 1);
      } else {
        expect(altOption).toBeUndefined();
      }
      expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
    }
    expect(sawEnharmonic).toBe(true);
  });

  it('keeps enharmonic spellings out of staff view chord choices', () => {
    for (let i = 0; i < 40; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'Db',
          keyFlavor: 'major',
          clef: 'treble',
          chordSet: 'triads',
          chordPool: 'diatonic',
          questionView: 'staff',
        }),
        null,
      ) as ChordQuestion;
      expect(question.options.some((option) => option.id.endsWith(':enh'))).toBe(false);
    }
  });

  it('matches enharmonic note names by pitch class', () => {
    expect(pitchClassOfNoteName('C♯')).toBe(1);
    expect(pitchClassOfNoteName('D♭')).toBe(1);
    expect(pitchClassOfNoteName('B♯')).toBe(0);
    expect(enharmonicRootName('F♯')).toBe('G♭');
    expect(enharmonicRootName('E')).toBeNull();
  });

  it('marks the chord quality from the scale degree', () => {
    for (const [fixedKey, flavor, expected] of [
      ['C', 'major', { major: true, minor: true, diminished: true, augmented: false }],
      ['Am', 'minor', { major: true, minor: true, diminished: true, augmented: false }],
    ] as const) {
      const seen = new Set<string>();
      for (let i = 0; i < 80; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'chords',
            keyMode: 'fixed',
            fixedKey,
            keyFlavor: flavor,
            clef: 'treble',
            chordSet: 'triads',
          }),
          null,
        ) as ChordQuestion;
        seen.add(question.correctId);
        expect(question.options).toHaveLength(4);
        expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
        expect(question.key.name).toContain(flavor === 'minor' ? 'minor' : 'major');
      }
      expect(seen.has('augmented')).toBe(expected.augmented);
      expect(seen.has('major')).toBe(expected.major);
      expect(seen.has('minor')).toBe(expected.minor);
    }
  });

  it('uses minor roman numerals and qualities in a minor key', () => {
    const aMinor = getKey('Am');
    for (let i = 0; i < 60; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'Am',
          keyFlavor: 'minor',
          clef: 'treble',
          chordSet: 'triads',
        }),
        null,
      ) as ChordQuestion;
      const numerals = ['i', 'ii°', 'III', 'iv', 'v', 'VI', 'VII'];
      const qualityForDegree = ['minor', 'diminished', 'major', 'minor', 'minor', 'major', 'major'];
      expect(question.correctId).toBe(qualityForDegree[question.degree]);
      expect(question.feedbackText).toContain(`chord ${numerals[question.degree]} in A minor`);
      expect(question.feedbackText).toContain(accidentalSymbol(0) ? '' : 'A minor');
      expect(aMinor.mode).toBe('minor');
    }
  });

  it('builds diatonic seventh chords with four notes', () => {
    const expectedMajor: Record<number, string> = {
      0: 'maj7',
      1: 'min7',
      2: 'min7',
      3: 'maj7',
      4: 'dom7',
      5: 'min7',
      6: 'halfdim7',
    };
    const expectedMinor: Record<number, string> = {
      0: 'min7',
      1: 'halfdim7',
      2: 'maj7',
      3: 'min7',
      4: 'min7',
      5: 'maj7',
      6: 'dom7',
    };
    for (const [fixedKey, flavor, expected] of [
      ['C', 'major', expectedMajor],
      ['Am', 'minor', expectedMinor],
    ] as const) {
      for (let i = 0; i < 40; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'chords',
            keyMode: 'fixed',
            fixedKey,
            keyFlavor: flavor,
            chordSet: 'sevenths',
          }),
          null,
        ) as ChordQuestion;
        expect(question.kind).toBe('seventh');
        expect(question.notes).toHaveLength(4);
        expect(question.options).toHaveLength(5);
        expect(question.correctId).toBe(expected[question.degree]);
        expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
      }
    }
  });

  it('mixes triads and seventh chords when mixed is on', () => {
    const kinds = new Set<string>();
    for (let i = 0; i < 80; i += 1) {
      const question = generateQuestion(
        settings({ category: 'chords', chordSet: 'mixed' }),
        null,
      ) as ChordQuestion;
      kinds.add(question.kind);
      expect(question.notes).toHaveLength(question.kind === 'seventh' ? 4 : 3);
    }
    expect(kinds.has('triad')).toBe(true);
    expect(kinds.has('seventh')).toBe(true);
  });

  it('parses typed chord symbols with and without a root', () => {
    expect(parseChordInput('Dm7')).toEqual({ root: 'D', quality: 'min7' });
    expect(parseChordInput('G7')).toEqual({ root: 'G', quality: 'dom7' });
    expect(parseChordInput('F#maj7')).toEqual({ root: 'F♯', quality: 'maj7' });
    expect(parseChordInput('Bbm7b5')).toEqual({ root: 'B♭', quality: 'halfdim7' });
    expect(parseChordInput('Cdim')).toEqual({ root: 'C', quality: 'diminished' });
    expect(parseChordInput('m7')).toEqual({ root: null, quality: 'min7' });
    expect(parseChordInput('M7')).toEqual({ root: null, quality: 'maj7' });
    expect(parseChordInput('halfdim7')).toEqual({ root: null, quality: 'halfdim7' });
    expect(parseChordInput('C−7')).toEqual({ root: 'C', quality: 'min7' });
    expect(parseChordInput('F-7')).toEqual({ root: 'F', quality: 'min7' });
    expect(parseChordInput('CΔ7')).toEqual({ root: 'C', quality: 'maj7' });
    expect(parseChordInput('CΔ')).toEqual({ root: 'C', quality: 'maj7' });
    expect(parseChordInput('Hmaj7')).toBeNull();
  });
});

describe('key signatures', () => {
  it('shows 14 major keys for the major setting', () => {
    for (let i = 0; i < 12; i += 1) {
      const question = generateQuestion(
        settings({ category: 'key-signatures', keyFlavor: 'major' }),
        null,
      ) as KeySignatureQuestion;
      expect(question.options).toHaveLength(14);
      expect(question.options.every((option) => option.label.endsWith('major'))).toBe(true);
      expect(question.key.mode).toBe('major');
      expect(question.metaLine).toContain('Major key');
    }
  });

  it('shows 14 minor keys for the minor setting', () => {
    for (let i = 0; i < 12; i += 1) {
      const question = generateQuestion(
        settings({ category: 'key-signatures', keyFlavor: 'minor' }),
        null,
      ) as KeySignatureQuestion;
      expect(question.options).toHaveLength(14);
      expect(question.options.every((option) => option.label.endsWith('minor'))).toBe(true);
      expect(question.key.mode).toBe('minor');
      expect(question.metaLine).toContain('Minor key');
      expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
    }
  });

  it('mixes major and minor questions in the both setting', () => {
    const modes = new Set<string>();
    for (let i = 0; i < 50; i += 1) {
      const question = generateQuestion(
        settings({ category: 'key-signatures', keyFlavor: 'both' }),
        null,
      ) as KeySignatureQuestion;
      modes.add(question.key.mode);
      const labels = question.options.map((option) => option.label);
      expect(question.options).toHaveLength(14);
      expect(labels.every((label) => label.endsWith(question.key.mode))).toBe(true);
    }
    expect(modes.has('major')).toBe(true);
    expect(modes.has('minor')).toBe(true);
  });
});

describe('rhythm', () => {
  it('uses valid common patterns for each level and meter', () => {
    for (const level of RHYTHM_LEVELS) {
      for (const [meter, patterns] of Object.entries(RHYTHM_PATTERNS[level.id])) {
        expect(level.meters).toContain(Number(meter));
        expect(patterns.length).toBeGreaterThan(0);
        for (const pattern of patterns) {
          const total = pattern.reduce((sum, token) => sum + rhythmValueDef(token).beats, 0);
          expect(total, `${level.id}/${meter}: ${pattern.join(' ')}`).toBeCloseTo(Number(meter), 5);
          for (const token of pattern) expect(level.allowedValues).toContain(token);
          expect(pattern.length).toBeGreaterThanOrEqual(level.minNotes);
          expect(pattern.length).toBeLessThanOrEqual(level.maxNotes);
        }
      }
    }
  });

  it('includes named grooves and claves with valid bars', () => {
    for (const groove of RHYTHM_GROOVES) {
      expect(groove.bars.length).toBeGreaterThan(0);
      for (const bar of groove.bars) {
        const total = bar.reduce((sum, token) => sum + rhythmValueDef(token).beats, 0);
        expect(total, `${groove.id}: ${bar.join(' ')}`).toBeCloseTo(groove.meter, 5);
      }
      expect(rhythmNameForBars(groove.bars, groove.meter)).toBe(groove.name);
    }
    expect(
      rhythmNameForBars(
        [
          ['dotted-quarter', 'dotted-quarter', 'quarter'],
          ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
        ],
        4,
      ),
    ).toBe('Son clave 3-2');
    expect(
      rhythmNameForBars(
        [
          ['dotted-quarter', 'dotted-quarter', 'quarter'],
          ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
          ['dotted-quarter', 'dotted-quarter', 'quarter'],
          ['rest-quarter', 'quarter', 'quarter', 'rest-quarter'],
        ],
        4,
      ),
    ).toBe('Son clave 3-2');
  });

  it('generates named groove questions in Level 8', () => {
    const names = new Set<string>();
    for (let i = 0; i < 40; i += 1) {
      const question = generateQuestion(
        settings({ category: 'rhythm', rhythmLevel: 8, rhythmMeter: 4, rhythmMeasures: 2 }),
        null,
      ) as RhythmQuestion;
      expect(question.grooveName).toBeTruthy();
      expect(rhythmPatternName(question)).toBe(question.grooveName);
      names.add(question.grooveName ?? '');
      const total = question.steps.reduce((sum, step) => sum + step.beats, 0);
      expect(total).toBeCloseTo(question.beatsPerBar * 2, 5);
    }
    expect(names.size).toBeGreaterThan(1);
  });

  it('includes triplets, rests and ties in new levels and with options', () => {
    const generateMany = (patch: Partial<Settings>, count = 40) => {
      const questions: RhythmQuestion[] = [];
      for (let i = 0; i < count; i += 1) {
        const question = generateQuestion(
          settings({ category: 'rhythm', rhythmMeter: 4, rhythmMeasures: 1, ...patch }),
          null,
        );
        if (question.category === 'rhythm') questions.push(question);
      }
      return questions;
    };

    const level5 = generateMany({ rhythmLevel: 5 });
    expect(level5.some((q) => q.steps.some((step) => step.triplet))).toBe(true);
    expect(level5.every((q) => q.steps.every((step) => !step.rest && !step.tied))).toBe(true);

    const level6 = generateMany({ rhythmLevel: 6 });
    expect(level6.some((q) => q.steps.some((step) => step.rest))).toBe(true);
    expect(level6.every((q) => q.steps.every((step) => !step.triplet && !step.tied))).toBe(true);

    const level7 = generateMany({ rhythmLevel: 7 });
    expect(level7.some((q) => q.steps.some((step) => step.tied))).toBe(true);

    const withTriplets = generateMany({ rhythmLevel: 1, rhythmTriplets: true });
    expect(withTriplets.some((q) => q.steps.some((step) => step.triplet))).toBe(true);
    const withRests = generateMany({ rhythmLevel: 1, rhythmRests: true });
    expect(withRests.some((q) => q.steps.some((step) => step.rest))).toBe(true);
    const withTies = generateMany({ rhythmLevel: 1, rhythmTies: true });
    expect(withTies.some((q) => q.steps.some((step) => step.tied))).toBe(true);

    expect(getAvailableRhythmPatterns(1, 4, { triplets: true }).some((p) => p.includes('triplet-eighth'))).toBe(true);
    expect(getAvailableRhythmPatterns(1, 4, { rests: true }).some((p) => p.includes('rest-quarter'))).toBe(true);
    expect(getAvailableRhythmPatterns(1, 4, { ties: true }).some((p) => p.includes('~quarter'))).toBe(true);
  });

  it('skips rests and merges tied notes in rhythm timing', () => {
    const question = {
      id: 1,
      category: 'rhythm',
      clef: 'treble',
      key: getKey('C'),
      steps: rhythmStepsFromTokens(['quarter', 'rest-quarter', 'eighth', '~eighth', 'quarter']),
      beatsPerBar: 4,
      measures: 1,
      level: 7,
      correctId: 'rhythm',
      options: [],
      feedbackText: '',
      metaLine: '',
      directionLabel: '',
      staffHint: '',
      staffAria: '',
    } as RhythmQuestion;
    const timing = rhythmTiming(question, false);
    expect(timing.map((item) => item.onset)).toEqual([0, 2, 3]);
    expect(timing.map((item) => item.beats)).toEqual([1, 1, 1]);
    expect(evaluateRhythm(question, [0, 2, 3], false)).toBe(true);
    expect(evaluateRhythm(question, [0, 1, 2, 3], false)).toBe(false);
    // A small early or late tap still passes; a half-beat error does not.
    expect(evaluateRhythm(question, [0.3, 2.3, 2.7], false)).toBe(true);
    expect(evaluateRhythm(question, [0, 2, 3.4], false)).toBe(false);

    const tripletQuestion = {
      ...question,
      steps: rhythmStepsFromTokens(['triplet-eighth', 'triplet-eighth', 'triplet-eighth', 'quarter']),
      beatsPerBar: 2,
      level: 5,
    } as RhythmQuestion;
    const tripletTiming = rhythmTiming(tripletQuestion, false);
    expect(tripletTiming).toHaveLength(4);
    [0, 1 / 3, 2 / 3, 1].forEach((onset, index) => {
      expect(tripletTiming[index].onset).toBeCloseTo(onset, 2);
    });
    expect(evaluateRhythm(tripletQuestion, [0, 1 / 3, 2 / 3, 1], false)).toBe(true);

    // The check uses note onsets only. Different note lengths and rests at the
    // same onsets still pass with the same taps.
    const twoHalves = {
      ...question,
      steps: rhythmStepsFromTokens(['half', 'half']),
    } as RhythmQuestion;
    const halfWithRest = {
      ...question,
      steps: rhythmStepsFromTokens(['quarter', 'rest-quarter', 'half']),
    } as RhythmQuestion;
    expect(rhythmOnsets(twoHalves, false)).toEqual([0, 2]);
    expect(rhythmOnsets(halfWithRest, false)).toEqual([0, 2]);
    expect(evaluateRhythm(twoHalves, [0, 2], false)).toBe(true);
    expect(evaluateRhythm(halfWithRest, [0, 2], false)).toBe(true);
  });

  it('keeps tied notes on the same pitch with different notes on', () => {
    let sawTie = false;
    for (let i = 0; i < 30; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'rhythm',
          rhythmLevel: 7,
          rhythmMeter: 4,
          rhythmMeasures: 1,
          rhythmDifferentNotes: true,
        }),
        null,
      );
      if (question.category !== 'rhythm') continue;
      for (let index = 1; index < question.steps.length; index += 1) {
        const step = question.steps[index];
        const previous = question.steps[index - 1];
        if (step.rest) continue;
        expect(typeof step.vexKey).toBe('string');
        if (step.tied) {
          sawTie = true;
          expect(step.vexKey).toBe(previous.vexKey);
          expect(step.midi).toBe(previous.midi);
        } else if (!previous.rest && !previous.tied) {
          expect(step.vexKey).not.toBe(previous.vexKey);
        }
      }
    }
    expect(sawTie).toBe(true);
  });

  it('can use different staff notes in rhythm questions', () => {
    const plain = generateQuestion(settings({ category: 'rhythm', rhythmDifferentNotes: false }), null);
    expect(plain.category).toBe('rhythm');
    if (plain.category === 'rhythm') {
      expect(plain.steps.every((step) => step.vexKey === undefined)).toBe(true);
    }

    for (let i = 0; i < 12; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'rhythm',
          rhythmDifferentNotes: true,
          rhythmLevel: 4,
          rhythmMeter: 4,
          rhythmMeasures: 2,
        }),
        null,
      );
      expect(question.category).toBe('rhythm');
      if (question.category !== 'rhythm') continue;
      expect(question.steps.every((step) => typeof step.vexKey === 'string')).toBe(true);
      expect(question.steps.every((step) => typeof step.midi === 'number')).toBe(true);
      expect(new Set(question.steps.map((step) => step.vexKey)).size).toBeGreaterThan(1);
      for (let index = 1; index < question.steps.length; index += 1) {
        expect(question.steps[index].vexKey).not.toBe(question.steps[index - 1].vexKey);
      }
    }
  });

  it('builds rhythms that fill the bar and pass with exact taps', () => {
    for (const level of RHYTHM_LEVELS) {
      for (let i = 0; i < 15; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'rhythm',
            rhythmLevel: level.id,
            rhythmMeter: 'auto',
            rhythmBpm: 80,
          }),
          null,
        ) as RhythmQuestion;
        const total = question.steps.reduce((sum, step) => sum + step.beats, 0);
        expect(total).toBeCloseTo(question.beatsPerBar, 5);
        const taps = rhythmTiming(question, false).map((timing) => timing.onset);
        expect(evaluateRhythm(question, taps, false)).toBe(true);
        expect(evaluateRhythm(question, taps.slice(1), false)).toBe(false);
        const late = taps.map((tap) => tap + 0.5);
        expect(evaluateRhythm(question, late, false)).toBe(false);
      }
    }
  });

  it('swings pairs of eighth notes', () => {
    const question = {
      id: 1,
      category: 'rhythm',
      clef: 'treble',
      key: getKey('C'),
      steps: [
        { valueId: 'eighth', name: 'Eighth note', shortName: 'eighth', duration: '8', beats: 0.5, onset: 0 },
        { valueId: 'eighth', name: 'Eighth note', shortName: 'eighth', duration: '8', beats: 0.5, onset: 0.5 },
        { valueId: 'quarter', name: 'Quarter note', shortName: 'quarter', duration: 'q', beats: 1, onset: 1 },
      ],
      beatsPerBar: 2,
      level: 2,
      correctId: 'rhythm',
      options: [],
      feedbackText: '',
      metaLine: '',
      directionLabel: '',
      staffHint: '',
      staffAria: '',
    } as RhythmQuestion;

    expect(rhythmTiming(question, false)).toEqual([
      { onset: 0, beats: 0.5 },
      { onset: 0.5, beats: 0.5 },
      { onset: 1, beats: 1 },
    ]);
    const swung = rhythmTiming(question, true);
    expect(swung[0]).toEqual({ onset: 0, beats: 2 / 3 });
    expect(swung[1].onset).toBeCloseTo(2 / 3, 6);
    expect(evaluateRhythm(question, [0, 2 / 3, 1.05], true)).toBe(true);
    expect(evaluateRhythm(question, [0, 0.5, 1], true)).toBe(false);
  });


  it('names common rhythm patterns', () => {
    const makeQuestion = (valueIds: string[], beatsPerBar = 4, measures: 1 | 2 | 4 = 1) => {
      let onset = 0;
      const steps = valueIds.map((id) => {
        const def = NOTE_VALUES.find((value) => value.id === id);
        if (!def) throw new Error(`Missing value ${id}`);
        const step = {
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
      return {
        id: 1,
        category: 'rhythm',
        clef: 'treble',
        key: getKey('C'),
        steps,
        beatsPerBar,
        measures,
        level: 1,
        correctId: 'rhythm',
        options: [],
        feedbackText: '',
        metaLine: '',
        directionLabel: '',
        staffHint: '',
        staffAria: '',
      } as RhythmQuestion;
    };

    expect(rhythmPatternName(makeQuestion(['dotted-quarter', 'eighth', 'half']))).toBe(
      'Dotted rhythm',
    );
    expect(rhythmPatternName(makeQuestion(['half', 'dotted-quarter', 'eighth']))).toBe(
      'Dotted rhythm',
    );
    expect(
      rhythmPatternName(
        makeQuestion(['eighth', 'sixteenth', 'sixteenth', 'eighth', 'eighth', 'quarter', 'quarter']),
      ),
    ).toBe('Gallop rhythm');
    expect(
      rhythmPatternName(
        makeQuestion(['sixteenth', 'sixteenth', 'eighth', 'sixteenth', 'sixteenth', 'eighth', 'quarter', 'quarter']),
      ),
    ).toBe('Reverse gallop');
    expect(
      rhythmPatternName(makeQuestion(['quarter', 'quarter', 'quarter', 'quarter'])),
    ).toBe('Four-on-the-floor');
    expect(rhythmPatternName(makeQuestion(['half', 'half']))).toBeNull();
    expect(
      rhythmPatternName(
        makeQuestion(
          ['dotted-quarter', 'eighth', 'half', 'quarter', 'quarter', 'half'],
          4,
          2,
        ),
      ),
    ).toBeNull();
    expect(
      rhythmPatternName(
        makeQuestion(
          ['dotted-quarter', 'eighth', 'half', 'dotted-quarter', 'eighth', 'half'],
          4,
          2,
        ),
      ),
    ).toBe('Dotted rhythm');
  });

  it('builds rhythms with more than one bar', () => {
    for (const measures of [2, 4] as const) {
      for (let i = 0; i < 8; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'rhythm',
            rhythmLevel: 2,
            rhythmMeter: 4,
            rhythmBpm: 80,
            rhythmMeasures: measures,
          }),
          null,
        ) as RhythmQuestion;
        expect(question.measures).toBe(measures);
        expect(question.metaLine).toContain(`${measures} bars`);
        const total = question.steps.reduce((sum, step) => sum + step.beats, 0);
        expect(total).toBeCloseTo(question.beatsPerBar * measures, 5);
        for (let bar = 0; bar < measures; bar += 1) {
          const barStart = bar * question.beatsPerBar;
          const barSteps = question.steps.filter(
            (step) => step.onset >= barStart && step.onset < barStart + question.beatsPerBar,
          );
          expect(barSteps.reduce((sum, step) => sum + step.beats, 0)).toBeCloseTo(
            question.beatsPerBar,
            5,
          );
        }
        const taps = rhythmTiming(question, false).map((timing) => timing.onset);
        expect(evaluateRhythm(question, taps, false)).toBe(true);
        expect(taps[taps.length - 1]).toBeLessThan(question.beatsPerBar * measures);
        expect(evaluateRhythm(question, taps.slice(0, -1), false)).toBe(false);
      }
    }

    const next = applyModeOptions(settings(), 'rhythm', { rhythmMeasures: 4 });
    expect(next.rhythmMeasures).toBe(4);
    expect(defaultModeOptions('rhythm', next).rhythmMeasures).toBe(4);
    const sanitized = sanitizeSchedule({
      id: 'long',
      name: 'Long',
      sessionMinutes: 5,
      modes: [{ category: 'rhythm', minutes: 5, options: { rhythmMeasures: 2 } }],
    });
    expect(sanitized?.modes[0].options.rhythmMeasures).toBe(2);
  });
});

describe('ledger line range', () => {
  it('widens the range by two letter steps per ledger line', () => {
    expect(ledgerRange('treble', 0)).toEqual({ low: 64, high: 77 });
    expect(ledgerRange('treble', 1)).toEqual({ low: 60, high: 81 });
    expect(ledgerRange('treble', 2)).toEqual({ low: 57, high: 84 });
    expect(ledgerRange('treble', 5)).toEqual({ low: 47, high: 95 });
    expect(ledgerRange('bass', 0)).toEqual({ low: 43, high: 57 });
    expect(ledgerRange('bass', 2)).toEqual({ low: 36, high: 64 });
    expect(ledgerRange('alto', 1)).toEqual({ low: 50, high: 71 });
  });

  it('keeps notes inside the allowed range for each clef', () => {
    for (const clef of ['treble', 'bass', 'alto', 'tenor'] as const) {
      for (const lines of [0, 1, 2, 4]) {
        const range = ledgerRange(clef, lines);
        const config = settings({
          category: 'note-reading',
          clef,
          fixedKey: 'C',
          keyMode: 'fixed',
          maxLedgerLines: lines,
          noteAccidentals: true,
        });
        for (let i = 0; i < 60; i += 1) {
          const question = generateQuestion(config) as NoteQuestion;
          expect(question.note.midi).toBeGreaterThanOrEqual(range.low);
          expect(question.note.midi).toBeLessThanOrEqual(range.high);
        }
      }
    }
  });
});

describe('audio pitch detection', () => {
  function sine(frequency: number, sampleRate = 44100, size = 2048): Float32Array {
    const samples = new Float32Array(size);
    for (let i = 0; i < size; i += 1) {
      samples[i] = 0.5 * Math.sin((2 * Math.PI * frequency * i) / sampleRate);
    }
    return samples;
  }

  it('finds the pitch of a steady tone', () => {
    const a4 = detectPitch(sine(440), 44100);
    expect(a4).not.toBeNull();
    expect(Math.abs((a4 ?? 0) - 440)).toBeLessThan(5);
    expect(frequencyToMidi(a4 ?? 0)).toBe(69);

    const c4 = detectPitch(sine(261.63, 48000), 48000);
    expect(c4).not.toBeNull();
    expect(frequencyToMidi(c4 ?? 0)).toBe(60);
  });

  it('ignores silence and maps out-of-tune pitches', () => {
    expect(detectPitch(new Float32Array(2048), 44100)).toBeNull();
    expect(frequencyToMidi(440)).toBe(69);
    expect(frequencyToMidi(261.63)).toBe(60);
    expect(frequencyToMidi(452)).toBeNull();
  });
});

describe('fretboard question view', () => {
  it('offers enharmonic interval names as valid fretboard choices', () => {
    const question = generateQuestion(
      settings({
        category: 'intervals',
        keyMode: 'fixed',
        fixedKey: 'C',
        clef: 'treble',
        intervals: ['m3'],
        direction: 'up',
        questionView: 'fretboard',
      }),
      null,
    ) as IntervalQuestion;
    expect(question.options.some((option) => option.short === 'm3')).toBe(true);
    const extra = question.options.find((option) => option.id === 'enh:A2');
    expect(extra?.label).toBe('Augmented 2nd');
    expect(question.validIds).toContain('enh:A2');
  });

  it('puts notes on playable fretboard spots and keeps their pitch distances', () => {
    const shape = fretboardShapeForNotes([60, 67]);
    expect(shape).toHaveLength(2);
    expect(new Set(shape.map((dot) => dot.stringIndex)).size).toBe(2);
    expect(shape[1].midi - shape[0].midi).toBe(7);
    expect(shape.every((dot) => dot.fret >= 0 && dot.fret <= 12)).toBe(true);
  });
});

describe('fretboard fixed key mode', () => {
  it('only builds interval answers from notes in the fixed key', () => {
    const keyPcs = new Set([0, 2, 4, 5, 7, 9, 11]);
    const question = generateQuestion(
      settings({
        category: 'intervals',
        keyMode: 'random',
        fixedKey: 'C',
        clef: 'treble',
        intervals: ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'],
        direction: 'up',
        questionView: 'fretboard',
        fretboardKeyOnly: true,
      }),
      null,
    ) as IntervalQuestion;
    for (let i = 0; i < 80; i += 1) {
      const next = generateQuestion(
        settings({
          category: 'intervals',
          keyMode: 'random',
          fixedKey: 'C',
          clef: 'treble',
          intervals: ['P1', 'm2', 'M2', 'm3', 'M3', 'P4', 'TT', 'P5', 'm6', 'M6', 'm7', 'M7', 'P8'],
          direction: 'up',
          questionView: 'fretboard',
          fretboardKeyOnly: true,
        }),
        null,
      ) as IntervalQuestion;
      expect(next.key.id).toBe('C');
      expect(keyPcs.has(((next.lower.midi % 12) + 12) % 12)).toBe(true);
      expect(keyPcs.has(((next.upper.midi % 12) + 12) % 12)).toBe(true);
      expect(next.validIds).toEqual([next.correctId]);
      expect(next.options.some((option) => option.id.startsWith('enh:'))).toBe(false);
    }
    expect(question.key.id).toBe('C');
  });

  it('only uses diatonic chord answers and chord types that fit the key', () => {
    const cMajor = new Set([0, 2, 4, 5, 7, 9, 11]);
    for (const chordSet of ['triads', 'sevenths'] as const) {
      for (let i = 0; i < 80; i += 1) {
        const question = generateQuestion(
          settings({
            category: 'chords',
            keyMode: 'random',
            fixedKey: 'C',
            keyFlavor: 'major',
            clef: 'treble',
            chordSet,
            chordPool: 'non-diatonic',
            questionView: 'fretboard',
            fretboardKeyOnly: true,
          }),
          null,
        ) as ChordQuestion;
        expect(question.key.id).toBe('C');
        expect(question.nonDiatonic).toBe(false);
        expect(
          question.notes.every((note) => cMajor.has(((note.midi % 12) + 12) % 12)),
        ).toBe(true);
        expect(question.options.some((option) => option.id.endsWith(':enh'))).toBe(false);
        expect(question.validIds).toEqual([question.correctId]);
        const qualities = question.options.map((option) => option.id);
        if (chordSet === 'triads') {
          expect(qualities).not.toContain('augmented');
          expect(qualities).toContain('major');
          expect(qualities).toContain('minor');
          expect(qualities).toContain('diminished');
        } else {
          expect(qualities).not.toContain('dim7');
          expect(qualities).toContain('maj7');
          expect(qualities).toContain('min7');
        }
      }
    }
  });
});

describe('fretboard exact octave', () => {
  it('uses guitar 8vb and picks notes with a visible spot in the fret section', () => {
    const sections: [number, number][] = [
      [0, 5],
      [5, 10],
      [7, 12],
      [11, 12],
    ];
    for (const [start, end] of sections) {
      const playable = guitarPlayableMidis(start, end);
      for (const clef of ['treble', 'bass'] as const) {
        const config = settings({
          category: 'note-reading',
          clef,
          keyMode: 'random',
          keyFlavor: 'both',
          noteInput: 'fretboard',
          noteOctave: true,
          fretboardStart: start,
          fretboardEnd: end,
        });
        for (let i = 0; i < 40; i += 1) {
          const question = generateQuestion(config) as NoteQuestion;
          // Guitar sounds an octave lower than the written note on the staff.
          expect(playable.has(question.note.midi - 12)).toBe(true);
        }
      }
    }
  });
});

describe('weak spots', () => {
  it('offers missed answers more often', () => {
    const config = settings({ category: 'key-signatures', keyFlavor: 'major' });
    let hits = 0;
    for (let i = 0; i < 240; i += 1) {
      const question = generateQuestionFocused(config, null, ['G']);
      if (question.correctId === 'G') hits += 1;
    }
    // Baseline is 1/14 (about 17 of 240). The focused generator gives about 24%.
    expect(hits).toBeGreaterThan(30);
  });

  it('leaves rhythm questions alone', () => {
    const config = settings({ category: 'rhythm' });
    const question: Question = generateQuestionFocused(config, null, ['G']);
    expect(question.category).toBe('rhythm');
  });

  it('gives missed answers a readable name', () => {
    expect(weakSpotLabel('intervals', 'm3')).toBe('m3 · Minor 3rd');
    expect(weakSpotLabel('note-reading', 'F♯')).toBe('F♯');
    expect(weakSpotLabel('chords', 'major')).toBe('maj');
    expect(weakSpotLabel('chords', 'dom7')).toBe('7');
    expect(weakSpotLabel('chords', 'halfdim7')).toBe('m7♭5');
    expect(weakSpotLabel('key-signatures', 'Am')).toBe('A minor');
  });
});

describe('training schedules', () => {
  it('has templates with valid modes and options', () => {
    const ids = new Set<string>();
    for (const template of SCHEDULE_TEMPLATES) {
      expect(ids.has(template.id)).toBe(false);
      ids.add(template.id);
      expect(template.sessionMinutes).toBeGreaterThan(0);
      expect(template.modes.length).toBeGreaterThan(0);
      for (const mode of template.modes) {
        expect(mode.minutes).toBeGreaterThan(0);
        const config = applyModeOptions(settings(), mode.category, mode.options);
        expect(config.category).toBe(mode.category);
        expect(() => generateQuestion(config)).not.toThrow();
      }
    }
    expect(SCHEDULE_TEMPLATES.length).toBeGreaterThanOrEqual(5);
  });

  it('applies mode options without changing unrelated settings', () => {
    const base = settings({ category: 'chords', rhythmClick: true });
    const next = applyModeOptions(base, 'note-reading', {
      clef: 'bass',
      noteAccidentals: false,
      maxLedgerLines: 1,
      noteInput: 'piano',
      noteOctave: true,
    });
    expect(next.category).toBe('note-reading');
    expect(next.clef).toBe('bass');
    expect(next.noteAccidentals).toBe(false);
    expect(next.maxLedgerLines).toBe(1);
    expect(next.noteInput).toBe('piano');
    expect(next.noteOctave).toBe(true);
    expect(next.rhythmClick).toBe(true);
  });

  it('clones templates and sums mode minutes', () => {
    const template = SCHEDULE_TEMPLATES[0];
    const schedule = templateToSchedule(template);
    const intervalsMode = schedule.modes.find((mode) => mode.category === 'intervals');
    intervalsMode?.options.intervals?.push('P1');
    const templateIntervals = template.modes.find((mode) => mode.category === 'intervals');
    expect(templateIntervals?.options.intervals ?? []).not.toContain('P1');
    expect(scheduleModeMinutes(schedule)).toBe(
      schedule.modes.reduce((sum, mode) => sum + mode.minutes, 0),
    );
  });

  it('sanitizes stored schedules and rejects broken ones', () => {
    expect(sanitizeSchedule(null)).toBeNull();
    expect(sanitizeSchedule({ sessionMinutes: 0, modes: [] })).toBeNull();
    const fallback = defaultSchedule();
    const valid = sanitizeSchedule({
      ...fallback,
      name: '  Test plan  ',
      modes: [
        { category: 'rhythm', minutes: 4, options: { rhythmLevel: 2, rhythmBpm: 100 } },
        { category: 'chords', minutes: 0, options: {} },
        { category: 'bogus', minutes: 3, options: {} },
        { category: 'intervals', minutes: 6, options: { direction: 'down' } },
      ],
    });
    expect(valid).not.toBeNull();
    expect(valid?.name).toBe('Test plan');
    expect(valid?.modes.map((mode) => mode.category)).toEqual(['intervals', 'rhythm']);
    expect(valid?.modes[1].minutes).toBe(4);
    expect(valid?.modes[1].options.rhythmBpm).toBe(100);
  });
});

describe('daily reminder time', () => {
  it('parses and formats clock times', () => {
    expect(parseReminderTime('07:05')).toEqual({ hours: 7, minutes: 5 });
    expect(parseReminderTime('bad')).toEqual({ hours: 9, minutes: 0 });
    expect(formatReminderTime('07:05')).toBe('07:05');
    expect(formatReminderTime('9:5')).toBe('09:00');
  });

  it('finds the next reminder time later today or tomorrow', () => {
    const morning = new Date(2026, 11, 18, 8, 0, 0);
    expect(nextReminderAt('09:30', morning).getTime()).toBe(new Date(2026, 11, 18, 9, 30, 0).getTime());
    const evening = new Date(2026, 11, 18, 10, 0, 0);
    expect(nextReminderAt('09:30', evening).getTime()).toBe(new Date(2026, 11, 19, 9, 30, 0).getTime());
  });

  it('marks a reminder due once per day after its time', () => {
    const morning = new Date(2026, 11, 18, 8, 0, 0);
    const later = new Date(2026, 11, 18, 10, 0, 0);
    expect(isReminderDue('09:30', null, morning)).toBe(false);
    expect(isReminderDue('09:30', null, later)).toBe(true);
    expect(isReminderDue('09:30', localDateKey(later), later)).toBe(false);
    expect(isReminderDue('09:30', '2026-12-17', later)).toBe(true);
  });
});

describe('chord symbols', () => {
  it('labels chord choices with sheet chord symbols', () => {
    const base = settings({
      category: 'chords',
      chordSet: 'triads',
      keyMode: 'fixed',
      fixedKey: 'C',
      clef: 'treble',
    });
    const triad = generateQuestion(base);
    expect(triad.category).toBe('chords');
    if (triad.category !== 'chords') return;
    const root = triad.notes[0].name;
    expect(triad.options.map((option) => option.label).sort()).toEqual(
      [`${root}`, `${root}m`, `${root}dim`, `${root}aug`].sort(),
    );
    expect(triad.feedbackText).toContain(`${root}`);

    const seventh = generateQuestion({ ...base, chordSet: 'sevenths' });
    if (seventh.category !== 'chords') return;
    const seventhRoot = seventh.notes[0].name;
    expect(seventh.options.map((option) => option.label).sort()).toEqual(
      [`${seventhRoot}7`, `${seventhRoot}maj7`, `${seventhRoot}m7`, `${seventhRoot}m7♭5`, `${seventhRoot}dim7`].sort(),
    );
  });
});

describe('guitar voicings', () => {
  const rootC = { name: 'C', pc: 0 };
  const chordDef = (id: string) => {
    const found = GUITAR_CHORD_DEFS.find((chord) => chord.id === id);
    if (!found) throw new Error(`Missing chord ${id}`);
    return found;
  };

  it('accepts open C and G major shapes', () => {
    const cMajor = evaluateGuitarVoicing(rootC, chordDef('major'), [
      { stringIndex: 4, fret: 3 },
      { stringIndex: 3, fret: 2 },
      { stringIndex: 2, fret: 0 },
      { stringIndex: 1, fret: 1 },
      { stringIndex: 0, fret: 0 },
    ]);
    expect(cMajor.valid).toBe(true);
    expect(cMajor.issues).toEqual([]);

    const gMajor = evaluateGuitarVoicing({ name: 'G', pc: 7 }, chordDef('major'), [
      { stringIndex: 5, fret: 3 },
      { stringIndex: 4, fret: 2 },
      { stringIndex: 3, fret: 0 },
      { stringIndex: 2, fret: 0 },
      { stringIndex: 1, fret: 0 },
      { stringIndex: 0, fret: 3 },
    ]);
    expect(gMajor.valid).toBe(true);
  });

  it('rejects non-chord tones and missing required tones', () => {
    const result = evaluateGuitarVoicing(rootC, chordDef('major'), [
      { stringIndex: 4, fret: 3 },
      { stringIndex: 3, fret: 3 },
      { stringIndex: 2, fret: 0 },
    ]);
    expect(result.valid).toBe(false);
    expect(result.issues.some((issue) => issue.includes('Not a chord tone of C: F'))).toBe(true);
    expect(result.issues.some((issue) => issue.includes('Missing required chord tones: E (3rd)'))).toBe(true);
  });

  it('requires the extension named in the symbol', () => {
    const c9 = evaluateGuitarVoicing(rootC, chordDef('9'), [
      { stringIndex: 4, fret: 3 },
      { stringIndex: 3, fret: 2 },
      { stringIndex: 2, fret: 3 },
      { stringIndex: 0, fret: 0 },
    ]);
    expect(c9.valid).toBe(false);
    expect(c9.issues.some((issue) => issue.includes('Missing required chord tones: D (9th)'))).toBe(true);
    expect(requiredToneLabels(rootC, chordDef('13'))).toEqual([
      'C (root)',
      'E (3rd)',
      'B♭ (7th)',
      'A (13th)',
    ]);
  });

  it('checks fret span and barre playability and allows inversions', () => {
    const wide = evaluateGuitarVoicing(rootC, chordDef('major'), [
      { stringIndex: 5, fret: 8 },
      { stringIndex: 4, fret: 12 },
      { stringIndex: 3, fret: 5 },
    ]);
    expect(wide.issues.some((issue) => issue.includes('Fret span is 8 frets'))).toBe(true);

    const thirdInBass = evaluateGuitarVoicing(rootC, chordDef('major'), [
      { stringIndex: 5, fret: 0 },
      { stringIndex: 4, fret: 3 },
      { stringIndex: 3, fret: 5 },
    ]);
    expect(thirdInBass.valid).toBe(true);
    expect(thirdInBass.notes[0].role).toBe('third');

    const noBarre = evaluateGuitarVoicing(rootC, chordDef('major'), [
      { stringIndex: 5, fret: 1 },
      { stringIndex: 4, fret: 2 },
      { stringIndex: 3, fret: 3 },
      { stringIndex: 2, fret: 4 },
      { stringIndex: 1, fret: 4 },
    ]);
    expect(noBarre.issues.some((issue) => issue.includes('barre'))).toBe(true);
  });

  it('generates guitar questions for each complexity level', () => {
    expect(chordsForComplexity('triads').length).toBeLessThan(chordsForComplexity('sevenths').length);
    expect(chordsForComplexity('sevenths').length).toBeLessThan(
      chordsForComplexity('extensions').length,
    );
    for (const complexity of ['triads', 'sevenths', 'extensions'] as const) {
      const question = generateQuestion(
        settings({ category: 'guitar-voicings', guitarComplexity: complexity }),
      );
      expect(question.category).toBe('guitar-voicings');
      if (question.category !== 'guitar-voicings') continue;
      expect(question.chordSymbol).toBe(`${question.root.name}${question.chord.symbol}`);
      expect(question.options).toEqual([]);
      expect(question.complexity).toBe(complexity);
    }
  });

  it('checks shell, drop 2, drop 3, close and close triad styles', () => {
    const root = (name: string) => GUITAR_ROOTS.find((item) => item.name === name)!;
    const examples = [
      {
        style: 'shell' as const,
        root: root('C'),
        chord: chordDef('maj7'),
        voicing: [
          { stringIndex: 4, fret: 3 },
          { stringIndex: 3, fret: 2 },
          { stringIndex: 2, fret: 4 },
        ],
      },
      {
        style: 'drop2' as const,
        root: root('C'),
        chord: chordDef('maj7'),
        voicing: [
          { stringIndex: 3, fret: 5 },
          { stringIndex: 2, fret: 5 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 7 },
        ],
      },
      {
        style: 'drop3' as const,
        root: root('C'),
        chord: chordDef('maj7'),
        voicing: [
          { stringIndex: 4, fret: 3 },
          { stringIndex: 2, fret: 4 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 3 },
        ],
      },
      {
        style: 'close' as const,
        root: root('F'),
        chord: chordDef('maj7'),
        voicing: [
          { stringIndex: 3, fret: 3 },
          { stringIndex: 2, fret: 2 },
          { stringIndex: 1, fret: 1 },
          { stringIndex: 0, fret: 0 },
        ],
      },
      {
        style: 'triad' as const,
        root: root('C'),
        chord: chordDef('major'),
        voicing: [
          { stringIndex: 2, fret: 5 },
          { stringIndex: 1, fret: 5 },
          { stringIndex: 0, fret: 3 },
        ],
      },
    ];

    for (const example of examples) {
      const result = evaluateGuitarVoicing(
        example.root,
        example.chord,
        example.voicing,
        DEFAULT_CHORD_SYMBOL_STYLE,
        true,
        example.style,
      );
      expect(result.valid, example.style).toBe(true);
      expect(result.issues, example.style).toEqual([]);
      expect(result.notes.every((note) => note.role !== undefined)).toBe(true);
    }

    const cMajorShell = evaluateGuitarVoicing(
      root('C'),
      chordDef('maj7'),
      examples[1].voicing,
      DEFAULT_CHORD_SYMBOL_STYLE,
      false,
      'shell',
    );
    expect(cMajorShell.valid).toBe(false);
    expect(cMajorShell.issues.some((issue) => issue.includes('Shell voicings need exactly three notes'))).toBe(true);

    const wrongStrings = evaluateGuitarVoicing(
      root('D'),
      chordDef('min7'),
      [
        { stringIndex: 4, fret: 5 },
        { stringIndex: 2, fret: 2 },
        { stringIndex: 1, fret: 1 },
        { stringIndex: 0, fret: 1 },
      ],
      DEFAULT_CHORD_SYMBOL_STYLE,
      false,
      'drop2',
    );
    expect(wrongStrings.valid).toBe(false);
    expect(wrongStrings.issues.some((issue) => issue.includes('neighbouring strings'))).toBe(true);

    const styled = applyModeOptions(settings(), 'guitar-voicings', { guitarStyle: 'drop2' });
    expect(styled.guitarStyle).toBe('drop2');
    expect(defaultModeOptions('guitar-voicings', styled).guitarStyle).toBe('drop2');
    const sanitized = sanitizeSchedule({
      id: 'styled',
      name: 'Styled',
      sessionMinutes: 5,
      modes: [
        {
          category: 'guitar-voicings',
          minutes: 5,
          options: { guitarComplexity: 'triads', guitarStyle: 'drop3' },
        },
      ],
    });
    expect(sanitized?.modes[0].options.guitarStyle).toBe('drop3');
  });

  it('offers viable shapes and questions for every style', () => {
    for (const style of GUITAR_STYLES) {
      if (style.id === 'any') continue;
      const chords = guitarChordsForStyle(style.id);
      expect(chords.length).toBeGreaterThan(0);
      for (const root of GUITAR_ROOTS) {
        for (const chord of chords) {
          const found = findGuitarStyleVoicing(root, chord, style.id);
          if (!found) continue;
          const result = evaluateGuitarVoicing(
            root,
            chord,
            found,
            DEFAULT_CHORD_SYMBOL_STYLE,
            false,
            style.id,
          );
          expect(result.valid).toBe(true);
        }
      }
      for (let index = 0; index < 6; index += 1) {
        const question = generateQuestion(
          settings({ category: 'guitar-voicings', guitarStyle: style.id }),
        );
        expect(question.category).toBe('guitar-voicings');
        if (question.category !== 'guitar-voicings') continue;
        expect(question.style).toBe(style.id);
        expect(question.metaLine).toContain(style.label);
        expect(findGuitarStyleVoicing(question.root, question.chord, style.id)).not.toBeNull();
      }
    }
  });
});

describe('chord symbol style', () => {
  const jazz = {
    major: 'M',
    minor: '−',
    major7: 'Δ7',
    minor7: '−7',
    diminished: '°',
    augmented: '+',
    halfdim7: 'ø7',
    dim7: '°7',
  } as const;

  it('formats common chord types in the chosen style', () => {
    expect(formatChordSuffix('major', jazz)).toBe('M');
    expect(formatChordSuffix('minor', jazz)).toBe('−');
    expect(formatChordSuffix('maj7', jazz)).toBe('Δ7');
    expect(formatChordSuffix('min7', jazz)).toBe('−7');
    expect(formatChordSuffix('diminished', jazz)).toBe('°');
    expect(formatChordSuffix('augmented', jazz)).toBe('+');
    expect(formatChordSuffix('halfdim7', jazz)).toBe('ø7');
    expect(formatChordSuffix('dim7', jazz)).toBe('°7');
    expect(formatChordSuffix('maj9', jazz)).toBe('Δ9');
    expect(formatChordSuffix('m9', jazz)).toBe('−9');
    expect(formatChordSuffix('maj13', jazz)).toBe('Δ13');
    expect(formatChordSuffix('m13', jazz)).toBe('−13');
    expect(formatChordSuffix('madd9', jazz)).toBe('−add9');
  });

  it('uses the style in chord choices and feedback', () => {
    const style = { ...jazz, major: 'maj', minor: 'min' } as const;
    for (let i = 0; i < 30; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'C',
          keyFlavor: 'major',
          chordSet: 'triads',
          chordSymbolStyle: { ...style },
        }),
      ) as ChordQuestion;
      const root = question.notes[0].name;
      for (const option of question.options) {
        expect(option.label).toBe(
          `${root}${formatChordSuffix(option.id as ChordQuality, style)}`,
        );
      }
      expect(question.feedbackText).toContain(
        `${root}${formatChordSuffix(question.correctId as ChordQuality, style)}`,
      );
    }
  });

  it('uses the style in guitar chord symbols and weak spots', () => {
    for (let i = 0; i < 25; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'guitar-voicings',
          guitarComplexity: 'extensions',
          chordSymbolStyle: { ...jazz },
        }),
      );
      if (question.category !== 'guitar-voicings') continue;
      expect(question.chordSymbol).toBe(
        `${question.root.name}${formatChordSuffix(question.chord.id as ChordSuffixId, jazz)}`,
      );
      expect(question.correctId).toBe(`${question.root.name}${question.chord.symbol}`);
      expect(weakSpotLabel('guitar-voicings', question.correctId, jazz)).toBe(
        question.chordSymbol,
      );
    }
    expect(weakSpotLabel('chords', 'minor', jazz)).toBe('−');
    expect(weakSpotLabel('guitar-voicings', 'Am7', jazz)).toBe('A−7');
    expect(weakSpotLabel('guitar-voicings', 'B♭m7♭5', jazz)).toBe('B♭ø7');
  });

  it('uses the style in voicing feedback', () => {
    const cMinor = GUITAR_CHORD_DEFS.find((chord) => chord.id === 'minor');
    if (!cMinor) throw new Error('Missing minor chord');
    const result = evaluateGuitarVoicing(
      { name: 'C', pc: 0 },
      cMinor,
      [{ stringIndex: 5, fret: 1 }],
      jazz,
    );
    expect(result.issues.some((issue) => issue.includes('Not a chord tone of C−: F'))).toBe(true);
  });

  it('sanitizes saved symbol styles', () => {
    expect(sanitizeChordSymbolStyle(null)).toEqual(DEFAULT_CHORD_SYMBOL_STYLE);
    expect(sanitizeChordSymbolStyle({ minor: 'bogus', major7: 'Δ7' })).toEqual({
      ...DEFAULT_CHORD_SYMBOL_STYLE,
      major7: 'Δ7',
    });
  });
});

describe('german note names', () => {
  it('maps B to H and B♭ to B in note and key names', () => {
    expect(displayNoteName('B', true)).toBe('H');
    expect(displayNoteName('B♭', true)).toBe('B');
    expect(displayNoteName('B♯', true)).toBe('H♯');
    expect(displayNoteName('B', false)).toBe('B');
    expect(displayKeyName('B major', true)).toBe('H major');
    expect(displayKeyName('B♭ minor', true)).toBe('B minor');
    expect(displayKeySignature(getKey('Bb'), true)).toBe('2 flats (B, E♭)');
  });

  it('shows German labels in note reading while keeping option ids stable', () => {
    const fMajor = generateQuestion(
      settings({
        category: 'note-reading',
        keyMode: 'fixed',
        fixedKey: 'F',
        noteAccidentals: true,
        germanNoteNames: true,
      }),
      null,
    ) as NoteQuestion;
    expect(fMajor.germanNoteNames).toBe(true);
    expect(fMajor.options.map((option) => option.id)).toContain('B♭');
    expect(fMajor.options.find((option) => option.id === 'B♭')?.label).toBe('B');

    let sawH = false;
    for (let i = 0; i < 80; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'note-reading',
          keyMode: 'fixed',
          fixedKey: 'C',
          noteAccidentals: true,
          germanNoteNames: true,
        }),
        null,
      ) as NoteQuestion;
      expect(question.options.some((option) => option.id === question.correctId)).toBe(true);
      expect(question.feedbackText).toContain(question.note.display);
      expect(question.options.some((option) => option.label.includes('B♭'))).toBe(false);
      if (question.note.name === 'B') {
        sawH = true;
        expect(question.note.display.startsWith('H')).toBe(true);
      }
    }
    expect(sawH).toBe(true);
  });

  it('uses German roots in chord symbols and typed chord input', () => {
    expect(parseChordInput('Hm7', true)).toEqual({ root: 'B', quality: 'min7' });
    expect(parseChordInput('Bm7', true)).toEqual({ root: 'B♭', quality: 'min7' });
    expect(parseChordInput('Cism7', true)).toEqual({ root: 'C♯', quality: 'min7' });
    expect(parseChordInput('cis7', true)).toEqual({ root: 'C♯', quality: 'dom7' });
    expect(parseChordInput('Gesmaj7', true)).toEqual({ root: 'G♭', quality: 'maj7' });
    expect(parseChordInput('es7', true)).toEqual({ root: 'E♭', quality: 'dom7' });
    expect(parseChordInput('Asm7', true)).toEqual({ root: 'A♭', quality: 'min7' });
    expect(parseChordInput('Fis', true)).toEqual({ root: 'F♯', quality: 'major' });
    expect(parseChordInput('Des7', true)).toEqual({ root: 'D♭', quality: 'dom7' });
    expect(parseChordInput('Dis7', true)).toEqual({ root: 'D♯', quality: 'dom7' });
    expect(parseChordInput('Cis7')).toBeNull();
    expect(parseChordInput('Ges7')).toBeNull();
    expect(parseChordInput('Hm7')).toBeNull();
    expect(parseChordInput('Hmaj7')).toBeNull();
    expect(germanNoteRoot('cis')).toBe('C♯');
    expect(germanNoteRoot('ges')).toBe('G♭');
    expect(germanNoteRoot('as')).toBe('A♭');
    expect(germanNoteRoot('h')).toBe('B');
    expect(germanNoteRoot('b')).toBe('B♭');

    let sawBFlatRoot = false;
    for (let i = 0; i < 80; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'F',
          keyFlavor: 'major',
          chordSet: 'triads',
          germanNoteNames: true,
        }),
        null,
      ) as ChordQuestion;
      expect(question.feedbackText).not.toContain('B♭');
      for (const option of question.options) {
        expect(option.label).not.toContain('B♭');
      }
      if (question.notes[0].name === 'B♭') {
        sawBFlatRoot = true;
        expect(question.options.every((option) => option.label.startsWith('B'))).toBe(true);
        expect(question.feedbackText).toContain('B');
      }
    }
    expect(sawBFlatRoot).toBe(true);
  });

  it('uses German names in guitar voicings and voicing feedback', () => {
    const major = GUITAR_CHORD_DEFS.find((chord) => chord.id === 'major');
    if (!major) throw new Error('Missing major chord');
    expect(requiredToneLabels({ name: 'B', pc: 11 }, major, true)).toEqual([
      'H (root)',
      'D♯ (3rd)',
    ]);
    const result = evaluateGuitarVoicing(
      { name: 'B', pc: 11 },
      major,
      [{ stringIndex: 5, fret: 0 }],
      DEFAULT_CHORD_SYMBOL_STYLE,
      true,
    );
    expect(result.issues.some((issue) => issue.includes('Not a chord tone of H: E'))).toBe(true);

    let sawBOrFlat = false;
    for (let i = 0; i < 120; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'guitar-voicings',
          guitarComplexity: 'triads',
          germanNoteNames: true,
        }),
        null,
      );
      if (question.category !== 'guitar-voicings') continue;
      expect(question.germanNoteNames).toBe(true);
      expect(question.chordSymbol.startsWith(displayNoteName(question.root.name, true))).toBe(
        true,
      );
      expect(question.chordSymbol).not.toContain('B♭');
      if (question.root.name === 'B' || question.root.name === 'B♭') {
        sawBOrFlat = true;
        expect(question.chordSymbol.startsWith(question.root.name === 'B' ? 'H' : 'B')).toBe(
          true,
        );
      }
    }
    expect(sawBOrFlat).toBe(true);
  });

  it('uses German key names and weak-spot labels', () => {
    const question = generateQuestion(
      settings({ category: 'key-signatures', keyFlavor: 'major', germanNoteNames: true }),
      null,
    ) as KeySignatureQuestion;
    expect(question.germanNoteNames).toBe(true);
    expect(question.options.find((option) => option.id === 'B')?.label).toBe('H major');
    expect(question.options.find((option) => option.id === 'Bb')?.label).toBe('B major');
    expect(question.options.some((option) => option.label.includes('B♭'))).toBe(false);
    expect(question.feedbackText).not.toContain('B♭');

    expect(weakSpotLabel('note-reading', 'B', DEFAULT_CHORD_SYMBOL_STYLE, true)).toBe('H');
    expect(weakSpotLabel('note-reading', 'B♭', DEFAULT_CHORD_SYMBOL_STYLE, true)).toBe('B');
    expect(weakSpotLabel('key-signatures', 'Bb', DEFAULT_CHORD_SYMBOL_STYLE, true)).toBe(
      'B major',
    );
    expect(
      weakSpotLabel('guitar-voicings', 'B♭m7♭5', DEFAULT_CHORD_SYMBOL_STYLE, true),
    ).toBe('Bm7♭5');
  });
});

describe('non-diatonic chords', () => {
  const TRIAD_INTERVALS: Record<string, number[]> = {
    major: [0, 4, 7],
    minor: [0, 3, 7],
    diminished: [0, 3, 6],
    augmented: [0, 4, 8],
  };
  const SEVENTH_INTERVALS: Record<string, number[]> = {
    dom7: [0, 4, 7, 10],
    maj7: [0, 4, 7, 11],
    min7: [0, 3, 7, 10],
    halfdim7: [0, 3, 6, 10],
    dim7: [0, 3, 6, 9],
  };
  const cMajorPcs = new Set([0, 2, 4, 5, 7, 9, 11]);

  it('builds non-diatonic triads with notes outside the key', () => {
    for (let i = 0; i < 80; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'C',
          keyFlavor: 'major',
          chordSet: 'triads',
          chordPool: 'non-diatonic',
        }),
        null,
      ) as ChordQuestion;
      expect(question.nonDiatonic).toBe(true);
      expect(question.degree).toBe(-1);
      expect(question.notes).toHaveLength(3);
      expect(question.feedbackText).toContain('non-diatonic chord in C major');
      expect(question.options.some((option) => option.id === question.correctId)).toBe(true);

      const pcs = question.notes.map((note) => note.midi % 12);
      expect(pcs.some((pc) => !cMajorPcs.has(pc))).toBe(true);
      const semitones = question.notes.map((note) => note.midi - question.notes[0].midi);
      expect(semitones).toEqual(TRIAD_INTERVALS[question.correctId]);
      for (const note of question.notes) {
        expect(Math.abs(note.accidental)).toBeLessThanOrEqual(1);
      }
      const rootLabel = displayNoteName(question.notes[0].name, false);
      expect(question.options.every((option) => option.label.startsWith(rootLabel))).toBe(true);
    }
  });

  it('builds non-diatonic seventh chords with four notes', () => {
    for (let i = 0; i < 50; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'C',
          keyFlavor: 'major',
          chordSet: 'sevenths',
          chordPool: 'non-diatonic',
        }),
        null,
      ) as ChordQuestion;
      expect(question.nonDiatonic).toBe(true);
      expect(question.notes).toHaveLength(4);
      const pcs = question.notes.map((note) => note.midi % 12);
      expect(pcs.some((pc) => !cMajorPcs.has(pc))).toBe(true);
      const semitones = question.notes.map((note) => note.midi - question.notes[0].midi);
      expect(semitones).toEqual(SEVENTH_INTERVALS[question.correctId]);
      for (const note of question.notes) {
        expect(Math.abs(note.accidental)).toBeLessThanOrEqual(1);
      }
    }
  });

  it('mixes diatonic and non-diatonic chords when Both is on', () => {
    let diatonicCount = 0;
    let nonDiatonicCount = 0;
    for (let i = 0; i < 140; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'C',
          keyFlavor: 'major',
          chordSet: 'triads',
          chordPool: 'both',
        }),
        null,
      ) as ChordQuestion;
      const pcs = question.notes.map((note) => note.midi % 12);
      if (question.nonDiatonic) {
        nonDiatonicCount += 1;
        expect(question.degree).toBe(-1);
        expect(pcs.some((pc) => !cMajorPcs.has(pc))).toBe(true);
      } else {
        diatonicCount += 1;
        expect(question.degree).toBeGreaterThanOrEqual(0);
        expect(pcs.every((pc) => cMajorPcs.has(pc))).toBe(true);
        expect(question.feedbackText).not.toContain('non-diatonic');
      }
    }
    expect(diatonicCount).toBeGreaterThan(10);
    expect(nonDiatonicCount).toBeGreaterThan(10);
  });

  it('supports non-diatonic chords in minor keys', () => {
    const aMinorPcs = new Set([0, 2, 4, 5, 7, 9, 11]);
    for (let i = 0; i < 40; i += 1) {
      const question = generateQuestion(
        settings({
          category: 'chords',
          keyMode: 'fixed',
          fixedKey: 'Am',
          keyFlavor: 'minor',
          chordSet: 'triads',
          chordPool: 'non-diatonic',
        }),
        null,
      ) as ChordQuestion;
      expect(question.nonDiatonic).toBe(true);
      const pcs = question.notes.map((note) => note.midi % 12);
      expect(pcs.some((pc) => !aMinorPcs.has(pc))).toBe(true);
    }
  });

  it('passes the chord pool through schedule options', () => {
    const base = settings({ category: 'chords', chordSet: 'triads', chordPool: 'diatonic' });
    expect(defaultModeOptions('chords', base).chordPool).toBe('diatonic');
    const next = applyModeOptions(base, 'chords', { chordPool: 'non-diatonic' });
    expect(next.chordPool).toBe('non-diatonic');
    expect(next.category).toBe('chords');
    expect(next.chordSet).toBe('triads');
  });
});
