'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-cdk-scroll-dnd.css';

/*
 * Zwei kleine Modelle für angular/cdk-scroll-dnd (Musik-App mit Bibliothek und Playlist).
 * Hier läuft kein Angular und kein CDK. Nachgebaut ist nur das dokumentierte Grundverhalten
 * (geprüft Dezember 2026, Angular/CDK 22.3):
 * - Virtual Scroll (cdk/scrolling): Der Viewport rendert nur sichtbare Zeilen plus Puffer, ein
 *   Spacer hat die Höhe der ganzen Liste (Anzahl × itemSize). Vereinfacht: Der Puffer ist hier
 *   immer maxBufferPx (Standard 200 px) je Seite.
 * - Drag and Drop (angular.dev/guide/drag-drop): Die Directives ändern die Daten nicht. Beim
 *   Loslassen setzt das CDK das Element an seine alte DOM-Stelle zurück und meldet
 *   cdkDropListDropped mit previousIndex und currentIndex. Erst der Handler ändert das Array.
 */

const fmt = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

/* ------------------------------------------------------------------------------------------ */
/* 1. Was steht im DOM?                                                                        */
/* ------------------------------------------------------------------------------------------ */

const TOTAL = 20000;
const ITEM = 48; // itemSize in px
const VIEW = 480; // Höhe des Viewports in px
const VISIBLE = VIEW / ITEM; // 10 Zeilen
const BUF = Math.ceil(200 / ITEM); // maxBufferPx 200 → 5 Zeilen je Seite
const STEP = 100;
const LAST_TOP = TOTAL - VISIBLE;

type Render = 'for' | 'virtual';

function rangeText(from: number, to: number) {
  // from/to sind Indizes (ab 0), angezeigt werden Song-Nummern ab 1
  if (to <= from) return '–';
  return `#${fmt(from + 1)}–#${fmt(to)} (${fmt(to - from)})`;
}

export function VirtualScrollPlayground() {
  const [mode, setMode] = useState<Render>('for');
  const [top, setTop] = useState(0);

  const start = mode === 'virtual' ? Math.max(0, top - BUF) : 0;
  const end = mode === 'virtual' ? Math.min(TOTAL, top + VISIBLE + BUF) : TOTAL;
  const inDom = end - start;
  const pct = (i: number) => `${(i / TOTAL) * 100}%`;

  const status =
    mode === 'for'
      ? `@for rendert alle ${fmt(TOTAL)} Songs. Sichtbar sind nur 10, der Rest steht trotzdem im DOM.`
      : `Im DOM stehen nur ${inDom} Zeilen: 10 sichtbare plus Puffer. Beim Scrollen tauscht der Viewport sie aus.`;

  return (
    <div className="ngsd-mini">
      <Playground
        title="Was steht im DOM?"
        task={<p>Die Bibliothek hat 20.000 Songs, 10 passen in den Viewport.</p>}
        onReset={() => {
          setMode('for');
          setTop(0);
        }}
        controls={
          <div className="ngsd-ctl">
            <Segmented
              label="Rendern"
              value={mode}
              options={[
                { value: 'for', label: '@for' },
                { value: 'virtual', label: 'virtuell' },
              ]}
              onChange={(v) => setMode(v)}
            />
            <div className="ngsd-row">
              <button
                type="button"
                className="btn btn-ghost ngsd-btn"
                onClick={() => setTop((t) => Math.min(LAST_TOP, t + STEP))}
                disabled={top >= LAST_TOP}
              >
                100 Zeilen runter
              </button>
              <button type="button" className="btn btn-ghost ngsd-btn" onClick={() => setTop(LAST_TOP)} disabled={top >= LAST_TOP}>
                Ans Ende
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsd-stack">
            <div className="ngsd-bar" aria-hidden="true">
              <span className="ngsd-bar-dom" style={{ left: pct(start), width: pct(inDom) }} />
              <span className="ngsd-bar-view" style={{ left: pct(top), width: pct(VISIBLE) }} />
            </div>
            <p className="ngsd-legend">
              <span className="ngsd-key ngsd-key-dom" /> im DOM <span className="ngsd-key ngsd-key-view" /> sichtbar
            </p>
            <dl className="ngsd-ranges">
              <div>
                <dt>{mode === 'virtual' ? 'Puffer oben' : 'davor'}</dt>
                <dd>{rangeText(start, top)}</dd>
              </div>
              <div data-visible>
                <dt>sichtbar</dt>
                <dd>{rangeText(top, top + VISIBLE)}</dd>
              </div>
              <div>
                <dt>{mode === 'virtual' ? 'Puffer unten' : 'danach'}</dt>
                <dd>{rangeText(top + VISIBLE, end)}</dd>
              </div>
            </dl>
            <dl className="ngsd-vals">
              <div>
                <dt>Zeilen im DOM</dt>
                <dd>{fmt(inDom)}</dd>
              </div>
              <div>
                <dt>Spacer</dt>
                <dd>{mode === 'virtual' ? `${fmt(TOTAL * ITEM)} px` : 'keiner'}</dd>
              </div>
              <div>
                <dt>Versatz</dt>
                <dd>{mode === 'virtual' ? `${fmt(start * ITEM)} px` : '–'}</dd>
              </div>
            </dl>
          </div>
        }
        result={
          <p role="status" className="ngsd-result">
            {status}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. itemSize 48, Puffer je Seite 200 px.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wer ändert die Reihenfolge?                                                              */
/* ------------------------------------------------------------------------------------------ */

const START_LIST = ['Intro', 'Sommer', 'Regen', 'Finale'];

type Handler = 'none' | 'update';

interface Drop {
  from: number;
  to: number;
}

function moved(list: string[], { from, to }: Drop) {
  const next = [...list];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

const D_START = 'Zieh einen Song an einen neuen Platz (vorgegebene Züge).';

export function DropHandlerPlayground() {
  const [mode, setMode] = useState<Handler>('none');
  const [list, setList] = useState<string[]>(START_LIST);
  const [log, setLog] = useState<string[]>([]);
  const [hit, setHit] = useState<string | null>(null);
  const [msg, setMsg] = useState(D_START);

  const reset = (m: Handler = mode) => {
    setMode(m);
    setList(START_LIST);
    setLog([]);
    setHit(null);
    setMsg(D_START);
  };

  const drop = (d: Drop) => {
    const song = list[d.from];
    const lines = [`dropped: previousIndex ${d.from}, currentIndex ${d.to}`];
    setHit(song);
    if (mode === 'none') {
      lines.push('CDK: Element zurück an alte Stelle', 'Daten gleich: alte Reihenfolge');
      setMsg(`„${song}“ springt zurück. Das CDK hat nur gemeldet, das Array hat niemand geändert.`);
    } else {
      const next = moved(list, d);
      setList(next);
      lines.push(`move(${d.from}, ${d.to}): neues Array`, 'Signal meldet: neu gerendert');
      setMsg(`„${song}“ steht jetzt auf Platz ${d.to + 1}. Der Handler hat das Array ersetzt, Angular rendert neu.`);
    }
    setLog(lines);
  };

  return (
    <div className="ngsd-mini">
      <Playground
        title="Wer sortiert die Daten?"
        task={<p>Der Drop-Handler ist leer oder ruft move() auf.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngsd-ctl">
            <Segmented
              label="drop()"
              value={mode}
              options={[
                { value: 'none', label: 'ohne Update' },
                { value: 'update', label: 'mit Update' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngsd-row">
              <button type="button" className="btn btn-ghost ngsd-btn" onClick={() => drop({ from: 0, to: 2 })}>
                Platz 1 → 3
              </button>
              <button type="button" className="btn btn-ghost ngsd-btn" onClick={() => drop({ from: 3, to: 0 })}>
                Platz 4 → 1
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsd-stack">
            <ol className="ngsd-list" aria-label="Playlist">
              {list.map((s) => (
                <li key={s} data-hit={s === hit || undefined}>
                  <span className="ngsd-grip" aria-hidden="true">
                    ⠿
                  </span>
                  {s}
                </li>
              ))}
            </ol>
            <code className="ngsd-data">playlist() = [{list.map((s) => `'${s}'`).join(', ')}]</code>
            <ol className="ngsd-log" aria-label="Ablauf beim Loslassen">
              {log.length === 0 ? <li className="ngsd-log-empty">noch kein Drop</li> : log.map((l) => <li key={l}>{l}</li>)}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngsd-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Gezogen wird per Knopf, nicht mit der Maus.</>}
      />
    </div>
  );
}
