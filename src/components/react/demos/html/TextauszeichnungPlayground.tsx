'use client';

import { useCallback, useState } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/textauszeichnung.css';

// ---------------------------------------------------------------------------
// Daten: Elemente, Bedeutung laut Spezifikation, Rolle laut HTML-AAM, Screenreader-Test
// ---------------------------------------------------------------------------

/** Elemente, die du im Satz wählen kannst */
type Tag = 'strong' | 'em' | 'b' | 'i' | 'mark' | 's' | 'del' | 'small' | 'span';

const TAG_OPTIONS: { value: Tag; label: string }[] = [
  { value: 'strong', label: '<strong>' },
  { value: 'em', label: '<em>' },
  { value: 'b', label: '<b>' },
  { value: 'i', label: '<i>' },
  { value: 'mark', label: '<mark>' },
  { value: 's', label: '<s>' },
  { value: 'del', label: '<del>' },
  { value: 'small', label: '<small>' },
  { value: 'span', label: '<span class="fett"> (nur CSS)' },
];

interface Info {
  /** Bedeutung laut WHATWG HTML, frei übersetzt */
  meaning: string;
  /** Implizite Rolle laut HTML-AAM (Editor's Draft, geprüft Dezember 2026) */
  role: string;
  /** Kurzform für die Tabelle */
  short?: string;
  /** Ergebnis im Screenreader-Test von Steve Faulkner (TPGi, 2023, Standardeinstellungen) */
  sr: string;
}

/** Schlüssel: Element oder Sonderfall (z.B. span.fett, abbr mit title) */
const INFO: Record<string, Info> = {
  strong: {
    meaning: 'Starke Wichtigkeit, Ernst oder Dringlichkeit. Jedes weitere strong steigert die Wichtigkeit.',
    role: 'strong',
    sr: 'Kein getesteter Screenreader zeigt es an.',
  },
  em: {
    meaning: 'Betonung (stress emphasis). Wo sie sitzt, ändert den Sinn des Satzes. Jedes weitere em verstärkt sie.',
    role: 'emphasis',
    sr: 'Kein getesteter Screenreader zeigt es an.',
  },
  b: {
    meaning: 'Lenkt die Aufmerksamkeit auf Text, ohne ihn wichtiger zu machen und ohne andere Stimme. Letzte Wahl.',
    role: 'generic',
    sr: 'Kein getesteter Screenreader zeigt es an.',
  },
  i: {
    meaning: 'Andere Stimme oder Stimmung: Fachbegriff, fremdsprachige Wendung (mit lang), Gedanke, Schiffsname.',
    role: 'generic',
    sr: 'Kein getesteter Screenreader zeigt es an.',
  },
  mark: {
    meaning: 'Markiert, weil es in einem anderen Zusammenhang relevant ist, zum Beispiel als Treffer einer Suche.',
    role: 'mark (ARIA 1.3, Entwurf). ARIA in HTML: keine Rolle',
    short: 'mark (Entwurf)',
    sr: 'JAWS und NVDA sagen es an, die übrigen getesteten nicht.',
  },
  s: {
    meaning: 'Nicht mehr zutreffend oder nicht mehr relevant. Nicht für Änderungen am Dokument.',
    role: 'deletion',
    sr: 'Nur NVDA sagt es an („deleted“).',
  },
  del: {
    meaning: 'Aus dem Dokument entfernt: eine Änderung, optional mit cite und datetime.',
    role: 'deletion',
    sr: 'JAWS und NVDA sagen es an.',
  },
  ins: {
    meaning: 'Zum Dokument hinzugefügt: eine Änderung, das Gegenstück zu del.',
    role: 'insertion',
    sr: 'JAWS und NVDA sagen es an.',
  },
  small: {
    meaning: 'Randbemerkung, Kleingedrucktes. Schwächt Betonung oder Wichtigkeit nicht ab.',
    role: 'generic',
    sr: 'Nicht Teil des Tests.',
  },
  span: {
    meaning: 'Keine Bedeutung. Das Fett kommt nur aus der CSS-Klasse.',
    role: 'generic',
    sr: 'Nicht Teil des Tests.',
  },
  abbr: { meaning: 'Abkürzung. title enthält, falls gesetzt, die Langform und sonst nichts.', role: 'keine entsprechende Rolle', short: 'keine', sr: 'Nicht Teil des Tests.' },
  q: { meaning: 'Zitat aus einer anderen Quelle. Die Anführungszeichen setzt der Browser.', role: 'generic', sr: 'Nicht Teil des Tests.' },
  cite: { meaning: 'Titel eines Werks, kein Personenname.', role: 'keine entsprechende Rolle', short: 'keine', sr: 'Nicht Teil des Tests.' },
  code: { meaning: 'Ein Stück Computer-Code.', role: 'code', sr: 'Nicht Teil des Tests.' },
  sub: { meaning: 'Tiefgestellt, nur für Konventionen mit Bedeutung.', role: 'subscript', sr: 'Nicht Teil des Tests.' },
  time: { meaning: 'Zeitangabe, maschinenlesbar im Attribut datetime.', role: 'time', sr: 'Nicht Teil des Tests.' },
};

// ---------------------------------------------------------------------------
// Sätze: Welches Element passt?
// ---------------------------------------------------------------------------

interface Scenario {
  id: string;
  label: string;
  /** Was die Autorin meint */
  intent: string;
  pre: string;
  /** Text vor und nach dem Schlüsselwort. Beim Verschachteln umschließt das äußere Element a + key + b. */
  a: string;
  key: string;
  b: string;
  /** HTML nach der Stelle (fest, von mir geschrieben) */
  postHtml: string;
  lang?: string;
  best: Tag[];
  why: string;
  /** Eigene Rückmeldung für bestimmte falsche Wahlen */
  wrong?: Partial<Record<Tag, string>>;
}

const SCENARIOS: Scenario[] = [
  {
    id: 'warn',
    label: 'Warnung vor Datenverlust',
    intent: 'Eine Warnung. Die Stelle ist wichtig, der Sinn des Satzes bleibt gleich.',
    pre: 'Achtung: ',
    a: 'Das Update löscht ',
    key: 'alle',
    b: ' Entwürfe.',
    postHtml: ' Speichere sie vorher.',
    best: ['strong'],
    why: 'Eine Warnung ist Wichtigkeit, Ernst oder Dringlichkeit: strong.',
    wrong: {
      b: 'Sieht genauso aus wie strong. b sagt aber ausdrücklich: keine zusätzliche Wichtigkeit. Für eine Warnung ist das die falsche Aussage.',
      span: 'Optisch fett, aber ohne jede Bedeutung. Wer den DOM liest, findet keine Warnung, nur einen generischen Container.',
      em: 'em betont und ändert damit den Sinn des Satzes. Hier soll aber nichts umgedeutet werden: Der Teil ist wichtig.',
      mark: 'mark heißt „relevant in einem anderen Zusammenhang“, etwa für eine Suche. Wichtigkeit drückt strong aus. MDN warnt ausdrücklich vor der Verwechslung.',
    },
  },
  {
    id: 'stress',
    label: 'Betonung, die den Sinn ändert',
    intent: 'Gesprochen läge die Betonung auf „heute“. Ohne sie wäre unklar, worum es geht.',
    pre: 'Ich habe gesagt, ',
    a: 'du sollst ',
    key: 'heute',
    b: ' deployen',
    postHtml: ', nicht morgen.',
    best: ['em'],
    why: 'Betonung, die den Sinn verschiebt, ist em. Setzt du sie auf ein anderes Wort, ändert sich die Aussage.',
    wrong: {
      i: 'Sieht gleich aus wie em. i ist aber „andere Stimme“, keine Betonung. Die Spezifikation sagt: em ist kein allgemeines Kursiv-Element, und i ist keine Betonung.',
      strong: 'strong macht die Stelle wichtig, ändert aber laut Spezifikation den Sinn nicht. Hier geht es genau um den Sinn: heute, nicht morgen.',
    },
  },
  {
    id: 'search',
    label: 'Treffer in Suchergebnissen',
    intent: 'Die Suche nach „grid“ hat diese Stelle gefunden. Sie ist für die Suche relevant, nicht wichtiger als der Rest.',
    pre: 'Treffer für „grid“: ',
    a: 'Mit CSS ',
    key: 'Grid',
    b: ' baust du zweidimensionale Layouts.',
    postHtml: '',
    best: ['mark'],
    why: 'Relevanz für einen anderen Zusammenhang, hier die Suchanfrage: Das ist genau das Beispiel der Spezifikation für mark.',
    wrong: {
      strong: 'Der Treffer ist nicht wichtiger als der Rest des Satzes, nur relevant für die Suche. Dafür ist mark da.',
      b: 'b ginge zur Not („Aufmerksamkeit ohne Wichtigkeit“). Für Suchtreffer gibt es mit mark aber ein passenderes Element, und b ist die letzte Wahl.',
    },
  },
  {
    id: 'foreign',
    label: 'Fremdsprachige Wendung',
    intent: 'Eine französische Redewendung mitten im deutschen Text. Sie ist abgesetzt, aber nicht betont.',
    pre: 'Nach dem Merge war die Entscheidung ein ',
    a: '',
    key: 'fait accompli',
    b: '',
    postHtml: '. Niemand konnte sie noch ändern.',
    lang: 'fr',
    best: ['i'],
    why: 'Eine Wendung aus einer anderen Sprache ist „andere Stimme“: i, und dazu lang="fr". lang setzt die Demo an jedes gewählte Element.',
    wrong: {
      em: 'Sieht gleich aus wie i. em wäre aber eine Betonung, die den Sinn ändert. Die Wendung ist nur abgesetzt, nicht betont.',
      span: 'span mit lang ist nicht falsch, wenn du gar keine Hervorhebung willst. Soll die Wendung abgesetzt erscheinen, ist i laut Spezifikation das passende Element.',
    },
  },
  {
    id: 'product',
    label: 'Produktname in einem Test',
    intent: 'Der Name soll beim Überfliegen auffallen. Wichtiger als der Rest ist er nicht.',
    pre: 'Im Test: Die ',
    a: '',
    key: 'Tastatur K7',
    b: '',
    postHtml: ' tippt leise, der Akku hält zwei Wochen.',
    best: ['b'],
    why: 'Aufmerksamkeit ohne Wichtigkeit, ohne andere Stimme: b. Produktnamen in einem Test nennt die Spezifikation als Beispiel.',
    wrong: {
      strong: 'Optisch gleich. strong sagt aber: Diese Stelle ist wichtiger als der Rest. Gemeint ist nur, dass der Name auffällt.',
      span: 'Geht, wenn es nur um Optik geht. Willst du ausdrücken, dass der Name bewusst hervorgehoben ist, passt b.',
    },
  },
  {
    id: 'price',
    label: 'Alter Preis, nicht mehr gültig',
    intent: 'Der alte Preis gilt nicht mehr. Das ist keine Korrektur am Text, sondern eine Information für Kunden.',
    pre: 'Sonderangebot: ',
    a: '',
    key: '49 €',
    b: '',
    postHtml: ' jetzt 39 €.',
    best: ['s'],
    why: 'Nicht mehr zutreffend: s. del wäre für eine Änderung am Dokument gedacht.',
    wrong: {
      del: 'Sieht gleich aus wie s. del dokumentiert aber eine Änderung am Dokument (wie in einer Versionsgeschichte). Der alte Preis ist nur nicht mehr gültig: s.',
      span: 'Durchgestrichen nur per CSS hätte keine Bedeutung. s sagt: nicht mehr zutreffend.',
    },
  },
  {
    id: 'edit',
    label: 'Korrektur im Text',
    intent: 'Der Raum wurde im Dokument korrigiert. Die Änderung soll nachvollziehbar bleiben, das Neue steht in ins.',
    pre: 'Korrektur: Das Treffen ist in ',
    a: '',
    key: 'Raum 3',
    b: '',
    postHtml: ' <ins>Raum 5</ins>.',
    best: ['del'],
    why: 'Eine Änderung am Dokument: del für das Entfernte, ins für das Neue.',
    wrong: {
      s: 'Sieht gleich aus wie del. s heißt aber nur „nicht mehr zutreffend“. Für eine Änderung am Text, zusammen mit ins, ist del das Gegenstück.',
    },
  },
  {
    id: 'smallprint',
    label: 'Kleingedrucktes',
    intent: 'Ein rechtlicher Hinweis. Er ist eine Randbemerkung, aber nicht unwichtig.',
    pre: 'Nur 39 € im Monat. ',
    a: '',
    key: 'Mindestlaufzeit 24 Monate.',
    b: '',
    postHtml: '',
    best: ['small'],
    why: 'Kleingedrucktes und Randbemerkungen: small. Wichtig: small macht den Text laut Spezifikation nicht unwichtiger.',
    wrong: {
      span: 'Kleiner per CSS ginge, hätte aber keine Bedeutung. small sagt: Das ist Kleingedrucktes.',
    },
  },
];

const START = { scenario: 'warn', tag: 'b' as Tag, nested: false, reset: false };

// ---------------------------------------------------------------------------
// HTML und CSS für die Vorschau
// ---------------------------------------------------------------------------

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const openTag = (tag: Tag, lang?: string) => {
  const l = lang ? ` lang="${lang}"` : '';
  return tag === 'span' ? `<span class="fett"${l}>` : `<${tag}${l}>`;
};
const closeTag = (tag: Tag) => `</${tag}>`;
const selector = (tag: Tag) => (tag === 'span' ? 'span.fett' : tag);

function sentenceHtml(sc: Scenario, tag: Tag, nested: boolean): string {
  const o = openTag(tag, sc.lang);
  const c = closeTag(tag);
  const inner = nested ? `${esc(sc.a)}${openTag(tag)}${esc(sc.key)}${c}${esc(sc.b)}` : esc(sc.key);
  const body = nested ? `${o}${inner}${c}` : `${esc(sc.a)}${o}${inner}${c}${esc(sc.b)}`;
  return `<p id="satz">${esc(sc.pre)}${body}${sc.postHtml}</p>`;
}

/** Vergleichsliste: jedes Element einmal, Messung im iframe */
const COMPARE: { key: string; label: string; html: string }[] = [
  { key: 'strong', label: 'strong', html: '<strong>Beispiel</strong>' },
  { key: 'b', label: 'b', html: '<b>Beispiel</b>' },
  { key: 'em', label: 'em', html: '<em>Beispiel</em>' },
  { key: 'i', label: 'i', html: '<i>Beispiel</i>' },
  { key: 'mark', label: 'mark', html: '<mark>Beispiel</mark>' },
  { key: 's', label: 's', html: '<s>Beispiel</s>' },
  { key: 'del', label: 'del', html: '<del>Beispiel</del>' },
  { key: 'ins', label: 'ins', html: '<ins>Beispiel</ins>' },
  { key: 'small', label: 'small', html: '<small>Beispiel</small>' },
  { key: 'span', label: 'span.fett', html: '<span class="fett">Beispiel</span>' },
  { key: 'abbr', label: 'abbr[title]', html: '<abbr title="Cascading Style Sheets">CSS</abbr>' },
  { key: 'q', label: 'q', html: '<q>Beispiel</q>' },
  { key: 'cite', label: 'cite', html: '<cite>Beispiel</cite>' },
  { key: 'code', label: 'code', html: '<code>Beispiel</code>' },
  { key: 'sub', label: 'sub', html: 'H<sub>2</sub>O' },
  { key: 'time', label: 'time', html: '<time datetime="2026-12-03">3. Dezember</time>' },
];

const COMPARE_HTML = `<ul class="vergleich">\n${COMPARE.map((c) => `  <li><span class="k">${esc(c.label)}</span> ${c.html}</li>`).join('\n')}\n</ul>`;

const BASE_CSS = `#satz { margin: 0 0 16px; font-size: 18px; line-height: 1.6; }
.fett { font-weight: 700; }
.vergleich { display: grid; grid-template-columns: repeat(auto-fill, minmax(120px, 1fr)); gap: 6px 16px; margin: 0; padding: 12px 0 0; border-top: 1px solid #e3dbe8; list-style: none; font-size: 15px; }
.vergleich .k { display: block; font: 12px/1.4 ui-monospace, Consolas, monospace; color: #6b5a74; }`;

// Auszug aus "Reset CSS" v2.0 von Eric Meyer (Public Domain), nur die Textelemente
const RESET_CSS = `/* Auszug aus „Reset CSS“ v2.0 von Eric Meyer */
span, abbr, cite, code, del, em, ins, q, s, small, strong, sub, b, i, mark, time {
  margin: 0; padding: 0; border: 0;
  font-size: 100%; font: inherit; vertical-align: baseline;
}
q { quotes: none; }
q:before, q:after { content: ''; content: none; }`;

// ---------------------------------------------------------------------------
// Messen und mit dem UA-Stylesheet der Spezifikation vergleichen
// ---------------------------------------------------------------------------

const PROPS = ['font-weight', 'font-style', 'font-size', 'font-family', 'text-decoration-line', 'text-decoration-style', 'background-color', 'color', 'vertical-align'] as const;
type Prop = (typeof PROPS)[number];
type Styles = Record<Prop, string> & { before: string };

function read(doc: Document, el: Element): Styles {
  const win = doc.defaultView!;
  const cs = win.getComputedStyle(el);
  const out = {} as Styles;
  for (const p of PROPS) out[p] = cs.getPropertyValue(p);
  out.before = win.getComputedStyle(el, '::before').getPropertyValue('content');
  return out;
}

/** Was sich gegenüber dem umgebenden Text unterscheidet */
function diffOf(el: Styles, base: Styles): string[] {
  const d: string[] = [];
  for (const p of PROPS) if (el[p] !== base[p]) d.push(`${p}: ${el[p]}`);
  if (el.before && el.before !== 'none' && el.before !== 'normal') d.push(`::before content: ${el.before}`);
  return d;
}

/** bolder laut CSS Fonts (siehe MDN font-weight, „Meaning of relative weights“) */
const bolder = (w: number) => (w < 350 ? 400 : w < 550 ? 700 : w < 900 ? 900 : w);
const px = (v: string) => parseFloat(v);

interface Check {
  ok: boolean;
  expected: string;
}

/**
 * Erwartung laut UA-Stylesheet der Spezifikation (Rendering, Phrasing content),
 * optional mit dem Reset (font: inherit, vertical-align: baseline, keine q-Anführungszeichen).
 */
function expect(key: string, el: Styles, base: Styles, reset: boolean): Check {
  const baseW = Number(base['font-weight']);
  const w = Number(el['font-weight']);
  const same = (p: Prop) => el[p] === base[p];
  switch (key) {
    case 'strong':
    case 'b': {
      const want = reset ? baseW : bolder(baseW);
      return { ok: w === want, expected: `font-weight ${want}${reset ? ' (geerbt)' : ` (bolder von ${baseW})`}` };
    }
    case 'em':
    case 'i':
    case 'cite':
      return reset
        ? { ok: el['font-style'] === base['font-style'], expected: `font-style ${base['font-style']} (geerbt)` }
        : { ok: el['font-style'] === 'italic', expected: 'font-style italic' };
    case 'mark':
      return {
        ok: el['background-color'] === 'rgb(255, 255, 0)' && el.color === 'rgb(0, 0, 0)',
        expected: 'background yellow, color black (laut Spezifikation „nur ein Vorschlag“)',
      };
    case 's':
    case 'del':
      return { ok: el['text-decoration-line'] === 'line-through', expected: 'text-decoration line-through' };
    case 'ins':
      return { ok: el['text-decoration-line'] === 'underline', expected: 'text-decoration underline' };
    case 'small':
      return reset
        ? { ok: same('font-size'), expected: `font-size ${base['font-size']} (geerbt)` }
        : { ok: px(el['font-size']) < px(base['font-size']), expected: 'font-size smaller (kleiner als der Text drumherum)' };
    case 'span':
      return { ok: w === 700, expected: 'font-weight 700 (aus .fett)' };
    case 'abbr':
      return {
        ok: el['text-decoration-line'] === 'underline' && el['text-decoration-style'] === 'dotted',
        expected: 'text-decoration dotted underline',
      };
    case 'q':
      return reset ? { ok: el.before === 'none', expected: '::before content none (Reset)' } : { ok: el.before === 'open-quote', expected: '::before content open-quote' };
    case 'code':
      return reset ? { ok: same('font-family'), expected: 'font-family geerbt' } : { ok: el['font-family'] === 'monospace', expected: 'font-family monospace' };
    case 'sub':
      return reset
        ? { ok: el['vertical-align'] === 'baseline' && same('font-size'), expected: 'vertical-align baseline, font-size geerbt' }
        : { ok: el['vertical-align'] === 'sub' && px(el['font-size']) < px(base['font-size']), expected: 'vertical-align sub, font-size smaller' };
    case 'time':
      return { ok: diffOf(el, base).length === 0, expected: 'keine Regel, sieht aus wie Text' };
    default:
      return { ok: true, expected: '–' };
  }
}

interface Row {
  key: string;
  label: string;
  diff: string[];
  check: Check;
}

interface Measure {
  base: Styles;
  outer: Styles | null;
  inner: Styles | null;
  outerCheck: Check | null;
  innerCheck: Check | null;
  lang: string;
  rows: Row[];
}

function measure(doc: Document, tag: Tag, nested: boolean, reset: boolean): Measure | null {
  const p = doc.getElementById('satz');
  if (!p) return null;
  const base = read(doc, p);
  const sel = selector(tag);
  const outerEl = p.querySelector(`:scope > ${sel}`);
  const innerEl = nested ? outerEl?.querySelector(`:scope > ${sel}`) ?? null : null;
  const outer = outerEl ? read(doc, outerEl) : null;
  const inner = innerEl ? read(doc, innerEl) : null;
  const rows: Row[] = [];
  doc.querySelectorAll('.vergleich > li').forEach((li, i) => {
    const target = li.querySelector(':scope > :not(.k)');
    const c = COMPARE[i];
    if (!target || !c) return;
    const liStyles = read(doc, li);
    const s = read(doc, target);
    rows.push({ key: c.key, label: c.label, diff: diffOf(s, liStyles), check: expect(c.key, s, liStyles, reset) });
  });
  return {
    base,
    outer,
    inner,
    outerCheck: outer ? expect(tag, outer, base, reset) : null,
    // Das innere Element erbt vom äußeren: Erwartung relativ zum äußeren rechnen
    innerCheck: inner && outer ? expect(tag, inner, outer, reset) : null,
    lang: outerEl ? (outerEl as HTMLElement).lang : '',
    rows,
  };
}

// ---------------------------------------------------------------------------
// Komponente
// ---------------------------------------------------------------------------

/** Textauszeichnung: Element wählen, Standard-Darstellung messen, Bedeutung und Rolle vergleichen. */
export default function TextauszeichnungPlayground() {
  const [s, setS] = useState(START);
  const [m, setM] = useState<Measure | null>(null);

  const sc = SCENARIOS.find((x) => x.id === s.scenario) ?? SCENARIOS[0];
  const html = `${sentenceHtml(sc, s.tag, s.nested)}\n${COMPARE_HTML}`;
  const css = s.reset ? `${BASE_CSS}\n\n${RESET_CSS}` : BASE_CSS;

  const { tag, nested, reset } = s;
  const onRender = useCallback((doc: Document) => setM(measure(doc, tag, nested, reset)), [tag, nested, reset]);

  const info = INFO[s.tag];
  const isBest = sc.best.includes(s.tag);
  const bestLabel = sc.best.map((t) => `<${t}>`).join(' oder ');
  const tagLabel = s.tag === 'span' ? '<span class="fett">' : `<${s.tag}>`;
  const feedback = isBest ? sc.why : (sc.wrong?.[s.tag] ?? `${tagLabel} bedeutet laut Spezifikation: ${info.meaning} Gemeint ist hier: ${sc.intent}`);

  const pair = (p: Prop) => (m?.outer ? (m.inner ? `${m.outer[p]} → ${m.inner[p]}` : m.outer[p]) : '–');
  const mismatches = [m?.outerCheck, m?.innerCheck, ...(m?.rows.map((r) => r.check) ?? [])].filter((c): c is Check => Boolean(c && !c.ok));

  const computed: ComputedValue[] = m?.outer
    ? [
        { label: 'font-weight', value: pair('font-weight'), hint: nested ? 'außen → innen, Absatz: ' + m.base['font-weight'] : `Absatz: ${m.base['font-weight']}` },
        { label: 'font-style', value: pair('font-style'), hint: nested ? 'außen → innen' : `Absatz: ${m.base['font-style']}` },
        { label: 'text-decoration-line', value: pair('text-decoration-line'), hint: 'nur am Element selbst' },
        { label: 'background-color', value: pair('background-color'), hint: 'rgba(0, 0, 0, 0) = transparent' },
        { label: 'font-size', value: pair('font-size'), hint: `Absatz: ${m.base['font-size']}` },
        ...(m.lang ? [{ label: 'lang', value: m.lang, hint: 'Property lang des Elements' }] : []),
        {
          label: 'Abweichungen vom UA-Stylesheet',
          value: String(mismatches.length),
          hint: mismatches.length ? 'siehe Hinweise unten' : 'alle Messwerte wie laut Spezifikation erwartet',
        },
      ]
    : [];

  const nestedNote = (() => {
    if (!nested || !m?.outer || !m.inner) return null;
    const wo = m.outer['font-weight'];
    const wi = m.inner['font-weight'];
    if (reset && (s.tag === 'strong' || s.tag === 'b' || s.tag === 'em'))
      return (
        <p>
          <strong>Verschachtelt, mit Reset:</strong> Beide <code>{s.tag}</code> erben nur die Schrift des Absatzes (
          <code>{wi}</code>, <code>{m.inner['font-style']}</code>).{' '}
          {s.tag === 'b'
            ? 'Eine Steigerung definiert die Spezifikation für b ohnehin nicht.'
            : `Laut Spezifikation ist „${sc.key}“ trotzdem ${s.tag === 'em' ? 'stärker betont' : 'wichtiger'}. CSS ändert die Bedeutung nicht.`}
        </p>
      );
    if (s.tag === 'em')
      return (
        <p>
          <strong>Verschachtelt:</strong> Gemessen ändert sich nichts, beide <code>em</code> sind <code>{m.inner['font-style']}</code>. Laut
          Spezifikation trägt „{sc.key}“ jetzt aber eine <strong>stärkere Betonung</strong>: Die Stufe ergibt sich aus der Zahl der
          em-Vorfahren. Diese Stufe sieht niemand.
        </p>
      );
    if (s.tag === 'strong')
      return (
        <p>
          <strong>Verschachtelt:</strong> Das innere <code>strong</code> hat <code>{wi}</code>, das äußere <code>{wo}</code>. Grund ist{' '}
          <code>font-weight: bolder</code>, das vom geerbten Wert aus rechnet. Laut Spezifikation steigt die Wichtigkeit mit jedem{' '}
          <code>strong</code>. Dass es dicker aussieht, ist ein Nebeneffekt von <code>bolder</code>, keine Regel für Bedeutung.
        </p>
      );
    if (s.tag === 'b')
      return (
        <p>
          <strong>Verschachtelt:</strong> Das innere <code>b</code> ist gemessen <code>{wi}</code> statt <code>{wo}</code>, also dicker.
          Eine Bedeutung hat das nicht: Für <code>b</code> definiert die Spezifikation keine Steigerung.
        </p>
      );
    if (s.tag === 'span')
      return (
        <p>
          <strong>Verschachtelt:</strong> Beide <code>span.fett</code> haben <code>{wi}</code>. Eine feste Zahl in CSS steigert sich nicht,
          anders als <code>bolder</code> bei <code>strong</code> und <code>b</code>.
        </p>
      );
    return (
      <p>
        <strong>Verschachtelt:</strong> Für <code>{s.tag}</code> definiert die Spezifikation keine Steigerung durch Verschachteln. Nur{' '}
        <code>em</code> und <code>strong</code> haben eine.
      </p>
    );
  })();

  const result = (
    <>
      <p className={isBest ? 'ta-verdict ta-good' : 'ta-verdict ta-bad'}>
        <strong>{isBest ? 'Passt.' : `Passt nicht. Besser: ${bestLabel}`}</strong> {feedback}
      </p>
      {nestedNote}
      {reset ? (
        <p>
          <strong>Reset an:</strong> <code>font: inherit</code> nimmt <code>strong</code>, <code>b</code>, <code>em</code>, <code>i</code>,{' '}
          <code>small</code>, <code>code</code> und <code>sub</code> ihre Optik. <code>mark</code> bleibt gelb, <code>s</code> und{' '}
          <code>del</code> bleiben durchgestrichen: Der Reset setzt <code>background</code> und <code>text-decoration</code> nicht
          zurück. Die Rolle im Accessibility Tree ändert CSS nicht.
        </p>
      ) : (
        <p>
          Vergleiche in der Tabelle <code>strong</code> mit <code>b</code> und <code>em</code> mit <code>i</code>: gleiche Messwerte,
          andere Rolle. Das Aussehen kommt aus dem Standard-Stylesheet des Browsers, die Bedeutung aus dem Element.
        </p>
      )}
      {mismatches.length > 0 && (
        <p className="ta-warn">
          <strong>Hinweis:</strong> {mismatches.length} Messwert{mismatches.length === 1 ? '' : 'e'} weich{mismatches.length === 1 ? 't' : 'en'}{' '}
          vom UA-Stylesheet der Spezifikation ab. Erwartet: {mismatches.map((c) => c.expected).join('; ')}. Browser dürfen davon
          abweichen; die Farben von <code>mark</code> nennt die Spezifikation ausdrücklich einen Vorschlag.
        </p>
      )}
    </>
  );

  return (
    <Playground
      title="Welches Element passt?"
      task={
        <p>
          Wähle einen Satz und ein Element für die hervorgehobene Stelle. Die Demo misst die Standard-Darstellung in der Vorschau und
          zeigt, was das Element laut Spezifikation bedeutet. Schalte dann <strong>Verschachteln</strong> und den{' '}
          <strong>CSS-Reset</strong> ein: Die Optik ändert sich, die Bedeutung nicht.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Satz"
            value={s.scenario}
            options={SCENARIOS.map((x) => ({ value: x.id, label: x.label }))}
            onChange={(v) => setS((p) => ({ ...p, scenario: v }))}
          />
          <Select label="Element für die Stelle" value={s.tag} options={TAG_OPTIONS} onChange={(v) => setS((p) => ({ ...p, tag: v }))} />
          <Toggle
            label="Element in sich selbst verschachteln"
            hint="Außen der ganze Satzteil, innen das Schlüsselwort"
            checked={s.nested}
            onChange={(v) => setS((p) => ({ ...p, nested: v }))}
          />
          <Toggle
            label="CSS-Reset (font: inherit)"
            hint="Auszug aus dem Reset von Eric Meyer"
            checked={s.reset}
            onChange={(v) => setS((p) => ({ ...p, reset: v }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Satz und Vergleich der Elemente" html={html} css={css} minHeight={300} onRender={onRender} />}
      aside={
        <div className="ta-panels">
          <div className="ta-panel">
            <h4>Was dein Markup sagt</h4>
            <p className="ta-intent">
              <span className="ta-lbl">Gemeint:</span> {sc.intent}
            </p>
            <dl className="ta-facts">
              <div>
                <dt>Bedeutung laut Spezifikation</dt>
                <dd>{info.meaning}</dd>
              </div>
              <div>
                <dt>Rolle laut HTML-AAM</dt>
                <dd>
                  <code>{info.role}</code>
                </dd>
              </div>
              <div>
                <dt>Screenreader, Standardeinstellung</dt>
                <dd>{info.sr}</dd>
              </div>
            </dl>
          </div>
          {m && (
            <div className="ta-panel">
              <h4 id="ta-cmp-h">Standard-Darstellung, gemessen</h4>
              <div className="ta-table-wrap" tabIndex={0} role="region" aria-labelledby="ta-cmp-h">
                <table className="ta-table">
                  <thead>
                    <tr>
                      <th scope="col">Element</th>
                      <th scope="col">Unterschied zum Text drumherum</th>
                      <th scope="col">Rolle (HTML-AAM)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {m.rows.map((r) => (
                      <tr key={r.key} className={r.key === s.tag ? 'ta-current' : undefined}>
                        <th scope="row">
                          <code>{r.label}</code>
                        </th>
                        <td>
                          {r.diff.length ? r.diff.map((d) => <span key={d} className="ta-diff">{d}</span>) : <span className="ta-none">keiner</span>}
                          {!r.check.ok && <span className="ta-mismatch">erwartet: {r.check.expected}</span>}
                        </td>
                        <td>
                          <code>{INFO[r.key]?.short ?? INFO[r.key]?.role ?? '–'}</code>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      }
      computed={computed}
      result={result}
      code={[
        { lang: 'html', code: html, label: 'Aktuelles HTML' },
        { lang: 'css', code: css, label: 'Aktuelles CSS' },
      ]}
      note="Alle Stilwerte misst die Seite mit getComputedStyle des Vorschau-Fensters. Die Erwartung stammt aus dem UA-Stylesheet der HTML-Spezifikation (Abschnitt Rendering). Die Rollen kommen aus einer Tabelle nach HTML-AAM (Editor's Draft, geprüft Dezember 2026), nicht aus dem Browser: JavaScript kann den Accessibility Tree nicht lesen. Die Screenreader-Zeile fasst einen Test von Steve Faulkner (TPGi, 2023) mit JAWS, NVDA, Narrator und VoiceOver in Standardeinstellungen zusammen. Was dein Screenreader heute ansagt, kann davon abweichen."
    />
  );
}
