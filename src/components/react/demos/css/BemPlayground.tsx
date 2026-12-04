'use client';

import Link from 'next/link';
import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { compareSpec, formatSpec, specificity, type Spec } from './SpecificityPlayground';
import '../../../../styles/demos/stylesheets-strukturieren.css';

/* ------------------------------------------------------------------ Werte */

// Alle Werte stehen so im CSS, wie getComputedStyle sie zurückgibt (rgb(…) und px).
// So lässt sich der gemessene Wert direkt mit dem Wert der Regel vergleichen, die laut Rechner gewinnt.
const ACCENT = 'rgb(176, 18, 91)';
const TITLE = 'rgb(46, 26, 71)';
const TEXT = 'rgb(91, 74, 99)';
const BTN_BG = 'rgb(29, 95, 184)';
const BTN_FG = 'rgb(255, 255, 255)';
const NOTE_TITLE = 'rgb(138, 75, 0)';
const NOTE_TEXT = 'rgb(107, 58, 0)';

const COLOR_NAMES: Record<string, string> = {
  [ACCENT]: 'magenta',
  [TITLE]: 'dunkelviolett',
  [TEXT]: 'grau',
  [BTN_BG]: 'blau',
  [BTN_FG]: 'weiß',
  [NOTE_TITLE]: 'braun',
  [NOTE_TEXT]: 'dunkelbraun',
};

type Prop = 'color' | 'font-size' | 'background-color';
const PROP_LABEL: Record<Prop, string> = { color: 'Farbe', 'font-size': 'Größe', 'background-color': 'Hintergrund' };

/** Die Teile, deren Styles gemessen werden, mit dem Aussehen, das die Komponente haben soll */
const PARTS: Record<string, { label: string; want: Partial<Record<Prop, string>> }> = {
  t: { label: 'Titel', want: { color: ACCENT, 'font-size': '20px' } },
  x: { label: 'Text', want: { color: TEXT, 'font-size': '15px' } },
  b: { label: 'Button', want: { 'background-color': BTN_BG, color: BTN_FG } },
  nt: { label: 'Hinweis-Titel', want: { color: NOTE_TITLE, 'font-size': '13px' } },
  nx: { label: 'Hinweis-Text', want: { color: NOTE_TEXT, 'font-size': '14px' } },
  it: { label: 'Titel innere Karte', want: { color: TITLE, 'font-size': '20px' } },
  ix: { label: 'Text innere Karte', want: { color: TEXT, 'font-size': '15px' } },
};

/* ------------------------------------------------------------------ Regeln */

type File = 'card.css' | 'notice.css';
interface Rule {
  file: File;
  sel: string;
  decls: [prop: string, value: string][];
  spec: Spec;
}

const rule = (file: File, sel: string, decls: [string, string][]): Rule => ({ file, sel, decls, spec: specificity(sel) });

type Variant = 'nested' | 'bemDesc' | 'bemFlat';
type Scenario = 'base' | 'h3' | 'moved' | 'notice' | 'nestedCard';
type Order = 'noticeFirst' | 'cardFirst';

const VARIANTS: Record<Variant, string> = {
  nested: 'Verschachtelte Selektoren',
  bemDesc: 'BEM, Modifier über den Block',
  bemFlat: 'BEM, Modifier am Element',
};

const SCENARIOS: Record<Scenario, string> = {
  base: 'Ausgangslage',
  h3: 'Titel wird h3 statt h2',
  moved: 'Button wandert neben den Titel',
  notice: 'Hinweis-Komponente in der Karte',
  nestedCard: 'Normale Karte in hervorgehobener Karte',
};

const CARD_BOX: [string, string][] = [
  ['padding', '14px 16px'],
  ['border', '2px solid rgb(230, 220, 234)'],
  ['border-radius', '12px'],
  ['background', 'rgb(255, 255, 255)'],
];
const HEAD: [string, string][] = [
  ['display', 'flex'],
  ['align-items', 'center'],
  ['justify-content', 'space-between'],
  ['gap', '8px'],
];
const BUTTON: [string, string][] = [
  ['padding', '6px 12px'],
  ['border', '0'],
  ['border-radius', '8px'],
  ['font', 'inherit'],
  ['background-color', BTN_BG],
  ['color', BTN_FG],
];
const NOTICE_BOX: [string, string][] = [
  ['padding', '8px 10px'],
  ['border-radius', '8px'],
  ['background', 'rgb(253, 243, 230)'],
];

function cardRules(v: Variant): Rule[] {
  if (v === 'nested') {
    return [
      rule('card.css', '.card', CARD_BOX),
      rule('card.css', '.card h2', [['margin', '0 0 6px'], ['font-size', '20px'], ['color', TITLE]]),
      rule('card.css', '.card p', [['margin', '0'], ['font-size', '15px'], ['color', TEXT]]),
      rule('card.css', '.card .head', HEAD),
      rule('card.css', '.card .footer', [['margin-top', '10px'], ['text-align', 'right']]),
      rule('card.css', '.card .footer button', BUTTON),
      rule('card.css', '.card .notice', [['margin-top', '10px']]),
      rule('card.css', '.card .card', [['margin-top', '10px']]),
      rule('card.css', '.card.featured', [['border-color', ACCENT]]),
      rule('card.css', '.card.featured h2', [['color', ACCENT]]),
    ];
  }
  return [
    rule('card.css', '.card', CARD_BOX),
    rule('card.css', '.card__head', HEAD),
    rule('card.css', '.card__title', [['margin', '0 0 6px'], ['font-size', '20px'], ['color', TITLE]]),
    rule('card.css', '.card__text', [['margin', '0'], ['font-size', '15px'], ['color', TEXT]]),
    rule('card.css', '.card__footer', [['margin-top', '10px'], ['text-align', 'right']]),
    rule('card.css', '.card__button', BUTTON),
    rule('card.css', '.card__notice', [['margin-top', '10px']]),
    rule('card.css', '.card__related', [['margin-top', '10px']]),
    rule('card.css', '.card--featured', [['border-color', ACCENT]]),
    v === 'bemDesc'
      ? rule('card.css', '.card--featured .card__title', [['color', ACCENT]])
      : rule('card.css', '.card__title--featured', [['color', ACCENT]]),
  ];
}

function noticeRules(v: Variant): Rule[] {
  if (v === 'nested') {
    return [
      rule('notice.css', '.notice', NOTICE_BOX),
      rule('notice.css', '.notice h3', [['margin', '0 0 2px'], ['font-size', '13px'], ['letter-spacing', '0.04em'], ['text-transform', 'uppercase'], ['color', NOTE_TITLE]]),
      rule('notice.css', '.notice p', [['margin', '0'], ['font-size', '14px'], ['color', NOTE_TEXT]]),
    ];
  }
  return [
    rule('notice.css', '.notice', NOTICE_BOX),
    rule('notice.css', '.notice__title', [['margin', '0 0 2px'], ['font-size', '13px'], ['letter-spacing', '0.04em'], ['text-transform', 'uppercase'], ['color', NOTE_TITLE]]),
    rule('notice.css', '.notice__text', [['margin', '0'], ['font-size', '14px'], ['color', NOTE_TEXT]]),
  ];
}

function buildRules(v: Variant, order: Order): Rule[] {
  return order === 'noticeFirst' ? [...noticeRules(v), ...cardRules(v)] : [...cardRules(v), ...noticeRules(v)];
}

function buildCss(rules: Rule[]): string {
  const out: string[] = [];
  let file: File | null = null;
  for (const r of rules) {
    if (r.file !== file) {
      if (file) out.push('');
      out.push(`/* ===== ${r.file} ===== */`);
      file = r.file;
    }
    out.push(`${r.sel} { /* ${formatSpec(r.spec)} */`, ...r.decls.map(([p, val]) => `  ${p}: ${val};`), '}');
  }
  return out.join('\n');
}

/* ------------------------------------------------------------------ Markup */

function buildHtml(v: Variant, sc: Scenario): string {
  const bem = v !== 'nested';
  /** class-Attribut je nach Schreibweise, leer wenn keine Klasse nötig ist */
  const c = (nested: string, bemCls: string) => {
    const cls = bem ? bemCls : nested;
    return cls ? ` class="${cls}"` : '';
  };
  const tag = sc === 'h3' ? 'h3' : 'h2';
  const titleCls = v === 'bemFlat' ? 'card__title card__title--featured' : 'card__title';
  const title = `<${tag}${c('', titleCls)} data-part="t">Kurs: CSS-Architektur</${tag}>`;
  const button = `<button type="button"${c('', 'card__button')} data-part="b">Ansehen</button>`;
  const text = `<p${c('', 'card__text')} data-part="x">Sechs Lektionen zu Namen, Dateien und Layern.</p>`;

  const lines: string[] = [`<article${c('card featured', 'card card--featured')}>`];
  if (sc === 'moved') {
    lines.push(`  <div${c('head', 'card__head')}>`, `    ${title}`, `    ${button}`, '  </div>', `  ${text}`);
  } else {
    lines.push(`  ${title}`, `  ${text}`);
  }
  if (sc === 'notice') {
    lines.push(
      `  <aside${c('notice', 'notice card__notice')}>`,
      `    <h3${c('', 'notice__title')} data-part="nt">Neu</h3>`,
      `    <p${c('', 'notice__text')} data-part="nx">Lektion 3 ist dazugekommen.</p>`,
      '  </aside>',
    );
  }
  if (sc === 'nestedCard') {
    lines.push(
      `  <article${c('card', 'card card__related')}>`,
      `    <h2${c('', 'card__title')} data-part="it">Verwandt: Utility-First</h2>`,
      `    <p${c('', 'card__text')} data-part="ix">Ein anderer Weg zur selben Frage.</p>`,
      '  </article>',
    );
  }
  if (sc !== 'moved') {
    lines.push(`  <div${c('footer', 'card__footer')}>`, `    ${button}`, '  </div>');
  }
  lines.push('</article>');
  return lines.join('\n');
}

/* ------------------------------------------------------------------ Messung */

type Status = 'ok' | 'leak' | 'lost';

interface Row {
  part: string;
  prop: Prop;
  want: string;
  measured: string;
  /** Regel, die laut Rechner gewinnt (Spezifität, dann Reihenfolge). null = keine Regel setzt die Eigenschaft. */
  winner: { sel: string; spec: Spec; value: string } | null;
  status: Status;
  /** Rechner und Browser sind sich nicht einig */
  mismatch: boolean;
}

interface Measured {
  key: string;
  rows: Row[];
  /** Wie viele Elemente jede Regel in der Vorschau trifft (querySelectorAll) */
  hits: number[];
}

const START = { variant: 'nested' as Variant, scenario: 'base' as Scenario, order: 'noticeFirst' as Order };

/** Dieselbe Karte mit verschachtelten Selektoren und mit BEM. Der Browser misst, was nach einer Markup-Änderung noch stimmt. */
export default function BemPlayground() {
  const [s, setS] = useState(START);
  const [measuredRaw, setM] = useState<Measured | null>(null);

  const rules = useMemo(() => buildRules(s.variant, s.order), [s.variant, s.order]);
  const css = useMemo(() => buildCss(rules), [rules]);
  const html = useMemo(() => buildHtml(s.variant, s.scenario), [s.variant, s.scenario]);
  const shownHtml = html.replace(/ data-part="\w+"/g, '');
  const key = `${css}\n${html}`;
  const m = measuredRaw?.key === key ? measuredRaw : null;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      if (!win) return;
      const rows: Row[] = [];
      // Knoten aus dem iframe: kein instanceof, nur Methoden am Element und getComputedStyle des iframe-Fensters
      for (const el of Array.from(doc.querySelectorAll('[data-part]'))) {
        const part = el.getAttribute('data-part') ?? '';
        const def = PARTS[part];
        if (!def) continue;
        const cs = win.getComputedStyle(el);
        for (const prop of Object.keys(def.want) as Prop[]) {
          let winner: Row['winner'] = null;
          rules.forEach((r) => {
            const decl = r.decls.find(([p]) => p === prop);
            if (!decl || !el.matches(r.sel)) return;
            // Bei gleicher Spezifität gewinnt die spätere Regel: deshalb >= 0
            if (!winner || compareSpec(r.spec, winner.spec) >= 0) winner = { sel: r.sel, spec: r.spec, value: decl[1] };
          });
          const w = winner as Row['winner'];
          const measured = cs.getPropertyValue(prop);
          const want = def.want[prop]!;
          const status: Status = measured === want ? 'ok' : w ? 'leak' : 'lost';
          rows.push({ part, prop, want, measured, winner: w, status, mismatch: !!w && w.value !== measured });
        }
      }
      const hits = rules.map((r) => doc.querySelectorAll(r.sel).length);
      setM({ key, rows, hits });
    },
    [rules, key],
  );

  const count = (st: Status) => m?.rows.filter((r) => r.status === st).length ?? 0;
  const mismatches = m?.rows.filter((r) => r.mismatch).length ?? 0;
  const maxSpec = rules.reduce<Spec>((a, r) => (compareSpec(r.spec, a) > 0 ? r.spec : a), [0, 0, 0]);

  const computed: ComputedValue[] = m
    ? [
        { label: 'Wie gedacht', value: `${count('ok')} von ${m.rows.length}`, hint: 'getComputedStyle mit dem Soll verglichen' },
        { label: 'Fremde Regel gewinnt', value: String(count('leak')), hint: 'Leck: eine Regel für etwas anderes trifft' },
        { label: 'Keine Regel greift', value: String(count('lost')), hint: 'Browser-Standard oder geerbter Wert' },
        { label: 'Höchste Spezifität im CSS', value: formatSpec(maxSpec), hint: 'berechnet' },
        {
          label: 'Rechner und Browser einig',
          value: mismatches === 0 ? 'ja' : `nein, ${mismatches} Abweichung${mismatches === 1 ? '' : 'en'}`,
          hint: 'Wert der Gewinner-Regel gegen gemessenen Wert',
        },
      ]
    : [];

  return (
    <Playground
      title="Verschachtelt oder BEM: Was hält eine Markup-Änderung aus?"
      task={
        <p>
          Dieselbe Karte, einmal mit verschachtelten Selektoren und zweimal mit BEM. Ändere das Markup wie bei einem echten Refactoring
          und schau, welche Styles noch greifen, welche verloren gehen und wo fremde Regeln einsickern. Bei der Hinweis-Komponente
          kannst du zusätzlich die Reihenfolge der CSS-Dateien tauschen.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Select
            label="Schreibweise"
            value={s.variant}
            options={(Object.keys(VARIANTS) as Variant[]).map((v) => ({ value: v, label: VARIANTS[v] }))}
            onChange={(v) => setS((p) => ({ ...p, variant: v }))}
          />
          <Select
            label="Markup-Änderung"
            value={s.scenario}
            options={(Object.keys(SCENARIOS) as Scenario[]).map((v) => ({ value: v, label: SCENARIOS[v] }))}
            onChange={(v) => setS((p) => ({ ...p, scenario: v }))}
          />
          <Segmented
            label="Welche Datei steht zuerst?"
            value={s.order}
            options={[
              { value: 'noticeFirst', label: 'notice.css' },
              { value: 'cardFirst', label: 'card.css' },
            ]}
            onChange={(v) => setS((p) => ({ ...p, order: v }))}
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Karte mit verschachtelten Selektoren oder BEM" html={html} css={css} minHeight={170} onRender={onRender} />}
      aside={
        <div className="pg-diagram sst-tables">
          <PartTable m={m} />
          <RuleTable rules={rules} m={m} maxSpec={maxSpec} />
        </div>
      }
      computed={computed}
      result={<Explain v={s.variant} sc={s.scenario} order={s.order} m={m} />}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: shownHtml },
      ]}
      note={
        <>
          Farben und Größen misst dein Browser in der Vorschau (getComputedStyle). Welche Regel gewinnen sollte, rechnet diese Seite aus
          Spezifität und Reihenfolge, mit dem Rechner aus der Lektion <Link href="/css/spezifitaet/">Spezifität</Link>. Die Treffer pro
          Regel zählt querySelectorAll. Das Beispiel ist bewusst klein und vereinfacht.
        </>
      }
    />
  );
}

/* ------------------------------------------------------------------ Tabellen */

const compact = (x: Spec) => `(${x.join(',')})`;
const STATUS_LABEL: Record<Status, string> = { ok: 'wie gedacht', leak: 'Leck', lost: 'greift nicht' };

function Value({ prop, value }: { prop: Prop; value: string }) {
  if (prop === 'font-size') return <span className="sst-num">{value}</span>;
  const name = COLOR_NAMES[value];
  return (
    <span className="sst-val">
      <span className="sst-dot" style={{ background: value }} aria-hidden="true" />
      {name ?? <span className="sst-num">{value}</span>}
    </span>
  );
}

function PartTable({ m }: { m: Measured | null }) {
  return (
    <div className="sst-table-wrap" tabIndex={0} role="region" aria-label="Tabelle: Teile der Karte, gewinnende Regel und gemessener Wert">
      <table className="sst-table">
        <caption>Pro Teil: Welche Regel gewinnt laut Rechner, was misst der Browser?</caption>
        <thead>
          <tr>
            <th scope="col">Teil</th>
            <th scope="col">Gewinnt (berechnet)</th>
            <th scope="col">Gemessen und Ergebnis</th>
          </tr>
        </thead>
        <tbody>
          {!m && (
            <tr>
              <td colSpan={3}>Die Vorschau wird gemessen …</td>
            </tr>
          )}
          {m?.rows.map((r) => (
            <tr key={`${r.part}-${r.prop}`} className={r.mismatch ? 'is-mismatch' : undefined}>
              <th scope="row">
                {PARTS[r.part].label}
                <span className="sst-muted"> · {PROP_LABEL[r.prop]}</span>
              </th>
              <td>
                {r.winner ? (
                  <>
                    <code>{r.winner.sel}</code> <span className="sst-num">{compact(r.winner.spec)}</span>
                  </>
                ) : (
                  <span className="sst-muted">keine Regel</span>
                )}
              </td>
              <td>
                <Value prop={r.prop} value={r.measured} />
                <br />
                <span className={`sst-status sst-${r.status}`}>{STATUS_LABEL[r.status]}</span>
                {r.status !== 'ok' && (
                  <span className="sst-muted sst-want">
                    {' '}
                    Soll: <Value prop={r.prop} value={r.want} />
                  </span>
                )}
                {r.mismatch && <span className="sst-bad"> Rechner weicht ab</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function RuleTable({ rules, m, maxSpec }: { rules: Rule[]; m: Measured | null; maxSpec: Spec }) {
  return (
    <div className="sst-table-wrap" tabIndex={0} role="region" aria-label="Tabelle: alle Regeln in Quellreihenfolge mit Spezifität und Treffern">
      <table className="sst-table">
        <caption>Alle Regeln in der Reihenfolge im CSS</caption>
        <thead>
          <tr>
            <th scope="col">Nr.</th>
            <th scope="col">Selektor</th>
            <th scope="col">Spezifität</th>
            <th scope="col">Trifft</th>
          </tr>
        </thead>
        <tbody>
          {rules.map((r, i) => {
            const prevFile = i > 0 ? rules[i - 1].file : null;
            return (
              <tr key={`${r.file}-${r.sel}`} className={r.file !== prevFile ? 'is-file-start' : undefined}>
                <td className="sst-num">{i + 1}</td>
                <td>
                  <code>{r.sel}</code>
                  <span className="sst-muted sst-file"> {r.file}</span>
                </td>
                <td>
                  <span className={`sst-num${compareSpec(r.spec, maxSpec) === 0 ? ' sst-max' : ''}`}>{compact(r.spec)}</span>
                </td>
                <td className="sst-num">{m ? m.hits[i] : '…'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ Erklärung */

function Explain({ v, sc, order, m }: { v: Variant; sc: Scenario; order: Order; m: Measured | null }) {
  if (!m) return <p>Die Vorschau wird gemessen …</p>;
  const out: ReactNode[] = [];
  const nested = v === 'nested';

  if (nested) {
    if (sc === 'base') {
      out.push(
        <p key="s">
          Alles sieht aus wie gedacht. Aber jede Regel hängt an der Struktur: <code>.card h2</code> braucht ein <code>h2</code>,{' '}
          <code>.card .footer button</code> einen Footer. Die Spezifität reicht bis (0, 2, 1). Probier eine Markup-Änderung.
        </p>,
      );
    } else if (sc === 'h3') {
      out.push(
        <p key="s">
          <code>.card h2</code> und <code>.card.featured h2</code> treffen kein <code>h3</code>. Der Titel bekommt die Standardgröße
          des Browsers für <code>h3</code> und die geerbte Textfarbe. Am CSS hat niemand etwas geändert, nur am Markup.
        </p>,
      );
    } else if (sc === 'moved') {
      out.push(
        <p key="s">
          <code>.card .footer button</code> setzt voraus, dass der Button in einem Footer steht. Neben dem Titel greift die Regel
          nicht mehr, der Button sieht aus wie ein Standard-Button des Browsers.
        </p>,
      );
    } else if (sc === 'notice') {
      out.push(
        order === 'noticeFirst' ? (
          <p key="s">
            <code>.card p</code> trifft jeden Absatz in der Karte, auch den im Hinweis. <code>.card p</code> und{' '}
            <code>.notice p</code> haben beide (0, 1, 1). Bei Gleichstand gewinnt die spätere Regel, und <code>card.css</code> steht
            später. Der Hinweis-Text wird grau und 15px. Tausch die Reihenfolge der Dateien.
          </p>
        ) : (
          <p key="s">
            Jetzt gewinnt <code>.notice p</code>, weil <code>notice.css</code> später steht. Repariert ist nichts: Das Ergebnis hängt
            an der Importreihenfolge. Ändert ein Bundler oder ein anderer Import die Reihenfolge, ist der Fehler wieder da.
          </p>
        ),
      );
    } else {
      out.push(
        <p key="s">
          <code>.card.featured h2</code> trifft jedes <code>h2</code> irgendwo in der hervorgehobenen Karte, auch den Titel der
          inneren Karte. Mit (0, 2, 1) schlägt die Regel <code>.card h2</code> mit (0, 1, 1). Der innere Titel wird magenta, obwohl
          die innere Karte nicht hervorgehoben ist.
        </p>,
      );
    }
  } else {
    if (sc === 'base' || sc === 'h3' || sc === 'moved') {
      out.push(
        <p key="s">
          Jedes Element hat seine eigene Klasse. Ob der Titel <code>h2</code> oder <code>h3</code> ist und wo der Button steht, spielt
          keine Rolle. Fast jede Regel hat (0, 1, 0).
        </p>,
      );
    } else if (sc === 'notice') {
      out.push(
        <p key="s">
          <code>.card__text</code> und <code>.notice__text</code> treffen verschiedene Elemente, sie konkurrieren gar nicht. Die
          Reihenfolge der Dateien ist hier egal. Die Klasse <code>card__notice</code> ist ein <strong>Mix</strong>: Der Block{' '}
          <code>notice</code> bleibt unverändert, die Karte setzt nur den Abstand nach außen.
        </p>,
      );
    } else if (v === 'bemDesc') {
      out.push(
        <p key="s">
          <code>.card--featured .card__title</code> ist ein Nachfahren-Selektor. Die BEM-Doku erlaubt ihn, wenn Elemente vom Zustand
          des Blocks abhängen. Er trifft aber auch den Titel der inneren Karte: Auch BEM leckt, sobald du verschachtelst. Probier die
          dritte Schreibweise.
        </p>,
      );
    } else {
      out.push(
        <p key="s">
          Der Modifier steht direkt am Element: <code>card__title--featured</code>. Der innere Titel hat ihn nicht und bleibt normal.
          Der Preis: Du schreibst den Modifier an jedes Element, das sich ändern soll.
        </p>,
      );
    }
    if (v === 'bemFlat' && sc !== 'nestedCard') {
      out.push(
        <p key="o">
          <code>.card__title</code> und <code>.card__title--featured</code> haben beide (0, 1, 0). Der Modifier gewinnt, weil er
          später im selben Block steht. Diese Reihenfolge ist gewollt und bleibt in einer Datei unter deiner Kontrolle.
        </p>,
      );
    }
  }

  if (sc !== 'notice' && order === 'cardFirst') {
    out.push(
      <p key="order">
        Die Reihenfolge der Dateien ändert hier nichts, weil sich die Selektoren von Karte und Hinweis nicht überschneiden.
      </p>,
    );
  }

  if (m.rows.some((r) => r.mismatch)) {
    out.push(
      <p key="mm">
        Achtung: In mindestens einer Zeile misst der Browser einen anderen Wert, als der Rechner erwartet. Die Zeile ist markiert.
      </p>,
    );
  }
  return <>{out}</>;
}
