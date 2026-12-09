'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/at-property.css';

// Gemeinsame Helfer
const norm = (v: string) => v.replace(/\s+/g, ' ').trim().toLowerCase();
const show = (v: string | undefined) => (v === undefined ? '…' : v.trim() === '' ? '(leer)' : v.trim());
const hexToRgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as const;
};
const rgbText = (c: readonly number[]) => `rgb(${c.join(', ')})`;
/** Liest die Stil-Regeln aus dem <style> der Vorschau. instanceof klappt über iframe-Grenzen nicht: Duck-Typing. */
const propertyRules = (doc: Document) => {
  const sheet = (doc.getElementById('pg-css') as HTMLStyleElement | null)?.sheet;
  return Array.from(sheet?.cssRules ?? []).filter((r) => 'syntax' in r && 'inherits' in r).length;
};

/* ------------------------------------------------------------------------------------------ */
/* 1. Wird die Regel registriert?                                                             */
/* ------------------------------------------------------------------------------------------ */

type RegCase = 'full' | 'noInherits' | 'noInitial' | 'emInitial' | 'wrongInitial' | 'typo' | 'star' | 'duplicate';
type RegResult = 'length' | 'color' | 'star' | 'none';

const REG_CASES: Record<RegCase, { label: string; rules: string; expect: RegResult; why: string }> = {
  full: {
    label: 'Vollständig',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: 0px;
}`,
    expect: 'length',
    why: 'Alle drei Deskriptoren sind da, der Anfangswert passt zum Typ und ist rechnerisch unabhängig.',
  },
  noInherits: {
    label: 'inherits fehlt',
    rules: `@property --size {
  syntax: '<length>';
  initial-value: 0px;
}`,
    expect: 'none',
    why: 'Laut MDN und dem Working Draft von 2024 sind syntax und inherits Pflicht. Fehlt einer, wird die ganze Regel ignoriert. (Der Editor’s Draft vom November 2026 macht inherits optional, Standard true.)',
  },
  noInitial: {
    label: 'initial-value fehlt',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
}`,
    expect: 'none',
    why: 'Außer bei syntax: \'*\' ist initial-value Pflicht (MDN, Working Draft 2024). Ohne ihn wird die Regel ignoriert. (Der Editor’s Draft vom November 2026 erlaubt das Weglassen.)',
  },
  emInitial: {
    label: 'initial-value: 3em',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: 3em;
}`,
    expect: 'none',
    why: '3em hängt von der Schriftgröße ab, ist also nicht rechnerisch unabhängig. Die Regel ist ungültig.',
  },
  wrongInitial: {
    label: 'initial-value: red',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: red;
}`,
    expect: 'none',
    why: 'red passt nicht zu <length>. Ein initial-value, der nicht zur syntax passt, macht die Regel ungültig.',
  },
  typo: {
    label: 'Tippfehler im Typ',
    rules: `@property --size {
  syntax: '<lenght>';
  inherits: false;
  initial-value: 0px;
}`,
    expect: 'none',
    why: '<lenght> ist kein bekannter Typ. Die syntax ist ungültig, damit die ganze Regel.',
  },
  star: {
    label: "syntax: '*'",
    rules: `@property --size {
  syntax: '*';
  inherits: false;
}`,
    expect: 'star',
    why: 'Bei syntax: \'*\' darf initial-value fehlen. Der Wert bleibt eine Token-Folge, aber inherits: false wirkt.',
  },
  duplicate: {
    label: 'Zwei Regeln, gleicher Name',
    rules: `@property --size {
  syntax: '<length>';
  inherits: false;
  initial-value: 0px;
}
@property --size {
  syntax: '<color>';
  inherits: false;
  initial-value: teal;
}`,
    expect: 'color',
    why: 'Bei mehreren gültigen Regeln mit gleichem Namen gewinnt die letzte im Stylesheet. 2em passt nicht zu <color>: ungültig zur Berechnungszeit, es gilt teal.',
  },
};

const REG_HTML = `<div class="p">.p: --size: 2em, font-size: 10px<div class="c">.c: ohne eigene Deklaration</div></div>`;
const REG_SHOWN_HTML = `<div class="p">
  .p: --size: 2em, font-size: 10px
  <div class="c">.c: ohne eigene Deklaration</div>
</div>`;
const REG_USE = `.p {
  font-size: 10px;
  --size: 2em;
}
.p, .c {
  border-left: var(--size) solid #c21366;
}`;
const REG_VISUAL = `.p,.c{padding:6px 10px;font:13px/1.4 ui-monospace,monospace;color:#1e1226;background:#fdf3f8}
.c{margin-top:6px;background:#fff}`;

const RESULT_TEXT: Record<RegResult, string> = {
  length: 'registriert als <length>',
  color: 'registriert als <color> (letzte Regel)',
  star: "registriert mit syntax: '*'",
  none: 'nicht registriert (Regel ignoriert)',
};

/** Leitet aus den gemessenen Werten ab, welche Registrierung gilt */
function readRegistration(p: string, c: string): RegResult {
  if (norm(p) === '20px') return 'length';
  if (norm(p) === 'rgb(0, 128, 128)') return 'color';
  if (norm(p) === '2em' && c.trim() === '') return 'star';
  return 'none';
}

interface RegMeasured {
  css: string;
  rules: number;
  p: string;
  c: string;
  border: string;
}

export function RegistrationPlayground() {
  const [k, setK] = useState<RegCase>('full');
  const [m, setM] = useState<RegMeasured | null>(null);
  const cs = REG_CASES[k];
  const css = `${cs.rules}\n\n${REG_USE}`;
  const fullCss = `${REG_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const p = doc.querySelector('.p');
    const c = doc.querySelector('.c');
    if (!win || !p || !c) return;
    setM({
      css: doc.getElementById('pg-css')?.textContent ?? '',
      rules: propertyRules(doc),
      p: win.getComputedStyle(p).getPropertyValue('--size'),
      c: win.getComputedStyle(c).getPropertyValue('--size'),
      border: win.getComputedStyle(p).borderLeftWidth,
    });
  }, []);

  const fresh = m && m.css === fullCss ? m : null;
  const got = fresh ? readRegistration(fresh.p, fresh.c) : null;
  const expectedRules = k === 'duplicate' ? 2 : cs.expect === 'none' ? 0 : 1;

  const computed: ComputedValue[] = fresh
    ? [
        { label: '--size an .p', value: show(fresh.p), hint: '2em bei font-size 10px' },
        { label: '--size an .c', value: show(fresh.c), hint: 'keine eigene Deklaration' },
        { label: 'border-left-width (.p)', value: fresh.border },
        { label: '@property-Regeln im CSSOM', value: String(fresh.rules), hint: 'CSSPropertyRule im Stylesheet' },
      ]
    : [];

  return (
    <Playground
      title="Wird die Regel registriert?"
      task={
        <p>
          Wähle eine Variante der Regel. Ob der Browser sie registriert, liest die Demo am Verhalten ab: Ist{' '}
          <code>--size</code> ein <code>&lt;length&gt;</code>, wird aus <code>2em</code> ein Pixelwert.
        </p>
      }
      onReset={() => setK('full')}
      controls={
        <Select
          label="Regel"
          value={k}
          options={(Object.keys(REG_CASES) as RegCase[]).map((v) => ({ value: v, label: REG_CASES[v].label }))}
          onChange={setK}
        />
      }
      preview={<LivePreview title="Vorschau: Registrierung prüfen" html={REG_HTML} css={fullCss} minHeight={110} onRender={onRender} />}
      computed={computed}
      result={
        fresh && got ? (
          <>
            <p className="atp-verdict">
              <strong>Gemessen: {RESULT_TEXT[got]}.</strong> {cs.why}
            </p>
            {(got !== cs.expect || fresh.rules !== expectedRules) && (
              <p className="atp-warn" role="status">
                Erwartet laut MDN und Working Draft: {RESULT_TEXT[cs.expect]}, {expectedRules} Regel(n) im CSSOM. Dein
                Browser verhält sich anders. Maßgeblich ist, was er misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: REG_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen mit <code>getComputedStyle(el).getPropertyValue(&apos;--size&apos;)</code> in der Vorschau. Daraus
          leitet die Demo ab, welche Registrierung gilt: <code>20px</code> heißt <code>&lt;length&gt;</code>,{' '}
          <code>rgb(0, 128, 128)</code> heißt <code>&lt;color&gt;</code>, ein leerer Wert an <code>.c</code> bei{' '}
          <code>2em</code> an <code>.p</code> heißt <code>&apos;*&apos;</code> mit <code>inherits: false</code>. Die
          Anzahl der Regeln im CSSOM zählt sie im Stylesheet der Vorschau.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Typisiert oder Token-Folge? Berechneter Wert, ungültige Werte, Vererbung                */
/* ------------------------------------------------------------------------------------------ */

type VType = 'length' | 'color' | 'angle' | 'number';
type Reg = 'off' | 'on';
type Inh = 'true' | 'false';
type Val = 'ok' | 'bad' | 'none';

const TEXT = '#1e1226';
const PINK = '#f3c2d6';

interface TypeDef {
  syntax: string;
  ok: string;
  bad: string;
  init: string;
  /** berechneter Wert eines passenden Werts bzw. des Anfangswerts (font-size von .parent: 20px) */
  okComputed: string;
  initComputed: string;
  /** Eigenschaft, die var(--v) benutzt */
  use: string;
  prop: 'borderLeftWidth' | 'borderLeftColor' | 'backgroundImage';
  propLabel: string;
  /** Erwarteter Wert der Eigenschaft. v = Wert von --v am Element (null = keiner), fs = font-size */
  expectUse: (v: string | null, fs: number) => string;
}

const grad = (a: string) => `linear-gradient(${a}, ${rgbText(hexToRgb(PINK))}, rgb(255, 255, 255) 70%)`;

const TYPES: Record<VType, TypeDef> = {
  length: {
    syntax: '<length>',
    ok: '2em',
    bad: 'red',
    init: '8px',
    okComputed: '40px',
    initComputed: '8px',
    use: 'border-left: var(--v) solid #c21366;',
    prop: 'borderLeftWidth',
    propLabel: 'border-left-width',
    expectUse: (v, fs) => (v === null || v === 'red' ? '0px' : v === '2em' ? `${2 * fs}px` : v),
  },
  color: {
    syntax: '<color>',
    ok: 'rebeccapurple',
    bad: '20px',
    init: '#0e5c4b',
    okComputed: 'rgb(102, 51, 153)',
    initComputed: rgbText(hexToRgb('#0e5c4b')),
    use: 'border-left: 12px solid var(--v);',
    prop: 'borderLeftColor',
    propLabel: 'border-left-color',
    expectUse: (v) =>
      v === null || v === '20px' ? rgbText(hexToRgb(TEXT)) : v === 'rebeccapurple' ? 'rgb(102, 51, 153)' : v,
  },
  angle: {
    syntax: '<angle>',
    ok: '0.25turn',
    bad: '20px',
    init: '0deg',
    okComputed: '90deg',
    initComputed: '0deg',
    use: `background-image: linear-gradient(var(--v), ${PINK}, #fff 70%);`,
    prop: 'backgroundImage',
    propLabel: 'background-image',
    expectUse: (v) => (v === null || v === '20px' ? 'none' : grad(v === '0.25turn' ? '90deg' : v)),
  },
  number: {
    syntax: '<number>',
    ok: 'calc(3 / 2)',
    bad: '2px',
    init: '1',
    okComputed: '1.5',
    initComputed: '1',
    use: 'border-left: calc(var(--v) * 8px) solid #c21366;',
    prop: 'borderLeftWidth',
    propLabel: 'border-left-width',
    expectUse: (v) => (v === null || v === '2px' ? '0px' : `${(v === 'calc(3 / 2)' ? 1.5 : Number(v)) * 8}px`),
  },
};

interface TState {
  type: VType;
  reg: Reg;
  inh: Inh;
  val: Val;
}
const T_START: TState = { type: 'length', reg: 'on', inh: 'true', val: 'ok' };

function buildTypedCss(s: TState) {
  const t = TYPES[s.type];
  const parts: string[] = [];
  if (s.reg === 'on') {
    parts.push(`@property --v {
  syntax: '${t.syntax}';
  inherits: ${s.inh};
  initial-value: ${t.init};
}`);
  }
  const decl = s.val === 'none' ? '' : `\n  --v: ${s.val === 'ok' ? t.ok : t.bad};${s.val === 'bad' ? ' /* passt nicht */' : ''}`;
  parts.push(`.parent {\n  font-size: 20px;${decl}\n}`);
  parts.push(`.child {\n  font-size: 10px;\n}`);
  parts.push(`.parent, .child {\n  ${t.use}\n}`);
  return parts.join('\n\n');
}

const T_HTML = `<div class="parent">.parent<div class="child">.child</div></div>`;
const T_SHOWN_HTML = `<div class="parent">
  .parent
  <div class="child">.child</div>
</div>`;
const T_VISUAL = `.parent,.child{padding:8px 10px;font-family:ui-monospace,monospace;color:${TEXT};background-color:#fdf3f8;line-height:1.3}
.child{margin-top:8px;background-color:#fff}`;

interface Lvl {
  /** Wert von --v, wie getPropertyValue ihn liefern sollte; null = guaranteed-invalid */
  v: string | null;
  how: string;
}

/**
 * Nachrechnung nach CSS Variables 1 und CSS Properties and Values API 1 (§2.4):
 * nicht registriert: Token-Folge, immer vererbt. Registriert: berechneter Wert; passt der Wert nicht,
 * ist er ungültig zur Berechnungszeit und wirkt wie unset (geerbt oder initial-value).
 */
function typedModel(s: TState): { parent: Lvl; child: Lvl } {
  const t = TYPES[s.type];
  const reg = s.reg === 'on';
  const inh = s.inh === 'true';
  const root: Lvl = reg ? { v: t.initComputed, how: 'initial-value' } : { v: null, how: 'keiner' };
  let parent: Lvl;
  if (s.val === 'none') parent = reg ? (inh ? { v: root.v, how: 'geerbt (initial-value)' } : { v: t.initComputed, how: 'initial-value' }) : { v: null, how: 'keiner' };
  else if (s.val === 'ok') parent = reg ? { v: t.okComputed, how: 'berechneter Wert' } : { v: t.ok, how: 'Token-Folge' };
  else parent = reg ? { v: t.initComputed, how: 'ungültig zur Berechnungszeit → initial-value' } : { v: t.bad, how: 'Token-Folge, ungeprüft' };
  let child: Lvl;
  if (reg && !inh) child = { v: t.initComputed, how: 'inherits: false → initial-value' };
  else child = { v: parent.v, how: parent.v === null ? 'keiner' : reg ? 'geerbt: berechneter Wert' : 'geerbt: Token-Folge' };
  return { parent, child };
}

interface TMeasured {
  css: string;
  vParent: string;
  vChild: string;
  useParent: string;
  useChild: string;
  rules: number;
}

export function TypedValuePlayground() {
  const [s, setS] = useState<TState>(T_START);
  const [m, setM] = useState<TMeasured | null>(null);
  const t = TYPES[s.type];
  const css = buildTypedCss(s);
  const fullCss = `${T_VISUAL}\n${css}`;
  const set =
    <K extends keyof TState>(k: K) =>
    (v: TState[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const prop = t.prop;
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const p = doc.querySelector('.parent');
      const c = doc.querySelector('.child');
      if (!win || !p || !c) return;
      const ps = win.getComputedStyle(p);
      const cs = win.getComputedStyle(c);
      setM({
        css: doc.getElementById('pg-css')?.textContent ?? '',
        vParent: ps.getPropertyValue('--v'),
        vChild: cs.getPropertyValue('--v'),
        useParent: ps[prop],
        useChild: cs[prop],
        rules: propertyRules(doc),
      });
    },
    [prop],
  );

  const fresh = m && m.css === fullCss ? m : null;
  const md = typedModel(s);
  const expUseParent = t.expectUse(md.parent.v, 20);
  const expUseChild = t.expectUse(md.child.v, 10);
  const rows = fresh
    ? [
        { label: '--v an .parent', got: fresh.vParent, exp: md.parent.v ?? '', how: md.parent.how },
        { label: '--v an .child', got: fresh.vChild, exp: md.child.v ?? '', how: md.child.how },
        { label: `${t.propLabel} .parent`, got: fresh.useParent, exp: expUseParent, how: '' },
        { label: `${t.propLabel} .child`, got: fresh.useChild, exp: expUseChild, how: '' },
      ]
    : [];
  const bad = rows.filter((r) => norm(r.got) !== norm(r.exp));

  const computed: ComputedValue[] = rows.map((r) => ({
    label: r.label,
    value: show(r.got),
    hint: r.how || (norm(r.got) === norm(r.exp) ? undefined : `erwartet: ${r.exp}`),
  }));

  const reg = s.reg === 'on';
  let explain: ReactNode = null;
  if (fresh) {
    if (s.type === 'length' && s.val === 'ok') {
      explain = reg ? (
        s.inh === 'true' ? (
          <>
            <strong>Vererbt wird der berechnete Wert.</strong> An <code>.parent</code> wird <code>2em</code> zu 40px.{' '}
            <code>.child</code> erbt 40px, obwohl seine Schrift nur 10px groß ist.
          </>
        ) : (
          <>
            <strong>inherits: false:</strong> <code>.child</code> erbt nichts und bekommt den <code>initial-value</code>{' '}
            8px.
          </>
        )
      ) : (
        <>
          <strong>Vererbt wird die Token-Folge.</strong> <code>.child</code> erbt den Text <code>2em</code>. Erst{' '}
          <code>border-left</code> am Kind rechnet ihn aus: 2 × 10px = 20px.
        </>
      );
    } else if (s.val === 'bad') {
      explain = reg ? (
        <>
          <strong>Ungültig zur Berechnungszeit.</strong> <code>{t.bad}</code> passt nicht zu{' '}
          <code>{t.syntax}</code>. <code>--v</code> wird wie <code>unset</code> behandelt, hier gilt der{' '}
          <code>initial-value</code>. Die Eigenschaft, die <code>var(--v)</code> benutzt, bleibt gültig.
        </>
      ) : (
        <>
          <strong>Nicht registriert wird nichts geprüft.</strong> <code>--v</code> trägt <code>{t.bad}</code> weiter.
          Erst die Eigenschaft mit <code>var(--v)</code> wird ungültig zur Berechnungszeit und fällt auf{' '}
          <code>unset</code> zurück.
        </>
      );
    } else if (s.val === 'none') {
      explain = reg ? (
        <>
          <strong>Ohne Deklaration gilt der initial-value.</strong> Eine registrierte Property hat immer einen Wert,
          ein Fallback in <code>var()</code> würde nie greifen.
        </>
      ) : (
        <>
          <strong>Kein Wert:</strong> Der Anfangswert ist der <em>guaranteed-invalid value</em>.{' '}
          <code>var(--v)</code> macht die Eigenschaft ungültig.
        </>
      );
    } else {
      explain = reg ? (
        <>
          <strong>Registriert rechnet der Browser:</strong> <code>{t.ok}</code> wird zu <code>{t.okComputed}</code>.
          Genau dieser Wert wird vererbt und in <code>var()</code> eingesetzt.
        </>
      ) : (
        <>
          <strong>Nicht registriert bleibt der Text stehen:</strong> <code>getPropertyValue()</code> liefert{' '}
          <code>{t.ok}</code>. Die Eigenschaft, die ihn benutzt, rechnet ihn erst selbst aus.
        </>
      );
    }
  }

  return (
    <Playground
      title="Berechneter Wert oder Token-Folge?"
      task={
        <p>
          <code>.parent</code> hat eine Schrift von 20px, <code>.child</code> von 10px. Vergleiche{' '}
          <code>--v</code> mit und ohne <code>@property</code>. Wann erbt das Kind 40px, wann 20px? Was passiert mit
          einem unpassenden Wert?
        </p>
      }
      onReset={() => setS(T_START)}
      controls={
        <>
          <Segmented
            label="Typ"
            value={s.type}
            options={[
              { value: 'length', label: '<length>' },
              { value: 'color', label: '<color>' },
              { value: 'angle', label: '<angle>' },
              { value: 'number', label: '<number>' },
            ]}
            onChange={set('type')}
          />
          <Segmented
            label="@property --v"
            value={s.reg}
            options={[
              { value: 'off', label: 'keine' },
              { value: 'on', label: 'registriert' },
            ]}
            onChange={set('reg')}
          />
          <Segmented
            label="inherits"
            value={s.inh}
            options={[
              { value: 'true', label: 'true' },
              { value: 'false', label: 'false' },
            ]}
            onChange={set('inh')}
          />
          <Segmented
            label="--v an .parent"
            value={s.val}
            options={[
              { value: 'ok', label: t.ok },
              { value: 'bad', label: t.bad },
              { value: 'none', label: 'keiner' },
            ]}
            onChange={set('val')}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: parent und child" html={T_HTML} css={fullCss} minHeight={120} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="atp-verdict">{explain}</p>
            {!reg && s.inh === 'false' && (
              <p className="atp-verdict">
                <code>inherits</code> wirkt nur mit <code>@property</code>. Ohne Registrierung werden Custom Properties
                immer vererbt.
              </p>
            )}
            {bad.length > 0 && (
              <p className="atp-warn" role="status">
                Messung und eigene Rechnung weichen ab bei: {bad.map((r) => r.label).join(', ')}. Maßgeblich ist, was
                dein Browser misst.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: T_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen mit <code>getComputedStyle()</code> in der Vorschau: <code>--v</code> an beiden Elementen und die
          Eigenschaft, die <code>var(--v)</code> benutzt. Die Hinweise „erwartet“ rechnen die Regeln aus CSS Variables
          und CSS Properties and Values nach. Hintergrund und Abstände dienen nur der Darstellung.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Interpolation: weich oder Sprung?                                                       */
/* ------------------------------------------------------------------------------------------ */

type IType = 'angle' | 'color' | 'length' | 'percentage' | 'number';
type Cmp = 'plain' | 'star';

interface IDef {
  syntax: string;
  init: string;
  from: string;
  to: string;
  unit: string;
  /** Endpunkte als Zahl (bei Farben unbenutzt) */
  a: number;
  b: number;
  use: (name: string) => string;
  prop: 'backgroundImage' | 'backgroundColor' | 'width' | 'opacity';
  propLabel: string;
  label: string;
}

const I_TYPES: Record<IType, IDef> = {
  angle: {
    label: '<angle>: Verlauf drehen',
    syntax: '<angle>',
    init: '0deg',
    from: '0deg',
    to: '180deg',
    unit: 'deg',
    a: 0,
    b: 180,
    use: (n) => `background-image: linear-gradient(var(${n}), #c21366, #2f5fb3);`,
    prop: 'backgroundImage',
    propLabel: 'background-image',
  },
  color: {
    label: '<color>: Farbe wechseln',
    syntax: '<color>',
    init: 'black',
    from: '#c21366',
    to: '#2f5fb3',
    unit: '',
    a: 0,
    b: 0,
    use: (n) => `background-color: var(${n});`,
    prop: 'backgroundColor',
    propLabel: 'background-color',
  },
  length: {
    label: '<length>: Breite',
    syntax: '<length>',
    init: '0px',
    from: '20px',
    to: '220px',
    unit: 'px',
    a: 20,
    b: 220,
    use: (n) => `width: var(${n});`,
    prop: 'width',
    propLabel: 'width',
  },
  percentage: {
    label: '<percentage>: Fortschrittsbalken',
    syntax: '<percentage>',
    init: '0%',
    from: '0%',
    to: '100%',
    unit: '%',
    a: 0,
    b: 100,
    use: (n) => `background-image: linear-gradient(90deg, #c21366 var(${n}), #f3c2d6 0);`,
    prop: 'backgroundImage',
    propLabel: 'background-image',
  },
  number: {
    label: '<number>: Deckkraft',
    syntax: '<number>',
    init: '1',
    from: '0.2',
    to: '1',
    unit: '',
    a: 0.2,
    b: 1,
    use: (n) => `opacity: var(${n});`,
    prop: 'opacity',
    propLabel: 'opacity',
  },
};

const TIMES = [0, 25, 49, 51, 75, 100];

function buildInterpCss(type: IType, cmp: Cmp) {
  const t = I_TYPES[type];
  return `@property --a {
  syntax: '${t.syntax}';
  inherits: false;
  initial-value: ${t.init};
}
${
  cmp === 'star'
    ? `@property --b {
  syntax: '*';
  inherits: false;
}`
    : '/* --b ist nicht registriert */'
}

@keyframes morph {
  from { --a: ${t.from}; --b: ${t.from}; }
  to   { --a: ${t.to}; --b: ${t.to}; }
}
.typed, .plain {
  animation: morph 1000ms linear both paused;
}
.typed { ${t.use('--a')} }
.plain { ${t.use('--b')} }`;
}

const I_HTML = `<p>--a (typisiert)</p><div class="track"><div class="typed"></div></div><p>--b (Token-Folge)</p><div class="track"><div class="plain"></div></div>`;
const I_SHOWN_HTML = `<p>--a (typisiert)</p>
<div class="track"><div class="typed"></div></div>
<p>--b (Token-Folge)</p>
<div class="track"><div class="plain"></div></div>`;
const I_VISUAL = `p{margin:0 0 4px;font:12px/1.3 ui-monospace,monospace;color:${TEXT}}
.track{margin-bottom:10px;max-width:240px;background:#f7f2f5;border-radius:6px}
.typed,.plain{height:34px;border-radius:6px;background-color:#c21366}`;

/** Eigene Rechnung: typisiert linear, nicht typisiert diskret (Web Animations: unter 50 % Start, sonst Ende) */
function expected(t: IDef, typed: boolean, p: number): string {
  if (!typed) return p < 0.5 ? t.from : t.to;
  if (t.syntax === '<color>') {
    const a = hexToRgb(t.from);
    const b = hexToRgb(t.to);
    return rgbText(a.map((x, i) => Math.round(x + (b[i] - x) * p)));
  }
  const v = t.a + (t.b - t.a) * p;
  return `${Math.round(v * 1000) / 1000}${t.unit}`;
}

/** Vergleich mit Toleranz: Zahlen ±0.01, Farbkanäle ±1 */
function same(got: string, exp: string): boolean {
  const g = norm(got);
  const e = norm(exp);
  if (g === e) return true;
  const gn = g.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  const en = e.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
  if (gn.length === 0 || gn.length !== en.length) return false;
  if (g.replace(/-?\d+(\.\d+)?/g, '#') !== e.replace(/-?\d+(\.\d+)?/g, '#')) return false;
  const tol = g.startsWith('rgb') ? 1 : 0.01;
  return gn.every((n, i) => Math.abs(n - en[i]) <= tol);
}

interface ISample {
  t: number;
  a: string;
  b: string;
}
interface IMeasured {
  css: string;
  samples: ISample[];
}
interface INow {
  t: number;
  a: string;
  b: string;
  useA: string;
  useB: string;
}

/** Setzt beide Animationen auf t Millisekunden und liest --a und --b. Gibt null zurück, wenn keine Animation da ist. */
function seek(doc: Document, ms: number, prop: IDef['prop']): INow | null {
  const win = doc.defaultView;
  const typed = doc.querySelector('.typed');
  const plain = doc.querySelector('.plain');
  if (!win || !typed || !plain) return null;
  const anims = [...typed.getAnimations(), ...plain.getAnimations()];
  if (anims.length < 2) return null;
  for (const a of anims) {
    a.pause();
    a.currentTime = ms;
  }
  const ts = win.getComputedStyle(typed);
  const ps = win.getComputedStyle(plain);
  return { t: ms, a: ts.getPropertyValue('--a'), b: ps.getPropertyValue('--b'), useA: ts[prop], useB: ps[prop] };
}

export function InterpolationPlayground() {
  const [type, setType] = useState<IType>('angle');
  const [cmp, setCmp] = useState<Cmp>('plain');
  const [pct, setPct] = useState(25);
  const [m, setM] = useState<IMeasured | null>(null);
  const [now, setNow] = useState<INow | null>(null);
  const docRef = useRef<Document | null>(null);
  const pctRef = useRef(pct);
  pctRef.current = pct;

  const t = I_TYPES[type];
  const css = buildInterpCss(type, cmp);
  const fullCss = `${I_VISUAL}\n${css}`;
  const prop = t.prop;

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      const samples: ISample[] = [];
      for (const p of TIMES) {
        const r = seek(doc, p * 10, prop);
        if (!r) return;
        samples.push({ t: p, a: r.a, b: r.b });
      }
      setM({ css: doc.getElementById('pg-css')?.textContent ?? '', samples });
      setNow(seek(doc, pctRef.current * 10, prop));
    },
    [prop],
  );

  // Zeitpunkt geändert: nur die sichtbare Animation verschieben und neu messen
  useEffect(() => {
    const doc = docRef.current;
    if (doc) setNow(seek(doc, pct * 10, prop));
  }, [pct, prop]);

  const fresh = m && m.css === fullCss ? m : null;
  const rows = fresh
    ? [...fresh.samples, ...(TIMES.includes(pct) || !now ? [] : [{ t: pct, a: now.a, b: now.b }])].sort((x, y) => x.t - y.t)
    : [];
  const checked = rows.map((r) => {
    const ea = expected(t, true, r.t / 100);
    const eb = expected(t, false, r.t / 100);
    return { ...r, ea, eb, okA: same(r.a, ea), okB: same(r.b, eb) };
  });
  const bad = checked.filter((r) => !r.okA || !r.okB);

  const computed: ComputedValue[] = now
    ? [
        { label: `--a bei ${now.t / 10} %`, value: show(now.a), hint: 'typisiert' },
        { label: `--b bei ${now.t / 10} %`, value: show(now.b), hint: cmp === 'star' ? "syntax: '*'" : 'nicht registriert' },
        { label: `${t.propLabel} (.typed)`, value: show(now.useA) },
        { label: `${t.propLabel} (.plain)`, value: show(now.useB) },
      ]
    : [];

  return (
    <Playground
      title="Weich oder Sprung?"
      task={
        <p>
          Beide Balken bekommen dieselbe Animation. <code>--a</code> ist mit Typ registriert, <code>--b</code> nicht.
          Schieb die Zeit über 50 % und vergleiche. Die Animation läuft nicht von selbst.
        </p>
      }
      onReset={() => {
        setType('angle');
        setCmp('plain');
        setPct(25);
      }}
      controls={
        <>
          <Select
            label="Typ von --a"
            value={type}
            options={(Object.keys(I_TYPES) as IType[]).map((v) => ({ value: v, label: I_TYPES[v].label }))}
            onChange={setType}
          />
          <Segmented
            label="--b"
            value={cmp}
            options={[
              { value: 'plain', label: 'nicht registriert' },
              { value: 'star', label: "syntax: '*'" },
            ]}
            onChange={setCmp}
          />
          <Slider label="Zeitpunkt" value={pct} min={0} max={100} unit=" %" onChange={setPct} />
        </>
      }
      preview={<LivePreview title="Vorschau: zwei animierte Balken" html={I_HTML} css={fullCss} minHeight={150} onRender={onRender} />}
      aside={
        <div className="pg-diagram">
          <div className="atp-table-wrap" tabIndex={0} role="region" aria-label="Gemessene Werte zu festen Zeitpunkten, waagerecht scrollbar">
            <table className="atp-table">
              <caption>Gemessen nach currentTime: getPropertyValue()</caption>
              <thead>
                <tr>
                  <th scope="col">Zeit</th>
                  <th scope="col">--a (typisiert)</th>
                  <th scope="col">--b ({cmp === 'star' ? "'*'" : 'ohne'})</th>
                </tr>
              </thead>
              <tbody>
                {checked.map((r, i) => {
                  const prev = checked[i - 1];
                  const jump = prev !== undefined && norm(prev.b) !== norm(r.b);
                  return (
                    <tr key={r.t} className={r.t === pct ? 'atp-now' : undefined}>
                      <th scope="row">{r.t} %</th>
                      <td className={r.okA ? undefined : 'atp-bad'}>
                        {show(r.a)}
                        {r.okA ? '' : ` ≠ ${r.ea}`}
                      </td>
                      <td className={r.okB ? (jump ? 'atp-jump' : undefined) : 'atp-bad'}>
                        {show(r.b)}
                        {r.okB ? (jump ? ' ← Sprung' : '') : ` ≠ ${r.eb}`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {bad.length > 0 && (
            <p className="atp-warn" role="status">
              Messung und eigene Rechnung weichen ab bei {bad.map((r) => `${r.t} %`).join(', ')}. Die Rechnung nimmt für
              --a eine lineare Interpolation an (Farbe: Kanal für Kanal in sRGB), für --b einen Wechsel bei 50 %.
            </p>
          )}
        </div>
      }
      computed={computed}
      result={
        now ? (
          <p className="atp-verdict">
            {now.t < 500 ? (
              <>
                <strong>Vor der Hälfte:</strong> <code>--b</code> steht noch auf dem Startwert <code>{t.from}</code>,{' '}
                <code>--a</code> ist schon bei <code>{now.a.trim()}</code>.
              </>
            ) : now.t < 1000 ? (
              <>
                <strong>Ab 50 % springt --b</strong> auf <code>{t.to}</code>. Ohne Typ kann der Browser keine
                Zwischenwerte rechnen: Custom Properties sind laut CSS Variables diskret animierbar. Mit{' '}
                <code>syntax: &apos;*&apos;</code> ist es genauso.
              </>
            ) : (
              <>
                <strong>Am Ende</strong> sind beide am Ziel. Der typisierte Wert ist dabei berechnet (
                <code>{now.a.trim()}</code>), der andere bleibt Text (<code>{now.b.trim()}</code>).
              </>
            )}
          </p>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: I_SHOWN_HTML },
      ]}
      note={
        <>
          Die Vorschau führt kein JavaScript aus. Die Lern-Seite holt sich die Animationen mit{' '}
          <code>getAnimations()</code>, setzt <code>currentTime</code> nacheinander auf 0, 250, 490, 510, 750 und 1000 ms
          und liest jeweils <code>getComputedStyle()</code>. Danach stellt sie den gewählten Zeitpunkt ein. „≠“ zeigt
          eine Abweichung von der eigenen Rechnung. Spur und Rundungen dienen nur der Darstellung.
        </>
      }
    />
  );
}
