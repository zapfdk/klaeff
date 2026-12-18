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
  MIN_INTERVALS,
  PRESETS,
  PRESET_LABELS,
  getPresetFor,
  normalizeIntervals,
  type ClefSetting,
  type Direction,
  type IntervalId,
  type IntervalPresetId,
  type KeyMode,
  type Settings,
} from '../music/theory';

interface SettingsPanelProps {
  settings: Settings;
  poolNotice: string | null;
  onKeyModeChange: (mode: KeyMode) => void;
  onFixedKeyChange: (id: string) => void;
  onClefChange: (clef: ClefSetting) => void;
  onPresetChange: (preset: IntervalPresetId) => void;
  onToggleInterval: (id: IntervalId) => void;
  onDirectionChange: (direction: Direction) => void;
  onStaffOnlyChange: (value: boolean) => void;
  onAutoPlayChange: (value: boolean) => void;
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

export function SettingsPanel({
  settings,
  poolNotice,
  onKeyModeChange,
  onFixedKeyChange,
  onClefChange,
  onPresetChange,
  onToggleInterval,
  onDirectionChange,
  onStaffOnlyChange,
  onAutoPlayChange,
}: SettingsPanelProps) {
  const currentKey = KEYS.find((key) => key.id === settings.fixedKey) ?? KEYS[0];
  const activePreset = getPresetFor(settings.intervals);
  const selectedIds = normalizeIntervals(settings.intervals);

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
      <p className="settings-note">Key, clef, and interval changes start a new interval.</p>

      <section className="setting-group">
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
                {KEYS.map((key) => (
                  <option key={key.id} value={key.id}>
                    {key.name}
                  </option>
                ))}
              </select>
              <ChevronDown size={16} aria-hidden="true" />
            </div>
            <p className="setting-help">{currentKey.signature}</p>
          </>
        ) : (
          <div className="random-key-note">
            <Shuffle size={15} aria-hidden="true" />
            A new major key for every question.
          </div>
        )}
      </section>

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

        <p className="setting-help">Each question shows four choices. Keep at least three intervals in the pool.</p>
      </section>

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

      <section className="setting-group">
        <div className="setting-label-row">
          <span className="setting-label">Reading options</span>
        </div>

        <div className="toggle-list">
          <div className="toggle-row">
            <div>
              <p className="toggle-title">Staff only</p>
              <p className="toggle-desc">Keep both notes inside the staff.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.staffOnly}
              aria-label="Staff only"
              className={`switch ${settings.staffOnly ? 'is-on' : ''}`}
              onClick={() => onStaffOnlyChange(!settings.staffOnly)}
            >
              <span />
            </button>
          </div>

          <div className="toggle-row">
            <div>
              <p className="toggle-title">Auto-play new interval</p>
              <p className="toggle-desc">Hear it when the question appears.</p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.autoPlay}
              aria-label="Auto-play new interval"
              className={`switch ${settings.autoPlay ? 'is-on' : ''}`}
              onClick={() => onAutoPlayChange(!settings.autoPlay)}
            >
              <span />
            </button>
          </div>
        </div>
      </section>

      <p className="settings-foot">Settings save in this browser.</p>
    </aside>
  );
}
