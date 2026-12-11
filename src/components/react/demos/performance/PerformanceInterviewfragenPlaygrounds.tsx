'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/performance-interviewfragen.css';

/*
 * Kleiner Playground für performance/performance-interviewfragen.
 * Wegweiser: Symptom wählen, den Weg in vier Schritten sehen (messen, eingrenzen, Ursachen, beheben)
 * und einen Satz, wie man es im Gespräch sagt. Fester Inhalt, nichts wird gemessen.
 * Das CSS dieser Datei enthält auch die Klassen der Fragensammlung (pif-q, pif-level, pif-want).
 */

type Symptom = 'lcp' | 'inp' | 'cls' | 'deploy';

interface Step {
  title: string;
  text: ReactNode;
  href: string;
  linkText: string;
}

interface Path {
  steps: Step[];
  say: string;
}

const OPTIONS = [
  { value: 'lcp', label: 'Inhalt kommt spät (LCP)' },
  { value: 'inp', label: 'Klicks reagieren zäh (INP)' },
  { value: 'cls', label: 'Seite springt (CLS)' },
  { value: 'deploy', label: 'Alte Version nach Deploy' },
] as const;

const PATHS: Record<Symptom, Path> = {
  lcp: {
    steps: [
      { title: 'Messen', text: <>Felddaten, mobil, p75. Welches Element ist LCP?</>, href: '/performance/lighthouse-crux/', linkText: 'CrUX' },
      { title: 'Eingrenzen', text: <>LCP in vier Teile zerlegen. Welcher ist am größten?</>, href: '/performance/lcp-bild-layout-shifts/', linkText: 'LCP-Bild' },
      { title: 'Ursachen', text: <>Bild lazy oder nur im CSS, Datei zu groß, Server langsam.</>, href: '/performance/waterfalls-prioritaeten/', linkText: 'Waterfalls' },
      { title: 'Beheben', text: <>Bild ins HTML, kein lazy, <code>fetchpriority=&quot;high&quot;</code>. Nachmessen.</>, href: '/performance/bildformate/', linkText: 'Bildformate' },
    ],
    say: 'Ich suche das LCP-Element und den größten der vier Teile. Den behebe ich und messe nach.',
  },
  inp: {
    steps: [
      { title: 'Messen', text: <>Langsame Interaktion im Feld finden, mit <code>web-vitals</code>.</>, href: '/performance/core-web-vitals/', linkText: 'INP' },
      { title: 'Eingrenzen', text: <>Mit 4x CPU-Drosselung nachstellen. Welche Phase ist groß?</>, href: '/performance/devtools-performance/', linkText: 'Performance-Panel' },
      { title: 'Ursachen', text: <>Long Tasks, zu viel Arbeit im Handler, teures Rendern.</>, href: '/performance/hauptthread-long-tasks/', linkText: 'Long Tasks' },
      { title: 'Beheben', text: <>Erst Rückmeldung, dann yielden. Arbeit aufteilen. Nachmessen.</>, href: '/performance/inp-verbessern/', linkText: 'INP verbessern' },
    ],
    say: 'Ich finde die langsame Interaktion und ihre größte Phase. Die Phase zeigt mir den Fix.',
  },
  cls: {
    steps: [
      { title: 'Messen', text: <>CLS in den Felddaten, Handy und Desktop getrennt.</>, href: '/performance/core-web-vitals/', linkText: 'CLS' },
      { title: 'Eingrenzen', text: <>DevTools: „Layout shift culprits“. Im Feld die <code>sources</code>.</>, href: '/performance/lcp-bild-layout-shifts/', linkText: 'Layout Shifts' },
      { title: 'Ursachen', text: <>Bilder ohne Maße, Werbung ohne Platz, Banner, Schriftwechsel.</>, href: '/performance/schrift-performance/', linkText: 'Schriften' },
      { title: 'Beheben', text: <>Platz reservieren, Banner über den Inhalt legen. Nachmessen.</>, href: '/performance/lcp-bild-layout-shifts/', linkText: 'Platz reservieren' },
    ],
    say: 'Ich lasse mir zeigen, was springt. Meist fehlt reservierter Platz, den gebe ich ihm.',
  },
  deploy: {
    steps: [
      { title: 'Prüfen', text: <>Network-Panel: „(disk cache)“ heißt, kein Request ging raus.</>, href: '/performance/http-caching/', linkText: 'HTTP-Caching' },
      { title: 'Eingrenzen', text: <>Feste URL mit langer Cache-Zeit? Oder ein Service Worker?</>, href: '/performance/service-worker-cache/', linkText: 'Service Worker' },
      { title: 'Ursachen', text: <>Kein Hash im Namen, HTML zu lange gecacht, Worker wartet.</>, href: '/performance/cache-busting/', linkText: 'Cache Busting' },
      { title: 'Beheben', text: <>Hash im Namen, lange Cache-Zeit nur dafür. HTML <code>no-cache</code>.</>, href: '/performance/cache-busting/', linkText: 'Cache Busting' },
    ],
    say: 'Ich prüfe, ob der Browser überhaupt fragt. Dann bekommt jede Version eine neue URL, nur das HTML wird immer geprüft.',
  },
};

export function SymptomPathPlayground() {
  const [symptom, setSymptom] = useState<Symptom>('lcp');
  const path = PATHS[symptom];

  return (
    <div className="pif-mini">
      <Playground
        title="Wo anfangen?"
        task={<>Wähl ein Symptom und sieh den Weg in vier Schritten. Fester Inhalt, keine Messung.</>}
        controls={<Select label="Symptom" value={symptom} options={OPTIONS} onChange={setSymptom} />}
        previewLabel="Dein Weg"
        preview={
          <ol className="pif-flow" aria-label="Weg in vier Schritten">
            {path.steps.map((s, i) => (
              <li key={s.title} className="pif-step">
                <span className="pif-num" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="pif-step-body">
                  <span className="pif-step-head">
                    <span className="pif-step-title">{s.title}</span>
                    <span className="pif-step-link">
                      <Link href={s.href}>{s.linkText}</Link>
                    </span>
                  </span>
                  <span className="pif-step-text">{s.text}</span>
                </div>
              </li>
            ))}
          </ol>
        }
        result={<p>„{path.say}“</p>}
        onReset={() => setSymptom('lcp')}
      />
    </div>
  );
}

export default SymptomPathPlayground;
