'use client';

import { useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-hydration.css';

/*
 * Zwei kleine Modelle für angular/hydration (Artikelseite eines Stadtmagazins).
 * Hier läuft kein Angular. Nachgebaut ist nur dokumentiertes Verhalten, geprüft Dezember 2026, Angular 22.3:
 * - angular.dev/guide/hydration: Server- und Browser-DOM müssen gleich sein. Ungültiges HTML und
 *   DOM-Änderungen an Angular vorbei führen zu Mismatch-Fehlern. ngSkipHydration auf dem Host
 *   einer Komponente: Sie wird nicht abgeglichen, sondern verworfen und neu gebaut.
 * - Quelltext 22.3.x core/src/hydration/error_handling.ts: NG0500 „During hydration Angular expected …
 *   but the node was not found / found …“. Die Prüfung läuft im Entwicklungsmodus.
 * - angular.dev/guide/hydration (Event Replay) und core/src/hydration/api.ts: Inkrementelle Hydration
 *   ist seit v22 Standard und schaltet Event Replay mit ein. Frühe Klicks werden gemerkt und nach
 *   der Hydration nachgespielt. Ohne Event Replay hängt vor der Hydration kein Listener.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Übernehmen oder neu bauen                                                                */
/* ------------------------------------------------------------------------------------------ */

type Fall = 'passt' | 'divp' | 'skript';
type Status = 'ok' | 'fehler' | 'offen' | 'neu';

interface Zeile {
  erwartet: string;
  dom: string;
  status: Status;
}

const HOST: Zeile = { erwartet: '<app-artikel>', dom: '<app-artikel>', status: 'ok' };

const FAELLE: Record<Fall, Zeile[]> = {
  passt: [
    HOST,
    { erwartet: '<h1>', dom: '<h1>', status: 'ok' },
    { erwartet: '<p>', dom: '<p>', status: 'ok' },
    { erwartet: '<button>', dom: '<button>', status: 'ok' },
  ],
  divp: [
    HOST,
    { erwartet: '<h1>', dom: '<h1>', status: 'ok' },
    { erwartet: '<div> in <p>', dom: 'fehlt', status: 'fehler' },
    { erwartet: '<button>', dom: '–', status: 'offen' },
  ],
  skript: [
    HOST,
    { erwartet: '<h1>', dom: '<span>', status: 'fehler' },
    { erwartet: '<p>', dom: '–', status: 'offen' },
    { erwartet: '<button>', dom: '–', status: 'offen' },
  ],
};

const STATUS_TEXT: Record<Status, string> = {
  ok: 'übernommen',
  fehler: 'NG0500',
  offen: 'abgebrochen',
  neu: 'neu gebaut',
};

const FALL_OPTIONS: { value: Fall; label: string }[] = [
  { value: 'passt', label: 'passt' },
  { value: 'divp', label: 'div in p' },
  { value: 'skript', label: 'DOM-Skript' },
];

const TEMPLATE: Record<Fall, string> = {
  passt: '<h1>Neue Radwege</h1>\n  <p>Kurz: 3 Min.</p>',
  divp: '<h1>Neue Radwege</h1>\n  <p>Kurz: <div>3 Min.</div></p>',
  skript: '<h1>Neue Radwege</h1>\n  <p>Kurz: 3 Min.</p>',
};

function abgleichText(fall: Fall, skip: boolean): string {
  if (skip && fall === 'passt') return 'Kein Abgleich: Angular baut den Inhalt neu. Ohne Not verschenkt das den Vorteil von SSR.';
  if (skip) return 'Kein Fehler mehr, aber kein Gewinn: Angular verwirft den Inhalt von <app-artikel> und baut ihn neu.';
  if (fall === 'divp') return 'NG0500: Der Browser hat <div> aus <p> herausgezogen. Angular findet den erwarteten Knoten nicht.';
  if (fall === 'skript') return 'NG0500: Ein fremdes <span> steht, wo Angular <h1> erwartet. Diesen Knoten kennt Angular nicht.';
  return 'Alle Knoten passen. Angular übernimmt sie, baut nichts neu und hängt nur die Listener an.';
}

export function AbgleichPlayground() {
  const [fall, setFall] = useState<Fall>('passt');
  const [skip, setSkip] = useState(false);

  const zeilen = FAELLE[fall].map((z, i) => (skip && i > 0 ? { ...z, dom: 'verworfen', status: 'neu' as Status } : z));

  return (
    <div className="nghy-mini">
      <Playground
        title="Übernehmen oder neu bauen"
        task={<p>Wähle einen Fall. Passt das Server-HTML zum Template?</p>}
        onReset={() => {
          setFall('passt');
          setSkip(false);
        }}
        controls={
          <div className="nghy-ctl">
            <Segmented label="Fall" value={fall} options={FALL_OPTIONS} onChange={setFall} />
            <Toggle label="überspringen" checked={skip} onChange={setSkip} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghy-stack">
            <pre className="nghy-code">
              <code>{(skip ? '<app-artikel ngSkipHydration>' : '<app-artikel>') + '\n  ' + TEMPLATE[fall]}</code>
            </pre>
            <table className="nghy-map">
              <caption className="sr-only">Abgleich: was Angular erwartet und was im DOM steht</caption>
              <thead>
                <tr>
                  <th scope="col">erwartet</th>
                  <th scope="col">im DOM</th>
                  <th scope="col">Ergebnis</th>
                </tr>
              </thead>
              <tbody>
                {zeilen.map((z, i) => (
                  <tr key={i} data-status={z.status}>
                    <td>
                      <code>{z.erwartet}</code>
                    </td>
                    <td>
                      <code>{z.dom}</code>
                    </td>
                    <td>
                      <span className="nghy-badge" data-status={z.status}>
                        {STATUS_TEXT[z.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        }
        result={
          <p role="status" className="nghy-result">
            {abgleichText(fall, skip)}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Die Prüfung zeigt den Entwicklungsmodus.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Klick vor der Hydration                                                                  */
/* ------------------------------------------------------------------------------------------ */

type LogKind = 'info' | 'wait' | 'ok' | 'lost';

interface LogEntry {
  id: number;
  text: string;
  kind: LogKind;
}

const START_LOG: LogEntry[] = [{ id: 1, text: 'HTML sichtbar, noch nicht hydriert', kind: 'info' }];

export function EventReplayPlayground() {
  const [replay, setReplay] = useState(true);
  const [hydrated, setHydrated] = useState(false);
  const [queue, setQueue] = useState(0);
  const [lost, setLost] = useState(0);
  const [saved, setSaved] = useState(false);
  const [log, setLog] = useState<LogEntry[]>(START_LOG);
  const [seq, setSeq] = useState(1);

  const add = (entries: { text: string; kind: LogKind }[]) => {
    let n = seq;
    const next = entries.map((e) => ({ id: ++n, ...e }));
    setSeq(n);
    setLog((l) => [...l, ...next].slice(-5));
  };

  const reset = (r: boolean = replay) => {
    setReplay(r);
    setHydrated(false);
    setQueue(0);
    setLost(0);
    setSaved(false);
    setLog(START_LOG);
    setSeq(1);
  };

  const klick = () => {
    if (hydrated) {
      setSaved((s) => !s);
      add([{ text: 'click → merken()', kind: 'ok' }]);
      return;
    }
    if (replay) {
      setQueue((q) => q + 1);
      add([{ text: 'click gemerkt (Event Contract)', kind: 'wait' }]);
    } else {
      setLost((l) => l + 1);
      add([{ text: 'click: kein Listener, verloren', kind: 'lost' }]);
    }
  };

  const hydrieren = () => {
    if (hydrated) return;
    setHydrated(true);
    const entries: { text: string; kind: LogKind }[] = [{ text: 'Hydration fertig, Listener hängt', kind: 'info' }];
    let s = saved;
    for (let i = 0; i < queue; i++) {
      s = !s;
      entries.push({ text: 'click nachgespielt → merken()', kind: 'ok' });
    }
    setSaved(s);
    setQueue(0);
    add(entries);
  };

  let msg: string;
  if (!hydrated && queue > 0) msg = 'Event Replay hält den Klick fest. Nach der Hydration wird er nachgespielt.';
  else if (!hydrated && lost > 0) msg = 'Vor der Hydration hängt kein Listener. Ohne Event Replay geht der Klick verloren.';
  else if (!hydrated) msg = 'Die Seite sieht fertig aus, aber Angular hat noch keinen Listener angehängt. Klick auf Merken.';
  else if (lost > 0 && !saved) msg = 'Hydriert, aber der frühe Klick ist weg. Der Nutzer muss noch einmal klicken.';
  else msg = 'Hydriert: Der Listener hängt, Klicks wirken jetzt direkt.';

  return (
    <div className="nghy-mini">
      <Playground
        title="Klick vor der Hydration"
        task={<p>Klick auf Merken, bevor du hydrierst. Dann mit Event Replay aus.</p>}
        onReset={() => reset(true)}
        controls={
          <div className="nghy-ctl-row">
            <Toggle label="Event Replay" checked={replay} onChange={(v) => reset(v)} />
            <button type="button" className="btn btn-ghost nghy-btn" onClick={hydrieren} disabled={hydrated}>
              Hydrieren
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="nghy-stack">
            <div className="nghy-card" data-hydrated={hydrated || undefined}>
              <p className="nghy-card-title">Neue Radwege am Ring</p>
              <p className="nghy-card-row">
                <button type="button" className="nghy-merken" aria-pressed={saved} onClick={klick}>
                  {saved ? '★ Gemerkt' : '☆ Merken'}
                </button>
                <span className="nghy-chip" data-on={hydrated || undefined}>
                  {hydrated ? 'hydriert' : 'nicht hydriert'}
                </span>
                {queue > 0 && <span className="nghy-chip">gemerkt: {queue}</span>}
              </p>
            </div>
            <ol className="nghy-log" aria-label="Protokoll, letzte fünf Einträge">
              {log.map((e) => (
                <li key={e.id} data-kind={e.kind}>
                  {e.text}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="nghy-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Hydrieren steht für das Ende der Hydration.</>}
      />
    </div>
  );
}
