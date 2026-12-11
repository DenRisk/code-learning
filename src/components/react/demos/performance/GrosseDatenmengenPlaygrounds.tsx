'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/grosse-datenmengen.css';

/*
 * Drei kleine Playgrounds für performance/grosse-datenmengen.
 * 1. Rendern und messen: N Zeilen per DOM-API in eine Scroll-Box, alle oder nur das Fenster.
 *    Zeit mit performance.now() bis nach dem erzwungenen Layout, Elemente per getElementsByTagName.
 *    Nur auf Klick, höchstens 10.000 Zeilen.
 * 2. Das Fenster über der Liste: echte virtuelle Liste mit 10.000 Einträgen, Zähler aus dem DOM.
 * 3. Offset oder Cursor: reine Rechnung (vereinfachtes Modell).
 */

const fmt = (n: number) => n.toLocaleString('de-DE');
const fmtMs = (n: number) => `${n.toLocaleString('de-DE', { maximumFractionDigits: n < 10 ? 1 : 0 })} ms`;

function Mini({ children }: { children: ReactNode }) {
  return <div className="gdm-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Rendern und messen                                                                      */
/* ------------------------------------------------------------------------------------------ */

type CountOpt = '100' | '1000' | '10000';
type Kind = 'all' | 'virtual';

interface Measure {
  id: number;
  n: number;
  kind: Kind;
  ms: number;
  elements: number;
}

const ROW_H = 24;
const BOX_H = 120;
const OVERSCAN = 3;

/** Eine Zeile aus drei Elementen: div, zwei span */
function makeRow(i: number, top?: number) {
  const row = document.createElement('div');
  row.className = 'gdm-r';
  if (top !== undefined) {
    row.style.position = 'absolute';
    row.style.insetInline = '0';
    row.style.top = `${top}px`;
  }
  const num = document.createElement('span');
  num.textContent = `#${i + 1}`;
  const text = document.createElement('span');
  text.textContent = `Bestellung ${i + 1}`;
  row.append(num, text);
  return row;
}

/** Zeichnet nur die sichtbaren Zeilen plus Vorrat in den Platzhalter */
function paintWindow(spacer: HTMLElement, n: number, scrollTop: number) {
  const first = Math.max(0, Math.floor(scrollTop / ROW_H) - OVERSCAN);
  const last = Math.min(n - 1, Math.ceil((scrollTop + BOX_H) / ROW_H) - 1 + OVERSCAN);
  const frag = document.createDocumentFragment();
  for (let i = first; i <= last; i++) frag.append(makeRow(i, i * ROW_H));
  spacer.replaceChildren(frag);
}

export function RenderCostPlayground() {
  const [count, setCount] = useState<CountOpt>('1000');
  const [runs, setRuns] = useState<Measure[]>([]);
  const boxRef = useRef<HTMLDivElement>(null);
  const idRef = useRef(0);

  const clearBox = () => {
    const box = boxRef.current;
    if (!box) return;
    box.onscroll = null;
    box.replaceChildren();
    box.scrollTop = 0;
  };

  // Beim Verlassen der Seite die Zeilen wieder freigeben
  useEffect(() => clearBox, []);

  const run = (kind: Kind) => {
    const box = boxRef.current;
    if (!box) return;
    clearBox();
    const n = Number(count);

    const t0 = performance.now();
    if (kind === 'all') {
      const frag = document.createDocumentFragment();
      for (let i = 0; i < n; i++) frag.append(makeRow(i));
      box.append(frag);
    } else {
      const spacer = document.createElement('div');
      spacer.className = 'gdm-spacer';
      spacer.style.height = `${n * ROW_H}px`;
      paintWindow(spacer, n, 0);
      box.append(spacer);
      box.onscroll = () => paintWindow(spacer, n, box.scrollTop);
    }
    // scrollHeight lesen zwingt den Browser, Style und Layout sofort zu berechnen
    void box.scrollHeight;
    const ms = performance.now() - t0;

    const elements = box.getElementsByTagName('*').length;
    idRef.current += 1;
    setRuns((r) => [{ id: idRef.current, n, kind, ms, elements }, ...r].slice(0, 3));
  };

  const latest = runs[0];

  return (
    <Mini>
      <Playground
        title="Wie teuer sind viele Zeilen?"
        task={<p>Anzahl wählen, Button klicken, ruhig zweimal.</p>}
        onReset={() => {
          clearBox();
          setCount('1000');
          setRuns([]);
        }}
        controls={
          <>
            <Segmented
              label="Zeilen"
              value={count}
              options={[
                { value: '100', label: '100' },
                { value: '1000', label: '1.000' },
                { value: '10000', label: '10.000' },
              ]}
              onChange={setCount}
            />
            <div className="gdm-runs">
              <button type="button" className="btn btn-primary gdm-run" onClick={() => run('all')}>
                Alle rendern
              </button>
              <button type="button" className="btn btn-primary gdm-run" onClick={() => run('virtual')}>
                Nur sichtbare
              </button>
            </div>
          </>
        }
        preview={
          <div
            ref={boxRef}
            className="gdm-box"
            style={{ height: BOX_H }}
            tabIndex={0}
            role="region"
            aria-label="Liste der gemessenen Zeilen"
          />
        }
        result={
          <>
            {runs.length === 0 ? (
              <p>Noch nichts gemessen.</p>
            ) : (
              <table className="gdm-table">
                <caption className="gdm-sr">Letzte Messungen, auf diesem Gerät</caption>
                <thead>
                  <tr>
                    <th scope="col">Zeilen</th>
                    <th scope="col">Art</th>
                    <th scope="col">Zeit</th>
                    <th scope="col">Elemente</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => (
                    <tr key={r.id} data-latest={r === latest ? '' : undefined}>
                      <td>{fmt(r.n)}</td>
                      <td>{r.kind === 'all' ? 'alle' : 'sichtbar'}</td>
                      <td>{fmtMs(r.ms)}</td>
                      <td>{fmt(r.elements)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <p className="gdm-sr" aria-live="polite">
              {latest ? `${fmt(latest.n)} Zeilen, ${latest.kind === 'all' ? 'alle' : 'nur sichtbare'}: ${fmtMs(latest.ms)}, ${fmt(latest.elements)} Elemente` : ''}
            </p>
          </>
        }
        note={<>Auf diesem Gerät gemessen: DOM bauen, Style, Layout (ohne Malen).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Das Fenster über der Liste                                                              */
/* ------------------------------------------------------------------------------------------ */

const V_N = 10000;
const V_RH = 28;
const V_VIEW = 168; // 6 Zeilen
const MAP_CELLS = 30;

export function VirtualWindowPlayground() {
  const [overscan, setOverscan] = useState(3);
  const [scrollTop, setScrollTop] = useState(0);
  const [domRows, setDomRows] = useState(0);
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);

  const firstVisible = Math.min(V_N - 1, Math.floor(scrollTop / V_RH));
  const lastVisible = Math.min(V_N - 1, Math.ceil((scrollTop + V_VIEW) / V_RH) - 1);
  const start = Math.max(0, firstVisible - overscan);
  const end = Math.min(V_N - 1, lastVisible + overscan);

  const indexes: number[] = [];
  for (let i = start; i <= end; i++) indexes.push(i);

  // Echte Zahl aus dem DOM, nicht aus der Rechnung
  useEffect(() => {
    setDomRows(listRef.current?.children.length ?? 0);
  }, [start, end]);

  const jump = (row: number) => {
    const box = boxRef.current;
    if (!box) return;
    box.scrollTop = row * V_RH;
    setScrollTop(box.scrollTop);
  };

  const mapStart = Math.max(0, Math.min(V_N - MAP_CELLS, start - 8));
  const cells: { i: number; state: 'vis' | 'over' | 'none' }[] = [];
  for (let i = mapStart; i < mapStart + MAP_CELLS; i++) {
    const state = i >= firstVisible && i <= lastVisible ? 'vis' : i >= start && i <= end ? 'over' : 'none';
    cells.push({ i, state });
  }

  return (
    <Mini>
      <Playground
        title="Das Fenster über der Liste"
        task={<p>Scroll oder spring. Welche Zeilen sind gerade im DOM?</p>}
        onReset={() => {
          setOverscan(3);
          jump(0);
        }}
        controls={
          <>
            <Slider label="Vorrat (Overscan) je Seite" value={overscan} min={0} max={10} onChange={setOverscan} />
            <div className="gdm-jumps" role="group" aria-label="Springen">
              <span className="gdm-jumps-label" aria-hidden="true">
                Springen:
              </span>
              <button type="button" className="btn btn-ghost gdm-jump" onClick={() => jump(0)}>
                Anfang
              </button>
              <button type="button" className="btn btn-ghost gdm-jump" onClick={() => jump(4999)}>
                Mitte
              </button>
              <button type="button" className="btn btn-ghost gdm-jump" onClick={() => jump(V_N)}>
                Ende
              </button>
            </div>
          </>
        }
        preview={
          <div className="gdm-vwrap">
            <div
              ref={boxRef}
              className="gdm-vbox"
              style={{ height: V_VIEW }}
              tabIndex={0}
              role="region"
              aria-label="Virtuelle Liste mit 10.000 Zeilen"
              onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}
            >
              <ul ref={listRef} className="gdm-vlist" style={{ height: V_N * V_RH }}>
                {indexes.map((i) => (
                  <li
                    key={i}
                    className="gdm-vrow"
                    data-over={i < firstVisible || i > lastVisible ? '' : undefined}
                    style={{ top: i * V_RH, height: V_RH }}
                    aria-setsize={V_N}
                    aria-posinset={i + 1}
                  >
                    Zeile {fmt(i + 1)}
                  </li>
                ))}
              </ul>
            </div>
            <div className="gdm-map" aria-hidden="true">
              <div className="gdm-cells">
                {cells.map((c) => (
                  <span key={c.i} className="gdm-cell" data-state={c.state} />
                ))}
              </div>
              <div className="gdm-map-labels">
                <span>{fmt(mapStart + 1)}</span>
                <span>{fmt(mapStart + MAP_CELLS)}</span>
              </div>
            </div>
            <p className="gdm-legend">
              <span className="gdm-key" data-state="vis" aria-hidden="true" /> sichtbar{' '}
              <span className="gdm-key" data-state="over" aria-hidden="true" /> Vorrat im DOM{' '}
              <span className="gdm-key" data-state="none" aria-hidden="true" /> nur Daten
            </p>
          </div>
        }
        result={
          <>
            <p>
              <strong>{fmt(domRows)}</strong> von {fmt(V_N)} Zeilen im DOM.
            </p>
          </>
        }
        note={<>Zahl aus dem DOM gelesen. Karte: 30 Einträge ums Fenster.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Offset oder Cursor                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Method = 'offset' | 'cursor';
type Change = 'none' | 'add' | 'del';

const PAGE = 4;
// Neueste zuerst: #10 ist der neueste Beitrag
const START = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
const PAGE1 = START.slice(0, PAGE);
const LAST_SEEN = PAGE1[PAGE1.length - 1];

function serverList(change: Change) {
  if (change === 'add') return [11, ...START];
  if (change === 'del') return START.filter((id) => id !== 9);
  return START;
}

/** Seite 2 nach Offset oder Cursor, dazu Doppel und übersprungene Einträge */
function page2(method: Method, list: number[]) {
  const items = method === 'offset' ? list.slice(PAGE, PAGE * 2) : list.filter((id) => id < LAST_SEEN).slice(0, PAGE);
  const dupes = items.filter((id) => PAGE1.includes(id));
  const seen = new Set([...PAGE1, ...items]);
  const lowest = Math.min(...items);
  const skipped = list.filter((id) => id <= START[0] && id >= lowest && !seen.has(id));
  return { items, dupes, skipped };
}

function Chips({ ids, mark }: { ids: number[]; mark: (id: number) => { kind?: string; tag?: string } }) {
  return (
    <ul className="gdm-chips">
      {ids.map((id) => {
        const { kind, tag } = mark(id);
        return (
          <li key={id} className="gdm-chip" data-kind={kind}>
            #{id}
            {tag && <span className="gdm-tag"> {tag}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function verdict(name: string, p: ReturnType<typeof page2>) {
  if (p.dupes.length) return `${name}: ${p.dupes.map((id) => `#${id}`).join(', ')} doppelt.`;
  if (p.skipped.length) return `${name}: ${p.skipped.map((id) => `#${id}`).join(', ')} übersprungen.`;
  return `${name}: passt.`;
}

export function PaginationModelPlayground() {
  const [change, setChange] = useState<Change>('add');
  const list = serverList(change);
  const off = page2('offset', list);
  const cur = page2('cursor', list);

  return (
    <Mini>
      <Playground
        title="Offset oder Cursor?"
        task={<p>Du hast Seite 1 gesehen, dann ändert sich die Liste. Was liefert Seite 2? Gerechnet.</p>}
        onReset={() => setChange('add')}
        controls={
          <Segmented
            label="Zwischendurch"
            value={change}
            options={[
              { value: 'none', label: 'nichts' },
              { value: 'add', label: '1 neu' },
              { value: 'del', label: '1 gelöscht' },
            ]}
            onChange={setChange}
          />
        }
        preview={
          <div className="gdm-pbox">
            <div className="gdm-prow">
              <span className="gdm-plabel">Server jetzt</span>
              <Chips ids={list} mark={(id) => (id === 11 ? { kind: 'new', tag: 'neu' } : {})} />
            </div>
            <div className="gdm-prow">
              <span className="gdm-plabel">Seite 1</span>
              <Chips ids={PAGE1} mark={(id) => (change === 'del' && id === 9 ? { kind: 'gone', tag: 'gelöscht' } : {})} />
            </div>
            <div className="gdm-prow">
              <span className="gdm-plabel">
                Offset{' '}<code>offset={PAGE}</code>
              </span>
              <Chips ids={off.items} mark={(id) => (off.dupes.includes(id) ? { kind: 'dupe', tag: 'doppelt' } : { kind: 'pick' })} />
            </div>
            <div className="gdm-prow">
              <span className="gdm-plabel">
                Cursor{' '}<code>after={LAST_SEEN}</code>
              </span>
              <Chips ids={cur.items} mark={(id) => (cur.dupes.includes(id) ? { kind: 'dupe', tag: 'doppelt' } : { kind: 'pick' })} />
            </div>
          </div>
        }
        result={
          <p>
            <strong>{verdict('Offset', off)}</strong> <strong>{verdict('Cursor', cur)}</strong>{' '}
            {change === 'none' && 'Ohne Änderung sind beide gleich.'}
            {change === 'add' && 'Alles rutscht eins nach hinten.'}
            {change === 'del' && 'Alles rutscht eins nach vorn.'}
          </p>
        }
        note={<>Vereinfachtes Modell: 10 Beiträge, neueste zuerst, 4 pro Seite, eindeutige id.</>}
      />
    </Mini>
  );
}
