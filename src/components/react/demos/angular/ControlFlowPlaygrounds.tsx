'use client';

import { useId, useRef, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-control-flow.css';

/*
 * Zwei kleine Modelle für angular/control-flow. Hier läuft kein Angular (geprüft Dezember 2026, Angular 22.3).
 * 1. track-Labor: dieselbe Liste dreimal, mit track $index, track item.id und track item.
 *    Jede Zeile ist ein echtes <input>. Eine Zeile behält ihren DOM-Knoten, solange ihr Schlüssel
 *    (track-Wert) in der neuen Liste vorkommt. So arbeitet auch reconcile() in Angular
 *    (packages/core/src/render3/list_reconciliation.ts). Vereinfacht: Wir zählen als „verschoben“
 *    die kleinste Zahl an Zeilen, die sich bewegen müssen. Angulars Algorithmus kann im Einzelfall
 *    mehr oder weniger Verschiebungen machen. Erstellt und zerstört wird bei eindeutigen Schlüsseln
 *    genau dasselbe.
 * 2. Migrations-Übersetzer: vier klassische Schnipsel und was die Migration daraus macht.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. track-Labor                                                                              */
/* ------------------------------------------------------------------------------------------ */

interface Item {
  id: number;
  name: string;
}

type Strategy = 'index' | 'id' | 'item';
type Status = 'kept' | 'moved' | 'refilled' | 'created';

interface View {
  /** steht für einen DOM-Knoten: gleiche vid = gleiches <li> mit demselben <input> */
  vid: number;
  item: Item;
  status: Status;
}

interface Column {
  views: View[];
  last: { created: number; destroyed: number; moved: number; refilled: number } | null;
  total: { created: number; destroyed: number };
  /** Angular würde im Dev-Modus NG0956 melden (nur bei track item) */
  warn956: boolean;
}

const STRATEGIES: { key: Strategy; label: string }[] = [
  { key: 'index', label: 'track $index' },
  { key: 'id', label: 'track item.id' },
  { key: 'item', label: 'track item' },
];

const NAMES = ['Apfel', 'Birne', 'Kiwi', 'Mango', 'Pflaume', 'Feige', 'Quitte', 'Limette', 'Banane', 'Dattel'];
const START = 5;
const MAX_ITEMS = 6;

const keyOf = (s: Strategy, item: Item, index: number): unknown => (s === 'index' ? index : s === 'id' ? item.id : item);

/** Länge der längsten aufsteigenden Teilfolge: so viele Zeilen können stehen bleiben */
function stayingSet(oldIdx: number[]): Set<number> {
  // O(n²) reicht für 6 Zeilen
  const n = oldIdx.length;
  const len = new Array<number>(n).fill(1);
  const prev = new Array<number>(n).fill(-1);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      if (oldIdx[j] < oldIdx[i] && len[j] + 1 > len[i]) {
        len[i] = len[j] + 1;
        prev[i] = j;
      }
    }
  }
  let best = -1;
  for (let i = 0; i < n; i++) if (best === -1 || len[i] > len[best]) best = i;
  const keep = new Set<number>();
  for (let i = best; i !== -1; i = prev[i]) keep.add(i);
  return keep;
}

/** Ordnet neue Einträge den vorhandenen Zeilen zu, Schlüssel für Schlüssel (vereinfachtes Modell) */
function reconcile(s: Strategy, old: View[], items: Item[], nextVid: () => number): { views: View[]; created: number; destroyed: number; moved: number; refilled: number } {
  const pool = new Map<unknown, { view: View; oldIndex: number }[]>();
  old.forEach((v, i) => {
    const k = keyOf(s, v.item, i);
    const q = pool.get(k) ?? [];
    q.push({ view: v, oldIndex: i });
    pool.set(k, q);
  });

  const next: View[] = [];
  const reused: { pos: number; oldIndex: number }[] = [];
  let created = 0;
  let refilled = 0;
  items.forEach((item, i) => {
    const hit = pool.get(keyOf(s, item, i))?.shift();
    if (hit) {
      const sameItem = hit.view.item.id === item.id;
      if (!sameItem) refilled++;
      next.push({ vid: hit.view.vid, item, status: sameItem ? 'kept' : 'refilled' });
      reused.push({ pos: i, oldIndex: hit.oldIndex });
    } else {
      created++;
      next.push({ vid: nextVid(), item, status: 'created' });
    }
  });

  let destroyed = 0;
  pool.forEach((q) => (destroyed += q.length));

  const stay = stayingSet(reused.map((r) => r.oldIndex));
  let moved = 0;
  reused.forEach((r, j) => {
    if (!stay.has(j)) {
      moved++;
      next[r.pos] = { ...next[r.pos], status: 'moved' };
    }
  });
  return { views: next, created, destroyed, moved, refilled };
}

const STATUS_TEXT: Record<Status, string> = {
  kept: 'bleibt',
  moved: 'verschoben',
  refilled: 'neu befüllt',
  created: 'neu erstellt',
};
const STATUS_GLYPH: Record<Status, string> = { kept: '', moved: '↕', refilled: '↻', created: '+' };

type Action = 'shuffle' | 'insert' | 'remove' | 'reload';

const ACTION_TEXT: Record<Action, string> = {
  shuffle: 'Gemischt',
  insert: 'Oben eingefügt',
  remove: 'Ersten entfernt',
  reload: 'Neu geladen (neue Objekte, gleiche Daten)',
};

function startItems(): Item[] {
  return NAMES.slice(0, START).map((name, i) => ({ id: i + 1, name }));
}

function initColumns(items: Item[], nextVid: () => number): Record<Strategy, Column> {
  const make = (): Column => ({
    views: items.map((item) => ({ vid: nextVid(), item, status: 'kept' as Status })),
    last: null,
    total: { created: 0, destroyed: 0 },
    warn956: false,
  });
  return { index: make(), id: make(), item: make() };
}

export function TrackLaborPlayground() {
  const uid = useId();
  const vidRef = useRef(0);
  const nextVid = () => ++vidRef.current;
  const idRef = useRef(START);
  const nameById = useRef(new Map<number, string>(startItems().map((i) => [i.id, i.name])));
  const inputs = useRef(new Map<string, HTMLInputElement>());

  const [items, setItems] = useState<Item[]>(startItems);
  const [cols, setCols] = useState<Record<Strategy, Column>>(() => initColumns(items, nextVid));
  /** Für welchen Eintrag wurde der Text in einer Zeile (vid) getippt? */
  const [noteFor, setNoteFor] = useState<Record<number, number>>({});
  const [lastAction, setLastAction] = useState<Action | null>(null);
  const [announce, setAnnounce] = useState('');

  const apply = (action: Action) => {
    let next: Item[];
    if (action === 'shuffle') {
      next = [...items];
      do {
        for (let i = next.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [next[i], next[j]] = [next[j], next[i]];
        }
      } while (next.length > 1 && next.every((it, i) => it === items[i]));
    } else if (action === 'insert') {
      const id = ++idRef.current;
      const name = NAMES[(id - 1) % NAMES.length];
      nameById.current.set(id, name);
      next = [{ id, name }, ...items];
    } else if (action === 'remove') {
      next = items.slice(1);
    } else {
      // Neue Objekte mit denselben Daten, wie nach einem erneuten HTTP-Request
      next = items.map((it) => ({ ...it }));
    }

    const res = {} as Record<Strategy, Column>;
    const parts: string[] = [];
    for (const { key, label } of STRATEGIES) {
      const c = cols[key];
      const r = reconcile(key, c.views, next, nextVid);
      const whole = next.length > 0 && r.created === next.length && r.destroyed === c.views.length && r.created === r.destroyed;
      res[key] = {
        views: r.views,
        last: { created: r.created, destroyed: r.destroyed, moved: r.moved, refilled: r.refilled },
        total: { created: c.total.created + r.created, destroyed: c.total.destroyed + r.destroyed },
        warn956: key === 'item' && whole,
      };
      parts.push(`${label}: ${r.created} neu, ${r.destroyed} zerstört, ${r.moved} verschoben, ${r.refilled} mit anderem Eintrag.`);
    }
    setItems(next);
    setCols(res);
    setLastAction(action);
    setAnnounce(`${ACTION_TEXT[action]}. ${parts.join(' ')}`);
  };

  const fillNotes = () => {
    const map: Record<number, number> = {};
    for (const { key } of STRATEGIES) {
      for (const v of cols[key].views) {
        const el = inputs.current.get(`${key}-${v.vid}`);
        if (el) el.value = `Notiz ${v.item.name}`;
        map[v.vid] = v.item.id;
      }
    }
    setNoteFor(map);
    setAnnounce('In jede Zeile wurde eine Notiz zu ihrem Eintrag geschrieben.');
  };

  const reset = () => {
    inputs.current.forEach((el) => (el.value = ''));
    vidRef.current = 0;
    idRef.current = START;
    const fresh = startItems();
    setItems(fresh);
    setCols(initColumns(fresh, nextVid));
    setNoteFor({});
    setLastAction(null);
    setAnnounce('');
  };

  const wrongNotes = (key: Strategy) =>
    cols[key].views.filter((v) => noteFor[v.vid] !== undefined && noteFor[v.vid] !== v.item.id).length;

  const result: ReactNode = (() => {
    switch (lastAction) {
      case null:
        return 'Noch nichts geändert. Alle drei Spalten sehen gleich aus.';
      case 'shuffle':
        return '$index lässt die Zeilen stehen und tauscht nur die Namen. id und item verschieben die Zeilen samt Notiz.';
      case 'insert':
        return '$index befüllt alle Zeilen neu, jede Notiz rutscht weiter. id und item erstellen nur eine Zeile.';
      case 'remove':
        return '$index zerstört die letzte Zeile und befüllt den Rest neu. id und item zerstören nur die entfernte.';
      case 'reload':
        return 'Neue Objekte: track item baut alles neu, die Notizen sind weg. id und $index behalten alle Zeilen.';
    }
  })();

  return (
    <div className="ngcf-mini ngcf-compact">
      <Playground
        title="track-Labor (Modell)"
        task={<p>Tippe in Zeilen, dann ändere die Liste.</p>}
        onReset={reset}
        controls={
          <div className="ngcf-actions">
            <button type="button" className="btn btn-ghost ngcf-btn" onClick={fillNotes} disabled={items.length === 0}>
              Notizen
            </button>
            <button type="button" className="btn btn-primary ngcf-btn" onClick={() => apply('shuffle')} disabled={items.length < 2}>
              Mischen
            </button>
            <button type="button" className="btn btn-primary ngcf-btn" onClick={() => apply('insert')} disabled={items.length >= MAX_ITEMS}>
              + oben
            </button>
            <button type="button" className="btn btn-primary ngcf-btn" onClick={() => apply('remove')} disabled={items.length === 0}>
              − erster
            </button>
            <button type="button" className="btn btn-primary ngcf-btn" onClick={() => apply('reload')} disabled={items.length === 0}>
              Neu laden
            </button>
          </div>
        }
        preview={
          <div className="ngcf-lab">
            <div className="ngcf-cols">
              {STRATEGIES.map(({ key, label }) => {
                const c = cols[key];
                const wrong = wrongNotes(key);
                return (
                  <section key={key} className="ngcf-col" aria-label={label}>
                    <h4 className="ngcf-col-head">{label}</h4>
                    <ul className="ngcf-list">
                      {c.views.length === 0 && <li className="ngcf-empty">@empty: Keine Einträge</li>}
                      {c.views.map((v) => {
                        const owner = noteFor[v.vid];
                        const isWrong = owner !== undefined && owner !== v.item.id;
                        const status = lastAction ? v.status : 'kept';
                        const inputId = `${uid}-${key}-${v.vid}`;
                        return (
                          <li key={v.vid} className="ngcf-item" data-status={status} data-wrong={isWrong || undefined}>
                            <span className="ngcf-item-head">
                              <label htmlFor={inputId} className="ngcf-name">
                                {v.item.name}
                                <span className="ngcf-vh"> ({label})</span>
                              </label>
                              {status !== 'kept' && (
                                <span className="ngcf-badge">
                                  <span aria-hidden="true">{STATUS_GLYPH[status]}</span>
                                  <span className="ngcf-vh">{STATUS_TEXT[status]}</span>
                                </span>
                              )}
                              {isWrong && (
                                <span className="ngcf-badge ngcf-badge-wrong">
                                  <span aria-hidden="true">✗</span>
                                  <span className="ngcf-vh">Notiz gehört zu {nameById.current.get(owner) ?? '?'}</span>
                                </span>
                              )}
                            </span>
                            <input
                              id={inputId}
                              ref={(node) => {
                                if (node) inputs.current.set(`${key}-${v.vid}`, node);
                                else inputs.current.delete(`${key}-${v.vid}`);
                              }}
                              className="ngcf-input"
                              type="text"
                              autoComplete="off"
                              spellCheck={false}
                              onInput={(e) => {
                                const val = e.currentTarget.value;
                                setNoteFor((m) => {
                                  const copy = { ...m };
                                  if (val === '') delete copy[v.vid];
                                  else copy[v.vid] = v.item.id;
                                  return copy;
                                });
                              }}
                            />
                          </li>
                        );
                      })}
                    </ul>
                    <p className="ngcf-col-foot">
                      {c.last ? (
                        <>
                          +{c.last.created} neu −{c.last.destroyed} weg
                          {wrong > 0 && <span className="ngcf-vh">, {wrong} Notizen falsch</span>}
                        </>
                      ) : (
                        <span>Start</span>
                      )}
                    </p>
                    {c.warn956 && <p className="ngcf-warn">NG0956 (Dev-Modus)</p>}
                  </section>
                );
              })}
            </div>
            <p className="ngcf-vh" role="status">
              {announce}
            </p>
          </div>
        }
        result={<p>{result}</p>}
        note={
          <>
            <span className="ngcf-legend">+ neu · ↕ verschoben · ↻ neu befüllt · </span>
            <span className="ngcf-legend ngcf-legend-wrong">✗ Notiz falsch</span>
          </>
        }
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Migrations-Übersetzer                                                                    */
/* ------------------------------------------------------------------------------------------ */

/** Ein Stück Code, optional einer Zuordnung (1–3) zugeordnet */
type Seg = string | [number, string];

interface Snippet {
  label: string;
  before: Seg[];
  after: Seg[];
  importBefore: string;
  note: string;
}

const SNIPPETS: Record<string, Snippet> = {
  ifElse: {
    label: '*ngIf mit else',
    before: [
      '<p ',
      [1, '*ngIf="loading()'],
      [3, '; else content'],
      '">',
      [2, 'Lädt …'],
      '</p>\n',
      [3, '<ng-template #content>'],
      '\n  ',
      [3, '<app-list [items]="items()" />'],
      '\n',
      [3, '</ng-template>'],
    ],
    after: [[1, '@if (loading())'], ' {\n  <p>', [2, 'Lädt …'], '</p>\n} ', [3, '@else'], ' {\n  ', [3, '<app-list [items]="items()" />'], '\n}'],
    importBefore: 'NgIf oder CommonModule',
    note: 'Der Inhalt von #content wandert in @else. Nutzt ihn noch ngTemplateOutlet, bleibt die Vorlage stehen.',
  },
  forTrack: {
    label: '*ngFor mit trackBy und index',
    before: [
      '<li ',
      [1, '*ngFor="let user of users()'],
      '; ',
      [2, 'trackBy: trackById'],
      '; ',
      [3, 'let i = index'],
      '">\n  {{ i + 1 }}. {{ user.name }}\n</li>',
    ],
    after: [[1, '@for (user of users()'], '; ', [2, 'track trackById($index, user)'], '; ', [3, 'let i = $index'], ') {\n  <li>{{ i + 1 }}. {{ user.name }}</li>\n}'],
    importBefore: 'NgFor oder CommonModule',
    note: 'Danach von Hand: track user.id. Ohne trackBy schreibt die Migration track user (Identität).',
  },
  switch: {
    label: 'ngSwitch',
    before: [
      '<div ',
      [1, '[ngSwitch]="status()"'],
      '>\n  <p ',
      [2, "*ngSwitchCase=\"'loading'\""],
      '>Lädt …</p>\n  <p ',
      [2, "*ngSwitchCase=\"'error'\""],
      '>Fehler</p>\n  <p ',
      [3, '*ngSwitchDefault'],
      '>Fertig</p>\n</div>',
    ],
    after: [
      '<div>\n  ',
      [1, '@switch (status())'],
      ' {\n    ',
      [2, "@case ('loading')"],
      ' { <p>Lädt …</p> }\n    ',
      [2, "@case ('error')"],
      ' { <p>Fehler</p> }\n    ',
      [3, '@default'],
      ' { <p>Fertig</p> }\n  }\n</div>',
    ],
    importBefore: 'NgSwitch… oder CommonModule',
    note: 'Das div bleibt. Text zwischen den Cases lässt die Migration abbrechen.',
  },
  ifAs: {
    label: '*ngIf mit as',
    before: ['<section ', [1, '*ngIf="user$ | async'], ' ', [2, 'as user'], '">\n  <h2>{{ ', [2, 'user'], '.name }}</h2>\n</section>'],
    after: [[1, '@if (user$ | async'], [2, '; as user'], ') {\n  <section>\n    <h2>{{ ', [2, 'user'], '.name }}</h2>\n  </section>\n}'],
    importBefore: 'NgIf, AsyncPipe',
    note: 'AsyncPipe bleibt in imports. Bei zwei Aliasen bricht die Migration ab.',
  },
};

type SnippetKey = keyof typeof SNIPPETS;

function Segs({ segs }: { segs: Seg[] }) {
  return (
    <>
      {segs.map((s, i) =>
        typeof s === 'string' ? (
          <span key={i}>{s}</span>
        ) : (
          <span key={i} className={`ngcf-m ngcf-m${s[0]}`}>
            <span className="ngcf-m-num" aria-hidden="true">{s[0]}</span>
            {s[1]}
          </span>
        ),
      )}
    </>
  );
}

export function MigrationsUebersetzerPlayground() {
  const [key, setKey] = useState<SnippetKey>('ifElse');
  const s = SNIPPETS[key];

  return (
    <div className="ngcf-mini">
      <Playground
        title="Migrations-Übersetzer"
        task={<p>Gleiche Nummer: Das wird daraus.</p>}
        onReset={() => setKey('ifElse')}
        controls={
          <Select
            label="Klassisches Template"
            value={key}
            options={(Object.keys(SNIPPETS) as SnippetKey[]).map((k) => ({ value: k, label: SNIPPETS[k].label }))}
            onChange={setKey}
          />
        }
        preview={
          <div className="ngcf-mig">
            <div className="ngcf-mig-col">
              <span className="ngcf-code-label">klassisch · Import: {s.importBefore}</span>
              <pre className="ngcf-code">
                <Segs segs={s.before} />
              </pre>
            </div>
            <div className="ngcf-mig-col">
              <span className="ngcf-code-label">neu · Import: keiner</span>
              <pre className="ngcf-code">
                <Segs segs={s.after} />
              </pre>
            </div>
          </div>
        }
        result={<p>{s.note}</p>}
        note="Nach dem Quellcode der Migration (v22.3), gekürzt."
      />
    </div>
  );
}
