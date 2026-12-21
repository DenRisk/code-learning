'use client';

import { useEffect, useRef, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-dom-manipulation.css';

/*
 * Demo für javascript/dom-manipulation: echte DOM-Operationen auf einer kleinen Liste.
 * Die <ul> gehört nur dieser Demo (React rendert keine Kinder hinein). Jede Operation ist fest
 * eingebauter Code mit vorgegebenen Werten, Besucher geben nichts ein. innerHTML bekommt nur den
 * konstanten String 'Keyboard <b>Sale</b>'. HTML-Ansicht und DOM-Baum werden nach jeder Operation
 * aus dem echten DOM gelesen (outerHTML, childNodes, nodeType), nichts ist hart verdrahtet.
 */

type Op = 'add' | 'remove' | 'toggle' | 'data' | 'text' | 'html';
type View = 'html' | 'tree';

const OPS = [
  { value: 'add' as const, label: 'Mouse anhängen' },
  { value: 'remove' as const, label: 'Letztes entfernen' },
  { value: 'toggle' as const, label: 'classList.toggle' },
  { value: 'data' as const, label: 'dataset setzen' },
  { value: 'text' as const, label: 'textContent' },
  { value: 'html' as const, label: 'innerHTML' },
];

const VIEWS = [
  { value: 'html' as const, label: 'HTML' },
  { value: 'tree' as const, label: 'DOM-Baum' },
];

const SALE = 'Keyboard <b>Sale</b>';

const CODE: Record<Op, string> = {
  add: "const li = document.createElement('li');\nli.textContent = 'Mouse'; list.append(li);",
  remove: 'list.lastElementChild.remove();',
  toggle: "list.firstElementChild.classList.toggle('sold-out');",
  data: "list.firstElementChild.dataset.discount = '10';",
  text: `list.firstElementChild.textContent = '${SALE}';`,
  html: `list.firstElementChild.innerHTML = '${SALE}';`,
};

function createItem(name: string): HTMLLIElement {
  const li = document.createElement('li');
  li.textContent = name;
  return li;
}

function resetList(list: HTMLUListElement) {
  list.replaceChildren(createItem('Keyboard'), createItem('Monitor'));
}

/** Führt die Operation echt aus und gibt eine kurze Erklärung zurück */
function apply(op: Op, list: HTMLUListElement): string {
  const first = list.firstElementChild;
  if (op === 'add') {
    if (Array.from(list.children).some((li) => li.textContent === 'Mouse')) return 'Demo-Grenze: Mouse ist schon in der Liste.';
    const li = document.createElement('li');
    li.textContent = 'Mouse';
    list.append(li);
    return 'Neues Element erzeugt und am Ende eingefügt. Erst mit append() erscheint es auf der Seite.';
  }
  if (op === 'remove') {
    const last = list.lastElementChild;
    if (!last) return 'Die Liste ist leer. Zurücksetzen füllt sie wieder.';
    last.remove();
    return 'Das letzte <li> ist aus dem DOM entfernt.';
  }
  if (!first) return 'Die Liste ist leer. Zurücksetzen füllt sie wieder.';
  if (op === 'toggle') {
    const on = first.classList.toggle('sold-out');
    return `toggle() gab ${on} zurück: Die Klasse ist jetzt ${on ? 'gesetzt' : 'entfernt'}.`;
  }
  if (op === 'data') {
    (first as HTMLElement).dataset.discount = '10';
    return 'Aus dataset.discount wird das Attribut data-discount. Das CSS zeigt den Rabatt an.';
  }
  if (op === 'text') {
    first.textContent = SALE;
    return 'Die Tags sind nur Text. Ein einziger Textknoten, im HTML als &lt;b&gt; maskiert.';
  }
  first.innerHTML = SALE;
  return 'Der String wird als HTML geparst: Es entsteht ein echtes <b>-Element mit eigenem Textknoten.';
}

type TreeLine = { depth: number; label: string; type: string };

function describeElement(el: Element): string {
  const parts = [el.tagName.toLowerCase()];
  for (const attr of Array.from(el.attributes)) {
    if (attr.name === 'class') parts.push(`.${attr.value.split(' ').join('.')}`);
    else parts.push(` ${attr.name}="${attr.value}"`);
  }
  return parts.join('');
}

function walk(node: Node, depth: number, out: TreeLine[]) {
  for (const child of Array.from(node.childNodes)) {
    if (child.nodeType === Node.ELEMENT_NODE) {
      out.push({ depth, label: describeElement(child as Element), type: String(child.nodeType) });
      walk(child, depth + 1, out);
    } else if (child.nodeType === Node.TEXT_NODE) {
      out.push({ depth, label: `#text "${child.textContent}"`, type: String(child.nodeType) });
    }
  }
}

function snapshot(list: HTMLUListElement) {
  const html = ['<ul>', ...Array.from(list.children).map((c) => `  ${c.outerHTML}`), '</ul>'].join('\n');
  const tree: TreeLine[] = [{ depth: 0, label: 'ul', type: String(list.nodeType) }];
  walk(list, 1, tree);
  return { html, tree };
}

export function DomOpsPlayground() {
  const listRef = useRef<HTMLUListElement>(null);
  const [op, setOp] = useState<Op>('add');
  const [view, setView] = useState<View>('html');
  const [snap, setSnap] = useState<{ html: string; tree: TreeLine[] } | null>(null);
  const [message, setMessage] = useState('Wähle eine Operation und führe sie aus.');

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    resetList(list);
    setSnap(snapshot(list));
  }, []);

  const run = () => {
    const list = listRef.current;
    if (!list) return;
    setMessage(apply(op, list));
    setSnap(snapshot(list));
  };

  const reset = () => {
    const list = listRef.current;
    setOp('add');
    setView('html');
    setMessage('Wähle eine Operation und führe sie aus.');
    if (!list) return;
    resetList(list);
    setSnap(snapshot(list));
  };

  return (
    <div className="jsdom-mini">
      <Playground
        title="DOM verändern"
        task={null}
        onReset={reset}
        controls={
          <div className="jsdom-run">
            <Select label="Operation" value={op} options={OPS} onChange={setOp} />
            <Select label="Ansicht" value={view} options={VIEWS} onChange={setView} />
          </div>
        }
        previewLabel="Code und echtes DOM"
        preview={
          <div className="jsdom-stage">
            <pre className="jsdom-code" aria-label="Code der Operation" tabIndex={0}>
              <code>{CODE[op]}</code>
            </pre>
            <div className="jsdom-live">
              <button type="button" className="btn btn-primary jsdom-btn" onClick={run}>
                Ausführen
              </button>
              <ul ref={listRef} className="jsdom-cart" aria-label="Warenkorb, echtes DOM der Demo" />
            </div>
            {view === 'html' ? (
              <pre className="jsdom-code jsdom-out" aria-label="HTML der Liste, aus outerHTML gelesen" tabIndex={0}>
                <code>{snap ? snap.html : '…'}</code>
              </pre>
            ) : (
              <div className="jsdom-treebox">
                <p className="jsdom-legend">Rechts: nodeType (1 = Element, 3 = Text)</p>
                <ul className="jsdom-tree" aria-label="DOM-Baum der Liste mit nodeType">
                  {snap
                    ? snap.tree.map((l, i) => (
                        <li key={i} style={{ paddingLeft: `${l.depth * 14}px` }} data-text={l.type === '3' ? 'true' : undefined}>
                          <code>{l.label}</code>
                          <span className="jsdom-type">
                            <span className="sr-only">nodeType </span>
                            {l.type}
                          </span>
                        </li>
                      ))
                    : null}
                </ul>
              </div>
            )}
          </div>
        }
        result={
          <p role="status" className="jsdom-result">
            {message}
          </p>
        }
      />
    </div>
  );
}
