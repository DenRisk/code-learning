'use client';

import { useEffect, useId, useState } from 'react';
import { Icon } from '../../Icon';
import { contrastRatio, formatRatio, nearestPassing, parseHex, relativeLuminance, toHex, type Rgb } from './contrast';
import '../../../../styles/demos/farbe-kontrast.css';

const PRESETS: { label: string; fg: string; bg: string }[] = [
  { label: '#767676 auf Weiß', fg: '#767676', bg: '#ffffff' },
  { label: '#777777 auf Weiß', fg: '#777777', bg: '#ffffff' },
  { label: '#595959 auf Weiß', fg: '#595959', bg: '#ffffff' },
  { label: '#949494 auf Weiß', fg: '#949494', bg: '#ffffff' },
  { label: '#aaaaaa auf Weiß', fg: '#aaaaaa', bg: '#ffffff' },
  { label: 'Rot #ff0000 auf Weiß', fg: '#ff0000', bg: '#ffffff' },
  { label: 'Weiß auf Magenta', fg: '#ffffff', bg: '#d6186f' },
  { label: 'Weiß auf Apricot', fg: '#ffffff', bg: '#ff8a5b' },
  { label: 'Plum auf Rosé', fg: '#1e1226', bg: '#fbf3f1' },
  { label: 'Schwarz auf Weiß', fg: '#000000', bg: '#ffffff' },
];

/**
 * Lektion Farbe & Kontrast: Kontrast-Labor.
 * Rechnet exakt nach WCAG 2.2 und bewertet für Text (1.4.3, 1.4.6) und Bedienelemente (1.4.11).
 */
export default function ContrastLab() {
  const id = useId();
  const [fg, setFg] = useState('#767676');
  const [bg, setBg] = useState('#ffffff');
  const [fixNote, setFixNote] = useState('');

  const fgRgb = parseHex(fg) as Rgb;
  const bgRgb = parseHex(bg) as Rgb;
  const ratio = contrastRatio(fgRgb, bgRgb);

  const swap = () => {
    setFg(bg);
    setBg(fg);
    setFixNote('');
  };

  const fix = () => {
    if (ratio >= 4.5) {
      setFixNote('Schon bestanden. Für normalen Text ist nichts zu tun.');
      return;
    }
    const next = nearestPassing(fgRgb, bgRgb, 4.5);
    if (!next) {
      setFixNote('Mit diesem Hintergrund klappt es nicht. Ändere die Hintergrundfarbe.');
      return;
    }
    const hex = toHex(next);
    setFixNote(`Textfarbe von ${fg} auf ${hex} geändert. Das ist die nächstgelegene Farbe mit mindestens 4,5:1.`);
    setFg(hex);
  };

  const rows: { label: string; hint: string; aa: number; aaa: number | null }[] = [
    { label: 'Normaler Text', hint: '1.4.3 und 1.4.6', aa: 4.5, aaa: 7 },
    { label: 'Großer Text', hint: 'ab 24 px, fett ab etwa 18,66 px', aa: 3, aaa: 4.5 },
    { label: 'Bedien\u00ADelemente und Grafiken', hint: '1.4.11, keine AAA-Stufe', aa: 3, aaa: null },
  ];

  return (
    <section className="fk-lab not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <p className="fk-kicker">
        <Icon name="play" size={14} /> Ausprobieren
      </p>
      <h3 id={`${id}-title`} className="fk-title">
        Kontrast-Labor
      </h3>
      <p className="fk-intro">
        Wähle Text- und Hintergrundfarbe oder nimm ein Beispiel. Das Labor rechnet mit der exakten Formel aus WCAG 2.2 und
        zeigt, welche Stufen bestanden sind.
      </p>

      <div className="fk-grid">
        <div className="fk-controls">
          <ColorField
            legend="Textfarbe"
            value={fg}
            onChange={(v) => {
              setFg(v);
              setFixNote('');
            }}
          />
          <ColorField
            legend="Hintergrund"
            value={bg}
            onChange={(v) => {
              setBg(v);
              setFixNote('');
            }}
          />
          <button type="button" className="btn btn-ghost fk-swap" onClick={swap}>
            <Icon name="reset" size={18} /> Farben tauschen
          </button>
        </div>

        <div className="fk-preview" style={{ background: bg, color: fg }}>
          <p className="fk-preview-normal">Normaler Text, 16 px: Dein Paket ist unterwegs und kommt morgen an.</p>
          <p className="fk-preview-bold">Großer Text, fett, 19 px</p>
          <p className="fk-preview-large">Großer Text, 24 px</p>
          <div className="fk-preview-ui" aria-hidden="true">
            <span className="fk-fake-input" style={{ borderColor: fg }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
                <circle cx="11" cy="11" r="7" />
                <path d="m20 20-3.5-3.5" />
              </svg>
            </span>
            <span className="fk-fake-check" style={{ borderColor: fg }}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                <path d="m5 12.5 4.5 4.5L19 7.5" />
              </svg>
            </span>
          </div>
          <p className="fk-preview-small">Rahmen und Icons oben: Bedienelemente in der Textfarbe</p>
        </div>
      </div>

      <div className="fk-result">
        <div className="fk-ratio">
          <p className="fk-ratio-label">Kontrastverhältnis</p>
          <p className="fk-ratio-value">{formatRatio(ratio)}:1</p>
          <p className="fk-ratio-lum">
            Relative Leuchtdichte: Text {relativeLuminance(fgRgb).toLocaleString('de-DE', { maximumFractionDigits: 3 })}, Hintergrund{' '}
            {relativeLuminance(bgRgb).toLocaleString('de-DE', { maximumFractionDigits: 3 })}
          </p>
        </div>
        <table className="fk-table">
          <caption className="fk-caption">Bewertung nach WCAG 2.2</caption>
          <thead>
            <tr>
              <th scope="col">Was</th>
              <th scope="col">Stufe AA</th>
              <th scope="col">Stufe AAA</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.label}>
                <th scope="row">
                  {r.label}
                  <span className="fk-table-hint">{r.hint}</span>
                </th>
                <td>
                  <Verdict ok={ratio >= r.aa} need={r.aa} />
                </td>
                <td>{r.aaa === null ? <span className="fk-na">gibt es nicht</span> : <Verdict ok={ratio >= r.aaa} need={r.aaa} />}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="fk-fix">
        <button type="button" className="btn btn-primary" onClick={fix}>
          <Icon name="sparkle" size={18} /> Textfarbe auf 4,5:1 bringen
        </button>
        <p className="fk-fix-note">{fixNote}</p>
      </div>

      <fieldset className="fk-presets">
        <legend>Beispiele</legend>
        <div className="fk-preset-list">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              className="fk-preset"
              aria-pressed={p.fg === fg && p.bg === bg}
              onClick={() => {
                setFg(p.fg);
                setBg(p.bg);
                setFixNote('');
              }}
            >
              <span className="fk-preset-swatch" style={{ background: p.bg, color: p.fg }} aria-hidden="true" data-a11y-demo="bad">
                Aa
              </span>
              {p.label}
            </button>
          ))}
        </div>
      </fieldset>

      <p className="fk-foot">
        Der Wert wird für die Anzeige auf zwei Stellen abgerundet. Geprüft wird mit dem exakten Wert, denn 4,499:1 ist
        durchgefallen.
      </p>
    </section>
  );
}

function Verdict({ ok, need }: { ok: boolean; need: number }) {
  return (
    <span className={`fk-verdict ${ok ? 'is-pass' : 'is-fail'}`}>
      <Icon name={ok ? 'check' : 'cross'} size={16} strokeWidth={2.75} />
      <span>
        {ok ? 'bestanden' : 'nicht bestanden'}
        <span className="fk-need">mind. {need.toLocaleString('de-DE')}:1</span>
      </span>
    </span>
  );
}

function ColorField({ legend, value, onChange }: { legend: string; value: string; onChange: (hex: string) => void }) {
  const id = useId();
  const [draft, setDraft] = useState(value);
  const [invalid, setInvalid] = useState(false);

  // Von außen geänderte Farbe übernehmen, ohne eine laufende Eingabe wie „#abc“ zu überschreiben
  useEffect(() => {
    setDraft((d) => {
      const parsed = parseHex(d);
      return parsed && toHex(parsed) === value ? d : value;
    });
    setInvalid(false);
  }, [value]);

  const commit = (text: string) => {
    const parsed = parseHex(text);
    if (parsed) {
      setInvalid(false);
      onChange(toHex(parsed));
    }
    return parsed;
  };

  return (
    <fieldset className="fk-field">
      <legend className="fk-field-legend">{legend}</legend>
      <div className="fk-field-row">
        <div className="fk-field-col">
          <label htmlFor={`${id}-picker`} className="fk-field-label">
            Farbwähler
          </label>
          <input
            id={`${id}-picker`}
            type="color"
            className="fk-picker"
            value={value}
            onChange={(e) => {
              setDraft(e.target.value);
              commit(e.target.value);
            }}
          />
        </div>
        <div className="fk-field-col fk-field-col--grow">
          <label htmlFor={`${id}-hex`} className="fk-field-label">
            Hex-Wert
          </label>
          <input
            id={`${id}-hex`}
            type="text"
            className="fk-hex"
            value={draft}
            spellCheck={false}
            autoComplete="off"
            inputMode="text"
            aria-invalid={invalid || undefined}
            aria-describedby={invalid ? `${id}-error` : undefined}
            onChange={(e) => {
              setDraft(e.target.value);
              commit(e.target.value);
            }}
            onBlur={(e) => setInvalid(!parseHex(e.target.value))}
          />
        </div>
      </div>
      {invalid && (
        <p id={`${id}-error`} className="fk-error">
          <Icon name="alert" size={16} /> Bitte gib eine Farbe als #rgb oder #rrggbb ein, zum Beispiel #767676.
        </p>
      )}
    </fieldset>
  );
}
