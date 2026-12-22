'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-szenarien.css';

/*
 * Entscheidungshilfe für angular/angular-szenarien. Hier läuft kein Angular.
 * Jede Aussage stammt aus der verlinkten Lektion (Abschnitt im Kommentar):
 * - state:     state-strategie „Wie viel State-Management?“, signal-store „Service, SignalStore oder NgRx Store?“
 * - render:    ssr-grundlagen „Welcher Modus für welche Route?“, „Schritt 4: Neue Produkte mit Fallback“
 * - forms:     signal-forms „Die richtige Formular-Strategie“, „Zusammen mit Reactive Forms“
 * - login:     auth „Cookie, BFF oder Token im Browser?“, „Schritt 5: Wenn die API Tokens verlangt“
 * - schnitt:   libraries-monorepo „Welcher Schnitt wann?“, „Micro Frontends gegen langsame Builds“
 * - liste:     cdk-scroll-dnd „Wann was?“, bundle-listen „Welches Werkzeug wann?“, defer-views „@defer, @if, Lazy Route oder import()?“
 * - migration: migrationen „Update und Modernisierung sind zwei Arbeiten“, „Schritt 4“, „Eager und Zone-Provider blind löschen“
 * - fehler:    error-handling „Welche Schicht fängt was?“, „Melden ist nicht Behandeln“, „Der ErrorHandler als Retter“
 */

type Urteil = 'standard' | 'vertretbar' | 'schwach';

interface Option {
  label: string;
  urteil: Urteil;
  wofuer: string;
  kosten: string;
}

interface Szenario {
  label: string;
  lage: string;
  optionen: [Option, Option, Option];
  abhaengig: string;
  link: { href: string; text: string };
}

type SzId = 'state' | 'render' | 'forms' | 'login' | 'schnitt' | 'liste' | 'migration' | 'fehler';

const SZENARIEN: Record<SzId, Szenario> = {
  state: {
    label: 'State',
    lage: 'Neue App: Header und Liste teilen Tickets. Ein Team.',
    optionen: [
      { label: 'Service', urteil: 'standard', wofuer: 'ein Feature, ein kleines Team. Teilen kann schon ein Service.', kosten: 'Regeln per Absprache: private Signals, Intent-Methoden.' },
      { label: 'SignalStore', urteil: 'vertretbar', wofuer: 'viele Stores sollen gleich aufgebaut sein.', kosten: 'eine Bibliothek lernen, feste Bausteine.' },
      { label: 'NgRx', urteil: 'vertretbar', wofuer: 'viele Features ändern denselben State, alles nachvollziehbar.', kosten: 'am meisten Code: Actions, Reducer, Selectors, Effects.' },
    ],
    abhaengig: 'Wie viele Features ändern den State? Actions nötig?',
    link: { href: '/angular/state-strategie/#wie-viel-state-management', text: 'State-Strategie' },
  },
  render: {
    label: 'Rendering',
    lage: 'Shop: Produktseiten, für alle gleich, Daten beim Build bekannt.',
    optionen: [
      { label: 'Client', urteil: 'vertretbar', wofuer: 'Werkzeuge, die von Interaktion leben, ohne Suchmaschinen.', kosten: 'erstes HTML ist nur die Hülle, Arbeit im Browser.' },
      { label: 'Server', urteil: 'vertretbar', wofuer: 'Daten pro Anfrage oder pro Person, etwa das Konto.', kosten: 'Serverlast bei jeder Anfrage.' },
      { label: 'Prerender', urteil: 'standard', wofuer: 'Seiten, die für alle gleich sind, Daten beim Build da.', kosten: 'längerer Build. Neue Produkte brauchen einen Fallback.' },
    ],
    abhaengig: 'Daten pro Person? SEO? Interne Apps brauchen oft kein SSR.',
    link: { href: '/angular/ssr-grundlagen/#welcher-modus-für-welche-route', text: 'SSR und Render Modes' },
  },
  forms: {
    label: 'Formulare',
    lage: 'Neue App mit Signals auf v22: Checkout mit vielen Regeln.',
    optionen: [
      { label: 'Template', urteil: 'vertretbar', wofuer: 'kleine Formulare: Login, Kontakt, Suche.', kosten: 'kaum Formular-Typen, Regeln als Attribute.' },
      { label: 'Reactive', urteil: 'vertretbar', wofuer: 'bestehende Apps, große dynamische Formulare.', kosten: 'Lernaufwand mittel bis hoch, Observables statt Signals.' },
      { label: 'Signal', urteil: 'standard', wofuer: 'neue Apps mit Signals, stabil seit v22.', kosten: 'Lernaufwand mittel. Mit Reactive Forms mischen über zwei Brücken.' },
    ],
    abhaengig: 'Neu oder Bestand? Wie groß? Ein Suchfeld braucht kein Formular.',
    link: { href: '/angular/signal-forms/#die-richtige-formular-strategie', text: 'Signal Forms' },
  },
  login: {
    label: 'Login',
    lage: 'Kundenportal, die App spricht nur mit der eigenen API.',
    optionen: [
      { label: 'Cookie', urteil: 'standard', wofuer: 'eigene API. Das HttpOnly-Cookie ist für Skripte unsichtbar.', kosten: 'CSRF-Schutz nötig: Der Server vergleicht Header und Cookie.' },
      { label: 'BFF', urteil: 'vertretbar', wofuer: 'fremde APIs mit Token. Laut IETF das sicherste Muster.', kosten: 'ein Server mehr, CSRF-Schutz nötig.' },
      { label: 'Token', urteil: 'vertretbar', wofuer: 'API verlangt Bearer-Token und es gibt keinen BFF.', kosten: 'für Skripte lesbar, nur im Speicher, nach Reload Refresh.' },
    ],
    abhaengig: 'Fremde APIs mit Token? Dann ist ein BFF die sauberste Lösung.',
    link: { href: '/angular/auth/#cookie-bff-oder-token-im-browser', text: 'Authentifizierung' },
  },
  schnitt: {
    label: 'Schnitt',
    lage: 'Shop und Admin teilen UI und Daten. Ein Repo, zwei Teams.',
    optionen: [
      { label: 'Ordner', urteil: 'vertretbar', wofuer: 'nur eine App: Ordner nach Feature, Lazy Routes.', kosten: 'zwischen Apps lässt sich nichts teilen.' },
      { label: 'Library', urteil: 'standard', wofuer: 'mehrere Apps in einem Repo.', kosten: 'gering. Apps bauen bei Änderungen neu, kein eigenes Release.' },
      { label: 'Micro FE', urteil: 'vertretbar', wofuer: 'Teams müssen getrennt ausliefern.', kosten: 'hoch: Laufzeit, Versionen, Deployments.' },
    ],
    abhaengig: 'Getrennte Releases nötig? Langsame Builds: Affected und Cache.',
    link: { href: '/angular/libraries-monorepo/#welcher-schnitt-wann', text: 'Libraries und Monorepos' },
  },
  liste: {
    label: 'Lange Liste',
    lage: '5.000 Termine vom Server. Die API liefert Seiten.',
    optionen: [
      { label: 'Seiten', urteil: 'standard', wofuer: 'Daten liegen auf dem Server, die API liefert Seiten.', kosten: 'man kann nicht frei durch alles scrollen.' },
      { label: 'Virtual', urteil: 'vertretbar', wofuer: 'Tausende gleich hohe Zeilen schon im Browser.', kosten: 'nicht bei verschieden hohen Zeilen oder Suche per Strg+F.' },
      { label: '@defer', urteil: 'schwach', wofuer: 'schwere Teile unter der Falz. Nur der Zeitpunkt ändert sich.', kosten: 'macht die Liste nicht kürzer. Sichtbares verzögern ist ein Fehler.' },
    ],
    abhaengig: 'Erst messen. 100 Termine: weder Pagination noch Virtual Scroll.',
    link: { href: '/angular/cdk-scroll-dnd/#wann-was', text: 'Virtual Scroll' },
  },
  migration: {
    label: 'Migration',
    lage: 'Portal auf v20 mit NgModules, *ngFor, @Input und Zone.js.',
    optionen: [
      { label: 'Etappen', urteil: 'standard', wofuer: 'ng update je Major, dann Schreibweisen, Zone.js zuletzt.', kosten: 'mehrere Durchgänge: bauen, testen, Diff lesen.' },
      { label: 'Erst Zone', urteil: 'schwach', wofuer: 'erst wenn alle Komponenten Signals nutzen.', kosten: 'vorher: Felder aus Callbacks zeigen alte Daten.' },
      { label: 'Nur Update', urteil: 'vertretbar', wofuer: 'Pflicht für den Support. Modernisieren ist freiwillig.', kosten: 'alte APIs bleiben, Eager und Zone.js weiter nötig.' },
    ],
    abhaengig: 'Tests grün? Node-Version passend? Bibliotheken schon auf v22?',
    link: { href: '/angular/migrationen/#update-und-modernisierung-sind-zwei-arbeiten', text: 'Migrationen' },
  },
  fehler: {
    label: 'Fehler',
    lage: 'Rechnungsseite: Liste, Knopf „PDF laden“, Diagramm.',
    optionen: [
      { label: 'Schichten', urteil: 'standard', wofuer: 'behandeln, wo der Kontext ist. Der ErrorHandler meldet.', kosten: 'mehr Stellen, an denen Fehler gefangen werden.' },
      { label: 'Minimal', urteil: 'vertretbar', wofuer: 'kleine App: Fehlerzustände, Fehler-Callbacks, ein Handler.', kosten: 'weniger Schichten, etwa kein Interceptor, der 5xx meldet.' },
      { label: 'Zentral', urteil: 'schwach', wofuer: 'nur als Netz für alles Unerwartete.', kosten: 'kennt keinen Kontext, kann nichts neu versuchen.' },
    ],
    abhaengig: 'Was sieht der Nutzer? Neu versuchen möglich? Wer erfährt davon?',
    link: { href: '/angular/error-handling/#welche-schicht-fängt-was', text: 'Error Handling' },
  },
};

const IDS = Object.keys(SZENARIEN) as SzId[];

const URTEIL: Record<Urteil, string> = {
  standard: 'Standard der Lektionen',
  vertretbar: 'vertretbar, wenn es passt',
  schwach: 'hier kaum vertretbar',
};

type OptIdx = '0' | '1' | '2';

export function SzenarioPlayground() {
  const [sz, setSz] = useState<SzId>('state');
  const [opt, setOpt] = useState<OptIdx>('0');
  const s = SZENARIEN[sz];
  const o = s.optionen[Number(opt)];
  const std = s.optionen.find((x) => x.urteil === 'standard');

  return (
    <div className="ngsz-mini">
      <Playground
        title="Welche Option passt?"
        task={<p>Wähl ein Szenario und eine Option.</p>}
        onReset={() => {
          setSz('state');
          setOpt('0');
        }}
        controls={
          <div className="ngsz-ctl">
            <Select
              label="Szenario"
              value={sz}
              options={IDS.map((id) => ({ value: id, label: SZENARIEN[id].label }))}
              onChange={(v) => {
                setSz(v);
                setOpt('0');
              }}
            />
            <Segmented
              label="Option"
              value={opt}
              options={s.optionen.map((x, i) => ({ value: String(i) as OptIdx, label: x.label }))}
              onChange={(v) => setOpt(v)}
            />
          </div>
        }
        previewLabel="Abwägung"
        preview={
          <div className="ngsz-stack">
            <p className="ngsz-lage">{s.lage}</p>
            <div className="ngsz-card" data-urteil={o.urteil}>
              <p className="ngsz-head">
                <strong>{o.label}</strong>
                <span className="ngsz-badge">{URTEIL[o.urteil]}</span>
              </p>
              <p className="ngsz-line">
                <span className="ngsz-key">Wofür:</span> {o.wofuer}
              </p>
              <p className="ngsz-line">
                <span className="ngsz-key">Kosten:</span> {o.kosten}
              </p>
              {o.urteil !== 'standard' && std ? (
                <p className="ngsz-line ngsz-soft">Standard in diesem Szenario: {std.label}</p>
              ) : null}
            </div>
            <p className="ngsz-link">
              Mehr: <Link href={s.link.href}>{s.link.text}</Link>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngsz-result">
            <strong>Hängt ab von:</strong> {s.abhaengig}
          </p>
        }
        note={<>Vereinfacht, mehrere Wege vertretbar.</>}
      />
    </div>
  );
}
