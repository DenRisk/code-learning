'use client';

import { createElement, useEffect, useId, useMemo, useRef, useState, version as reactVersion, type ReactElement, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { createRoot, hydrateRoot } from 'react-dom/client';
import Link from 'next/link';
import { Segmented, Select } from '@/components/playground/controls';
import { CodeView } from '@/components/playground/CodeView';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/html-in-frameworks.css';

// Teil 1: „Was der Parser aus deinem Markup macht“.
// - Der Komponentenbaum („was die Komponente beschreibt“) kommt aus dem XML-Parser des Browsers. Der baut
//   den Baum genau so, wie die Tags geschrieben sind (wie JSX: jedes Tag muss geschlossen sein).
// - Der DOM kommt aus dem HTML-Parser (DOMParser, text/html, mit DOCTYPE), wie bei Server-HTML.
// - Für die festen Beispiele läuft zusätzlich echtes React: createRoot (DOM-API, kein Parser),
//   Serialisieren, Parsen, hydrateRoot. Nur fester Code aus dieser Datei, nie Eingaben der Besucher.
// Eingaben der Besucher werden nur geparst (DOMParser: eigenes Dokument ohne Skripte) und als React-Text gezeigt.

type Fw = 'react' | 'angular';

interface TNode {
  key: string;
  kind: 'element' | 'text';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TNode[];
}

interface Preset {
  id: string;
  label: string;
  /** Gültig laut Content-Modell (unsere Einordnung nach der HTML-Spezifikation) */
  valid: boolean;
  reactCode: string;
  /** Was React ausgibt (wird mit dem gemessenen Client-Render verglichen) */
  reactMarkup: string;
  Comp: () => ReactElement;
  ngCode: string;
  /** So sähe der DOM einer Angular-App aus, vereinfacht (mit Host-Elementen) */
  ngMarkup: string;
  parser: ReactNode;
  react: ReactNode;
  angular: ReactNode;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

// ---------- Die festen Beispiel-Komponenten (echtes React) ----------

function ValidCard() {
  return (
    <div className="card">
      <p>Titel</p>
      <div className="card-body">Inhalt</div>
    </div>
  );
}

function PCard() {
  return (
    <p className="card">
      Titel
      <div className="card-body">Inhalt</div>
    </p>
  );
}

function Hint() {
  return <div className="hint">Ab 50 € gratis</div>;
}
function Shipping() {
  return (
    <p>
      Versand: <Hint />
    </p>
  );
}

function ScoresNoTbody() {
  return (
    <table>
      <tr>
        <td>Anna</td>
        <td>42</td>
      </tr>
    </table>
  );
}

function Row({ name, score }: { name: string; score: number }) {
  return (
    <tr>
      <td>{name}</td>
      <td>{score}</td>
    </tr>
  );
}
function ScoresRows() {
  return (
    <table>
      <tbody>
        <Row name="Anna" score={42} />
        <Row name="Ben" score={37} />
      </tbody>
    </table>
  );
}

function Item({ children }: { children: ReactNode }) {
  return <li>{children}</li>;
}
function ItemList() {
  return (
    <ul>
      <Item>Eins</Item>
      <Item>Zwei</Item>
    </ul>
  );
}

function CardLink() {
  return (
    <a href="/produkt/42">
      Laufschuh <a href="/hilfe/groessen">Größen</a>
    </a>
  );
}

function FilterChip() {
  return (
    <button type="button">
      Farbe: Rot <button type="button" aria-label="Filter entfernen">×</button>
    </button>
  );
}

function NestedForms() {
  return (
    <form action="/bestellen">
      <input name="menge" />
      <form action="/gutschein">
        <input name="code" />
        <button>Einlösen</button>
      </form>
    </form>
  );
}

function IconButton() {
  return (
    <button type="button">
      <div className="icon" />
      Senden
    </button>
  );
}

const PRESETS: Preset[] = [
  {
    id: 'valid',
    label: 'Gültige Karte (Vergleich)',
    valid: true,
    Comp: ValidCard,
    reactCode: `function Card() {
  return (
    <div className="card">
      <p>Titel</p>
      <div className="card-body">Inhalt</div>
    </div>
  );
}`,
    reactMarkup: '<div class="card"><p>Titel</p><div class="card-body">Inhalt</div></div>',
    ngCode: `<!-- card.component.html -->
<div class="card">
  <p>Titel</p>
  <div class="card-body">Inhalt</div>
</div>`,
    ngMarkup: '<app-card><div class="card"><p>Titel</p><div class="card-body">Inhalt</div></div></app-card>',
    parser: (
      <p>
        Gültiges Markup: Der Parser baut genau den Baum, den die Komponente beschreibt. So soll es bei jedem Fall aussehen.
      </p>
    ),
    react: <p>Server-HTML und Client-Render passen zusammen. Die Hydration übernimmt die vorhandenen Knoten.</p>,
    angular: (
      <p>
        Das Host-Element <C>app-card</C> steht mit im DOM. Hier stört es nicht: <C>div</C> darf in einem unbekannten
        Element stehen, und der Parser lässt es so.
      </p>
    ),
  },
  {
    id: 'p-div',
    label: 'div in p',
    valid: false,
    Comp: PCard,
    reactCode: `function Card() {
  return (
    <p className="card">
      Titel
      <div className="card-body">Inhalt</div>
    </p>
  );
}`,
    reactMarkup: '<p class="card">Titel<div class="card-body">Inhalt</div></p>',
    ngCode: `<!-- card.component.html -->
<p class="card">
  Titel
  <div class="card-body">Inhalt</div>
</p>`,
    ngMarkup: '<p class="card">Titel<div class="card-body">Inhalt</div></p>',
    parser: (
      <p>
        Ein <C>&lt;div&gt;</C>-Start-Tag schließt ein offenes <C>&lt;p&gt;</C>. Das übrige <C>&lt;/p&gt;</C> erzeugt ein leeres{' '}
        <C>p</C>. Die Regel steht in <Link href="/html/parsing-dom/">Parsing und DOM</Link>.
      </p>
    ),
    react: (
      <p>
        <C>createRoot</C> baut per DOM-API wirklich ein <C>div</C> im <C>p</C>. Das Server-HTML parst der Browser aber
        um. Beim Hydrieren passt der DOM nicht zum Komponentenbaum: React meldet einen Fehler über{' '}
        <C>onRecoverableError</C> und rendert den Baum im Client neu.
      </p>
    ),
    angular: (
      <p>
        Hier greift schon der Angular-Compiler: Laut seinem Quelltext schließt er ein <C>p</C> vor einem <C>div</C> genauso
        wie der Browser. Das übrige <C>&lt;/p&gt;</C> meldet er als Template-Fehler „Unexpected closing tag "p"“. Das klappt
        aber nur, wenn beide Tags im selben Template stehen (siehe nächster Fall).
      </p>
    ),
  },
  {
    id: 'p-host',
    label: 'Komponente mit div in p',
    valid: false,
    Comp: Shipping,
    reactCode: `function Hint() {
  return <div className="hint">Ab 50 € gratis</div>;
}

function Shipping() {
  return (
    <p>
      Versand: <Hint />
    </p>
  );
}`,
    reactMarkup: '<p>Versand: <div class="hint">Ab 50 € gratis</div></p>',
    ngCode: `<!-- shipping.component.html -->
<p>Versand: <app-hint></app-hint></p>

<!-- hint.component.html (selector: 'app-hint') -->
<div class="hint">Ab 50 € gratis</div>`,
    ngMarkup: '<p>Versand: <app-hint><div class="hint">Ab 50 € gratis</div></app-hint></p>',
    parser: (
      <p>
        Das <C>p</C> ist auch dann noch „in Scope“, wenn ein unbekanntes Element wie <C>app-hint</C> dazwischen steht. Der
        Parser schließt das <C>p</C> samt <C>app-hint</C> und setzt das <C>div</C> daneben. Das <C>app-hint</C> bleibt leer
        zurück.
      </p>
    ),
    react: (
      <p>
        Im JSX der Elternkomponente ist kein <C>div</C> zu sehen. Es kommt aus <C>Hint</C>. Für den Parser zählt nur das
        fertige HTML. Ergebnis wie bei „div in p“: Hydration-Fehler und Neu-Render im Client.
      </p>
    ),
    angular: (
      <p>
        Der Compiler sieht in jedem Template nur seinen Teil: <C>&lt;p&gt;&lt;app-hint&gt;</C> ist für ihn in Ordnung. Ohne
        SSR baut Angular per DOM-API und das <C>div</C> bleibt im <C>p</C>. Mit SSR parst der Browser das Server-HTML um.
        Die Angular-Doku nennt „<C>div</C> inside a <C>p</C>“ als typische Ursache für Fehler beim Hydrieren.
      </p>
    ),
  },
  {
    id: 'tbody',
    label: 'Tabelle ohne tbody',
    valid: true,
    Comp: ScoresNoTbody,
    reactCode: `function Scores() {
  return (
    <table>
      <tr>
        <td>Anna</td>
        <td>42</td>
      </tr>
    </table>
  );
}`,
    reactMarkup: '<table><tr><td>Anna</td><td>42</td></tr></table>',
    ngCode: `<!-- scores.component.html -->
<table>
  <tr>
    <td>Anna</td>
    <td>42</td>
  </tr>
</table>`,
    ngMarkup: '<table><tr><td>Anna</td><td>42</td></tr></table>',
    parser: (
      <p>
        Im Quelltext darf das <C>&lt;tbody&gt;</C>-Tag fehlen. Der Parser legt das Element trotzdem an. Im DOM liegt immer ein{' '}
        <C>tbody</C> zwischen <C>table</C> und <C>tr</C>.
      </p>
    ),
    react: (
      <p>
        <C>createRoot</C> hängt <C>tr</C> direkt an <C>table</C>, ohne <C>tbody</C>. Das Server-HTML bekommt beim Parsen eins.
        Die Bäume passen nicht, React meldet einen Hydration-Fehler. Nebenwirkung: <C>table &gt; tr</C> trifft im Client-Render,
        aber nicht im Server-HTML.
      </p>
    ),
    angular: (
      <p>
        Die Angular-Doku nennt „<C>&lt;table&gt;</C> without a <C>&lt;tbody&gt;</C>“ ausdrücklich und rät, <C>tbody</C> immer
        selbst zu schreiben.
      </p>
    ),
  },
  {
    id: 'tr-host',
    label: 'Zeilen-Komponente in tbody',
    valid: true,
    Comp: ScoresRows,
    reactCode: `function Row({ name, score }: RowProps) {
  return (
    <tr>
      <td>{name}</td>
      <td>{score}</td>
    </tr>
  );
}

<table>
  <tbody>
    <Row name="Anna" score={42} />
    <Row name="Ben" score={37} />
  </tbody>
</table>`,
    reactMarkup: '<table><tbody><tr><td>Anna</td><td>42</td></tr><tr><td>Ben</td><td>37</td></tr></tbody></table>',
    ngCode: `<!-- scores.component.html -->
<table>
  <tbody>
    @for (row of rows; track row.id) {
      <app-row [row]="row"></app-row>
    }
  </tbody>
</table>

<!-- row.component.html (selector: 'app-row') -->
<tr><td>{{ row.name }}</td><td>{{ row.score }}</td></tr>`,
    ngMarkup:
      '<table><tbody><app-row><tr><td>Anna</td><td>42</td></tr></app-row><app-row><tr><td>Ben</td><td>37</td></tr></app-row></tbody></table>',
    parser: (
      <p>
        Ein unbekanntes Element wie <C>app-row</C> darf nicht in <C>tbody</C> stehen. Der Parser setzt es per Foster Parenting{' '}
        <strong>vor</strong> die Tabelle. Die Zeilen landen ohne ihren Host im <C>tbody</C>.
      </p>
    ),
    react: (
      <p>
        React-Komponenten erzeugen kein eigenes Element. <C>Row</C> liefert direkt ein <C>tr</C>, der Baum ist gültig, und die
        Hydration läuft ohne Fehler.
      </p>
    ),
    angular: (
      <p>
        Jede Angular-Komponente hat ein Host-Element im DOM. In Tabellen und Listen bricht das die Struktur. Abhilfe laut
        Angular-Doku: ein Attribut-Selektor auf einem nativen Element, z.B. <C>selector: &apos;tr[app-row]&apos;</C> und im
        Template <C>&lt;tr app-row [row]=&quot;row&quot;&gt;</C>.
      </p>
    ),
  },
  {
    id: 'li-host',
    label: 'Listen-Komponente in ul',
    valid: true,
    Comp: ItemList,
    reactCode: `function Item({ children }: { children: ReactNode }) {
  return <li>{children}</li>;
}

<ul>
  <Item>Eins</Item>
  <Item>Zwei</Item>
</ul>`,
    reactMarkup: '<ul><li>Eins</li><li>Zwei</li></ul>',
    ngCode: `<!-- list.component.html -->
<ul>
  @for (item of items; track item.id) {
    <app-item [label]="item.label"></app-item>
  }
</ul>

<!-- item.component.html (selector: 'app-item') -->
<li>{{ label }}</li>`,
    ngMarkup: '<ul><app-item><li>Eins</li></app-item><app-item><li>Zwei</li></app-item></ul>',
    parser: (
      <p>
        Hier baut der Parser <strong>nichts</strong> um: Ein unbekanntes Element darf für ihn in <C>ul</C> stehen. Das heißt
        nicht, dass es gültig ist (siehe Angular).
      </p>
    ),
    react: <p>Wie bei den Tabellenzeilen: kein Wrapper, gültige Liste, keine Abweichung.</p>,
    angular: (
      <p>
        Kein Hydration-Fehler, weil der Parser nichts ändert. Ungültig ist es trotzdem: <C>ul</C> erlaubt laut Spezifikation
        nur <C>li</C> und Skript-Elemente als Kinder. Nur ein Validator findet das. Abhilfe wie oben:{' '}
        <C>selector: &apos;li[app-item]&apos;</C>.
      </p>
    ),
  },
  {
    id: 'a-a',
    label: 'a in a',
    valid: false,
    Comp: CardLink,
    reactCode: `function CardLink() {
  return (
    <a href="/produkt/42">
      Laufschuh <a href="/hilfe/groessen">Größen</a>
    </a>
  );
}`,
    reactMarkup: '<a href="/produkt/42">Laufschuh <a href="/hilfe/groessen">Größen</a></a>',
    ngCode: `<!-- card-link.component.html -->
<a href="/produkt/42">
  Laufschuh <a href="/hilfe/groessen">Größen</a>
</a>`,
    ngMarkup: '<a href="/produkt/42">Laufschuh <a href="/hilfe/groessen">Größen</a></a>',
    parser: (
      <p>
        Ein <C>&lt;a&gt;</C>-Start-Tag, während ein <C>a</C> offen ist: Parse-Fehler. Der Parser schließt das erste <C>a</C>. Aus
        einem Link im Link werden zwei Links nebeneinander.
      </p>
    ),
    react: <p>Client-Render: Link im Link. Server-HTML: zwei Geschwister. Hydration-Fehler.</p>,
    angular: (
      <p>
        Die Angular-Doku nennt „<C>&lt;a&gt;</C> inside another <C>&lt;a&gt;</C>“ ausdrücklich als Ursache für Fehler beim
        Hydrieren. Die Lösung ist dieselbe wie ohne Framework: Link und zweite Aktion als Geschwister (siehe{' '}
        <Link href="/html/content-modelle/">Content-Modelle</Link>).
      </p>
    ),
  },
  {
    id: 'button-button',
    label: 'button in button',
    valid: false,
    Comp: FilterChip,
    reactCode: `function FilterChip() {
  return (
    <button type="button">
      Farbe: Rot <button type="button" aria-label="Filter entfernen">×</button>
    </button>
  );
}`,
    reactMarkup: '<button type="button">Farbe: Rot <button type="button" aria-label="Filter entfernen">×</button></button>',
    ngCode: `<!-- filter-chip.component.html -->
<button type="button">
  Farbe: Rot
  <button type="button" aria-label="Filter entfernen">×</button>
</button>`,
    ngMarkup: '<button type="button">Farbe: Rot <button type="button" aria-label="Filter entfernen">×</button></button>',
    parser: (
      <p>
        Ein <C>&lt;button&gt;</C>, während ein <C>button</C> offen ist: Der Parser schließt das erste. Zwei Buttons nebeneinander
        statt ineinander.
      </p>
    ),
    react: <p>Client-Render: Button im Button. Server-HTML: zwei Geschwister. Hydration-Fehler.</p>,
    angular: (
      <p>
        Nicht ausdrücklich in der Angular-Doku genannt. Es folgt aber derselben Regel: Was der Parser umbaut, passt beim Hydrieren
        nicht zum Server-DOM (eigene Schlussfolgerung).
      </p>
    ),
  },
  {
    id: 'form-form',
    label: 'form in form',
    valid: false,
    Comp: NestedForms,
    reactCode: `function Order() {
  return (
    <form action="/bestellen">
      <input name="menge" />
      <form action="/gutschein">
        <input name="code" />
        <button>Einlösen</button>
      </form>
    </form>
  );
}`,
    reactMarkup: '<form action="/bestellen"><input name="menge"/><form action="/gutschein"><input name="code"/><button>Einlösen</button></form></form>',
    ngCode: `<!-- order.component.html -->
<form action="/bestellen">
  <input name="menge">
  <app-voucher></app-voucher>
</form>

<!-- voucher.component.html -->
<form action="/gutschein">
  <input name="code">
  <button>Einlösen</button>
</form>`,
    ngMarkup:
      '<form action="/bestellen"><input name="menge"/><app-voucher><form action="/gutschein"><input name="code"/><button>Einlösen</button></form></app-voucher></form>',
    parser: (
      <p>
        Solange ein <C>form</C> offen ist, ignoriert der Parser jedes weitere <C>&lt;form&gt;</C>-Tag. Das innere Formular
        verschwindet. Seine Felder gehören jetzt zum äußeren: „Einlösen“ schickt die Bestellung ab.
      </p>
    ),
    react: (
      <p>
        Client-Render: zwei verschachtelte <C>form</C>-Elemente (per DOM-API möglich, laut Spezifikation trotzdem ungültig).
        Server-HTML: nur noch eins. Hydration-Fehler.
      </p>
    ),
    angular: (
      <p>
        Typisch für Komponenten: Ein Gutschein-Formular wird in ein Bestell-Formular eingesetzt. Ohne SSR fällt es kaum auf, mit SSR
        ändert der Parser die Struktur (eigene Schlussfolgerung aus den Hydration-Regeln). Felder eines anderen Formulars
        verknüpfst du stattdessen mit dem Attribut <C>form=&quot;id&quot;</C>.
      </p>
    ),
  },
  {
    id: 'button-div',
    label: 'div in button',
    valid: false,
    Comp: IconButton,
    reactCode: `function SendButton() {
  return (
    <button type="button">
      <div className="icon" />
      Senden
    </button>
  );
}`,
    reactMarkup: '<button type="button"><div class="icon"></div>Senden</button>',
    ngCode: `<!-- send-button.component.html -->
<button type="button">
  <div class="icon"></div>
  Senden
</button>`,
    ngMarkup: '<button type="button"><div class="icon"></div>Senden</button>',
    parser: (
      <p>
        <C>button</C> erlaubt nur Phrasing Content, <C>div</C> ist verboten. Der Parser lässt es aber stehen. Der DOM ist gleich,
        das Markup bleibt ungültig.
      </p>
    ),
    react: (
      <p>
        Keine Abweichung, also auch kein Hydration-Fehler. Ein fehlender Fehler heißt hier nicht „gültig“. Nimm{' '}
        <C>span</C> mit CSS.
      </p>
    ),
    angular: <p>Dasselbe: Weder Compiler noch Hydration melden etwas. Nur ein Validator findet es.</p>,
  },
];

const CUSTOM = 'eigene';
const MAX_NODES = 400;
const MAX_INPUT = 1500;

const START = { presetId: PRESETS[1].id, fw: 'react' as Fw, input: PRESETS[1].reactMarkup };

// ---------- Bäume ----------

function convert(node: Node, key: string, stats: { nodes: number; elements: number }): TNode | null {
  if (stats.nodes >= MAX_NODES) return null;
  // Textknoten nur aus Leerraum und Kommentare ignorieren (JSX entfernt Leerraum zwischen Zeilen)
  if (node.nodeType === 3) {
    const t = node.textContent ?? '';
    if (t.trim() === '') return null;
    stats.nodes++;
    return { key, kind: 'text', name: '#text', attrs: [], text: t, children: [] };
  }
  if (node.nodeType !== 1) return null;
  stats.nodes++;
  stats.elements++;
  const el = node as Element;
  const children = Array.from(el.childNodes)
    .map((c, i) => convert(c, `${key}.${i}`, stats))
    .filter((c): c is TNode => c !== null);
  const attrs = Array.from(el.attributes)
    .map((a) => [a.name.toLowerCase(), a.value] as [string, string])
    .sort((x, y) => x[0].localeCompare(y[0]));
  return { key, kind: 'element', name: el.localName.toLowerCase(), attrs, text: '', children };
}

const countEls = (nodes: TNode[]): number => nodes.reduce((n, x) => n + (x.kind === 'element' ? 1 + countEls(x.children) : 0), 0);

interface Parsed {
  intended: TNode[] | null;
  xmlError: string | null;
  actual: TNode[];
  serverHtml: string;
  domHtml: string;
}

/** Komponentenbaum per XML-Parser, DOM per HTML-Parser. Beides in eigenen Dokumenten ohne Skripte. */
function parseBoth(markup: string): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  const container = `<div id="root">${markup}</div>`;
  const xml = new DOMParser().parseFromString(container, 'application/xml');
  const err = xml.getElementsByTagName('parsererror')[0];
  let intended: TNode[] | null = null;
  let xmlError: string | null = null;
  if (err) {
    // Chromium: "… error on line 1 at column 29: Unexpected closing tag: div != p Below is …". Nur den Kern zeigen.
    const raw = (err.textContent ?? '').replace(/\s+/g, ' ').trim();
    const core = /error on line \d+ at column \d+: (.*?)(?:Below is|$)/.exec(raw);
    xmlError = (core ? core[1] : raw).trim().slice(0, 160);
  } else {
    const t = convert(xml.documentElement, 'a', { nodes: 0, elements: 0 });
    intended = t ? [t] : [];
  }
  const html = new DOMParser().parseFromString(`<!DOCTYPE html><html><head></head><body>${container}</body></html>`, 'text/html');
  const stats = { nodes: 0, elements: 0 };
  const actual = Array.from(html.body.childNodes)
    .map((n, i) => convert(n, `b${i}`, stats))
    .filter((n): n is TNode => n !== null);
  return { intended, xmlError, actual, serverHtml: container, domHtml: html.body.innerHTML };
}

const attrSig = (n: TNode) => n.attrs.map(([k, v]) => `${k}=${v}`).join('|');

function same(x: TNode, y: TNode) {
  if (x.kind !== y.kind) return false;
  if (x.kind === 'text') return x.text === y.text;
  return x.name === y.name && attrSig(x) === attrSig(y);
}

function label(n: TNode) {
  if (n.kind === 'text') return `Text „${n.text.length > 24 ? `${n.text.slice(0, 24)}…` : n.text}“`;
  const cls = n.attrs.find(([k]) => k === 'class' || k === 'id');
  return `<${n.name}${cls ? ` ${cls[0]}="${cls[1]}"` : ''}>`;
}

interface Diff {
  a: Set<string>;
  b: Set<string>;
  msgs: string[];
  count: number;
}

/** Vergleicht Kind für Kind, ähnlich wie eine Hydration: Ab der ersten Abweichung wird nicht weiter abgestiegen. */
function diffList(as: TNode[], bs: TNode[], parent: string, d: Diff) {
  const n = Math.max(as.length, bs.length);
  for (let i = 0; i < n; i++) {
    const x = as[i];
    const y = bs[i];
    if (x && y && same(x, y)) {
      if (x.kind === 'element') diffList(x.children, y.children, label(x), d);
      continue;
    }
    if (x) d.a.add(x.key);
    if (y) d.b.add(y.key);
    d.count++;
    const pos = `${i + 1}. Kind von ${parent}`;
    if (d.msgs.length < 8) {
      if (x && y) d.msgs.push(`${pos}: erwartet ${label(x)}, im DOM steht ${label(y)}.`);
      else if (x) d.msgs.push(`${pos}: erwartet ${label(x)}, im DOM fehlt es.`);
      else if (y) d.msgs.push(`${pos}: zusätzlich im DOM: ${label(y)}.`);
    }
  }
}

function diffTrees(a: TNode[], b: TNode[]): Diff {
  const d: Diff = { a: new Set(), b: new Set(), msgs: [], count: 0 };
  diffList(a, b, '<body>', d);
  return d;
}

function TreeItem({ node, flagged, flagClass, flagText, inFlag = false }: { node: TNode; flagged: Set<string>; flagClass: string; flagText: string; inFlag?: boolean }) {
  const isFlag = flagged.has(node.key);
  const content =
    node.kind === 'element' ? (
      <>
        <span className="hif-punct">&lt;</span>
        <span className="hif-tag">{node.name}</span>
        {node.attrs.map(([n, v]) => (
          <span key={n}>
            {' '}
            <span className="hif-attr">{n}</span>
            <span className="hif-punct">=</span>
            <span className="hif-str">&quot;{v}&quot;</span>
          </span>
        ))}
        <span className="hif-punct">&gt;</span>
      </>
    ) : (
      <>
        <span className="hif-meta">#text</span> <span className="hif-text">&quot;{node.text}&quot;</span>
      </>
    );
  return (
    <li>
      <span className={isFlag || inFlag ? `hif-node ${flagClass}` : 'hif-node'}>{content}</span>
      {isFlag && <span className="hif-flag">{flagText}</span>}
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c) => (
            <TreeItem key={c.key} node={c} flagged={flagged} flagClass={flagClass} flagText={flagText} inFlag={isFlag || inFlag} />
          ))}
        </ul>
      )}
    </li>
  );
}

function Tree({ title, nodes, flagged, flagClass, flagText, empty }: { title: string; nodes: TNode[] | null; flagged: Set<string>; flagClass: string; flagText: string; empty: ReactNode }) {
  const id = useId();
  return (
    <div className="hif-tree-col">
      <h4 id={id} className="pg-sub">
        {title}
      </h4>
      <div className="hif-tree" role="region" aria-labelledby={id} tabIndex={0}>
        {nodes && nodes.length > 0 ? (
          <ul>
            {nodes.map((n) => (
              <TreeItem key={n.key} node={n} flagged={flagged} flagClass={flagClass} flagText={flagText} />
            ))}
          </ul>
        ) : (
          <p className="hif-empty">{empty}</p>
        )}
      </div>
    </div>
  );
}

// ---------- Echte React-Hydration (nur feste Beispiele) ----------

interface Hydration {
  status: 'running' | 'done' | 'error';
  clientHtml?: string;
  clientTree?: TNode | null;
  afterHtml?: string;
  errors?: string[];
  message?: string;
}

const delay = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

function firstLine(e: unknown) {
  const msg = e instanceof Error ? e.message : String(e);
  return msg.split('\n')[0].slice(0, 240);
}

async function measureHydration(Comp: () => ReactElement) {
  // 1. Client-Render: React baut per DOM-API, ohne HTML-Parser
  await delay(0);
  const clientBox = document.createElement('div');
  clientBox.id = 'root';
  const clientRoot = createRoot(clientBox);
  flushSync(() => clientRoot.render(<Comp />));
  const clientHtml = clientBox.innerHTML;
  // Gemessener Komponentenbaum: so hat React den DOM gebaut
  const clientTree = convert(clientBox, 'c', { nodes: 0, elements: 0 });
  clientRoot.unmount();

  // 2. Dieses HTML käme vom Server. Der Browser parst es (Dokument-Parser mit DOCTYPE, wie bei einer echten Seite).
  const doc = new DOMParser().parseFromString(`<!DOCTYPE html><html><head></head><body><div id="root">${clientHtml}</div></body></html>`, 'text/html');
  const serverRoot = doc.getElementById('root');
  const box = document.createElement('div');
  if (serverRoot) box.append(...Array.from(serverRoot.childNodes).map((n) => document.importNode(n, true)));

  // 3. Hydrieren mit demselben Komponentenbaum
  const errors: string[] = [];
  const root = hydrateRoot(box, <Comp />, { onRecoverableError: (e) => errors.push(firstLine(e)) });
  await delay(250);
  const afterHtml = box.innerHTML;
  root.unmount();
  return { clientHtml, clientTree, afterHtml, errors };
}

/** Teil 1: Markup-Fälle, Komponentenbaum gegen DOM, Hydration mit echtem React */
export default function FrameworkMarkupPlayground() {
  const [s, setS] = useState(START);
  const [ready, setReady] = useState(false);
  const [hydr, setHydr] = useState<Hydration | null>(null);
  const inputId = useId();
  const diffId = useId();

  useEffect(() => setReady(true), []);

  const preset = PRESETS.find((p) => p.id === s.presetId);
  const markup = preset ? (s.fw === 'react' ? preset.reactMarkup : preset.ngMarkup) : s.input;
  const parsed = useMemo(() => (ready ? parseBoth(markup) : null), [ready, markup]);
  const diff = useMemo(() => (parsed?.intended ? diffTrees(parsed.intended, parsed.actual) : null), [parsed]);

  const runHydration = ready && s.fw === 'react' && preset ? preset : null;
  useEffect(() => {
    if (!runHydration) {
      setHydr(null);
      return;
    }
    let alive = true;
    setHydr({ status: 'running' });
    measureHydration(runHydration.Comp)
      .then((r) => alive && setHydr({ status: 'done', ...r }))
      .catch((e) => alive && setHydr({ status: 'error', message: firstLine(e) }));
    return () => {
      alive = false;
    };
  }, [runHydration]);

  // Eigene Annahme (reactMarkup) mit dem gemessenen Client-Render vergleichen
  const clientMismatch = useMemo(() => {
    if (!preset || s.fw !== 'react' || hydr?.status !== 'done' || !hydr.clientTree) return false;
    const mine = parseBoth(preset.reactMarkup);
    if (!mine?.intended) return true;
    return diffTrees(mine.intended, [hydr.clientTree]).count > 0;
  }, [preset, s.fw, hydr]);

  const onPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    setS((prev) => ({ ...prev, presetId: id, input: p ? (prev.fw === 'react' ? p.reactMarkup : p.ngMarkup) : prev.input }));
  };
  const onFw = (fw: Fw) => {
    setS((prev) => {
      const p = PRESETS.find((x) => x.id === prev.presetId);
      return { ...prev, fw, input: p ? (fw === 'react' ? p.reactMarkup : p.ngMarkup) : prev.input };
    });
  };

  const intendedCount = parsed?.intended ? countEls(parsed.intended) : 0;
  const actualCount = parsed ? countEls(parsed.actual) : 0;
  const equal = diff ? diff.count === 0 : null;

  const computed: ComputedValue[] = [];
  if (parsed) {
    computed.push(
      {
        label: 'DOM gleich Komponentenbaum?',
        value: equal === null ? '–' : equal ? 'ja' : 'nein',
        hint: equal === null ? 'Komponentenbaum nicht lesbar (siehe unten)' : 'Knoten für Knoten verglichen, ohne Leerraum und Kommentare',
      },
      { label: 'Elemente (Komponente → DOM)', value: `${parsed.intended ? intendedCount : '–'} → ${actualCount}`, hint: 'inklusive div#root' },
    );
  }
  if (s.fw === 'react' && preset) {
    const h = hydr;
    computed.push({
      label: 'onRecoverableError beim Hydrieren',
      value: !h || h.status === 'running' ? 'misst …' : h.status === 'error' ? 'Fehler beim Messen' : h.errors!.length === 0 ? 'nicht aufgerufen' : `aufgerufen (${h.errors!.length}×)`,
      hint: `echtes hydrateRoot, React ${reactVersion}`,
    });
    if (h?.status === 'done') {
      computed.push({
        label: 'DOM nach der Hydration = Client-Render?',
        value: h.afterHtml === h.clientHtml ? 'ja' : 'nein',
        hint: h.errors!.length ? 'React hat den Baum im Client neu gebaut' : 'React hat die Server-Knoten übernommen',
      });
    }
  } else if (s.fw === 'angular') {
    computed.push({ label: 'Hydration', value: 'nicht gemessen', hint: 'Angular läuft hier nicht. Die Aussagen stammen aus angular.dev.' });
  }

  const fwText = preset ? (s.fw === 'react' ? preset.react : preset.angular) : null;
  const result = preset ? (
    <>
      <p>
        <strong>Parser:</strong>
      </p>
      {preset.parser}
      <p>
        <strong>{s.fw === 'react' ? 'React:' : 'Angular:'}</strong>
      </p>
      {fwText}
      <p>
        <strong>Gültig laut Content-Modell:</strong> {preset.valid ? 'ja' : 'nein'} (unsere Einordnung nach der HTML-Spezifikation,
        nicht gemessen).
      </p>
      {s.fw === 'react' && hydr?.status === 'done' && hydr.errors!.length > 0 && (
        <p>
          <strong>Meldung von React (erste Zeile):</strong> <C>{hydr.errors![0]}</C>
        </p>
      )}
      {s.fw === 'react' && hydr?.status === 'error' && <p>Die Messung ist fehlgeschlagen: {hydr.message}</p>}
      {clientMismatch && (
        <p>
          <strong>Hinweis:</strong> React hat im Client einen anderen Baum gebaut als links angenommen. Die Messung (Code unten)
          gilt.
        </p>
      )}
    </>
  ) : (
    <p>
      Eigene Eingabe: Links steht der Baum, den dein Markup beschreibt (geparst wie XML, also genau so, wie du die Tags
      geschrieben hast). Rechts steht, was der HTML-Parser daraus baut. Jede markierte Stelle würde mit SSR beim Hydrieren
      auffallen. Ob dein Markup gültig ist, prüft das nicht.
    </p>
  );

  const code: { lang: 'html'; code: string; label: string }[] = [];
  if (parsed) {
    if (s.fw === 'react' && preset && hydr?.status === 'done') {
      code.push({ lang: 'html', code: hydr.clientHtml ?? '', label: 'Gemessen: innerHTML nach createRoot (so schickt es der Server, vereinfacht)' });
    } else {
      code.push({ lang: 'html', code: parsed.serverHtml, label: preset && s.fw === 'angular' ? 'Server-HTML, vereinfacht (mit Host-Elementen)' : 'Server-HTML' });
    }
    code.push({ lang: 'html', code: parsed.domHtml, label: 'Gemessen: body.innerHTML nach dem Parsen' });
  }

  return (
    <div className="hif-pg">
      <Playground
        title="Was der Parser aus deinem Markup macht"
        previewLabel="Komponentenbaum und DOM"
        task={
          <p>
            Wähle einen Fall und ein Framework. Links steht der Baum, den die Komponente beschreibt, rechts der DOM, den der
            HTML-Parser deines Browsers aus dem Server-HTML baut. Bei React hydriert zusätzlich echtes React das Ergebnis.
          </p>
        }
        onReset={() => setS(START)}
        controls={
          <>
            <Select
              label="Fall"
              value={preset ? preset.id : CUSTOM}
              options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: CUSTOM, label: 'Eigenes Markup' }]}
              onChange={onPreset}
            />
            <Segmented
              label="Framework"
              value={s.fw}
              options={[
                { value: 'react', label: 'React' },
                { value: 'angular', label: 'Angular' },
              ]}
              onChange={onFw}
            />
            {!preset && (
              <div className="pg-field">
                <label htmlFor={inputId} className="pg-field-head">
                  Markup (wie in JSX: jedes Tag schließen)
                </label>
                <textarea
                  id={inputId}
                  className="hif-input"
                  value={s.input}
                  rows={4}
                  maxLength={MAX_INPUT}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  onChange={(e) => setS((prev) => ({ ...prev, input: e.target.value }))}
                />
                <p className="pg-hint">Void-Elemente als &lt;br/&gt;, Attribute mit Wert, keine Entities wie &amp;nbsp; (die kennt JSX, der XML-Parser nicht). Nur geparst, nie ausgeführt.</p>
              </div>
            )}
            {preset && <CodeView code={s.fw === 'react' ? preset.reactCode : preset.ngCode} lang="html" label={s.fw === 'react' ? 'React-Komponente (JSX)' : 'Angular-Templates'} />}
          </>
        }
        preview={
          <div className="hif-aside">
            <p className="hif-legend" aria-hidden="true">
              <span className="hif-l-miss">fehlt oder anders im DOM</span>
              <span className="hif-l-extra">so nur im DOM</span>
            </p>
            <div className="hif-trees">
              <Tree
                title={s.fw === 'angular' && preset ? 'Komponentenbaum (Angular, vereinfacht)' : 'Komponentenbaum'}
                nodes={parsed?.intended ?? null}
                flagged={diff?.a ?? new Set()}
                flagClass="hif-node-miss"
                flagText="fehlt/anders"
                empty={parsed?.xmlError ? `Nicht wohlgeformt. Der XML-Parser verlangt geschlossene Tags, Attribute mit Wert und keine HTML-Entities. Meldung: ${parsed.xmlError}` : 'Der Baum erscheint, sobald dein Browser die Seite geladen hat.'}
              />
              <Tree
                title="DOM nach dem HTML-Parser"
                nodes={parsed?.actual ?? null}
                flagged={diff?.b ?? new Set()}
                flagClass="hif-node-extra"
                flagText="nur im DOM"
                empty="Der Baum erscheint, sobald dein Browser die Seite geladen hat."
              />
            </div>
            {diff && (
              <div>
                <h4 id={diffId} className="pg-sub">
                  Abweichungen ({diff.count})
                </h4>
                {diff.count === 0 ? (
                  <p className="hif-empty">Keine. Der Parser hat nichts umgebaut.</p>
                ) : (
                  <ul className="hif-diffs" aria-labelledby={diffId}>
                    {diff.msgs.map((m) => (
                      <li key={m}>{m}</li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        }
        computed={computed}
        result={result}
        code={code}
        note={
          <>
            Beide Bäume kommen live aus deinem Browser: links <C>DOMParser</C> mit <C>application/xml</C> (baut genau, was
            geschrieben steht), rechts <C>DOMParser</C> mit <C>text/html</C> und DOCTYPE in einem <C>div id=&quot;root&quot;</C>,
            wie Server-HTML. Der Vergleich geht Kind für Kind und hört an der ersten Abweichung eines Zweigs auf, ähnlich wie eine
            Hydration. Bei React rendert die Seite die Beispielkomponente mit <C>createRoot</C>, parst das Ergebnis und ruft{' '}
            <C>hydrateRoot</C> auf, alles in losgelösten Containern. Im Entwicklungsmodus schreibt React dazu Warnungen in die
            Konsole. Die Angular-Bäume sind von Hand geschrieben (vereinfacht), Angular selbst läuft hier nicht.
          </>
        }
      />
    </div>
  );
}

// ---------- Teil 2: Was React wirklich ins DOM schreibt ----------

// Ein eigenes Custom Element mit Property im Konstruktor. React 19 setzt dann laut Blog die Property statt des Attributs.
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
  if (v === undefined) return 'undefined';
  if (v === null) return 'null';
  if (typeof v === 'string') return JSON.stringify(v);
  if (Array.isArray(v)) return `Array(${v.length}) [${v.join(', ')}]`;
  if (typeof v === 'function') return 'eine Funktion';
  return String(v);
}

const attr = (el: Element, name: string) => (el.hasAttribute(name) ? `${name}=${JSON.stringify(el.getAttribute(name))}` : `kein ${name}-Attribut`);
const allAttrs = (el: Element, skip: string[] = []) => {
  const list = Array.from(el.attributes).filter((a) => !skip.includes(a.name));
  return list.length ? list.map((a) => `${a.name}=${JSON.stringify(a.value)}`).join(' ') : 'keine Attribute';
};

interface WriteRow {
  id: string;
  jsx: string;
  angular: string;
  read: (el: Element) => { attr: string; prop: string };
  note: string;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type AnyEl = any;

const WRITE_ROWS: WriteRow[] = [
  {
    id: 'class',
    jsx: '<span className="hif-chip neu">',
    angular: 'class="chip" [class.neu]="isNew"',
    read: (el) => ({ attr: attr(el, 'class'), prop: `className = ${fmt((el as AnyEl).className)}` }),
    note: 'JSX nutzt den Property-Namen. Im DOM steht das Attribut class.',
  },
  {
    id: 'for',
    jsx: '<label htmlFor={id}>',
    angular: 'for="name" (statisch)',
    read: (el) => ({ attr: attr(el, 'for'), prop: `htmlFor = ${fmt((el as AnyEl).htmlFor)}` }),
    note: 'Wie bei className: Property-Name in JSX, Attribut for im DOM.',
  },
  {
    id: 'style',
    jsx: '<span style={{ marginTop: 8, lineHeight: 1.5 }}>',
    angular: '[style.margin-top.px]="8"',
    read: (el) => ({ attr: attr(el, 'style'), prop: `style.marginTop = ${fmt((el as AnyEl).style.marginTop)}` }),
    note: 'Objekt mit camelCase. Zahlen bekommen px, außer bei einheitenlosen Eigenschaften wie lineHeight.',
  },
  {
    id: 'tabindex',
    jsx: '<span tabIndex={-1}>',
    angular: 'tabindex="-1"',
    read: (el) => ({ attr: attr(el, 'tabindex'), prop: `tabIndex = ${fmt((el as AnyEl).tabIndex)}` }),
    note: 'camelCase in JSX, kleingeschrieben im DOM.',
  },
  {
    id: 'disabled',
    jsx: '<button disabled={false}>',
    angular: '[disabled]="false"',
    read: (el) => ({ attr: attr(el, 'disabled'), prop: `disabled = ${fmt((el as AnyEl).disabled)}` }),
    note: 'Boolesches Attribut: false entfernt es ganz. disabled="false" im HTML wäre dagegen gesperrt.',
  },
  {
    id: 'aria',
    jsx: '<span aria-hidden={false}>',
    angular: '[attr.aria-hidden]="false"',
    read: (el) => ({ attr: attr(el, 'aria-hidden'), prop: `ariaHidden = ${fmt((el as AnyEl).ariaHidden)}` }),
    note: 'aria-* ist kein boolesches HTML-Attribut. false wird zum Text "false", das Attribut bleibt stehen.',
  },
  {
    id: 'data',
    jsx: '<span data-active={true}>',
    angular: '[attr.data-active]="true"',
    read: (el) => ({ attr: attr(el, 'data-active'), prop: `dataset.active = ${fmt((el as AnyEl).dataset.active)}` }),
    note: 'data-* mit Bindestrich wie in HTML. Der Wert wird ein String.',
  },
  {
    id: 'value',
    jsx: '<input value="Anna" readOnly />',
    angular: '[value]="name"',
    read: (el) => ({ attr: attr(el, 'value'), prop: `value = ${fmt((el as AnyEl).value)}` }),
    note: 'Kontrolliert: React erzwingt die Property value. Ohne onChange oder readOnly warnt React.',
  },
  {
    id: 'defaultValue',
    jsx: '<input defaultValue="Ben" />',
    angular: 'value="Ben"',
    read: (el) => ({ attr: attr(el, 'value'), prop: `value = ${fmt((el as AnyEl).value)}, defaultValue = ${fmt((el as AnyEl).defaultValue)}` }),
    note: 'Unkontrolliert: nur der Startwert. Danach gehört der Wert dem Browser.',
  },
  {
    id: 'checked',
    jsx: '<input type="checkbox" checked readOnly />',
    angular: '[checked]="true"',
    read: (el) => ({ attr: attr(el, 'checked'), prop: `checked = ${fmt((el as AnyEl).checked)}` }),
    note: 'Für Checkboxen checked bzw. defaultChecked, nicht value.',
  },
  {
    id: 'key',
    jsx: '<li key="a1">',
    angular: '@for (…; track item.id)',
    read: (el) => ({ attr: allAttrs(el), prop: '–' }),
    note: 'key ist nur ein Hinweis für React. Es landet nicht im DOM.',
  },
  {
    id: 'onClick',
    jsx: '<button type="button" onClick={save}>',
    angular: '(click)="save()"',
    read: (el) => ({ attr: allAttrs(el), prop: `onclick = ${fmt((el as AnyEl).onclick)}` }),
    note: 'Kein onclick-Attribut, kein Inline-Handler. Dass die Property onclick hier eine Funktion ist, ist ein internes Detail von React (gemessen), nicht dein Handler.',
  },
  {
    id: 'svg',
    jsx: '<circle strokeWidth={2} />',
    angular: '[attr.stroke-width]="2"',
    read: (el) => ({ attr: attr(el, 'stroke-width'), prop: '–' }),
    note: 'SVG-Attribute mit Bindestrich schreibst du in JSX in camelCase.',
  },
  {
    id: 'ce-undef',
    jsx: '<hif-undefined-list items={[1, 2, 3]} />',
    angular: '[items]="list" (mit CUSTOM_ELEMENTS_SCHEMA)',
    read: (el) => ({ attr: attr(el, 'items'), prop: `items = ${fmt((el as AnyEl).items)}` }),
    note: 'Nicht definiertes Custom Element: keine Property items, also Attribut. Das Array wird zum String.',
  },
  {
    id: 'ce-def',
    jsx: '<hif-defined-list items={[1, 2, 3]} />',
    angular: '[items]="list" (mit CUSTOM_ELEMENTS_SCHEMA)',
    read: (el) => ({ attr: attr(el, 'items'), prop: `items = ${fmt((el as AnyEl).items)}` }),
    note: 'Definiert, und items existiert nach dem Konstruktor: React 19 setzt die Property.',
  },
  {
    id: 'html',
    jsx: "<span dangerouslySetInnerHTML={{ __html: '<b>fett</b>' }} />",
    angular: '[innerHTML]="html" (wird bereinigt)',
    read: (el) => ({ attr: `${el.children.length} Kind-Element(e): ${Array.from(el.children).map((c) => c.localName).join(', ') || '–'}`, prop: `textContent = ${fmt(el.textContent)}` }),
    note: 'Der String geht durch den HTML-Parser (innerHTML). Mit Nutzerdaten ein XSS-Risiko.',
  },
  {
    id: 'text',
    jsx: "<span>{'<b>fett</b>'}</span>",
    angular: '{{ html }}',
    read: (el) => ({ attr: `${el.children.length} Kind-Element(e)`, prop: `textContent = ${fmt(el.textContent)}` }),
    note: 'Normaler Text: Spitze Klammern bleiben Text. Kein Parser, kein Risiko.',
  },
];

/** Teil 2: feste JSX-Elemente auf dieser Seite, danach Attribute und Properties im echten DOM gelesen */
export function JsxDomWritesDemo() {
  const [ready, setReady] = useState(false);
  const [rows, setRows] = useState<Record<string, { attr: string; prop: string }>>({});
  const refs = useRef<Record<string, Element | null>>({});
  const nameId = useId();
  const tableId = useId();

  useEffect(() => setReady(true), []);

  useEffect(() => {
    if (!ready) return;
    const out: Record<string, { attr: string; prop: string }> = {};
    for (const r of WRITE_ROWS) {
      const el = refs.current[r.id];
      out[r.id] = el ? r.read(el) : { attr: 'nicht gefunden', prop: '–' };
    }
    setRows(out);
  }, [ready]);

  const ref = (id: string) => (el: Element | null) => {
    refs.current[id] = el;
  };

  return (
    <section className="gb pg not-prose hif-writes" aria-labelledby={`${tableId}-t`}>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">Messung</p>
          <h3 id={`${tableId}-t`} className="gb-title">
            Was React wirklich ins DOM schreibt
          </h3>
        </div>
      </header>
      <div className="gb-task">
        <p>
          Die Elemente im Kasten sind echte React-Elemente auf dieser Seite (nur im Browser gerendert). Die Tabelle liest danach
          Attribut und Property aus dem DOM. Die Angular-Spalte ist nicht gemessen, sie zeigt die passende Schreibweise laut
          angular.dev.
        </p>
      </div>

      <div className="hif-objects" role="group" aria-label="Messobjekte">
        {ready ? (
          <>
            <span ref={ref('class')} className="hif-chip neu">
              className
            </span>
            <label ref={ref('for')} htmlFor={nameId} className="hif-chip">
              htmlFor
            </label>
            <input ref={ref('defaultValue')} id={nameId} defaultValue="Ben" />
            <span ref={ref('style')} className="hif-chip" style={{ marginTop: 8, lineHeight: 1.5 }}>
              style
            </span>
            <span ref={ref('tabindex')} className="hif-chip" tabIndex={-1}>
              tabIndex
            </span>
            <button ref={ref('disabled')} type="button" disabled={false}>
              disabled
            </button>
            <span ref={ref('aria')} className="hif-chip" aria-hidden={false}>
              aria-hidden
            </span>
            <span ref={ref('data')} className="hif-chip" data-active={true}>
              data-active
            </span>
            <input ref={ref('value')} value="Anna" readOnly aria-label="Kontrolliertes Feld" />
            <input ref={ref('checked')} type="checkbox" checked readOnly aria-label="Kontrollierte Checkbox" />
            <ul>
              <li ref={ref('key')} key="a1">
                key
              </li>
            </ul>
            <button ref={ref('onClick')} type="button" onClick={() => undefined}>
              onClick
            </button>
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <circle ref={ref('svg')} cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth={2} />
            </svg>
            {createElement('hif-undefined-list', { ref: ref('ce-undef'), items: [1, 2, 3] })}
            {createElement('hif-defined-list', { ref: ref('ce-def'), items: [1, 2, 3] })}
            <span ref={ref('html')} className="hif-chip" dangerouslySetInnerHTML={{ __html: '<b>fett</b>' }} />
            <span ref={ref('text')} className="hif-chip">
              {'<b>fett</b>'}
            </span>
          </>
        ) : (
          <span className="hif-small">Die Messobjekte erscheinen, sobald dein Browser die Seite geladen hat.</span>
        )}
      </div>

      <div className="hif-table-wrap" role="region" aria-label="Tabelle: JSX, gemessenes Attribut, Property, Angular (waagerecht scrollbar)" tabIndex={0}>
        <table className="hif-table">
          <thead>
            <tr>
              <th scope="col">JSX</th>
              <th scope="col">Attribut im DOM (gemessen)</th>
              <th scope="col">Property (gemessen)</th>
              <th scope="col">Angular (laut Doku)</th>
            </tr>
          </thead>
          <tbody>
            {WRITE_ROWS.map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  <code>{r.jsx}</code>
                  <div className="hif-small">{r.note}</div>
                </th>
                <td className="hif-measured">{rows[r.id]?.attr ?? '…'}</td>
                <td className="hif-measured">{rows[r.id]?.prop ?? '…'}</td>
                <td>
                  <code>{r.angular}</code>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pg-note">
        Gemessen mit React {reactVersion} im Client-Render. Beim Server-Rendering gelten für Custom Elements andere Regeln (laut
        React-Blog: nur einfache Werte werden Attribute, Objekte und Funktionen fallen weg). Die Erklärungen in der ersten Spalte
        beschreiben das Verhalten laut react.dev. Mehr zu Attribut und Property in{' '}
        <Link href="/html/elemente-attribute/">Elemente und Attribute</Link>.
      </p>
    </section>
  );
}
