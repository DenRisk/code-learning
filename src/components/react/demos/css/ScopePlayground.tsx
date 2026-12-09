'use client';

import { useCallback, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/scope.css';

const TRANSPARENT = 'rgba(0, 0, 0, 0)';

/** Stand der Vorschau, damit keine alten Messwerte zu neuem Code angezeigt werden */
interface Snapshot {
  css: string;
  html: string;
}
const snapshot = (doc: Document): Snapshot => ({
  css: doc.getElementById('pg-css')?.textContent ?? '',
  html: doc.body.innerHTML,
});

/* ------------------------------------------------------------------------------------------ */
/* 1. Wer liegt im Scope? Obere und untere Grenze                                             */
/* ------------------------------------------------------------------------------------------ */

type El = 'card' | 'h3' | 'slot' | 'p';
const ELS: El[] = ['card', 'h3', 'slot', 'p'];
const EL_LABEL: Record<El, string> = { card: 'article.card', h3: 'h3', slot: 'div.slot', p: 'p im Slot' };

type Bound = 'all' | 'donut' | 'inclusive' | 'rootExcl' | 'trap';
type Inner = 'both' | 'star' | 'scope';

/** Eigene Erwartung laut Spezifikation: Wurzeln und die Elemente, die zu jedem Scope gehören */
const BOUNDS: Record<Bound, { label: string; prelude: string; scopes: { root: El; members: El[] }[]; why: string }> = {
  all: {
    label: '(.card)',
    prelude: '(.card)',
    scopes: [{ root: 'card', members: ['card', 'h3', 'slot', 'p'] }],
    why: 'Ohne untere Grenze gehört der ganze Teilbaum ab der Wurzel dazu.',
  },
  donut: {
    label: '(.card) to (.slot)',
    prelude: '(.card) to (.slot)',
    scopes: [{ root: 'card', members: ['card', 'h3'] }],
    why: 'Donut Scope: Die Grenze .slot gehört selbst nicht mehr dazu, ihr Inhalt auch nicht. Die Wurzel gehört dazu.',
  },
  inclusive: {
    label: '(.card) to (.slot > *)',
    prelude: '(.card) to (.slot > *)',
    scopes: [{ root: 'card', members: ['card', 'h3', 'slot'] }],
    why: 'Die Grenze sind jetzt die Kinder von .slot. Damit bleibt .slot selbst im Scope, nur sein Inhalt fällt heraus.',
  },
  rootExcl: {
    label: '(.card > *)',
    prelude: '(.card > *)',
    scopes: [
      { root: 'h3', members: ['h3'] },
      { root: 'slot', members: ['slot', 'p'] },
    ],
    why: 'Jedes Kind von .card wird zu einer eigenen Wurzel. Die Karte selbst liegt außerhalb.',
  },
  trap: {
    label: '(.card > *) to (.slot)',
    prelude: '(.card > *) to (.slot)',
    scopes: [
      { root: 'h3', members: ['h3'] },
      { root: 'slot', members: ['slot', 'p'] },
    ],
    why: 'Falle: .slot ist selbst ein Kind von .card, also eine Wurzel. Eine Grenze zählt nur unterhalb der Wurzel. Im Scope von .slot gibt es keine weitere .slot, darum bleibt der p drin.',
  },
};

const INNER: Record<Inner, { label: string; selector: string }> = {
  both: { label: ':scope, *', selector: ':scope, *' },
  star: { label: '*', selector: '*' },
  scope: { label: ':scope', selector: ':scope' },
};

function expectedBounds(b: Bound, inner: Inner): Set<El> {
  const out = new Set<El>();
  for (const s of BOUNDS[b].scopes) {
    for (const m of s.members) {
      const isRoot = m === s.root;
      if (inner === 'both' || (inner === 'star' && !isRoot) || (inner === 'scope' && isRoot)) out.add(m);
    }
  }
  return out;
}

const B_HTML = `<article class="card" id="card">article.card<h3 id="h3">h3</h3><div class="slot" id="slot">div.slot<p id="p">p im Slot</p></div></article>`;
const B_SHOWN_HTML = `<article class="card">
  <h3>…</h3>
  <div class="slot">
    <p>…</p>
  </div>
</article>`;
const B_VISUAL = `.card,.slot,h3,p{margin:6px 0 0;padding:6px 10px;border:2px dashed #8a7d92;border-radius:8px;font:13px/1.3 ui-monospace,monospace;color:#1e1226}
.card{margin:0}h3{font-weight:700}`;

export function ScopeBoundsPlayground() {
  const [bound, setBound] = useState<Bound>('donut');
  const [inner, setInner] = useState<Inner>('both');
  const [m, setM] = useState<(Snapshot & { hit: Record<El, boolean> }) | null>(null);

  const b = BOUNDS[bound];
  const css = `@scope ${b.prelude} {
  ${INNER[inner].selector} {
    background-color: #f9d3e3;
    border-style: solid;
  }
}`;
  const fullCss = `${B_VISUAL}\n${css}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const hit = {} as Record<El, boolean>;
    for (const e of ELS) {
      const node = doc.getElementById(e);
      hit[e] = !!node && win.getComputedStyle(node).backgroundColor !== TRANSPARENT;
    }
    setM({ ...snapshot(doc), hit });
  }, []);

  const fresh = m && m.css === fullCss && m.html === B_HTML ? m : null;
  const expected = expectedBounds(bound, inner);
  const mismatch = fresh ? ELS.filter((e) => fresh.hit[e] !== expected.has(e)) : [];

  const computed: ComputedValue[] = fresh
    ? ELS.map((e) => ({
        label: EL_LABEL[e],
        value: fresh.hit[e] ? 'getroffen' : 'nicht getroffen',
        hint: b.scopes.some((s) => s.root === e) ? 'ist Scope-Wurzel' : undefined,
      }))
    : [];

  return (
    <Playground
      title="Wer liegt im Scope?"
      task={
        <p>
          Wähle die Grenzen von <code>@scope</code> und den Selektor darin. Getroffene Elemente werden rosa und
          bekommen einen durchgezogenen Rahmen. Achte darauf, ob die Wurzel und die Grenze selbst dazugehören.
        </p>
      }
      onReset={() => {
        setBound('donut');
        setInner('both');
      }}
      controls={
        <>
          <Select
            label="Grenzen (Prelude)"
            value={bound}
            options={(Object.keys(BOUNDS) as Bound[]).map((v) => ({ value: v, label: BOUNDS[v].label }))}
            onChange={setBound}
          />
          <Segmented
            label="Selektor im Block"
            value={inner}
            options={(Object.keys(INNER) as Inner[]).map((v) => ({ value: v, label: INNER[v].label }))}
            onChange={setInner}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Grenzen von @scope" html={B_HTML} css={fullCss} minHeight={150} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="scp-verdict">
              <strong>
                Getroffen: {ELS.filter((e) => fresh.hit[e]).map((e) => EL_LABEL[e]).join(', ') || 'nichts'}.
              </strong>{' '}
              {b.why}{' '}
              {inner === 'star' && 'Der Selektor * ist relativ zur Wurzel (wie „:scope *“) und trifft die Wurzel selbst nie.'}
              {inner === 'scope' && ':scope trifft nur die Wurzel(n).'}
            </p>
            {mismatch.length > 0 && (
              <p className="scp-warn" role="status">
                Erwartet laut Spezifikation:{' '}
                {ELS.filter((e) => expected.has(e)).map((e) => EL_LABEL[e]).join(', ') || 'nichts'}. Dein Browser weicht
                bei {mismatch.map((e) => EL_LABEL[e]).join(', ')} ab.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: B_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen wird <code>getComputedStyle(el).backgroundColor</code> jedes Elements in der Vorschau. Die Demo nimmt
          bewusst <code>background-color</code>: Die Eigenschaft wird nicht vererbt. Mit <code>color</code> sähe es so
          aus, als läge der Inhalt der Grenze im Scope, weil er die Farbe einfach erbt. Die Erwartung rechnet die Demo
          selbst nach der Spezifikation aus.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Nähe, Spezifität oder Reihenfolge?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'plain' | 'scope';
type Order = 'darkLast' | 'lightLast';
type DarkSel = 'p' | 'scopeP' | 'ampP' | 'idPrelude';
type Theme = 'hell' | 'dunkel';
const PARAS = ['a', 'b', 'c'] as const;
type Para = (typeof PARAS)[number];
const PARA_LABEL: Record<Para, string> = {
  a: 'A (in .light)',
  b: 'B (in .dark)',
  c: 'C (im inneren .light)',
};

const DARK_SEL: Record<DarkSel, { label: string; prelude: string; selector: string; spec: [number, number, number] }> = {
  p: { label: '@scope (.dark) { p }', prelude: '(.dark)', selector: 'p', spec: [0, 0, 1] },
  scopeP: { label: '@scope (.dark) { :scope p }', prelude: '(.dark)', selector: ':scope p', spec: [0, 1, 1] },
  ampP: { label: '@scope (.dark) { & p }', prelude: '(.dark)', selector: '& p', spec: [0, 0, 1] },
  idPrelude: { label: '@scope (#dark) { p }', prelude: '(#dark)', selector: 'p', spec: [0, 0, 1] },
};

const P_HTML = `<div class="light" id="l1">.light<p id="a">A</p><div class="dark" id="dark">.dark (#dark)<p id="b">B</p><div class="light" id="l2">.light<p id="c">C</p></div></div></div>`;
const P_SHOWN_HTML = `<div class="light">
  <p>A</p>
  <div class="dark" id="dark">
    <p>B</p>
    <div class="light">
      <p>C</p>
    </div>
  </div>
</div>`;
const P_VISUAL = `.light,.dark{padding:6px 10px 8px;border-radius:8px;font:12px/1.3 ui-monospace,monospace}
.light{background:#fdf3f8;color:#5b4a63}.dark{margin-top:6px;background:#3b2d45;color:#f3e9f7}
p{margin:4px 0 0;padding:4px 8px;border:1px solid #8a7d92;border-radius:6px;font:600 14px/1.3 system-ui,sans-serif}`;
const LIGHT_DECL = 'background-color: #ffffff; color: #1e1226;';
const DARK_DECL = 'background-color: #2a1f33; color: #ffffff;';
const LIGHT_BG = 'rgb(255, 255, 255)';
const DARK_BG = 'rgb(42, 31, 51)';

interface RuleModel {
  theme: Theme;
  spec: [number, number, number];
  /** Klasse oder ID des Elements, das die Regel einschränkt (Vorfahre bzw. Scope-Wurzel) */
  anchor: { cls?: string; id?: string };
  scoped: boolean;
  order: number;
}

/** Ancestors aus dem festen Demo-Baum, von innen nach außen */
const ANCESTORS: Record<Para, { cls: string; id: string }[]> = {
  a: [{ cls: 'light', id: 'l1' }],
  b: [
    { cls: 'dark', id: 'dark' },
    { cls: 'light', id: 'l1' },
  ],
  c: [
    { cls: 'light', id: 'l2' },
    { cls: 'dark', id: 'dark' },
    { cls: 'light', id: 'l1' },
  ],
};

const cmpSpec = (x: number[], y: number[]) => x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
const specText = (s: number[]) => `(${s.join(',')})`;

/** Eigene Kaskaden-Rechnung: Spezifität, dann Nähe (Scoping Proximity), dann Reihenfolge */
function cascade(para: Para, rules: RuleModel[]) {
  const cands = rules
    .map((r) => {
      const idx = ANCESTORS[para].findIndex((a) => (r.anchor.cls ? a.cls === r.anchor.cls : a.id === r.anchor.id));
      if (idx < 0) return null;
      return { r, hops: r.scoped ? idx + 1 : Infinity };
    })
    .filter((c): c is { r: RuleModel; hops: number } => c !== null);
  cands.sort((x, y) => cmpSpec(y.r.spec, x.r.spec) || x.hops - y.hops || y.r.order - x.r.order);
  const [win, second] = cands;
  if (!win) return { theme: null, why: 'keine Regel trifft' };
  if (!second) return { theme: win.r.theme, why: 'nur eine Regel trifft' };
  const hop = (h: number) => (h === Infinity ? 'ohne Scope' : `${h} Ebene${h === 1 ? '' : 'n'}`);
  if (cmpSpec(win.r.spec, second.r.spec) !== 0)
    return { theme: win.r.theme, why: `entschieden durch Spezifität: ${specText(win.r.spec)} gegen ${specText(second.r.spec)}` };
  if (win.hops !== second.hops)
    return { theme: win.r.theme, why: `entschieden durch Nähe: ${win.r.theme} ${hop(win.hops)}, ${second.r.theme} ${hop(second.hops)}` };
  return { theme: win.r.theme, why: 'entschieden durch Reihenfolge: die spätere Regel gewinnt' };
}

export function ProximityPlayground() {
  const [mode, setMode] = useState<Mode>('scope');
  const [order, setOrder] = useState<Order>('darkLast');
  const [dark, setDark] = useState<DarkSel>('p');
  const [m, setM] = useState<(Snapshot & { bg: Record<Para, string> }) | null>(null);

  const d = DARK_SEL[dark];
  let lightCss: string;
  let darkCss: string;
  let lightRule: Omit<RuleModel, 'order'>;
  let darkRule: Omit<RuleModel, 'order'>;
  if (mode === 'plain') {
    lightCss = `.light p { ${LIGHT_DECL} }`;
    darkCss = `.dark p { ${DARK_DECL} }`;
    lightRule = { theme: 'hell', spec: [0, 1, 1], anchor: { cls: 'light' }, scoped: false };
    darkRule = { theme: 'dunkel', spec: [0, 1, 1], anchor: { cls: 'dark' }, scoped: false };
  } else {
    lightCss = `@scope (.light) {\n  p { ${LIGHT_DECL} }\n}`;
    darkCss = `@scope ${d.prelude} {\n  ${d.selector} { ${DARK_DECL} }\n}`;
    lightRule = { theme: 'hell', spec: [0, 0, 1], anchor: { cls: 'light' }, scoped: true };
    darkRule = {
      theme: 'dunkel',
      spec: d.spec,
      anchor: dark === 'idPrelude' ? { id: 'dark' } : { cls: 'dark' },
      scoped: true,
    };
  }
  const css = order === 'darkLast' ? `${lightCss}\n${darkCss}` : `${darkCss}\n${lightCss}`;
  const fullCss = `${P_VISUAL}\n${css}`;
  const rules: RuleModel[] =
    order === 'darkLast'
      ? [
          { ...lightRule, order: 0 },
          { ...darkRule, order: 1 },
        ]
      : [
          { ...darkRule, order: 0 },
          { ...lightRule, order: 1 },
        ];

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const bg = {} as Record<Para, string>;
    for (const p of PARAS) {
      const node = doc.getElementById(p);
      bg[p] = node ? win.getComputedStyle(node).backgroundColor : '';
    }
    setM({ ...snapshot(doc), bg });
  }, []);

  const fresh = m && m.css === fullCss && m.html === P_HTML ? m : null;
  const themeOf = (bg: string): Theme | null => (bg === LIGHT_BG ? 'hell' : bg === DARK_BG ? 'dunkel' : null);
  const rows = PARAS.map((p) => {
    const exp = cascade(p, rules);
    const got = fresh ? themeOf(fresh.bg[p]) : null;
    return { p, exp, got };
  });
  const mismatch = fresh ? rows.filter((r) => r.got !== r.exp.theme) : [];

  const computed: ComputedValue[] = fresh
    ? rows.map((r) => ({
        label: `Absatz ${PARA_LABEL[r.p]}`,
        value: r.got ?? fresh.bg[r.p],
        hint: r.exp.why,
      }))
    : [];

  return (
    <Playground
      title="Nähe, Spezifität oder Reihenfolge?"
      task={
        <p>
          Ein helles Theme, darin ein dunkles, darin wieder ein helles. Welche Farbe bekommt Absatz C? Schalte zwischen
          normalen Regeln und <code>@scope</code> um, tausche die Reihenfolge und ändere den Selektor der dunklen
          Regel.
        </p>
      }
      onReset={() => {
        setMode('scope');
        setOrder('darkLast');
        setDark('p');
      }}
      controls={
        <>
          <Segmented
            label="Schreibweise"
            value={mode}
            options={[
              { value: 'plain', label: 'ohne @scope' },
              { value: 'scope', label: 'mit @scope' },
            ]}
            onChange={setMode}
          />
          <Segmented
            label="Reihenfolge"
            value={order}
            options={[
              { value: 'darkLast', label: 'dunkel zuletzt' },
              { value: 'lightLast', label: 'hell zuletzt' },
            ]}
            onChange={setOrder}
          />
          {mode === 'scope' && (
            <Select
              label="Dunkle Regel"
              value={dark}
              options={(Object.keys(DARK_SEL) as DarkSel[]).map((v) => ({ value: v, label: DARK_SEL[v].label }))}
              onChange={setDark}
            />
          )}
        </>
      }
      preview={<LivePreview title="Vorschau: verschachtelte Themes" html={P_HTML} css={fullCss} minHeight={190} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="scp-verdict">
              {mode === 'plain' ? (
                <>
                  <strong>Ohne @scope zählt nur die Reihenfolge.</strong> Beide Regeln haben (0,1,1), beide treffen
                  Absatz C. Nähe im DOM spielt keine Rolle: Die spätere Regel gewinnt, egal welches Theme näher liegt.
                </>
              ) : dark === 'scopeP' ? (
                <>
                  <strong>Spezifität schlägt Nähe.</strong> <code>:scope p</code> hat (0,1,1), der helle{' '}
                  <code>p</code> nur (0,0,1). Die Nähe kommt erst danach, darum wird C dunkel.
                </>
              ) : (
                <>
                  <strong>Gleiche Spezifität, also entscheidet die Nähe.</strong> Für C ist die innere{' '}
                  <code>.light</code>-Wurzel 1 Ebene entfernt, <code>.dark</code> 2. Die Reihenfolge spielt keine Rolle
                  mehr.
                  {dark === 'ampP' && <> <code>&amp;</code> zählt in <code>@scope</code> wie <code>:where(:scope)</code>, also 0.</>}
                  {dark === 'idPrelude' && <> Die ID im Prelude erhöht die Spezifität nicht.</>}
                </>
              )}
            </p>
            {mismatch.length > 0 && (
              <p className="scp-warn" role="status">
                Erwartet nach eigener Kaskaden-Rechnung:{' '}
                {mismatch.map((r) => `${r.p.toUpperCase()} ${r.exp.theme ?? 'ohne Regel'}`).join(', ')}. Dein Browser misst
                etwas anderes. Laut MDN behandeln ältere Browserversionen die Spezifität von <code>&amp;</code> in{' '}
                <code>@scope</code> unterschiedlich.
              </p>
            )}
          </>
        ) : null
      }
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: P_SHOWN_HTML },
      ]}
      note={
        <>
          Gemessen wird <code>getComputedStyle(p).backgroundColor</code> der drei Absätze in der Vorschau. Daneben
          rechnet die Demo die Kaskade selbst: erst Spezifität, dann die Zahl der Ebenen bis zur nächsten passenden
          Scope-Wurzel, dann die Reihenfolge. Herkunft, Wichtigkeit und Layer sind hier für alle Regeln gleich.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. @scope ohne Prelude: Wo steht das <style>?                                              */
/* ------------------------------------------------------------------------------------------ */

type Place = 'a' | 'b' | 'body' | 'head';
const PLACE_LABEL: Record<Place, string> = {
  a: 'in Karte A',
  b: 'in Karte B',
  body: 'direkt im body',
  head: 'im head (wie ein globales Stylesheet)',
};
const ROOT_LABEL: Record<Place, string> = { a: 'section#a', b: 'section#b', body: 'body', head: 'head' };

type Target = 'body' | 'secA' | 'pA' | 'noteA' | 'secB' | 'pB';
const TARGETS: { key: Target; id: string; label: string }[] = [
  { key: 'secA', id: 'a', label: 'section#a' },
  { key: 'pA', id: 'pa', label: 'p in A' },
  { key: 'noteA', id: 'na', label: 'p.note in A' },
  { key: 'secB', id: 'b', label: 'section#b' },
  { key: 'pB', id: 'pb', label: 'p in B' },
];

const MAGENTA = 'rgb(194, 19, 102)';
const I_VISUAL = `body{border:3px dashed #e6dcea;border-radius:10px}
.box{margin:0 0 8px;padding:6px 10px;border:3px solid #d9cde0;border-radius:8px;font:12px/1.3 ui-monospace,monospace;color:#5b4a63}
.box p{margin:4px 0 0;padding:3px 8px;border-radius:6px;font:600 14px/1.3 system-ui,sans-serif;color:#1e1226}`;

export function InlineScopePlayground() {
  const [place, setPlace] = useState<Place>('a');
  const [limit, setLimit] = useState(false);
  const [m, setM] = useState<(Snapshot & { border: Record<string, string>; bg: Record<string, string> }) | null>(null);

  const scopeCss = `@scope${limit ? ' to (.note)' : ''} {
  :scope { border-color: #c21366; }
  p { background-color: #f9d3e3; }
}`;
  const styleTag = `<style>${scopeCss}</style>`;
  const inA = place === 'a' ? styleTag : '';
  const inB = place === 'b' ? styleTag : '';
  const inBody = place === 'body' ? styleTag : '';
  const html = `${inBody}<section class="box" id="a">Karte A${inA}<p id="pa">Absatz</p><p class="note" id="na">Hinweis</p></section><section class="box" id="b">Karte B${inB}<p id="pb">Absatz</p></section>`;
  const fullCss = place === 'head' ? `${I_VISUAL}\n${scopeCss}` : I_VISUAL;

  const indent = (s: string, n: number) =>
    s
      .split('\n')
      .map((l) => ' '.repeat(n) + l)
      .join('\n');
  const styleShown = (n: number) => `${' '.repeat(n)}<style>\n${indent(scopeCss, n + 2)}\n${' '.repeat(n)}</style>\n`;
  const shownHtml =
    place === 'head'
      ? `<head>\n${styleShown(2)}</head>\n<body>\n  <section class="box" id="a">\n    <p>Absatz</p>\n    <p class="note">Hinweis</p>\n  </section>\n  <section class="box" id="b">\n    <p>Absatz</p>\n  </section>\n</body>`
      : `<body>\n${place === 'body' ? styleShown(2) : ''}  <section class="box" id="a">\n${place === 'a' ? styleShown(4) : ''}    <p>Absatz</p>\n    <p class="note">Hinweis</p>\n  </section>\n  <section class="box" id="b">\n${place === 'b' ? styleShown(4) : ''}    <p>Absatz</p>\n  </section>\n</body>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const border: Record<string, string> = { body: win.getComputedStyle(doc.body).borderTopColor };
    const bg: Record<string, string> = {};
    for (const t of TARGETS) {
      const node = doc.getElementById(t.id);
      if (!node) continue;
      const s = win.getComputedStyle(node);
      border[t.key] = s.borderTopColor;
      bg[t.key] = s.backgroundColor;
    }
    setM({ ...snapshot(doc), border, bg });
  }, []);

  const fresh = m && m.css === fullCss && m.html === html ? m : null;

  // Eigene Erwartung: Wurzel = Elternelement des <style>
  const expRoot: Target | 'body' | null = place === 'a' ? 'secA' : place === 'b' ? 'secB' : place === 'body' ? 'body' : null;
  const expP = new Set<Target>(
    place === 'a' ? ['pA', 'noteA'] : place === 'b' ? ['pB'] : place === 'body' ? ['pA', 'noteA', 'pB'] : [],
  );
  if (limit) expP.delete('noteA');

  const measuredRoot = fresh
    ? (['body', 'secA', 'secB'] as const).find((k) => fresh.border[k] === MAGENTA) ?? null
    : null;
  const measuredP = fresh ? TARGETS.filter((t) => t.key.startsWith('p') || t.key === 'noteA').filter((t) => fresh.bg[t.key] !== TRANSPARENT) : [];
  const mismatch =
    fresh &&
    (measuredRoot !== expRoot ||
      measuredP.length !== expP.size ||
      measuredP.some((t) => !expP.has(t.key)));

  const rootName = (k: string | null) =>
    k === 'body' ? 'body' : k === 'secA' ? 'section#a' : k === 'secB' ? 'section#b' : 'kein Element im body';

  const computed: ComputedValue[] = fresh
    ? [
        { label: ':scope (Rahmen magenta)', value: rootName(measuredRoot), hint: 'border-top-color von body und beiden Karten' },
        {
          label: 'Getroffene Absätze',
          value: measuredP.map((t) => t.label).join(', ') || 'keine',
          hint: 'background-color nicht transparent',
        },
      ]
    : [];

  return (
    <Playground
      title="@scope ohne Prelude"
      task={
        <p>
          Ein <code>&lt;style&gt;</code> mit <code>@scope {'{'} … {'}'}</code> ohne Selektor. Verschiebe es im
          Dokument. Die Wurzel ist laut Spezifikation das Elternelement des <code>&lt;style&gt;</code>.
        </p>
      }
      onReset={() => {
        setPlace('a');
        setLimit(false);
      }}
      controls={
        <>
          <Select
            label="Wo steht das <style>?"
            value={place}
            options={(Object.keys(PLACE_LABEL) as Place[]).map((v) => ({ value: v, label: PLACE_LABEL[v] }))}
            onChange={setPlace}
          />
          <Toggle label="Untere Grenze to (.note)" checked={limit} onChange={setLimit} />
        </>
      }
      preview={<LivePreview title="Vorschau: @scope ohne Prelude" html={html} css={fullCss} minHeight={170} onRender={onRender} />}
      computed={computed}
      result={
        fresh ? (
          <>
            <p className="scp-verdict">
              <strong>Wurzel: {ROOT_LABEL[place]}.</strong>{' '}
              {place === 'head'
                ? 'Das Elternelement eines <style> im head ist der head. Kein Element im body liegt darin, die Regeln treffen nichts. Dasselbe passiert, wenn ein Framework ein <style> aus der Komponente in den head verschiebt.'
                : place === 'body'
                  ? 'Mit dem body als Wurzel gilt der Block für die ganze Seite. Das ist kaum mehr als ein normales Stylesheet.'
                  : `Nur die Karte, in der das <style> steht, ist betroffen. Die andere Karte bleibt unberührt, obwohl sie dieselben Elemente enthält.`}
              {limit && place !== 'b' && place !== 'head' && ' Die Grenze .note fällt heraus.'}
            </p>
            {mismatch && (
              <p className="scp-warn" role="status">
                Erwartet laut Spezifikation: Wurzel {rootName(expRoot)}, Absätze{' '}
                {TARGETS.filter((t) => expP.has(t.key)).map((t) => t.label).join(', ') || 'keine'}. Dein Browser misst etwas
                anderes.
              </p>
            )}
          </>
        ) : null
      }
      code={[{ lang: 'html', code: shownHtml }]}
      note={
        <>
          Gemessen wird in der Vorschau: <code>border-top-color</code> von body und Karten (für <code>:scope</code>) und{' '}
          <code>background-color</code> der Absätze. Die Variante „im head“ legt die Regel in das Stylesheet im Kopf der
          Vorschau.
        </>
      }
    />
  );
}
