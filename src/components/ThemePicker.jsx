import { THEME_PRESETS, normalizeTheme } from '../lib/theme.js';
import Icon from './Icon.jsx';

const MODES = [
  { id: 'light', label: 'Light', icon: 'sun' },
  { id: 'dark', label: 'Dark', icon: 'moon' },
];

export default function ThemePicker({ value, onChange, disabled = false }) {
  const t = normalizeTheme(value);
  const isPreset = THEME_PRESETS.some((p) => p.color === t.theme_color);
  const presetName = THEME_PRESETS.find((p) => p.color === t.theme_color)?.name || 'Custom';
  const update = (patch) => onChange(normalizeTheme({ ...t, ...patch }));

  return (
    <div className="theme-picker" style={{ '--preview-accent': t.theme_color }}>
      <div className="theme-section">
        <div className="theme-label">Mode</div>
        <div className="mode-options" role="radiogroup" aria-label="Color mode">
          {MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              role="radio"
              aria-checked={t.theme_mode === m.id}
              className={`mode-option ${t.theme_mode === m.id ? 'selected' : ''}`}
              onClick={() => update({ theme_mode: m.id })}
              disabled={disabled}
            >
              <span className={`mode-preview ${m.id}`} aria-hidden="true">
                <span className="mp-side" />
                <span className="mp-body">
                  <span className="mp-line accent" />
                  <span className="mp-line" />
                  <span className="mp-line short" />
                </span>
              </span>
              <span className="mode-name">
                <Icon name={m.icon} size={16} /> {m.label}
                {t.theme_mode === m.id && <Icon name="check" size={16} className="mode-check" />}
              </span>
            </button>
          ))}
        </div>
      </div>

      <div className="theme-section">
        <div className="theme-label">
          Accent color <span className="theme-value">{presetName} · {t.theme_color.toUpperCase()}</span>
        </div>
        <div className="swatches" role="radiogroup" aria-label="Accent color">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.color}
              type="button"
              role="radio"
              aria-checked={t.theme_color === p.color}
              aria-label={p.name}
              title={p.name}
              className={`swatch ${t.theme_color === p.color ? 'selected' : ''}`}
              style={{ '--swatch': p.color }}
              onClick={() => update({ theme_color: p.color })}
              disabled={disabled}
            >
              {t.theme_color === p.color && <Icon name="check" size={16} />}
            </button>
          ))}
          <label
            className={`swatch custom ${!isPreset ? 'selected' : ''}`}
            title="Custom color"
            style={!isPreset ? { '--swatch': t.theme_color } : undefined}
          >
            <input
              type="color"
              aria-label="Custom accent color"
              value={t.theme_color}
              onChange={(e) => update({ theme_color: e.target.value })}
              disabled={disabled}
            />
            {!isPreset ? <Icon name="check" size={16} /> : <span className="plus" aria-hidden="true">+</span>}
          </label>
        </div>
      </div>
    </div>
  );
}
