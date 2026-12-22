'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-ssr-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/ssr-grundlagen (Fahrradladen-Shop).
 * Hier läuft kein Angular und kein Server. Nachgebaut ist nur das dokumentierte Verhalten
 * der Render Modes (angular.dev/guide/ssr, geprüft Dezember 2026, Angular 22.3):
 * - RenderMode.Prerender: HTML entsteht einmal beim Build. REQUEST ist dabei null,
 *   die Seite ist für alle gleich.
 * - RenderMode.Server: HTML entsteht auf dem Server bei jeder Anfrage.
 * - RenderMode.Client: Der Server schickt nur die Hülle, der Browser rendert.
 * - getPrerenderParams erzeugt eine Datei pro Parameter-Objekt. Für andere Pfade gilt
 *   fallback: Server (Standard), Client oder None.
 */

type Ort = 'build' | 'server' | 'browser';

function Lanes({ active }: { active: Ort }) {
  const lanes: { id: Ort; label: string }[] = [
    { id: 'build', label: 'Build' },
    { id: 'server', label: 'Server' },
    { id: 'browser', label: 'Browser' },
  ];
  return (
    <ol className="ngrm-lanes" aria-label="Wo das HTML entsteht">
      {lanes.map((l) => (
        <li key={l.id} data-on={l.id === active || undefined}>
          {l.label}
          {l.id === active && <span className="ngrm-sr"> (hier entsteht das HTML)</span>}
        </li>
      ))}
    </ol>
  );
}

function Log({ lines, label }: { lines: string[]; label: string }) {
  return (
    <ol className="ngrm-log" aria-label={label}>
      {lines.length === 0 ? <li className="ngrm-empty">noch nichts</li> : lines.map((l, i) => <li key={i}>{l}</li>)}
    </ol>
  );
}

const keep5 = (list: string[], line: string) => [...list, line].slice(-5);

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer rendert die Kontoseite?                                                              */
/* ------------------------------------------------------------------------------------------ */

type Modus = 'prerender' | 'server' | 'client';
type Person = 'Anna' | 'Ben';

const ORT: Record<Modus, Ort> = { prerender: 'build', server: 'server', client: 'browser' };

const MODE_START: Record<Modus, string> = {
  prerender: 'Beim Build ist niemand angemeldet. Lade die Seite als Anna oder Ben.',
  server: 'Der Server rendert erst, wenn jemand fragt. Lade die Seite als Anna oder Ben.',
  client: 'Der Server schickt nur die Hülle. Lade die Seite als Anna oder Ben.',
};

const LOG_START: Record<Modus, string[]> = {
  prerender: ['Build: /konto → Hallo, Gast'],
  server: [],
  client: [],
};

export function RenderModePlayground() {
  const [mode, setMode] = useState<Modus>('prerender');
  const [html, setHtml] = useState<string | null>(null);
  const [log, setLog] = useState<string[]>(LOG_START.prerender);
  const [msg, setMsg] = useState(MODE_START.prerender);

  const reset = (m: Modus = mode) => {
    setMode(m);
    setHtml(null);
    setLog(LOG_START[m]);
    setMsg(MODE_START[m]);
  };

  const request = (who: Person) => {
    if (mode === 'prerender') {
      setHtml('<h1>Hallo, Gast</h1>');
      setLog((l) => keep5(l, `${who}: fertige Datei, Hallo, Gast`));
      setMsg(`${who} bekommt die Datei vom Build. Sie ist für alle gleich, der Name fehlt.`);
    } else if (mode === 'server') {
      setHtml(`<h1>Hallo, ${who}</h1>`);
      setLog((l) => keep5(l, `${who}: Server rendert → Hallo, ${who}`));
      setMsg(`Der Server rendert für ${who} neu. Das erste HTML enthält schon den Namen.`);
    } else {
      setHtml('<app-root></app-root>');
      setLog((l) => keep5(l, `${who}: Hülle, Browser rendert`));
      setMsg(`${who} sieht erst etwas, wenn das JavaScript geladen ist und der Browser rendert.`);
    }
  };

  return (
    <div className="ngrm-mini">
      <Playground
        title="Wer rendert /konto?"
        task={<p>Die Kontoseite zeigt den Namen der angemeldeten Person.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngrm-ctl">
            <Segmented
              label="Modus"
              value={mode}
              options={[
                { value: 'prerender', label: 'Prerender' },
                { value: 'server', label: 'Server' },
                { value: 'client', label: 'Client' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngrm-row">
              <button type="button" className="btn btn-ghost ngrm-btn" onClick={() => request('Anna')}>
                Anna lädt
              </button>
              <button type="button" className="btn btn-ghost ngrm-btn" onClick={() => request('Ben')}>
                Ben lädt
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrm-stack">
            <Lanes active={ORT[mode]} />
            <div className="ngrm-card">
              <p className="ngrm-head">
                <strong>Erstes HTML</strong>
              </p>
              <code className="ngrm-c">{html ?? '(noch keine Anfrage)'}</code>
            </div>
            <Log lines={log} label="Protokoll" />
          </div>
        }
        result={
          <p role="status" className="ngrm-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Fallback für nicht vorgerenderte Produkte                                                */
/* ------------------------------------------------------------------------------------------ */

type Fallback = 'server' | 'client' | 'none';

const FILES = ['1', '2', '3'];

const F_START = 'Gebaut sind die Produkte 1, 2 und 3. Frag /produkte/2 und /produkte/7 an.';

const MISS: Record<Fallback, { log: string; msg: string }> = {
  server: {
    log: '/produkte/7: Server rendert jetzt',
    msg: 'Keine Datei für 7. Fallback Server (Standard): Der Server rendert die Seite bei dieser Anfrage.',
  },
  client: {
    log: '/produkte/7: Hülle, Browser rendert',
    msg: 'Keine Datei für 7. Fallback Client: Der Server schickt die Hülle, der Browser rendert.',
  },
  none: {
    log: '/produkte/7: Angular bearbeitet nicht',
    msg: 'Keine Datei für 7. Fallback None: Angular bearbeitet die Anfrage nicht, dein Server entscheidet.',
  },
};

export function FallbackPlayground() {
  const [fb, setFb] = useState<Fallback>('server');
  const [log, setLog] = useState<string[]>([]);
  const [msg, setMsg] = useState(F_START);

  const reset = (f: Fallback = fb) => {
    setFb(f);
    setLog([]);
    setMsg(F_START);
  };

  const hit = () => {
    setLog((l) => keep5(l, '/produkte/2: fertige Datei'));
    setMsg('Für 2 gibt es eine Datei vom Build. Sie wird ohne Rendern ausgeliefert, egal welcher Fallback.');
  };

  const miss = () => {
    setLog((l) => keep5(l, MISS[fb].log));
    setMsg(MISS[fb].msg);
  };

  return (
    <div className="ngrm-mini">
      <Playground
        title="Nicht vorgerendert?"
        task={<p>getPrerenderParams liefert die IDs 1, 2 und 3.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngrm-ctl">
            <Segmented
              label="fallback"
              value={fb}
              options={[
                { value: 'server', label: 'Server' },
                { value: 'client', label: 'Client' },
                { value: 'none', label: 'None' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngrm-row">
              <button type="button" className="btn btn-ghost ngrm-btn" onClick={hit}>
                /produkte/2
              </button>
              <button type="button" className="btn btn-ghost ngrm-btn" onClick={miss}>
                /produkte/7
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngrm-stack">
            <div className="ngrm-card">
              <p className="ngrm-head">
                <strong>Build-Ausgabe</strong>
              </p>
              <ul className="ngrm-files" aria-label="Vorgerenderte Dateien">
                {FILES.map((id) => (
                  <li key={id}>
                    <code>browser/produkte/{id}/index.html</code>
                  </li>
                ))}
              </ul>
            </div>
            <Log lines={log} label="Protokoll" />
          </div>
        }
        result={
          <p role="status" className="ngrm-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
