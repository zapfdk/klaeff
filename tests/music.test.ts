import { describe, expect, it } from 'vitest';
import {
  ALL_KEYS,
  DEFAULT_SETTINGS,
  INTERVALS,
  KEYS,
  LETTER_INDEX,
  MINOR_KEYS,
  accidentalSymbol,
  getKey,
  guitarPlayableMidis,
  keysForFlavor,
  ledgerRange,
  makeNote,
  notesInKey,
  transposeByInterval,
  type Settings,
} from '../src/music/theory';
import { detectPitch, frequencyToMidi } from '../src/music/pitch';
import {
  RHYTHM_LEVELS,
  evaluateRhythm,
  generateQuestion,
  generateQuestionFocused,
  parseChordInput,
  rhythmTiming,
  weakSpotLabel,
  type ChordQuestion,
  type KeySignatureQuestion,
  type NoteQuestion,
  type Question,
  type RhythmQuestion,
} from '../src/music/exercises';
import {
  SCHEDULE_TEMPLATES,
  applyModeOptions,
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
        const late = taps.map((tap, index) => (index === 0 ? tap + 0.5 : tap));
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
