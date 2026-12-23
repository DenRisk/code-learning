'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type RefObject } from 'react';
import { VariantSwitch, type Variant } from '@/components/playground/MiniGoodBad';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground } from '@/components/playground/Playground';
import { Segmented } from '@/components/playground/controls';
import { DemoKeys } from '@/components/playground/DemoKeys';
import '../../../../styles/demos/tabellen-grids.css';

/*
 * Demos für accessibility/tabellen-grids. Messwerte liest die Seite aus dem echten DOM
 * (Attribute, tabIndex, document.activeElement, getComputedStyle, scrollWidth).
 * Die Rollen-Prüfung im dritten Playground ist vereinfacht und als solche beschriftet.
 * Kein Fokus wird festgehalten: Tab und Shift + Tab führen immer aus den Demos hinaus.
 */

/** Ruft measure() nach jeder DOM-Änderung, jedem Fokuswechsel und jedem Scrollen im Bereich auf */
function useLiveMeasure(getEl: () => HTMLElement | null, measure: () => void, deps: unknown[]) {
  useEffect(() => {
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();
    const el = getEl();
    const mo = new MutationObserver(later);
    if (el) mo.observe(el, { subtree: true, childList: true, attributes: true, characterData: true });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    el?.addEventListener('scroll', later, true);
    window.addEventListener('resize', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
      el?.removeEventListener('scroll', later, true);
      window.removeEventListener('resize', later);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

/* ================================================================ 1. Sortierbare Tabelle */

const PRODUCTS = [
  { name: 'Kabel', price: 9.9, rating: 4.1 },
  { name: 'Akku', price: 24.5, rating: 4.6 },
  { name: 'Maus', price: 19, rating: 3.8 },
  { name: 'Lampe', price: 32, rating: 4.3 },
];
type SortKey = 'name' | 'price' | 'rating';
type Dir = 'ascending' | 'descending';
const COLS: { key: SortKey; label: string }[] = [
  { key: 'name', label: 'Produkt' },
  { key: 'price', label: 'Preis' },
  { key: 'rating', label: 'Bewertung' },
];
const euro = (n: number) => `${n.toFixed(2).replace('.', ',')} €`;
const stars = (n: number) => n.toFixed(1).replace('.', ',');

function sorted(key: SortKey, dir: Dir) {
  const list = [...PRODUCTS].sort((a, b) =>
    key === 'name' ? a.name.localeCompare(b.name, 'de') : a[key] - b[key],
  );
  return dir === 'ascending' ? list : list.reverse();
}

function useSort() {
  const [key, setKey] = useState<SortKey>('name');
  const [dir, setDir] = useState<Dir>('ascending');
  const [msg, setMsg] = useState('');
  const sortBy = (k: SortKey) => {
    // Gleiche Spalte: Richtung umdrehen. Neue Spalte: aufsteigend beginnen.
    const nextDir: Dir = k === key && dir === 'ascending' ? 'descending' : 'ascending';
    setKey(k);
    setDir(nextDir);
    const label = COLS.find((c) => c.key === k)?.label ?? '';
    setMsg(`Sortiert nach ${label}, ${nextDir === 'ascending' ? 'aufsteigend' : 'absteigend'}.`);
  };
  return { key, dir, msg, sortBy, rows: sorted(key, dir) };
}

function BadSortTable() {
  const { key, dir, sortBy, rows } = useSort();
  return (
    <table className="tg-table tg-sort">
      <thead>
        <tr>
          {COLS.map((c) => (
            // Absichtlich schlecht: Klick auf th, nicht fokussierbar, Richtung nur als Bild und Farbe
            <th key={c.key} className={`tg-bad-th ${c.key === key ? 'is-sorted' : ''}`} onClick={() => sortBy(c.key)}>
              {c.label}
              {c.key === key && (
                <svg className="tg-bad-arrow" viewBox="0 0 10 10" width="10" height="10" data-dir={dir}>
                  <path d="M5 2 9 8H1z" fill="currentColor" />
                </svg>
              )}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.name}>
            <td>{r.name}</td>
            <td>{euro(r.price)}</td>
            <td>{stars(r.rating)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function GoodSortTable() {
  const { key, dir, msg, sortBy, rows } = useSort();
  return (
    <>
      <table className="tg-table tg-sort">
        <caption>
          Produkte
          <span className="sr-only">, Spaltenköpfe mit Button sortieren die Tabelle</span>
        </caption>
        <thead>
          <tr>
            {COLS.map((c) => (
              <th key={c.key} scope="col" aria-sort={c.key === key ? dir : undefined}>
                <button type="button" className="tg-sort-btn" onClick={() => sortBy(c.key)}>
                  {c.label}
                  {/* Pfeil nur fürs Auge, die Richtung steckt in aria-sort */}
                  <span className="tg-sort-icon" aria-hidden="true">
                    {c.key === key ? (dir === 'ascending' ? '▲' : '▼') : '♢'}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}>
              <th scope="row">{r.name}</th>
              <td>{euro(r.price)}</td>
              <td>{stars(r.rating)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p role="status" className="tg-status">
        {msg}
      </p>
    </>
  );
}

function SortInspector({ variant, stageRef }: { variant: Variant; stageRef: RefObject<HTMLElement | null> }) {
  const [sorts, setSorts] = useState<string[]>([]);
  const [focusable, setFocusable] = useState(0);
  const [status, setStatus] = useState('');
  useLiveMeasure(
    () => stageRef.current,
    () => {
      const root = stageRef.current;
      const ths = [...(root?.querySelectorAll('thead th') ?? [])];
      const withSort = ths.filter((th) => th.hasAttribute('aria-sort'));
      setSorts(withSort.length ? withSort.map((th) => `${th.textContent?.replace(/[▲▼♢]/g, '').trim()} = ${th.getAttribute('aria-sort')}`) : ['an keinem Kopf']);
      setFocusable(ths.filter((th) => (th as HTMLElement).tabIndex >= 0 || th.querySelector('button, a[href], [tabindex]')).length);
      const st = root?.querySelector('[role="status"]');
      setStatus(st ? (st.textContent?.trim() ? 'gefüllt' : 'leer, wartet') : 'keine Live-Region');
    },
    [variant],
  );

  return (
    <div className="tg-foot">
      <p>
        <span className="tg-foot-title">aria-sort: </span>
        <span className="tg-mono">{sorts.join(' · ')}</span>
      </p>
      <p>
        <span className="tg-foot-title">Per Tab erreichbare Köpfe: </span>
        <span className="tg-mono">
          {focusable} von {COLS.length}
        </span>
      </p>
      <p>
        <span className="tg-foot-title">Statusmeldung: </span>
        <span className="tg-mono">{status}</span>
      </p>
    </div>
  );
}

export function SortTableDemo() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [run, setRun] = useState(0);
  return (
    <MiniPlayground
      title="Sortieren"
      task="Sortiere mit dem Finger, dann mit Tab."
      controls={<VariantSwitch value={variant} onChange={setVariant} name="tg-sort-variant" />}
      result={
        variant === 'bad' ? (
          <>
            Nur per Maus oder Finger. Die Richtung ist nur ein Bild, <code>aria-sort</code> fehlt.
          </>
        ) : (
          <>
            Ein Button im Kopf, <code>aria-sort</code> an einer Spalte und eine Statusmeldung.
          </>
        )
      }
      onReset={() => {
        setVariant('bad');
        setRun((r) => r + 1);
      }}
    >
      <SortStage key={`${variant}-${run}`} variant={variant} />
    </MiniPlayground>
  );
}

// Eigene Komponente: Umschalten und Zurücksetzen beginnen mit einer frischen Tabelle
function SortStage({ variant }: { variant: Variant }) {
  const stageRef = useRef<HTMLDivElement>(null);
  return (
    <>
      <div
        ref={stageRef}
        className="mgb-stage"
        data-variant={variant}
        data-a11y-demo={variant}
        role="group"
        aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}
      >
        {variant === 'bad' ? <BadSortTable /> : <GoodSortTable />}
      </div>
      <DemoKeys stageRef={stageRef} keys={['Tab', 'Enter']} report />
      <SortInspector variant={variant} stageRef={stageRef} />
    </>
  );
}

/* ================================================================ 2. Tabelle oder Grid? */

const EVENTS = ['Teamrunde', 'Workshop', 'Sommerfest'];
const ACTIONS = ['Ja', 'Nein', 'Merken'] as const;
type Mode = 'table' | 'grid';
const TABLE_KEYS = ['Tab'] as const;
const GRID_KEYS = ['Tab', '←', '↑', '↓', '→', 'Pos1', 'Ende'] as const;

export function TableOrGridPlayground() {
  const [mode, setMode] = useState<Mode>('table');
  const [pos, setPos] = useState({ r: 0, c: 0 });
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [tabs, setTabs] = useState<number | null>(null);
  const [stops, setStops] = useState(0);
  const counting = useRef(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const capId = useId();
  const grid = mode === 'grid';
  const lastCol = ACTIONS.length; // Spalte 0 = Termin, 1–3 = Buttons
  const lastRow = EVENTS.length - 1;

  const cellEl = (r: number, c: number) =>
    tableRef.current?.querySelector<HTMLElement>(`[data-r="${r}"][data-c="${c}"]`) ?? null;

  const onGridKey = (e: KeyboardEvent<HTMLTableElement>) => {
    if (!grid) return;
    let { r, c } = pos;
    if (e.key === 'ArrowRight') c = Math.min(c + 1, lastCol);
    else if (e.key === 'ArrowLeft') c = Math.max(c - 1, 0);
    else if (e.key === 'ArrowDown') r = Math.min(r + 1, lastRow);
    else if (e.key === 'ArrowUp') r = Math.max(r - 1, 0);
    else if (e.key === 'Home' && e.ctrlKey) [r, c] = [0, 0];
    else if (e.key === 'End' && e.ctrlKey) [r, c] = [lastRow, lastCol];
    else if (e.key === 'Home') c = 0;
    else if (e.key === 'End') c = lastCol;
    else if (e.key === 'PageDown') r = Math.min(r + 2, lastRow); // hier: 2 Zeilen
    else if (e.key === 'PageUp') r = Math.max(r - 2, 0);
    else return; // Tab, Enter, Leertaste bleiben beim Browser
    e.preventDefault(); // am Rand bleibt der Fokus stehen, kein Umbruch
    setPos({ r, c });
    cellEl(r, c)?.focus();
  };

  const answer = (r: number, a: (typeof ACTIONS)[number]) => {
    const text = a === 'Ja' ? 'zugesagt' : a === 'Nein' ? 'abgesagt' : 'gemerkt';
    setAnswers((s) => ({ ...s, [EVENTS[r]]: text }));
  };

  // Tab-Drücke von „Davor“ bis „Danach“ zählen (echte Tastendrücke)
  const onWrapKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab' || e.shiftKey) return;
    const ae = document.activeElement as HTMLElement | null;
    if (ae?.dataset.edge === 'start') {
      counting.current = true;
      setTabs(1);
    } else if (counting.current) setTabs((n) => (n ?? 0) + 1);
  };
  const onEnd = () => {
    counting.current = false;
  };

  useLiveMeasure(
    () => wrapRef.current,
    () => {
      const t = tableRef.current;
      if (!t) return;
      const focusables = [...t.querySelectorAll<HTMLElement>('button, [tabindex]')];
      setStops(focusables.filter((el) => el.tabIndex >= 0).length);
    },
    [mode, pos],
  );

  const reset = () => {
    setMode('table');
    setPos({ r: 0, c: 0 });
    setAnswers({});
    setTabs(null);
    counting.current = false;
  };

  return (
    <MiniPlayground
      title="Tabelle oder Grid?"
      task="Wie oft drückst du Tab bis „Danach“?"
      controls={
        <div className="tg-mode">
          <Segmented<Mode>
            label="Umsetzung"
            value={mode}
            options={[
              { value: 'table', label: 'Tabelle' },
              { value: 'grid', label: 'Grid' },
            ]}
            onChange={(v) => {
              setMode(v);
              setPos({ r: 0, c: 0 });
              setTabs(null);
              counting.current = false;
            }}
          />
        </div>
      }
      result={grid ? 'Ein Tab-Stopp. Pfeile, Pos1 und Ende bewegen den Fokus bis zum Rand.' : 'Jeder Button ist ein Tab-Stopp. Bei 100 Zeilen wird das mühsam.'}
      onReset={reset}
    >
      <div ref={wrapRef} className="tg-stage" onKeyDown={onWrapKey}>
        <button type="button" className="tg-edge" data-edge="start">
          Davor
        </button>
        <table
          ref={tableRef}
          className="tg-table tg-events"
          role={grid ? 'grid' : undefined}
          aria-labelledby={capId}
          onKeyDown={onGridKey}
        >
          <caption id={capId} className="sr-only">
            Termine
          </caption>
          <thead>
            <tr>
              <th scope="col">Termin</th>
              <th scope="col" colSpan={3}>
                Antwort
              </th>
            </tr>
          </thead>
          <tbody>
            {EVENTS.map((ev, r) => (
              <tr key={ev}>
                <th
                  scope="row"
                  data-r={r}
                  data-c={0}
                  tabIndex={grid ? (pos.r === r && pos.c === 0 ? 0 : -1) : undefined}
                  onFocus={() => grid && setPos({ r, c: 0 })}
                >
                  {ev}
                  {answers[ev] && <span className="tg-answer"> ({answers[ev]})</span>}
                </th>
                {ACTIONS.map((a, i) => (
                  <td key={a}>
                    <button
                      type="button"
                      className="tg-cell-btn"
                      data-r={r}
                      data-c={i + 1}
                      tabIndex={grid ? (pos.r === r && pos.c === i + 1 ? 0 : -1) : undefined}
                      onFocus={() => grid && setPos({ r, c: i + 1 })}
                      onClick={() => answer(r, a)}
                    >
                      {a}
                      <span className="sr-only">, {ev}</span>
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <button type="button" className="tg-edge" data-edge="end" onFocus={onEnd}>
          Danach
        </button>
      </div>
      <DemoKeys key={mode} stageRef={wrapRef} keys={grid ? GRID_KEYS : TABLE_KEYS} />
      <Facts
        items={[
          { label: 'Tab-Stopps in der Tabelle', value: stops },
          { label: 'Von „Davor“ aus gezählt', value: tabs === null ? '–' : `${tabs} × Tab` },
        ]}
      />
    </MiniPlayground>
  );
}

/* ================================================================ 3. Schmale Tabelle */

const PLANS = [
  { name: 'Basis', price: '5 €', data: '10 GB', term: '1 Monat' },
  { name: 'Plus', price: '12 €', data: '50 GB', term: '24 Monate' },
];
const PLAN_COLS = [
  { key: 'price', label: 'Preis' },
  { key: 'data', label: 'Daten' },
  { key: 'term', label: 'Laufzeit' },
] as const;
type Layout = 'scroll' | 'cards' | 'cards-roles';

export function ResponsiveTablePlayground() {
  const [layout, setLayout] = useState<Layout>('scroll');
  const [display, setDisplay] = useState('');
  const [roles, setRoles] = useState('');
  const [verdict, setVerdict] = useState('');
  const boxRef = useRef<HTMLDivElement>(null);
  const capId = useId();
  const withRoles = layout === 'cards-roles';
  const scroll = layout === 'scroll';
  const r = (role: string) => (withRoles ? { role } : {});

  useLiveMeasure(
    () => boxRef.current,
    () => {
      const box = boxRef.current;
      const table = box?.querySelector('table');
      if (!box || !table) return;
      const disp = getComputedStyle(table).display;
      setDisplay(disp);
      const explicit = table.querySelectorAll('[role]').length + (table.hasAttribute('role') ? 1 : 0);
      setRoles(explicit ? `${explicit} gesetzt` : 'keine');
      const region = box.querySelector<HTMLElement>('[role="region"]');
      if (region) {
        const wide = region.scrollWidth > region.clientWidth + 1;
        setVerdict(
          `nativ; Bereich ${wide ? 'scrollt' : 'passt'}, tabindex ${region.tabIndex}, Name „${document.getElementById(capId)?.textContent ?? ''}“`,
        );
      } else if (table.getAttribute('role') === 'table') setVerdict('Rollen ausdrücklich gesetzt, bleiben erhalten');
      else setVerdict('unsicher: hängt vom Browser ab');
    },
    [layout],
  );

  const table = (
    <table className="tg-table tg-plans" {...r('table')} aria-labelledby={capId}>
      <caption id={capId}>Handytarife</caption>
      <thead className={scroll ? undefined : 'tg-vh'} {...r('rowgroup')}>
        <tr {...r('row')}>
          <th scope="col" {...r('columnheader')}>
            Tarif
          </th>
          {PLAN_COLS.map((c) => (
            <th key={c.key} scope="col" {...r('columnheader')}>
              {c.label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody {...r('rowgroup')}>
        {PLANS.map((p) => (
          <tr key={p.name} {...r('row')}>
            <th scope="row" {...r('rowheader')}>
              {p.name}
            </th>
            {PLAN_COLS.map((c) => (
              <td key={c.key} data-label={c.label} {...r('cell')}>
                {p[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );

  return (
    <div className="tg-mini">
      <Playground
        title="Scrollen oder Karten?"
        task={<p>Varianten umschalten. „Scrollen“: mit <kbd>Tab</kbd> hinein, dann <kbd>→</kbd>.</p>}
        controls={
          <Segmented<Layout>
            label="Darstellung"
            value={layout}
            options={[
              { value: 'scroll', label: 'Scrollen' },
              { value: 'cards', label: 'Karten' },
              { value: 'cards-roles', label: 'Mit Rollen' },
            ]}
            onChange={setLayout}
          />
        }
        preview={
          <div ref={boxRef} className="tg-narrow" data-layout={layout} data-a11y-demo={layout === 'cards' ? 'bad' : undefined}>
            {scroll ? (
              <div className="tg-scroll" role="region" aria-labelledby={capId} tabIndex={0}>
                {table}
              </div>
            ) : (
              table
            )}
          </div>
        }
        aside={scroll && <DemoKeys stageRef={boxRef} keys={['Tab', '←', '→']} report />}
        computed={[
          { label: 'display der table', value: display },
          { label: 'role-Attribute', value: roles },
          { label: 'Tabellensemantik (vereinfacht)', value: verdict },
        ]}
        onReset={() => setLayout('scroll')}
      />
    </div>
  );
}
