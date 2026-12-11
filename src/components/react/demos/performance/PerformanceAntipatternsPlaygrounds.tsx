'use client';

import { useState, type ReactNode } from 'react';
import Link from 'next/link';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/performance-antipatterns.css';

/*
 * Zwei kleine Playgrounds für performance/performance-antipatterns.
 * 1. Mythos oder Fakt? Aussage wählen, selbst tippen, Urteil mit Grund und Link sehen.
 * 2. Finde das Antipattern: Codezeile anklicken, Erklärung je Zeile, bei der richtigen Zeile der Fix.
 * Beides ist fester Inhalt, nichts wird gemessen und nichts gezählt.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="pap-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Mythos oder Fakt?                                                                       */
/* ------------------------------------------------------------------------------------------ */

type Verdict = 'ja' | 'nein' | 'kommt';

const VERDICT_LABEL: Record<Verdict, string> = {
  ja: 'Stimmt',
  nein: 'Stimmt nicht',
  kommt: 'Kommt drauf an',
};

interface Myth {
  id: string;
  short: string;
  claim: string;
  verdict: Verdict;
  reason: ReactNode;
  href: string;
  linkText: string;
}

const MYTHS: Myth[] = [
  {
    id: 'lighthouse',
    short: 'Lighthouse 100',
    claim: 'Lighthouse 100 heißt: Die Seite ist schnell.',
    verdict: 'nein',
    reason: (
      <>
        Lighthouse lädt die Seite einmal im Labor, auf einem simulierten Gerät, ohne echte Klicks. Ob sie für echte
        Nutzer schnell ist, zeigen Felddaten: LCP, INP und CLS am 75. Perzentil.
      </>
    ),
    href: '/performance/lighthouse-crux/',
    linkText: 'Lighthouse, PageSpeed Insights und CrUX',
  },
  {
    id: 'http2',
    short: 'HTTP/2 und Bundling',
    claim: 'Mit HTTP/2 brauche ich kein Bundling mehr.',
    verdict: 'nein',
    reason: (
      <>
        HTTP/2 macht viele Requests billiger, aber nicht kostenlos. Laut webpack-Doku kostet jeder Chunk Planung,
        Header, Cache-Abfrage, Parsen und Ausführen.
      </>
    ),
    href: '/performance/code-splitting/',
    linkText: 'Code Splitting',
  },
  {
    id: 'asyncdefer',
    short: 'async und defer',
    claim: 'async und defer sind dasselbe.',
    verdict: 'nein',
    reason: (
      <>
        Beide laden parallel zum Parsen. <code>defer</code> läuft nach dem Parsen, in der Reihenfolge im HTML.{' '}
        <code>async</code> läuft, sobald es da ist, ohne feste Reihenfolge.
      </>
    ),
    href: '/html/script-laden/',
    linkText: 'script, async, defer',
  },
  {
    id: 'lazy',
    short: 'Lazy für alle Bilder',
    claim: 'Lazy Loading für alle Bilder spart immer Zeit.',
    verdict: 'nein',
    reason: (
      <>
        Das große Bild oben (das LCP-Bild) wartet dann, bis das Layout zeigt, dass es sichtbar ist. Lazy gehört an
        Bilder weiter unten.
      </>
    ),
    href: '/performance/lcp-bild-layout-shifts/',
    linkText: 'Das LCP-Bild und Lazy Loading',
  },
  {
    id: 'caching',
    short: 'Mehr Caching',
    claim: 'Mehr Caching ist immer besser.',
    verdict: 'kommt',
    reason: (
      <>
        Für Dateien mit Hash im Namen: ja, lange und <code>immutable</code>. HTML ohne Hash lange cachen heißt: Nutzer
        sehen alte Versionen. Persönliche Daten gehören nicht in ein CDN.
      </>
    ),
    href: '/performance/http-caching/',
    linkText: 'HTTP-Caching',
  },
  {
    id: 'average',
    short: 'Durchschnitt',
    claim: 'Der Durchschnitt reicht als Metrik.',
    verdict: 'nein',
    reason: (
      <>
        Ein paar sehr schnelle Besuche verdecken die langsamen. Die Core Web Vitals bewerten das 75. Perzentil: Drei
        von vier Besuchen müssen gut sein.
      </>
    ),
    href: '/performance/metriken-lab-feld/',
    linkText: 'Labor- und Felddaten',
  },
  {
    id: 'vdom',
    short: 'Virtual DOM',
    claim: 'Ein Virtual DOM ist immer schneller als das echte DOM.',
    verdict: 'nein',
    reason: (
      <>
        Der Virtual DOM vergleicht den alten und den neuen Stand und ändert dann nur, was anders ist. Der Vergleich
        ist selbst Arbeit. Eine gezielte direkte Änderung kann er nicht schlagen.
      </>
    ),
    href: '/performance/hauptthread-long-tasks/',
    linkText: 'Hauptthread und Long Tasks',
  },
  {
    id: 'ssr',
    short: 'SSR',
    claim: 'SSR macht jede Seite schneller.',
    verdict: 'kommt',
    reason: (
      <>
        Der Inhalt steht früh im HTML, das hilft FCP und LCP. Aber die Serverzeit steckt in der TTFB, und bis zur
        Hydration reagiert die Seite nicht auf Klicks.
      </>
    ),
    href: '/performance/csr-ssr-ssg/',
    linkText: 'CSR, SSR, SSG und ISR',
  },
];

export function MythCardPlayground() {
  const [id, setId] = useState(MYTHS[0].id);
  const [guess, setGuess] = useState<Verdict | null>(null);
  const myth = MYTHS.find((m) => m.id === id) ?? MYTHS[0];

  const pick = (next: string) => {
    setId(next);
    setGuess(null);
  };

  return (
    <Mini>
      <Playground
        title="Mythos oder Fakt?"
        task={<p>Aussage wählen, erst selbst tippen, dann das Urteil lesen.</p>}
        onReset={() => pick(MYTHS[0].id)}
        controls={
          <Select
            label="Aussage"
            value={id}
            options={MYTHS.map((m) => ({ value: m.id, label: m.short }))}
            onChange={pick}
          />
        }
        previewLabel="Karte"
        preview={
          <div className="pap-card" data-open={guess ? '' : undefined}>
            <p className="pap-claim">„{myth.claim}“</p>
            <div className="pap-guess" role="group" aria-label="Dein Tipp">
              {(Object.keys(VERDICT_LABEL) as Verdict[]).map((v) => (
                <button
                  key={v}
                  type="button"
                  className="pap-guess-btn"
                  aria-pressed={guess === v}
                  onClick={() => setGuess(v)}
                >
                  {VERDICT_LABEL[v]}
                </button>
              ))}
            </div>
          </div>
        }
        result={
          <div aria-live="polite">
            {guess ? (
              <>
                <p className="pap-verdict" data-verdict={myth.verdict}>
                  Urteil: {VERDICT_LABEL[myth.verdict]}
                  {guess === myth.verdict ? ' (wie dein Tipp)' : ` (dein Tipp: ${VERDICT_LABEL[guess]})`}
                </p>
                <p>{myth.reason}</p>
                <p className="pap-more">
                  Mehr dazu: <Link href={myth.href}>{myth.linkText}</Link>
                </p>
              </>
            ) : (
              <p>Tipp auf einen der drei Buttons. Dann siehst du das Urteil und den Grund.</p>
            )}
          </div>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Finde das Antipattern                                                                   */
/* ------------------------------------------------------------------------------------------ */

interface Snippet {
  id: string;
  label: string;
  context: string;
  lines: { code: string; why: ReactNode }[];
  bad: number;
  fix: string;
  href: string;
  linkText: string;
}

const SNIPPETS: Snippet[] = [
  {
    id: 'requests',
    label: 'Requests',
    context: 'Lädt einen Nutzer und danach seine Beiträge.',
    lines: [
      {
        code: 'const user = await getUser(id);',
        why: 'In Ordnung. Die Beiträge hängen vom Nutzer ab, dieser Schritt muss zuerst kommen.',
      },
      { code: 'const posts = [];', why: 'In Ordnung. Nur ein leeres Array.' },
      { code: 'for (const p of user.postIds)', why: 'Die Schleife allein ist kein Problem. Schau, was in ihr passiert.' },
      {
        code: '  posts.push(await getPost(p));',
        why: 'Gefunden. Jeder Beitrag wartet auf den vorigen, obwohl sie unabhängig sind.',
      },
    ],
    bad: 3,
    fix: 'const posts = await Promise.all(\n  user.postIds.map((p) => getPost(p)));',
    href: '/performance/requests-planen/',
    linkText: 'Requests planen',
  },
  {
    id: 'caching',
    label: 'Caching',
    context: 'Cache-Control je Datei, nach dem Build.',
    lines: [
      { code: '/index.html  no-cache', why: 'In Ordnung. HTML wird immer nachgefragt und zeigt so auf die neuen Dateien.' },
      {
        code: '/app.4f2a9c.js  max-age=31536000, immutable',
        why: 'In Ordnung. Der Hash im Namen ändert sich mit dem Inhalt. Ein Jahr Cache ist hier genau richtig.',
      },
      {
        code: '/styles.css  max-age=31536000',
        why: 'Gefunden. Kein Hash im Namen, aber ein Jahr Cache. Nach einem Deploy bleibt das alte CSS.',
      },
      {
        code: '/api/cart  private, no-cache',
        why: 'In Ordnung. Der Warenkorb ist persönlich: nur der Browser darf speichern, und er fragt vor jeder Nutzung nach.',
      },
    ],
    bad: 2,
    fix: '/styles.8c1e2a.css  max-age=31536000, immutable',
    href: '/performance/cache-busting/',
    linkText: 'Cache Busting',
  },
  {
    id: 'images',
    label: 'Bilder',
    context: 'Das Hero-Bild ist das größte Bild oben.',
    lines: [
      {
        code: '<img src="logo.svg" alt="Shop" width="120" height="40">',
        why: 'In Ordnung. Klein, mit Maßen, lädt sofort.',
      },
      { code: '<h1>Neue Kollektion</h1>', why: 'In Ordnung. Text ist sofort da, sobald das HTML ankommt.' },
      {
        code: '<img src="hero.avif" alt="…" loading="lazy">',
        why: 'Gefunden. Das LCP-Bild ist lazy und ohne Maße: Es startet spät, und der Inhalt springt.',
      },
      {
        code: '<img src="map.avif" alt="Karte" width="400" height="300" loading="lazy">',
        why: 'In Ordnung. Die Karte liegt ganz unten. Dort spart lazy etwas, die Maße halten den Platz frei.',
      },
    ],
    bad: 2,
    fix: '<img src="hero.avif" alt="…" width="1600" height="900"\n     fetchpriority="high">',
    href: '/performance/lcp-bild-layout-shifts/',
    linkText: 'LCP-Bild',
  },
  {
    id: 'react',
    label: 'React-Effekt',
    context: 'Eine Komponente merkt sich die Fensterbreite.',
    lines: [
      { code: 'useEffect(() => {', why: 'In Ordnung. Ein Effekt ist der richtige Ort für einen Listener.' },
      { code: '  const onResize = () => setW(innerWidth);', why: 'In Ordnung. Die Funktion ist klein und hat einen Namen.' },
      {
        code: "  window.addEventListener('resize', onResize);",
        why: 'Gefunden. Nie abgemeldet: Jeder alte Listener hält seine Komponente fest. Es fehlt das Aufräumen.',
      },
      { code: '}, []);', why: 'In Ordnung. Leere Liste: Der Effekt läuft einmal nach dem Einhängen.' },
    ],
    bad: 2,
    fix: "return () =>\n  window.removeEventListener('resize', onResize);",
    href: '/performance/speicher-memory-leaks/',
    linkText: 'Memory Leaks',
  },
  {
    id: 'bundle',
    label: 'Bundle',
    context: 'Eine Icon-Komponente für die ganze App.',
    lines: [
      {
        code: "import * as Icons from 'icon-library';",
        why: 'Allein noch kein Problem. Mit festen Namen wie Icons.Cart erkennt der Bundler, was gebraucht wird.',
      },
      { code: 'export function Icon({ name }) {', why: 'In Ordnung. Eine normale Komponente.' },
      {
        code: '  const Svg = Icons[name];',
        why: 'Gefunden. Der Name steht erst zur Laufzeit fest, also behält der Bundler alle Icons.',
      },
      { code: '  return <Svg aria-hidden="true" />;', why: 'In Ordnung. Nur die Ausgabe.' },
    ],
    bad: 2,
    fix: "import { Cart, User } from 'icon-library';\nconst ICONS = { cart: Cart, user: User };\nconst Svg = ICONS[name];",
    href: '/performance/bundle-groesse/',
    linkText: 'Bundle-Größe',
  },
];

export function SpotAntipatternPlayground() {
  const [id, setId] = useState(SNIPPETS[0].id);
  const [picked, setPicked] = useState<number | null>(null);
  const snip = SNIPPETS.find((s) => s.id === id) ?? SNIPPETS[0];

  const choose = (next: string) => {
    setId(next);
    setPicked(null);
  };

  const found = picked === snip.bad;

  return (
    <Mini>
      <Playground
        title="Finde das Antipattern"
        task={<p>Beispiel wählen und die Zeile antippen, die bremst.</p>}
        onReset={() => choose(SNIPPETS[0].id)}
        controls={
          <Select
            label="Beispiel"
            value={id}
            options={SNIPPETS.map((s) => ({ value: s.id, label: s.label }))}
            onChange={choose}
          />
        }
        previewLabel="Code"
        preview={
          <div className="pap-snip">
            <p className="pap-context">{snip.context}</p>
            <div className="pap-lines" role="group" aria-label="Codezeilen">
              {snip.lines.map((l, i) => (
                <button
                  key={`${snip.id}-${i}`}
                  type="button"
                  className="pap-line"
                  aria-pressed={picked === i}
                  data-state={picked === i ? (i === snip.bad ? 'bad' : 'ok') : undefined}
                  onClick={() => setPicked(i)}
                >
                  <span className="pap-ln" aria-hidden="true">
                    {i + 1}
                  </span>
                  <code>{l.code}</code>
                </button>
              ))}
            </div>
          </div>
        }
        result={
          <div aria-live="polite">
            {picked === null ? (
              <p>Tipp auf eine Zeile. Zu jeder Zeile gibt es eine kurze Erklärung.</p>
            ) : (
              <>
                <p>
                  <strong>Zeile {picked + 1}:</strong> {snip.lines[picked].why}
                  {found && (
                    <>
                      {' '}
                      <span className="pap-more">
                        Besser so, mehr in <Link href={snip.href}>{snip.linkText}</Link>:
                      </span>
                    </>
                  )}
                </p>
                {found && (
                  <pre className="pap-fix">
                    <code>{snip.fix}</code>
                  </pre>
                )}
              </>
            )}
          </div>
        }
      />
    </Mini>
  );
}
