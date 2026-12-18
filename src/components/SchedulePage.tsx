import { Bell, BellOff, Check, Clock, Play, Sparkles } from 'lucide-react';
import {
  CATEGORY_ORDER,
  SCHEDULE_TEMPLATES,
  defaultModeOptions,
  modeOptionSummary,
  scheduleModeMinutes,
  type ModeOptions,
  type ScheduleMode,
  type ScheduleTemplate,
  type TrainingSchedule,
} from '../music/schedule';
import {
  RHYTHM_LEVELS,
  RHYTHM_MEASURES,
  RHYTHM_METERS,
  RHYTHM_TEMPOS,
  categoryInfo,
} from '../music/exercises';
import { GUITAR_COMPLEXITIES, GUITAR_STYLES } from '../music/guitar';
import {
  LEDGER_LINE_OPTIONS,
  PRESETS,
  getPresetFor,
  type CategoryId,
  type ChordPool,
  type ChordSet,
  type ClefSetting,
  type Direction,
  type GuitarComplexity,
  type GuitarStyle,
  type IntervalPresetId,
  type KeyFlavor,
  type KeyMode,
  type NoteInputMode,
  type RhythmLevel,
  type RhythmMeasures,
  type RhythmMeter,
  type Settings,
} from '../music/theory';

export interface SessionSummary {
  scheduleName: string;
  answered: number;
  correct: number;
  endedEarly: boolean;
}

interface SchedulePageProps {
  schedule: TrainingSchedule;
  sessionRunning: boolean;
  summary: SessionSummary | null;
  currentSettings: Settings;
  reminderEnabled: boolean;
  reminderTime: string;
  reminderPermission: NotificationPermission | 'unsupported';
  onScheduleChange: (schedule: TrainingSchedule) => void;
  onUseTemplate: (template: ScheduleTemplate) => void;
  onStart: () => void;
  onReminderToggle: (enabled: boolean) => void;
  onReminderTimeChange: (time: string) => void;
}

const CLEF_OPTIONS: { id: ClefSetting; label: string }[] = [
  { id: 'treble', label: 'Treble' },
  { id: 'bass', label: 'Bass' },
  { id: 'alto', label: 'Alto' },
  { id: 'tenor', label: 'Tenor' },
  { id: 'mixed', label: 'Mixed' },
];

const NOTE_INPUT_OPTIONS: { id: NoteInputMode; label: string }[] = [
  { id: 'buttons', label: 'Buttons' },
  { id: 'piano', label: 'Piano' },
  { id: 'fretboard', label: 'Fretboard' },
  { id: 'midi', label: 'MIDI' },
  { id: 'audio', label: 'Audio' },
];

const DIRECTION_OPTIONS: { id: Direction; label: string }[] = [
  { id: 'up', label: 'Up' },
  { id: 'down', label: 'Down' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'together', label: 'Together' },
];

const PRESET_OPTIONS: { id: IntervalPresetId; label: string }[] = [
  { id: 'starter', label: 'Starter pool' },
  { id: 'common', label: 'Common pool' },
  { id: 'all', label: 'All intervals' },
];

const CHORD_SET_OPTIONS: { id: ChordSet; label: string }[] = [
  { id: 'triads', label: 'Triads' },
  { id: 'mixed', label: 'Triads and 7ths' },
  { id: 'sevenths', label: '7th chords' },
];

const CHORD_POOL_OPTIONS: { id: ChordPool; label: string }[] = [
  { id: 'diatonic', label: 'Diatonic' },
  { id: 'both', label: 'Diatonic and non-diatonic' },
  { id: 'non-diatonic', label: 'Non-diatonic' },
];

const KEY_FLAVOR_OPTIONS: { id: KeyFlavor; label: string }[] = [
  { id: 'major', label: 'Major keys' },
  { id: 'minor', label: 'Minor keys' },
  { id: 'both', label: 'Major and minor' },
];

const KEY_MODE_OPTIONS: { id: KeyMode; label: string }[] = [
  { id: 'fixed', label: 'Same key each time' },
  { id: 'random', label: 'Random key' },
];

function clampMinutes(value: number, low: number, high: number): number {
  if (!Number.isFinite(value)) return low;
  return Math.max(low, Math.min(high, Math.round(value)));
}

export function SchedulePage({
  schedule,
  sessionRunning,
  summary,
  currentSettings,
  reminderEnabled,
  reminderTime,
  reminderPermission,
  onScheduleChange,
  onUseTemplate,
  onStart,
  onReminderToggle,
  onReminderTimeChange,
}: SchedulePageProps) {
  const enabledModes = schedule.modes;
  const modeMinutes = scheduleModeMinutes(schedule);
  const sessionValid = schedule.sessionMinutes >= 1 && enabledModes.length > 0;
  const accuracy =
    summary && summary.answered > 0 ? Math.round((summary.correct / summary.answered) * 100) : null;

  function commit(next: TrainingSchedule) {
    onScheduleChange({ ...next, templateId: null });
  }

  function findMode(category: CategoryId): ScheduleMode | undefined {
    return schedule.modes.find((mode) => mode.category === category);
  }

  function toggleMode(category: CategoryId) {
    if (findMode(category)) {
      commit({ ...schedule, modes: schedule.modes.filter((mode) => mode.category !== category) });
      return;
    }
    const minutes = clampMinutes(5, 1, Math.min(120, Math.max(1, schedule.sessionMinutes)));
    const next: ScheduleMode = {
      category,
      minutes,
      options: defaultModeOptions(category, currentSettings),
    };
    const modes = [...schedule.modes, next].sort(
      (a, b) => CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category),
    );
    commit({ ...schedule, modes });
  }

  function changeModeMinutes(category: CategoryId, value: number) {
    const minutes = clampMinutes(value, 1, 120);
    commit({
      ...schedule,
      modes: schedule.modes.map((mode) =>
        mode.category === category ? { ...mode, minutes } : mode,
      ),
    });
  }

  function changeOptions(category: CategoryId, patch: Partial<ModeOptions>) {
    commit({
      ...schedule,
      modes: schedule.modes.map((mode) =>
        mode.category === category
          ? { ...mode, options: { ...mode.options, ...patch } }
          : mode,
      ),
    });
  }

  function renderOptions(mode: ScheduleMode) {
    const options = mode.options;
    switch (mode.category) {
      case 'intervals': {
        const preset = getPresetFor(options.intervals ?? PRESETS.common);
        return (
          <>
            <label className="schedule-field">
              <span>Pool</span>
              <select
                value={preset ?? ''}
                onChange={(event) =>
                  changeOptions('intervals', {
                    intervals: [...PRESETS[event.target.value as IntervalPresetId]],
                  })
                }
              >
                {preset === null && <option value="">Custom pool</option>}
                {PRESET_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Direction</span>
              <select
                value={options.direction ?? 'mixed'}
                onChange={(event) =>
                  changeOptions('intervals', { direction: event.target.value as Direction })
                }
              >
                {DIRECTION_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Clef</span>
              <select
                value={options.clef ?? 'treble'}
                onChange={(event) =>
                  changeOptions('intervals', { clef: event.target.value as ClefSetting })
                }
              >
                {CLEF_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        );
      }
      case 'note-reading':
        return (
          <>
            <label className="schedule-field">
              <span>Clef</span>
              <select
                value={options.clef ?? 'treble'}
                onChange={(event) =>
                  changeOptions('note-reading', { clef: event.target.value as ClefSetting })
                }
              >
                {CLEF_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Answer input</span>
              <select
                value={options.noteInput ?? 'buttons'}
                onChange={(event) =>
                  changeOptions('note-reading', { noteInput: event.target.value as NoteInputMode })
                }
              >
                {NOTE_INPUT_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Ledger lines</span>
              <select
                value={options.maxLedgerLines ?? 2}
                onChange={(event) =>
                  changeOptions('note-reading', { maxLedgerLines: Number(event.target.value) })
                }
              >
                {LEDGER_LINE_OPTIONS.map((lines) => (
                  <option key={lines} value={lines}>
                    {lines === 0 ? 'None' : `${lines}`}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Keys</span>
              <select
                value={options.keyMode ?? 'random'}
                onChange={(event) =>
                  changeOptions('note-reading', { keyMode: event.target.value as KeyMode })
                }
              >
                {KEY_MODE_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.noteAccidentals ?? false}
                onChange={(event) =>
                  changeOptions('note-reading', { noteAccidentals: event.target.checked })
                }
              />
              Accidentals
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.noteOctave ?? false}
                onChange={(event) =>
                  changeOptions('note-reading', { noteOctave: event.target.checked })
                }
              />
              Exact octave
            </label>
          </>
        );
      case 'chords':
        return (
          <>
            <label className="schedule-field">
              <span>Chord types</span>
              <select
                value={options.chordSet ?? 'mixed'}
                onChange={(event) =>
                  changeOptions('chords', { chordSet: event.target.value as ChordSet })
                }
              >
                {CHORD_SET_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Chord pool</span>
              <select
                value={options.chordPool ?? 'diatonic'}
                onChange={(event) =>
                  changeOptions('chords', { chordPool: event.target.value as ChordPool })
                }
              >
                {CHORD_POOL_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Clef</span>
              <select
                value={options.clef ?? 'treble'}
                onChange={(event) =>
                  changeOptions('chords', { clef: event.target.value as ClefSetting })
                }
              >
                {CLEF_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        );
      case 'rhythm':
        return (
          <>
            <label className="schedule-field">
              <span>Level</span>
              <select
                value={options.rhythmLevel ?? 1}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmLevel: Number(event.target.value) as RhythmLevel })
                }
              >
                {RHYTHM_LEVELS.map((level) => (
                  <option key={level.id} value={level.id}>
                    Level {level.id} · {level.description}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Tempo</span>
              <select
                value={options.rhythmBpm ?? 80}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmBpm: Number(event.target.value) })
                }
              >
                {RHYTHM_TEMPOS.map((tempo) => (
                  <option key={tempo.bpm} value={tempo.bpm}>
                    {tempo.bpm} BPM · {tempo.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Meter</span>
              <select
                value={String(options.rhythmMeter ?? 'auto')}
                onChange={(event) =>
                  changeOptions('rhythm', {
                    rhythmMeter:
                      event.target.value === 'auto'
                        ? 'auto'
                        : (Number(event.target.value) as RhythmMeter),
                  })
                }
              >
                {RHYTHM_METERS.map((meter) => (
                  <option key={String(meter.id)} value={String(meter.id)}>
                    {meter.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Measures</span>
              <select
                value={options.rhythmMeasures ?? 1}
                onChange={(event) =>
                  changeOptions('rhythm', {
                    rhythmMeasures: Number(event.target.value) as RhythmMeasures,
                  })
                }
              >
                {RHYTHM_MEASURES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmClick ?? true}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmClick: event.target.checked })
                }
              />
              Metronome click
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmSwing ?? false}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmSwing: event.target.checked })
                }
              />
              Swing eighths
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmDifferentNotes ?? false}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmDifferentNotes: event.target.checked })
                }
              />
              Different notes
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmTriplets ?? false}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmTriplets: event.target.checked })
                }
              />
              Triplets
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmRests ?? false}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmRests: event.target.checked })
                }
              />
              Rests
            </label>
            <label className="schedule-check">
              <input
                type="checkbox"
                checked={options.rhythmTies ?? false}
                onChange={(event) =>
                  changeOptions('rhythm', { rhythmTies: event.target.checked })
                }
              />
              Ties
            </label>
          </>
        );
      case 'guitar-voicings':
        return (
          <>
            <label className="schedule-field">
              <span>Voicing style</span>
              <select
                value={options.guitarStyle ?? 'any'}
                onChange={(event) =>
                  changeOptions('guitar-voicings', {
                    guitarStyle: event.target.value as GuitarStyle,
                  })
                }
              >
                {GUITAR_STYLES.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            {(options.guitarStyle ?? 'any') === 'any' && (
              <label className="schedule-field">
                <span>Chord complexity</span>
                <select
                  value={options.guitarComplexity ?? 'triads'}
                  onChange={(event) =>
                    changeOptions('guitar-voicings', {
                      guitarComplexity: event.target.value as GuitarComplexity,
                    })
                  }
                >
                  {GUITAR_COMPLEXITIES.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </label>
            )}
          </>
        );
      default:
        return (
          <>
            <label className="schedule-field">
              <span>Key types</span>
              <select
                value={options.keyFlavor ?? 'major'}
                onChange={(event) =>
                  changeOptions('key-signatures', { keyFlavor: event.target.value as KeyFlavor })
                }
              >
                {KEY_FLAVOR_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="schedule-field">
              <span>Keys</span>
              <select
                value={options.keyMode ?? 'random'}
                onChange={(event) =>
                  changeOptions('key-signatures', { keyMode: event.target.value as KeyMode })
                }
              >
                {KEY_MODE_OPTIONS.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
          </>
        );
    }
  }

  return (
    <div className="schedule-page">
      {summary && (
        <section className="schedule-card session-summary" aria-live="polite">
          <div className="schedule-card-head">
            <div>
              <p className="schedule-eyebrow">Last session</p>
              <h2>{summary.scheduleName}</h2>
            </div>
            <span className="template-level">{summary.endedEarly ? 'Ended early' : 'Complete'}</span>
          </div>
          <div className="session-summary-stats">
            <div>
              <span>Answered</span>
              <strong>{summary.answered}</strong>
            </div>
            <div>
              <span>Correct</span>
              <strong>{summary.correct}</strong>
            </div>
            <div>
              <span>Accuracy</span>
              <strong>{accuracy === null ? '—' : `${accuracy}%`}</strong>
            </div>
          </div>
        </section>
      )}

      <section className="schedule-card templates-card">
        <div className="schedule-card-head">
          <div>
            <p className="schedule-eyebrow">Quick start</p>
            <h2>Pick a template</h2>
          </div>
          <Sparkles size={20} aria-hidden="true" />
        </div>
        <p className="schedule-help">
          Pick a template to fill in modes, times and options at once. You can change anything
          after you pick it.
        </p>
        <div className="template-grid">
          {SCHEDULE_TEMPLATES.map((template) => {
            const active = schedule.templateId === template.id;
            return (
              <article key={template.id} className={`template-card ${active ? 'is-active' : ''}`}>
                <div className="template-card-top">
                  <span className="template-level">{template.level}</span>
                  <span className="template-duration">{template.sessionMinutes} min</span>
                </div>
                <h3>{template.name}</h3>
                <p className="template-focus">{template.focus}</p>
                <p className="template-description">{template.description}</p>
                <ul className="template-modes">
                  {template.modes.map((mode) => (
                    <li key={mode.category}>
                      {mode.minutes} min {categoryInfo(mode.category).label}
                    </li>
                  ))}
                </ul>
                <button
                  type="button"
                  className={`template-use ${active ? 'is-active' : ''}`}
                  onClick={() => onUseTemplate(template)}
                >
                  {active ? (
                    <>
                      <Check size={15} aria-hidden="true" /> In use
                    </>
                  ) : (
                    'Use template'
                  )}
                </button>
              </article>
            );
          })}
        </div>
      </section>

      <section className="schedule-card">
        <div className="schedule-card-head">
          <div>
            <p className="schedule-eyebrow">Build a session</p>
            <h2>Your training schedule</h2>
          </div>
          <Clock size={20} aria-hidden="true" />
        </div>

        <div className="schedule-top-fields">
          <label className="schedule-field">
            <span>Schedule name</span>
            <input
              type="text"
              value={schedule.name}
              maxLength={60}
              onChange={(event) => commit({ ...schedule, name: event.target.value })}
              aria-label="Schedule name"
            />
          </label>
          <label className="schedule-field">
            <span>Session length (minutes)</span>
            <input
              type="number"
              min={1}
              max={240}
              value={schedule.sessionMinutes}
              onChange={(event) =>
                commit({
                  ...schedule,
                  sessionMinutes: clampMinutes(Number(event.target.value), 1, 240),
                })
              }
              aria-label="Session length in minutes"
            />
          </label>
        </div>

        <p className="schedule-help">
          Choose the modes to train. Each active mode gets its own time and options. Slots run in
          order, and repeat if they end before the session time.
          <br />
          Modes total {modeMinutes} min. Session length {schedule.sessionMinutes} min.
          {modeMinutes > 0 && modeMinutes < schedule.sessionMinutes
            ? ' The schedule repeats until the session ends.'
            : modeMinutes > schedule.sessionMinutes
              ? ' The session stops when its time is up, even inside a mode.'
              : ''}
        </p>

        <div className="schedule-modes">
          {CATEGORY_ORDER.map((category) => {
            const info = categoryInfo(category);
            const mode = findMode(category);
            return (
              <div key={category} className={`schedule-mode ${mode ? 'is-on' : ''}`}>
                <div className="schedule-mode-head">
                  <label className="schedule-mode-toggle">
                    <input
                      type="checkbox"
                      checked={Boolean(mode)}
                      onChange={() => toggleMode(category)}
                      aria-label={`Train ${info.label}`}
                    />
                    <span className="schedule-mode-name">
                      <strong>{info.label}</strong>
                      {mode && <small>{modeOptionSummary(category, mode.options)}</small>}
                    </span>
                  </label>
                  {mode && (
                    <label className="schedule-minutes">
                      <span>Minutes</span>
                      <input
                        type="number"
                        min={1}
                        max={120}
                        value={mode.minutes}
                        onChange={(event) =>
                          changeModeMinutes(category, Number(event.target.value))
                        }
                        aria-label={`${info.label} minutes`}
                      />
                    </label>
                  )}
                </div>
                {mode && <div className="schedule-mode-options">{renderOptions(mode)}</div>}
              </div>
            );
          })}
        </div>

        <div className="schedule-start-row">
          <button
            type="button"
            className="schedule-start"
            onClick={onStart}
            disabled={!sessionValid || sessionRunning}
          >
            <Play size={17} fill="currentColor" aria-hidden="true" />
            Start session
          </button>
          <span className="schedule-start-note">
            {enabledModes.length === 0
              ? 'Pick at least one mode to start.'
              : `Plays ${enabledModes.length} mode${enabledModes.length === 1 ? '' : 's'} for ${schedule.sessionMinutes} min.`}
          </span>
        </div>
      </section>

      <section className="schedule-card reminder-card">
        <div className="schedule-card-head">
          <div>
            <p className="schedule-eyebrow">Daily reminder</p>
            <h2>Practice notification</h2>
          </div>
          {reminderEnabled ? (
            <Bell size={20} aria-hidden="true" />
          ) : (
            <BellOff size={20} aria-hidden="true" />
          )}
        </div>

        {reminderPermission === 'unsupported' ? (
          <p className="schedule-help">This browser does not support notifications.</p>
        ) : reminderPermission === 'denied' ? (
          <p className="schedule-help">
            Notifications are blocked for Klæff. Allow them in your browser or app settings to
            turn on the daily reminder.
          </p>
        ) : (
          <>
            <p className="schedule-help">
              Get one reminder each day at your chosen time. Install Klæff as an app to use it
              like a daily practice alarm.
            </p>
            <div className="reminder-controls">
              <button
                type="button"
                role="switch"
                aria-checked={reminderEnabled}
                className={`reminder-toggle ${reminderEnabled ? 'is-on' : ''}`}
                onClick={() => onReminderToggle(!reminderEnabled)}
              >
                <span className="reminder-toggle-dot" aria-hidden="true" />
                Daily reminder
              </button>
              <label className="schedule-field reminder-time">
                <span>Time</span>
                <input
                  type="time"
                  value={reminderTime}
                  onChange={(event) => onReminderTimeChange(event.target.value)}
                  disabled={!reminderEnabled}
                  aria-label="Reminder time"
                />
              </label>
            </div>
            <p className="schedule-footnote">
              Web notifications are best-effort. For reminders while Klæff is closed, install it
              as an app and allow notifications. If the app is closed or asleep at the chosen
              time, the reminder appears the next time you open it.
            </p>
          </>
        )}
      </section>
    </div>
  );
}
