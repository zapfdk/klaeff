import { SlidersHorizontal } from 'lucide-react';
import { CHORD_SYMBOL_SETTING_ROWS } from '../music/chordSymbols';
import type { ChordSymbolStyle, Settings } from '../music/theory';

interface GlobalSettingsPageProps {
  settings: Settings;
  onChordSymbolStyleChange: (style: ChordSymbolStyle) => void;
  onGermanNoteNamesChange: (value: boolean) => void;
}

export function GlobalSettingsPage({
  settings,
  onChordSymbolStyleChange,
  onGermanNoteNamesChange,
}: GlobalSettingsPageProps) {
  return (
    <div className="schedule-page global-settings-page">
      <section className="schedule-card">
        <div className="schedule-card-head">
          <div>
            <p className="schedule-eyebrow">Global settings</p>
            <h2>Chord symbols</h2>
          </div>
          <SlidersHorizontal size={20} aria-hidden="true" />
        </div>
        <p className="schedule-help">
          Choose how each chord type looks in symbols. This applies to Chords, Guitar voicings,
          answer choices, feedback, key names and weak spots.
        </p>

        <div className="chord-symbol-grid">
          {CHORD_SYMBOL_SETTING_ROWS.map((row) => (
            <label key={row.key} className="chord-symbol-field" title={row.help}>
              <span>{row.label}</span>
              <select
                value={settings.chordSymbolStyle[row.key]}
                onChange={(event) =>
                  onChordSymbolStyleChange({
                    ...settings.chordSymbolStyle,
                    [row.key]: event.target.value,
                  } as ChordSymbolStyle)
                }
                aria-label={`${row.label} chord symbol`}
              >
                {row.options.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          ))}
        </div>
      </section>

      <section className="schedule-card">
        <div className="schedule-card-head">
          <div>
            <p className="schedule-eyebrow">Global settings</p>
            <h2>Note names</h2>
          </div>
        </div>

        <div className="toggle-list">
          <div className="toggle-row">
            <div>
              <p className="toggle-title">German note names</p>
              <p className="toggle-desc">
                Use H for B natural and B for B♭. Applies to notes, keys, chords and feedback in
                every mode.
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={settings.germanNoteNames}
              aria-label="German note names"
              className={`switch ${settings.germanNoteNames ? 'is-on' : ''}`}
              onClick={() => onGermanNoteNamesChange(!settings.germanNoteNames)}
            >
              <span />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
