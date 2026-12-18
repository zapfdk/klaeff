import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, getKey, type Settings } from '../src/music/theory';
import {
  RHYTHM_FEATURE_PATTERNS,
  RHYTHM_GROOVES,
  RHYTHM_LEVELS,
  RHYTHM_PATTERNS,
  generateQuestion,
  normalizeRhythmTokens,
  rhythmStepsFromTokens,
  rhythmTiming,
  rhythmValueDef,
  type RhythmQuestion,
} from '../src/music/exercises';

const TRIPLET_BEAT = ['triplet-eighth', 'triplet-eighth', 'triplet-eighth'];

function settings(patch: Partial<Settings> = {}): Settings {
  return {
    ...DEFAULT_SETTINGS,
    intervals: [...DEFAULT_SETTINGS.intervals],
    ...patch,
  };
}

function beats(tokens: string[]): number {
  return tokens.reduce((sum, token) => sum + rhythmValueDef(token).beats, 0);
}

function expectNormalized(
  tokens: string[],
  meter: number,
  expected: string[],
): void {
  const actual = normalizeRhythmTokens(tokens, meter);
  expect(actual, `${meter}/4: ${tokens.join(' ')}`).toEqual(expected);
  expect(beats(actual), `${meter}/4 duration`).toBeCloseTo(beats(tokens), 5);
  expect(normalizeRhythmTokens(actual, meter), 'idempotent').toEqual(actual);
}

describe('rhythm tie normalization: merging unnecessary ties', () => {
  it('merges two tied eighths into a quarter', () => {
    expectNormalized(['eighth', '~eighth'], 4, ['quarter']);
    expectNormalized(['eighth', '~eighth'], 2, ['quarter']);
    expectNormalized(['eighth', '~eighth'], 3, ['quarter']);
  });

  it('merges two tied sixteenths into an eighth', () => {
    expectNormalized(['sixteenth', '~sixteenth'], 4, ['eighth']);
    expectNormalized(['sixteenth', '~sixteenth'], 2, ['eighth']);
  });

  it('merges a dotted eighth tied to a sixteenth into a quarter', () => {
    expectNormalized(['dotted-eighth', '~sixteenth'], 4, ['quarter']);
    expectNormalized(['dotted-eighth', '~sixteenth'], 2, ['quarter']);
  });

  it('merges a quarter tied to an eighth into a dotted quarter on a beat', () => {
    expectNormalized(['quarter', '~eighth'], 4, ['dotted-quarter']);
    expectNormalized(['quarter', '~eighth'], 2, ['dotted-quarter']);
    expectNormalized(['quarter', '~eighth'], 3, ['dotted-quarter']);
  });

  it('merges a quarter tied to a quarter into a half on a beat', () => {
    expectNormalized(['quarter', '~quarter'], 4, ['half']);
    expectNormalized(['quarter', '~quarter'], 2, ['half']);
    expectNormalized(['quarter', '~quarter'], 3, ['half']);
  });

  it('merges a dotted quarter tied to an eighth into a half', () => {
    expectNormalized(['dotted-quarter', '~eighth'], 4, ['half']);
    expectNormalized(['dotted-quarter', '~eighth'], 2, ['half']);
  });

  it('merges a half tied to a quarter into a dotted half', () => {
    expectNormalized(['half', '~quarter'], 4, ['dotted-half']);
    expectNormalized(['half', '~quarter'], 3, ['dotted-half']);
  });

  it('merges a dotted half tied to a quarter into a whole note', () => {
    expectNormalized(['dotted-half', '~quarter'], 4, ['whole']);
  });

  it('merges the reported quarter plus two tied eighths', () => {
    expectNormalized(['quarter', 'eighth', '~eighth'], 4, ['quarter', 'quarter']);
    expectNormalized(
      ['quarter', 'eighth', '~eighth', 'quarter', 'quarter'],
      4,
      ['quarter', 'quarter', 'quarter', 'quarter'],
    );
    expectNormalized(['quarter', '~eighth', '~eighth'], 4, ['half']);
    expectNormalized(['quarter', '~eighth', 'eighth'], 4, ['dotted-quarter', 'eighth']);
  });

  it('merges longer tied chains when one value fits', () => {
    expectNormalized(['quarter', '~quarter', '~quarter'], 4, ['dotted-half']);
    expectNormalized(['eighth', '~eighth', '~eighth', '~eighth'], 4, ['half']);
    expectNormalized(['sixteenth', '~sixteenth', '~sixteenth', '~sixteenth'], 4, ['quarter']);
    expectNormalized(['dotted-eighth', '~sixteenth', '~eighth'], 4, ['dotted-quarter']);
    expectNormalized(['quarter', '~sixteenth', '~sixteenth'], 4, ['dotted-quarter']);
    expectNormalized(['quarter', '~eighth', '~eighth'], 4, ['half']);
    expectNormalized(['quarter', '~quarter', '~eighth'], 4, ['half', '~eighth']);
    expectNormalized(['half', '~eighth'], 4, ['half', '~eighth']);
    expectNormalized(['quarter', '~quarter', '~quarter', '~eighth'], 4, ['half', '~dotted-quarter']);
    expectNormalized(['dotted-half', '~eighth'], 4, ['half', '~dotted-quarter']);
  });

  it('keeps a tie when the total is not one note value', () => {
    expectNormalized(['quarter', '~sixteenth'], 4, ['quarter', '~sixteenth']);
    expectNormalized(['quarter', '~sixteenth', '~sixteenth', '~sixteenth'], 4, ['quarter', '~dotted-eighth']);
  });
});

describe('rhythm tie normalization: 4/4 middle of the bar', () => {
  it('does not merge a tie on beat 2 into a half note that hides beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', '~quarter', 'quarter'],
      4,
      ['quarter', 'quarter', '~quarter', 'quarter'],
    );
  });

  it('keeps a half note on beat 1 and a half note on beat 3', () => {
    expectNormalized(['half', 'half'], 4, ['half', 'half']);
    expectNormalized(['half', 'quarter', 'quarter'], 4, ['half', 'quarter', 'quarter']);
  });

  it('allows a whole note and a dotted half starting on beat 1', () => {
    expectNormalized(['whole'], 4, ['whole']);
    expectNormalized(['dotted-half', 'quarter'], 4, ['dotted-half', 'quarter']);
    expectNormalized(['quarter', '~half'], 4, ['dotted-half']);
  });

  it('does not merge a tie on beat 2 into a dotted quarter that hides beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', '~eighth', 'eighth', 'quarter'],
      4,
      ['quarter', 'quarter', '~eighth', 'eighth', 'quarter'],
    );
  });

  it('keeps a tie that already shows beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', '~quarter', 'quarter'],
      4,
      ['quarter', 'quarter', '~quarter', 'quarter'],
    );
    expectNormalized(
      ['quarter', 'quarter', '~quarter', '~quarter'],
      4,
      ['quarter', 'quarter', '~half'],
    );
  });

  it('merges a tie that ends on beat 3 or starts on beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', 'quarter', '~quarter'],
      4,
      ['quarter', 'quarter', 'half'],
    );
    expectNormalized(
      ['half', 'eighth', '~eighth', 'quarter'],
      4,
      ['half', 'quarter', 'quarter'],
    );
  });

  it('splits an off-beat note that crosses beat 3', () => {
    expectNormalized(
      ['eighth', 'eighth', '~quarter', 'quarter', 'quarter'],
      4,
      ['eighth', 'eighth', '~quarter', 'quarter', 'quarter'],
    );
    expectNormalized(
      ['quarter', 'quarter', 'eighth', 'eighth', '~quarter'],
      4,
      ['quarter', 'quarter', 'eighth', 'eighth', '~quarter'],
    );
  });
});

describe('rhythm tie normalization: 3/4', () => {
  it('allows a half note on beat 2', () => {
    expectNormalized(['quarter', 'half'], 3, ['quarter', 'half']);
    expectNormalized(['half', 'quarter'], 3, ['half', 'quarter']);
    expectNormalized(['dotted-half'], 3, ['dotted-half']);
  });

  it('merges a tie on beat 1 into a half note', () => {
    expectNormalized(['quarter', '~quarter', 'quarter'], 3, ['half', 'quarter']);
    expectNormalized(['quarter', '~quarter', '~quarter'], 3, ['dotted-half']);
    expectNormalized(['quarter', '~half'], 3, ['dotted-half']);
  });

  it('does not merge a tie on beat 2 into a dotted quarter that hides beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', '~eighth', 'eighth'],
      3,
      ['quarter', 'quarter', '~eighth', 'eighth'],
    );
  });

  it('keeps ties that show beat 2 or beat 3', () => {
    expectNormalized(
      ['quarter', 'quarter', '~eighth', 'eighth'],
      3,
      ['quarter', 'quarter', '~eighth', 'eighth'],
    );
    expectNormalized(
      ['eighth', 'eighth', '~quarter', 'quarter'],
      3,
      ['eighth', 'eighth', '~quarter', 'quarter'],
    );
    expectNormalized(
      ['eighth', 'eighth', '~eighth', 'eighth', 'quarter'],
      3,
      ['eighth', 'eighth', '~eighth', 'eighth', 'quarter'],
    );
    expectNormalized(
      ['quarter', 'eighth', 'eighth', '~quarter'],
      3,
      ['quarter', 'eighth', 'eighth', '~quarter'],
    );
  });

  it('merges a tie that can be a dotted quarter on beat 1', () => {
    expectNormalized(
      ['quarter', '~eighth', 'eighth', 'quarter'],
      3,
      ['dotted-quarter', 'eighth', 'quarter'],
    );
  });
});

describe('rhythm tie normalization: 2/4', () => {
  it('merges ties that fill one or two beats', () => {
    expectNormalized(['quarter', '~quarter'], 2, ['half']);
    expectNormalized(['eighth', '~eighth', 'quarter'], 2, ['quarter', 'quarter']);
    expectNormalized(['quarter', 'eighth', '~eighth'], 2, ['quarter', 'quarter']);
    expectNormalized(['eighth', '~eighth', '~eighth', '~eighth'], 2, ['half']);
    expectNormalized(['eighth', '~quarter', 'eighth'], 2, ['dotted-quarter', 'eighth']);
    expectNormalized(['quarter', '~eighth', 'eighth'], 2, ['dotted-quarter', 'eighth']);
  });

  it('keeps ties that show beat 2', () => {
    expectNormalized(
      ['eighth', 'eighth', '~eighth', 'eighth'],
      2,
      ['eighth', 'eighth', '~eighth', 'eighth'],
    );
    expectNormalized(
      ['eighth', 'eighth', '~quarter'],
      2,
      ['eighth', 'eighth', '~quarter'],
    );
    expectNormalized(
      ['sixteenth', 'sixteenth', 'eighth', '~eighth', 'eighth'],
      2,
      ['sixteenth', 'sixteenth', 'eighth', '~eighth', 'eighth'],
    );
    expectNormalized(
      ['eighth', 'eighth', '~eighth', '~eighth'],
      2,
      ['eighth', 'eighth', '~quarter'],
    );
  });

  it('leaves single syncopated notes alone', () => {
    expectNormalized(['eighth', 'quarter', 'eighth'], 2, ['eighth', 'quarter', 'eighth']);
    expectNormalized(['eighth', 'dotted-quarter'], 2, ['eighth', 'dotted-quarter']);
    expectNormalized(['eighth', 'dotted-eighth'], 2, ['eighth', 'dotted-eighth']);
  });
});

describe('rhythm tie normalization: rests, triplets and dangling ties', () => {
  it('does not merge across a rest', () => {
    expectNormalized(
      ['quarter', 'rest-quarter', 'eighth', '~eighth'],
      4,
      ['quarter', 'rest-quarter', 'quarter'],
    );
    expectNormalized(
      ['eighth', 'rest-eighth', 'eighth', '~eighth', 'quarter', 'quarter'],
      4,
      ['eighth', 'rest-eighth', 'quarter', 'quarter', 'quarter'],
    );
  });

  it('leaves triplets alone and merges a tie before them', () => {
    expectNormalized(
      ['quarter', '~quarter', ...TRIPLET_BEAT, 'quarter'],
      4,
      ['half', ...TRIPLET_BEAT, 'quarter'],
    );
  });

  it('removes a dangling tie and a tie after a rest or triplet', () => {
    expectNormalized(['~quarter', 'quarter'], 2, ['quarter', 'quarter']);
    expectNormalized(['rest-quarter', '~quarter', 'quarter'], 2, ['rest-quarter', 'quarter', 'quarter']);
    expectNormalized(
      ['triplet-eighth', '~triplet-eighth', 'triplet-eighth', 'quarter'],
      2,
      ['triplet-eighth', 'triplet-eighth', 'triplet-eighth', 'quarter'],
    );
  });
});

describe('rhythm tie normalization: curated library and generated questions', () => {
  it('keeps every named groove bar normalized', () => {
    for (const groove of RHYTHM_GROOVES) {
      for (const bar of groove.bars) {
        expect(
          normalizeRhythmTokens(bar, groove.meter),
          `${groove.name}: ${bar.join(' ')}`,
        ).toEqual(bar);
      }
    }
  });

  it('keeps every curated pattern and feature pattern normalized', () => {
    for (const level of RHYTHM_LEVELS) {
      for (const [meter, patterns] of Object.entries(RHYTHM_PATTERNS[level.id])) {
        for (const pattern of patterns) {
          expect(
            normalizeRhythmTokens(pattern, Number(meter)),
            `level ${level.id} ${meter}/4: ${pattern.join(' ')}`,
          ).toEqual(pattern);
        }
      }
    }
    for (const [feature, byMeter] of Object.entries(RHYTHM_FEATURE_PATTERNS)) {
      for (const [meter, patterns] of Object.entries(byMeter)) {
        for (const pattern of patterns) {
          expect(
            normalizeRhythmTokens(pattern, Number(meter)),
            `${feature} ${meter}/4: ${pattern.join(' ')}`,
          ).toEqual(pattern);
        }
      }
    }
  });

  it('generates only normalized bars for every level, meter and measure count', () => {
    for (const level of RHYTHM_LEVELS) {
      for (const meter of [2, 3, 4]) {
        for (const measures of [1, 2, 4] as const) {
          for (let i = 0; i < 3; i += 1) {
            const question = generateQuestion(
              settings({
                category: 'rhythm',
                rhythmLevel: level.id,
                rhythmMeter: meter,
                rhythmMeasures: measures,
                rhythmTies: true,
                rhythmRests: true,
                rhythmTriplets: true,
              }),
              null,
            ) as RhythmQuestion;
            expect(question.category).toBe('rhythm');
            for (let bar = 0; bar < measures; bar += 1) {
              const barStart = bar * meter;
              const barEnd = barStart + meter;
              const barSteps = question.steps.filter(
                (step) => step.onset >= barStart && step.onset < barEnd,
              );
              const tokens = barSteps.map(
                (step) => `${step.tied ? '~' : ''}${step.valueId}`,
              );
              expect(
                normalizeRhythmTokens(tokens, meter),
                `level ${level.id} ${meter}/4 bar ${bar + 1}: ${tokens.join(' ')}`,
              ).toEqual(tokens);
              expect(
                beats(tokens),
                `level ${level.id} ${meter}/4 bar ${bar + 1} (beatsPerBar ${question.beatsPerBar}, measures ${question.measures}): ${tokens.join(' ')}`,
              ).toBeCloseTo(meter, 5);
            }
          }
        }
      }
    }
  });

  it('keeps the same sounding onsets after normalization', () => {
    const original = rhythmStepsFromTokens(['quarter', 'eighth', '~eighth', 'quarter', 'quarter']);
    const normalized = rhythmStepsFromTokens(
      normalizeRhythmTokens(['quarter', 'eighth', '~eighth', 'quarter', 'quarter'], 4),
    );
    const makeQuestion = (steps: RhythmQuestion['steps']): RhythmQuestion => ({
      id: 1,
      category: 'rhythm',
      clef: 'treble',
      key: getKey('C'),
      steps,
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
    });
    expect(rhythmTiming(makeQuestion(normalized), false).map((item) => item.onset)).toEqual(
      rhythmTiming(makeQuestion(original), false).map((item) => item.onset),
    );
  });
});
