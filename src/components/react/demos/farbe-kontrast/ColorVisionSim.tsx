'use client';

import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { MiniGoodBad, TreeBox, type Variant } from '@/components/playground/MiniGoodBad';
import { Select } from '@/components/playground/controls';
import { Icon } from '../../Icon';
import '../../../../styles/demos/farbe-kontrast.css';

type Sim = 'none' | 'protan' | 'deutan' | 'tritan' | 'gray';

const SIMS: { value: Sim; label: string }[] = [
  { value: 'none', label: 'Normal: ohne Filter' },
  { value: 'protan', label: 'Protanopie: Rot-Zapfen fehlen' },
  { value: 'deutan', label: 'Deuteranopie: Grün-Zapfen fehlen' },
  { value: 'tritan', label: 'Tritanopie: Blau-Zapfen fehlen' },
  { value: 'gray', label: 'Graustufen: keine Farben' },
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

/** Auswahl der Simulation und der passende SVG-Filter, für beide Demos gleich */
function useSimulation() {
  const rawId = useId();
  // useId kann Zeichen enthalten, die in url(#…) stören. Für Filter-IDs nur Buchstaben und Ziffern.
  const fid = `cv${rawId.replace(/[^a-zA-Z0-9]/g, '')}`;
  const [sim, setSim] = useState<Sim>('deutan');
  const select = <Select label="Simulation, vereinfacht" value={sim} options={SIMS} onChange={setSim} />;
  const wrap = (node: ReactNode, ref?: RefObject<HTMLDivElement | null>) => (
    <div ref={ref}>
      <svg className="fk-cv-defs" width="0" height="0" aria-hidden="true" focusable="false">
        <defs>
          {(Object.keys(MATRICES) as (keyof typeof MATRICES)[]).map((k) => (
            <filter key={k} id={`${fid}-${k}`} colorInterpolationFilters="linearRGB">
              <feColorMatrix type="matrix" values={MATRICES[k]} />
            </filter>
          ))}
        </defs>
      </svg>
      <div style={{ filter: sim === 'none' ? undefined : `url(#${fid}-${sim})` }}>{node}</div>
    </div>
  );
  return { fid, sim, select, wrap, reset: () => setSim('deutan') };
}

const SIM_DETAIL = {
  label: 'Zur Simulation',
  content: <p>Ein SVG-Filter rechnet die Farben um. Das ist nur eine Annäherung: Echte Farbfehlsichten sind sehr unterschiedlich.</p>,
};

/* ---------------------------------------------------------------- Statusliste */

const BAD_STATUS: Record<Sim, string> = {
  none: 'Mit allen Farben ist die Störung schnell gefunden. Der Status steckt aber nur in der Farbe.',
  protan: '„Läuft“ und „gestört“ sind beide gelbbraun. „Gestört“ ist nur dunkler.',
  deutan: '„Läuft“ und „gestört“ sehen fast gleich aus. Welcher Dienst Hilfe braucht, bleibt unklar.',
  tritan: 'Alle drei Farben bleiben unterscheidbar. Der Status steckt trotzdem nur in der Farbe.',
  gray: 'Drei Grautöne. Du musst jeden Punkt genau mit der Legende vergleichen.',
};

/** Lektion Farbe & Kontrast: Statusliste unter simulierter Farbfehlsicht. Schlecht: nur Farbpunkte. Gut: Farbe, Icon und Text. */
export function StatusVisionDemo() {
  const { sim, select, wrap, reset } = useSimulation();
  const [variant, setVariant] = useState<Variant>('bad');
  const boardRef = useRef<HTMLDivElement>(null);
  return (
    <MiniGoodBad
      title="Status-Dashboard mit anderen Augen"
      task="Welcher Dienst ist gestört?"
      inspector="none"
      controls={select}
      onVariant={setVariant}
      onReset={reset}
      bad={wrap(<BadStatus />, boardRef)}
      good={wrap(<GoodStatus />, boardRef)}
      badNote={BAD_STATUS[sim]}
      goodNote="Jeder Status hat Farbe, Icon und Text. Das klappt mit jeder Simulation, auch in Graustufen."
      details={[
        {
          label: 'Was hört man?',
          content: (
            <>
              <p>
                {variant === 'bad'
                  ? 'Die Farbpunkte haben keinen Text. Ein Screenreader erfährt keinen Status.'
                  : 'Der Status steht als Text da. Ein Screenreader liest ihn mit vor.'}
              </p>
              <TreeBox stageRef={boardRef} watch={variant} />
            </>
          ),
        },
        SIM_DETAIL,
      ]}
    />
  );
}

function BadStatus() {
  return (
    <>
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
            {STATUS_TEXT[st].toLowerCase()}
          </span>
        ))}
      </div>
    </>
  );
}

function GoodStatus() {
  return (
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
  );
}

/* ---------------------------------------------------------------- Diagramm */

const BAD_CHART: Record<Sim, string> = {
  none: 'Rot und Grün sind klar getrennt. Außer der Farbe hilft dir aber nichts.',
  protan: 'Beide Balken sind braun. Nur die Helligkeit hilft noch ein wenig.',
  deutan: 'Beide Balken haben fast dieselbe Farbe. Welcher zeigt die Fehler?',
  tritan: 'Beide Farben bleiben unterscheidbar. Außer der Farbe hilft dir aber nichts.',
  gray: 'Zwei ähnliche Grautöne. Auch die Legende hilft kaum weiter.',
};

/** Lektion Farbe & Kontrast: Balkendiagramm unter simulierter Farbfehlsicht. Schlecht: nur Rot und Grün. Gut: Muster und Zahlen. */
export function ChartVisionDemo() {
  const { fid, sim, select, wrap, reset } = useSimulation();
  return (
    <MiniGoodBad
      title="Diagramm mit anderen Augen"
      task="An welchem Tag gab es die meisten fehlgeschlagenen Anfragen?"
      inspector="none"
      controls={select}
      onReset={reset}
      bad={wrap(<BadChart />)}
      good={wrap(<GoodChart patternId={`${fid}-hatch`} />)}
      badNote={BAD_CHART[sim]}
      goodNote="Die Fehler sind gestreift, und über jedem Balken steht die Zahl. Am Dienstag waren es 30."
      details={[
        {
          label: 'Was hört man?',
          content: (
            <>
              <p>
                <strong>Schlecht:</strong> Die Grafik hat keinen Namen. Ein Screenreader erfährt nicht, was sie zeigt.
              </p>
              <p>
                <strong>Gut:</strong> Ein <code>&lt;title&gt;</code> im SVG gibt ihr einen Namen mit der wichtigsten Aussage: Die
                meisten Fehler gab es am Dienstag und am Donnerstag.
              </p>
            </>
          ),
        },
        SIM_DETAIL,
      ]}
    />
  );
}

function BadChart() {
  return (
    <>
      <svg className="fk-cv-chart" viewBox="0 14 320 150" role="img">
        <Bars patternId={null} />
      </svg>
      <div className="fk-cv-legend">
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch" style={{ background: CHART_OK }} />
          erfolgreich
        </span>
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch" style={{ background: CHART_FAIL }} />
          fehlgeschlagen
        </span>
      </div>
    </>
  );
}

function GoodChart({ patternId }: { patternId: string }) {
  const titleId = useId();
  return (
    <>
      <svg className="fk-cv-chart" viewBox="0 14 320 150" role="img" aria-labelledby={titleId}>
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
          erfolgreich
        </span>
        <span className="fk-cv-legend-item">
          <span className="fk-cv-swatch fk-cv-swatch--hatch" />
          fehlgeschlagen
        </span>
      </div>
    </>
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
