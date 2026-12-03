'use client';

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/html-parsing.css';

// Parsing-Playground: Eingabe -> DOMParser (eigenes, inertes Dokument) -> DOM-Baum und Serialisierung.
// Das eingegebene HTML landet nie im Dokument der Lern-Seite: Der Baum wird als React-Text gerendert,
// die Vorschau läuft im LivePreview-iframe ohne allow-scripts.

interface Preset {
  id: string;
  label: string;
  input: string;
  /** Erklärung der Parser-Regel. `standards` = Dokument mit DOCTYPE (kein Quirks-Modus). */
  explain: (standards: boolean) => ReactNode;
}

const PRESETS: Preset[] = [
  {
    id: 'p-div',
    label: '<div> in <p>',
    input: '<p>Text<div>Block</div>mehr Text</p>',
    explain: () => (
      <>
        <p>
          Im Modus „in body“ schließt ein <code>&lt;div&gt;</code>-Start-Tag ein offenes <code>&lt;p&gt;</code>. Das gilt
          laut Spezifikation für eine ganze Liste von Block-Tags, z.B. <code>div</code>, <code>ul</code>, <code>section</code>{' '}
          und <code>p</code> selbst.
        </p>
        <p>
          „mehr Text“ steht danach direkt im <code>body</code>. Das <code>&lt;/p&gt;</code> am Ende findet kein offenes{' '}
          <code>&lt;p&gt;</code> mehr. Das ist ein Parse-Fehler, und der Parser fügt ein leeres <code>&lt;p&gt;&lt;/p&gt;</code>{' '}
          ein.
        </p>
      </>
    ),
  },
  {
    id: 'tbody',
    label: 'Tabelle ohne <tbody>',
    input: '<table><tr><td>A</td><td>B</td></tr></table>',
    explain: () => (
      <p>
        Im Modus „in table“ erzeugt ein <code>&lt;tr&gt;</code>-Start-Tag zuerst ein <code>&lt;tbody&gt;</code> und wechselt
        dann in „in table body“. Deshalb ist <code>tr</code> nie direktes Kind von <code>table</code>, wenn das HTML vom
        Parser kommt. Der Selektor <code>table &gt; tr</code> trifft hier nichts.
      </p>
    ),
  },
  {
    id: 'li',
    label: 'Offene <li>',
    input: '<ul><li>Eins<li>Zwei<li>Drei</ul>',
    explain: () => (
      <p>
        Ein neues <code>&lt;li&gt;</code> schließt ein noch offenes <code>&lt;li&gt;</code> („generate implied end tags“). Das
        letzte <code>li</code> schließt <code>&lt;/ul&gt;</code>. Das ist übrigens gültiges HTML: Das End-Tag von{' '}
        <code>li</code> darf fehlen.
      </p>
    ),
  },
  {
    id: 'p-p',
    label: 'Offene <p>',
    input: '<p>Erster Absatz<p>Zweiter Absatz',
    explain: () => (
      <p>
        <code>&lt;p&gt;</code> steht selbst in der Liste der Tags, die ein offenes <code>&lt;p&gt;</code> schließen. So entstehen
        zwei Geschwister statt zwei verschachtelter Absätze. Das ist sogar gültiges HTML: Das End-Tag von <code>p</code> darf
        unter anderem fehlen, wenn direkt ein weiteres <code>p</code> folgt oder der Elternteil endet.
      </p>
    ),
  },
  {
    id: 'b-i',
    label: '<b><i></b></i>',
    input: '<p>1<b>2<i>3</b>4</i>5</p>',
    explain: () => (
      <p>
        <code>&lt;/b&gt;</code> ist ein End-Tag eines Formatierungselements. Dafür läuft der <strong>Adoption Agency
        Algorithm</strong>. Er schließt <code>b</code> und das darin offene <code>i</code>. Das <code>i</code> bleibt aber in der
        „Liste aktiver Formatierungselemente“. Vor „4“ baut der Parser es deshalb neu auf: Es entsteht ein zweites{' '}
        <code>i</code>. Das ist genau das Beispiel aus der Spezifikation.
      </p>
    ),
  },
  {
    id: 'b-p',
    label: '<b><p></b></p>',
    input: '<b>1<p>2</b>3</p>',
    explain: () => (
      <p>
        Auch hier greift der Adoption Agency Algorithm, diesmal mit einem Block (<code>p</code>) innerhalb von{' '}
        <code>b</code>. Der Parser schließt das erste <code>b</code> vor dem <code>p</code>, hängt das <code>p</code> daneben
        und packt „2“ in ein neues <code>b</code> innerhalb des <code>p</code>. „3“ steht ohne <code>b</code> im{' '}
        <code>p</code>. Auch dieses Beispiel steht so in der Spezifikation.
      </p>
    ),
  },
  {
    id: 'table-text',
    label: 'Text direkt in <table>',
    input: '<table>Hallo<tr><td>Zelle</td></tr></table>',
    explain: () => (
      <p>
        Text, der nicht nur aus Leerraum besteht, darf nicht direkt in <code>table</code> stehen. Der Parser meldet einen
        Parse-Fehler und setzt den Text per <strong>Foster Parenting</strong> vor die Tabelle. „Hallo“ steht deshalb im DOM
        und in der Vorschau vor der Tabelle. Das <code>tr</code> bekommt wieder ein automatisches <code>tbody</code>.
      </p>
    ),
  },
  {
    id: 'no-html',
    label: 'Ohne <html>, <head>, <body>',
    input: '<title>Meine Seite</title><p>Hallo Welt',
    explain: () => (
      <p>
        In „before html“ legt der Parser <code>html</code> an, in „before head“ ein <code>head</code>. <code>title</code> gehört
        in den Kopf und landet dort. Das <code>&lt;p&gt;</code> passt nicht in den Kopf: Der Parser verlässt <code>head</code>{' '}
        und legt in „after head“ ein <code>body</code> an. Stell die Ansicht auf „ganzes Dokument“, um <code>head</code> zu
        sehen.
      </p>
    ),
  },
  {
    id: 'stray-p',
    label: 'Einzelnes </p>',
    input: '<div>Text</p></div>',
    explain: () => (
      <p>
        Ein <code>&lt;/p&gt;</code> ohne offenes <code>&lt;p&gt;</code> ist ein Parse-Fehler. Die Spezifikation sagt: so tun, als
        käme ein <code>&lt;p&gt;</code>-Start-Tag, und es dann gleich wieder schließen. Ergebnis ist ein leeres{' '}
        <code>&lt;p&gt;&lt;/p&gt;</code>.
      </p>
    ),
  },
  {
    id: 'end-br',
    label: '</br>',
    input: 'Zeile 1</br>Zeile 2',
    explain: () => (
      <p>
        Für das End-Tag <code>&lt;/br&gt;</code> hat die Spezifikation eine Sonderregel: Parse-Fehler, aber der Parser behandelt
        es wie ein <code>&lt;br&gt;</code>-Start-Tag. Aus dem Tippfehler wird also doch ein Zeilenumbruch.
      </p>
    ),
  },
  {
    id: 'tr-body',
    label: '<tr> ohne <table>',
    input: '<tr><td>Zelle</td></tr>',
    explain: () => (
      <p>
        Im Modus „in body“ sind <code>tr</code>, <code>td</code> und ihre Verwandten ohne Tabelle nicht erlaubt. Die
        Spezifikation sagt: Parse-Fehler, Token ignorieren. Übrig bleibt nur der Text „Zelle“. Genau das passiert auch bei{' '}
        <code>div.innerHTML = &apos;&lt;tr&gt;…&apos;</code>.
      </p>
    ),
  },
  {
    id: 'p-table',
    label: '<table> in <p>',
    input: '<p>Absatz<table><tr><td>Zelle</td></tr></table>',
    explain: (standards) =>
      standards ? (
        <p>
          Mit DOCTYPE (Standards-Modus) schließt ein <code>&lt;table&gt;</code>-Start-Tag ein offenes <code>&lt;p&gt;</code>. Die
          Tabelle steht neben dem Absatz. Schalte den DOCTYPE aus und vergleiche.
        </p>
      ) : (
        <p>
          Ohne DOCTYPE ist das Dokument im <strong>Quirks-Modus</strong>. Nur dort schließt <code>&lt;table&gt;</code> das offene{' '}
          <code>&lt;p&gt;</code> <em>nicht</em>: Die Tabelle landet im Absatz. Eine der wenigen Parser-Regeln, die vom Modus
          abhängen.
        </p>
      ),
  },
];

const CUSTOM = 'eigene';
type View = 'body' | 'document';

const START = { presetId: PRESETS[0].id, input: PRESETS[0].input, doctype: true, view: 'body' as View };

const PREVIEW_CSS = `table,td,th{border:1px solid #b9a5c4;border-collapse:collapse}td,th{padding:4px 8px}
p{margin:0 0 8px;padding:2px 6px;outline:1px dashed #d9a35b}div{padding:2px 6px;outline:1px dashed #4f8fcf}`;

/** Baum-Knoten als reine Daten. Nichts davon wird als HTML in die Seite gesetzt. */
interface TNode {
  key: string;
  kind: 'doctype' | 'element' | 'text' | 'comment' | 'fragment';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TNode[];
}

interface Parsed {
  tree: TNode[];
  serialized: string;
  bodyHtml: string;
  elements: number;
  texts: number;
  mode: string;
  truncated: boolean;
}

const MAX_NODES = 400;

function convert(node: Node, key: string, stats: { elements: number; texts: number; nodes: number }): TNode | null {
  if (stats.nodes >= MAX_NODES) return null;
  stats.nodes++;
  const kids = (parent: Node): TNode[] =>
    Array.from(parent.childNodes)
      .map((c, i) => convert(c, `${key}.${i}`, stats))
      .filter((c): c is TNode => c !== null);
  const base = { key, attrs: [] as [string, string][], text: '', children: [] as TNode[] };

  if (node.nodeType === Node.DOCUMENT_TYPE_NODE) return { ...base, kind: 'doctype', name: (node as DocumentType).name };
  if (node.nodeType === Node.TEXT_NODE) {
    stats.texts++;
    return { ...base, kind: 'text', name: '#text', text: node.textContent ?? '' };
  }
  if (node.nodeType === Node.COMMENT_NODE) return { ...base, kind: 'comment', name: '#comment', text: node.textContent ?? '' };
  if (node.nodeType === Node.ELEMENT_NODE) {
    stats.elements++;
    const el = node as Element;
    const children = kids(el);
    // <template>: Der Inhalt hängt nicht als Kinder am Element, sondern in einem eigenen DocumentFragment
    if (el.localName === 'template' && 'content' in el) {
      children.push({ ...base, key: `${key}.c`, kind: 'fragment', name: '#document-fragment', children: kids((el as HTMLTemplateElement).content) });
    }
    return {
      ...base,
      kind: 'element',
      name: el.localName,
      attrs: Array.from(el.attributes).map((a) => [a.name, a.value] as [string, string]),
      children,
    };
  }
  return null;
}

function parse(input: string, doctype: boolean, view: View): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  const source = doctype && !/^\s*<!doctype/i.test(input) ? `<!DOCTYPE html>${input}` : input;
  let doc: Document;
  try {
    // Eigenes Dokument ohne Browsing Context: Skripte laufen nicht, Event-Handler werden nicht aufgerufen (MDN).
    doc = new DOMParser().parseFromString(source, 'text/html');
  } catch {
    return null;
  }
  const stats = { elements: 0, texts: 0, nodes: 0 };
  const roots: Node[] = view === 'body' ? [doc.body] : Array.from(doc.childNodes);
  const tree = roots.map((n, i) => convert(n, String(i), stats)).filter((n): n is TNode => n !== null);
  const dt = doc.doctype ? `<!DOCTYPE ${doc.doctype.name}>` : '';
  return {
    tree,
    serialized: view === 'body' ? doc.body.innerHTML : `${dt}${doc.documentElement.outerHTML}`,
    bodyHtml: doc.body.innerHTML,
    elements: stats.elements,
    texts: stats.texts,
    mode: doc.compatMode,
    truncated: stats.nodes >= MAX_NODES,
  };
}

/** Text eines Textknotens sichtbar machen: Zeilenumbrüche und Tabs als Escape-Folgen */
const showText = (t: string) => (t.trim() === '' ? `Leerraum "${t.replace(/\n/g, '\\n').replace(/\t/g, '\\t')}"` : `"${t.replace(/\n/g, '\\n')}"`);

function TreeItem({ node }: { node: TNode }) {
  let label: ReactNode;
  if (node.kind === 'element') {
    label = (
      <span className="hp-el">
        <span className="hp-punct">&lt;</span>
        <span className="hp-tag">{node.name}</span>
        {node.attrs.map(([n, v]) => (
          <span key={n}>
            {' '}
            <span className="hp-attr">{n}</span>
            <span className="hp-punct">=</span>
            <span className="hp-str">&quot;{v}&quot;</span>
          </span>
        ))}
        <span className="hp-punct">&gt;</span>
      </span>
    );
  } else if (node.kind === 'doctype') {
    label = <span className="hp-meta">&lt;!DOCTYPE {node.name}&gt;</span>;
  } else if (node.kind === 'fragment') {
    label = <span className="hp-meta">#document-fragment (template.content)</span>;
  } else {
    label = (
      <span>
        <span className="hp-meta">{node.name}</span> <span className="hp-text">{node.kind === 'text' ? showText(node.text) : `"${node.text}"`}</span>
      </span>
    );
  }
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

/** Playground: HTML eingeben oder Beispiel wählen, der Browser parst es mit DOMParser. */
export default function ParsingPlayground() {
  const [s, setS] = useState(START);
  const [ready, setReady] = useState(false);
  const inputId = useId();
  const treeId = useId();

  // DOMParser gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert.
  useEffect(() => setReady(true), []);

  const parsed = useMemo(() => (ready ? parse(s.input, s.doctype, s.view) : null), [ready, s.input, s.doctype, s.view]);
  const preset = PRESETS.find((p) => p.id === s.presetId);
  const standards = parsed ? parsed.mode === 'CSS1Compat' : s.doctype;

  const onPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    setS((prev) => ({ ...prev, presetId: id, input: p ? p.input : prev.input }));
  };
  const onInput = (value: string) => {
    setS((prev) => {
      const p = PRESETS.find((x) => x.id === prev.presetId);
      return { ...prev, input: value, presetId: p && p.input === value ? p.id : CUSTOM };
    });
  };

  const computed: ComputedValue[] = parsed
    ? [
        { label: 'Elemente', value: String(parsed.elements), hint: s.view === 'body' ? 'im body, inklusive body' : 'im ganzen Dokument' },
        { label: 'Textknoten', value: String(parsed.texts) },
        {
          label: 'document.compatMode',
          value: parsed.mode,
          hint: parsed.mode === 'CSS1Compat' ? 'Standards-Modus' : 'Quirks-Modus (kein DOCTYPE)',
        },
      ]
    : [];

  const result = preset ? (
    preset.explain(standards)
  ) : (
    <p>
      Eigene Eingabe: Links siehst du den DOM-Baum, den dein Browser gebaut hat, unten die Serialisierung. Welche Regel eine
      Änderung ausgelöst hat, erklären wir nur bei den Beispielen. Vergleiche selbst: Was steht im Baum anders als in deiner
      Eingabe?
    </p>
  );

  return (
    <div className="hp-parse">
      <Playground
        title="Was macht der Parser aus deinem HTML?"
        previewLabel="Ergebnis des Parsers"
        task={
          <p>
            Wähle ein Beispiel oder schreib eigenes HTML. Dein Browser parst es mit <code>DOMParser</code> in ein eigenes
            Dokument. Vergleiche den DOM-Baum mit deiner Eingabe: Was hat der Parser ergänzt, geschlossen oder verschoben?
          </p>
        }
        onReset={() => setS(START)}
        controls={
          <>
            <Select
              label="Beispiel"
              value={preset ? preset.id : CUSTOM}
              options={[...PRESETS.map((p) => ({ value: p.id, label: p.label })), { value: CUSTOM, label: 'Eigene Eingabe' }]}
              onChange={onPreset}
            />
            <div className="pg-field">
              <label htmlFor={inputId} className="pg-field-head">
                HTML-Eingabe
              </label>
              <textarea
                id={inputId}
                className="hp-input"
                value={s.input}
                rows={4}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(e) => onInput(e.target.value)}
              />
            </div>
            <Toggle
              label="<!DOCTYPE html> voranstellen"
              hint="Ohne DOCTYPE parst der Browser im Quirks-Modus."
              checked={s.doctype}
              onChange={(v) => setS((p) => ({ ...p, doctype: v }))}
            />
            <Segmented
              label="Ansicht"
              value={s.view}
              options={[
                { value: 'body', label: 'nur body' },
                { value: 'document', label: 'ganzes Dokument' },
              ]}
              onChange={(v) => setS((p) => ({ ...p, view: v }))}
            />
          </>
        }
        preview={
          <div className="hp-tree-wrap">
            <h4 id={treeId} className="pg-sub">
              DOM-Baum
            </h4>
            <div className="hp-tree" role="region" aria-labelledby={treeId} tabIndex={0}>
              {parsed ? (
                <ul>
                  {parsed.tree.map((n) => (
                    <TreeItem key={n.key} node={n} />
                  ))}
                </ul>
              ) : (
                <p className="hp-empty">Der Baum erscheint, sobald dein Browser die Seite geladen hat.</p>
              )}
              {parsed?.truncated && <p className="hp-empty">Gekürzt: Es werden höchstens {MAX_NODES} Knoten gezeigt.</p>}
            </div>
          </div>
        }
        aside={
          parsed ? (
            <div className="hp-render">
              <p className="pg-sub">So sieht der body aus</p>
              <LivePreview title="Vorschau: geparstes HTML" html={parsed.bodyHtml} css={PREVIEW_CSS} minHeight={90} />
            </div>
          ) : null
        }
        computed={computed}
        result={result}
        code={parsed ? [{ lang: 'html', code: parsed.serialized, label: s.view === 'body' ? 'Serialisiert: body.innerHTML' : 'Serialisiert: ganzes Dokument' }] : []}
        note={
          <>
            Baum, Zähler und Serialisierung kommen live von deinem Browser (<code>DOMParser.parseFromString(…, &apos;text/html&apos;)</code>
            ). In diesem Dokument laufen keine Skripte und keine Event-Handler. Die Vorschau setzt den serialisierten body erneut per{' '}
            <code>innerHTML</code> in ein iframe ohne Skripte. Gestrichelte Linien zeigen <code>p</code> (orange) und{' '}
            <code>div</code> (blau), sie stehen nicht im Code.
          </>
        }
      />
    </div>
  );
}
