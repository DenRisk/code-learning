'use client';

import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/content-model.css';

// Drei kleine Demos zur Lektion „Verschachtelung und Content-Modelle“.
// Die Urteile kommen aus festen Regeln (geprüft gegen WHATWG HTML, Stand Dezember 2026).
// Die Bäume baut der Browser live in einem eigenen Dokument, in dem keine Skripte laufen.

interface TNode {
  name: string;
  text: string;
  children: TNode[];
}

/** DOMParser gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert. */
function useReady() {
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);
  return ready;
}

function toTree(el: Element): TNode {
  return {
    name: el.localName,
    text: Array.from(el.childNodes)
      .filter((n) => n.nodeType === Node.TEXT_NODE)
      .map((n) => n.textContent ?? '')
      .join(''),
    children: Array.from(el.children).map(toTree),
  };
}

function parseHtml(source: string) {
  return new DOMParser().parseFromString(`<!DOCTYPE html><body>${source}`, 'text/html').body;
}

function Tree({ nodes, label }: { nodes: TNode[] | null; label: string }) {
  return (
    <div className="cm-tree" role="group" aria-label={label}>
      <p className="cm-tree-head">{label}</p>
      {nodes ? <Branch nodes={nodes} /> : <p>…</p>}
    </div>
  );
}

function Branch({ nodes }: { nodes: TNode[] }) {
  return (
    <ul>
      {nodes.map((n, i) => (
        <li key={i}>
          <span className="cm-tag">{n.name}</span>
          {n.text && <span className="cm-str"> „{n.text}“</span>}
          {!n.text && n.children.length === 0 && n.name !== 'input' && <span className="cm-meta"> leer</span>}
          {n.children.length > 0 && <Branch nodes={n.children} />}
        </li>
      ))}
    </ul>
  );
}

/* ---------- 1. a übernimmt die Regeln von außen ---------- */

type Outer = 'div' | 'p';
type Inner = 'h3' | 'span' | 'button';
const OUTER_OPTIONS = [
  { value: 'div' as const, label: 'div' },
  { value: 'p' as const, label: 'p' },
];
const INNER_OPTIONS = [
  { value: 'h3' as const, label: 'h3' },
  { value: 'span' as const, label: 'span' },
  { value: 'button' as const, label: 'button' },
];
const INNER_KIND: Record<Inner, string> = {
  h3: 'Flow, nicht Phrasing',
  span: 'Phrasing, also auch Flow',
  button: 'Phrasing und interaktiv',
};

export function TransparentDemo() {
  const [outer, setOuter] = useState<Outer>('div');
  const [inner, setInner] = useState<Inner>('h3');
  const ready = useReady();
  const model = outer === 'div' ? 'Flow Content' : 'Phrasing Content';
  const valid = inner === 'span' || (inner === 'h3' && outer === 'div');
  const source = `<${outer}><a href="/schuh"><${inner}>Laufschuh</${inner}></a></${outer}>`;
  const tree = useMemo(() => (ready ? Array.from(parseHtml(source).children).map(toTree) : null), [ready, source]);

  let result: ReactNode;
  if (inner === 'button') result = 'Verboten, egal wo der Link steht. In a darf nichts Interaktives stecken.';
  else if (inner === 'span') result = 'Erlaubt. Phrasing Content passt in beide Elemente.';
  else if (valid) result = 'Erlaubt. Das div lässt Überschriften zu, und der Link übernimmt diese Regel.';
  else result = 'Verboten. Das p lässt nur Phrasing Content zu, und der Link übernimmt diese Regel.';

  return (
    <MiniPlayground
      title="Was darf in den Link?"
      task="Lass die Überschrift im Link und tausch nur das Element außen herum."
      onReset={() => {
        setOuter('div');
        setInner('h3');
      }}
      controls={
        <>
          <Segmented label="Der Link steht in" value={outer} options={OUTER_OPTIONS} onChange={setOuter} />
          <Segmented label="Im Link steckt" value={inner} options={INNER_OPTIONS} onChange={setInner} />
        </>
      }
      result={result}
      details={[
        { label: 'Code', content: <MiniCode lang="html" code={source} /> },
        { label: 'DOM-Baum', content: <Tree nodes={tree} label="Das baut der Parser" /> },
      ]}
    >
      <div className="cm-box">
        <p>
          <code>{outer}</code> erlaubt {outer === 'p' && 'nur '}
          {model}
        </p>
        <div className="cm-box cm-box--a">
          <p>
            <code>a</code> übernimmt das: {outer === 'p' && 'nur '}
            {model}
          </p>
          <div className={`cm-box ${valid ? 'cm-box--ok' : 'cm-box--bad'}`}>
            <p>
              <code>{inner}</code> ist {INNER_KIND[inner]}
            </p>
            <p className="cm-mark">{valid ? '✓ erlaubt' : '✗ verboten'}</p>
          </div>
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Regel und Parser im Vergleich ---------- */

const PARENTS = ['p', 'span', 'h2', 'a', 'button', 'label', 'ul', 'li', 'div', 'table'] as const;
const CHILDREN = ['div', 'p', 'span', 'a', 'button', 'input', 'ul', 'li', 'h2'] as const;
type Parent = (typeof PARENTS)[number];
type Child = (typeof CHILDREN)[number];

const CHILD_MARKUP: Record<Child, string> = {
  div: '<div>Block</div>',
  p: '<p>Absatz</p>',
  span: '<span>Text</span>',
  a: '<a href="/hilfe">Link</a>',
  button: '<button type="button">Knopf</button>',
  input: '<input name="q">',
  ul: '<ul><li>Punkt</li></ul>',
  li: '<li>Punkt</li>',
  h2: '<h2>Titel</h2>',
};

function markup(parent: Parent, child: Child): string {
  const c = CHILD_MARKUP[child];
  if (parent === 'a') return `<a href="/">${c}</a>`;
  if (parent === 'button') return `<button type="button">${c}</button>`;
  // li steht in einem ul, weil es nur in Listen erlaubt ist
  if (parent === 'li') return `<ul><li>${c}</li></ul>`;
  return `<${parent}>${c}</${parent}>`;
}

const PHRASING = new Set<Child>(['span', 'a', 'button', 'input']);
const INTERACTIVE = new Set<Child>(['a', 'button', 'input']);

/** Urteil nach dem Content-Modell des Elternelements. a steht dabei direkt im body, dort gilt Flow Content. */
function judge(parent: Parent, child: Child): [boolean, string] {
  if (parent === 'ul') return child === 'li' ? [true, 'ul erlaubt li.'] : [false, 'ul erlaubt als Kinder nur li.'];
  if (parent === 'table') return [false, 'table erlaubt nur Tabellenteile wie tr.'];
  if (child === 'li') return [false, 'li gehört direkt in eine Liste.'];
  if (parent === 'div' || parent === 'li') return [true, `${parent} erlaubt Flow Content.`];
  if (parent === 'a' && child === 'a') return [false, 'In a darf kein weiteres a stecken.'];
  if ((parent === 'a' || parent === 'button') && INTERACTIVE.has(child)) return [false, `In ${parent} darf nichts Interaktives stecken.`];
  if (parent === 'a') return [true, 'a übernimmt die Regel von außen. Im body ist Flow Content erlaubt.'];
  if (!PHRASING.has(child)) return [false, `${parent} erlaubt nur Phrasing Content.`];
  if (parent === 'label' && child !== 'span' && child !== 'a') return [true, 'label erlaubt ein Feld, mehr nicht.'];
  return [true, `${parent} erlaubt Phrasing Content.`];
}

export function VerschachtelungDemo() {
  const [parent, setParent] = useState<Parent>('p');
  const [child, setChild] = useState<Child>('div');
  const ready = useReady();
  const source = markup(parent, child);
  const [valid, why] = judge(parent, child);
  const m = useMemo(() => {
    if (!ready) return null;
    const body = parseHtml(source);
    return { tree: Array.from(body.children).map(toTree), html: body.innerHTML, kept: body.innerHTML === source };
  }, [ready, source]);

  return (
    <div className="cm-play">
      <MiniPlayground
        title="Darf das da rein?"
        task="Such eine Kombination, die verboten ist und trotzdem stehen bleibt."
        onReset={() => {
          setParent('p');
          setChild('div');
        }}
        controls={
          <div className="cm-two">
            <Select label="Außen" value={parent} options={PARENTS.map((p) => ({ value: p, label: p }))} onChange={setParent} />
            <Select label="Innen" value={child} options={CHILDREN.map((c) => ({ value: c, label: c }))} onChange={setChild} />
          </div>
        }
        result={
          <>
            {why}{' '}
            {m &&
              (!m.kept
                ? 'Der Parser baut um, der DOM passt nicht mehr zu deinem Code.'
                : valid
                  ? 'Der DOM entspricht deinem Code.'
                  : 'Der Browser lässt den Fehler stehen und meldet nichts.')}
          </>
        }
        details={[
          {
            label: 'Code',
            content: (
              <>
                <MiniCode lang="html" code={source} label="Dein HTML" />
                <MiniCode lang="html" code={m?.html ?? ''} label="Aus dem DOM gelesen" />
              </>
            ),
          },
        ]}
      >
        <Facts
          items={[
            { label: `${child} in ${parent}`, value: valid ? 'erlaubt' : 'verboten', tone: valid ? 'good' : 'bad' },
            { label: 'Parser', value: m ? (m.kept ? 'übernimmt es' : 'baut um') : '…', tone: m ? (m.kept ? 'good' : 'bad') : undefined },
          ]}
        />
        <Tree nodes={m?.tree ?? null} label="Das steht im DOM" />
      </MiniPlayground>
    </div>
  );
}

/* ---------- 3. createElement gegen Parser ---------- */

const PAIRS = [
  { value: 'p-div', label: 'div in p' },
  { value: 'a-a', label: 'a in a' },
  { value: 'button-button', label: 'button in button' },
  { value: 'span-div', label: 'div in span' },
  { value: 'a-button', label: 'button in a' },
] as const;
type Pair = (typeof PAIRS)[number]['value'];

export function HydrationDemo() {
  const [pair, setPair] = useState<Pair>('p-div');
  const ready = useReady();
  const [outer, inner] = pair.split('-');
  const tag = (n: string) => (n === 'a' ? '<a href="/">' : `<${n}>`);
  const source = `${tag(outer)}${tag(inner)}Neu</${inner}></${outer}>`;

  const m = useMemo(() => {
    if (!ready) return null;
    const doc = document.implementation.createHTMLDocument('');
    const make = (n: string) => {
      const el = doc.createElement(n);
      if (n === 'a') el.setAttribute('href', '/');
      return el;
    };
    const o = make(outer);
    const i = make(inner);
    i.textContent = 'Neu';
    o.append(i);
    const body = parseHtml(source);
    return { built: [toTree(o)], parsed: Array.from(body.children).map(toTree), same: body.innerHTML === o.outerHTML };
  }, [ready, source, outer, inner]);

  return (
    <MiniPlayground
      title="Zwei Wege, zwei Bäume?"
      task="Bei welchen Kombinationen kommt auf beiden Wegen derselbe Baum heraus?"
      onReset={() => setPair('p-div')}
      controls={<Select label="Verschachtelung in JSX" value={pair} options={PAIRS} onChange={setPair} />}
      result={
        m &&
        (m.same
          ? 'Beide Bäume sind gleich, also gibt es keinen Hydration-Fehler. Verboten ist die Verschachtelung trotzdem.'
          : 'Die Bäume sind verschieden. React erwartet den linken und findet den rechten: Hydration-Fehler.')
      }
      details={[
        {
          label: 'So ist das gebaut',
          content: (
            <>
              <MiniCode lang="html" code={source} label="HTML vom Server" />
              <p>
                In der Demo läuft kein React. Links entstehen die Elemente mit <code>createElement</code>, wie React es im Browser
                macht. Rechts liest der Parser das HTML.
              </p>
            </>
          ),
        },
      ]}
    >
      <div className="cm-two">
        <Tree nodes={m?.built ?? null} label="createElement" />
        <Tree nodes={m?.parsed ?? null} label="HTML-Parser" />
      </div>
    </MiniPlayground>
  );
}
