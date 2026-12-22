'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-defer-views.css';

/*
 * Zwei kleine Modelle für angular/defer-views (Produktseite eines Shops).
 * Hier läuft kein Angular. Nachgebaut ist nur das dokumentierte Verhalten aus
 * angular.dev/guide/templates/defer (geprüft Dezember 2026, Angular 22.3):
 * - on interaction feuert bei click oder keydown, on hover bei mouseover oder focusin.
 * - prefetch lädt den Code beim eigenen Auslöser, gezeigt wird erst beim Haupt-Auslöser.
 * - @loading ersetzt den Platzhalter, solange geladen wird. Mit after wartet Angular,
 *   bevor @loading erscheint. Ist der Code vorher da, erscheint @loading gar nicht.
 * Die Ladezeiten sind erfunden.
 */

const LOAD_MS = 1500;

/* ------------------------------------------------------------------------------------------ */
/* 1. on interaction mit und ohne prefetch on hover                                           */
/* ------------------------------------------------------------------------------------------ */

type Prefetch = 'ohne' | 'hover';
type Chunk = 'fehlt' | 'lädt' | 'da';
type View = 'placeholder' | 'loading' | 'content';

const P_CODE: Record<Prefetch, string> = {
  ohne: '@defer (on interaction) {',
  hover: '@defer (on interaction;\n        prefetch on hover) {',
};

const VIEW_LABEL: Record<View, string> = {
  placeholder: '@placeholder: Button',
  loading: '@loading: Lädt …',
  content: 'Inhalt: Größentabelle',
};

function resultText(view: View, mode: Prefetch, wait: string | null): string {
  if (view === 'loading') return 'Der Chunk lädt. @loading ersetzt so lange den Platzhalter.';
  if (view === 'content' && wait === '0 s') return 'Der Code kam schon beim Zeigen. Beim Klick ist die Tabelle sofort da.';
  if (view === 'content' && mode === 'hover') return 'Der Prefetch lief schon. Der Klick wartet nur noch den Rest.';
  if (view === 'content') return 'Ohne Prefetch beginnt das Laden erst beim Klick. Der Nutzer wartet.';
  return 'Zeigen steht für mouseover oder focusin, Klicken für click oder keydown.';
}

export function PrefetchPlayground() {
  const [mode, setMode] = useState<Prefetch>('ohne');
  const [chunk, setChunk] = useState<Chunk>('fehlt');
  const [view, setView] = useState<View>('placeholder');
  const [log, setLog] = useState<string[]>(['Zeig auf den Button oder klick.']);
  const [wait, setWait] = useState<string | null>(null);

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const loadStart = useRef(0);
  const clickAt = useRef<number | null>(null);
  const chunkRef = useRef<Chunk>('fehlt');

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const add = (line: string) => setLog((l) => [...l, line].slice(-3));

  const setChunkBoth = (c: Chunk) => {
    chunkRef.current = c;
    setChunk(c);
  };

  const reset = (m: Prefetch = mode) => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    clickAt.current = null;
    setMode(m);
    setChunkBoth('fehlt');
    setView('placeholder');
    setWait(null);
    setLog(['Zeig auf den Button oder klick.']);
  };

  const startLoad = () => {
    setChunkBoth('lädt');
    loadStart.current = Date.now();
    timer.current = setTimeout(() => {
      timer.current = null;
      setChunkBoth('da');
      add('Chunk geladen (1,5 s)');
      if (clickAt.current !== null) {
        const ms = Date.now() - clickAt.current;
        setView('content');
        setWait(`${(ms / 1000).toFixed(1).replace('.', ',')} s`);
        add('Inhalt ersetzt @loading');
      }
    }, LOAD_MS);
  };

  const hover = () => {
    if (view === 'content') {
      add('Block ist schon fertig');
      return;
    }
    if (mode === 'ohne') {
      add('hover: kein Auslöser hier');
      return;
    }
    if (chunkRef.current !== 'fehlt') {
      add('hover: Chunk lädt schon');
      return;
    }
    add('hover: Prefetch startet');
    startLoad();
  };

  const click = () => {
    if (view === 'content') {
      add('Block ist schon fertig');
      return;
    }
    if (clickAt.current !== null) {
      add('Klick: Auslöser feuert nur einmal');
      return;
    }
    clickAt.current = Date.now();
    if (chunkRef.current === 'da') {
      setView('content');
      setWait('0 s');
      add('Klick: Chunk da, Inhalt sofort');
      return;
    }
    setView('loading');
    if (chunkRef.current === 'lädt') {
      add('Klick: Chunk lädt schon');
      return;
    }
    add('Klick: Laden startet');
    startLoad();
  };

  return (
    <div className="ngdv-mini">
      <Playground
        title="Prefetch: laden, bevor geklickt wird"
        task={<p>Die Größentabelle lädt erst beim Klick. Zeig erst darauf, dann klick.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngdv-ctl">
            <Segmented
              label="Prefetch"
              value={mode}
              options={[
                { value: 'ohne', label: 'ohne' },
                { value: 'hover', label: 'on hover' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngdv-row">
              <button type="button" className="btn btn-ghost ngdv-btn" onClick={hover}>
                Zeigen
              </button>
              <button type="button" className="btn btn-ghost ngdv-btn" onClick={click}>
                Klicken
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdv-stack">
            <pre className="ngdv-code">
              <code>{P_CODE[mode]}</code>
            </pre>
            <dl className="ngdv-state">
              <div>
                <dt>Chunk</dt>
                <dd data-s={chunk}>{chunk}</dd>
              </div>
              <div>
                <dt>Anzeige</dt>
                <dd data-s={view}>{VIEW_LABEL[view]}</dd>
              </div>
              <div>
                <dt>Warten nach Klick</dt>
                <dd>{wait ?? '–'}</dd>
              </div>
            </dl>
            <ol className="ngdv-log" aria-label="Ereignisse">
              {log.map((l, i) => (
                <li key={`${i}-${l}`}>{l}</li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngdv-result">
            {resultText(view, mode, wait)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Ladezeit erfunden.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. @loading mit und ohne after                                                              */
/* ------------------------------------------------------------------------------------------ */

type Netz = 'schnell' | 'langsam';
type Phase = { kind: View; from: number; to: number };

const NET_MS: Record<Netz, number> = { schnell: 50, langsam: 2000 };
const WINDOW: Record<Netz, number> = { schnell: 300, langsam: 2500 };
const AFTER = 100;

function phases(net: Netz, after: boolean): Phase[] {
  const done = NET_MS[net];
  const end = WINDOW[net];
  if (!after) {
    return [
      { kind: 'loading', from: 0, to: done },
      { kind: 'content', from: done, to: end },
    ];
  }
  if (done <= AFTER) {
    return [
      { kind: 'placeholder', from: 0, to: done },
      { kind: 'content', from: done, to: end },
    ];
  }
  return [
    { kind: 'placeholder', from: 0, to: AFTER },
    { kind: 'loading', from: AFTER, to: done },
    { kind: 'content', from: done, to: end },
  ];
}

const PHASE_LABEL: Record<View, string> = {
  placeholder: '@placeholder',
  loading: '@loading',
  content: 'Inhalt',
};

const fmt = (ms: number) => (ms >= 1000 ? `${(ms / 1000).toString().replace('.', ',')} s` : `${ms} ms`);

function verdict(net: Netz, after: boolean): string {
  if (net === 'schnell' && !after) return 'Der Spinner blitzt 50 ms auf und verschwindet. Das wirkt wie Flackern.';
  if (net === 'schnell') return 'Der Code ist vor 100 ms da. @loading erscheint gar nicht, kein Flackern.';
  if (!after) return 'Der Spinner erscheint sofort und steht 2 s. Das ist bei langsamen Netzen richtig.';
  return 'Erst nach 100 ms ersetzt @loading den Platzhalter. Bei 2 s Laden fällt das kaum auf.';
}

export function LoadingAfterPlayground() {
  const [net, setNet] = useState<Netz>('schnell');
  const [after, setAfter] = useState(false);
  const list = phases(net, after);
  const total = WINDOW[net];

  return (
    <div className="ngdv-mini">
      <Playground
        title="@loading: sofort oder mit after?"
        task={<p>Was sieht der Nutzer nach dem Auslöser? Zeit 0 ist der Auslöser.</p>}
        onReset={() => {
          setNet('schnell');
          setAfter(false);
        }}
        controls={
          <div className="ngdv-ctl">
            <Segmented
              label="Netz"
              value={net}
              options={[
                { value: 'schnell', label: '50 ms' },
                { value: 'langsam', label: '2 s' },
              ]}
              onChange={setNet}
            />
            <Toggle label="after 100ms" checked={after} onChange={setAfter} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdv-stack">
            <pre className="ngdv-code">
              <code>{after ? '} @loading (after 100ms) {' : '} @loading {'}</code>
            </pre>
            <div className="ngdv-bar" aria-hidden="true">
              {list.map((p) => (
                <span
                  key={p.kind}
                  data-k={p.kind}
                  style={{ flexGrow: Math.max(p.to - p.from, total * 0.02) }}
                />
              ))}
            </div>
            <ul className="ngdv-phases" aria-label="Was der Nutzer sieht">
              {list.map((p) => (
                <li key={p.kind}>
                  <span className="ngdv-dot" data-k={p.kind} aria-hidden="true" />
                  <span className="ngdv-t">
                    {p.kind === 'content' ? `ab ${fmt(p.from)}` : `${fmt(p.from)} bis ${fmt(p.to)}`}
                  </span>
                  <span>{PHASE_LABEL[p.kind]}</span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p role="status" className="ngdv-result">
            {verdict(net, after)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Ladezeiten erfunden.</>}
      />
    </div>
  );
}
