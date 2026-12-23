'use client';

import { createElement, useCallback, useEffect, useId, useState, version as reactVersion, type ReactElement, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { DomTree, parseHtml, PartTitle, toTree, type TreeNode } from './DomTree';
import '../../../../styles/demos/html-in-frameworks.css';

// Drei kleine Demos zur Lektion „HTML in Angular und React“.
// Die React-Bäume sind echt: createRoot baut ohne Parser, danach wird das HTML geparst und mit hydrateRoot
// hydriert, alles in losgelösten Containern. Angular läuft nicht mit, seine Bäume sind von Hand geschrieben.
// Es läuft nur fester Code aus dieser Datei, es gibt keine freien Eingaben.

const PAGE = (body: string) => `<!DOCTYPE html><html><head></head><body><div id="root">${body}</div></body></html>`;

/* ---------- 1. Komponentenbaum gegen DOM (React) ---------- */

function Badge() {
  return <div>Neu</div>;
}
function Product() {
  return (
    <p>
      Laufschuh <Badge />
    </p>
  );
}
function Scores() {
  return (
    <table>
      <tr>
        <td>Anna</td>
      </tr>
    </table>
  );
}
function CardLink() {
  return (
    <a href="/schuh">
      Laufschuh <a href="/hilfe">Größen</a>
    </a>
  );
}
function SendButton() {
  return (
    <button type="button">
      <div>Senden</div>
    </button>
  );
}

type CaseId = 'p' | 'table' | 'a' | 'button';
const CASES: Record<CaseId, { label: string; Comp: () => ReactElement; code: string; result: ReactNode }> = {
  p: {
    label: 'Komponente mit div in p',
    Comp: Product,
    code: `function Badge() {
  return <div>Neu</div>;
}

<p>
  Laufschuh <Badge />
</p>`,
    result: 'Das div schließt das offene p. Übrig bleibt am Ende ein leeres p.',
  },
  table: {
    label: 'Tabelle ohne tbody',
    Comp: Scores,
    code: `<table>
  <tr>
    <td>Anna</td>
  </tr>
</table>`,
    result: 'Der Parser ergänzt ein tbody. React hat keins gebaut. Schreib es deshalb immer selbst.',
  },
  a: {
    label: 'a in a',
    Comp: CardLink,
    code: `<a href="/schuh">
  Laufschuh
  <a href="/hilfe">Größen</a>
</a>`,
    result: 'Der zweite Link beendet den ersten. Aus Link im Link werden zwei Nachbarn.',
  },
  button: {
    label: 'div in button',
    Comp: SendButton,
    code: `<button type="button">
  <div>Senden</div>
</button>`,
    result: 'Beide Bäume sind gleich, also kein Fehler. Ungültig ist es trotzdem: Nimm ein span.',
  },
};
const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((value) => ({ value, label: CASES[value].label }));

const delay = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

/** Client-Render und das, was der Parser aus demselben HTML macht */
function buildTrees(Comp: () => ReactElement) {
  const box = document.createElement('div');
  const root = createRoot(box);
  flushSync(() => root.render(<Comp />));
  const html = box.innerHTML;
  const client = toTree(box.childNodes).tree;
  root.unmount();
  const server = parseHtml(PAGE(html)).getElementById('root');
  return { html, client, server, parsed: server ? toTree(server.childNodes).tree : [] };
}

/** Hydriert das geparste HTML mit echtem React und sammelt die gemeldeten Fehler */
async function hydrate(Comp: () => ReactElement, server: Element | null): Promise<string[]> {
  const box = document.createElement('div');
  if (server) box.append(...Array.from(server.childNodes, (n) => document.importNode(n, true)));
  const errors: string[] = [];
  const root = hydrateRoot(box, <Comp />, {
    onRecoverableError: (e) => errors.push((e instanceof Error ? e.message : String(e)).split('\n')[0].slice(0, 200)),
  });
  await delay(250);
  root.unmount();
  return errors;
}

export function ParserVsReactDemo() {
  const [id, setId] = useState<CaseId>('p');
  const [m, setM] = useState<{ id: CaseId; html: string; client: TreeNode[]; parsed: TreeNode[]; errors: string[] | null } | null>(null);
  const item = CASES[id];

  useEffect(() => {
    let alive = true;
    // React lässt flushSync nicht im Effekt selbst zu
    void delay(0).then(async () => {
      if (!alive) return;
      const { server, ...trees } = buildTrees(CASES[id].Comp);
      setM({ id, ...trees, errors: null });
      const errors = await hydrate(CASES[id].Comp, server);
      if (alive) setM({ id, ...trees, errors });
    });
    return () => {
      alive = false;
    };
  }, [id]);

  const now = m?.id === id ? m : null;
  const failed = now?.errors ? now.errors.length > 0 : null;
  return (
    <MiniPlayground
      title="Was React baut, was der Parser baut"
      task="Wähl einen Fall und vergleich die beiden Bäume."
      onReset={() => setId('p')}
      controls={<Select label="Fall" value={id} options={CASE_OPTIONS} onChange={setId} />}
      result={item.result}
      details={[
        { label: 'JSX', content: <MiniCode lang="html" label="JSX" code={item.code} /> },
        {
          label: 'Messung',
          content: (
            <>
              <p>
                Die Komponente läuft wirklich in React {reactVersion}: erst mit <code>createRoot</code>, dann mit <code>hydrateRoot</code> auf dem
                geparsten HTML.
              </p>
              {failed && (
                <p>
                  Meldung von React: <code className="hif-msg">{now?.errors?.[0]}</code>
                </p>
              )}
            </>
          ),
        },
      ]}
    >
      <div>
        <PartTitle>React im Browser</PartTitle>
        <DomTree tree={now?.client ?? null} label="Baum, den React im Browser baut" />
      </div>
      <div>
        <PartTitle>Server-HTML nach dem Parser</PartTitle>
        <DomTree tree={now?.parsed ?? null} label="Baum, den der HTML-Parser baut" />
      </div>
      <Facts
        items={[
          {
            label: 'Hydration-Fehler (gemessen)',
            value: failed === null ? 'misst …' : failed ? 'ja' : 'nein',
            tone: failed === null ? undefined : failed ? 'bad' : 'good',
          },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Host-Element in Angular ---------- */

type Place = 'table' | 'list';
type Selector = 'element' | 'attribute';
const PLACE_OPTIONS = [
  { value: 'table' as const, label: 'Tabelle' },
  { value: 'list' as const, label: 'Liste' },
];

const HOSTS: Record<Place, Record<Selector, { selector: string; template: string; html: string; result: ReactNode }>> = {
  table: {
    element: {
      selector: 'app-row',
      template: '<table>\n  <tbody>\n    <app-row />\n  </tbody>\n</table>\n\n<!-- Template von app-row -->\n<tr><td>Anna</td></tr>',
      html: '<table><tbody><app-row><tr><td>Anna</td></tr></app-row></tbody></table>',
      result: 'Der Parser setzt app-row vor die Tabelle. Mit SSR passt der DOM nicht mehr zum Template.',
    },
    attribute: {
      selector: 'tr[app-row]',
      template: '<table>\n  <tbody>\n    <tr app-row></tr>\n  </tbody>\n</table>\n\n<!-- Template von tr[app-row] -->\n<td>Anna</td>',
      html: '<table><tbody><tr app-row=""><td>Anna</td></tr></tbody></table>',
      result: 'Das tr ist selbst der Host. Nichts steht dazwischen, und der Parser ändert nichts.',
    },
  },
  list: {
    element: {
      selector: 'app-item',
      template: '<ul>\n  <app-item />\n</ul>\n\n<!-- Template von app-item -->\n<li>Eins</li>',
      html: '<ul><app-item><li>Eins</li></app-item></ul>',
      result: 'Der Parser ändert nichts, also meldet auch niemand etwas. Ungültig ist es trotzdem: In ul gehören li.',
    },
    attribute: {
      selector: 'li[app-item]',
      template: '<ul>\n  <li app-item></li>\n</ul>\n\n<!-- Template von li[app-item] -->\nEins',
      html: '<ul><li app-item="">Eins</li></ul>',
      result: 'Das li ist selbst der Host. Die Liste ist gültig.',
    },
  },
};

export function AngularHostDemo() {
  const [place, setPlace] = useState<Place>('table');
  const [sel, setSel] = useState<Selector>('element');
  const [tree, setTree] = useState<TreeNode[] | null>(null);
  const item = HOSTS[place][sel];

  useEffect(() => {
    const root = parseHtml(PAGE(item.html)).getElementById('root');
    setTree(root ? toTree(root.childNodes).tree : []);
  }, [item.html]);

  return (
    <MiniPlayground
      title="Wohin mit dem Host-Element?"
      task="Ändere den Selektor der Komponente und schau, wo der Host im DOM landet."
      onReset={() => {
        setPlace('table');
        setSel('element');
      }}
      controls={
        <>
          <Segmented label="Die Komponente steht in einer" value={place} options={PLACE_OPTIONS} onChange={setPlace} />
          <Segmented
            label="selector"
            value={sel}
            options={[
              { value: 'element' as const, label: HOSTS[place].element.selector },
              { value: 'attribute' as const, label: HOSTS[place].attribute.selector },
            ]}
            onChange={setSel}
          />
        </>
      }
      result={item.result}
      details={[
        { label: 'Template', content: <MiniCode lang="html" label="Angular-Template" code={item.template} /> },
        {
          label: 'Server-HTML',
          content: (
            <>
              <MiniCode lang="html" label="Server-HTML" code={item.html} />
              <p>Angular läuft in dieser Demo nicht. Das HTML ist von Hand geschrieben und vereinfacht, den Baum baut dein Browser.</p>
            </>
          ),
        },
      ]}
    >
      <div>
        <PartTitle>Server-HTML nach dem Parser</PartTitle>
        <DomTree tree={tree} label="DOM nach dem Parsen" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Was React ins DOM schreibt ---------- */

// Eigenes Element mit Property im Konstruktor: React 19 setzt dann die Property statt des Attributs.
if (typeof window !== 'undefined' && !window.customElements.get('hif-defined-list')) {
  window.customElements.define(
    'hif-defined-list',
    class extends HTMLElement {
      items: unknown = undefined;
    },
  );
}

/** Werte so zeigen, wie die Konsole sie zeigt */
function fmt(v: unknown): string {
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.join(', ')}]`;
  if (typeof v === 'function') return 'eine Funktion';
  return String(v);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEl = any;
type Ref = (el: Element | null) => void;

interface Write {
  jsx: string;
  angular: string;
  render: (ref: Ref, id: string) => ReactElement;
  /** Name des Attributs im DOM */
  attr: string;
  /** Name und Wert der Property */
  prop?: [string, (el: AnyEl) => unknown];
  note: ReactNode;
}

const WRITES = {
  className: {
    jsx: '<span className="neu">',
    angular: 'class="neu"',
    render: (ref) => (
      <span ref={ref} className="neu">
        Text
      </span>
    ),
    attr: 'class',
    prop: ['className', (el) => el.className],
    note: 'JSX nimmt den Namen der Property. Im DOM steht class.',
  },
  htmlFor: {
    jsx: '<label htmlFor={id}>',
    angular: 'for="name"',
    render: (ref, id) => (
      <>
        <label ref={ref} htmlFor={`${id}name`}>
          Name
        </label>{' '}
        <input id={`${id}name`} size={8} />
      </>
    ),
    attr: 'for',
    prop: ['htmlFor', (el) => el.htmlFor],
    note: 'Auch hier steht im JSX der Property-Name und im DOM das Attribut for.',
  },
  strokeWidth: {
    jsx: '<circle strokeWidth={2} />',
    angular: '[attr.stroke-width]="2"',
    render: (ref) => (
      <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
        <circle ref={ref} cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth={2} />
      </svg>
    ),
    attr: 'stroke-width',
    note: 'SVG-Attribute schreibst du in camelCase. Im DOM haben sie ihren Bindestrich.',
  },
  style: {
    jsx: '<span style={{ paddingLeft: 8 }}>',
    angular: '[style.padding-left.px]="8"',
    render: (ref) => (
      <span ref={ref} style={{ paddingLeft: 8 }}>
        Text
      </span>
    ),
    attr: 'style',
    prop: ['style.paddingLeft', (el) => el.style.paddingLeft],
    note: 'Aus der Zahl 8 werden 8px. Einheitenlose Eigenschaften wie lineHeight bekommen kein px.',
  },
  disabled: {
    jsx: '<button disabled={false}>',
    angular: '[disabled]="false"',
    render: (ref) => (
      <button ref={ref} type="button" disabled={false}>
        Senden
      </button>
    ),
    attr: 'disabled',
    prop: ['disabled', (el) => el.disabled],
    note: 'false entfernt das Attribut ganz. In HTML wäre disabled="false" gesperrt.',
  },
  'aria-hidden': {
    jsx: '<span aria-hidden={false}>',
    angular: '[attr.aria-hidden]="false"',
    render: (ref) => (
      <span ref={ref} aria-hidden={false}>
        Text
      </span>
    ),
    attr: 'aria-hidden',
    prop: ['ariaHidden', (el) => el.ariaHidden],
    note: 'false wird zu Text, das Attribut bleibt stehen. Zum Entfernen gibst du undefined.',
  },
  'data-active': {
    jsx: '<span data-active={true}>',
    angular: '[attr.data-active]="true"',
    render: (ref) => (
      <span ref={ref} data-active={true}>
        Text
      </span>
    ),
    attr: 'data-active',
    prop: ['dataset.active', (el) => el.dataset.active],
    note: 'data-* schreibst du wie in HTML. Der Wert wird ein String.',
  },
  value: {
    jsx: '<input value="Anna" readOnly />',
    angular: '[value]="name"',
    render: (ref) => <input ref={ref} value="Anna" readOnly size={8} aria-label="Name" />,
    attr: 'value',
    prop: ['value', (el) => el.value],
    note: 'Kontrolliert: React erzwingt die Property. Das Attribut schreibt es nebenbei mit.',
  },
  checked: {
    jsx: '<input type="checkbox" checked readOnly />',
    angular: '[checked]="true"',
    render: (ref) => <input ref={ref} type="checkbox" checked readOnly aria-label="Newsletter" />,
    attr: 'checked',
    prop: ['checked', (el) => el.checked],
    note: 'Checkboxen steuerst du mit checked, nicht mit value.',
  },
  key: {
    jsx: '<li key="a1">',
    angular: '@for (…; track item.id)',
    render: (ref) => (
      <ul>
        <li ref={ref} key="a1">
          Eintrag
        </li>
      </ul>
    ),
    attr: 'key',
    note: 'key ist nur ein Hinweis für React. Im DOM kommt er nicht an.',
  },
  onClick: {
    jsx: '<button onClick={save}>',
    angular: '(click)="save()"',
    render: (ref) => (
      <button ref={ref} type="button" onClick={() => undefined}>
        Sichern
      </button>
    ),
    attr: 'onclick',
    prop: ['onclick', (el) => el.onclick],
    note: 'Dein Handler läuft über Reacts Event-System. Die Funktion in onclick ist ein internes Detail.',
  },
  'items, Element nicht definiert': {
    jsx: '<my-list items={[1, 2, 3]} />',
    angular: '[items]="list"',
    render: (ref) => createElement('hif-undefined-list', { ref, items: [1, 2, 3] }, 'Custom Element'),
    attr: 'items',
    prop: ['items', (el) => el.items],
    note: 'Das Element kennt keine Property items. React schreibt ein Attribut, das Array wird zu Text.',
  },
  'items, Element definiert': {
    jsx: '<my-list items={[1, 2, 3]} />',
    angular: '[items]="list"',
    render: (ref) => createElement('hif-defined-list', { ref, items: [1, 2, 3] }, 'Custom Element'),
    attr: 'items',
    prop: ['items', (el) => el.items],
    note: 'Das Element hat eine Property items. React setzt sie, das Array bleibt ein Array.',
  },
} satisfies Record<string, Write>;

type WriteId = keyof typeof WRITES;
const WRITE_OPTIONS = (Object.keys(WRITES) as WriteId[]).map((value) => ({ value, label: value }));

export function ReactWritesDemo() {
  const [id, setId] = useState<WriteId>('aria-hidden');
  const [ready, setReady] = useState(false);
  const [m, setM] = useState<{ id: WriteId; attr: string | null; prop: string | null } | null>(null);
  const uid = useId();
  const w: Write = WRITES[id];

  // Custom Elements gibt es erst im Browser. Deshalb erst nach dem Laden rendern.
  useEffect(() => setReady(true), []);

  const measure = useCallback(
    (el: Element | null) => {
      if (!el) return;
      const x: Write = WRITES[id];
      setM({ id, attr: el.getAttribute(x.attr), prop: x.prop ? fmt(x.prop[1](el)) : null });
    },
    [id],
  );

  const now = m?.id === id ? m : null;
  return (
    <MiniPlayground
      title="Was React ins DOM schreibt"
      task="Wähl einen Prop und sag vorher, welches Attribut im DOM steht."
      onReset={() => setId('aria-hidden')}
      controls={<Select label="Prop" value={id} options={WRITE_OPTIONS} onChange={setId} />}
      result={w.note}
      details={[
        {
          label: 'In Angular',
          content: (
            <>
              <MiniCode lang="html" label="Angular-Template" code={w.angular} />
              <p>So schreibst du es in Angular. Gemessen ist nur React {reactVersion} im Browser.</p>
            </>
          ),
        },
      ]}
    >
      <pre className="hif-jsx">
        <code>{w.jsx}</code>
      </pre>
      <div className="hif-object" role="group" aria-label="Das gerenderte Element">
        {ready && <div key={id}>{w.render(measure, uid)}</div>}
      </div>
      <Facts
        items={[
          { label: 'Attribut im DOM', value: now ? (now.attr === null ? `kein ${w.attr}` : `${w.attr}="${now.attr}"`) : '…' },
          { label: w.prop ? `Property ${w.prop[0]}` : 'Property', value: now ? (now.prop ?? '–') : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
