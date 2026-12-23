'use client';

import { useEffect, useId, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { countStartTags, DomTree, HtmlSource, parseHtml, PartTitle, toTree, type TreeNode } from './DomTree';

// Kleine Demos zur Lektion „Parsing und DOM“. Alle Bäume baut der Browser live:
// DOMParser erzeugt ein eigenes Dokument, in dem keine Skripte laufen.

const DOCTYPE = '<!DOCTYPE html>';

/**
 * Kennzeichnet Elemente, für die es im Quelltext kein Start-Tag gibt. Kommt ein Name im DOM öfter vor als im
 * Quelltext, gelten die letzten als ergänzt. Das passt für die festen Beispiele, nicht für beliebige Eingaben.
 */
function addedNote(source: string) {
  const src = countStartTags(source);
  const seen = new Map<string, number>();
  return (el: Element) => {
    const n = (seen.get(el.localName) ?? 0) + 1;
    seen.set(el.localName, n);
    return n > (src.get(el.localName) ?? 0) ? 'ergänzt' : undefined;
  };
}

/** toTree besucht Kinder vor dem Hinweis des Elternteils. Deshalb die Hinweise vorab in Dokumentreihenfolge bestimmen. */
function notesFor(doc: Document, source: string) {
  const note = addedNote(source);
  const map = new Map<Element, string | undefined>();
  for (const el of doc.getElementsByTagName('*')) map.set(el, note(el));
  return (el: Element) => map.get(el);
}

/* ---------- 1. Fehlende Elemente ---------- */

type Missing = 'seite' | 'tabelle';
const MISSING: Record<Missing, { html: string; result: ReactNode }> = {
  seite: {
    html: '<title>Teeladen</title>\n<p>Hallo',
    result: (
      <>
        Der <code>title</code> gehört in den Kopf. Beim <code>&lt;p&gt;</code> endet der <code>head</code>, und der Parser öffnet
        den <code>body</code>.
      </>
    ),
  },
  tabelle: {
    html: '<table>\n  <tr><td>Tee</td></tr>\n</table>',
    result: (
      <>
        Zwischen <code>table</code> und <code>tr</code> steht jetzt ein <code>tbody</code>. Der Selektor{' '}
        <code>table &gt; tr</code> trifft deshalb nichts.
      </>
    ),
  },
};

export function ParsingMissingDemo() {
  const [which, setWhich] = useState<Missing>('seite');
  const [tree, setTree] = useState<TreeNode[] | null>(null);
  const { html, result } = MISSING[which];

  useEffect(() => {
    const doc = parseHtml(DOCTYPE + html);
    const roots = which === 'seite' ? [doc.documentElement] : doc.body.childNodes;
    setTree(toTree(roots, { note: notesFor(doc, html) }).tree);
  }, [html, which]);

  return (
    <MiniPlayground
      title="Was ergänzt der Parser?"
      task="Vergleich HTML und DOM. Welche Elemente hat niemand geschrieben?"
      onReset={() => setWhich('seite')}
      controls={
        <Segmented
          label="Beispiel"
          value={which}
          options={[
            { value: 'seite', label: 'Seite' },
            { value: 'tabelle', label: 'Tabelle' },
          ]}
          onChange={setWhich}
        />
      }
      result={result}
    >
      <HtmlSource code={html} />
      <div>
        <PartTitle>DOM</PartTitle>
        <DomTree tree={tree} label="DOM-Baum" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Was ein offenes <p> schließt ---------- */

type Inner = 'strong' | 'div' | 'table';
const INNER: Record<Inner, string> = {
  strong: '<p>Text<strong>fett</strong></p>',
  div: '<p>Text<div>Block</div></p>',
  table: '<p>Text<table><tr><td>Zelle</td></tr></table></p>',
};

function paragraphResult(inner: Inner, quirks: boolean): ReactNode {
  if (inner === 'strong')
    return (
      <>
        <code>&lt;strong&gt;</code> darf in einen Absatz. Das <code>p</code> bleibt offen und nimmt es auf.
      </>
    );
  if (inner === 'div')
    return (
      <>
        Das <code>&lt;div&gt;</code> schließt das <code>p</code> und steht daneben. Das übrige <code>&lt;/p&gt;</code> erzeugt ein
        leeres <code>p</code>.
      </>
    );
  return quirks ? (
    <>
      Ohne DOCTYPE gilt der Quirks-Modus. Dort schließt <code>&lt;table&gt;</code> das <code>p</code> nicht: Die Tabelle landet im
      Absatz.
    </>
  ) : (
    <>
      Mit DOCTYPE schließt <code>&lt;table&gt;</code> das <code>p</code>, genau wie ein <code>&lt;div&gt;</code>. Schalte den DOCTYPE
      aus.
    </>
  );
}

export function ParsingParagraphDemo() {
  const [inner, setInner] = useState<Inner>('div');
  const [doctype, setDoctype] = useState(true);
  const [m, setM] = useState<{ tree: TreeNode[]; mode: string } | null>(null);
  const html = INNER[inner];

  useEffect(() => {
    const doc = parseHtml((doctype ? DOCTYPE : '') + html);
    setM({ tree: toTree(doc.body.childNodes, { note: notesFor(doc, html) }).tree, mode: doc.compatMode });
  }, [html, doctype]);

  return (
    <MiniPlayground
      title="Was darf in ein <p>?"
      task="Sag vorher, ob das Element im Absatz bleibt."
      onReset={() => {
        setInner('div');
        setDoctype(true);
      }}
      controls={
        <>
          <Segmented
            label="Im Absatz steht"
            value={inner}
            options={[
              { value: 'strong', label: '<strong>' },
              { value: 'div', label: '<div>' },
              { value: 'table', label: '<table>' },
            ]}
            onChange={setInner}
          />
          <Toggle label="Mit <!DOCTYPE html>" checked={doctype} onChange={setDoctype} />
        </>
      }
      result={paragraphResult(inner, m ? m.mode === 'BackCompat' : !doctype)}
    >
      <HtmlSource code={html} />
      <div>
        <PartTitle>DOM im body</PartTitle>
        <DomTree tree={m?.tree ?? null} label="DOM-Baum im body" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 3. Überkreuzte Tags und Text in der Tabelle ---------- */

type Repair = 'kreuz' | 'tabelle';
const REPAIR: Record<Repair, { html: string; result: ReactNode }> = {
  kreuz: {
    html: '<p>1<b>2<i>3</b>4</i>5</p>',
    result: (
      <>
        <code>&lt;/b&gt;</code> schließt auch das offene <code>i</code>. Vor der 4 legt der Parser ein zweites <code>i</code> an.
      </>
    ),
  },
  tabelle: {
    html: '<table>Hallo<tr><td>Zelle</td></tr></table>',
    result: 'Text darf nicht direkt in eine Tabelle. Der Parser setzt „Hallo“ davor.',
  },
};
const REPAIR_CSS = `body { padding: 10px; }
p { margin: 0; }
i { padding: 0 6px; border: 2px solid #c21366; }
td { padding: 2px 10px; border: 1px solid #5b4a63; }
table { border: 2px solid #5b4a63; }`;

export function ParsingRepairDemo() {
  const [which, setWhich] = useState<Repair>('kreuz');
  const [m, setM] = useState<{ tree: TreeNode[]; body: string } | null>(null);
  const { html, result } = REPAIR[which];

  useEffect(() => {
    const doc = parseHtml(DOCTYPE + html);
    setM({ tree: toTree(doc.body.childNodes, { note: notesFor(doc, html) }).tree, body: doc.body.innerHTML });
  }, [html]);

  return (
    <MiniPlayground
      title="Wie repariert der Parser das?"
      task="Beide Beispiele sind falsch geschrieben. Such im DOM, was sich geändert hat."
      onReset={() => setWhich('kreuz')}
      controls={
        <Segmented
          label="Fehler"
          value={which}
          options={[
            { value: 'kreuz', label: 'Tags überkreuzt' },
            { value: 'tabelle', label: 'Text in <table>' },
          ]}
          onChange={setWhich}
        />
      }
      result={result}
    >
      <HtmlSource code={html} />
      <LivePreview title="Vorschau: das reparierte HTML" html={m?.body ?? ''} css={REPAIR_CSS} minHeight={44} />
      <div>
        <PartTitle>DOM im body</PartTitle>
        <DomTree tree={m?.tree ?? null} label="DOM-Baum im body" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 4. Eigenes HTML ---------- */

const OWN_START = '<div>Text</p></div>';
const OWN_MAX = 11;

interface OwnResult {
  tree: TreeNode[];
  cut: boolean;
  elements: number;
  added: string[];
  body: string;
}

function parseOwn(input: string): OwnResult {
  const doc = parseHtml(DOCTYPE + input);
  // Den Kopf nur zeigen, wenn etwas darin gelandet ist
  const roots = doc.head.childNodes.length ? [doc.head, doc.body] : doc.body.childNodes;
  const src = countStartTags(input);
  const dom = new Map<string, number>();
  for (const el of doc.body.getElementsByTagName('*')) {
    const n = el.localName.toLowerCase();
    dom.set(n, (dom.get(n) ?? 0) + 1);
  }
  return {
    ...toTree(roots, { max: OWN_MAX }),
    elements: doc.body.getElementsByTagName('*').length,
    added: [...dom].filter(([n, c]) => c > (src.get(n) ?? 0)).map(([n]) => n),
    body: doc.body.innerHTML,
  };
}

export function ParsingOwnDemo() {
  const [input, setInput] = useState(OWN_START);
  const [m, setM] = useState<OwnResult | null>(null);
  const id = useId();

  useEffect(() => setM(parseOwn(input)), [input]);

  return (
    <MiniPlayground
      title="Dein HTML, dein DOM"
      task="Ändere das HTML. Der Baum darunter baut sich sofort neu."
      onReset={() => setInput(OWN_START)}
      controls={
        <div className="pg-field">
          <label htmlFor={id} className="pg-field-head">
            HTML
          </label>
          <textarea
            id={id}
            className="hp-input"
            value={input}
            spellCheck={false}
            autoCapitalize="off"
            autoCorrect="off"
            onChange={(e) => setInput(e.target.value)}
          />
        </div>
      }
      result={
        m ? (
          <>
            {m.elements === 1 ? 'Im body steht 1 Element.' : `Im body stehen ${m.elements} Elemente.`}{' '}
            {m.added.length > 0
              ? `Der Parser hat etwas ergänzt: ${m.added.slice(0, 4).join(', ')}.`
              : 'Der Parser hat kein Element ergänzt.'}
          </>
        ) : (
          'Der Baum erscheint gleich.'
        )
      }
      details={[{ label: 'DOM als HTML', content: <MiniCode lang="html" code={m?.body ?? ''} label="body.innerHTML" /> }]}
    >
      <div>
        <PartTitle>DOM</PartTitle>
        <DomTree tree={m?.tree ?? null} cut={m?.cut} label="DOM-Baum deiner Eingabe" />
      </div>
    </MiniPlayground>
  );
}

/* ---------- 5. innerHTML und Kontext ---------- */

const ROW = '<tr><td>Zelle</td></tr>';
type Context = 'div' | 'tbody' | 'template';
const CONTEXT_RESULT: Record<Context, ReactNode> = {
  div: (
    <>
      In einem <code>div</code> erwartet der Parser keine Tabellenteile. <code>tr</code> und <code>td</code> fallen weg, nur der Text
      bleibt.
    </>
  ),
  tbody: (
    <>
      In einem <code>tbody</code> sind Zeilen erlaubt. <code>tr</code> und <code>td</code> bleiben erhalten.
    </>
  ),
  template: (
    <>
      Ein <code>template</code> nimmt auch Tabellenteile an. Der Inhalt steckt in <code>template.content</code>.
    </>
  ),
};

export function ParsingContextDemo() {
  const [context, setContext] = useState<Context>('div');
  const [tree, setTree] = useState<TreeNode[] | null>(null);

  useEffect(() => {
    // Element in einem eigenen, leeren Dokument. ROW ist ein fester Text, keine Eingabe.
    const el = document.implementation.createHTMLDocument('').createElement(context);
    el.innerHTML = ROW;
    setTree(toTree([el]).tree);
  }, [context]);

  return (
    <MiniPlayground
      title="Gleicher String, anderes Element"
      task="Wähl das Element. Bleiben tr und td erhalten?"
      onReset={() => setContext('div')}
      controls={
        <Segmented
          label="innerHTML setzen auf"
          value={context}
          options={[
            { value: 'div', label: 'div' },
            { value: 'tbody', label: 'tbody' },
            { value: 'template', label: 'template' },
          ]}
          onChange={setContext}
        />
      }
      result={CONTEXT_RESULT[context]}
    >
      <HtmlSource title="JavaScript" code={`${context}.innerHTML =\n  '${ROW}';`} />
      <div>
        <PartTitle>DOM</PartTitle>
        <DomTree tree={tree} label={`DOM-Baum: Inhalt von ${context}`} />
      </div>
    </MiniPlayground>
  );
}
