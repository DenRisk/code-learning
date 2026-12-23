'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';

// Vier kleine Demos zur Lektion „@scope“. Getroffene Elemente und Farben misst getComputedStyle in der Vorschau.
// Gemessen werden nur Eigenschaften, die nicht vererbt werden. Mit color sähe der Slot fälschlich getroffen aus.

const NO_SCOPE = (
  <>
    Dein Browser kennt <code>@scope</code> nicht. Er ignoriert den ganzen Block.
  </>
);
const knowsScope = (win: Window) => 'CSSScopeRule' in win;

/** Aussehen der Kästen. :where() zählt 0, damit auch ein einfaches h3 im @scope dagegen gewinnt. */
const BOXES = `body { padding: 10px; }
:where([data-n]) { margin: 6px 0 0; padding: 4px 10px; border: 2px dashed #8a7d92; border-radius: 8px; background: #fff; font: 13px/1.4 ui-monospace, monospace; }
:where(.card) { margin: 0; }`;
const HIT = `background: pink;\n    border-style: solid;`;

interface Hits {
  names: string[];
  supported: boolean;
}

function measureHits(doc: Document): Hits | null {
  const win = doc.defaultView;
  if (!win) return null;
  return {
    names: Array.from(doc.querySelectorAll('[data-n]'))
      .filter((el) => win.getComputedStyle(el).borderTopStyle === 'solid')
      .map((el) => el.getAttribute('data-n') ?? ''),
    supported: knowsScope(win),
  };
}

/* ---------- 1. Wer liegt im Scope? ---------- */

const PRELUDES = ['(.card)', '(.card) to (.slot)', '(.card) to (.slot > *)', '(.card > *)', '(.card > *) to (.slot)'] as const;
type Prelude = (typeof PRELUDES)[number];

const PRELUDE_WHY: Record<Prelude, string> = {
  '(.card)': 'Ohne Grenze gehört alles ab der Karte dazu.',
  '(.card) to (.slot)': 'Die Karte gehört dazu. Der Slot ist die Grenze und fällt samt Inhalt heraus.',
  '(.card) to (.slot > *)': 'Die Kinder des Slots sind die Grenze. Der Slot selbst bleibt drin.',
  '(.card > *)': 'Jedes Kind der Karte wird zur Wurzel. Die Karte selbst liegt draußen.',
  '(.card > *) to (.slot)': 'Die Falle: Der Slot ist selbst eine Wurzel. Darunter gibt es keine Grenze mehr, also bleibt p drin.',
};

const BOUNDS_HTML = `<article class="card" data-n=".card">.card<h3 data-n="h3">h3</h3><div class="slot" data-n=".slot">.slot<p data-n="p">p</p></div></article>`;
const BOUNDS_SHOWN = `<article class="card">
  <h3>…</h3>
  <div class="slot">
    <p>…</p>
  </div>
</article>`;

export function ScopeBoundsDemo() {
  const [prelude, setPrelude] = useState<Prelude>('(.card) to (.slot)');
  const [m, setM] = useState<Hits | null>(null);
  const css = `@scope ${prelude} {
  :scope, * {
    ${HIT}
  }
}`;
  const onRender = useCallback((doc: Document) => setM(measureHits(doc)), []);

  return (
    <MiniPlayground
      title="Wer liegt im Scope?"
      task="Verschieb die Grenzen. Was im Scope liegt, wird rosa und bekommt einen festen Rahmen."
      onReset={() => setPrelude('(.card) to (.slot)')}
      controls={<Select label="@scope …" value={prelude} options={PRELUDES.map((v) => ({ value: v, label: v }))} onChange={setPrelude} />}
      result={m && !m.supported ? NO_SCOPE : PRELUDE_WHY[prelude]}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={BOUNDS_SHOWN} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Karte mit Überschrift und Slot" html={BOUNDS_HTML} css={`${BOXES}\n${css}`} minHeight={150} onRender={onRender} />
      <Facts items={[{ label: 'Im Scope (gemessen)', value: m ? m.names.join(', ') || 'nichts' : '…' }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Welcher Selektor trifft die Karte? ---------- */

const SELF = ['h3', '*', ':scope', '&'] as const;
type Self = (typeof SELF)[number];
const SELF_INFO: Record<Self, { spec: string; why: string }> = {
  h3: { spec: '(0, 0, 1)', why: 'Jedes h3 unterhalb der Karte. Das h3 im Slot liegt hinter der Grenze.' },
  '*': { spec: '(0, 0, 0)', why: 'Alles unterhalb der Karte bis zum Slot. Die Karte selbst ist nicht dabei.' },
  ':scope': { spec: '(0, 1, 0)', why: 'Nur die Wurzel, also die Karte selbst. Es zählt wie eine Klasse.' },
  '&': { spec: '(0, 0, 0)', why: 'Auch die Karte selbst. Anders als :scope zählt & nichts.' },
};

const SELF_HTML = `<article class="card" data-n=".card">.card<h3 data-n="h3">h3</h3><p data-n="p">p</p><div class="slot" data-n=".slot">.slot<h3 data-n="h3 im Slot">h3</h3></div></article>`;

export function ScopeSelfDemo() {
  const [sel, setSel] = useState<Self>('h3');
  const [m, setM] = useState<Hits | null>(null);
  const css = `@scope (.card) to (.slot) {
  ${sel} {
    ${HIT}
  }
}`;
  const onRender = useCallback((doc: Document) => setM(measureHits(doc)), []);

  return (
    <MiniPlayground
      title="Welcher Selektor trifft die Karte?"
      task="Der Scope reicht von .card bis .slot. Probier alle vier Selektoren."
      onReset={() => setSel('h3')}
      controls={<Segmented label="Selektor im Block" value={sel} options={SELF.map((v) => ({ value: v, label: v }))} onChange={setSel} />}
      result={m && !m.supported ? NO_SCOPE : SELF_INFO[sel].why}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: Karte mit Überschrift, Absatz und Slot" html={SELF_HTML} css={`${BOXES}\n${css}`} minHeight={180} onRender={onRender} />
      <Facts
        items={[
          { label: 'Getroffen (gemessen)', value: m ? m.names.join(', ') || 'nichts' : '…' },
          { label: 'Spezifität', value: SELF_INFO[sel].spec },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Nähe, Spezifität oder Reihenfolge? ---------- */

type Rules = 'plain' | 'scope' | 'scopeP' | 'id';
type Order = 'darkLast' | 'lightLast';

const RULES: Record<Rules, { label: string; light: [sel: string, spec: string]; dark: [sel: string, spec: string] }> = {
  plain: { label: 'ohne @scope', light: ['.light p', '(0, 1, 1)'], dark: ['.dark p', '(0, 1, 1)'] },
  scope: { label: 'mit @scope', light: ['p', '(0, 0, 1)'], dark: ['p', '(0, 0, 1)'] },
  scopeP: { label: 'mit @scope, dunkel als :scope p', light: ['p', '(0, 0, 1)'], dark: [':scope p', '(0, 1, 1)'] },
  id: { label: 'mit @scope, dunkel über (#dark)', light: ['p', '(0, 0, 1)'], dark: ['p', '(0, 0, 1)'] },
};
const RULES_WHY: Record<Rules, ReactNode> = {
  plain: 'Beide Regeln sind gleich stark. Nur die Reihenfolge zählt, die spätere gewinnt.',
  scope: 'Beide sind gleich stark. Die innere .light ist näher als .dark, egal in welcher Reihenfolge.',
  scopeP: 'Die dunkle Regel hat jetzt die höhere Spezifität. Die schlägt jede Nähe.',
  id: 'Die ID in der Klammer macht die Regel nicht stärker. Also gewinnt weiter die nähere Wurzel.',
};

const THEME_HTML = `<div class="light">
  <div class="dark" id="dark">
    <div class="light">
      <p>Hell oder dunkel?</p>
    </div>
  </div>
</div>`;
const THEME_VISUAL = `body { padding: 10px; }
.light, .dark { padding: 4px 10px 10px; border-radius: 8px; font: 13px/1.5 ui-monospace, monospace; }
.light { background: #fbe9f1; color: #1e1226; }
.light::before { content: ".light"; }
.dark { background: #4a3a55; color: #fff; }
.dark::before { content: ".dark (#dark)"; }
p { margin: 0; padding: 6px 10px; border: 2px solid #8a7d92; border-radius: 6px; font: 600 16px/1.4 system-ui, sans-serif; }`;

export function ScopeProximityDemo() {
  const [rules, setRules] = useState<Rules>('plain');
  const [order, setOrder] = useState<Order>('darkLast');
  const [m, setM] = useState<{ bg: string; supported: boolean } | null>(null);

  const r = RULES[rules];
  const lightDecl = 'background: white;\n    color: black;';
  const darkDecl = 'background: black;\n    color: white;';
  const rule = (root: string, sel: string, decl: string) =>
    rules === 'plain' ? `${sel} {\n  ${decl.replace(/\n {4}/g, '\n  ')}\n}` : `@scope (${root}) {\n  ${sel} {\n    ${decl}\n  }\n}`;
  const light = rule('.light', r.light[0], lightDecl);
  const dark = rule(rules === 'id' ? '#dark' : '.dark', r.dark[0], darkDecl);
  const css = order === 'darkLast' ? `${light}\n${dark}` : `${dark}\n${light}`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    const p = doc.querySelector('p');
    if (win && p) setM({ bg: win.getComputedStyle(p).backgroundColor, supported: knowsScope(win) });
  }, []);

  const measured = m ? (m.bg === 'rgb(255, 255, 255)' ? 'hell' : m.bg === 'rgb(0, 0, 0)' ? 'dunkel' : 'keine Regel trifft') : '…';
  return (
    <MiniPlayground
      title="Nähe, Spezifität oder Reihenfolge?"
      task="Tausche die Reihenfolge, einmal ohne und einmal mit @scope."
      onReset={() => {
        setRules('plain');
        setOrder('darkLast');
      }}
      controls={
        <>
          <Select
            label="Regeln für hell und dunkel"
            value={rules}
            options={(Object.keys(RULES) as Rules[]).map((v) => ({ value: v, label: RULES[v].label }))}
            onChange={setRules}
          />
          <Segmented
            label="Zuletzt im CSS steht"
            value={order}
            options={[
              { value: 'darkLast', label: 'dunkel' },
              { value: 'lightLast', label: 'hell' },
            ]}
            onChange={setOrder}
          />
        </>
      }
      result={m && !m.supported && rules !== 'plain' ? NO_SCOPE : RULES_WHY[rules]}
      details={[
        {
          label: 'Vergleich',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Absatz (gemessen)', value: measured },
                  { label: 'Spezifität der hellen Regel', value: r.light[1] },
                  { label: 'Spezifität der dunklen Regel', value: r.dark[1] },
                  { label: 'Ebenen bis zur hellen Wurzel', value: rules === 'plain' ? 'keine Wurzel' : 1 },
                  { label: 'Ebenen bis zur dunklen Wurzel', value: rules === 'plain' ? 'keine Wurzel' : 2 },
                ]}
              />
              <p>Der Browser vergleicht erst die Spezifität, dann die Ebenen, dann die Reihenfolge.</p>
            </>
          ),
        },
        {
          label: 'Code',
          content: <MiniCode lang="css" code={css} />,
        },
      ]}
    >
      <LivePreview title="Vorschau: verschachtelte Themes" html={THEME_HTML} css={`${THEME_VISUAL}\n${css}`} minHeight={150} onRender={onRender} />
    </MiniPlayground>
  );
}

/* ---------- 4. @scope ohne Prelude ---------- */

type Place = 'a' | 'b' | 'head';
const PLACE_WHY: Record<Place, ReactNode> = {
  a: 'Die Wurzel ist Karte A, denn sie ist das Elternelement. Karte B bleibt, wie sie ist.',
  b: 'Die Wurzel ist jetzt Karte B. Karte A bleibt, wie sie ist.',
  head: 'Die Wurzel ist der head. Im body trifft der Block nichts, und es gibt keine Fehlermeldung.',
};
const INLINE_VISUAL = `body { padding: 10px; }
:where(section) { margin: 0 0 8px; padding: 4px 10px 8px; border: 3px dashed #8a7d92; border-radius: 8px; font: 13px/1.5 ui-monospace, monospace; }
:where(section:last-child) { margin: 0; }
:where(p) { margin: 4px 0 0; padding: 2px 8px; border-radius: 6px; font: 600 14px/1.4 system-ui, sans-serif; }`;

export function ScopeInlineDemo() {
  const [place, setPlace] = useState<Place>('a');
  const [limit, setLimit] = useState(false);
  const [m, setM] = useState<{ root: string | null; hits: string[]; supported: boolean } | null>(null);

  const scopeCss = `@scope${limit ? ' to (.note)' : ''} {
  :scope { border: 3px solid crimson; }
  p { background: pink; }
}`;
  const tag = (p: Place) => (place === p ? `<style>${scopeCss}</style>` : '');
  const html = `<section data-n="Karte A">Karte A${tag('a')}<p data-n="Absatz A">Absatz A</p><p class="note" data-n="Hinweis A">Hinweis A (.note)</p></section><section data-n="Karte B">Karte B${tag('b')}<p data-n="Absatz B">Absatz B</p></section>`;
  const css = place === 'head' ? `${INLINE_VISUAL}\n${scopeCss}` : INLINE_VISUAL;

  const indent = (s: string, n: number) => s.replace(/^/gm, ' '.repeat(n));
  const shownStyle = (p: Place, n: number) => (place === p ? `${indent(`<style>\n${indent(scopeCss, 2)}\n</style>`, n)}\n` : '');
  const shown = `<head>
${shownStyle('head', 2)}</head>
<body>
  <section>
${shownStyle('a', 4)}    <p>Absatz A</p>
    <p class="note">Hinweis A</p>
  </section>
  <section>
${shownStyle('b', 4)}    <p>Absatz B</p>
  </section>
</body>`;

  const onRender = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    const name = (el: Element) => el.getAttribute('data-n') ?? '';
    const root = Array.from(doc.querySelectorAll('section')).find((el) => win.getComputedStyle(el).borderTopStyle === 'solid');
    setM({
      root: root ? name(root) : null,
      hits: Array.from(doc.querySelectorAll('p'))
        .filter((el) => win.getComputedStyle(el).backgroundColor === 'rgb(255, 192, 203)')
        .map(name),
      supported: knowsScope(win),
    });
  }, []);

  return (
    <MiniPlayground
      title="@scope ohne Prelude"
      task="Verschieb das <style>. Welche Karte bekommt den roten Rahmen?"
      onReset={() => {
        setPlace('a');
        setLimit(false);
      }}
      controls={
        <>
          <Segmented
            label="Das <style> steht in"
            value={place}
            options={[
              { value: 'a', label: 'Karte A' },
              { value: 'b', label: 'Karte B' },
              { value: 'head', label: '<head>' },
            ]}
            onChange={setPlace}
          />
          <Toggle label="Grenze: to (.note)" checked={limit} onChange={setLimit} />
        </>
      }
      result={
        m && !m.supported ? (
          NO_SCOPE
        ) : (
          <>
            {limit && place === 'a' ? 'Die Wurzel ist Karte A. Der Hinweis ist die Grenze und fällt heraus.' : PLACE_WHY[place]}
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="html" code={shown} /> }]}
    >
      <LivePreview title="Vorschau: zwei Karten" html={html} css={css} minHeight={170} onRender={onRender} />
      <Facts
        items={[
          { label: 'Wurzel (gemessen)', value: m ? (m.root ?? 'keine Karte') : '…' },
          { label: 'Rosa Absätze', value: m ? m.hits.join(', ') || 'keine' : '…' },
        ]}
      />
    </MiniPlayground>
  );
}
