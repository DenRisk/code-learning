'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/inheritance.css';

type Prop = 'color' | 'font-size' | 'font-family' | 'line-height' | 'text-align' | 'border' | 'padding' | 'background-color' | 'display';
type Keyword = 'none' | 'inherit' | 'initial' | 'unset' | 'revert' | 'revert-layer';
type ParentLh = '1.6' | '1.6em';
type KidId = 'p' | 'small' | 'a' | 'button' | 'input';

interface PropInfo {
  /** Laut MDN, Abschnitt „Formal definition“: Inherited yes/no */
  inherited: boolean;
  /** Anfangswert laut Spezifikation bzw. MDN */
  initial: string;
  /** Wert für die eigene Regel der Kinder in @layer base */
  own: string;
}

// Geprüft auf MDN (Formal definition der jeweiligen Eigenschaft), Stand Dezember 2026.
const PROPS: Record<Prop, PropInfo> = {
  color: { inherited: true, initial: 'canvastext', own: '#2e7d32' },
  'font-size': { inherited: true, initial: 'medium', own: '14px' },
  'font-family': { inherited: true, initial: 'hängt vom Browser ab', own: '"Courier New", monospace' },
  'line-height': { inherited: true, initial: 'normal', own: '1' },
  'text-align': { inherited: true, initial: 'start', own: 'right' },
  border: { inherited: false, initial: 'medium none currentcolor', own: '2px dashed #2e7d32' },
  padding: { inherited: false, initial: '0', own: '4px 8px' },
  'background-color': { inherited: false, initial: 'transparent', own: '#c8efdc' },
  display: { inherited: false, initial: 'inline', own: 'block' },
};

const PROP_OPTIONS = (Object.keys(PROPS) as Prop[]).map((p) => ({
  value: p,
  label: `${p} (${PROPS[p].inherited ? 'vererbt' : 'nicht vererbt'})`,
}));

const KEYWORD_OPTIONS = [
  { value: 'none', label: 'kein' },
  { value: 'inherit', label: 'inherit' },
  { value: 'initial', label: 'initial' },
  { value: 'unset', label: 'unset' },
  { value: 'revert', label: 'revert' },
  { value: 'revert-layer', label: 'revert-layer' },
] as const;

const KIDS: { id: KidId; label: string; form: boolean }[] = [
  { id: 'p', label: 'p', form: false },
  { id: 'small', label: 'small', form: false },
  { id: 'a', label: 'a', form: false },
  { id: 'button', label: 'button', form: true },
  { id: 'input', label: 'input', form: true },
];

const START = { prop: 'color' as Prop, keyword: 'none' as Keyword, own: false, parentLh: '1.6' as ParentLh };
type State = typeof START;

const HTML = `<div class="parent">
  <p class="kid">Absatz</p>
  <small class="kid">Kleingedrucktes</small>
  <a class="kid" href="#">Link</a>
  <button class="kid" type="button">Button</button>
  <input class="kid" value="Eingabe">
</div>`;

// In der Vorschau sollen Link, Button und Eingabe nicht per Tab erreichbar sein (reine Anschauung).
// margin und max-width gehören nicht zu den Eigenschaften im Playground, deshalb stören sie die Messung nicht.
const PREVIEW_HTML = HTML.replace('href="#"', 'href="#" tabindex="-1"')
  .replace('type="button"', 'type="button" tabindex="-1"')
  .replace('value="Eingabe"', 'value="Eingabe" tabindex="-1" aria-label="Eingabe"')
  .replace(/\n\s*/g, '');
const VISUAL_CSS = `.parent .kid{margin:4px;max-width:calc(100% - 8px)}`;

function buildCss(s: State) {
  const info = PROPS[s.prop];
  const base = [
    '  .parent {',
    '    color: #c21366;',
    '    font-size: 20px;',
    '    font-family: Georgia, serif;',
    `    line-height: ${s.parentLh};`,
    '    text-align: center;',
    '    border: 3px solid #5b4a63;',
    '    padding: 16px;',
    '    background-color: #fde7c8;',
    '  }',
  ];
  if (s.own) base.push('  /* eigene Regel für die Kinder */', '  .kid {', `    ${s.prop}: ${info.own};`, '  }');
  const parts = ['@layer base, keyword;', '', '@layer base {', ...base, '}'];
  if (s.keyword !== 'none') parts.push('', '@layer keyword {', '  .kid {', `    ${s.prop}: ${s.keyword};`, '  }', '}');
  return parts.join('\n');
}

/** Liest den Wert so aus, dass Kurzschreibweisen (border, padding) lesbar bleiben */
function read(cs: CSSStyleDeclaration, p: Prop): string {
  if (p === 'border') return `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`;
  if (p === 'padding') return `${cs.paddingTop} ${cs.paddingRight}`;
  return cs.getPropertyValue(p);
}

interface Reading {
  value: string;
  fontSize: number;
}
interface Measured {
  /** Für welche Einstellung gemessen wurde (verhindert veraltete Erklärungen) */
  key: string;
  parent: Reading;
  kids: Record<KidId, Reading>;
}

const stateKey = (s: State) => `${s.prop}|${s.keyword}|${s.own}|${s.parentLh}`;

/** Sieht der gemessene Wert aus wie der Anfangswert? Nur für die nicht vererbten Eigenschaften hier. */
function looksInitial(p: Prop, v: string) {
  if (p === 'border') return / none /.test(v);
  if (p === 'padding') return v === '0px 0px';
  if (p === 'background-color') return v === 'rgba(0, 0, 0, 0)' || v === 'transparent';
  if (p === 'display') return v === 'inline';
  return false;
}

/** Sieht der gemessene Wert aus wie geerbt? line-height braucht eine Sonderbehandlung (Zahl × eigene Schriftgröße). */
function looksInherited(p: Prop, kid: Reading, parent: Reading, parentLh: ParentLh) {
  if (p === 'line-height') {
    if (kid.value === 'normal') return false;
    const expected = parentLh === '1.6' ? 1.6 * kid.fontSize : parseFloat(parent.value);
    return Math.abs(parseFloat(kid.value) - expected) < 0.1;
  }
  return kid.value === parent.value;
}

/**
 * Woher kommt der Wert? Leitet die Herkunft aus Keyword, Einstellungen und Messung ab.
 * Vereinfacht: Nutzer-Stylesheets gibt es in der Vorschau nicht.
 */
function origin(s: State, kid: (typeof KIDS)[number], m: Measured): string {
  const info = PROPS[s.prop];
  const r = m.kids[kid.id];
  const displayNote = s.prop === 'display' && kid.form && r.value !== 'inline' ? ' (Formularelement: wird wie inline-block behandelt)' : '';
  switch (s.keyword) {
    case 'inherit':
      return s.prop === 'line-height' && s.parentLh === '1.6' ? 'inherit: Zahl 1.6 × eigene Schriftgröße' : 'inherit: Wert des Elternelements';
    case 'initial':
      return `initial: Anfangswert${displayNote}`;
    case 'unset':
      return info.inherited ? 'unset wirkt wie inherit' : `unset wirkt wie initial${displayNote}`;
    case 'revert-layer':
      if (s.own) return 'revert-layer: Wert aus @layer base';
      break;
    case 'none':
      if (s.own) return 'eigene Regel aus @layer base';
      break;
  }
  const prefix = s.keyword === 'revert' ? 'revert: ' : s.keyword === 'revert-layer' ? 'revert-layer: ' : '';
  if (info.inherited) {
    return prefix + (looksInherited(s.prop, r, m.parent, s.parentLh) ? 'geerbt' : 'Browser-Stylesheet');
  }
  return prefix + (looksInitial(s.prop, r.value) ? 'Anfangswert' : 'Browser-Stylesheet');
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Vererbungs-Playground: ein Keyword auf die Kinder anwenden und messen, was ankommt. */
export default function InheritancePlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const set = <K extends keyof State>(k: K) => (v: State[K]) => setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s);
  const key = stateKey(s);
  const info = PROPS[s.prop];

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const parent = doc.querySelector<HTMLElement>('.parent');
      if (!win || !parent) return;
      const kids = parent.querySelectorAll<HTMLElement>('.kid');
      if (kids.length !== KIDS.length) return;
      const readEl = (el: Element): Reading => {
        const cs = win.getComputedStyle(el);
        return { value: read(cs, s.prop), fontSize: parseFloat(cs.fontSize) };
      };
      const res = {} as Record<KidId, Reading>;
      KIDS.forEach((k, i) => (res[k.id] = readEl(kids[i])));
      setM({ key, parent: readEl(parent), kids: res });
    },
    [key, s.prop],
  );

  const fresh = m && m.key === key ? m : null;

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'div.parent', value: fresh.parent.value, hint: 'Elternelement' },
        ...KIDS.map((k) => ({ label: k.label, value: fresh.kids[k.id].value, hint: origin(s, k, fresh) })),
      ]
    : [];

  const isDefault = s.keyword === 'none' || s.keyword === 'revert' || (s.keyword === 'revert-layer' && !s.own);
  const authorIgnored = s.keyword === 'revert' || (s.keyword === 'revert-layer' && !s.own);
  const formFont = ['color', 'font-size', 'font-family', 'line-height'].includes(s.prop) && isDefault && (!s.own || authorIgnored);
  const button = fresh?.kids.button;

  const keywordText: Record<Keyword, ReactNode> = {
    none: s.own ? (
      <p>
        Die Kinder haben eine eigene Regel in <C>@layer base</C>. Eine echte Deklaration gewinnt immer gegen Vererbung. Vererbung
        greift nur, wenn die Kaskade für ein Element <strong>keinen</strong> Wert liefert.
      </p>
    ) : info.inherited ? (
      <p>
        Kein Keyword, keine eigene Regel: Die Kinder erben den <strong>berechneten Wert</strong> (computed value) des
        Elternelements. Ausnahme: Wo das Browser-Stylesheet einen Wert setzt, gilt der. Er ist eine echte Deklaration und schlägt
        die Vererbung.
      </p>
    ) : (
      <p>
        Kein Keyword, keine eigene Regel: <C>{s.prop}</C> wird nicht vererbt. Die Kinder bekommen den Anfangswert, außer das
        Browser-Stylesheet setzt etwas anderes.
      </p>
    ),
    inherit: (
      <p>
        <C>inherit</C> holt bei allen Kindern den berechneten Wert des Elternelements
        {info.inherited ? '' : ', auch wenn die Eigenschaft normalerweise nicht vererbt wird'}. Deine Regel ist Autoren-CSS und
        schlägt damit auch das Browser-Stylesheet.
      </p>
    ),
    initial: (
      <p>
        <C>initial</C> setzt den <strong>Anfangswert aus der Spezifikation</strong>: <C>{info.initial}</C>. Nicht den Wert des
        Elternelements und nicht den Standard aus dem Browser-Stylesheet.
      </p>
    ),
    unset: info.inherited ? (
      <p>
        <C>{s.prop}</C> wird vererbt. Deshalb wirkt <C>unset</C> hier wie <C>inherit</C>.
      </p>
    ) : (
      <p>
        <C>{s.prop}</C> wird nicht vererbt. Deshalb wirkt <C>unset</C> hier wie <C>initial</C>.
      </p>
    ),
    revert: (
      <p>
        <C>revert</C> in deinem CSS (Herkunft Autor) tut so, als gäbe es für diese Eigenschaft gar kein Autoren-CSS am Element. Es
        gilt, was ein Nutzer-Stylesheet setzt, sonst das Browser-Stylesheet, sonst Vererbung bzw. Anfangswert.
        {s.own ? ' Deshalb verschwindet auch deine eigene Regel aus @layer base.' : ''}
      </p>
    ),
    'revert-layer': s.own ? (
      <p>
        <C>revert-layer</C> verwirft nur die Deklarationen aus dem aktuellen Layer <C>keyword</C>. Die Kaskade nimmt den Wert aus
        dem vorherigen Layer <C>base</C>: deine eigene Regel.
      </p>
    ) : (
      <p>
        <C>revert-layer</C> sucht im vorherigen Layer <C>base</C>. Dort gibt es keine Regel für die Kinder. Dann geht es zur
        vorherigen Herkunft zurück, hier zum Browser-Stylesheet. Ergebnis wie bei <C>revert</C>. Schalte die eigene Regel ein, um
        den Unterschied zu sehen.
      </p>
    ),
  };

  const notes: ReactNode[] = [];
  if (formFont) {
    notes.push(
      <>
        <C>button</C> und <C>input</C> erben hier nicht: Der Browser setzt für Formularelemente eigene Werte in seinem Stylesheet
        {button && s.prop === 'font-size' ? ` (gemessen: ${button.value})` : ''}.{' '}
        {s.prop === 'color' ? (
          <>
            Abhilfe: <C>color: inherit</C> für Formularelemente.
          </>
        ) : s.prop === 'line-height' ? (
          <>
            Die HTML-Spezifikation sieht für <C>input</C> und <C>button</C> ausdrücklich <C>line-height: initial</C> vor. Abhilfe:{' '}
            <C>font: inherit</C>, das setzt auch <C>line-height</C>.
          </>
        ) : (
          <>
            Laut MDN erben einige Widgets <C>font-family</C> und <C>font-size</C> standardmäßig nicht. Abhilfe:{' '}
            <C>font: inherit</C> für Formularelemente.
          </>
        )}
      </>,
    );
  }
  if (s.prop === 'color' && isDefault && (!s.own || authorIgnored)) {
    notes.push(<>Der Link ist blau, weil das Browser-Stylesheet Links einfärbt. Das ist eine Deklaration, also keine Vererbung.</>);
  }
  if (s.prop === 'display' && (s.keyword === 'initial' || s.keyword === 'unset')) {
    notes.push(
      <>
        Der Anfangswert von <C>display</C> ist <C>inline</C>. Das <C>block</C> von <C>p</C> und <C>div</C> kommt nur aus dem
        Browser-Stylesheet, und davon weiß <C>initial</C> nichts. Deshalb wird der Absatz inline.
        {button ? (
          <>
            {' '}
            Für <C>button</C> meldet dein Browser <C>{button.value}</C>: Laut HTML-Spezifikation verhält sich ein Button mit einem
            inline-Wert wie <C>inline-block</C>.
          </>
        ) : null}
      </>,
    );
  }
  if (s.prop === 'display' && s.keyword === 'revert') {
    notes.push(
      <>
        <C>revert</C> holt das <C>block</C> für den Absatz aus dem Browser-Stylesheet zurück. Das ist der Unterschied zu{' '}
        <C>initial</C>.
      </>,
    );
  }
  if (s.prop === 'line-height') {
    notes.push(
      s.parentLh === '1.6' ? (
        <>
          Das Elternelement hat die Zahl <C>1.6</C>. Ihr computed value ist die Zahl selbst. Jedes erbende Kind rechnet 1.6 × die
          eigene Schriftgröße, deshalb hat <C>small</C> eine kleinere Zeilenhöhe. <C>getComputedStyle</C> zeigt Pixel, weil es
          für <C>line-height</C> den used value meldet.
        </>
      ) : (
        <>
          <C>1.6em</C> wird schon am Elternelement zu einer festen Länge (1.6 × 20px = 32px). Diese Länge erben die Kinder, auch{' '}
          <C>small</C> mit seiner kleineren Schrift. Stell auf <C>1.6</C> um und vergleiche.
        </>
      ),
    );
  }
  if (s.prop === 'text-align') {
    notes.push(
      <>
        <C>text-align</C> gilt nur für Block-Container. Bei <C>a</C> und <C>small</C> (inline) siehst du keine Wirkung, der
        berechnete Wert wird trotzdem vererbt.
      </>,
    );
  }
  if (s.prop === 'border' && (s.keyword === 'initial' || s.keyword === 'unset')) {
    notes.push(
      <>
        Anfangswerte: Breite <C>medium</C>, Stil <C>none</C>, Farbe <C>currentcolor</C>. Ohne Stil wird kein Rahmen gezeichnet.
        Dein Browser meldet als Breite deshalb 0px.
      </>,
    );
  }

  const result = (
    <>
      {keywordText[s.keyword]}
      {notes.length > 0 && (
        <ul className="ih-notes">
          {notes.map((n, i) => (
            <li key={i}>{n}</li>
          ))}
        </ul>
      )}
    </>
  );

  return (
    <Playground
      title="Was kommt beim Kind an?"
      task={
        <p>
          Das <C>div</C> hat acht Eigenschaften gesetzt. Wähle eine Eigenschaft und ein Keyword, das auf alle Kinder (
          <C>.kid</C>) wirkt. Vergleiche vererbte und nicht vererbte Eigenschaften, und achte auf <C>button</C> und <C>input</C>.
          Schalte danach die eigene Regel ein und probiere <C>revert</C> gegen <C>revert-layer</C>.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select label="Eigenschaft" value={s.prop} options={PROP_OPTIONS} onChange={set('prop')} />
          <Segmented label="Keyword an .kid" value={s.keyword} options={KEYWORD_OPTIONS} onChange={set('keyword')} />
          <Toggle
            label="Eigene Regel für .kid"
            hint={`in @layer base: ${s.prop}: ${info.own}`}
            checked={s.own}
            onChange={set('own')}
          />
          <Segmented
            label="line-height am div"
            value={s.parentLh}
            options={[
              { value: '1.6', label: '1.6' },
              { value: '1.6em', label: '1.6em' },
            ]}
            onChange={set('parentLh')}
          />
        </>
      }
      preview={
        <LivePreview title="Vorschau: Vererbung" html={PREVIEW_HTML} css={`${VISUAL_CSS}\n${css}`} minHeight={150} onRender={onRender} />
      }
      aside={
        <dl className="ih-facts" aria-label={`Steckbrief ${s.prop}`}>
          <div>
            <dt>Eigenschaft</dt>
            <dd>
              <code>{s.prop}</code>
            </dd>
          </div>
          <div>
            <dt>Vererbt</dt>
            <dd className={info.inherited ? 'ih-yes' : 'ih-no'}>{info.inherited ? 'ja' : 'nein'}</dd>
          </div>
          <div>
            <dt>Anfangswert</dt>
            <dd>
              <code>{info.initial}</code>
            </dd>
          </div>
        </dl>
      }
      computed={computed}
      result={result}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: HTML },
      ]}
      note="Die Werte misst dein Browser live mit getComputedStyle. Für Farben und line-height liefert getComputedStyle den used value (Pixel bzw. rgb). „Vererbt“ und „Anfangswert“ stammen aus MDN. Die Herkunft unter jedem Wert leitet der Playground aus Keyword und Messung ab, das ist vereinfacht. Browser-Stylesheets unterscheiden sich zwischen Browsern."
    />
  );
}
