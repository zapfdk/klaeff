import {
  ArrowDown,
  ArrowUp,
  AudioLines,
  Check,
  ChevronDown,
  Shuffle,
  SlidersHorizontal,
} from 'lucide-react';
import {
  CLEFS,
  CLEF_IDS,
  INTERVALS,
  INTERVAL_ORDER,
  KEYS,
  LEDGER_LINE_OPTIONS,
  MIN_INTERVALS,
  PRESETS,
  PRESET_LABELS,
  displayKeyName,
  displayKeySignature,
  getPresetFor,
  keysForFlavor,
  normalizeIntervals,
  type ChordPool,
  type ChordSet,
  type ClefSetting,
  type Direction,
  type GuitarComplexity,
  type GuitarStyle,
  type IntervalId,
  type IntervalPresetId,
  type KeyFlavor,
  type KeyMode,
  type RhythmLevel,
  type RhythmMeasures,
  type RhythmMeter,
  type Settings,
} from '../music/theory';
import { RHYTHM_LEVELS, RHYTHM_MEASURES, RHYTHM_METERS, RHYTHM_TEMPOS } from '../music/exercises';
import { GUITAR_COMPLEXITIES, GUITAR_STYLES } from '../music/guitar';

interface SettingsPanelProps {
  settings: Settings;
  poolNotice: string | null;
  progress: { answered: number; correct: number; bestStreak: number; missedCount: number };
  missedLabels: string[];
  onKeyModeChange: (mode: KeyMode) => void;
  onFixedKeyChange: (id: string) => void;
  onKeyFlavorChange: (flavor: KeyFlavor) => void;
  onClearMissed: () => void;
  onClefChange: (clef: ClefSetting) => void;
  onPresetChange: (preset: IntervalPresetId) => void;
  onToggleInterval: (id: IntervalId) => void;
  onDirectionChange: (direction: Direction) => void;
  onChordSetChange: (chordSet: ChordSet) => void;
  onChordPoolChange: (pool: ChordPool) => void;
  onGuitarComplexityChange: (complexity: GuitarComplexity) => void;
  onGuitarStyleChange: (style: GuitarStyle) => void;
  onMaxLedgerLinesChange: (lines: number) => void;
  onNoteAccidentalsChange: (value: boolean) => void;
  onAutoPlayChange: (value: boolean) => void;
  onRhythmLevelChange: (level: RhythmLevel) => void;
  onRhythmMeasuresChange: (measures: RhythmMeasures) => void;
  onRhythmBpmChange: (bpm: number) => void;
  onRhythmMeterChange: (meter: RhythmMeter) => void;
  onRhythmClickChange: (value: boolean) => void;
  onRhythmSwingChange: (value: boolean) => void;
  onRhythmDifferentNotesChange: (value: boolean) => void;
  onRhythmTripletsChange: (value: boolean) => void;
  onRhythmRestsChange: (value: boolean) => void;
  onRhythmTiesChange: (value: boolean) => void;
}

const CLEF_OPTIONS: { id: ClefSetting; label: string; symbol: string }[] = [
  { id: 'treble', label: 'Treble', symbol: CLEFS.treble.symbol },
  { id: 'bass', label: 'Bass', symbol: CLEFS.bass.symbol },
  { id: 'alto', label: 'Alto', symbol: CLEFS.alto.symbol },
  { id: 'tenor', label: 'Tenor', symbol: CLEFS.tenor.symbol },
  { id: 'mixed', label: 'Mixed', symbol: '' },
];

const DIRECTIONS: { id: Direction; label: string }[] = [
  { id: 'up', label: 'Up' },
  { id: 'down', label: 'Down' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'together', label: 'Together' },
];

const PRESET_ORDER: IntervalPresetId[] = ['starter', 'common', 'all'];

const CHORD_SET_OPTIONS: { id: ChordSet; label: string }[] = [
  { id: 'triads', label: 'Triads' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'sevenths', label: '7ths' },
];

const CHORD_POOL_OPTIONS: { id: ChordPool; label: string; description: string }[] = [
  { id: 'diatonic', label: 'Diatonic', description: 'Chords use only notes from the chosen key.' },
  {
    id: 'both',
    label: 'Both',
    description: 'Diatonic and non-diatonic chords take turns.',
  },
  {
    id: 'non-diatonic',
    label: 'Non-diatonic',
    description: 'Every chord uses at least one note outside the key, shown with its accidental.',
  },
];

export function SettingsPanel({
  settings,
  poolNotice,
  progress,
  missedLabels,
  onKeyModeChange,
  onFixedKeyChange,
  onKeyFlavorChange,
  onClearMissed,
  onClefChange,
  onPresetChange,
  onToggleInterval,
  onDirectionChange,
  onChordSetChange,
  onChordPoolChange,
  onGuitarComplexityChange,
  onGuitarStyleChange,
  onMaxLedgerLinesChange,
  onNoteAccidentalsChange,
  onAutoPlayChange,
  onRhythmLevelChange,
  onRhythmMeasuresChange,
  onRhythmBpmChange,
  onRhythmMeterChange,
  onRhythmClickChange,
  onRhythmSwingChange,
  onRhythmDifferentNotesChange,
  onRhythmTripletsChange,
  onRhythmRestsChange,
  onRhythmTiesChange,
}: SettingsPanelProps) {
  const category = settings.category;
  const keyOptions = category === 'intervals' ? KEYS : keysForFlavor(settings.keyFlavor);
  const currentKey = keyOptions.find((key) => key.id === settings.fixedKey) ?? keyOptions[0];
  const activePreset = getPresetFor(settings.intervals);
  const selectedIds = normalizeIntervals(settings.intervals);
  const flavorLabel =
    settings.keyFlavor === 'both'
      ? 'Major and minor'
      : settings.keyFlavor === 'minor'
        ? 'Minor keys'
        : 'Major keys';
  const usesKeyAndClef =
    category === 'intervals' || category === 'note-reading' || category === 'chords';
  const usesAudio = category !== 'key-signatures' && category !== 'guitar-voicings';
  const rhythmLevel =
    RHYTHM_LEVELS.find((level) => level.id === settings.rhythmLevel) ?? RHYTHM_LEVELS[0];
  const tempo = RHYTHM_TEMPOS.find((item) => item.bpm === settings.rhythmBpm) ?? RHYTHM_TEMPOS[1];
  const meterLabel =
    settings.rhythmMeter === 'auto'
      ? `Auto (${rhythmLevel.meters.map((beats) => `${beats}/4`).join(', ')})`
      : `${settings.rhythmMeter}/4 time`;

  return (
    <aside className="settings-panel" aria-label="Practice setup">
      <div className="settings-header">
        <div>
          <p className="eyebrow">Practice setup</p>
          <h2>Shape the exercise</h2>
        </div>
        <span className="settings-icon" aria-hidden="true">
          <SlidersHorizontal size={19} />
        </span>
      </div>
      <p className="settings-note">Setup changes start a new question.</p>

      {category === 'key-signatures' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Keys</span>
            <span>{flavorLabel}</span>
          </div>

          <div className="segmented three" role="group" aria-label="Key type">
            {(['major', 'minor', 'both'] as KeyFlavor[]).map((flavor) => (
              <button
                key={flavor}
                type="button"
                className={settings.keyFlavor === flavor ? 'is-active' : ''}
                onClick={() => onKeyFlavorChange(flavor)}
                aria-pressed={settings.keyFlavor === flavor}
              >
                {flavor === 'major' ? 'Major' : flavor === 'minor' ? 'Minor' : 'Both'}
              </button>
            ))}
          </div>

          <p className="setting-help">
            {settings.keyFlavor === 'both'
              ? 'Each question picks major or minor and shows the 14 keys of that mode.'
              : settings.keyFlavor === 'minor'
                ? 'Each question shows a minor key signature and all 14 minor keys.'
                : 'Each question shows a major key signature and all 14 major keys.'}
          </p>
        </section>
      )}

      {category === 'rhythm' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Level</span>
            <span>{rhythmLevel.description}</span>
          </div>

          <div className="segmented four" role="group" aria-label="Rhythm level">
            {RHYTHM_LEVELS.map((level) => (
              <button
                key={level.id}
                type="button"
                className={settings.rhythmLevel === level.id ? 'is-active' : ''}
                onClick={() => onRhythmLevelChange(level.id)}
                aria-pressed={settings.rhythmLevel === level.id}
                title={level.description}
              >
                Level {level.id}
              </button>
            ))}
          </div>

          <p className="setting-help">
            Level {rhythmLevel.id}: {rhythmLevel.description.toLowerCase()}.
          </p>

          <div className="setting-label-row rhythm-option-row">
            <span className="setting-label">Measures</span>
            <span>{settings.rhythmMeasures === 1 ? '1 bar' : `${settings.rhythmMeasures} bars`}</span>
          </div>

          <div className="segmented three" role="group" aria-label="Rhythm measures">
            {RHYTHM_MEASURES.map((item) => (
              <button
                key={item.id}
                type="button"
                className={settings.rhythmMeasures === item.id ? 'is-active' : ''}
                onClick={() => onRhythmMeasuresChange(item.id)}
                aria-pressed={settings.rhythmMeasures === item.id}
                title={`${item.label} per question`}
              >
                {item.id}
              </button>
            ))}
          </div>

          <p className="setting-help">Number of bars in each rhythm question.</p>

          <div className="setting-label-row rhythm-option-row">
            <span className="setting-label">Time signature</span>
            <span>{meterLabel}</span>
          </div>

          <div className="segmented cols-4" role="group" aria-label="Time signature">
            {RHYTHM_METERS.map((meter) => (
              <button
                key={String(meter.id)}
                type="button"
                className={settings.rhythmMeter === meter.id ? 'is-active' : ''}
                onClick={() => onRhythmMeterChange(meter.id)}
                aria-pressed={settings.rhythmMeter === meter.id}
                title={meter.id === 'auto' ? 'Follow the level' : `${meter.label} time`}
              >
                {meter.label}
              </button>
            ))}
          </div>

          <div className="setting-label-row rhythm-option-row">
            <span className="setting-label">Tempo</span>
            <span>
              {tempo.label} · {settings.rhythmBpm} beats per minute
            </span>
          </div>

          <div className="segmented cols-5" role="group" aria-label="Metronome tempo">
            {RHYTHM_TEMPOS.map((item) => (
              <button
                key={item.bpm}
                type="button"
                className={settings.rhythmBpm === item.bpm ? 'is-active' : ''}
                onClick={() => onRhythmBpmChange(item.bpm)}
                aria-pressed={settings.rhythmBpm === item.bpm}
                aria-label={`${item.bpm} beats per minute, ${item.label}`}
                title={`${item.bpm} beats per minute · ${item.label}`}
              >
                {item.bpm}
              </button>
            ))}
          </div>

          <p className="setting-help">
            A correct tap keeps the rhythm. The count-in always clicks on every beat.
          </p>

          <div className="toggle-list rhythm-toggle-list">
            <div className="toggle-row">
              <div>
                <p className="toggle-title">Metronome while tapping</p>
                <p className="toggle-desc">Click on every beat while you tap the rhythm.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmClick}
                aria-label="Metronome while tapping"
                className={`switch ${settings.rhythmClick ? 'is-on' : ''}`}
                onClick={() => onRhythmClickChange(!settings.rhythmClick)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Different notes</p>
                <p className="toggle-desc">
                  Use changing notes across the staff instead of the same B for every note.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmDifferentNotes}
                aria-label="Different notes"
                className={`switch ${settings.rhythmDifferentNotes ? 'is-on' : ''}`}
                onClick={() => onRhythmDifferentNotesChange(!settings.rhythmDifferentNotes)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Triplets</p>
                <p className="toggle-desc">Add eighth-note triplets to any level.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmTriplets}
                aria-label="Triplets"
                className={`switch ${settings.rhythmTriplets ? 'is-on' : ''}`}
                onClick={() => onRhythmTripletsChange(!settings.rhythmTriplets)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Rests</p>
                <p className="toggle-desc">Add rests to any level.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmRests}
                aria-label="Rests"
                className={`switch ${settings.rhythmRests ? 'is-on' : ''}`}
                onClick={() => onRhythmRestsChange(!settings.rhythmRests)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Ties</p>
                <p className="toggle-desc">Add tied notes to any level.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmTies}
                aria-label="Ties"
                className={`switch ${settings.rhythmTies ? 'is-on' : ''}`}
                onClick={() => onRhythmTiesChange(!settings.rhythmTies)}
              >
                <span />
              </button>
            </div>

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Swing eighth notes</p>
                <p className="toggle-desc">
                  {settings.rhythmLevel === 1
                    ? 'Available from Level 2.'
                    : 'Eighth-note pairs play long–short, like a shuffle.'}
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.rhythmSwing}
                aria-label="Swing eighth notes"
                className={`switch ${settings.rhythmSwing ? 'is-on' : ''}`}
                disabled={settings.rhythmLevel === 1}
                onClick={() => onRhythmSwingChange(!settings.rhythmSwing)}
              >
                <span />
              </button>
            </div>
          </div>
        </section>
      )}

      {usesKeyAndClef && (
        <section className="setting-group">
          {category !== 'intervals' && (
            <>
              <div className="setting-label-row">
                <span className="setting-label">Keys</span>
                <span>{flavorLabel}</span>
              </div>

              <div className="segmented three" role="group" aria-label="Key type">
                {(['major', 'minor', 'both'] as KeyFlavor[]).map((flavor) => (
                  <button
                    key={flavor}
                    type="button"
                    className={settings.keyFlavor === flavor ? 'is-active' : ''}
                    onClick={() => onKeyFlavorChange(flavor)}
                    aria-pressed={settings.keyFlavor === flavor}
                  >
                    {flavor === 'major' ? 'Major' : flavor === 'minor' ? 'Minor' : 'Both'}
                  </button>
                ))}
              </div>
            </>
          )}

          <div className="setting-label-row">
            <span className="setting-label">Key</span>
            <span>{settings.keyMode === 'fixed' ? 'Same key each time' : 'New key each time'}</span>
          </div>

          <div className="segmented two" role="group" aria-label="Key mode">
            <button
              type="button"
              className={settings.keyMode === 'fixed' ? 'is-active' : ''}
              onClick={() => onKeyModeChange('fixed')}
              aria-pressed={settings.keyMode === 'fixed'}
            >
              Fixed key
            </button>
            <button
              type="button"
              className={settings.keyMode === 'random' ? 'is-active' : ''}
              onClick={() => onKeyModeChange('random')}
              aria-pressed={settings.keyMode === 'random'}
            >
              Random key
            </button>
          </div>

          {settings.keyMode === 'fixed' ? (
            <>
              <div className="select-wrap">
                <select
                  value={settings.fixedKey}
                  onChange={(event) => onFixedKeyChange(event.target.value)}
                  aria-label="Fixed key"
                >
                  {keyOptions.map((key) => (
                    <option key={key.id} value={key.id}>
                      {displayKeyName(key.name, settings.germanNoteNames)}
                    </option>
                  ))}
                </select>
                <ChevronDown size={16} aria-hidden="true" />
              </div>
              <p className="setting-help">
                {displayKeySignature(currentKey, settings.germanNoteNames)}
              </p>
            </>
          ) : (
            <div className="random-key-note">
              <Shuffle size={15} aria-hidden="true" />
              A new major key for every question.
            </div>
          )}
        </section>
      )}

      {usesKeyAndClef && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Clef</span>
            <span>{settings.clef === 'mixed' ? 'All four clefs' : `${CLEFS[settings.clef].name} clef`}</span>
          </div>

          <div className="clef-grid" role="group" aria-label="Clef">
            {CLEF_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={`clef-button ${settings.clef === option.id ? 'is-active' : ''}`}
                onClick={() => onClefChange(option.id)}
                aria-pressed={settings.clef === option.id}
                title={option.id === 'mixed' ? 'Mix treble, bass, alto, and tenor' : `${option.label} clef`}
              >
                <span className="clef-symbol" aria-hidden="true">
                  {option.id === 'mixed' ? <Shuffle size={17} /> : option.symbol}
                </span>
                <span>{option.label}</span>
              </button>
            ))}
          </div>

          <p className="setting-help">
            {settings.clef === 'mixed'
              ? 'Treble, bass, alto, and tenor clefs take turns.'
              : `The ${CLEFS[settings.clef].name.toLowerCase()} clef stays on the staff.`}
          </p>
        </section>
      )}

      {category === 'intervals' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Intervals</span>
            <span>
              {settings.intervals.length} selected
              {activePreset ? ` · ${PRESET_LABELS[activePreset]}` : ' · Custom'}
            </span>
          </div>

          <div className="segmented three" role="group" aria-label="Interval preset">
            {PRESET_ORDER.map((preset) => (
              <button
                key={preset}
                type="button"
                className={activePreset === preset ? 'is-active' : ''}
                onClick={() => onPresetChange(preset)}
                aria-pressed={activePreset === preset}
              >
                {PRESET_LABELS[preset]}
              </button>
            ))}
          </div>

          <div className="interval-grid" role="group" aria-label="Intervals in the pool">
            {INTERVAL_ORDER.map((id) => {
              const interval = INTERVALS[id];
              const active = selectedIds.includes(id);
              const locked = active && selectedIds.length <= MIN_INTERVALS;

              return (
                <button
                  key={id}
                  type="button"
                  className={`interval-chip ${active ? 'is-active' : ''}`}
                  onClick={() => onToggleInterval(id)}
                  aria-pressed={active}
                  title={
                    locked
                      ? 'Keep at least 3 intervals selected'
                      : `${interval.name} · ${interval.semitones} semitone${
                          interval.semitones === 1 ? '' : 's'
                        }`
                  }
                >
                  <span className="chip-short">{interval.short}</span>
                  <span className="chip-name">{interval.name}</span>
                  {active && <Check size={13} aria-hidden="true" />}
                </button>
              );
            })}
          </div>

          {poolNotice && (
            <p className="pool-notice" role="status">
              {poolNotice}
            </p>
          )}

          <p className="setting-help">
            Every interval in the pool appears as an answer choice. Keep at least three intervals.
          </p>
        </section>
      )}

      {category === 'intervals' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Direction</span>
            <span>
              {settings.direction === 'mixed'
                ? 'Up and down'
                : settings.direction === 'up'
                  ? 'Low to high'
                  : settings.direction === 'down'
                    ? 'High to low'
                    : 'Both notes at once'}
            </span>
          </div>

          <div className="segmented four" role="group" aria-label="Direction">
            {DIRECTIONS.map((direction) => (
              <button
                key={direction.id}
                type="button"
                className={settings.direction === direction.id ? 'is-active' : ''}
                onClick={() => onDirectionChange(direction.id)}
                aria-pressed={settings.direction === direction.id}
              >
                {direction.id === 'up' && <ArrowUp size={14} aria-hidden="true" />}
                {direction.id === 'down' && <ArrowDown size={14} aria-hidden="true" />}
                {direction.id === 'mixed' && <Shuffle size={14} aria-hidden="true" />}
                {direction.id === 'together' && <AudioLines size={14} aria-hidden="true" />}
                {direction.label}
              </button>
            ))}
          </div>
        </section>
      )}

      {category === 'chords' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Chord types</span>
            <span>
              {settings.chordSet === 'triads'
                ? 'Triads only'
                : settings.chordSet === 'sevenths'
                  ? 'Seventh chords only'
                  : 'Triads and 7th chords'}
            </span>
          </div>

          <div className="segmented three" role="group" aria-label="Chord types">
            {CHORD_SET_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={settings.chordSet === option.id ? 'is-active' : ''}
                onClick={() => onChordSetChange(option.id)}
                aria-pressed={settings.chordSet === option.id}
                title={
                  option.id === 'triads'
                    ? 'Three-note chords only'
                    : option.id === 'sevenths'
                      ? 'Four-note seventh chords only'
                      : 'Mix triads and seventh chords'
                }
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="setting-help">
            {settings.chordSet === 'triads'
              ? 'Three-note chords: major, minor, diminished and augmented.'
              : settings.chordSet === 'sevenths'
                ? 'Four-note chords: dominant 7th, major 7th, minor 7th, half-diminished 7th and diminished 7th.'
                : 'Triads and seventh chords take turns. Seventh chords add a fourth note.'}
          </p>

          <div className="setting-label-row rhythm-option-row">
            <span className="setting-label">Chord pool</span>
            <span>
              {settings.chordPool === 'non-diatonic'
                ? 'Non-diatonic only'
                : settings.chordPool === 'both'
                  ? 'Diatonic and non-diatonic'
                  : 'Diatonic only'}
            </span>
          </div>

          <div className="segmented three" role="group" aria-label="Chord pool">
            {CHORD_POOL_OPTIONS.map((option) => (
              <button
                key={option.id}
                type="button"
                className={settings.chordPool === option.id ? 'is-active' : ''}
                onClick={() => onChordPoolChange(option.id)}
                aria-pressed={settings.chordPool === option.id}
                title={option.description}
              >
                {option.label}
              </button>
            ))}
          </div>

          <p className="setting-help">
            {CHORD_POOL_OPTIONS.find((option) => option.id === settings.chordPool)?.description ??
              ''}
          </p>
        </section>
      )}

      {category === 'guitar-voicings' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Voicing style</span>
            <span>
              {GUITAR_STYLES.find((item) => item.id === settings.guitarStyle)?.label ??
                'Any voicing'}
            </span>
          </div>

          <div className="select-wrap">
            <select
              value={settings.guitarStyle}
              onChange={(event) => onGuitarStyleChange(event.target.value as GuitarStyle)}
              aria-label="Voicing style"
            >
              {GUITAR_STYLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </div>

          <p className="setting-help">
            {GUITAR_STYLES.find((item) => item.id === settings.guitarStyle)?.description ?? ''}
          </p>

          {settings.guitarStyle === 'any' ? (
            <>
              <div className="setting-label-row rhythm-option-row">
                <span className="setting-label">Chord complexity</span>
                <span>
                  {GUITAR_COMPLEXITIES.find((item) => item.id === settings.guitarComplexity)
                    ?.label ?? 'Triads'}
                </span>
              </div>

              <div className="segmented three" role="group" aria-label="Chord complexity">
                {GUITAR_COMPLEXITIES.map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    className={settings.guitarComplexity === item.id ? 'is-active' : ''}
                    onClick={() => onGuitarComplexityChange(item.id)}
                    aria-pressed={settings.guitarComplexity === item.id}
                    title={item.description}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <p className="setting-help">
                {GUITAR_COMPLEXITIES.find((item) => item.id === settings.guitarComplexity)
                  ?.description ?? ''}
              </p>
            </>
          ) : (
            <p className="setting-help">
              {GUITAR_STYLES.find((item) => item.id === settings.guitarStyle)?.chordTypes} See
              the Voicing guide below the exercise for fretboard examples with marked chord
              tones.
            </p>
          )}
        </section>
      )}

      {usesAudio && category !== 'rhythm' && (
        <section className="setting-group">
          <div className="setting-label-row">
            <span className="setting-label">Reading options</span>
          </div>

          {usesKeyAndClef && (
            <div className="ledger-setting">
              <div className="setting-label-row">
                <span className="setting-label">Ledger lines</span>
                <span>
                  {settings.maxLedgerLines === 0
                    ? 'Staff only'
                    : `${settings.maxLedgerLines} allowed above and below`}
                </span>
              </div>

              <div className="segmented cols-6" role="group" aria-label="Allowed ledger lines">
                {LEDGER_LINE_OPTIONS.map((lines) => (
                  <button
                    key={lines}
                    type="button"
                    className={settings.maxLedgerLines === lines ? 'is-active' : ''}
                    onClick={() => onMaxLedgerLinesChange(lines)}
                    aria-pressed={settings.maxLedgerLines === lines}
                    title={
                      lines === 0
                        ? 'No ledger lines: notes stay inside the staff'
                        : `Up to ${lines} ledger line${lines === 1 ? '' : 's'} above and below the staff`
                    }
                  >
                    {lines}
                  </button>
                ))}
              </div>

              <p className="setting-help">
                {settings.maxLedgerLines === 0
                  ? 'Notes stay inside the five staff lines.'
                  : `More lines allow a wider note range. Notes may go up to ${settings.maxLedgerLines} ledger line${
                      settings.maxLedgerLines === 1 ? '' : 's'
                    } above and below the staff.`}
              </p>
            </div>
          )}

          <div className="toggle-list">
            {category === 'note-reading' && (
              <div className="toggle-row">
                <div>
                  <p className="toggle-title">Accidentals</p>
                  <p className="toggle-desc">Show notes with sharp, flat and natural signs.</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.noteAccidentals}
                  aria-label="Accidentals"
                  className={`switch ${settings.noteAccidentals ? 'is-on' : ''}`}
                  onClick={() => onNoteAccidentalsChange(!settings.noteAccidentals)}
                >
                  <span />
                </button>
              </div>
            )}

            <div className="toggle-row">
              <div>
                <p className="toggle-title">Auto-play new question</p>
                <p className="toggle-desc">Hear it when the question appears.</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.autoPlay}
                aria-label="Auto-play new question"
                className={`switch ${settings.autoPlay ? 'is-on' : ''}`}
                onClick={() => onAutoPlayChange(!settings.autoPlay)}
              >
                <span />
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="setting-group">
        <div className="setting-label-row">
          <span className="setting-label">Progress</span>
          <span>{progress.answered} answered</span>
        </div>
        <p className="setting-help">
          {progress.answered === 0
            ? 'Your answers are saved on this device for each exercise.'
            : `${progress.correct} correct · best streak ${progress.bestStreak}. Saved on this device.`}
        </p>

        {category !== 'rhythm' && (
          <>
            <div className="setting-label-row rhythm-option-row">
              <span className="setting-label">Weak spots</span>
              <span>{progress.missedCount} to review</span>
            </div>
            <p className="setting-help">
              {progress.missedCount === 0
                ? 'Questions you miss come back more often.'
                : 'Missed answers come back more often until you get them right.'}
            </p>
            {progress.missedCount > 0 && (
              <>
                <ul className="weak-spot-list" aria-label="Weak spots to review">
                  {missedLabels.map((label, index) => (
                    <li key={`${label}-${index}`} className="weak-spot-chip">
                      {label}
                    </li>
                  ))}
                </ul>
                <button type="button" className="ghost-button" onClick={onClearMissed}>
                  Clear weak spots
                </button>
              </>
            )}
          </>
        )}
      </section>
    </aside>
  );
}
