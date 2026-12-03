'use client';

import { useEffect, useId, useMemo, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/entities.css';

// Entity-Playground: Eingabe -> DOMParser (eigenes, inertes Dokument, keine Skripte) -> Text, Code Points,
// DOM-Baum und Serialisierung. Eingegebenes HTML landet nie im Dokument der Lern-Seite: Baum und Tabelle
// sind React-Text, die Vorschau läuft im LivePreview-iframe ohne allow-scripts.

type Ctx = 'text' | 'attr';

interface Preset {
  id: string;
  label: string;
  input: string;
  ctx: Ctx;
  /** Breite der Vorschau in px, für Umbruch-Beispiele */
  width?: number;
  explain: (ctx: Ctx) => ReactNode;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

const PRESETS: Preset[] = [
  {
    id: 'lt',
    label: '&lt;b&gt; als Text',
    input: 'Schreib &lt;b&gt;fett&lt;/b&gt; für fett.',
    ctx: 'text',
    explain: () => (
      <p>
        <C>&amp;lt;</C> und <C>&amp;gt;</C> werden zu <C>&lt;</C> und <C>&gt;</C>, aber als <strong>Text</strong>. Im DOM-Baum
        gibt es kein <C>b</C>-Element, nur einen Textknoten. Beim Serialisieren schreibt der Browser beide Zeichen wieder als
        Referenz: <C>&lt;</C> muss im Text maskiert werden, <C>&gt;</C> maskiert der Serializer zusätzlich.
      </p>
    ),
  },
  {
    id: 'double',
    label: 'Doppelt escaped: &amp;copy;',
    input: '&amp;copy; 2026 Beispiel GmbH',
    ctx: 'text',
    explain: () => (
      <p>
        <C>&amp;amp;</C> wird zu <C>&amp;</C>. Danach liest der Parser nicht noch einmal: <C>copy;</C> bleibt normaler Text. Auf
        der Seite steht also wörtlich <C>&amp;copy;</C> statt ©. Das ist <strong>doppeltes Escaping</strong>: Ein Template oder
        Framework hat einen schon maskierten String noch einmal maskiert.
      </p>
    ),
  },
  {
    id: 'nosemi',
    label: '&copy ohne Semikolon',
    input: '&copy 2026 und &copy2026 und &amp ok',
    ctx: 'text',
    explain: (ctx) =>
      ctx === 'text' ? (
        <p>
          Einige alte Namen wie <C>copy</C>, <C>amp</C> oder <C>nbsp</C> stehen in der Tabelle der Spezifikation auch{' '}
          <strong>ohne Semikolon</strong>. Im Text löst der Parser sie trotzdem auf, meldet aber den Parse-Fehler
          „missing-semicolon-after-character-reference“. Auch <C>&amp;copy2026</C> wird zu ©2026. Gültig ist nur die Form mit{' '}
          <C>;</C>. Stell auf „Attributwert“ um und vergleiche.
        </p>
      ) : (
        <p>
          Im Attribut gilt eine Sonderregel: Fehlt das Semikolon und folgt ein <C>=</C> oder ein Buchstabe bzw. eine Ziffer, löst
          der Parser „aus historischen Gründen“ nichts auf. <C>&amp;copy2026</C> bleibt also stehen. <C>&amp;copy 2026</C> (danach
          ein Leerzeichen) wird dagegen zu ©.
        </p>
      ),
  },
  {
    id: 'notit',
    label: 'Spec-Beispiel &notit;',
    input: "I'm &notit; I tell you",
    ctx: 'text',
    explain: (ctx) =>
      ctx === 'text' ? (
        <p>
          <C>notit</C> ist kein Name. Der Parser nimmt den <strong>längsten passenden</strong> Namen, und das ist <C>not</C>{' '}
          (¬, steht ohne Semikolon in der Tabelle). Ergebnis im Text: <C>¬it;</C>. Mit <C>&amp;notin;</C> wäre es ∉. Das Beispiel
          stammt aus der Spezifikation. Stell auf „Attributwert“ um.
        </p>
      ) : (
        <p>
          Im Attribut folgt nach <C>not</C> ein Buchstabe und kein Semikolon. Die historische Attribut-Regel greift: Der String
          bleibt unverändert, ohne Parse-Fehler. Genau so steht es in der Spezifikation.
        </p>
      ),
  },
  {
    id: 'euro',
    label: 'Euro: dezimal, hex, Name',
    input: '&#8364; = &#x20AC; = &#X20ac; = &euro;',
    ctx: 'text',
    explain: () => (
      <p>
        Dreimal U+20AC. Dezimal: <C>&amp;#</C> plus Zahl zur Basis 10 (8364). Hexadezimal: <C>&amp;#x</C> oder <C>&amp;#X</C>{' '}
        plus Hex-Ziffern, Groß- und Kleinschreibung der Ziffern ist egal. Benannt: <C>&amp;euro;</C>. Die Code-Point-Tabelle zeigt
        jedes Mal dasselbe Zeichen. Der Serializer schreibt € als normales Zeichen zurück.
      </p>
    ),
  },
  {
    id: 'nbsp',
    label: '&nbsp; gegen Leerzeichen',
    input: 'Tempo 30&nbsp;km/h, nicht 30 km/h und auch nicht 30&nbsp;&nbsp;&nbsp;km/h.',
    ctx: 'text',
    width: 140,
    explain: () => (
      <p>
        <C>&amp;nbsp;</C> ist U+00A0, ein <strong>geschütztes Leerzeichen</strong>. An ihm bricht die Zeile nicht um, und CSS fasst
        mehrere davon nicht zusammen: Drei <C>&amp;nbsp;</C> bleiben drei Abstände. Zieh die Breite der Vorschau: „30 km/h“ mit
        normalem Leerzeichen kann getrennt werden, „30&nbsp;km/h“ nicht. Im DOM ist es ein eigenes Zeichen,{' '}
        <C>&apos;30\u00A0km&apos; === &apos;30 km&apos;</C> ist <C>false</C>.
      </p>
    ),
  },
  {
    id: 'shy',
    label: '&shy; (weiches Trennzeichen)',
    input: 'Donau&shy;dampf&shy;schiff&shy;fahrts&shy;gesellschaft',
    ctx: 'text',
    width: 140,
    explain: () => (
      <p>
        <C>&amp;shy;</C> ist U+00AD. Es bleibt unsichtbar, außer die Zeile bricht genau dort um. Dann erscheint ein Bindestrich.
        Mach die Vorschau schmal und breit. Im DOM bleibt das Zeichen erhalten: <C>textContent.includes(&apos;dampfschiff&apos;)</C>{' '}
        ist hier <C>false</C>.
      </p>
    ),
  },
  {
    id: 'wbr',
    label: '<wbr> in einer URL',
    input: 'example.com/<wbr>produkte/<wbr>schuhe/<wbr>wanderschuhe-wasserdicht',
    ctx: 'text',
    width: 140,
    explain: () => (
      <p>
        <C>&lt;wbr&gt;</C> ist keine Zeichenreferenz, sondern ein Void-Element: eine erlaubte Umbruchstelle <strong>ohne</strong>{' '}
        Bindestrich. Im DOM-Baum siehst du eigene <C>wbr</C>-Elemente, im Text kommt kein Zeichen dazu. Laut MDN verhält es sich
        wie U+200B (Zero Width Space).
      </p>
    ),
  },
  {
    id: 'zwsp',
    label: 'Unsichtbar: Zero Width Space',
    input: 'Pass&#8203;wort und Pass&#x2060;wort',
    ctx: 'text',
    explain: () => (
      <p>
        Beide Wörter sehen aus wie „Passwort“. Die Code-Point-Tabelle verrät U+200B (Zero Width Space) und U+2060 (Word Joiner).
        Solche Zeichen kommen oft per Copy-and-paste in Daten. Dann schlagen Vergleiche, Suche und Validierung fehl. Auch{' '}
        <C>trim()</C> entfernt U+200B nicht (im Browser geprüft).
      </p>
    ),
  },
  {
    id: 'invalid',
    label: 'Ungültige Zahlen: &#0; & Co.',
    input: 'Null: &#0; Surrogat: &#xD800; zu groß: &#x110000; C1: &#128; leer: &#x;',
    ctx: 'text',
    explain: () => (
      <p>
        Numerische Referenzen haben Sonderregeln. <C>&amp;#0;</C>, Surrogate wie <C>&amp;#xD800;</C> und Werte über U+10FFFF werden
        zu U+FFFD (Ersatzzeichen �). Die meisten Werte von 0x80 bis 0x9F bildet der Parser über eine Tabelle ab, z.B. <C>&amp;#128;</C> auf
        €. <C>&amp;#x;</C> ohne Ziffern wird gar nicht aufgelöst und bleibt Text. Alles davon ist ein Parse-Fehler.
      </p>
    ),
  },
  {
    id: 'ambiguous',
    label: 'Nacktes & im Text',
    input: 'Tom & Jerry, AT&T, a &foo; b',
    ctx: 'text',
    explain: () => (
      <p>
        <C>&amp;</C> mit Leerzeichen danach ist kein Problem: Es bleibt ein <C>&amp;</C>. <C>&amp;T</C> passt auf keinen Namen und
        bleibt auch stehen. <C>&amp;foo;</C> ist ein <strong>ambiguous ampersand</strong>: <C>&amp;</C>, Buchstaben, Semikolon, aber
        kein bekannter Name. Der Parser lässt den Text stehen, gültig ist das laut Spezifikation aber nicht. Der Serializer schreibt
        jedes <C>&amp;</C> als <C>&amp;amp;</C>.
      </p>
    ),
  },
  {
    id: 'attr-copy',
    label: 'Attribut: href="?a=1&copy=2"',
    input: '/suche?a=1&copy=2&lang=de',
    ctx: 'attr',
    explain: (ctx) =>
      ctx === 'attr' ? (
        <p>
          Der Klassiker: Ein Query-Parameter heißt <C>copy</C>. Im Attribut folgt nach <C>&amp;copy</C> ein <C>=</C>, deshalb löst
          der Parser „aus historischen Gründen“ nichts auf. <C>getAttribute(&apos;href&apos;)</C> liefert den String unverändert.
          Sauber ist trotzdem <C>&amp;amp;copy=2</C>. Schalte auf „Text im Element“: Dort wird daraus ©=2.
        </p>
      ) : (
        <p>
          Als Text gibt es die Attribut-Regel nicht. <C>&amp;copy</C> wird zu ©, auch ohne Semikolon. Wer eine URL als Text in ein
          Template schreibt, bekommt also ein anderes Zeichen. Schalte zurück auf „Attributwert“.
        </p>
      ),
  },
  {
    id: 'attr-quote',
    label: 'Attribut: Anführungszeichen',
    input: 'Sag &quot;Hallo&quot; &amp; <tschüss>',
    ctx: 'attr',
    explain: () => (
      <p>
        Im Attribut mit doppelten Anführungszeichen musst du <C>&quot;</C> als <C>&amp;quot;</C> schreiben, sonst endet der Wert.
        Probier es: Ersetze ein <C>&amp;quot;</C> durch <C>&quot;</C> und schau in den DOM-Baum. <C>&lt;</C> und <C>&gt;</C> sind im
        Attributwert erlaubt. Ob der Serializer sie trotzdem maskiert, hängt von der Browser-Version ab (siehe Hinweis unten).
      </p>
    ),
  },
];

const CUSTOM = 'eigene';
const START = { presetId: PRESETS[0].id, input: PRESETS[0].input, ctx: PRESETS[0].ctx, width: 320 };
const MAX_CP = 160;

// Unicode-Namen nur für eine feste, geprüfte Auswahl. Für alle anderen Zeichen zeigen wir nur die Kategorie.
const NAMES: Record<number, string> = {
  0x0000: 'NULL',
  0x0009: 'CHARACTER TABULATION',
  0x000a: 'LINE FEED',
  0x000d: 'CARRIAGE RETURN',
  0x0020: 'SPACE',
  0x0022: 'QUOTATION MARK',
  0x0026: 'AMPERSAND',
  0x0027: 'APOSTROPHE',
  0x003c: 'LESS-THAN SIGN',
  0x003e: 'GREATER-THAN SIGN',
  0x00a0: 'NO-BREAK SPACE',
  0x00a9: 'COPYRIGHT SIGN',
  0x00ac: 'NOT SIGN',
  0x00ad: 'SOFT HYPHEN',
  0x2009: 'THIN SPACE',
  0x200a: 'HAIR SPACE',
  0x200b: 'ZERO WIDTH SPACE',
  0x200c: 'ZERO WIDTH NON-JOINER',
  0x200d: 'ZERO WIDTH JOINER',
  0x200e: 'LEFT-TO-RIGHT MARK',
  0x200f: 'RIGHT-TO-LEFT MARK',
  0x2060: 'WORD JOINER',
  0x202f: 'NARROW NO-BREAK SPACE',
  0x20ac: 'EURO SIGN',
  0x2209: 'NOT AN ELEMENT OF',
  0xfeff: 'ZERO WIDTH NO-BREAK SPACE',
  0xfffd: 'REPLACEMENT CHARACTER',
};

// Allgemeine Unicode-Kategorie per Regex-Property-Escape (vom Browser berechnet)
const CATEGORIES: [RegExp, string][] = [
  [/^\p{Lu}$/u, 'Großbuchstabe'],
  [/^\p{Ll}$/u, 'Kleinbuchstabe'],
  [/^\p{L}$/u, 'Buchstabe'],
  [/^\p{Nd}$/u, 'Ziffer'],
  [/^\p{N}$/u, 'Zahlzeichen'],
  [/^\p{Zs}$/u, 'Leerraum'],
  [/^\p{Z}$/u, 'Trennzeichen'],
  [/^\p{Cc}$/u, 'Steuerzeichen'],
  [/^\p{Cf}$/u, 'Formatzeichen, unsichtbar'],
  [/^\p{Cs}$/u, 'Surrogat'],
  [/^\p{Co}$/u, 'privater Bereich'],
  [/^\p{Cn}$/u, 'nicht zugewiesen'],
  [/^\p{P}$/u, 'Satzzeichen'],
  [/^\p{S}$/u, 'Symbol'],
  [/^\p{M}$/u, 'Kombinationszeichen'],
];
const category = (ch: string) => CATEGORIES.find(([re]) => re.test(ch))?.[1] ?? 'sonstiges';

/** Zeichen, die man nicht sieht (außer dem normalen Leerzeichen) */
const INVISIBLE = /[\p{Cc}\p{Cf}\p{Z}\p{Cs}\p{Cn}]/u;
const isInvisible = (ch: string) => ch !== ' ' && INVISIBLE.test(ch);

const hex = (cp: number) => cp.toString(16).toUpperCase().padStart(4, '0');

/** String wie in JavaScript zeigen: unsichtbare Zeichen als \uXXXX */
function showJs(s: string): string {
  let out = '';
  for (const ch of s) {
    const cp = ch.codePointAt(0)!;
    if (ch === '"') out += '\\"';
    else if (ch === '\\') out += '\\\\';
    else if (ch === '\n') out += '\\n';
    else if (ch === '\t') out += '\\t';
    else if (ch === '\r') out += '\\r';
    else if (isInvisible(ch)) out += cp > 0xffff ? `\\u{${hex(cp)}}` : `\\u${hex(cp)}`;
    else out += ch;
  }
  return `"${out}"`;
}

interface TNode {
  key: string;
  kind: 'element' | 'text' | 'comment';
  name: string;
  attrs: [string, string][];
  text: string;
  children: TNode[];
}

function convert(node: Node, key: string): TNode | null {
  const base = { key, attrs: [] as [string, string][], text: '', children: [] as TNode[] };
  if (node.nodeType === Node.TEXT_NODE) return { ...base, kind: 'text', name: '#text', text: node.textContent ?? '' };
  if (node.nodeType === Node.COMMENT_NODE) return { ...base, kind: 'comment', name: '#comment', text: node.textContent ?? '' };
  if (node.nodeType === Node.ELEMENT_NODE) {
    const el = node as Element;
    return {
      ...base,
      kind: 'element',
      name: el.localName,
      attrs: Array.from(el.attributes).map((a) => [a.name, a.value] as [string, string]),
      children: Array.from(el.childNodes)
        .slice(0, 200)
        .map((c, i) => convert(c, `${key}.${i}`))
        .filter((c): c is TNode => c !== null),
    };
  }
  return null;
}

interface Parsed {
  tree: TNode[];
  /** textContent bzw. Attributwert */
  value: string | null;
  serialized: string;
}

function parse(input: string, ctx: Ctx): Parsed | null {
  if (typeof DOMParser === 'undefined') return null;
  const source = ctx === 'text' ? `<p>${input}</p>` : `<a href="${input}">Link</a>`;
  let doc: Document;
  try {
    // Eigenes Dokument ohne Browsing Context: Skripte laufen nicht, Event-Handler werden nicht aufgerufen (MDN).
    doc = new DOMParser().parseFromString(`<!DOCTYPE html><body>${source}`, 'text/html');
  } catch {
    return null;
  }
  const body = doc.body;
  const a = ctx === 'attr' ? body.querySelector('a') : null;
  return {
    tree: Array.from(body.childNodes)
      .slice(0, 200)
      .map((n, i) => convert(n, String(i)))
      .filter((n): n is TNode => n !== null),
    value: ctx === 'text' ? body.textContent : a ? a.getAttribute('href') : null,
    serialized: body.innerHTML,
  };
}

function TreeItem({ node }: { node: TNode }) {
  let label: ReactNode;
  if (node.kind === 'element') {
    label = (
      <span>
        <span className="ent-punct">&lt;</span>
        <span className="ent-tag">{node.name}</span>
        {node.attrs.map(([n, v]) => (
          <span key={n}>
            {' '}
            <span className="ent-attr">{n}</span>
            <span className="ent-punct">=</span>
            <span className="ent-str">{showJs(v)}</span>
          </span>
        ))}
        <span className="ent-punct">&gt;</span>
      </span>
    );
  } else {
    label = (
      <span>
        <span className="ent-meta">{node.name}</span> <span className="ent-str">{showJs(node.text)}</span>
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

function CodePointTable({ value, labelId }: { value: string; labelId: string }) {
  const chars = Array.from(value);
  const shown = chars.slice(0, MAX_CP);
  return (
    <div className="ent-cp-wrap" role="region" aria-labelledby={labelId} tabIndex={0}>
      <table className="ent-cp">
        <thead>
          <tr>
            <th scope="col">Zeichen</th>
            <th scope="col">Code Point</th>
            <th scope="col" className="ent-cp-ref">Referenz</th>
            <th scope="col">Name oder Kategorie</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((ch, i) => {
            const cp = ch.codePointAt(0)!;
            const invisible = isInvisible(ch);
            return (
              <tr key={i} className={invisible ? 'ent-cp-invisible' : undefined}>
                <td className="ent-cp-char">
                  {invisible ? <span className="ent-cp-ph">unsichtbar</span> : ch === ' ' ? <span className="ent-cp-ph">Leerzeichen</span> : ch}
                </td>
                <td>
                  <code>U+{hex(cp)}</code>
                </td>
                <td className="ent-cp-ref">
                  <code>&amp;#x{cp.toString(16).toUpperCase()};</code>
                </td>
                <td>
                  {NAMES[cp] ? <span className="ent-cp-name">{NAMES[cp]}</span> : null}
                  {NAMES[cp] ? ' · ' : null}
                  {category(ch)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {chars.length > MAX_CP && <p className="ent-empty">Gekürzt: Es werden die ersten {MAX_CP} von {chars.length} Zeichen gezeigt.</p>}
    </div>
  );
}

/** Playground: Text oder HTML mit Zeichenreferenzen eingeben, der Browser parst es mit DOMParser. */
export default function EntityPlayground() {
  const [s, setS] = useState(START);
  const [ready, setReady] = useState(false);
  const inputId = useId();
  const treeId = useId();
  const cpId = useId();

  // DOMParser gibt es nur im Browser. Beim statischen Export wird zuerst ohne Ergebnis gerendert.
  useEffect(() => setReady(true), []);

  const parsed = useMemo(() => (ready ? parse(s.input, s.ctx) : null), [ready, s.input, s.ctx]);
  const preset = PRESETS.find((p) => p.id === s.presetId);

  const onPreset = (id: string) => {
    const p = PRESETS.find((x) => x.id === id);
    setS((prev) => (p ? { ...prev, presetId: id, input: p.input, ctx: p.ctx, width: p.width ?? 320 } : { ...prev, presetId: CUSTOM }));
  };
  const onInput = (value: string) => {
    setS((prev) => {
      const p = PRESETS.find((x) => x.id === prev.presetId);
      return { ...prev, input: value, presetId: p && p.input === value ? p.id : CUSTOM };
    });
  };

  const value = parsed?.value ?? null;
  const computed: ComputedValue[] = parsed
    ? [
        {
          label: s.ctx === 'text' ? 'textContent' : "getAttribute('href')",
          value: value === null ? 'null' : showJs(value),
          hint: value === null ? 'Kein a-Element gefunden' : 'unsichtbare Zeichen als \\uXXXX',
        },
        { label: 'Code Points', value: value === null ? '–' : String(Array.from(value).length) },
        { label: '.length', value: value === null ? '–' : String(value.length), hint: 'UTF-16-Codeeinheiten' },
      ]
    : [];

  const result = preset ? (
    preset.explain(s.ctx)
  ) : (
    <p>
      Eigene Eingabe. Vergleiche: Was hast du geschrieben, was steht im DOM, und was schreibt der Browser beim Serialisieren
      zurück? Erklärungen gibt es nur bei den Beispielen.
    </p>
  );

  const previewCss = `p{margin:0}body>*{max-width:${s.width}px;outline:1px dashed #b9a5c4;outline-offset:2px}`;

  return (
    <div className="ent-play">
      <Playground
        title="Was macht der Parser aus deinen Referenzen?"
        previewLabel="Ergebnis des Parsers"
        task={
          <p>
            Wähle ein Beispiel oder tippe selbst. Dein Browser parst die Eingabe mit <code>DOMParser</code>, entweder als Text in
            einem <code>&lt;p&gt;</code> oder als Wert von <code>href=&quot;…&quot;</code>. Vergleiche Text, Code Points, DOM und
            Serialisierung.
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
            <Segmented
              label="Kontext"
              value={s.ctx}
              options={[
                { value: 'text', label: 'Text im Element' },
                { value: 'attr', label: 'Attributwert' },
              ]}
              onChange={(v) => setS((p) => ({ ...p, ctx: v }))}
            />
            <div className="pg-field">
              <label htmlFor={inputId} className="pg-field-head">
                {s.ctx === 'text' ? 'Eingabe (landet in <p>…</p>)' : 'Eingabe (landet in href="…")'}
              </label>
              <textarea
                id={inputId}
                className="ent-input"
                value={s.input}
                rows={3}
                spellCheck={false}
                autoCapitalize="off"
                autoCorrect="off"
                onChange={(e) => onInput(e.target.value)}
              />
            </div>
            <Slider label="Breite der Vorschau" value={s.width} min={60} max={320} step={10} unit="px" onChange={(v) => setS((p) => ({ ...p, width: v }))} />
          </>
        }
        preview={
          <div className="ent-stack">
            <h4 id={cpId} className="pg-sub">
              Code Points {s.ctx === 'text' ? 'im Text' : 'im Attributwert'}
            </h4>
            {parsed && value !== null ? (
              <CodePointTable value={value} labelId={cpId} />
            ) : (
              <p className="ent-empty">{parsed ? 'Kein a-Element gefunden.' : 'Die Tabelle erscheint, sobald dein Browser die Seite geladen hat.'}</p>
            )}
            <h4 id={treeId} className="pg-sub">
              DOM-Baum (body)
            </h4>
            <div className="ent-tree" role="region" aria-labelledby={treeId} tabIndex={0}>
              {parsed ? (
                <ul>
                  {parsed.tree.map((n) => (
                    <TreeItem key={n.key} node={n} />
                  ))}
                </ul>
              ) : (
                <p className="ent-empty">Der Baum erscheint, sobald dein Browser die Seite geladen hat.</p>
              )}
            </div>
          </div>
        }
        aside={
          parsed ? (
            <div className="ent-stack">
              <p className="pg-sub">So sieht es aus</p>
              <LivePreview title="Vorschau: geparstes HTML" html={parsed.serialized} css={previewCss} minHeight={70} />
            </div>
          ) : null
        }
        computed={computed}
        result={result}
        code={parsed ? [{ lang: 'html', code: parsed.serialized, label: 'Serialisiert: body.innerHTML' }] : []}
        note={
          <>
            Alles live von deinem Browser: <code>DOMParser.parseFromString(…, &apos;text/html&apos;)</code> mit DOCTYPE. Darin
            laufen keine Skripte. Namen in der Tabelle nur für eine feste Auswahl bekannter Zeichen, sonst die Unicode-Kategorie.
            Parse-Fehler meldet <code>DOMParser</code> nicht, die Erklärungen nennen sie laut Spezifikation. Neuere Browser maskieren
            beim Serialisieren auch <code>&lt;</code> und <code>&gt;</code> in Attributwerten (aktuelle Spezifikation), ältere nicht.
          </>
        }
      />
    </div>
  );
}

const CALC_START = 'Preis < 10 € & "Rabatt" für Tom & Jerry';

/** Escape-Rechner: Was muss in Text, was in einen Attributwert mit doppelten Anführungszeichen? */
export function EscapeCalculator() {
  const [value, setValue] = useState(CALC_START);
  const [ready, setReady] = useState(false);
  const id = useId();
  useEffect(() => setReady(true), []);

  // Sichere Minimalregel (eigene Vereinfachung): jedes & maskieren, dazu < im Text bzw. " im Attribut
  const minText = value.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const minAttr = value.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

  const fromBrowser = useMemo(() => {
    if (!ready || typeof DOMParser === 'undefined') return null;
    const doc = new DOMParser().parseFromString('<!DOCTYPE html><body>', 'text/html');
    const p = doc.createElement('p');
    p.textContent = value;
    const span = doc.createElement('span');
    span.setAttribute('title', value);
    // Rundreise: Die Minimalform wieder parsen und mit dem Original vergleichen
    const back = new DOMParser().parseFromString(`<!DOCTYPE html><body><p>${minText}</p><span title="${minAttr}"></span>`, 'text/html');
    const backText = back.body.querySelector('p')?.textContent ?? '';
    const backAttr = back.body.querySelector('span')?.getAttribute('title') ?? '';
    // Der Parser macht aus CR bzw. CRLF immer LF. Das ist keine Frage des Escapings.
    const norm = value.replace(/\r\n?/g, '\n');
    return { text: p.innerHTML, attr: span.outerHTML, okText: backText === norm, okAttr: backAttr === norm };
  }, [ready, value, minText, minAttr]);

  return (
    <section className="gb ent-calc not-prose" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">
            <Icon name="play" size={14} className="fill-current" /> Werkzeug
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Escape-Rechner
          </h3>
        </div>
        <button type="button" className="btn btn-ghost pg-reset" onClick={() => setValue(CALC_START)}>
          <Icon name="reset" size={16} /> Zurücksetzen
        </button>
      </header>
      <div className="gb-task">
        <p>
          Gib beliebigen Text ein. Du siehst, was du mindestens maskieren musst: im Text eines Elements und im Wert eines Attributs
          mit doppelten Anführungszeichen. Darunter steht, was der Browser selbst beim Serialisieren schreibt.
        </p>
      </div>
      <div className="pg-field ent-calc-field">
        <label htmlFor={`${id}-in`} className="pg-field-head">
          Dein Text (roh, ohne Referenzen)
        </label>
        <textarea
          id={`${id}-in`}
          className="ent-input"
          value={value}
          rows={2}
          spellCheck={false}
          autoCapitalize="off"
          autoCorrect="off"
          onChange={(e) => setValue(e.target.value)}
        />
      </div>
      <div className="ent-calc-grid">
        <div>
          <h4 className="pg-sub">Im Text: &amp; und &lt;</h4>
          <CodeView code={`<p>${minText}</p>`} lang="html" label="Minimal maskiert" />
          {fromBrowser && <CodeView code={fromBrowser.text} lang="html" label="Browser: p.textContent = …; p.innerHTML" />}
          {fromBrowser && (
            <p className={fromBrowser.okText ? 'ent-ok' : 'ent-bad'}>
              Zurückgeparst: {fromBrowser.okText ? 'identisch mit deiner Eingabe' : 'weicht ab'}
            </p>
          )}
        </div>
        <div>
          <h4 className="pg-sub">Im Attribut &quot;…&quot;: &amp; und &quot;</h4>
          <CodeView code={`<span title="${minAttr}"></span>`} lang="html" label="Minimal maskiert" />
          {fromBrowser && <CodeView code={fromBrowser.attr} lang="html" label="Browser: setAttribute(); outerHTML" />}
          {fromBrowser && (
            <p className={fromBrowser.okAttr ? 'ent-ok' : 'ent-bad'}>
              Zurückgeparst: {fromBrowser.okAttr ? 'identisch mit deiner Eingabe' : 'weicht ab'}
            </p>
          )}
        </div>
      </div>
      <p className="pg-note">
        „Minimal“ ist eine sichere Vereinfachung: Wir maskieren <strong>jedes</strong> <code>&amp;</code>, auch wo die
        Spezifikation ein nacktes <code>&amp;</code> erlauben würde. Gilt nur für HTML-Text und Attributwerte in Anführungszeichen.
        Für URLs, JavaScript, CSS und Event-Handler-Attribute wie <code>onclick</code> reicht HTML-Escaping nicht.
      </p>
    </section>
  );
}
