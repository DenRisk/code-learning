'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { CodeView } from '@/components/playground/CodeView';
import '../../../../styles/playground.css';
import '../../../../styles/demos/debugging-audits.css';

/*
 * Demos für accessibility/debugging-audits (Präfix .dba-).
 * 1. FocusDetective: Merkliste mit zwei Fokus-Fehlern. Ein focusin-Listener an der Demo schreibt
 *    ein Protokoll. Gemessen: document.activeElement und checkVisibility() des fokussierten Elements.
 * 2. AxeConfigLab: zeigt Playwright-Testcode für axe. Nichts wird ausgeführt. Die Regelzahlen sind mit
 *    axe.getRules() aus axe-core 4.14.1 gezählt (ohne Regeln mit den Tags experimental und deprecated).
 * 3. PrioritySorter: acht ausgedachte Audit-Befunde. Priorität = Schwere × Reichweite, Blocker zuerst.
 * Die schlechte Variante hält den Fokus nie fest. „Alle wiederherstellen“ setzt die Liste zurück.
 */

/* ================================================================ 1. Fokus-Detektiv */

const ITEMS = ['Laufschuhe', 'Regenjacke', 'Trinkflasche'];

type Variant = 'bad' | 'good';
const VARIANTS = [
  { value: 'bad', label: 'Schlecht' },
  { value: 'good', label: 'Gut' },
] as const satisfies readonly { value: Variant; label: string }[];

interface LogEntry {
  n: number;
  text: string;
  warn: boolean;
}

/** Sichtbar laut Browser? checkVisibility prüft auch opacity und visibility der Vorfahren. */
function isVisible(el: Element): boolean {
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return false;
  if (typeof el.checkVisibility === 'function') {
    return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
  }
  return true;
}

/** Kurze Beschreibung eines Elements für das Protokoll */
function describeEl(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) return 'body';
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (el instanceof HTMLInputElement && el.type === 'checkbox') {
    const label = el.labels?.[0]?.textContent?.trim() ?? '';
    return `Checkbox „${label}“`;
  }
  if (el.tagName === 'BUTTON') return `Button „${text}“`;
  if (/^H\d$/.test(el.tagName)) return `Überschrift „${text}“`;
  return el.tagName.toLowerCase();
}

export function FocusDetective() {
  const id = useId();
  const [variant, setVariant] = useState<Variant>('bad');
  const [showCause, setShowCause] = useState(false);
  const [items, setItems] = useState(ITEMS);
  const [open, setOpen] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [now, setNow] = useState({ active: '–', visible: '–' });
  const counter = useRef(0);
  const root = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const removeButtons = useRef(new Map<string, HTMLButtonElement | null>());
  const focusAfterDelete = useRef<string | 'heading' | null>(null);

  const push = useCallback((text: string, warn: boolean) => {
    counter.current += 1;
    const n = counter.current;
    setLog((l) => [{ n, text, warn }, ...l].slice(0, 3));
  }, []);

  const measure = useCallback(() => {
    const a = document.activeElement;
    const inside = !!a && !!root.current?.contains(a);
    if (inside && a) setNow({ active: describeEl(a), visible: isVisible(a) ? 'ja' : 'nein' });
    else if (!a || a === document.body) setNow({ active: 'body (verloren)', visible: '–' });
    else setNow({ active: 'außerhalb der Demo', visible: '–' });
  }, []);

  /** Nach einem Fokusverlust prüfen, ob der Fokus auf body gelandet ist */
  const checkLoss = useCallback(
    (reason: string) => {
      window.setTimeout(() => {
        const a = document.activeElement;
        if (!a || a === document.body) {
          push(`${reason}: Fokus auf body, verloren`, true);
        }
        measure();
      }, 30);
    },
    [push, measure],
  );

  // Protokoll: focusin nur an der Demo, nicht an document. Verlust prüft remove() selbst.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const onIn = (e: FocusEvent) => {
      const t = e.target as Element;
      const vis = isVisible(t);
      push(`${describeEl(t)}${vis ? '' : ', unsichtbar!'}`, !vis);
      measure();
    };
    el.addEventListener('focusin', onIn);
    return () => el.removeEventListener('focusin', onIn);
  }, [push, measure]);

  // Gute Variante: nach dem Entfernen den Fokus gezielt setzen
  useLayoutEffect(() => {
    const target = focusAfterDelete.current;
    if (!target) return;
    focusAfterDelete.current = null;
    if (target === 'heading') heading.current?.focus();
    else removeButtons.current.get(target)?.focus();
  }, [items]);

  const restart = (v: Variant) => {
    setVariant(v);
    setItems(ITEMS);
    setOpen(false);
    setLog([]);
    counter.current = 0;
    setNow({ active: '–', visible: '–' });
  };

  const remove = (name: string) => {
    const i = items.indexOf(name);
    const next = items.filter((x) => x !== name);
    if (variant === 'good') {
      // Nächster Eintrag, sonst der vorige, sonst die Überschrift
      focusAfterDelete.current = next[i] ?? next[i - 1] ?? 'heading';
    }
    setItems(next);
    checkLoss(`„${name}“ entfernt`);
  };

  const panelId = `${id}-panel`;
  const bad = variant === 'bad';

  return (
    <section className="gb not-prose dba-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">Playground</p>
          <h3 id={`${id}-t`} className="gb-title">
            Fokus-Detektiv
          </h3>
        </div>
      </header>
      <p className="gb-task dba-task">
        <kbd>Tab</kbd>, dann entfernen: Wo ist der Fokus?
      </p>
      <div className="dba-controls">
        <Segmented label="Variante" value={variant} options={VARIANTS} onChange={restart} />
        <Toggle label="Ursache zeigen" checked={showCause} onChange={setShowCause} />
      </div>

      <div
        ref={root}
        className={`dba-stage${showCause ? ' dba-stage--cause' : ''}`}
        data-a11y-demo={bad ? 'bad' : 'good'}
      >
        <div className="dba-wish-head">
          <h4 ref={heading} tabIndex={-1} className="dba-wish-title">
            Merkliste ({items.length})
          </h4>
          <button
            type="button"
            className="dba-btn"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen((o) => !o)}
          >
            Filter
          </button>
        </div>
        {bad ? (
          // Schlecht: nur unsichtbar gemacht. Die Checkboxen bleiben in der Tab-Reihenfolge.
          <div className="dba-ghost-wrap">
            <div id={panelId} className={`dba-panel dba-panel--fade${open ? ' is-open' : ''}`}>
              <FilterFields />
            </div>
            {showCause && !open && <span className="dba-ghost-tag">opacity: 0, aber fokussierbar</span>}
          </div>
        ) : (
          <div id={panelId} className="dba-panel" hidden={!open}>
            <FilterFields />
          </div>
        )}
        {items.length === 0 ? (
          <p className="dba-empty">Nichts gemerkt.</p>
        ) : (
          <ul className="dba-wish">
            {items.map((name) => (
              <li key={name}>
                <span>{name}</span>
                <button
                  type="button"
                  className="dba-btn dba-btn--small"
                  ref={(el) => {
                    removeButtons.current.set(name, el);
                  }}
                  onClick={() => remove(name)}
                >
                  Entfernen<span className="sr-only"> {name}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        {showCause && (
          <p className={`dba-cause-note dba-cause-note--${variant}`}>
            {bad ? (
              <>
                Nach „Entfernen“ kein neuer Fokus → <code>body</code>
              </>
            ) : (
              <>
                Panel <code>hidden</code>, Fokus → nächster Eintrag
              </>
            )}
          </p>
        )}
        {items.length < ITEMS.length && (
          <button type="button" className="dba-btn dba-btn--ghost" onClick={() => restart(variant)}>
            Alle wiederherstellen
          </button>
        )}
      </div>

      <div className="dba-out">
        <dl className="pg-computed dba-meter dba-meter--2">
          <div>
            <dt>activeElement</dt>
            <dd>
              <span className="pg-num">{now.active}</span>
            </dd>
          </div>
          <div>
            <dt>sichtbar?</dt>
            <dd>
              <span className="pg-num">{now.visible}</span>
            </dd>
          </div>
        </dl>
        <div>
          <p className="pg-sub">Protokoll (focusin, neu oben)</p>
          {log.length === 0 ? (
            <p className="dba-log-empty">Noch kein Fokuswechsel.</p>
          ) : (
            <ol className="dba-log">
              {log.map((e) => (
                <li key={e.n} className={e.warn ? 'is-warn' : undefined}>
                  <span className="dba-log-n">{e.n}</span> {e.text}
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>

    </section>
  );
}

function FilterFields() {
  return (
    <fieldset className="dba-filter">
      <legend>Nur zeigen</legend>
      <label>
        <input type="checkbox" /> reduziert
      </label>
      <label>
        <input type="checkbox" /> auf Lager
      </label>
    </fieldset>
  );
}

/* ================================================================ 2. CI-Konfiguration */

type TagSet = 'v20' | 'v22' | 'bp';

const TAG_SETS: Record<TagSet, { tags: string[]; rules: number; label: string }> = {
  v20: { tags: ['wcag2a', 'wcag2aa'], rules: 60, label: 'Nur WCAG 2.0 (A, AA)' },
  v22: { tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'], rules: 64, label: 'WCAG 2.0 bis 2.2 (A, AA)' },
  bp: {
    tags: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'],
    rules: 91,
    label: 'Dazu best-practice',
  },
};

const TAG_OPTIONS = (Object.keys(TAG_SETS) as TagSet[]).map((k) => ({ value: k, label: TAG_SETS[k].label }));

function buildAxeTest(set: TagSet, exclude: boolean, dialog: boolean): string {
  const tags = TAG_SETS[set].tags.map((t) => `'${t}'`).join(', ');
  const lines = [
    "import { test, expect } from '@playwright/test';",
    "import AxeBuilder from '@axe-core/playwright';",
    '',
    "test('Warenkorb: keine axe-Verstöße', async ({ page }) => {",
    "  await page.goto('/warenkorb');",
    '  const scan = () => new AxeBuilder({ page })',
    `    .withTags([${tags}])`,
  ];
  if (exclude) lines.push("    // Fremdes Widget: alle Regeln aus, samt Kindern", "    .exclude('#chat-widget')");
  lines.push('    .analyze();', '', '  // Zustand 1: Seite geladen', '  let r = await scan();', '  expect(r.violations.map((v) => v.id)).toEqual([]);');
  if (dialog) {
    lines.push(
      '',
      '  // Zustand 2: Dialog offen, dann erneut prüfen',
      "  await page.getByRole('button', { name: 'Gutschein einlösen' }).click();",
      "  await expect(page.getByRole('dialog')).toBeVisible();",
      '  r = await scan();',
      '  expect(r.violations.map((v) => v.id)).toEqual([]);',
    );
  }
  lines.push('});');
  return lines.join('\n');
}

export function AxeConfigLab() {
  const id = useId();
  const [set, setSet] = useState<TagSet>('v20');
  const [exclude, setExclude] = useState(false);
  const [dialog, setDialog] = useState(false);
  const code = buildAxeTest(set, exclude, dialog);

  const gaps: string[] = [];
  if (set === 'v20') gaps.push('Regeln für WCAG 2.1 und 2.2 fehlen, etwa target-size (2.5.8).');
  if (set === 'bp') gaps.push('best-practice-Regeln sind keine WCAG-Kriterien. Ein Fund dort ist kein WCAG-Verstoß.');
  if (exclude) gaps.push('#chat-widget wird gar nicht geprüft. Notier das als bekannte Lücke.');
  if (!dialog) gaps.push('Der Dialog ist beim Scan zu. Sein Inhalt wird nie geprüft.');

  return (
    <section className="gb not-prose dba-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">Playground</p>
          <h3 id={`${id}-t`} className="gb-title">
            axe-Test zusammenstellen
          </h3>
        </div>
      </header>
      <p className="gb-task dba-task">Was prüft der Test, was sieht er nie?</p>
      <div className="dba-controls dba-controls--3">
        <Select label="Tags" value={set} options={TAG_OPTIONS} onChange={setSet} />
        <Toggle label="Chat-Widget ausschließen" checked={exclude} onChange={setExclude} />
        <Toggle label="Auch mit offenem Dialog prüfen" checked={dialog} onChange={setDialog} />
      </div>
      <div className="dba-code">
        <CodeView code={code} lang="text" label="Test (nur Anzeige)" />
      </div>
      <div className="dba-out">
        <div className="pg-result dba-gaps">
          <p className="dba-rules">
            Regeln, die laufen: <span className="pg-num">{TAG_SETS[set].rules}</span> · Zustände: <span className="pg-num">{dialog ? 2 : 1}</span>
          </p>
          {gaps.length === 0 ? (
            <p>Alle A- und AA-Regeln laufen, in zwei Zuständen. Den Rest prüfst du trotzdem von Hand.</p>
          ) : (
            <ul>
              {gaps.map((g) => (
                <li key={g}>{g}</li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <p className="pg-note">
        Regeln gezählt mit <code>axe.getRules()</code>, axe-core 4.14.1.
      </p>
    </section>
  );
}

/* ================================================================ 3. Befunde priorisieren */

type Sev = '1' | '2' | '3' | '4';
type Reach = '1' | '2' | '3';

interface Finding {
  title: string;
  sc: string;
  ref: { sev: Sev; reach: Reach };
  why: string;
}

// Ausgedachte, aber typische Befunde (Beispiel). Titel kurz, damit jede Zeile auf 375 px passt.
const FINDINGS: Finding[] = [
  {
    title: 'Deko-Bild mit alt="Bild"',
    sc: '1.1.1 Nicht-Text-Inhalte',
    ref: { sev: '1', reach: '1' },
    why: 'Stört, weil „Bild“ vorgelesen wird. Niemand wird aber an einer Aufgabe gehindert.',
  },
  {
    title: 'Überschrift h2 → h4 im Blog',
    sc: 'kein eigenes Kriterium, gute Praxis',
    ref: { sev: '1', reach: '1' },
    why: 'Eine Ebene fehlt. Die Gliederung bleibt verständlich. Kleiner Aufwand, später erledigen.',
  },
  {
    title: 'Grauer Hinweistext, 3,9:1',
    sc: '1.4.3 Kontrast (Minimum)',
    ref: { sev: '2', reach: '2' },
    why: 'Schwer lesbar für viele, steckt in einer Vorlage und damit auf vielen Seiten. Eine Änderung im CSS behebt alles.',
  },
  {
    title: 'Newsletter: nur Placeholder',
    sc: '3.3.2 Beschriftungen oder Anweisungen',
    ref: { sev: '2', reach: '2' },
    why: 'Steht im Footer jeder Seite. Ärgerlich, aber kein Kernprozess.',
  },
  {
    title: 'Warenkorb: Fokus geht verloren',
    sc: '2.4.3 Fokus-Reihenfolge',
    ref: { sev: '3', reach: '3' },
    why: 'Im Kernprozess. Wer die Tastatur nutzt, muss von vorn suchen. Machbar, aber sehr mühsam.',
  },
  {
    title: 'Login-Fehler nur in Rot',
    sc: '1.4.1 Benutzung von Farbe, 3.3.1 Fehlerkennzeichnung',
    ref: { sev: '3', reach: '3' },
    why: 'Wer Rot nicht erkennt oder nichts sieht, weiß nicht, was falsch ist. Der Login ist ein Kernprozess.',
  },
  {
    title: 'Tastaturfalle im Cookie-Banner',
    sc: '2.1.2 Keine Tastaturfalle',
    ref: { sev: '4', reach: '3' },
    why: 'Blocker auf jeder Seite: Mit der Tastatur kommt niemand weiter. Kommt zuerst.',
  },
  {
    title: 'Bezahl-Button ohne Namen',
    sc: '4.1.2 Name, Rolle, Wert',
    ref: { sev: '4', reach: '3' },
    why: 'Blocker: Mit Screenreader ist unklar, welcher Button bezahlt. Der Kauf scheitert.',
  },
];

const SEV_OPTIONS = [
  { value: '1', label: '1 gering' },
  { value: '2', label: '2 mittel' },
  { value: '3', label: '3 hoch' },
  { value: '4', label: '4 Blocker' },
] as const satisfies readonly { value: Sev; label: string }[];

const REACH_OPTIONS = [
  { value: '1', label: '1 eine Stelle' },
  { value: '2', label: '2 viele Seiten' },
  { value: '3', label: '3 Kernprozess' },
] as const satisfies readonly { value: Reach; label: string }[];

type Rating = { sev: Sev; reach: Reach };
const START: Rating[] = FINDINGS.map(() => ({ sev: '2', reach: '1' }));

export function PrioritySorter() {
  const id = useId();
  const [ratings, setRatings] = useState<Rating[]>(START);
  const [sel, setSel] = useState('0');
  const [example, setExample] = useState(false);
  const i = Number(sel);

  const rated = FINDINGS.map((f, k) => {
    const r = ratings[k];
    const sev = Number(r.sev);
    return { k, f, sev, reach: Number(r.reach), score: sev * Number(r.reach), blocker: sev === 4 };
  });
  // Blocker zuerst, dann Punkte, bei Gleichstand die Reihenfolge der Liste
  const order = [...rated].sort((a, b) => Number(b.blocker) - Number(a.blocker) || b.score - a.score || a.k - b.k);
  const rank = order.findIndex((x) => x.k === i) + 1;
  const cur = rated[i];

  const update = (patch: Partial<Rating>) => {
    setExample(false);
    setRatings((rs) => rs.map((r, k) => (k === i ? { ...r, ...patch } : r)));
  };

  const toggleExample = (on: boolean) => {
    setExample(on);
    setRatings(on ? FINDINGS.map((f) => ({ ...f.ref })) : START);
  };

  return (
    <section className="gb not-prose dba-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">Playground</p>
          <h3 id={`${id}-t`} className="gb-title">
            Audit-Befunde priorisieren
          </h3>
        </div>
      </header>
      <p className="gb-task dba-task">Befund antippen, dann bewerten.</p>
      <ol className="dba-rank" aria-label="Reihenfolge der Befunde">
        {order.map((x) => (
          <li key={x.k}>
            <button
              type="button"
              className="dba-rank-btn"
              aria-pressed={x.k === i}
              onClick={() => setSel(String(x.k))}
            >
              <span className="dba-rank-title">{x.f.title}</span>
              <span className={`dba-score${x.blocker ? ' is-blocker' : ''}`}>
                <span className="sr-only">{x.blocker ? 'Blocker, Punkte: ' : 'Punkte: '}</span>
                {x.score}
              </span>
            </button>
          </li>
        ))}
      </ol>
      <div className="dba-controls dba-controls--sort">
        <p className="dba-span dba-chosen">
          Gewählt: <strong>{cur.f.title}</strong>
        </p>
        <Select label="Schwere" value={ratings[i].sev} options={SEV_OPTIONS} onChange={(v) => update({ sev: v })} />
        <Select label="Reichweite" value={ratings[i].reach} options={REACH_OPTIONS} onChange={(v) => update({ reach: v })} />
        <div className="dba-span">
          <Toggle label="Beispiel-Bewertung laden" checked={example} onChange={toggleExample} />
        </div>
      </div>
      <div className="pg-result dba-why">
        <p>
          <strong>Platz {rank} von 8</strong> · {cur.sev} × {cur.reach} = {cur.score}. Kriterium: {cur.f.sc}.
        </p>
        {example && <p>{cur.f.why}</p>}
      </div>
      <p className="pg-note">Ausgedachte Befunde. Rot = Blocker.</p>
    </section>
  );
}
