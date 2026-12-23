'use client';

import Link from 'next/link';
import { useCallback, useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/css-best-practices.css';

// Zwei kleine Demos für css/css-best-practices.
// 1. Vorher/Nachher: drei typische Stellen, jeweils schlecht und besser. Der Messwert kommt aus der Vorschau.
// 2. Regel-Finder: Situation wählen, passende Regeln aus der Lektion sehen. Feste Daten, nichts wird ausgeführt.

const fmt = (n: number) => (Math.round(n) || 0).toLocaleString('de-DE');

/* ---------- 1. Vorher/Nachher ---------- */

type Case = 'breite' | 'abstand' | 'vorrang';
type Version = 'vorher' | 'nachher';

interface CaseDef {
  label: string;
  task: string;
  html: string;
  /** Nur zur Darstellung, steht nicht im gezeigten Code */
  visual: string;
  code: Record<Version, string>;
  /** Name des Messwerts */
  measureLabel: string;
  /** Misst den einen Wert, um den es geht */
  measure: (doc: Document, win: Window) => { value: string; ok: boolean } | null;
  verdict: Record<Version, string>;
  link: { href: string; title: string };
}

const COLOR_NAMES: Record<string, string> = {
  'rgb(247, 182, 210)': 'rosa (#f7b6d2)',
  'rgb(221, 221, 221)': 'grau (#ddd)',
};

const CASES: Record<Case, CaseDef> = {
  breite: {
    label: 'Feste Breite',
    task: 'Die gestrichelte Spalte ist innen 220px breit. Passt die Karte hinein?',
    html: '<div class="col"><div class="card">Karte mit etwas Text. Sie soll in jede Spalte passen.</div></div>',
    visual: `.col{width:220px;padding:6px;border:2px dashed #8c7799}
.card{box-sizing:border-box;padding:10px;border-radius:8px;background:#fbe3ee;border:2px solid #c21366;font-size:15px}`,
    code: {
      vorher: `.card { width: 320px; } /* fest */`,
      nachher: `/* höchstens 320px */\n.card { width: min(100%, 320px); }`,
    },
    measureLabel: 'Überstand',
    measure: (doc) => {
      const col = doc.querySelector('.col');
      const card = doc.querySelector('.card');
      if (!col || !card) return null;
      const over = Math.max(0, card.getBoundingClientRect().right - (col.getBoundingClientRect().right - 8));
      return { value: `${fmt(over)}px`, ok: over < 1 };
    },
    verdict: {
      vorher: 'Mit fester Breite läuft die Karte aus der Spalte.',
      nachher: 'Mit min(100%, 320px) passt sich die Karte der Spalte an.',
    },
    link: { href: '/css/fluide-layouts/', title: 'Fluide Layouts mit min(), max() und clamp()' },
  },
  abstand: {
    label: 'Margin-Abstände',
    task: 'Die Tags brechen um. Gibt es Abstand zwischen den Zeilen?',
    html: '<ul class="tags"><li>CSS</li><li>Layout</li><li>Flexbox</li><li>Grid</li></ul>',
    visual: `.tags{width:220px;margin:0;padding:6px;border:2px dashed #8c7799;list-style:none}
.tags li{padding:2px 10px;border-radius:999px;background:#bfe0ff;border:2px solid #4f8fcf;font-size:15px}`,
    code: {
      vorher: `.tags { display: flex; flex-wrap: wrap; }\n.tags li { margin-right: 8px; }\n.tags li:last-child { margin-right: 0; }`,
      nachher: `.tags { display: flex; flex-wrap: wrap; }\n.tags { gap: 8px; } /* nur zwischen den Items */`,
    },
    measureLabel: 'Zeilenabstand',
    measure: (doc) => {
      const items = Array.from(doc.querySelectorAll('.tags li'));
      if (items.length < 2) return null;
      const first = items[0].getBoundingClientRect();
      const next = items.map((i) => i.getBoundingClientRect()).find((r) => r.top > first.bottom - 1);
      if (!next) return { value: 'nur eine Zeile', ok: true };
      const gap = next.top - first.bottom;
      return { value: `${fmt(gap)}px`, ok: gap >= 7.5 };
    },
    verdict: {
      vorher: 'margin-right schafft keinen Abstand zwischen den Zeilen.',
      nachher: 'gap wirkt auch zwischen den Zeilen.',
    },
    link: { href: '/css/flexbox-grundlagen/', title: 'Flexbox: Achsen, Richtung und Ausrichtung' },
  },
  vorrang: {
    label: '!important',
    task: 'Eine alte ID-Regel färbt Buttons grau. Wird der Ghost-Button durchsichtig?',
    html: '<div id="app"><button class="btn btn--ghost">Abbrechen</button></div>',
    visual: `button{padding:8px 16px;border:2px solid #c21366;border-radius:8px;font:600 15px system-ui,sans-serif;color:#1e1226}`,
    code: {
      vorher: `#app button { background: #ddd; } /* alt */\n.btn { background: #f7b6d2 !important; }\n.btn--ghost { background: none; }`,
      nachher: `@layer legacy, components;\n@layer legacy { #app button { background: #ddd; } }\n@layer components { .btn { background: #f7b6d2; } }\n@layer components { .btn--ghost { background: none; } }`,
    },
    measureLabel: 'Hintergrund',
    measure: (doc, win) => {
      const b = doc.querySelector('.btn');
      if (!b) return null;
      const bg = win.getComputedStyle(b).backgroundColor;
      const transparent = bg === 'rgba(0, 0, 0, 0)' || bg === 'transparent';
      return { value: transparent ? 'durchsichtig' : (COLOR_NAMES[bg] ?? bg), ok: transparent };
    },
    verdict: {
      vorher: '!important schlägt auch jede spätere Variante.',
      nachher: 'Der Layer components gewinnt gegen legacy. Darin gewinnt die spätere Regel .btn--ghost.',
    },
    link: { href: '/css/cascade-layers/', title: 'Cascade Layers mit @layer' },
  },
};

const CASE_OPTIONS = (Object.keys(CASES) as Case[]).map((c) => ({ value: c, label: CASES[c].label }));
const VERSION_OPTIONS = [
  { value: 'vorher' as const, label: 'Vorher' },
  { value: 'nachher' as const, label: 'Nachher' },
];

export function BestPracticesCompareDemo() {
  const [c, setC] = useState<Case>('breite');
  const [v, setV] = useState<Version>('vorher');
  const def = CASES[c];
  const css = def.code[v];
  // Nur zur Darstellung: weniger Innenabstand als der Standard der Vorschau
  const fullCss = `body{padding:10px}\n${def.visual}\n${css}`;

  // Messwerte gehören nur zur Vorschau, aus der sie stammen
  const [m, setM] = useState<{ css: string; value: string; ok: boolean } | null>(null);
  const measure = def.measure;
  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (!win) return;
      const r = measure(doc, win);
      if (r) setM({ css: doc.getElementById('pg-css')?.textContent ?? '', ...r });
    },
    [measure],
  );
  const fresh = m && m.css === fullCss ? m : null;

  return (
    <MiniPlayground
      title="Vorher und nachher"
      task={def.task}
      onReset={() => {
        setC('breite');
        setV('vorher');
      }}
      controls={
        <>
          <Select label="Beispiel" value={c} options={CASE_OPTIONS} onChange={setC} />
          <Segmented label="Fassung" value={v} options={VERSION_OPTIONS} onChange={setV} />
        </>
      }
      result={
        <>
          {def.verdict[v]} Mehr dazu: <Link className="cbp-link" href={def.link.href}>{def.link.title}</Link>
        </>
      }
      details={[{ label: 'Code', content: <MiniCode lang="css" code={css} /> }]}
    >
      <LivePreview title={`Vorschau: ${def.label}, ${v}`} html={def.html} css={fullCss} minHeight={70} onRender={onRender} />
      <Facts
        items={[{ label: `${def.measureLabel} (gemessen)`, value: fresh?.value ?? '…', tone: fresh ? (fresh.ok ? 'good' : 'bad') : undefined }]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Regel-Finder ---------- */

interface Rule {
  title: string;
  href: string;
  lesson: string;
}

const RULES: Record<number, Rule> = {
  1: { title: 'border-box für alle Boxen', href: '/css/box-model/', lesson: 'Box Model und box-sizing' },
  2: { title: 'Schrift in rem, line-height ohne Einheit', href: '/css/einheiten/', lesson: 'CSS-Einheiten' },
  3: { title: 'Fluide Größen statt fester Breiten', href: '/css/fluide-layouts/', lesson: 'Fluide Layouts' },
  4: { title: 'Eine Klasse pro Regel, keine IDs', href: '/css/stylesheets-strukturieren/', lesson: 'Große Stylesheets strukturieren und BEM' },
  5: { title: 'Reihenfolge mit @layer festlegen', href: '/css/cascade-layers/', lesson: 'Cascade Layers' },
  6: { title: 'Grundstile mit :where() leicht machen', href: '/css/is-where-not/', lesson: ':is(), :where() und :not()' },
  7: { title: '!important nur für bewusste Ausnahmen', href: '/css/kaskade/', lesson: 'Die Kaskade und !important' },
  8: { title: 'Grid, wenn Kanten fluchten sollen', href: '/css/flexbox-oder-grid/', lesson: 'Flexbox oder Grid?' },
  9: { title: 'gap statt Margin-Tricks', href: '/css/flexbox-grundlagen/', lesson: 'Flexbox-Grundlagen' },
  10: { title: 'min-width: 0 gegen Überlauf', href: '/css/flex-min-width/', lesson: 'Automatische Mindestgröße' },
  12: { title: 'Erst intrinsisch, dann Container Query', href: '/css/responsive-komponenten/', lesson: 'Komponentenbasierte responsive Layouts' },
  13: { title: 'Mobile First mit min-width', href: '/css/responsive-grundlagen/', lesson: 'Mobile First und Media Queries' },
  14: { title: 'Farben und Abstände als Tokens', href: '/css/design-tokens-theming/', lesson: 'Design Tokens und Theming' },
};

type Situation = 'start' | 'komponente' | 'seite' | 'legacy';

const SITUATIONS: Record<Situation, { label: string; rules: number[] }> = {
  start: { label: 'Neues Projekt aufsetzen', rules: [1, 2, 5, 14] },
  komponente: { label: 'Neue Komponente (z.B. Karte)', rules: [4, 9, 12, 14] },
  seite: { label: 'Seitenlayout bauen', rules: [8, 13, 3, 10] },
  legacy: { label: 'Altes oder fremdes CSS einbinden', rules: [5, 6, 7, 4] },
};

const SITUATION_OPTIONS = (Object.keys(SITUATIONS) as Situation[]).map((s) => ({ value: s, label: SITUATIONS[s].label }));

export function BestPracticesFinderDemo() {
  const [s, setS] = useState<Situation>('komponente');
  return (
    <MiniPlayground
      title="Welche Regeln passen?"
      task="Wähl eine Situation. Du siehst die Regeln, die dann zuerst zählen."
      onReset={() => setS('komponente')}
      controls={<Select label="Situation" value={s} options={SITUATION_OPTIONS} onChange={setS} />}
    >
      <ol className="cbp-rules" aria-live="polite">
        {SITUATIONS[s].rules.map((n) => (
          <li key={n} className="cbp-rule">
            <span className="cbp-rule-head">
              <span className="cbp-rule-nr">
                <span className="sr-only">Regel </span>
                {n}
              </span>
              <span>{RULES[n].title}</span>
            </span>
            <Link className="cbp-link" href={RULES[n].href}>{RULES[n].lesson}</Link>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
