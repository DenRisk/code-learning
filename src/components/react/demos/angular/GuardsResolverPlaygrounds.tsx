'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-guards-resolver.css';

/*
 * Zwei kleine Modelle für angular/guards-resolver (Online-Shop: Konto und Admin-Bereich).
 * Hier läuft kein Angular, die echte Adresse der Seite ändert sich nicht.
 * Nachgebautes Verhalten, geprüft Dezember 2026 im Quelltext von Angular 22.3:
 * - navigation_transition.ts: Gibt ein Guard UrlTree/RedirectCommand zurück, wirft der Router einen
 *   Redirect-Fehler noch vor GuardsCheckEnd: NavigationCancel (Code Redirect), dann neue Navigation.
 *   false: GuardsCheckEnd, dann NavigationCancel (Code GuardRejected).
 * - check_guards.ts: wrapIntoObservable(guard).pipe(first()). Ein Observable ohne Wert (EMPTY)
 *   wirft EmptyError, der Router meldet NavigationError (Guide: defaultIfEmpty(false)).
 * - recognize.ts: canMatch läuft beim Abgleich (matchWithChecks), erst danach getChildConfig,
 *   das loadChildren lädt. canActivate läuft später in checkGuards, der Chunk ist dann schon geladen.
 */

interface LogEntry {
  text: string;
  kind: 'ok' | 'bad' | 'neutral';
}

function Log({ entries, label }: { entries: LogEntry[]; label: string }) {
  return (
    <ol className="nggr-log" aria-label={label}>
      {entries.map((e, i) => (
        <li key={i} data-kind={e.kind}>
          {e.text}
        </li>
      ))}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Was gibt der Guard zurück?                                                               */
/* ------------------------------------------------------------------------------------------ */

type Rueckgabe = 'true' | 'false' | 'urltree' | 'empty';

interface GuardFall {
  code: string;
  url: string;
  seite: string;
  log: LogEntry[];
  msg: string;
}

const FAELLE: Record<Rueckgabe, GuardFall> = {
  true: {
    code: 'return true;',
    url: '/konto',
    seite: 'Mein Konto',
    log: [
      { text: 'NavigationStart /konto', kind: 'neutral' },
      { text: 'GuardsCheckEnd: true', kind: 'ok' },
      { text: 'NavigationEnd /konto', kind: 'ok' },
    ],
    msg: 'Erlaubt: Der Router lädt weiter, aktiviert die Route und zeigt das Konto.',
  },
  false: {
    code: 'return false;',
    url: '/start',
    seite: 'Start (unverändert)',
    log: [
      { text: 'NavigationStart /konto', kind: 'neutral' },
      { text: 'GuardsCheckEnd: false', kind: 'bad' },
      { text: 'NavigationCancel (GuardRejected)', kind: 'bad' },
    ],
    msg: 'Abgebrochen: Der Nutzer bleibt auf /start und sieht keinen Hinweis, warum nichts passiert.',
  },
  urltree: {
    code: "return router.createUrlTree(['/login'],\n  { queryParams: { returnUrl: state.url } });",
    url: '/login?returnUrl=%2Fkonto',
    seite: 'Anmelden',
    log: [
      { text: 'NavigationStart /konto', kind: 'neutral' },
      { text: 'NavigationCancel (Redirect)', kind: 'neutral' },
      { text: 'NavigationStart /login?returnUrl=…', kind: 'neutral' },
      { text: 'NavigationEnd /login?returnUrl=%2Fkonto', kind: 'ok' },
    ],
    msg: 'Umgeleitet: Der Router bricht ab und startet selbst eine neue Navigation zum Login.',
  },
  empty: {
    code: 'return EMPTY; // sendet keinen Wert',
    url: '/start',
    seite: 'Start (unverändert)',
    log: [
      { text: 'NavigationStart /konto', kind: 'neutral' },
      { text: 'NavigationError: EmptyError', kind: 'bad' },
    ],
    msg: 'Fehler: Der Router braucht einen Wert. Ohne Wert gibt es EmptyError und NavigationError.',
  },
};

const RUECKGABE_OPTIONS: { value: Rueckgabe; label: string }[] = [
  { value: 'true', label: 'true' },
  { value: 'false', label: 'false' },
  { value: 'urltree', label: 'UrlTree' },
  { value: 'empty', label: 'EMPTY' },
];

export function GuardErgebnisPlayground() {
  const [r, setR] = useState<Rueckgabe>('true');
  const f = FAELLE[r];

  return (
    <div className="nggr-mini">
      <Playground
        title="Was gibt der Guard zurück?"
        task={<p>Du bist auf /start und klickst auf „Mein Konto“.</p>}
        onReset={() => setR('true')}
        controls={<Segmented label="Rückgabe" value={r} options={RUECKGABE_OPTIONS} onChange={setR} />}
        previewLabel="Modell"
        preview={
          <div className="nggr-stack">
            <pre className="nggr-code" aria-label="Rückgabe im authGuard">
              <code>{f.code}</code>
            </pre>
            <div className="nggr-urlrow">
              <p className="nggr-url">
                <span className="sr-only">Adresse im Modell: </span>
                {f.url}
              </p>
            </div>
            <p className="nggr-page">
              Seite: <strong>{f.seite}</strong>
            </p>
            <Log entries={f.log} label="Router-Events, Auswahl" />
          </div>
        }
        result={
          <p role="status" className="nggr-result">
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Nur eine Auswahl der Router-Events.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. canActivate oder canMatch am lazy Admin-Bereich                                           */
/* ------------------------------------------------------------------------------------------ */

type GuardArt = 'canActivate' | 'canMatch';

const ART_OPTIONS: { value: GuardArt; label: string }[] = [
  { value: 'canActivate', label: 'canActivate' },
  { value: 'canMatch', label: 'canMatch' },
];

function ablauf(art: GuardArt, admin: boolean): { log: LogEntry[]; chunk: boolean; url: string; msg: string } {
  const guard: LogEntry = admin
    ? { text: `${art}: true`, kind: 'ok' }
    : { text: `${art}: UrlTree /start`, kind: 'bad' };
  if (art === 'canMatch') {
    if (!admin)
      return {
        log: [{ text: 'Abgleich: Pfad admin passt', kind: 'neutral' }, guard, { text: 'Umleitung nach /start', kind: 'bad' }],
        chunk: false,
        url: '/start',
        msg: 'canMatch läuft beim Abgleich, vor loadChildren. Der Admin-Code wird gar nicht erst geladen.',
      };
    return {
      log: [
        { text: 'Abgleich: Pfad admin passt', kind: 'neutral' },
        guard,
        { text: 'loadChildren: Chunk geladen', kind: 'neutral' },
        { text: 'NavigationEnd /admin', kind: 'ok' },
      ],
      chunk: true,
      url: '/admin',
      msg: 'Erst nach dem erlaubten Abgleich lädt der Router die Kind-Routen.',
    };
  }
  return {
    log: [
      { text: 'Abgleich: Pfad admin passt', kind: 'neutral' },
      { text: 'loadChildren: Chunk geladen', kind: admin ? 'neutral' : 'bad' },
      guard,
      admin ? { text: 'NavigationEnd /admin', kind: 'ok' } : { text: 'Umleitung nach /start', kind: 'bad' },
    ],
    chunk: true,
    url: admin ? '/admin' : '/start',
    msg: admin
      ? 'Der Chunk ist geladen, der Guard erlaubt, die Admin-Seite erscheint.'
      : 'Umgeleitet, aber zu spät: Der Router hat den Admin-Code schon geladen, bevor canActivate lief.',
  };
}

export function LazyGuardPlayground() {
  const [art, setArt] = useState<GuardArt>('canActivate');
  const [admin, setAdmin] = useState(false);
  const a = ablauf(art, admin);

  return (
    <div className="nggr-mini">
      <Playground
        title="Lädt der Admin-Code?"
        task={<p>Jemand ruft /admin direkt auf. Die Kind-Routen sind lazy.</p>}
        onReset={() => {
          setArt('canActivate');
          setAdmin(false);
        }}
        controls={
          <div className="nggr-ctl">
            <Segmented label="Guard" value={art} options={ART_OPTIONS} onChange={setArt} />
            <Toggle label="Ist Admin" checked={admin} onChange={setAdmin} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nggr-stack">
            <pre className="nggr-code" aria-label="Route im Modell">
              <code>{`{ path: 'admin',\n  ${art}: [adminGuard],\n  loadChildren: () => import('./admin') }`}</code>
            </pre>
            <div className="nggr-urlrow">
              <p className="nggr-url">
                <span className="sr-only">Adresse im Modell: </span>
                {a.url}
              </p>
              <span className="nggr-chip" data-loaded={a.chunk || undefined}>
                Admin-Chunk: {a.chunk ? 'geladen' : 'nicht geladen'}
              </span>
            </div>
            <Log entries={a.log} label="Ablauf der Navigation" />
          </div>
        }
        result={
          <p role="status" className="nggr-result">
            {a.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Ohne Preloading.</>}
      />
    </div>
  );
}
