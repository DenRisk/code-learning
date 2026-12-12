'use client';

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from 'react';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import { Playground } from '@/components/playground/Playground';
import { Toggle } from '@/components/playground/controls';
import '../../../../styles/demos/tree-drag-drop.css';

/*
 * Demos für accessibility/tree-drag-drop.
 * 1. FileTreePlayground: Tree View nach APG (Roving Tabindex, Pfeiltasten, Pos1/Ende, *, Type-ahead).
 * 2. SortableLab: sortierbare Liste. Schlecht: nur Ziehen mit Zeiger. Gut: Ziehen, Buttons und Greifmodus mit Ansage.
 * Alle Messwerte liest die Seite aus dem echten DOM (document.activeElement, Attribute, Reihenfolge der Knoten).
 * Tastatur-Handler hängen nur an der Demo, nie an document. Tab führt immer aus den Demos hinaus.
 */

/* ================================================================ 1. Tree View */

interface Node {
  id: string;
  label: string;
  children?: Node[];
}

const TREE: Node[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'button', label: 'Button.js' },
          { id: 'dialog', label: 'Dialog.js' },
        ],
      },
      { id: 'index', label: 'index.js' },
    ],
  },
  { id: 'public', label: 'public', children: [{ id: 'logo', label: 'logo.svg' }] },
  { id: 'package', label: 'package.json' },
  { id: 'readme', label: 'README.md' },
];

const tid = (id: string) => `tdd-ti-${id}`;

interface Flat {
  node: Node;
  parent: Node | null;
  level: number;
}

/** Alle sichtbaren Knoten in DOM-Reihenfolge (zugeklappte Kinder fehlen) */
function visibleNodes(nodes: Node[], expanded: Set<string>, parent: Node | null = null, level = 1): Flat[] {
  const out: Flat[] = [];
  for (const node of nodes) {
    out.push({ node, parent, level });
    if (node.children && expanded.has(node.id)) out.push(...visibleNodes(node.children, expanded, node, level + 1));
  }
  return out;
}

function siblingsOf(id: string, nodes: Node[] = TREE): Node[] | null {
  if (nodes.some((n) => n.id === id)) return nodes;
  for (const n of nodes) {
    const found = n.children ? siblingsOf(id, n.children) : null;
    if (found) return found;
  }
  return null;
}

const INITIAL_EXPANDED = ['src'];

export function FileTreePlayground() {
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set(INITIAL_EXPANDED));
  const [focusId, setFocusId] = useState('src');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [follow, setFollow] = useState(false);
  const [last, setLast] = useState('');
  const [measure, setMeasure] = useState({ focus: '', expandedAttr: '', stops: '' });
  const treeRef = useRef<HTMLUListElement>(null);
  const pendingFocus = useRef<string | null>(null);
  const typed = useRef({ text: '', time: 0 });

  const flat = visibleNodes(TREE, expanded);

  // Echten Fokus erst setzen, wenn der Knoten im DOM sichtbar ist (nach dem Aufklappen)
  useLayoutEffect(() => {
    if (!pendingFocus.current) return;
    document.getElementById(tid(pendingFocus.current))?.focus();
    pendingFocus.current = null;
  });

  const moveFocus = (id: string, note: string) => {
    setFocusId(id);
    pendingFocus.current = id;
    if (follow) setSelectedId(id);
    setLast(note);
  };

  const labelOf = (id: string) => flat.find((f) => f.node.id === id)?.node.label ?? id;

  const toggle = (id: string, open: boolean) =>
    setExpanded((prev) => {
      const next = new Set(prev);
      if (open) next.add(id);
      else next.delete(id);
      return next;
    });

  const onKeyDown = (e: KeyboardEvent<HTMLUListElement>) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const i = flat.findIndex((f) => f.node.id === focusId);
    if (i < 0) return;
    const cur = flat[i];
    const isParent = !!cur.node.children;
    const isOpen = isParent && expanded.has(cur.node.id);
    const name = `„${cur.node.label}“`;

    switch (e.key) {
      case 'ArrowDown':
        if (i < flat.length - 1) moveFocus(flat[i + 1].node.id, '↓: nächster sichtbarer Knoten.');
        break;
      case 'ArrowUp':
        if (i > 0) moveFocus(flat[i - 1].node.id, '↑: vorheriger sichtbarer Knoten.');
        break;
      case 'ArrowRight':
        if (isParent && !isOpen) {
          toggle(cur.node.id, true);
          setLast(`→ hat ${name} geöffnet. Der Fokus bleibt.`);
        } else if (isOpen) {
          moveFocus(cur.node.children![0].id, `→ auf offenem Ordner: Fokus geht zum ersten Kind.`);
        } else {
          setLast('→ auf einer Datei (Endknoten): nichts passiert.');
        }
        break;
      case 'ArrowLeft':
        if (isOpen) {
          toggle(cur.node.id, false);
          setLast(`← hat ${name} geschlossen. Der Fokus bleibt.`);
        } else if (cur.parent) {
          moveFocus(cur.parent.id, `← auf geschlossenem Knoten oder Datei: Fokus geht zum Elternknoten.`);
        } else {
          setLast('← auf geschlossenem Knoten der obersten Ebene: nichts passiert.');
        }
        break;
      case 'Home':
        moveFocus(flat[0].node.id, 'Pos1: erster Knoten.');
        break;
      case 'End':
        moveFocus(flat[flat.length - 1].node.id, 'Ende: letzter sichtbarer Knoten.');
        break;
      case 'Enter':
      case ' ':
        setSelectedId(cur.node.id);
        setLast(`${e.key === ' ' ? 'Leertaste' : 'Enter'}: ${name} ausgewählt (aria-selected="true").`);
        break;
      case '*': {
        const sibs = siblingsOf(cur.node.id) ?? [];
        setExpanded((prev) => {
          const next = new Set(prev);
          sibs.forEach((s) => s.children && next.add(s.id));
          return next;
        });
        setLast('*: alle Geschwister-Ordner dieser Ebene geöffnet. Der Fokus bleibt.');
        break;
      }
      default: {
        // Type-ahead: ein Zeichen springt zum nächsten passenden sichtbaren Knoten
        if (e.key.length !== 1 || e.key === ' ') return;
        const now = Date.now();
        const t = typed.current;
        t.text = now - t.time > 500 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
        t.time = now;
        const start = t.text.length === 1 ? i + 1 : i;
        for (let k = 0; k < flat.length; k++) {
          const j = (start + k) % flat.length;
          if (flat[j].node.label.toLowerCase().startsWith(t.text)) {
            moveFocus(flat[j].node.id, `Type-ahead „${t.text}“: Sprung zu „${flat[j].node.label}“.`);
            break;
          }
        }
        break;
      }
    }
    e.preventDefault();
  };

  // Messen: Fokus, aria-expanded, Ebene (aus der DOM-Verschachtelung) und Tab-Stopps im Tree
  useEffect(() => {
    let frame = 0;
    const run = () => {
      const tree = treeRef.current;
      if (!tree) return;
      const items = [...tree.querySelectorAll<HTMLElement>('[role="treeitem"]')];
      const stops = items.filter((el) => el.tabIndex >= 0 && !el.closest('[hidden]')).length;
      const ae = document.activeElement as HTMLElement | null;
      let focus = 'außerhalb des Trees';
      let expandedAttr = '–';
      if (ae && ae.getAttribute('role') === 'treeitem' && tree.contains(ae)) {
        // Ebene: Anzahl der role="group"-Vorfahren + 1. So rechnet auch der Browser, wenn aria-level fehlt.
        let level = 1;
        for (let p = ae.parentElement; p && p !== tree; p = p.parentElement) if (p.getAttribute('role') === 'group') level++;
        const label = ae.querySelector('.tdd-label')?.textContent ?? '';
        focus = `„${label}“, Ebene ${level}`;
        expandedAttr = ae.getAttribute('aria-expanded') ?? 'fehlt (Datei)';
      }
      setMeasure({ focus, expandedAttr, stops: String(stops) });
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    };
    later();
    const mo = new MutationObserver(later);
    if (treeRef.current) mo.observe(treeRef.current, { subtree: true, attributes: true });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, []);

  const reset = () => {
    setExpanded(new Set(INITIAL_EXPANDED));
    setFocusId('src');
    setSelectedId(null);
    setFollow(false);
    setLast('');
  };

  const renderNodes = (nodes: Node[]) =>
    nodes.map((node) => {
      const isParent = !!node.children;
      const open = isParent && expanded.has(node.id);
      return (
        <li
          key={node.id}
          id={tid(node.id)}
          role="treeitem"
          className="tdd-item"
          tabIndex={node.id === focusId ? 0 : -1}
          aria-expanded={isParent ? open : undefined}
          aria-selected={node.id === selectedId}
          onFocus={(e) => {
            // Klick oder Tippen verschiebt die 0 genauso wie die Pfeiltasten
            if (e.target === e.currentTarget) setFocusId(node.id);
          }}
        >
          <span
            className="tdd-row"
            onClick={() => {
              setFocusId(node.id);
              pendingFocus.current = node.id;
              setSelectedId(node.id);
              if (isParent) toggle(node.id, !open);
              setLast(`Klick: „${node.label}“ ausgewählt${isParent ? (open ? ' und geschlossen' : ' und geöffnet') : ''}.`);
            }}
          >
            <span className="tdd-icon" aria-hidden="true">
              {isParent ? (open ? '▾' : '▸') : '·'}
            </span>
            <span className="tdd-label">{node.label}</span>
          </span>
          {isParent && (
            <ul role="group" hidden={!open}>
              {renderNodes(node.children!)}
            </ul>
          )}
        </li>
      );
    });

  const selectedLabel = selectedId ? labelOf(selectedId) : null;

  return (
    <div className="tdd-mini">
      <Playground
        title="Ein Dateibaum per Tastatur"
        task={
          <p>
            In den Baum klicken, dann <kbd>↓</kbd> <kbd>→</kbd> <kbd>←</kbd> <kbd>Pos1</kbd> <kbd>Ende</kbd> <kbd>*</kbd>{' '}
            <kbd>r</kbd>. <kbd>Enter</kbd> wählt aus.
          </p>
        }
        controls={
          <Toggle
            label="Auswahl folgt dem Fokus"
            checked={follow}
            onChange={(v) => {
              setFollow(v);
              if (v) setSelectedId(focusId);
            }}
          />
        }
        preview={
          <div className="tdd-preview">
            <p id="tdd-tree-label" className="tdd-lbl">
              Projektdateien
            </p>
            <ul ref={treeRef} role="tree" aria-labelledby="tdd-tree-label" className="tdd-tree" onKeyDown={onKeyDown}>
              {renderNodes(TREE)}
            </ul>
          </div>
        }
        computed={[
          { label: 'Fokus, Ebene aus DOM', value: measure.focus },
          { label: 'aria-expanded', value: measure.expandedAttr },
          { label: 'Tab-Stopps im Tree', value: measure.stops },
        ]}
        result={
          <p>
            {last || 'Noch keine Taste gedrückt.'}{' '}
            {selectedLabel ? `Ausgewählt: „${selectedLabel}“.` : 'Noch nichts ausgewählt.'}
          </p>
        }
        onReset={reset}
      />
    </div>
  );
}

/* ================================================================ 2. Sortierbare Liste */

const TASKS = ['Angebot prüfen', 'Rechnung schreiben', 'Kunden anrufen', 'Bericht lesen'];

function move<T>(arr: T[], from: number, to: number): T[] {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/**
 * Ziehen mit Pointer Events (Maus, Stift, Finger). Erst ab 6 px Bewegung beginnt das Ziehen, vorher bleibt
 * es ein normaler Klick. Dann hält die Liste den Zeiger fest (setPointerCapture), damit das Ziehen
 * weiterläuft, auch wenn sich die Reihenfolge im DOM ändert. touch-action: none im CSS verhindert,
 * dass der Finger stattdessen die Seite scrollt.
 */
function usePointerReorder(
  listRef: React.RefObject<HTMLOListElement | null>,
  setItems: React.Dispatch<React.SetStateAction<string[]>>,
  onEnd?: (task: string) => void,
) {
  const [dragging, setDragging] = useState<string | null>(null);
  const drag = useRef<{ task: string; id: number; y: number; active: boolean } | null>(null);
  const moved = useRef(false);

  const start = (task: string) => (e: ReactPointerEvent) => {
    if (e.button !== 0) return;
    drag.current = { task, id: e.pointerId, y: e.clientY, active: false };
    moved.current = false;
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLOListElement>) => {
    const d = drag.current;
    const list = listRef.current;
    if (!d || !list || e.pointerId !== d.id) return;
    if (!d.active) {
      if (Math.abs(e.clientY - d.y) < 6) return;
      d.active = true;
      list.setPointerCapture(e.pointerId);
      setDragging(d.task);
    }
    const rows = [...list.children] as HTMLElement[];
    // Zielposition: Anzahl der anderen Zeilen, deren Mitte über dem Zeiger liegt
    let target = 0;
    rows.forEach((row) => {
      if (row.dataset.task === d.task) return;
      const r = row.getBoundingClientRect();
      if (e.clientY > r.top + r.height / 2) target++;
    });
    const from = rows.findIndex((row) => row.dataset.task === d.task);
    if (from === target || from < 0) return;
    moved.current = true;
    setItems((prev) => move(prev, prev.indexOf(d.task), target));
  };

  const end = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.active) return;
    setDragging(null);
    if (moved.current) onEnd?.(d.task);
    // Der Klick nach dem Loslassen kommt noch in derselben Runde, danach gilt wieder jeder Klick
    window.setTimeout(() => {
      moved.current = false;
    }, 0);
  };

  return {
    dragging,
    /** true direkt nach einem Ziehen, das etwas verschoben hat (dann zählt der folgende Klick nicht) */
    movedRef: moved,
    start,
    listProps: {
      onPointerMove,
      onPointerUp: end,
      onPointerCancel: end,
      // Nur wenn die Liste selbst den Zeiger verliert. Beim Finger hält erst die Zeile den Zeiger (implizit),
      // das Umhängen auf die Liste löst dort lostpointercapture aus.
      onLostPointerCapture: (e: ReactPointerEvent<HTMLOListElement>) => {
        if (e.target === e.currentTarget) end();
      },
    },
  };
}

function BadSortable({ listId }: { listId: string }) {
  const [items, setItems] = useState(TASKS);
  const listRef = useRef<HTMLOListElement>(null);
  const { dragging, start, listProps } = usePointerReorder(listRef, setItems);
  return (
    <div className="tdd-sort">
      <p className="tdd-lbl">Meine Aufgaben</p>
      <ol ref={listRef} id={listId} className="tdd-list" {...listProps}>
        {items.map((t) => (
          // Absichtlich schlecht: nur Ziehen mit Zeiger. Kein Button, kein Tab-Stopp, keine Ansage.
          <li
            key={t}
            data-task={t}
            className={`tdd-task tdd-task--drag ${dragging === t ? 'is-dragging' : ''}`}
            onPointerDown={start(t)}
          >
            <span className="tdd-grip" aria-hidden="true">
              ⠿
            </span>
            <span className="tdd-task-name">{t}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

function GoodSortable({ listId, statusId }: { listId: string; statusId: string }) {
  const [items, setItems] = useState(TASKS);
  const [grabbed, setGrabbed] = useState<{ task: string; from: number } | null>(null);
  const [message, setMessage] = useState('');
  const listRef = useRef<HTMLOListElement>(null);
  const focusAfter = useRef<{ task: string; part: 'grip' | 'up' | 'down' } | null>(null);
  const flip = useRef(false);

  const say = (text: string) => {
    // Gleicher Text zweimal hintereinander: ein angehängtes geschütztes Leerzeichen macht ihn neu
    flip.current = !flip.current;
    setMessage(flip.current ? text : `${text} `);
  };
  const pos = (list: string[], task: string) => `Position ${list.indexOf(task) + 1} von ${list.length}`;

  // Aktuelle Werte für Handler, die nach dem Rendern laufen (Ziehen, Verlassen der Liste)
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const grabbedRef = useRef(grabbed);
  grabbedRef.current = grabbed;

  const pointer = usePointerReorder(listRef, setItems, (task) => {
    focusAfter.current = { task, part: 'grip' };
    setGrabbed(null);
    say(`„${task}“ abgelegt an ${pos(itemsRef.current, task)}.`);
  });

  // Nach jeder Änderung: Fokus zurück auf dasselbe Bedienelement der verschobenen Aufgabe
  useLayoutEffect(() => {
    const f = focusAfter.current;
    if (!f || !listRef.current) return;
    focusAfter.current = null;
    listRef.current.querySelector<HTMLElement>(`[data-task="${f.task}"] [data-part="${f.part}"]`)?.focus();
  });

  const moveBy = (task: string, delta: number, part: 'grip' | 'up' | 'down') => {
    const from = items.indexOf(task);
    const to = from + delta;
    if (to < 0 || to >= items.length) {
      say(`„${task}“ ist schon an ${pos(items, task)}.`);
      return;
    }
    const next = move(items, from, to);
    focusAfter.current = { task, part };
    setItems(next);
    say(`„${task}“ jetzt an ${pos(next, task)}.`);
  };

  const onGripClick = (task: string, detail: number) => {
    // detail 0: Klick per Enter oder Leertaste. Er zählt immer.
    if (detail > 0 && pointer.movedRef.current) {
      // Klick nach dem Ziehen mit dem Zeiger: nicht als Greifen werten
      pointer.movedRef.current = false;
      return;
    }
    if (grabbed?.task === task) {
      setGrabbed(null);
      say(`„${task}“ abgelegt an ${pos(items, task)}.`);
    } else {
      setGrabbed({ task, from: items.indexOf(task) });
      say(`„${task}“ gegriffen, ${pos(items, task)}. Pfeiltasten verschieben, Leertaste legt ab, Escape bricht ab.`);
    }
  };

  const onGripKeyDown = (task: string) => (e: KeyboardEvent<HTMLButtonElement>) => {
    if (grabbed?.task !== task) return;
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); // nur im Greifmodus: die Seite soll nicht scrollen
      moveBy(task, e.key === 'ArrowUp' ? -1 : 1, 'grip');
    } else if (e.key === 'Escape') {
      e.preventDefault();
      const next = move(items, items.indexOf(task), grabbed.from);
      focusAfter.current = { task, part: 'grip' };
      setItems(next);
      setGrabbed(null);
      say(`Verschieben abgebrochen. „${task}“ wieder an ${pos(next, task)}.`);
    }
  };

  // Fokus verlässt den Griff im Greifmodus (Tab, Klick daneben): ablegen, wo die Aufgabe gerade steht.
  // Das Zurückholen des Fokus nach dem Verschieben passiert vorher (useLayoutEffect) und zählt nicht.
  const onBlurGrip = () => {
    window.setTimeout(() => {
      const g = grabbedRef.current;
      const active = document.activeElement as HTMLElement | null;
      if (active?.dataset.part === 'grip' && active.closest<HTMLElement>('[data-task]')?.dataset.task === g?.task) return;
      if (!g) return;
      setGrabbed(null);
      say(`„${g.task}“ abgelegt an ${pos(itemsRef.current, g.task)}.`);
    }, 0);
  };

  return (
    <div className="tdd-sort">
      <p className="tdd-help">
        <strong className="tdd-lbl" id={`${listId}-label`}>
          Meine Aufgaben
        </strong>{' '}
        <span id={`${listId}-help`}>
          Griff ⠿ ziehen oder: Leertaste, <kbd>↑</kbd> <kbd>↓</kbd>, Leertaste. <kbd>Esc</kbd> bricht ab.
        </span>
      </p>
      <ol
        ref={listRef}
        id={listId}
        className="tdd-list"
        aria-labelledby={`${listId}-label`}
        {...pointer.listProps}
      >
        {items.map((t, i) => (
          <li
            key={t}
            data-task={t}
            className={`tdd-task ${pointer.dragging === t ? 'is-dragging' : ''} ${grabbed?.task === t ? 'is-grabbed' : ''}`}
          >
            <button
              type="button"
              data-part="grip"
              className="tdd-btn tdd-btn--grip"
              aria-label={`„${t}“ verschieben`}
              aria-describedby={`${listId}-help`}
              onPointerDown={pointer.start(t)}
              onClick={(e) => onGripClick(t, e.detail)}
              onKeyDown={onGripKeyDown(t)}
              onBlur={onBlurGrip}
            >
              <span aria-hidden="true">⠿</span>
            </button>
            <span className="tdd-task-name">
              {t}
              {grabbed?.task === t && <span className="tdd-tag"> gegriffen</span>}
            </span>
            <button
              type="button"
              data-part="up"
              className="tdd-btn"
              aria-label={`„${t}“ nach oben`}
              aria-disabled={i === 0 || undefined}
              onClick={() => {
                setGrabbed(null);
                moveBy(t, -1, 'up');
              }}
            >
              <span aria-hidden="true">↑</span>
            </button>
            <button
              type="button"
              data-part="down"
              className="tdd-btn"
              aria-label={`„${t}“ nach unten`}
              aria-disabled={i === items.length - 1 || undefined}
              onClick={() => {
                setGrabbed(null);
                moveBy(t, 1, 'down');
              }}
            >
              <span aria-hidden="true">↓</span>
            </button>
          </li>
        ))}
      </ol>
      {/* Live-Region: von Anfang an im DOM, nur der Text ändert sich */}
      <p id={statusId} role="status" className="sr-only">
        {message}
      </p>
    </div>
  );
}

function SortInspector({ variant, listId, statusId }: { variant: Variant; listId: string; statusId: string }) {
  const [m, setM] = useState({ order: '', focus: '', said: '', stops: 0 });

  useEffect(() => {
    let frame = 0;
    const run = () => {
      const list = document.getElementById(listId);
      if (!list) return;
      const rows = [...list.querySelectorAll<HTMLElement>('[data-task]')];
      const order = rows.map((r) => (r.dataset.task ?? '').split(' ')[0]).join(', ');
      const stops = [...list.querySelectorAll<HTMLElement>('button, a[href], input, [tabindex]')].filter(
        (el) => el.tabIndex >= 0,
      ).length;
      const ae = document.activeElement as HTMLElement | null;
      let focus = 'außerhalb';
      if (ae && list.contains(ae)) focus = ae.getAttribute('aria-label') ?? ae.textContent ?? '';
      const status = document.getElementById(statusId);
      const said = status?.textContent?.trim() || '';
      setM({ order, focus, said, stops });
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(run);
    };
    later();
    const list = document.getElementById(listId);
    const status = document.getElementById(statusId);
    const mo = new MutationObserver(later);
    if (list) mo.observe(list, { subtree: true, childList: true, attributes: true });
    if (status) mo.observe(status, { subtree: true, childList: true, characterData: true });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [variant, listId, statusId]);

  return (
    <dl className="tdd-foot">
      <div>
        <dt>DOM-Reihenfolge</dt>
        <dd>{m.order}</dd>
      </div>
      <div className="tdd-half">
        <dt>Fokus</dt>
        <dd>{m.focus}</dd>
      </div>
      <div className="tdd-half">
        <dt>Per Tastatur</dt>
        <dd>
          {m.stops > 0 ? 'ja' : 'nein'}, {m.stops} Tab-Stopps
        </dd>
      </div>
      <div>
        <dt>Ansage (vereinfacht)</dt>
        <dd>{variant === 'bad' ? 'keine Live-Region' : m.said || 'noch keine'}</dd>
      </div>
    </dl>
  );
}

export function SortableLab() {
  const listId = 'tdd-sort-list';
  const statusId = 'tdd-sort-status';
  return (
    <div className="tdd-mini">
      <GoodBadStage
        title="Sortierbare Liste"
        inspector="none"
        task={
          <p>
            Zieh eine Aufgabe. Dann probier <kbd>Tab</kbd>.
          </p>
        }
        bad={<BadSortable listId={listId} />}
        good={<GoodSortable listId={listId} statusId={statusId} />}
        badNote={
          <>
            Nur Ziehen, keine Ansage. Verstößt gegen 2.1.1 und 2.5.7.
          </>
        }
        goodNote={
          <>
            Drei Wege. Der Fokus bleibt, eine Live-Region sagt die Position an.
          </>
        }
        footer={(v) => <SortInspector variant={v} listId={listId} statusId={statusId} />}
      />
    </div>
  );
}
