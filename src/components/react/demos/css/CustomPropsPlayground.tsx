'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/custom-props.css';

type Where = 'root' | 'card' | 'both' | 'none';
type Val = 'color' | 'px';
type Fb = 'none' | 'fb';
type Reg = 'off' | 'inherit' | 'noinherit';
type Pad = 'calc' | 'unit';
type Media = 'off' | 'var' | 'px';
type Scenario =
  | 'inherit'
  | 'near'
  | 'fallback'
  | 'missing'
  | 'trap'
  | 'noinherit'
  | 'typed'
  | 'unit'
  | 'media'
  | 'custom';

interface State {
  scenario: Scenario;
  where: Where;
  val: Val;
  fb: Fb;
  reg: Reg;
  pad: Pad;
  media: Media;
}

// Farben: alle verschieden, damit sich aus der gemessenen Farbe die Quelle ablesen lässt
const ROOT = '#c21366';
const CARD = '#0e5c4b';
const FB = '#2f5fb3';
const INIT = '#a8380b';
const CARD_TEXT = '#5b4a63';
const BAD = '20px';

const BASE: Omit<State, 'scenario'> = { where: 'root', val: 'color', fb: 'none', reg: 'off', pad: 'calc', media: 'off' };

const SCENARIOS: Record<Exclude<Scenario, 'custom'>, { label: string; s: Partial<State> }> = {
  inherit: { label: 'Vererbung: --accent an :root', s: {} },
  near: { label: 'Näher gewinnt: .card überschreibt', s: { where: 'both' } },
  fallback: { label: 'Nicht definiert, mit Fallback', s: { where: 'none', fb: 'fb' } },
  missing: { label: 'Nicht definiert, ohne Fallback', s: { where: 'none' } },
  trap: { label: 'Falle: --accent: 20px, Fallback hilft nicht', s: { val: 'px', fb: 'fb' } },
  noinherit: { label: '@property mit inherits: false', s: { reg: 'noinherit' } },
  typed: { label: '@property fängt 20px ab', s: { val: 'px', fb: 'fb', reg: 'noinherit' } },
  unit: { label: 'Zahl plus Einheit: var(--size)px', s: { pad: 'unit' } },
  media: { label: 'var() in @media', s: { media: 'var' } },
};

const START: State = { scenario: 'inherit', ...BASE };

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `body{background:#f7f2f5}
.card{max-width:320px;padding:14px 16px;border-radius:12px;background:#fff;box-shadow:0 0 0 1px #d9cde0,0 6px 16px -10px rgba(30,18,38,.35)}
.card-title{margin:0;font-weight:700}
.card-text{margin:4px 0 12px;font-size:14px}
.button{display:inline-block;border-radius:8px;font-weight:600;font-size:15px;background:#fff}`;

const HTML = `<div class="card"><p class="card-title">Theme-Karte</p><p class="card-text">Dieser Text erbt color von .card.</p><span class="button">Jetzt testen</span></div>`;
const SHOWN_HTML = `<div class="card">
  <p class="card-title">Theme-Karte</p>
  <p class="card-text">Dieser Text erbt color von .card.</p>
  <span class="button">Jetzt testen</span>
</div>`;

const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgb(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255})`;
};
const norm = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase();

/** Name der Farbe, aus der gemessenen rgb()-Angabe abgelesen */
const COLOR_NAMES: [hex: string, label: string][] = [
  [ROOT, 'Wert von :root'],
  [CARD, 'Wert von .card'],
  [FB, 'Fallback aus var()'],
  [INIT, 'initial-value aus @property'],
  [CARD_TEXT, 'geerbte Textfarbe von .card'],
];
const colorName = (rgb: string) => COLOR_NAMES.find(([hex]) => hexToRgb(hex) === norm(rgb))?.[1] ?? 'unbekannte Farbe';

function buildCss(s: State): string {
  const parts: string[] = [];
  if (s.reg !== 'off') {
    parts.push(`@property --accent {
  syntax: '<color>';
  inherits: ${s.reg === 'inherit'};
  initial-value: ${INIT};
}`);
  }
  const value = (c: string) => (s.val === 'px' ? `${BAD}; /* keine Farbe */` : `${c};`);
  const rootLines: string[] = [];
  if (s.where === 'root' || s.where === 'both') rootLines.push(`  --accent: ${value(ROOT)}`);
  rootLines.push('  --size: 10; /* Zahl ohne Einheit */');
  if (s.media === 'var') rootLines.push('  --bp: 1px;');
  parts.push(`:root {\n${rootLines.join('\n')}\n}`);
  const cardLines: string[] = [];
  if (s.where === 'card' || s.where === 'both') cardLines.push(`  --accent: ${value(CARD)}`);
  cardLines.push(`  color: ${CARD_TEXT};`);
  parts.push(`.card {\n${cardLines.join('\n')}\n}`);
  const use = s.fb === 'fb' ? `var(--accent, ${FB})` : 'var(--accent)';
  parts.push(`.button {
  color: ${use};
  border: 2px solid ${use};
  padding: ${s.pad === 'calc' ? 'calc(var(--size) * 1px)' : 'var(--size)px'};
}`);
  if (s.media !== 'off') {
    parts.push(`@media (min-width: ${s.media === 'var' ? 'var(--bp)' : '1px'}) {
  .button {
    text-decoration: underline;
  }
}`);
  }
  return parts.join('\n\n');
}

type How = 'decl' | 'inherit' | 'initial' | 'invalid-initial' | 'invalid-inherit' | 'none';
interface Level {
  /** Wert der Custom Property, null = guaranteed-invalid (nicht definiert) */
  value: string | null;
  /** Wo der Wert herkommt */
  origin: 'root' | 'card' | 'initial' | null;
  how: How;
}
interface Model {
  root: Level;
  card: Level;
  button: Level;
  /** Was var() im .button einsetzt */
  use: 'var' | 'fallback' | 'invalid';
  /** Warum var() ungültig ist */
  invalidWhy: 'missing' | 'type' | null;
  color: string;
}

/**
 * Nachrechnung nach CSS Variables 1 (§2, §3.1) und CSS Properties and Values API (§2.4):
 * - nicht registriert: Wert = Token-Folge, wird immer vererbt, Anfangswert guaranteed-invalid
 * - registriert: 20px passt nicht zu <color> → ungültig zur Berechnungszeit → wie unset
 *   (inherits: true → Wert des Elternelements, sonst initial-value)
 */
function model(s: State): Model {
  const reg = s.reg !== 'off';
  const inh = s.reg !== 'noinherit';
  const decl = (w: 'root' | 'card', c: string) =>
    s.where === w || s.where === 'both' ? (s.val === 'px' ? BAD : c) : null;
  const level = (d: string | null, parent: Level | null, name: 'root' | 'card' | 'button'): Level => {
    if (d !== null && name !== 'button') {
      if (!reg || d !== BAD) return { value: d, origin: name, how: 'decl' };
      if (inh && parent) return { value: parent.value, origin: parent.origin, how: 'invalid-inherit' };
      return { value: INIT, origin: 'initial', how: 'invalid-initial' };
    }
    if (inh && parent) return { value: parent.value, origin: parent.origin, how: 'inherit' };
    if (reg) return { value: INIT, origin: 'initial', how: 'initial' };
    return { value: null, origin: null, how: 'none' };
  };
  const root = level(decl('root', ROOT), null, 'root');
  const card = level(decl('card', CARD), root, 'card');
  const button = level(null, card, 'button');
  let use: Model['use'] = 'var';
  let invalidWhy: Model['invalidWhy'] = null;
  if (button.value === null) {
    use = s.fb === 'fb' ? 'fallback' : 'invalid';
    invalidWhy = use === 'invalid' ? 'missing' : null;
  } else if (button.value === BAD) {
    use = 'invalid';
    invalidWhy = 'type';
  }
  const color = use === 'var' ? (button.value as string) : use === 'fallback' ? FB : CARD_TEXT;
  return { root, card, button, use, invalidWhy, color };
}

/** So sollte getPropertyValue() den Wert ausgeben: nicht registriert als Token-Folge, registriert als Farbe */
const expectedSerial = (l: Level, reg: boolean) => (l.value === null ? '' : reg && l.value !== BAD ? hexToRgb(l.value) : l.value);

interface Measured {
  /** CSS, das beim Messen im iframe stand */
  css: string;
  vars: { root: string; card: string; button: string };
  size: string;
  color: string;
  borderStyle: string;
  borderWidth: string;
  borderColor: string;
  padding: string;
  deco: string;
  /** media.mediaText der @media-Regel, so wie der Browser sie im CSSOM ablegt */
  mediaText: string | null;
  mediaMatches: boolean | null;
  /** Steht eine @property-Regel im CSSOM? */
  propertyRule: boolean;
}

const LEVEL_NAMES = { root: ':root', card: '.card', button: '.button' } as const;

function howText(l: Level, name: keyof typeof LEVEL_NAMES): ReactNode {
  const from = l.origin === 'initial' ? 'initial-value' : l.origin ? LEVEL_NAMES[l.origin] : '';
  switch (l.how) {
    case 'decl':
      return <>an {LEVEL_NAMES[name]} deklariert</>;
    case 'inherit':
      return l.origin === 'initial' ? <>geerbt: initial-value von {LEVEL_NAMES.root}</> : <>geerbt von {from}</>;
    case 'initial':
      return name === 'root' ? (
        <>
          nicht deklariert: <code>initial-value</code>
        </>
      ) : (
        <>
          <code>inherits: false</code>: nichts geerbt, <code>initial-value</code>
        </>
      );
    case 'invalid-initial':
      return (
        <>
          {BAD} passt nicht zu <code>&lt;color&gt;</code>: <code>initial-value</code>
        </>
      );
    case 'invalid-inherit':
      return (
        <>
          {BAD} passt nicht zu <code>&lt;color&gt;</code>: geerbter Wert
        </>
      );
    default:
      return <>nicht definiert: guaranteed-invalid</>;
  }
}

/** Playground: Wo kommt der Wert einer Custom Property her? Misst --accent auf jeder Ebene und die Farbe des Buttons. */
export default function CustomPropsPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);

  const set =
    <K extends keyof Omit<State, 'scenario'>>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v, scenario: 'custom' }));

  const css = buildCss(s);
  const fullCss = `${VISUAL_CSS}\n${css}`;
  const reg = s.reg !== 'off';
  const md = model(s);

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const card = doc.querySelector<HTMLElement>('.card');
    const btn = doc.querySelector<HTMLElement>('.button');
    const style = doc.getElementById('pg-css') as HTMLStyleElement | null;
    if (!win || !card || !btn || !style) return;
    const v = (el: Element) => win.getComputedStyle(el).getPropertyValue('--accent');
    const bs = win.getComputedStyle(btn);
    let mediaText: string | null = null;
    let propertyRule = false;
    for (const rule of Array.from(style.sheet?.cssRules ?? [])) {
      // instanceof klappt über iframe-Grenzen nicht, deshalb Duck-Typing
      if ('media' in rule && 'cssRules' in rule) mediaText = (rule as CSSMediaRule).media.mediaText;
      if ('syntax' in rule && 'inherits' in rule) propertyRule = true;
    }
    setM({
      css: style.textContent ?? '',
      vars: { root: v(doc.documentElement), card: v(card), button: v(btn) },
      size: win.getComputedStyle(doc.documentElement).getPropertyValue('--size'),
      color: bs.color,
      borderStyle: bs.borderTopStyle,
      borderWidth: bs.borderTopWidth,
      borderColor: bs.borderTopColor,
      padding: bs.paddingTop,
      deco: bs.textDecorationLine,
      mediaText,
      mediaMatches: mediaText === null ? null : win.matchMedia(mediaText).matches,
      propertyRule,
    });
  }, []);

  // Nur Messungen zum aktuellen CSS auswerten (sonst kurz veraltete Werte nach jeder Änderung)
  const fresh = m !== null && m.css === fullCss ? m : null;

  const expPadding = s.pad === 'calc' ? '10px' : '0px';
  const expDeco = s.media === 'px' ? 'underline' : 'none';
  const expBorder = md.use === 'invalid' ? 'none' : 'solid';
  const levels = (['root', 'card', 'button'] as const).map((k) => {
    const exp = expectedSerial(md[k], reg);
    const got = fresh ? fresh.vars[k] : '';
    return { k, exp, got, ok: fresh ? norm(got) === norm(exp) : true };
  });
  const mismatches: string[] = [];
  if (fresh) {
    levels.filter((l) => !l.ok).forEach((l) => mismatches.push(`--accent an ${LEVEL_NAMES[l.k]}`));
    if (norm(fresh.color) !== hexToRgb(md.color)) mismatches.push('color');
    if (fresh.borderStyle !== expBorder) mismatches.push('border-style');
    if (fresh.padding !== expPadding) mismatches.push('padding');
    if (fresh.deco !== expDeco) mismatches.push('text-decoration');
  }

  const fallbackUsed = fresh ? norm(fresh.color) === hexToRgb(FB) : false;
  const showVal = (v: string) => (v.trim() === '' ? '(leer)' : v.trim());

  const computed: ComputedValue[] = fresh
    ? [
        { label: 'color (.button)', value: fresh.color, hint: colorName(fresh.color) },
        {
          label: 'Fallback benutzt?',
          value: fallbackUsed ? 'ja' : 'nein',
          hint:
            s.fb === 'none'
              ? 'kein Fallback angegeben'
              : 'abgeleitet: gemessene Farbe = Fallback-Farbe?',
        },
        {
          label: 'border-top (.button)',
          value: `${fresh.borderWidth} ${fresh.borderStyle}`,
          hint: fresh.borderStyle === 'none' ? 'Kurzform ungültig: Anfangswerte, kein Rahmen' : `Farbe ${fresh.borderColor}`,
        },
        {
          label: 'padding-top (.button)',
          value: fresh.padding,
          hint: s.pad === 'calc' ? 'calc(10 * 1px)' : '„10 px“ ist keine Länge: unset = 0',
        },
        { label: '--size an :root', value: showVal(fresh.size), hint: 'Token-Folge, keine Länge' },
        ...(s.media !== 'off'
          ? [
              {
                label: 'text-decoration-line',
                value: fresh.deco,
                hint: fresh.deco === 'underline' ? '@media-Regel greift' : '@media-Regel greift nicht',
              },
              {
                label: 'Bedingung im CSSOM',
                value: fresh.mediaText ?? '–',
                hint: `matchMedia(…).matches: ${fresh.mediaMatches === null ? '–' : String(fresh.mediaMatches)}`,
              },
            ]
          : []),
        ...(reg ? [{ label: '@property im CSSOM', value: fresh.propertyRule ? 'ja' : 'nein', hint: 'CSSPropertyRule' }] : []),
      ]
    : [];

  const loadScenario = (v: Scenario) => {
    if (v === 'custom') return;
    setS({ scenario: v, ...BASE, ...SCENARIOS[v].s });
  };

  return (
    <Playground
      title="Wo kommt der Wert her?"
      task={
        <p>
          <code>:root</code> setzt das globale Theme, <code>.card</code> kann es überschreiben, <code>.button</code> liest{' '}
          <code>var(--accent)</code>. Lade die Beispiele nacheinander. Welche Ebene liefert die Farbe? Wann greift der
          Fallback, und wann nicht?
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Beispiel laden"
            value={s.scenario}
            options={[
              ...(Object.keys(SCENARIOS) as Exclude<Scenario, 'custom'>[]).map((k) => ({
                value: k as Scenario,
                label: SCENARIOS[k].label,
              })),
              { value: 'custom', label: 'Eigene Einstellung' },
            ]}
            onChange={loadScenario}
          />
          <Segmented
            label="--accent definiert an"
            value={s.where}
            options={[
              { value: 'root', label: ':root' },
              { value: 'card', label: '.card' },
              { value: 'both', label: 'beiden' },
              { value: 'none', label: 'nirgends' },
            ]}
            onChange={set('where')}
          />
          <Segmented
            label="Wert von --accent"
            value={s.val}
            options={[
              { value: 'color', label: 'Farbe' },
              { value: 'px', label: '20px' },
            ]}
            onChange={set('val')}
          />
          <Segmented
            label="Im .button"
            value={s.fb}
            options={[
              { value: 'none', label: 'var(--accent)' },
              { value: 'fb', label: 'mit Fallback' },
            ]}
            onChange={set('fb')}
          />
          <Segmented
            label="@property --accent"
            value={s.reg}
            options={[
              { value: 'off', label: 'aus' },
              { value: 'inherit', label: 'inherits: true' },
              { value: 'noinherit', label: 'inherits: false' },
            ]}
            onChange={set('reg')}
          />
          <Segmented
            label="padding im .button"
            value={s.pad}
            options={[
              { value: 'calc', label: 'calc(var(--size) * 1px)' },
              { value: 'unit', label: 'var(--size)px' },
            ]}
            onChange={set('pad')}
          />
          <Segmented
            label="@media-Regel"
            value={s.media}
            options={[
              { value: 'off', label: 'aus' },
              { value: 'var', label: '(min-width: var(--bp))' },
              { value: 'px', label: '(min-width: 1px)' },
            ]}
            onChange={set('media')}
          />
        </>
      }
      preview={
        <LivePreview title="Vorschau: Karte mit Button" html={HTML} css={fullCss} minHeight={150} onRender={onRender} />
      }
      aside={
        <div className="pg-diagram cp-levels">
          <div className="cp-table-wrap" tabIndex={0} role="region" aria-label="--accent auf jeder Ebene, waagerecht scrollbar">
            <table className="cp-table">
              <caption>--accent je Ebene: gemessen (getPropertyValue) und erwartet</caption>
              <thead>
                <tr>
                  <th scope="col">Ebene</th>
                  <th scope="col">Gemessen</th>
                  <th scope="col">Erwartet</th>
                  <th scope="col">Woher</th>
                </tr>
              </thead>
              <tbody>
                {levels.map((l) => (
                  <tr key={l.k}>
                    <th scope="row">{LEVEL_NAMES[l.k]}</th>
                    <td className={l.ok ? undefined : 'cp-bad'}>
                      {fresh ? showVal(l.got) : '…'}
                      {l.ok ? '' : ' ≠'}
                    </td>
                    <td>{showVal(l.exp)}</td>
                    <td className="cp-how">{howText(md[l.k], l.k)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {mismatches.length > 0 && (
            <p className="cprop-warn" role="status">
              Messung und Erwartung weichen ab bei: {mismatches.join(', ')}. Die Erwartung ist eine Nachrechnung der
              Regeln aus der Spezifikation. Maßgeblich ist, was dein Browser misst.
            </p>
          )}
        </div>
      }
      computed={computed}
      result={fresh ? <Explain s={s} md={md} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: SHOWN_HTML },
      ]}
      note={
        <>
          Alle Werte liest dein Browser live aus der Vorschau: <code>getComputedStyle(el).getPropertyValue(&apos;--accent&apos;)</code>{' '}
          auf jeder Ebene, dazu <code>color</code>, <code>border</code> und <code>padding</code> des Buttons und die{' '}
          <code>@media</code>-Regel aus dem CSSOM. Die Spalte „Erwartet“ rechnet die Regeln aus CSS Variables und
          CSS Properties and Values nach. „Fallback benutzt?“ leitet die Demo aus der gemessenen Farbe ab. Hintergrund,
          Schatten und Rundungen dienen nur der Darstellung.
        </>
      }
    />
  );
}

/** Erklärt in Worten, welche Regel gerade gilt */
function Explain({ s, md }: { s: State; md: Model }) {
  const parts: ReactNode[] = [];
  const reg = s.reg !== 'off';
  const use = s.fb === 'fb' ? `var(--accent, ${FB})` : 'var(--accent)';

  // 1. Woher kommt --accent am Button?
  const b = md.button;
  if (b.value === null) {
    parts.push(
      <p key="src">
        <strong>--accent ist nirgends definiert.</strong> Der Anfangswert einer nicht registrierten Custom Property ist
        der <em>guaranteed-invalid value</em>. <code>getPropertyValue()</code> liefert dafür einen leeren String.
      </p>,
    );
  } else if (b.origin === 'initial') {
    parts.push(
      <p key="src">
        <strong>Der Button bekommt den initial-value aus @property ({INIT}).</strong>{' '}
        {s.reg === 'noinherit' ? (
          <>
            Mit <code>inherits: false</code> erbt der Button nichts von <code>.card</code> oder <code>:root</code>. Ohne
            eigene Deklaration gilt der <code>initial-value</code>.
            {s.val === 'px' && s.where !== 'none' ? (
              <>
                {' '}
                Auch dort, wo <code>--accent: {BAD}</code> steht, gilt er: <code>{BAD}</code> passt nicht zur Syntax{' '}
                <code>&lt;color&gt;</code>, die Deklaration ist ungültig zur Berechnungszeit.
              </>
            ) : null}
          </>
        ) : (
          <>
            Mit <code>inherits: true</code> wird der Wert vererbt, aber an <code>:root</code> steht nur der{' '}
            <code>initial-value</code>.
            {s.val === 'px' && s.where !== 'none' ? (
              <>
                {' '}
                <code>{BAD}</code> passt nicht zur Syntax <code>&lt;color&gt;</code>. Die Deklaration ist ungültig zur
                Berechnungszeit und wirkt wie <code>unset</code>, bei <code>inherits: true</code> also wie{' '}
                <code>inherit</code>.{' '}
                {s.where === 'root' ? (
                  <>
                    <code>:root</code> hat kein Elternelement, also gilt dort der <code>initial-value</code>.
                  </>
                ) : s.where === 'card' ? (
                  <>
                    <code>.card</code> bekommt den Wert von <code>:root</code>, und das ist der{' '}
                    <code>initial-value</code>.
                  </>
                ) : (
                  <>
                    An <code>:root</code> gilt der <code>initial-value</code>, <code>.card</code> erbt ihn.
                  </>
                )}
              </>
            ) : null}
          </>
        )}
      </p>,
    );
  } else {
    const nearest = b.origin === 'card' ? '.card' : ':root';
    parts.push(
      <p key="src">
        <strong>
          Der Button erbt --accent von <code>{nearest}</code>.
        </strong>{' '}
        Custom Properties werden vererbt
        {s.where === 'both' ? (
          <>
            . Beide Ebenen setzen einen Wert, das nächste Vorfahren-Element gewinnt: <code>.card</code> überschreibt{' '}
            <code>:root</code> für alles in der Karte
          </>
        ) : null}
        .{' '}
        {reg ? (
          <>
            Weil <code>@property</code> die Syntax <code>&lt;color&gt;</code> festlegt, ist der berechnete Wert eine
            Farbe: <code>getPropertyValue()</code> zeigt <code>rgb(…)</code>.
          </>
        ) : (
          <>
            Der berechnete Wert ist die Token-Folge, so wie sie im CSS steht
            {b.value === BAD ? (
              <>
                . Auch <code>{BAD}</code> ist als Custom Property gültig: Der Browser weiß beim Parsen nicht, wo der
                Wert später landet
              </>
            ) : null}
            .
          </>
        )}
      </p>,
    );
  }

  // 2. Was passiert mit color?
  if (md.use === 'var') {
    parts.push(
      <p key="color">
        <code>color: {use}</code> setzt den Wert ein: Der Text wird {md.color}.
        {s.fb === 'fb' ? (
          <>
            {' '}
            Der Fallback bleibt ungenutzt, weil <code>--accent</code> einen Wert hat
            {reg ? (
              <>
                . Eine registrierte Property mit <code>initial-value</code> hat <em>immer</em> einen Wert, der Fallback
                kann dann nie greifen
              </>
            ) : null}
            .
          </>
        ) : null}
      </p>,
    );
  } else if (md.use === 'fallback') {
    parts.push(
      <p key="color">
        <code>var()</code> findet keinen Wert und nimmt den <strong>Fallback</strong> {FB}. Der Fallback greift nur, wenn
        die Custom Property fehlt bzw. guaranteed-invalid ist.
      </p>,
    );
  } else {
    parts.push(
      <p key="color">
        <strong>
          {md.invalidWhy === 'type' ? (
            <>
              Nach dem Einsetzen steht da <code>color: {BAD}</code>.
            </>
          ) : (
            <>--accent fehlt, und es gibt keinen Fallback.</>
          )}
        </strong>{' '}
        Die Deklaration ist <em>ungültig zur Berechnungszeit</em> (invalid at computed-value time). Sie wirkt dann wie{' '}
        <code>unset</code>: <code>color</code> wird vererbt, also gilt die Textfarbe von <code>.card</code> ({CARD_TEXT}).
        {md.invalidWhy === 'type' && s.fb === 'fb' ? (
          <>
            {' '}
            <strong>Der Fallback hilft hier nicht:</strong> <code>--accent</code> hat ja einen Wert ({BAD}). Der
            Fallback greift nur, wenn die Variable fehlt.
          </>
        ) : null}{' '}
        Die Rahmen-Kurzform <code>border</code> ist ebenfalls ungültig. Alle ihre Teile fallen auf den Anfangswert
        zurück, auch <code>2px solid</code>: <code>border-style: none</code>, kein Rahmen.
      </p>,
    );
  }

  // 3. padding
  parts.push(
    s.pad === 'calc' ? (
      <p key="pad">
        <code>calc(var(--size) * 1px)</code> macht aus der Zahl 10 eine Länge: 10px Innenabstand.
      </p>
    ) : (
      <p key="pad">
        <strong>
          <code>var(--size)px</code> ergibt nicht 10px.
        </strong>{' '}
        Eingesetzt wird auf Token-Ebene: eine Zahl <code>10</code> und danach das Wort <code>px</code>. Das ist keine
        Länge, die Deklaration ist ungültig zur Berechnungszeit. <code>padding</code> wird nicht vererbt, also gilt der
        Anfangswert 0. Richtig: <code>calc(var(--size) * 1px)</code>.
      </p>
    ),
  );

  // 4. @media
  if (s.media === 'var') {
    parts.push(
      <p key="media">
        <strong>
          <code>@media (min-width: var(--bp))</code> greift nicht,
        </strong>{' '}
        obwohl jede Vorschau breiter als 1px ist. <code>var()</code> gilt nur in Eigenschaftswerten. Eine Media Query
        hängt außerdem an keinem Element, von dem sie <code>--bp</code> lesen könnte.
      </p>,
    );
  } else if (s.media === 'px') {
    parts.push(
      <p key="media">
        Zum Vergleich: <code>@media (min-width: 1px)</code> mit festem Wert greift, der Button ist unterstrichen.
      </p>,
    );
  }
  return <>{parts}</>;
}
