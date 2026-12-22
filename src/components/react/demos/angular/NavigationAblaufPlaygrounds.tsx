'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-navigation-ablauf.css';

/*
 * Zwei kleine Modelle für angular/navigation-ablauf (Shop: Produktliste → Produktdetail).
 * Hier läuft kein Angular, die echte Adresse und Scroll-Position der Seite ändern sich nicht.
 * Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von Angular 22.3:
 * - navigation_transition.ts: gleiche URL + onSameUrlNavigation 'ignore' → NavigationSkipped
 *   (vor NavigationStart), Promise false. Guard false → GuardsCheckEnd, dann NavigationCancel
 *   (GuardRejected), Promise false. Fehler im Resolver → kein ResolveEnd, NavigationError,
 *   Promise abgelehnt. urlUpdateStrategy 'deferred': URL erst nach Erfolg.
 * - router_scroller.ts: Bei NavigationStart speichert der Router die aktuelle Position unter der
 *   ID der letzten Navigation. Nach NavigationEnd kommt ein Scroll-Event, bei popstate mit der
 *   gespeicherten Position. 'enabled' stellt sie wieder her, 'top' scrollt immer nach oben,
 *   'disabled' scrollt nicht.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Wie endet eine Navigation?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'ok' | 'guard' | 'resolver' | 'same';

const STATIONEN = ['NavigationStart', 'RoutesRecognized', 'GuardsCheckStart', 'GuardsCheckEnd', 'ResolveStart', 'ResolveEnd'] as const;

interface Lauf {
  /** wie viele Stationen erreicht wurden */
  erreicht: number;
  ende: string;
  code?: string;
  url: string;
  promise: string;
  /** naives Lade-Flag: true bei Start, false nur bei NavigationEnd */
  flag: boolean;
  msg: string;
}

const LAEUFE: Record<Fall, Lauf> = {
  ok: {
    erreicht: 6,
    ende: 'NavigationEnd',
    url: '/produkte/17',
    promise: 'true',
    flag: false,
    msg: 'Alle Stationen durchlaufen. Erst jetzt schreibt der Router die neue URL.',
  },
  guard: {
    erreicht: 4,
    ende: 'NavigationCancel',
    code: 'GuardRejected',
    url: '/produkte',
    promise: 'false',
    flag: true,
    msg: 'Der Guard sagt nein: kein Resolver, keine neue URL. Das Flag aus den Events hängt.',
  },
  resolver: {
    erreicht: 5,
    ende: 'NavigationError',
    url: '/produkte',
    promise: 'abgelehnt',
    flag: true,
    msg: 'Der Resolver wirft: ResolveEnd fehlt, das Promise wird abgelehnt. Das Flag hängt.',
  },
  same: {
    erreicht: 0,
    ende: 'NavigationSkipped',
    code: 'IgnoredSameUrlNavigation',
    url: '/produkte',
    promise: 'false',
    flag: false,
    msg: 'Gleiche URL: Der Router überspringt die Navigation, noch vor NavigationStart.',
  },
};

const FALL_OPTIONS: { value: Fall; label: string }[] = [
  { value: 'ok', label: 'Erfolg' },
  { value: 'guard', label: 'Guard: false' },
  { value: 'resolver', label: 'Resolver' },
  { value: 'same', label: 'Gleiche URL' },
];

const ZIEL: Record<Fall, string> = {
  ok: "navigate(['/produkte', 17])",
  guard: "navigate(['/produkte', 17])  // Guard gibt false",
  resolver: "navigate(['/produkte', 17])  // Resolver wirft",
  same: "navigate(['/produkte'])  // schon dort",
};

export function NavigationEndePlayground() {
  const [fall, setFall] = useState<Fall>('ok');
  const l = LAEUFE[fall];

  return (
    <div className="ngna-mini">
      <Playground
        title="Wie endet die Navigation?"
        task={<p>Von der Liste zu Produkt 17. Wähle, was unterwegs passiert.</p>}
        onReset={() => setFall('ok')}
        controls={
          <div className="ngna-ctl">
            <Segmented label="Fall" value={fall} options={FALL_OPTIONS} onChange={setFall} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngna-stack">
            <pre className="ngna-code" aria-label="Ausgelöste Navigation">
              <code>{ZIEL[fall]}</code>
            </pre>
            <ol className="ngna-chips" aria-label="Events dieser Navigation">
              {STATIONEN.map((s, i) => (
                <li key={s} data-on={i < l.erreicht || undefined}>
                  <span className="sr-only">{i < l.erreicht ? 'gesendet: ' : 'nicht gesendet: '}</span>
                  {s}
                </li>
              ))}
              <li data-end={l.ende}>
                <span className="sr-only">Ende: </span>
                {l.ende}
              </li>
            </ol>
            <dl className="ngna-facts">
              <div>
                <dt>Code</dt>
                <dd>
                  <code>{l.code ?? '–'}</code>
                </dd>
              </div>
              <div>
                <dt>URL danach</dt>
                <dd>
                  <code>{l.url}</code>
                </dd>
              </div>
              <div>
                <dt>Promise</dt>
                <dd>
                  <code>{l.promise}</code>
                </dd>
              </div>
              <div data-bad={l.flag || undefined}>
                <dt>Flag nur bei End</dt>
                <dd>
                  <code>{String(l.flag)}</code>
                  {l.flag && <span className="ngna-warn">hängt</span>}
                </dd>
              </div>
              <div>
                <dt>currentNavigation()</dt>
                <dd>
                  <code>null</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={
          <p role="status" className="ngna-result">
            {l.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Scroll-Position bei Vor und Zurück                                                       */
/* ------------------------------------------------------------------------------------------ */

type Modus = 'disabled' | 'top' | 'enabled';

interface S {
  seite: 'liste' | 'detail';
  y: number;
  /** gespeicherte Position des Listen-Eintrags, null = noch nichts gespeichert */
  gespeichert: number | null;
  schritte: string[];
}

const LISTE_Y = 1200;

function start(): S {
  return { seite: 'liste', y: LISTE_Y, gespeichert: null, schritte: ['Liste, bis Produkt 17 gescrollt'] };
}

function oeffnen(s: S, m: Modus): { next: S; msg: string } {
  const gespeichert = s.y;
  const y = m === 'disabled' ? s.y : 0;
  const schritte = [
    `NavigationStart: Liste bei ${gespeichert} gespeichert`,
    m === 'disabled' ? 'Scroll-Event: Router scrollt nicht' : 'Scroll-Event: scrollToPosition([0, 0])',
  ];
  const msg =
    m === 'disabled'
      ? `Das Detail öffnet mitten auf der Seite (y = ${y}): Die Position bleibt einfach stehen.`
      : 'Das Detail beginnt oben, wie bei einem normalen Seitenwechsel.';
  return { next: { seite: 'detail', y, gespeichert, schritte }, msg };
}

function zurueck(s: S, m: Modus): { next: S; msg: string } {
  const pos = s.gespeichert ?? 0;
  let y = s.y;
  let schritt = 'Scroll-Event: Router scrollt nicht';
  let msg = `Der Router tut nichts. y = ${y} stimmt nur, weil sich die Position nie geändert hat.`;
  if (m === 'top') {
    y = 0;
    schritt = 'Scroll-Event: scrollToPosition([0, 0])';
    msg = 'Zurück landet oben. Produkt 17 ist aus dem Blick, der Nutzer scrollt erneut.';
  } else if (m === 'enabled') {
    y = pos;
    schritt = `Scroll-Event (popstate): position [0, ${pos}]`;
    msg = `Zurück stellt y = ${pos} wieder her. Produkt 17 ist wieder im Blick.`;
  }
  return {
    next: { seite: 'liste', y, gespeichert: s.gespeichert, schritte: ['Zurück-Taste: popstate', schritt] },
    msg,
  };
}

const MODUS_OPTIONS: { value: Modus; label: string }[] = [
  { value: 'disabled', label: 'disabled' },
  { value: 'top', label: 'top' },
  { value: 'enabled', label: 'enabled' },
];

const S_START = 'Öffne Produkt 17 und geh dann zurück.';
const SEITE_HOEHE = 2400;

export function ScrollWiederherstellenPlayground() {
  const [modus, setModus] = useState<Modus>('enabled');
  const [s, setS] = useState<S>(start);
  const [msg, setMsg] = useState(S_START);

  const reset = (m: Modus = modus) => {
    setModus(m);
    setS(start());
    setMsg(S_START);
  };
  const run = () => {
    const r = s.seite === 'liste' ? oeffnen(s, modus) : zurueck(s, modus);
    setS(r.next);
    setMsg(r.msg);
  };
  const anteil = Math.min(100, Math.round((s.y / SEITE_HOEHE) * 100));

  return (
    <div className="ngna-mini">
      <Playground
        title="Wohin scrollt der Router?"
        task={<p>Die Liste ist lang, du warst bei Produkt 17.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngna-ctl">
            <Segmented label="Option" value={modus} options={MODUS_OPTIONS} onChange={(m) => reset(m)} />
            <div className="ngna-ctl-row">
              <button type="button" className="btn btn-ghost ngna-btn" onClick={run}>
                {s.seite === 'liste' ? 'Produkt 17 öffnen' : 'Zurück-Taste'}
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngna-stack">
            <pre className="ngna-code" aria-label="Router-Konfiguration">
              <code>{`withInMemoryScrolling({\n  scrollPositionRestoration: '${modus}',\n})`}</code>
            </pre>
            <div className="ngna-view">
              <div className="ngna-bar" aria-hidden="true">
                <span style={{ top: `${anteil}%` }} />
              </div>
              <div className="ngna-view-text">
                <p className="ngna-page">
                  {s.seite === 'liste' ? <code>/produkte</code> : <code>/produkte/17</code>}
                  <span>{s.seite === 'liste' ? 'Liste' : 'Detail'}</span>
                </p>
                <p className="ngna-y">
                  Scroll-Position <strong>y = {s.y}</strong>
                </p>
                <p className="ngna-store">
                  Gespeichert für die Liste: <code>{s.gespeichert === null ? '–' : `[0, ${s.gespeichert}]`}</code>
                </p>
              </div>
            </div>
            <ol className="ngna-log" aria-label="Was der Router getan hat">
              {s.schritte.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngna-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Die Seite selbst scrollt nicht.</>}
      />
    </div>
  );
}
