'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { announce, getName } from '@/lib/a11y';
import { KeyButtons } from '@/components/playground/MiniGoodBad';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/testen.css';

type Phase = 'idle' | 'auto' | 'manual';
type By = 'tool' | 'human';

interface Finding {
  n: number;
  by: By;
  title: string;
  detail: ReactNode;
}

const FINDINGS: Finding[] = [
  { n: 1, by: 'tool', title: 'Bild ohne Alternativtext', detail: 'Die Tasse hat kein alt-Attribut.' },
  { n: 2, by: 'tool', title: 'Kontrast zu gering', detail: 'Hellgrauer Text auf Weiß, weit unter 4,5:1.' },
  { n: 3, by: 'tool', title: 'Feld ohne Beschriftung', detail: 'Nur ein Platzhalter, kein <label>.' },
  { n: 4, by: 'human', title: 'Sinnloser Alt-Text', detail: '„IMG_0815.jpg“ ist da, sagt aber nichts.' },
  {
    n: 5,
    by: 'human',
    title: 'Falsche Fokus-Reihenfolge',
    detail: 'Tab springt zuerst auf „Anmelden“, dann ins E-Mail-Feld. CSS dreht die Reihenfolge nur optisch um.',
  },
  {
    n: 6,
    by: 'human',
    title: 'Verwirrende Überschriften',
    detail: '„Kaffee-Post“ ist nur fetter Text. Als Überschrift zählt allein das kleine „Mehr“.',
  },
];

const svgUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg)}`;

const CUP = svgUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 72"><rect width="96" height="72" rx="10" fill="#fff1f5"/><path d="M24 28h38v16a14 14 0 0 1-14 14H38a14 14 0 0 1-14-14V28Z" fill="#6b2a8c"/><path d="M62 32h4a7 7 0 0 1 0 14h-4" fill="none" stroke="#6b2a8c" stroke-width="5"/><path d="M36 12c-3 4 3 7 0 11M48 12c-3 4 3 7 0 11" stroke="#ff8a5b" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>',
);
const BEANS = svgUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 72 56"><rect width="72" height="56" rx="10" fill="#fff1f5"/><ellipse cx="27" cy="29" rx="11" ry="15" transform="rotate(-25 27 29)" fill="#6b2a8c"/><path d="M22 18c6 6 4 16 10 22" stroke="#fff1f5" stroke-width="2.5" fill="none"/><ellipse cx="47" cy="27" rx="10" ry="14" transform="rotate(20 47 27)" fill="#d6186f"/><path d="M50 15c-5 6-2 15-7 22" stroke="#fff1f5" stroke-width="2.5" fill="none"/></svg>',
);

const isVisible = (by: By, phase: Phase) => phase === 'manual' || (phase === 'auto' && by === 'tool');

function Spot({ n, phase, className, children }: { n: number; phase: Phase; className?: string; children: ReactNode }) {
  const f = FINDINGS.find((x) => x.n === n)!;
  const shown = isVisible(f.by, phase);
  return (
    <div className={`tst-spot ${className ?? ''}`} data-state={shown ? f.by : undefined}>
      {shown && (
        <span className="tst-spot-badge" aria-hidden="true">
          {f.by === 'tool' ? 'Tool' : 'Mensch'} {n}
        </span>
      )}
      {children}
    </div>
  );
}

const PHASES = [
  { value: 'idle', label: 'Keine' },
  { value: 'auto', label: 'Nur Tool' },
  { value: 'manual', label: 'Auch von Hand' },
] as const;

const RESULT: Record<Phase, ReactNode> = {
  idle: 'Noch nichts geprüft. Welche Fehler findest du selbst?',
  auto: (
    <>
      <strong>Das Tool findet 3 von 6:</strong> fehlender Alt-Text, Kontrast, Feld ohne Beschriftung.
    </>
  ),
  manual: (
    <>
      <strong>Von Hand findest du 3 weitere:</strong> sinnloser Alt-Text, Fokus-Reihenfolge, Überschriften.
    </>
  ),
};

interface Evidence {
  label: string;
  lines: string[];
}

/**
 * Lektion „Testen“: Eine Mini-Seite mit sechs eingebauten Fehlern.
 * „Nur Tool“ markiert, was Tools typischerweise finden. Den Rest deckt die Handprüfung auf.
 */
export default function ToolLimitsDemo() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const miniRef = useRef<HTMLDivElement>(null);

  // Wir lesen die Mini-Seite so aus, wie ein Screenreader sie ungefähr sieht.
  useEffect(() => {
    const root = miniRef.current;
    if (!root) return;
    const list = (selector: string) => [...root.querySelectorAll(selector)];
    setEvidence([
      { label: 'Überschriften-Liste', lines: list('h1, h2, h3, h4, h5, h6').map((el) => announce(el)) },
      {
        label: 'Reihenfolge mit Tab',
        lines: list('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').map((el) => announce(el)),
      },
      { label: 'Bilder', lines: list('img').map((el) => (getName(el).name ? announce(el) : `${announce(el)}, ohne Namen`)) },
    ]);
  }, []);

  return (
    <MiniPlayground
      title="Was findet ein Tool, was findest nur du?"
      task="Sechs Fehler stecken in der Mini-Seite."
      controls={<Segmented label="Prüfung" value={phase} options={PHASES} onChange={setPhase} />}
      result={RESULT[phase]}
      details={[
        {
          label: 'Alle Fehler',
          content: (
            <>
              <ol className="tst-findings">
                {FINDINGS.map((f) => (
                  <li key={f.n}>
                    <strong>
                      {f.n}. {f.title}
                    </strong>{' '}
                    <span className="tst-by">({f.by === 'tool' ? 'Tool' : 'Mensch'}):</span>{' '}
                    {f.detail}
                  </li>
                ))}
              </ol>
              <p>Die Seite ist erfunden. Wie viel ein echtes Tool findet, hängt von Seite und Tool ab.</p>
            </>
          ),
        },
        {
          label: 'So klingt die Seite',
          content: (
            <>
              <dl className="tst-evidence">
                {evidence.map((e) => (
                  <div key={e.label}>
                    <dt>{e.label}</dt>
                    <dd>
                      <ol>
                        {e.lines.map((t, i) => (
                          <li key={i}>„{t}“</li>
                        ))}
                      </ol>
                    </dd>
                  </div>
                ))}
              </dl>
              <p>Vereinfacht. Echte Screenreader formulieren je nach Programm etwas anders.</p>
            </>
          ),
        },
      ]}
      onReset={() => setPhase('idle')}
    >
      <div className="tst-mini" ref={miniRef} data-a11y-demo="bad" role="group" aria-label="Mini-Seite mit eingebauten Fehlern">
        <Spot n={6} phase={phase}>
          {/* Absichtlich schlecht: sieht aus wie eine Überschrift, ist aber nur ein Absatz */}
          <p className="tst-mini-title">Kaffee-Post</p>
        </Spot>
        <div className="tst-mini-row">
          <Spot n={1} phase={phase}>
            {/* Absichtlich schlecht: kein alt */}
            <img src={CUP} width={56} height={42} />
          </Spot>
          <Spot n={2} phase={phase}>
            <p className="tst-mini-lowcontrast">Jeden Freitag: neue Bohnen, ein Rezept und 10 % Rabatt.</p>
          </Spot>
        </div>
        <Spot n={5} phase={phase}>
          <form className="tst-mini-form" onSubmit={(e) => e.preventDefault()}>
            {/* Absichtlich schlecht: im DOM steht der Button vor dem Feld */}
            <button type="submit">Anmelden</button>
            <Spot n={3} phase={phase} className="tst-mini-field">
              <input type="email" placeholder="E-Mail-Adresse" />
            </Spot>
          </form>
        </Spot>
        <Spot n={6} phase={phase}>
          <h4 className="tst-mini-h">Mehr</h4>
        </Spot>
        <div className="tst-mini-row">
          <Spot n={4} phase={phase}>
            <img src={BEANS} width={48} height={37} alt="IMG_0815.jpg" />
          </Spot>
          <p>Wir rösten jeden Dienstag in kleinen Mengen.</p>
        </div>
      </div>
      <div className="tst-tabrow">
        <KeyButtons stageRef={miniRef} enter={false} />
        <p>Wohin springt der Fokus zuerst?</p>
      </div>
    </MiniPlayground>
  );
}
