'use client';

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/content-model.css';

// „Darf das da rein?“ – Elternelement und Kindelement wählen.
// 1. Urteil aus einer kleinen, von Hand geschriebenen Tabelle (geprüft gegen WHATWG HTML, Stand Dezember 2026).
// 2. Was der Parser des Browsers wirklich daraus baut: live mit DOMParser in einem eigenen, inerten Dokument.
// Das erzeugte HTML landet nie im Dokument der Lern-Seite. Der Baum wird als React-Text gerendert.

const PARENTS = ['p', 'a', 'button', 'ul', 'li', 'label', 'h2', 'span', 'div', 'form', 'table', 'picture', 'details'] as const;
const CHILDREN = ['div', 'p', 'a', 'button', 'input', 'img', 'ul', 'li', 'h2', 'span', 'section', 'summary', 'label'] as const;
type Parent = (typeof PARENTS)[number];
type Child = (typeof CHILDREN)[number];

type Verdict = 'ok' | 'bad' | 'cond';

interface ParentInfo {
  /** Wortlaut der Zeile „Content model:“ in der Spezifikation (ggf. gekürzt) */
  model: string;
  /** Kurz auf Deutsch */
  modelDe: string;
  /** Annahme über den Kontext, falls das Urteil davon abhängt */
  context?: string;
  open: string;
  close: string;
}

// Wortlaut aus https://html.spec.whatwg.org/multipage/ (jeweils „Content model:“ des Elements)
const PARENT_INFO: Record<Parent, ParentInfo> = {
  p: { model: 'Phrasing content.', modelDe: 'Nur Phrasing Content (Text und textnahe Elemente).', open: '<p>', close: '</p>' },
  a: {
    model:
      'Transparent, but there must be no interactive content descendant, a element descendant, or descendant with the tabindex attribute specified.',
    modelDe:
      'Transparent: Es gilt das Content-Modell des Elternelements von a. Dazu verboten: interaktive Inhalte, weitere a und Elemente mit tabindex.',
    context: 'Annahme: Das a hat ein href und steht dort, wo Flow Content erlaubt ist (hier direkt im body). Steht es in einem p, gilt nur Phrasing Content.',
    open: '<a href="/">',
    close: '</a>',
  },
  button: {
    model:
      'Phrasing content, but there must be no interactive content descendant and no descendant with the tabindex attribute specified. (gekürzt: Sonderfall für button als erstes Kind von select)',
    modelDe: 'Phrasing Content, aber nichts Interaktives und kein Element mit tabindex.',
    open: '<button type="button">',
    close: '</button>',
  },
  ul: {
    model: 'Zero or more li and script-supporting elements.',
    modelDe: 'Nur li sowie script und template.',
    open: '<ul>',
    close: '</ul>',
  },
  li: {
    model: 'Flow content.',
    modelDe: 'Flow Content, also fast alles, was im body stehen darf.',
    context: 'Das li steht hier in einem ul, weil li nur in ol, ul und menu erlaubt ist.',
    open: '<ul><li>',
    close: '</li></ul>',
  },
  label: {
    model:
      "Phrasing content, but with no descendant labelable elements unless it is the element's labeled control, and no descendant label elements.",
    modelDe:
      'Phrasing Content. Höchstens ein beschriftbares Element (das beschriftete Feld selbst) und kein weiteres label.',
    open: '<label>',
    close: '</label>',
  },
  h2: { model: 'Phrasing content.', modelDe: 'Nur Phrasing Content.', open: '<h2>', close: '</h2>' },
  span: { model: 'Phrasing content.', modelDe: 'Nur Phrasing Content.', open: '<span>', close: '</span>' },
  div: {
    model: 'If the element is a child of a dl element: […] Otherwise, if the element is a descendant of an option element, an optgroup element, or a select element: transparent. Otherwise: flow content.',
    modelDe: 'Im Normalfall Flow Content. Sonderfälle gelten in dl und in select.',
    open: '<div>',
    close: '</div>',
  },
  form: {
    model: 'Flow content, but with no form element descendants.',
    modelDe: 'Flow Content, aber kein weiteres form darin.',
    open: '<form action="/suche">',
    close: '</form>',
  },
  table: {
    model:
      'In this order: optionally a caption element, followed by zero or more colgroup elements, followed optionally by a thead element, followed by either zero or more tbody elements or one or more tr elements, followed optionally by a tfoot element, optionally intermixed with one or more script-supporting elements.',
    modelDe: 'Nur Tabellenteile in fester Reihenfolge: caption, colgroup, thead, tbody oder tr, tfoot. Dazu script und template.',
    open: '<table>',
    close: '</table>',
  },
  picture: {
    model: 'Zero or more source elements, followed by one img element, optionally intermixed with script-supporting elements.',
    modelDe: 'Beliebig viele source, danach genau ein img. Dazu script und template.',
    open: '<picture>',
    close: '</picture>',
  },
  details: {
    model: 'One summary element followed by flow content.',
    modelDe: 'Zuerst ein summary, danach Flow Content.',
    context: 'Wenn du kein summary als Kind wählst, setzt die Demo ein summary davor, wie es das Content-Modell verlangt.',
    open: '<details>',
    close: '</details>',
  },
};

interface ChildInfo {
  /** Wortlaut der Zeile „Categories:“ (ggf. gekürzt) */
  categories: string;
  categoriesDe: string;
  markup: string;
}

const CHILD_INFO: Record<Child, ChildInfo> = {
  div: { categories: 'Flow content. Palpable content.', categoriesDe: 'Flow', markup: '<div>Block</div>' },
  p: { categories: 'Flow content. Palpable content.', categoriesDe: 'Flow', markup: '<p>Absatz</p>' },
  a: {
    categories: 'Flow content. Phrasing content. If the element has an href attribute: Interactive content. Palpable content.',
    categoriesDe: 'Flow, Phrasing, mit href auch Interaktiv',
    markup: '<a href="/hilfe">Link</a>',
  },
  button: {
    categories:
      'Flow content. Phrasing content. Interactive content. Listed, labelable, submittable, and autocapitalize-and-autocorrect inheriting form-associated element. Palpable content.',
    categoriesDe: 'Flow, Phrasing, Interaktiv, formularbezogen (u.a. beschriftbar)',
    markup: '<button type="button">Knopf</button>',
  },
  input: {
    categories:
      'Flow content. Phrasing content. If the type attribute is not in the Hidden state: Interactive content. […] Listed, labelable, submittable, resettable […] form-associated element. […]',
    categoriesDe: 'Flow, Phrasing, Interaktiv (außer type="hidden"), formularbezogen (u.a. beschriftbar)',
    markup: '<input name="q">',
  },
  img: {
    categories:
      'Flow content. Phrasing content. Embedded content. Form-associated element. If the element has a usemap or controls attribute: Interactive content. Palpable content.',
    categoriesDe: 'Flow, Phrasing, Embedded. Interaktiv nur mit bestimmten Attributen wie usemap',
    markup: '<img src="bild.png" alt="Bild">',
  },
  ul: {
    categories: "Flow content. If the element's children include at least one li element: Palpable content.",
    categoriesDe: 'Flow',
    markup: '<ul><li>Punkt</li></ul>',
  },
  li: {
    categories: 'None. (Contexts: Inside ol elements. Inside ul elements. Inside menu elements.)',
    categoriesDe: 'Keine Kategorie. Erlaubt nur in ol, ul und menu',
    markup: '<li>Punkt</li>',
  },
  h2: { categories: 'Flow content. Heading content. Palpable content.', categoriesDe: 'Flow, Heading', markup: '<h2>Titel</h2>' },
  span: { categories: 'Flow content. Phrasing content. Palpable content.', categoriesDe: 'Flow, Phrasing', markup: '<span>Text</span>' },
  section: {
    categories: 'Flow content. Sectioning content. Palpable content.',
    categoriesDe: 'Flow, Sectioning',
    markup: '<section>Abschnitt</section>',
  },
  summary: {
    categories: 'None. (Contexts: As the first child of a details element.)',
    categoriesDe: 'Keine Kategorie. Erlaubt nur als erstes Kind von details',
    markup: '<summary>Mehr</summary>',
  },
  label: {
    categories: 'Flow content. Phrasing content. Interactive content. Palpable content.',
    categoriesDe: 'Flow, Phrasing, Interaktiv',
    markup: '<label>Name</label>',
  },
};

// ---- Urteils-Tabelle ----
// Jeder Eintrag ist gegen „Content model“ des Elternelements und „Categories“/„Contexts“ des Kindes geprüft.
// Kurze Begründungen, damit die Tabelle lesbar bleibt.
type Entry = [Verdict, string];
const ok = (why: string): Entry => ['ok', why];
const bad = (why: string): Entry => ['bad', why];
const cond = (why: string): Entry => ['cond', why];

const PHR = (c: Child, p: string) => ok(`${c} ist Phrasing Content. ${p} erlaubt Phrasing Content.`);
const NOT_PHR = (c: Child, p: string) => bad(`${c} ist Flow Content, aber kein Phrasing Content. ${p} erlaubt nur Phrasing Content.`);
const FLOW = (c: Child, p: string) => ok(`${c} ist Flow Content. ${p} erlaubt Flow Content.`);
const LI = bad('li gehört zu keiner Kategorie und ist nur direkt in ol, ul und menu erlaubt.');
const SUMMARY = bad('summary ist nur als erstes Kind von details erlaubt.');
const H2_PHR = (p: string) => bad(`h2 ist Heading Content, kein Phrasing Content. ${p} erlaubt nur Phrasing Content.`);

const TABLE: Partial<Record<Parent, Partial<Record<Child, Entry>>>> = {
  p: {
    div: NOT_PHR('div', 'p'),
    p: NOT_PHR('p', 'p'),
    a: PHR('a', 'p'),
    button: PHR('button', 'p'),
    input: PHR('input', 'p'),
    img: PHR('img', 'p'),
    ul: NOT_PHR('ul', 'p'),
    li: LI,
    h2: H2_PHR('p'),
    span: PHR('span', 'p'),
    section: NOT_PHR('section', 'p'),
    summary: SUMMARY,
    label: PHR('label', 'p'),
  },
  a: {
    div: ok('a ist transparent. Im body gilt Flow Content, und div ist Flow Content ohne Interaktivität.'),
    p: ok('a ist transparent. Im body gilt Flow Content, und p ist Flow Content.'),
    a: bad('Das Content-Modell von a verbietet a-Nachfahren ausdrücklich.'),
    button: bad('button ist Interactive Content. In a sind keine interaktiven Nachfahren erlaubt.'),
    input: bad('input (außer type="hidden") ist Interactive Content. In a sind keine interaktiven Nachfahren erlaubt.'),
    img: ok('img ohne usemap ist nicht interaktiv. Durch die Transparenz gilt hier Flow Content.'),
    ul: ok('a ist transparent. Im body gilt Flow Content, und ul ist Flow Content.'),
    li: LI,
    h2: ok('a ist transparent. Im body gilt Flow Content, und h2 ist Flow Content.'),
    span: ok('span ist Phrasing und damit auch Flow Content, nicht interaktiv.'),
    section: ok('a ist transparent. Im body gilt Flow Content, und section ist Flow Content.'),
    summary: SUMMARY,
    label: bad('label ist Interactive Content. In a sind keine interaktiven Nachfahren erlaubt.'),
  },
  button: {
    div: NOT_PHR('div', 'button'),
    p: NOT_PHR('p', 'button'),
    a: bad('a mit href ist Interactive Content. In button sind keine interaktiven Nachfahren erlaubt.'),
    button: bad('button ist Interactive Content. In button sind keine interaktiven Nachfahren erlaubt.'),
    input: bad('input ist Interactive Content. In button sind keine interaktiven Nachfahren erlaubt.'),
    img: ok('img ist Phrasing Content und ohne usemap nicht interaktiv.'),
    ul: NOT_PHR('ul', 'button'),
    li: LI,
    h2: H2_PHR('button'),
    span: ok('span ist Phrasing Content und nicht interaktiv.'),
    section: NOT_PHR('section', 'button'),
    summary: SUMMARY,
    label: bad('label ist Interactive Content. In button sind keine interaktiven Nachfahren erlaubt.'),
  },
  ul: Object.fromEntries(
    CHILDREN.map((c) => [c, c === 'li' ? ok('ul erlaubt li als Kinder.') : bad(`ul erlaubt als Kinder nur li, script und template, kein ${c}.`)]),
  ),
  li: {
    div: FLOW('div', 'li'),
    p: FLOW('p', 'li'),
    a: FLOW('a', 'li'),
    button: FLOW('button', 'li'),
    input: FLOW('input', 'li'),
    img: FLOW('img', 'li'),
    ul: ok('ul ist Flow Content. So entstehen verschachtelte Listen.'),
    li: bad('li ist nur direkt in ol, ul und menu erlaubt, nicht direkt in einem anderen li.'),
    h2: FLOW('h2', 'li'),
    span: FLOW('span', 'li'),
    section: FLOW('section', 'li'),
    summary: SUMMARY,
    label: FLOW('label', 'li'),
  },
  label: {
    div: NOT_PHR('div', 'label'),
    p: NOT_PHR('p', 'label'),
    a: ok('a ist Phrasing Content und kein beschriftbares Element. Das Content-Modell von label verbietet es nicht.'),
    button: cond('Gültig, solange button das einzige beschriftbare Element darin ist. Dann ist es das beschriftete Feld (labeled control).'),
    input: cond('Gültig, solange input das einzige beschriftbare Element darin ist. Dann ist es das beschriftete Feld. Das ist das übliche Muster.'),
    img: PHR('img', 'label'),
    ul: NOT_PHR('ul', 'label'),
    li: LI,
    h2: H2_PHR('label'),
    span: PHR('span', 'label'),
    section: NOT_PHR('section', 'label'),
    summary: SUMMARY,
    label: bad('Das Content-Modell von label verbietet label-Nachfahren.'),
  },
  h2: {
    div: NOT_PHR('div', 'h2'),
    p: NOT_PHR('p', 'h2'),
    a: PHR('a', 'h2'),
    button: PHR('button', 'h2'),
    input: PHR('input', 'h2'),
    img: PHR('img', 'h2'),
    ul: NOT_PHR('ul', 'h2'),
    li: LI,
    h2: H2_PHR('h2'),
    span: PHR('span', 'h2'),
    section: NOT_PHR('section', 'h2'),
    summary: SUMMARY,
    label: PHR('label', 'h2'),
  },
  span: {
    div: NOT_PHR('div', 'span'),
    p: NOT_PHR('p', 'span'),
    a: PHR('a', 'span'),
    button: PHR('button', 'span'),
    input: PHR('input', 'span'),
    img: PHR('img', 'span'),
    ul: NOT_PHR('ul', 'span'),
    li: LI,
    h2: H2_PHR('span'),
    span: PHR('span', 'span'),
    section: NOT_PHR('section', 'span'),
    summary: SUMMARY,
    label: PHR('label', 'span'),
  },
  div: {
    div: FLOW('div', 'div'),
    p: FLOW('p', 'div'),
    a: FLOW('a', 'div'),
    button: FLOW('button', 'div'),
    input: FLOW('input', 'div'),
    img: FLOW('img', 'div'),
    ul: FLOW('ul', 'div'),
    li: LI,
    h2: FLOW('h2', 'div'),
    span: FLOW('span', 'div'),
    section: FLOW('section', 'div'),
    summary: SUMMARY,
    label: FLOW('label', 'div'),
  },
  form: {
    div: FLOW('div', 'form'),
    p: FLOW('p', 'form'),
    a: FLOW('a', 'form'),
    button: FLOW('button', 'form'),
    input: FLOW('input', 'form'),
    img: FLOW('img', 'form'),
    ul: FLOW('ul', 'form'),
    li: LI,
    h2: FLOW('h2', 'form'),
    span: FLOW('span', 'form'),
    section: FLOW('section', 'form'),
    summary: SUMMARY,
    label: FLOW('label', 'form'),
  },
  table: Object.fromEntries(
    CHILDREN.map((c) => [c, bad(`table erlaubt nur caption, colgroup, thead, tbody, tr, tfoot sowie script und template. ${c} gehört nicht dazu.`)]),
  ),
  picture: Object.fromEntries(
    CHILDREN.map((c) =>
      [c, c === 'img' ? ok('picture verlangt genau ein img (nach optionalen source).') : bad(`picture erlaubt nur source, ein img sowie script und template, kein ${c}.`)],
    ),
  ),
  details: {
    div: FLOW('div', 'details nach dem summary'),
    p: FLOW('p', 'details nach dem summary'),
    a: FLOW('a', 'details nach dem summary'),
    button: FLOW('button', 'details nach dem summary'),
    input: FLOW('input', 'details nach dem summary'),
    img: FLOW('img', 'details nach dem summary'),
    ul: FLOW('ul', 'details nach dem summary'),
    li: LI,
    h2: FLOW('h2', 'details nach dem summary'),
    span: FLOW('span', 'details nach dem summary'),
    section: FLOW('section', 'details nach dem summary'),
    summary: ok('details verlangt genau ein summary als erstes Kind.'),
    label: FLOW('label', 'details nach dem summary'),
  },
};

const VERDICT_LABEL: Record<Verdict | 'none', string> = {
  ok: 'Gültig',
  bad: 'Ungültig',
  cond: 'Gültig mit Bedingung',
  none: 'Nicht in dieser Tabelle',
};

// ---- Parser-Regeln, die bei den umgebauten Kombinationen greifen (WHATWG HTML, 13.2.6.4.7 „in body“, „in table“) ----
const CLOSES_P = new Set<Child>(['div', 'p', 'ul', 'section', 'summary']);

function parserRule(parent: Parent, child: Child): ReactNode {
  if (parent === 'table') {
    return (
      <>
        Im Modus „in table“ ist <code>{`<${child}>`}</code> nicht vorgesehen. Der Parser meldet einen Parse-Fehler und setzt das
        Element per <strong>Foster Parenting</strong> vor die Tabelle.
      </>
    );
  }
  if (parent === 'p' && CLOSES_P.has(child)) {
    return (
      <>
        Ein <code>{`<${child}>`}</code>-Start-Tag schließt ein offenes <code>p</code>. Das Element landet neben dem Absatz. Das übrige{' '}
        <code>{'</p>'}</code> findet kein offenes <code>p</code> mehr und erzeugt ein leeres <code>{'<p></p>'}</code>.
      </>
    );
  }
  if (parent === 'p' && (child === 'h2' || child === 'li')) {
    return (
      <>
        Auch ein <code>{`<${child}>`}</code>-Start-Tag schließt laut Parser-Regeln zuerst ein offenes <code>p</code>. Das übrige{' '}
        <code>{'</p>'}</code> erzeugt ein leeres <code>{'<p></p>'}</code>.
      </>
    );
  }
  if (parent === 'a' && child === 'a') {
    return (
      <>
        Ein <code>{'<a>'}</code>-Start-Tag, während noch ein <code>a</code> offen ist: Parse-Fehler. Der Adoption Agency Algorithm schließt
        das erste <code>a</code>. Die Links stehen danach nebeneinander.
      </>
    );
  }
  if (parent === 'button' && child === 'button') {
    return (
      <>
        Ein <code>{'<button>'}</code>-Start-Tag, während ein <code>button</code> offen ist: Parse-Fehler. Der Parser schließt das erste{' '}
        <code>button</code>.
      </>
    );
  }
  if (parent === 'li' && child === 'li') {
    return (
      <>
        Ein <code>{'<li>'}</code>-Start-Tag schließt ein offenes <code>li</code>. Aus „li in li“ werden zwei Geschwister.
      </>
    );
  }
  if (parent === 'h2' && child === 'h2') {
    return (
      <>
        Ein Überschrift-Start-Tag, während eine Überschrift der aktuelle Knoten ist: Parse-Fehler. Der Parser schließt die erste.
      </>
    );
  }
  return null;
}

// ---- Parsen ----
interface TNode {
  key: string;
  kind: 'element' | 'text';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TNode[];
}

function convert(node: Node, key: string): TNode | null {
  if (node.nodeType === Node.TEXT_NODE) {
    return { key, kind: 'text', name: '#text', attrs: [], text: node.textContent ?? '', children: [] };
  }
  if (node.nodeType !== Node.ELEMENT_NODE) return null;
  const el = node as Element;
  return {
    key,
    kind: 'element',
    name: el.localName,
    attrs: Array.from(el.attributes).map((a) => [a.name, a.value] as [string, string]),
    text: '',
    children: Array.from(el.childNodes)
      .map((c, i) => convert(c, `${key}.${i}`))
      .filter((c): c is TNode => c !== null),
  };
}

function buildSource(parent: Parent, child: Child): string {
  const p = PARENT_INFO[parent];
  let inner = CHILD_INFO[child].markup;
  if (parent === 'details' && child !== 'summary') inner = `<summary>Mehr</summary>${inner}`;
  return `${p.open}${inner}${p.close}`;
}

interface Parsed {
  tree: TNode;
  serialized: string;
  childInParent: boolean;
  elements: number;
}

function parse(source: string, parent: Parent, child: Child): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  // Eigenes Dokument ohne Browsing Context: Skripte laufen nicht (MDN). DOCTYPE = Standards-Modus.
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${source}`, 'text/html');
  // Das Elternelement im DOM: das erste Element mit diesem Namen (bei li das li im ul)
  const parentEl = parent === 'li' ? doc.body.querySelector('ul > li') : doc.body.querySelector(parent);
  const childInParent = !!parentEl && Array.from(parentEl.children).some((c) => c.localName === child);
  return {
    tree: convert(doc.body, 'b')!,
    serialized: doc.body.innerHTML,
    childInParent,
    elements: doc.body.querySelectorAll('*').length,
  };
}

function TreeItem({ node }: { node: TNode }) {
  const label =
    node.kind === 'element' ? (
      <span>
        <span className="cm-punct">&lt;</span>
        <span className="cm-tag">{node.name}</span>
        {node.attrs.map(([n, v]) => (
          <span key={n}>
            {' '}
            <span className="cm-attr">{n}</span>
            <span className="cm-punct">=</span>
            <span className="cm-str">&quot;{v}&quot;</span>
          </span>
        ))}
        <span className="cm-punct">&gt;</span>
      </span>
    ) : (
      <span>
        <span className="cm-meta">#text</span> <span className="cm-str">&quot;{node.text}&quot;</span>
      </span>
    );
  return (
    <li>
      {label}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <TreeItem key={c.key} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

// ---- Beispiele ----
const PRESETS: { id: string; label: string; parent: Parent; child: Child }[] = [
  { id: 'p-div', label: 'div in p', parent: 'p', child: 'div' },
  { id: 'span-div', label: 'div in span', parent: 'span', child: 'div' },
  { id: 'a-div', label: 'div in a', parent: 'a', child: 'div' },
  { id: 'a-button', label: 'button in a', parent: 'a', child: 'button' },
  { id: 'a-a', label: 'a in a', parent: 'a', child: 'a' },
  { id: 'button-div', label: 'div in button', parent: 'button', child: 'div' },
  { id: 'ul-div', label: 'div in ul', parent: 'ul', child: 'div' },
  { id: 'div-li', label: 'li in div', parent: 'div', child: 'li' },
  { id: 'table-div', label: 'div in table', parent: 'table', child: 'div' },
  { id: 'label-input', label: 'input in label', parent: 'label', child: 'input' },
];
const CUSTOM = 'eigene';
const START = { parent: 'p' as Parent, child: 'div' as Child };

export default function ContentModelPlayground() {
  const [s, setS] = useState(START);
  const [ready, setReady] = useState(false);
  const treeId = useId();
  const verdictId = useId();

  // DOMParser gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert.
  useEffect(() => setReady(true), []);

  const source = buildSource(s.parent, s.child);
  const parsed = useMemo(() => (ready ? parse(source, s.parent, s.child) : null), [ready, source, s.parent, s.child]);
  const entry = TABLE[s.parent]?.[s.child];
  const verdict: Verdict | 'none' = entry ? entry[0] : 'none';
  const pInfo = PARENT_INFO[s.parent];
  const cInfo = CHILD_INFO[s.child];
  const preset = PRESETS.find((p) => p.parent === s.parent && p.child === s.child);
  const changed = parsed ? parsed.serialized !== source : false;
  const rule = parserRule(s.parent, s.child);

  const computed: ComputedValue[] = parsed
    ? [
        {
          label: `${s.child} im DOM direkt in ${s.parent}?`,
          value: parsed.childInParent ? 'ja' : 'nein',
          hint: 'im geparsten Dokument nachgesehen',
        },
        { label: 'DOM gleich Markup?', value: changed ? 'nein' : 'ja', hint: 'body.innerHTML mit deinem Markup verglichen' },
        { label: 'Elemente im body', value: String(parsed.elements) },
      ]
    : [];

  const isValid = verdict === 'ok' || verdict === 'cond';
  let result: ReactNode = null;
  if (parsed) {
    if (!isValid && verdict !== 'none' && !changed) {
      result = (
        <p>
          <strong>Ungültig, aber der Parser lässt es stehen.</strong> Der DOM enthält genau deine Verschachtelung. Der Browser zeigt keinen
          Fehler. Finden kannst du das nur mit einem Validator. Die Folgen sind trotzdem real, z.B. unklare Semantik oder verschachtelte
          interaktive Elemente.
        </p>
      );
    } else if (changed) {
      result = (
        <>
          <p>
            <strong>Der Parser baut um.</strong> {rule ?? 'Der DOM sieht anders aus als dein Markup.'}
          </p>
          <p>
            Selektoren wie <code>{`${s.parent} > ${s.child}`}</code> treffen dann nichts. Mit Server-Side Rendering kann das zu
            Hydration-Fehlern führen, weil der DOM nicht mehr zum Komponentenbaum passt.
          </p>
        </>
      );
    } else if (isValid) {
      result = (
        <p>
          <strong>Gültig, und der Parser übernimmt die Verschachtelung.</strong> DOM und Markup stimmen überein.
        </p>
      );
    } else {
      result = <p>Für diese Kombination enthält die Tabelle kein Urteil. Der Baum oben zeigt trotzdem, was dein Browser baut.</p>;
    }
  }

  const onPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    if (p) setS({ parent: p.parent, child: p.child });
  };

  return (
    <div className="cm-play">
      <Playground
        title="Darf das da rein?"
        previewLabel="Urteil und DOM"
        task={
          <p>
            Wähle ein Eltern- und ein Kindelement. Oben steht, was die Spezifikation sagt. Darunter siehst du, was der Parser deines Browsers
            aus <code>{'<eltern><kind>…</kind></eltern>'}</code> baut. Achte auf die Fälle, in denen beides auseinanderfällt.
          </p>
        }
        onReset={() => setS(START)}
        controls={
          <>
            <Select
              label="Beispiel"
              value={preset ? preset.id : CUSTOM}
              options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: CUSTOM, label: 'Eigene Kombination' }]}
              onChange={onPreset}
            />
            <Select
              label="Elternelement"
              value={s.parent}
              options={PARENTS.map((p) => ({ value: p, label: `<${p}>` }))}
              onChange={(v) => setS((prev) => ({ ...prev, parent: v }))}
            />
            <Select
              label="Kindelement"
              value={s.child}
              options={CHILDREN.map((c) => ({ value: c, label: `<${c}>` }))}
              onChange={(v) => setS((prev) => ({ ...prev, child: v }))}
            />
          </>
        }
        preview={
          <div className="cm-stage">
            <div className={`cm-verdict cm-verdict-${verdict}`} aria-labelledby={verdictId} role="group">
              <p className="cm-verdict-head" id={verdictId} aria-live="polite">
                <span className="cm-badge">{VERDICT_LABEL[verdict]}</span>{' '}
                <span className="cm-pair">
                  <code>{`<${s.child}>`}</code> in <code>{`<${s.parent}>`}</code>
                </span>
              </p>
              <p className="cm-why">{entry ? entry[1] : 'Diese Kombination steht nicht in der geprüften Tabelle.'}</p>
              {pInfo.context && <p className="cm-context">{pInfo.context}</p>}
              <dl className="cm-spec">
                <div>
                  <dt>
                    Content model von <code>{s.parent}</code>
                  </dt>
                  <dd>
                    <q lang="en">{pInfo.model}</q>
                    <span className="cm-de">{pInfo.modelDe}</span>
                  </dd>
                </div>
                <div>
                  <dt>
                    Categories von <code>{s.child}</code>
                  </dt>
                  <dd>
                    <q lang="en">{cInfo.categories}</q>
                    <span className="cm-de">{cInfo.categoriesDe}</span>
                  </dd>
                </div>
              </dl>
            </div>
            <div className="cm-tree-wrap">
              <h4 id={treeId} className="pg-sub">
                Was der Parser baut (DOM-Baum des body)
              </h4>
              <div className="cm-tree" role="region" aria-labelledby={treeId} tabIndex={0}>
                {parsed ? (
                  <ul>
                    <TreeItem node={parsed.tree} />
                  </ul>
                ) : (
                  <p className="cm-empty">Der Baum erscheint, sobald dein Browser die Seite geladen hat.</p>
                )}
              </div>
            </div>
          </div>
        }
        computed={computed}
        result={result}
        code={[
          { lang: 'html', code: source, label: 'Dein Markup' },
          ...(parsed ? [{ lang: 'html' as const, code: parsed.serialized, label: 'Serialisiert: body.innerHTML' }] : []),
        ]}
        note={
          <>
            Das Urteil kommt aus einer kleinen, von Hand geprüften Tabelle (WHATWG HTML, Zeilen „Content model“, „Categories“ und
            „Contexts“, Stand Dezember 2026). Spezialfälle wie <code>div</code> in <code>dl</code> oder <code>select</code> deckt sie nicht ab.
            Baum und Serialisierung kommen live von deinem Browser (<code>DOMParser.parseFromString(…, &apos;text/html&apos;)</code> mit
            DOCTYPE). In diesem Dokument laufen keine Skripte.
          </>
        }
      />
    </div>
  );
}
