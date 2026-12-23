'use client';

import { useEffect, useId, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Facts, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { Icon } from '../../Icon';
import { contrastRatio, formatRatio, nearestPassing, parseHex, relativeLuminance, toHex, type Rgb } from './contrast';
import '../../../../styles/demos/farbe-kontrast.css';

const PRESETS: { label: string; fg: string; bg: string }[] = [
  { label: 'Grau #767676 auf Weiß', fg: '#767676', bg: '#ffffff' },
  { label: 'Grau #777777 auf Weiß', fg: '#777777', bg: '#ffffff' },
  { label: 'Grau #595959 auf Weiß', fg: '#595959', bg: '#ffffff' },
  { label: 'Grau #949494 auf Weiß', fg: '#949494', bg: '#ffffff' },
  { label: 'Grau #aaaaaa auf Weiß', fg: '#aaaaaa', bg: '#ffffff' },
  { label: 'Rot #ff0000 auf Weiß', fg: '#ff0000', bg: '#ffffff' },
  { label: 'Weiß auf Magenta', fg: '#ffffff', bg: '#d6186f' },
  { label: 'Weiß auf Apricot', fg: '#ffffff', bg: '#ff8a5b' },
  { label: 'Plum auf Rosé', fg: '#1e1226', bg: '#fbf3f1' },
  { label: 'Schwarz auf Weiß', fg: '#000000', bg: '#ffffff' },
];
const PRESET_OPTIONS = PRESETS.map((p, i) => ({ value: String(i), label: p.label }));
const OWN = { value: 'own', label: 'Eigene Farben' };

const START = PRESETS[0]!;
const lum = (rgb: Rgb) => relativeLuminance(rgb).toLocaleString('de-DE', { maximumFractionDigits: 3 });

/** Bewertet immer den exakten Wert, nie den gerundeten. */
function verdict(label: string, ratio: number, need: number): Fact {
  const ok = ratio >= need;
  return {
    label: `${label}, ab ${need.toLocaleString('de-DE')}:1`,
    tone: ok ? 'good' : 'bad',
    value: (
      <span className="fk-verdict">
        <Icon name={ok ? 'check' : 'cross'} size={15} strokeWidth={2.75} /> {ok ? 'besteht' : 'zu wenig'}
      </span>
    ),
  };
}

function summary(ratio: number): string {
  if (ratio >= 7) return 'Das besteht überall, sogar die strengere Stufe AAA.';
  if (ratio >= 4.5) return 'Das reicht auf Stufe AA überall.';
  if (ratio >= 4.4) return 'Fast 4,5 zählt nicht: zu wenig für normalen Text.';
  if (ratio >= 3) return 'Das reicht nur für großen Text und Bedienelemente.';
  return 'Das reicht für nichts davon.';
}

/**
 * Lektion Farbe & Kontrast: Kontrast-Labor.
 * Rechnet exakt nach WCAG 2.2 und bewertet für Text (1.4.3, 1.4.6) und Bedienelemente (1.4.11).
 */
export default function ContrastLab() {
  const [fg, setFg] = useState(START.fg);
  const [bg, setBg] = useState(START.bg);
  const [fixNote, setFixNote] = useState('');
  // Neuer Schlüssel: Eingabefelder verwerfen dann auch einen ungültigen Entwurf wie „#12“
  const [run, setRun] = useState(0);

  const fgRgb = parseHex(fg) as Rgb;
  const bgRgb = parseHex(bg) as Rgb;
  const ratio = contrastRatio(fgRgb, bgRgb);
  const preset = PRESETS.findIndex((p) => p.fg === fg && p.bg === bg);

  const set = (nextFg: string, nextBg: string) => {
    setFg(nextFg);
    setBg(nextBg);
    setFixNote('');
  };

  const load = (p: { fg: string; bg: string }) => {
    set(p.fg, p.bg);
    setRun((n) => n + 1);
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
    setFg(hex);
    setFixNote(`Textfarbe von ${fg} auf ${hex} geändert.`);
  };

  return (
    <MiniPlayground
      title="Kontrast-Labor"
      task="Wofür reicht der Kontrast dieser Farben?"
      onReset={() => load(START)}
      controls={
        <>
          <Select
            label="Beispiel"
            value={preset < 0 ? OWN.value : String(preset)}
            options={preset < 0 ? [OWN, ...PRESET_OPTIONS] : PRESET_OPTIONS}
            onChange={(v) => {
              const p = PRESETS[Number(v)];
              if (p) load(p);
            }}
          />
          <div className="fk-fields" key={run}>
            <ColorField label="Textfarbe" value={fg} onChange={(v) => set(v, bg)} />
            <ColorField label="Hintergrund" value={bg} onChange={(v) => set(fg, v)} />
          </div>
        </>
      }
      result={
        <>
          <strong className="fk-ratio">{formatRatio(ratio)}:1</strong> {summary(ratio)}
        </>
      }
      details={[
        {
          label: 'AAA',
          content: (
            <>
              <Facts items={[verdict('Normaler Text', ratio, 7), verdict('Großer Text', ratio, 4.5)]} />
              <p>Für Bedienelemente und Grafiken gibt es keine Stufe AAA.</p>
            </>
          ),
        },
        {
          label: 'Formel',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Leuchtdichte Text', value: lum(fgRgb) },
                  { label: 'Leuchtdichte Hintergrund', value: lum(bgRgb) },
                ]}
              />
              <p>Die Anzeige ist auf zwei Stellen abgerundet. Geprüft wird der exakte Wert.</p>
            </>
          ),
        },
        {
          label: 'Anpassen',
          content: (
            <>
              <p>Sucht die nächste Textfarbe mit mindestens 4,5:1.</p>
              <button type="button" className="btn btn-primary fk-fix" onClick={fix}>
                <Icon name="sparkle" size={18} /> Textfarbe anpassen
              </button>
              <p role="status">{fixNote}</p>
            </>
          ),
        },
      ]}
    >
      {/* Absichtlich nur mit den gewählten Farben, auch wenn der Kontrast nicht reicht */}
      <div className="fk-preview" style={{ background: bg, color: fg }} data-a11y-demo={ratio < 4.5 ? 'bad' : undefined}>
        <p className="fk-preview-normal">Normaler Text, 16 px</p>
        <div className="fk-preview-row">
          <p className="fk-preview-large">Groß, 24 px</p>
          <span className="fk-fake-input" style={{ borderColor: fg }} aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke={fg} strokeWidth="2.2" strokeLinecap="round">
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" />
            </svg>
          </span>
        </div>
      </div>
      <Facts items={[verdict('Normaler Text', ratio, 4.5), verdict('Großer Text', ratio, 3), verdict('Bedienelemente', ratio, 3)]} />
    </MiniPlayground>
  );
}

function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (hex: string) => void }) {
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
    setDraft(text);
    const parsed = parseHex(text);
    if (!parsed) return;
    setInvalid(false);
    onChange(toHex(parsed));
  };

  return (
    <div className="pg-field">
      <label htmlFor={`${id}-hex`} className="pg-field-head">
        {label}
      </label>
      <div className="fk-field-row">
        <input type="color" className="fk-picker" aria-label={`${label}, Farbwähler`} value={value} onChange={(e) => commit(e.target.value)} />
        <input
          id={`${id}-hex`}
          type="text"
          className="fk-hex"
          value={draft}
          spellCheck={false}
          autoComplete="off"
          aria-invalid={invalid || undefined}
          aria-describedby={invalid ? `${id}-error` : undefined}
          onChange={(e) => commit(e.target.value)}
          onBlur={(e) => setInvalid(!parseHex(e.target.value))}
        />
      </div>
      {invalid && (
        <p id={`${id}-error`} className="fk-error">
          <Icon name="alert" size={14} /> So geht es: #767676
        </p>
      )}
    </div>
  );
}
