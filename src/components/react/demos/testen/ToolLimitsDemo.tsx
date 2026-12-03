'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { announce, getName } from '../../../../lib/a11y';
import { Icon } from '../../Icon';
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
  { n: 1, by: 'tool', title: 'Bild ohne Alternativtext', detail: 'Die Tasse hat kein alt-Attribut. Das erkennt jedes Tool sicher.' },
  { n: 2, by: 'tool', title: 'Kontrast zu gering', detail: 'Hellgrauer Text auf Weiß, weit unter 4,5:1. Ein klassischer Fund.' },
  { n: 3, by: 'tool', title: 'Formularfeld ohne Beschriftung', detail: 'Nur ein Platzhalter, kein <label>. Auch das findet die Automatik.' },
  {
    n: 4,
    by: 'human',
    title: 'Sinnloser Alt-Text',
    detail: (
      <>
        Das zweite Bild hat <code>alt="IMG_0815.jpg"</code>. Das Attribut ist da, also ist das Tool zufrieden. Inhaltlich
        sagt es nichts.
      </>
    ),
  },
  {
    n: 5,
    by: 'human',
    title: 'Falsche Fokus-Reihenfolge',
    detail: (
      <>
        Mit <kbd>Tab</kbd> landest du zuerst auf „Anmelden“ und erst danach im E-Mail-Feld. CSS dreht die Reihenfolge nur
        optisch um.
      </>
    ),
  },
  {
    n: 6,
    by: 'human',
    title: 'Verwirrende Überschriften',
    detail: 'Die große Zeile „Kaffee-Post“ ist nur fetter Text. Als Überschrift ausgezeichnet ist allein das kleine „Mehr“. Die Überschriften-Liste im Screenreader hilft niemandem.',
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

interface Evidence {
  headings: string[];
  focus: string[];
  images: string[];
}

/**
 * Lektion „Testen“: Eine Mini-Seite mit sechs eingebauten Fehlern.
 * Der automatische Test markiert nur, was Tools typischerweise finden. Den Rest deckt die Handprüfung auf.
 */
export default function ToolLimitsDemo() {
  const id = useId();
  const [phase, setPhase] = useState<Phase>('idle');
  const [evidence, setEvidence] = useState<Evidence | null>(null);
  const miniRef = useRef<HTMLDivElement>(null);

  // Für die Handprüfung lesen wir die Mini-Seite so aus, wie ein Screenreader sie ungefähr sieht.
  useEffect(() => {
    const root = miniRef.current;
    if (phase !== 'manual' || !root) return;
    const list = (selector: string) => [...root.querySelectorAll(selector)];
    setEvidence({
      headings: list('h1, h2, h3, h4, h5, h6').map((el) => announce(el)),
      focus: list('a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])').map((el) => announce(el)),
      images: list('img').map((el) => (getName(el).name ? announce(el) : `${announce(el)}, ohne Namen`)),
    });
  }, [phase]);

  const toolFindings = FINDINGS.filter((f) => f.by === 'tool');
  const humanFindings = FINDINGS.filter((f) => f.by === 'human');

  const status =
    phase === 'auto'
      ? `Automatischer Test fertig: ${toolFindings.length} Probleme gefunden.`
      : phase === 'manual'
        ? `Handprüfung fertig: ${humanFindings.length} weitere Probleme gefunden, zusammen ${FINDINGS.length}.`
        : '';

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Was findet ein Tool, was findest nur du?
          </h3>
        </div>
      </header>
      <div className="gb-task">
        <p>
          Die Mini-Seite hat sechs eingebaute Fehler. Starte zuerst den automatischen Test. Prüfe danach von Hand. Du kannst
          auch selbst in die Mini-Seite klicken und <kbd>Tab</kbd> drücken: Wohin springt der Fokus zuerst?
        </p>
      </div>

      <div className="tst-panel">
        <div className="tst-lab">
          <div className="tst-browser" role="group" aria-label="Mini-Seite mit eingebauten Fehlern">
            <div className="tst-browser-bar" aria-hidden="true">
              <span className="tst-browser-dot" />
              <span className="tst-browser-dot" />
              <span className="tst-browser-dot" />
              <span className="tst-browser-url">cafe-bohne.example</span>
            </div>
            <div className="tst-mini" ref={miniRef} data-a11y-demo="bad">
              <Spot n={6} phase={phase}>
                {/* Absichtlich schlecht: sieht aus wie eine Überschrift, ist aber nur ein Absatz */}
                <p className="tst-mini-title">Kaffee-Post</p>
              </Spot>
              <div className="tst-mini-media">
                <Spot n={1} phase={phase}>
                  {/* Absichtlich schlecht: kein alt */}
                  <img src={CUP} width={96} height={72} />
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
              <div className="tst-mini-more">
                <Spot n={4} phase={phase}>
                  <img src={BEANS} width={72} height={56} alt="IMG_0815.jpg" />
                </Spot>
                <p>Wir rösten jeden Dienstag in kleinen Mengen.</p>
              </div>
            </div>
          </div>

          <div className="tst-report">
            <div className="tst-report-controls">
              <button type="button" className="tst-btn tst-btn--primary" onClick={() => setPhase((p) => (p === 'idle' ? 'auto' : p))}>
                <Icon name="play" size={16} />
                Automatischen Test starten
              </button>
              <button type="button" className="tst-btn tst-btn--violet" onClick={() => setPhase('manual')}>
                <Icon name="keyboard" size={16} />
                Mit Tastatur und Screenreader prüfen
              </button>
              <button type="button" className="tst-btn tst-btn--ghost" onClick={() => setPhase('idle')}>
                <Icon name="reset" size={16} />
                Zurücksetzen
              </button>
            </div>

            <p role="status" className="tst-status">
              {status}
            </p>

            {phase === 'idle' ? (
              <p className="tst-small">Noch nichts geprüft. Die Markierungen erscheinen in der Mini-Seite, die Erklärungen hier.</p>
            ) : (
              <>
                <div className="tst-score">
                  <p className="tst-score-box">
                    <span className="tst-score-num">
                      {toolFindings.length} von {FINDINGS.length}
                    </span>
                    <span className="tst-score-label">vom Tool gefunden</span>
                  </p>
                  <p className="tst-score-box" data-kind="human">
                    <span className="tst-score-num">{phase === 'manual' ? `${humanFindings.length} von ${FINDINGS.length}` : '?'}</span>
                    <span className="tst-score-label">{phase === 'manual' ? 'nur von Hand gefunden' : 'noch unentdeckt'}</span>
                  </p>
                </div>

                <div className="tst-findings">
                  <h4>Automatischer Test</h4>
                  <FindingList items={toolFindings} />
                </div>

                {phase === 'auto' && (
                  <p className="tst-small">
                    Das Tool meldet drei Probleme und ist danach still. Sieht die Seite für dich jetzt fertig aus?
                  </p>
                )}

                {phase === 'manual' && (
                  <>
                    <div className="tst-findings">
                      <h4>Handprüfung mit Tastatur und Screenreader</h4>
                      <FindingList items={humanFindings} />
                    </div>
                    {evidence && (
                      <div className="tst-evidence">
                        <h4>
                          <Icon name="speaker" size={16} /> So ungefähr hört es sich an
                        </h4>
                        <dl>
                          <div>
                            <dt>Überschriften-Liste</dt>
                            <dd>
                              <ol>
                                {evidence.headings.map((t, i) => (
                                  <li key={i}>„{t}“</li>
                                ))}
                              </ol>
                            </dd>
                          </div>
                          <div>
                            <dt>Reihenfolge mit Tab</dt>
                            <dd>
                              <ol>
                                {evidence.focus.map((t, i) => (
                                  <li key={i}>„{t}“</li>
                                ))}
                              </ol>
                            </dd>
                          </div>
                          <div>
                            <dt>Bilder</dt>
                            <dd>
                              <ol>
                                {evidence.images.map((t, i) => (
                                  <li key={i}>„{t}“</li>
                                ))}
                              </ol>
                            </dd>
                          </div>
                        </dl>
                        <p className="tst-evidence-foot">Vereinfacht. Echte Screenreader formulieren je nach Programm etwas anders.</p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>
        <p className="tst-small" style={{ marginTop: 16 }}>
          Die Mini-Seite ist erfunden. Wie viel ein echtes Tool findet, hängt von der Seite und vom Tool ab.
        </p>
      </div>
    </section>
  );
}

function FindingList({ items }: { items: Finding[] }) {
  return (
    <ol>
      {items.map((f) => (
        <li key={f.n} className="tst-finding" data-by={f.by}>
          <span className="tst-finding-num" aria-hidden="true">
            {f.n}
          </span>
          <span>
            <span className="tst-finding-title">
              <span className="sr-only">Fehler {f.n}: </span>
              {f.title}
            </span>
            <span className="tst-finding-detail">{f.detail}</span>
          </span>
        </li>
      ))}
    </ol>
  );
}
