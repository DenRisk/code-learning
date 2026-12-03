'use client';

import { useId, useState, type ReactNode } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { Icon } from '../../Icon';
import '../../../../styles/demos/farbe-kontrast.css';

type Sim = 'none' | 'protan' | 'deutan' | 'tritan' | 'gray';

const SIMS: { id: Sim; label: string; hint: string }[] = [
  { id: 'none', label: 'Normal', hint: 'ohne Filter' },
  { id: 'protan', label: 'Protanopie', hint: 'Rot-Zapfen fehlen' },
  { id: 'deutan', label: 'Deuteranopie', hint: 'Grün-Zapfen fehlen' },
  { id: 'tritan', label: 'Tritanopie', hint: 'Blau-Zapfen fehlen' },
  { id: 'gray', label: 'Graustufen', hint: 'keine Farben' },
];

/*
 * Farbmatrizen für feColorMatrix (4 × 5, Zeile für Zeile).
 * Quelle Protanopie, Deuteranopie, Tritanopie: Machado, Oliveira & Fernandes (2009),
 * „A Physiologically-based Model for Simulation of Color Vision Deficiency“, IEEE TVCG 15(6),
 * Tabelle 1, Schweregrad 1.0 (= Dichromasie). Das Modell rechnet in linearem RGB, deshalb
 * color-interpolation-filters="linearRGB" (das ist auch der Standard bei SVG-Filtern).
 * Graustufen: Gewichte der relativen Leuchtdichte aus WCAG 2.2 (0.2126, 0.7152, 0.0722).
 * Alles nur eine Annäherung: Farbfehlsichten sind von Mensch zu Mensch verschieden.
 */
const MATRICES: Record<Exclude<Sim, 'none'>, string> = {
  protan: '0.152286 1.052583 -0.204868 0 0  0.114503 0.786281 0.099216 0 0  -0.003882 -0.048116 1.051998 0 0  0 0 0 1 0',
  deutan: '0.367322 0.860646 -0.227968 0 0  0.280085 0.672501 0.047413 0 0  -0.011820 0.042940 0.968881 0 0  0 0 0 1 0',
  tritan: '1.255528 -0.076749 -0.178779 0 0  -0.078411 0.930809 0.147602 0 0  0.004733 0.691367 0.303900 0 0  0 0 0 1 0',
  gray: '0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0.2126 0.7152 0.0722 0 0  0 0 0 1 0',
};

type Status = 'ok' | 'warn' | 'down';

const SERVICES: { name: string; status: Status }[] = [
  { name: 'Website', status: 'ok' },
  { name: 'Zahlung', status: 'down' },
  { name: 'Suche', status: 'warn' },
  { name: 'Login', status: 'ok' },
];

const STATUS_TEXT: Record<Status, string> = { ok: 'Läuft', warn: 'Eingeschränkt', down: 'Gestört' };
const STATUS_ICON: Record<Status, 'check' | 'alert' | 'cross'> = { ok: 'check', warn: 'alert', down: 'cross' };

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr'];
const OK_DATA = [80, 92, 70, 88, 76];
const FAIL_DATA = [12, 30, 9, 26, 14];

// Typische Ampelfarben (schlecht) und dunklere Töne mit genug Kontrast auf Weiß (gut)
const BAD_COLORS = { ok: '#3aa655', warn: '#e8a317', down: '#d93a3a' };
const CHART_OK = '#2f8f4e';
const CHART_FAIL = '#c62828';

/**
 * Lektion Farbe & Kontrast: Status-Dashboard unter simulierter Farbfehlsicht.
 * Schlecht: Info nur über Rot und Grün. Gut: Farbe plus Icon, Text und Muster.
 */
export default function ColorVisionSim() {
  const rawId = useId();
  // useId kann Zeichen enthalten, die in url(#…) stören. Für Filter-IDs nur Buchstaben und Ziffern.
  const fid = `cv${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [sim, setSim] = useState<Sim>('deutan');

  const wrap = (node: ReactNode) => (
    <div className="fk-cv-filtered" style={{ filter: sim === 'none' ? undefined : `url(#${fid}-${sim})` }}>
      {node}
    </div>
  );

  return (
    <GoodBadStage
      title="Status-Dashboard mit anderen Augen"
      inspector="tree"
      task={
        <>
          <p>
            Wähle eine Simulation. Findest du noch heraus, welcher Dienst gestört ist und an welchem Tag die meisten Fehler
            auftraten? Rechts siehst du außerdem, was ein Screenreader davon mitbekommt.
          </p>
          <fieldset className="fk-cv-sims">
            <legend className="fk-cv-sims-legend">Simulation</legend>
            {SIMS.map((s) => (
              <label key={s.id} className="fk-cv-sim">
                <input type="radio" name={`${fid}-sim`} value={s.id} checked={sim === s.id} onChange={() => setSim(s.id)} />
                <span>
                  <span className="fk-cv-sim-label">{s.label}</span>
                  <span className="fk-cv-sim-hint">{s.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
          <p className="fk-cv-approx">Vereinfachte Simulation per SVG-Filter. Echte Farbfehlsichten sind sehr unterschiedlich.</p>
          <svg className="fk-cv-defs" width="0" height="0" aria-hidden="true" focusable="false">
            <defs>
              {(Object.keys(MATRICES) as (keyof typeof MATRICES)[]).map((k) => (
                <filter key={k} id={`${fid}-${k}`} colorInterpolationFilters="linearRGB">
                  <feColorMatrix type="matrix" values={MATRICES[k]} />
                </filter>
              ))}
            </defs>
          </svg>
        </>
      }
      bad={wrap(<BadDashboard />)}
      good={wrap(<GoodDashboard patternId={`${fid}-hatch`} />)}
      badNote={
        <>
          Der Status steckt nur in einem farbigen Punkt, die Balken unterscheiden sich nur durch Rot und Grün. Unter
          Deuteranopie sehen „läuft“ und „gestört“ fast gleich aus. Der Screenreader bekommt gar keinen Status mit, und die
          Grafik hat keinen Namen. Das verletzt 1.4.1 Benutzung von Farbe.
        </>
      }
      goodNote={
        <>
          Jeder Status hat Farbe, Icon und Text. Die Fehler-Balken haben zusätzlich ein Streifenmuster und Zahlen darüber.
          Auch in Graustufen bleibt alles lesbar. Die Grafik hat einen Namen, der die wichtigste Aussage enthält.
        </>
      }
    />
  );
}

function BadDashboard() {
  return (
    <div className="fk-cv-board">
      <div className="fk-cv-board-title">Systemstatus</div>
      <ul className="fk-cv-list">
        {SERVICES.map((s) => (
          <li key={s.name} className="fk-cv-row">
            <span>{s.name}</span>
            <span className="fk-cv-dot" style={{ background: BAD_COLORS[s.status] }} />
          </li>
        ))}
      </ul>
      <div className="fk-cv-legend">
        {(['ok', 'down', 'warn'] as Status[]).map((st) => (
          <span key={st} className="fk-cv-legend-item">
            <span className="fk-cv-dot fk-cv-dot--small" style={{ background: BAD_COLORS[st] }} />
            {st === 'ok' ? 'läuft' : st === 'down' ? 'gestört' : 'eingeschränkt'}
          </span>
        ))}
      </div>

      <div className="fk-cv-board-title fk-cv-board-title--chart">Anfragen pro Tag</div>
      <svg className="fk-cv-chart" viewBox="0 0 320 170" role="img">
        <Bars patternId={null} />
      </svg>
      <div className="fk-cv-legend">
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch" style={{ background: CHART_OK }} />
          Erfolgreich
        </span>
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch" style={{ background: CHART_FAIL }} />
          Fehlgeschlagen
        </span>
      </div>
    </div>
  );
}

function GoodDashboard({ patternId }: { patternId: string }) {
  const titleId = useId();
  return (
    <div className="fk-cv-board">
      <h4 className="fk-cv-board-title">Systemstatus</h4>
      <ul className="fk-cv-list">
        {SERVICES.map((s) => (
          <li key={s.name} className="fk-cv-row">
            <span>{s.name}</span>
            <span className={`fk-cv-badge fk-cv-badge--${s.status}`}>
              <Icon name={STATUS_ICON[s.status]} size={16} strokeWidth={2.75} />
              {STATUS_TEXT[s.status]}
            </span>
          </li>
        ))}
      </ul>

      <h4 className="fk-cv-board-title fk-cv-board-title--chart">Anfragen pro Tag</h4>
      <svg className="fk-cv-chart" viewBox="0 0 320 170" role="img" aria-labelledby={titleId}>
        <title id={titleId}>
          Balkendiagramm, erfolgreiche und fehlgeschlagene Anfragen von Montag bis Freitag. Die meisten Fehler gab es am
          Dienstag mit 30 und am Donnerstag mit 26.
        </title>
        <defs>
          <pattern id={patternId} width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <rect width="6" height="6" fill="#fff" />
            <rect width="3" height="6" fill={CHART_FAIL} />
          </pattern>
        </defs>
        <Bars patternId={patternId} />
      </svg>
      <div className="fk-cv-legend">
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch" style={{ background: CHART_OK }} />
          Erfolgreich (voll)
        </span>
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch fk-cv-swatch--hatch" />
          Fehlgeschlagen (gestreift)
        </span>
      </div>
    </div>
  );
}

/** Gruppierte Balken. Mit patternId bekommen die Fehler-Balken Streifen, Rahmen und Zahlen. */
function Bars({ patternId }: { patternId: string | null }) {
  const base = 140;
  const scale = 1.2;
  return (
    <g>
      <line x1="16" x2="314" y1={base} y2={base} stroke="#5b4a63" strokeWidth="1" />
      {DAYS.map((d, i) => {
        const x = 26 + i * 60;
        const hOk = OK_DATA[i] * scale;
        const hFail = FAIL_DATA[i] * scale;
        return (
          <g key={d}>
            <rect x={x} y={base - hOk} width="22" height={hOk} fill={CHART_OK} />
            <rect
              x={x + 24}
              y={base - hFail}
              width="22"
              height={hFail}
              fill={patternId ? `url(#${patternId})` : CHART_FAIL}
              stroke={patternId ? CHART_FAIL : 'none'}
              strokeWidth="1.5"
            />
            {patternId && (
              <>
                <text x={x + 11} y={base - hOk - 4} textAnchor="middle" className="fk-cv-chart-val">
                  {OK_DATA[i]}
                </text>
                <text x={x + 35} y={base - hFail - 4} textAnchor="middle" className="fk-cv-chart-val">
                  {FAIL_DATA[i]}
                </text>
              </>
            )}
            <text x={x + 23} y={base + 18} textAnchor="middle" className="fk-cv-chart-day">
              {d}
            </text>
          </g>
        );
      })}
    </g>
  );
}
