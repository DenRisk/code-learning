'use client';

import { useCallback, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { compareSpec, formatSpec, specificity, specificityList, type Spec } from './specificity';
import '../../../../styles/demos/is-where.css';

// Vier kleine Demos zur Lektion „:is(), :where() und :not()“. Treffer, Farben und Abstände misst der Browser
// in der Vorschau. Nur die Spezifität rechnet specificity.ts aus.

const SPEC_NOTE = <p>Die Spezifität rechnet diese Seite aus. Farbe, Abstand und Treffer misst dein Browser.</p>;

const matches = (el: Element, sel: string) => {
  try {
    return el.matches(sel);
  } catch {
    return false;
  }
};

/* ---------- 1. Liste, :is() oder :where() ---------- */

type Wrap = 'list' | 'is' | 'where';
const WRAP_OPTIONS = [
  { value: 'list' as const, label: 'Liste' },
  { value: 'is' as const, label: ':is()' },
  { value: 'where' as const, label: ':where()' },
];

const LINK_HTML = `<div class="card">
  <a class="link" href="#">Link in der Karte</a>
</div>
<aside id="sidebar" class="sidebar">
  <a class="link" href="#">Link in der Sidebar</a>
</aside>`;

const COLOR_NAME: Record<string, string> = { 'rgb(220, 20, 60)': 'rot', 'rgb(0, 0, 255)': 'blau' };

export function IsWhereSpecificityDemo() {
  const [wrap, setWrap] = useState<Wrap>('list');
  const [withId, setWithId] = useState(true);
  const [m, setM] = useState<{ sel: string; spec: Spec; color: string } | null>(null);

  const side = withId ? '#sidebar' : '.sidebar';
  const sel = wrap === 'list' ? `.card a, ${side} a` : `:${wrap}(.card, ${side}) a`;
  const css = `${sel} {
  color: crimson;
}

.card .link {
  color: blue;
}`;

  const onRender = useCallback(
    (doc: Document) => {
      const link = doc.querySelector('.card .link');
      if (!link || !doc.defaultView) return;
      // Bei einer Liste zählt der stärkste Teil, der den Link trifft
      const spec = specificityList(sel)
        .filter((x) => matches(link, x.text))
        .reduce<Spec>((best, x) => (compareSpec(x.spec, best) > 0 ? x.spec : best), [0, 0, 0]);
      setM({ sel, spec, color: doc.defaultView.getComputedStyle(link).color });
    },
    [sel],
  );
  const now = m?.sel === sel ? m : null;

  let result: ReactNode;
  if (wrap === 'list') {
    result = (
      <>
        Den Link in der Karte trifft nur der Teil <code>.card a</code>. Nur dieser Teil zählt, und Blau gewinnt.
      </>
    );
  } else if (wrap === 'where') {
    result = (
      <>
        Die Klammer zählt null, übrig bleibt nur <code>a</code>. Blau gewinnt.
      </>
    );
  } else if (withId) {
    result = 'Die ID zählt auch für den Link in der Karte mit. Darum gewinnt Rot.';
  } else {
    result = 'Beide Argumente sind gleich stark. Es bleibt alles wie bei der Liste.';
  }

  return (
    <MiniPlayground
      title="Welche Farbe hat der Link in der Karte?"
      task="Wechsle von der Liste zu :is(). Nimm danach die ID weg."
      onReset={() => {
        setWrap('list');
        setWithId(true);
      }}
      controls={
        <>
          <Segmented label="Erste Regel" value={wrap} options={WRAP_OPTIONS} onChange={setWrap} />
          <Toggle label="ID #sidebar statt Klasse .sidebar" checked={withId} onChange={setWithId} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              <MiniCode lang="html" code={LINK_HTML} />
              {SPEC_NOTE}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: ein Link in der Karte und einer in der Sidebar" html={LINK_HTML} css={css} minHeight={80} onRender={onRender} />
      <Facts
        items={[
          { label: <code>{sel}</code>, value: now ? formatSpec(now.spec) : '…' },
          { label: <code>.card .link</code>, value: formatSpec([0, 2, 0]) },
          { label: 'Farbe in der Karte', value: now ? (COLOR_NAME[now.color] ?? now.color) : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Ein Reset, das jeder überschreiben kann ---------- */

const RESETS = ['ul[class]', ':where(ul)[class]', ':where(ul[class])'] as const;
type Reset = (typeof RESETS)[number];
const RESET_OPTIONS = RESETS.map((r) => ({ value: r, label: r }));

const MENU_HTML = `<ul class="menu" style="background: #fbe3ee">
  <li>Start</li>
  <li>Preise</li>
</ul>`;
const MENU_SPEC: Spec = [0, 1, 0];

export function IsWhereResetDemo() {
  const [reset, setReset] = useState<Reset>('ul[class]');
  const [late, setLate] = useState(false);
  const [padding, setPadding] = useState<string | null>(null);

  const resetCss = `/* reset.css */
${reset} {
  list-style: none;
  margin: 0;
  padding: 0;
}`;
  const menuCss = `/* menu.css */
.menu {
  padding: 1rem;
}`;
  const css = (late ? [menuCss, resetCss] : [resetCss, menuCss]).join('\n\n');
  const spec = specificity(reset);
  const cmp = compareSpec(spec, MENU_SPEC);

  const onRender = useCallback((doc: Document) => {
    const menu = doc.querySelector('.menu');
    if (menu && doc.defaultView) setPadding(doc.defaultView.getComputedStyle(menu).paddingLeft);
  }, []);

  return (
    <MiniPlayground
      title="Bekommt das Menü seinen Abstand?"
      task="Mach das Reset schwächer. Lade es dann zuletzt."
      onReset={() => {
        setReset('ul[class]');
        setLate(false);
      }}
      controls={
        <>
          <Select label="Selektor im Reset" value={reset} options={RESET_OPTIONS} onChange={setReset} />
          <Toggle label="Reset lädt nach menu.css" checked={late} onChange={setLate} />
        </>
      }
      result={
        cmp > 0 ? (
          'Das Reset ist stärker. Das Menü bekommt keinen Abstand, egal was zuletzt lädt.'
        ) : cmp === 0 ? (
          <>Gleichstand: Es gewinnt, was später lädt, also {late ? 'das Reset' : 'das Menü'}.</>
        ) : (
          <>
            <code>.menu</code> ist stärker und bekommt seinen Abstand, egal was zuletzt lädt.
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={css} />
              {SPEC_NOTE}
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Menü mit zwei Einträgen" html={MENU_HTML} css={css} minHeight={112} onRender={onRender} />
      <Facts
        items={[
          { label: 'Reset', value: formatSpec(spec) },
          { label: <code>.menu</code>, value: formatSpec(MENU_SPEC) },
          { label: 'padding im Menü', value: padding ?? '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Ein ungültiger Teil ---------- */

type ListKind = 'list' | 'is' | 'not' | 'notIs';
const BUILD: Record<ListKind, (bad: string) => string> = {
  list: (bad) => `.a, .b${bad}`,
  is: (bad) => `:is(.a, .b${bad})`,
  not: (bad) => `p:not(.a, .b${bad})`,
  notIs: (bad) => `p:not(:is(.a, .b${bad}))`,
};
const LIST_OPTIONS = [
  { value: 'list' as const, label: 'Normale Liste' },
  { value: 'is' as const, label: ':is(…)' },
  { value: 'not' as const, label: 'p:not(…)' },
  { value: 'notIs' as const, label: 'p:not(:is(…))' },
];

const BAD_RESULT: Record<ListKind, string> = {
  list: 'Ein Teil ist ungültig, also verwirft der Browser die ganze Regel. Auch .a bleibt schwarz.',
  is: 'Nur der ungültige Teil fällt weg. .a wird weiter getroffen.',
  not: ':not() ist nicht nachsichtig. Der Browser verwirft die ganze Regel.',
  notIs: 'Das innere :is() lässt den ungültigen Teil weg. Ausgeschlossen ist nur noch .a.',
};
const GOOD_RESULT: Record<ListKind, string> = {
  list: 'Alle Teile sind gültig. Die Regel trifft .a und .b.',
  is: 'Alle Teile sind gültig. Die Regel trifft dasselbe wie die normale Liste.',
  not: 'Alle Teile sind gültig. Übrig bleibt nur .c.',
  notIs: 'Alle Teile sind gültig. Das Ergebnis ist dasselbe wie ohne :is().',
};

const ABC_HTML = `<p class="a">Absatz .a</p>
<p class="b">Absatz .b</p>
<p class="c">Absatz .c</p>`;

export function IsWhereForgivingDemo() {
  const [kind, setKind] = useState<ListKind>('list');
  const [bad, setBad] = useState(true);
  const [m, setM] = useState<{ valid: boolean; hits: string[] } | null>(null);
  const sel = BUILD[kind](bad ? ':unsupported' : '');
  const css = `p {
  margin: 0;
}

${sel} {
  color: crimson;
  font-weight: bold;
}`;

  const onRender = useCallback(
    (doc: Document) => {
      let valid = true;
      try {
        doc.querySelector(sel);
      } catch {
        valid = false;
      }
      const hits = Array.from(doc.querySelectorAll('p'))
        .filter((p) => doc.defaultView?.getComputedStyle(p).color === 'rgb(220, 20, 60)')
        .map((p) => `.${p.className}`);
      setM({ valid, hits });
    },
    [sel],
  );

  return (
    <MiniPlayground
      title="Wie viel reißt ein ungültiger Teil mit?"
      task="Welche Schreibweisen überstehen den ungültigen Teil?"
      onReset={() => {
        setKind('list');
        setBad(true);
      }}
      controls={
        <>
          <Select label="Schreibweise" value={kind} options={LIST_OPTIONS} onChange={setKind} />
          <Toggle label="Ungültiger Teil :unsupported" checked={bad} onChange={setBad} />
        </>
      }
      result={(bad ? BAD_RESULT : GOOD_RESULT)[kind]}
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: drei Absätze" html={ABC_HTML} css={css} minHeight={104} onRender={onRender} />
      <Facts
        items={[
          { label: 'Selektor', value: <code>{sel}</code> },
          { label: 'Für den Browser gültig', value: m ? (m.valid ? 'ja' : 'nein') : '…', tone: m ? (m.valid ? 'good' : 'bad') : undefined },
          { label: 'Rot sind', value: m ? m.hits.join(' und ') || 'keine' : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. Die :not()-Falle ---------- */

type NotKind = 'anc' | 'self';
const NOT_OPTIONS = [
  { value: 'anc' as const, label: ':not(.legacy) a' },
  { value: 'self' as const, label: 'a:not(.legacy a)' },
];

const LEGACY_HTML = `<div class="legacy">
  <p><a href="#">Link in .legacy</a></p>
</div>
<p><a href="#">Link außerhalb</a></p>`;

export function IsWhereNotTrapDemo() {
  const [kind, setKind] = useState<NotKind>('anc');
  const [m, setM] = useState<{ ancestors: { name: string; ok: boolean }[]; inLegacy: boolean[] } | null>(null);
  const css = `a {
  color: black;
}

${kind === 'anc' ? ':not(.legacy) a' : 'a:not(.legacy a)'} {
  color: blue;
}

.legacy {
  border-left: 4px solid #9c88a8;
  padding-left: 8px;
}

p {
  margin: 0 0 4px;
}`;

  const onRender = useCallback((doc: Document) => {
    const links = Array.from(doc.querySelectorAll('a'));
    if (!links.length) return;
    const ancestors: { name: string; ok: boolean }[] = [];
    for (let e = links[0].parentElement; e; e = e.parentElement) {
      ancestors.push({ name: `${e.localName}${e.className ? `.${e.className}` : ''}`, ok: e.matches(':not(.legacy)') });
    }
    setM({ ancestors, inLegacy: links.map((a) => a.matches('.legacy a')) });
  }, []);

  const facts: Fact[] = !m
    ? [{ label: 'Wird gemessen', value: '…' }]
    : kind === 'anc'
      ? m.ancestors.map((a) => ({ label: <code>{a.name}</code>, value: a.ok ? 'passt' : 'passt nicht' }))
      : ['Link in .legacy', 'Link außerhalb'].map((label, i) => ({ label, value: m.inLegacy[i] ? 'passt, also raus' : 'passt nicht, wird blau' }));

  return (
    <MiniPlayground
      title="Welche Links werden blau?"
      task="Blau werden soll nur der Link außerhalb von .legacy."
      onReset={() => setKind('anc')}
      controls={<Segmented label="Selektor" value={kind} options={NOT_OPTIONS} onChange={setKind} />}
      result={
        kind === 'anc'
          ? 'Ein passender Vorfahre reicht. Darum wird auch der Link in .legacy blau.'
          : 'Geprüft wird der Link selbst. Der Link in .legacy bleibt schwarz.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title="Vorschau: ein Link in .legacy und einer außerhalb" html={LEGACY_HTML} css={css} minHeight={84} onRender={onRender} />
      <p className="iw-label">
        {kind === 'anc' ? (
          <>
            Link in .legacy: Welcher Vorfahre passt auf <code>:not(.legacy)</code>?
          </>
        ) : (
          <>
            Welcher Link passt auf <code>.legacy a</code>?
          </>
        )}
      </p>
      <Facts items={facts} />
    </MiniPlayground>
  );
}
