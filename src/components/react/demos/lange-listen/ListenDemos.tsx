'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type FocusEvent, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/lange-listen.css';

/*
 * Demos für accessibility/lange-listen.
 * Messwerte kommen aus dem echten DOM: document.activeElement, Anzahl der li, Attribute, MutationObserver.
 * Was ein Screenreader sagen würde, ist eine eigene, stark vereinfachte Ausgabe und so beschriftet.
 * Kein Fokus wird festgehalten. Links in den Demos navigieren nicht (preventDefault).
 */

type Variant = 'bad' | 'good';

const noNav = (e: MouseEvent) => e.preventDefault();
const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, ms));

function shortText(el: Element): string {
  const t = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 30 ? `${t.slice(0, 28)}…` : t;
}

/** Beschreibt document.activeElement aus Sicht der Demo */
function describeActive(root: HTMLElement | null): string {
  const a = document.activeElement;
  if (!a || a === document.body) return 'body (Fokus verloren)';
  const tag = a.tagName.toLowerCase();
  if (!root || !root.contains(a)) return `${tag} außerhalb der Bühne`;
  if (a instanceof HTMLInputElement) return `input „${shortText(a.labels?.[0] ?? a)}“`;
  return `${tag} „${shortText(a)}“`;
}

/** Misst activeElement bei Fokuswechseln und nach jeder Änderung von deps */
function useActiveElement(rootRef: RefObject<HTMLElement | null>, key: string) {
  const [active, setActive] = useState('–');
  const measure = useCallback(() => setActive(describeActive(rootRef.current)), [rootRef]);
  useEffect(() => {
    let t: number | undefined;
    const later = () => {
      window.clearTimeout(t);
      t = window.setTimeout(measure, 0);
    };
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [measure]);
  useEffect(() => {
    const t = window.setTimeout(measure, 30);
    return () => window.clearTimeout(t);
  }, [key, measure]);
  return active;
}

function VariantSwitch({ id, variant, onChange }: { id: string; variant: Variant; onChange: (v: Variant) => void }) {
  return (
    <fieldset className="gb-switch">
      <legend className="sr-only">Variante der Demo</legend>
      {(['bad', 'good'] as const).map((v) => (
        <label key={v} className="gb-switch-opt" data-variant={v}>
          <input type="radio" name={`${id}-variant`} value={v} checked={variant === v} onChange={() => onChange(v)} />
          <Icon name={v === 'bad' ? 'cross' : 'check'} size={15} strokeWidth={2.5} />
          {v === 'bad' ? 'Schlecht' : 'Gut'}
        </label>
      ))}
    </fieldset>
  );
}

function Verdict({ ok }: { ok: boolean }) {
  return (
    <span className={`verdict verdict-${ok ? 'good' : 'bad'}`}>
      <Icon name={ok ? 'check' : 'cross'} size={16} strokeWidth={2.5} />
      {ok ? 'Gut:' : 'Schlecht:'}
    </span>
  );
}

function DemoFrame({ title, variant, onVariant, task, children, note }: { title: string; variant: Variant; onVariant: (v: Variant) => void; task: ReactNode; children: ReactNode; note: ReactNode }) {
  const id = useId();
  return (
    <section className="gb not-prose ll-demo" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            {title}
          </h3>
        </div>
        <VariantSwitch id={id} variant={variant} onChange={onVariant} />
      </header>
      <p className="gb-task">{task}</p>
      {children}
      <p className="ll-note">
        <Verdict ok={variant === 'good'} /> {note}
      </p>
    </section>
  );
}

function Out({ rows }: { rows: [string, ReactNode][] }) {
  return (
    <div className="ll-out" aria-live="off">
      <dl>
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt>{k}</dt>
            <dd>{v}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ================================================================ 1. Live-Suche */

const CITIES = [
  'Aachen', 'Augsburg', 'Berlin', 'Bielefeld', 'Bochum', 'Bonn', 'Braunschweig', 'Bremen', 'Chemnitz', 'Darmstadt',
  'Dortmund', 'Dresden', 'Duisburg', 'Düsseldorf', 'Erfurt', 'Essen', 'Frankfurt am Main', 'Freiburg', 'Gelsenkirchen',
  'Halle', 'Hamburg', 'Hannover', 'Heidelberg', 'Karlsruhe', 'Kassel', 'Kiel', 'Köln', 'Leipzig', 'Lübeck', 'Magdeburg',
  'Mainz', 'Mannheim', 'München', 'Münster', 'Nürnberg', 'Oberhausen', 'Potsdam', 'Rostock', 'Saarbrücken', 'Stuttgart',
  'Wiesbaden', 'Wuppertal',
];
const MAX_SHOWN = 3;
const DEBOUNCE_MS = 500;

function filterCities(q: string) {
  const s = q.trim().toLocaleLowerCase('de');
  return s ? CITIES.filter((c) => c.toLocaleLowerCase('de').includes(s)) : CITIES;
}

function statusText(q: string, n: number) {
  const s = q.trim();
  if (!s) return '';
  return n > 0 ? `${n} Treffer für „${s}“` : `Keine Treffer für „${s}“. Prüf die Schreibweise.`;
}

function SearchApp({ variant, debounce, rootRef }: { variant: Variant; debounce: boolean; rootRef: RefObject<HTMLDivElement | null> }) {
  const good = variant === 'good';
  const id = useId();
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('');
  const [log, setLog] = useState<string[]>([]);
  const [changes, setChanges] = useState(0);
  const statusRef = useRef<HTMLParagraphElement>(null);
  const firstRef = useRef<HTMLAnchorElement>(null);
  const timer = useRef<number | undefined>(undefined);
  const results = filterCities(query);
  const active = useActiveElement(rootRef, `${query}|${status}|${log.length}`);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  // Gut: Jede echte Änderung der Status-Region zählen und in die vereinfachte Ausgabe schreiben
  useEffect(() => {
    const el = statusRef.current;
    if (!el) return;
    const mo = new MutationObserver(() => {
      setChanges((c) => c + 1);
      const text = (el.textContent ?? '').trim();
      if (text) setLog((l) => [...l, `„${text}“`].slice(-2));
    });
    mo.observe(el, { childList: true, characterData: true, subtree: true });
    return () => mo.disconnect();
  }, []);

  const onInput = (value: string) => {
    setQuery(value);
    const n = filterCities(value).length;
    window.clearTimeout(timer.current);
    if (good) {
      if (debounce) timer.current = window.setTimeout(() => setStatus(statusText(value, n)), DEBOUNCE_MS);
      else setStatus(statusText(value, n));
      return;
    }
    // Schlecht: Liste neu bauen und den Fokus auf den ersten Treffer reißen. Keine Statusmeldung.
    timer.current = window.setTimeout(() => {
      const first = firstRef.current;
      if (value.trim() && first) {
        first.focus();
        setLog((l) => [...l, `Sprung: „${shortText(first)}, Link“`].slice(-2));
      } else {
        setLog((l) => [...l, 'nichts angesagt'].slice(-2));
      }
    }, 400);
  };

  const shown = results.slice(0, MAX_SHOWN);
  const more = results.length - shown.length;

  return (
    <>
      <div ref={rootRef} className="ll-stage" data-a11y-demo={variant} role="group" aria-label={`Live-Suche, Variante ${good ? 'gut' : 'schlecht'}`}>
        <label htmlFor={`${id}-q`} className="ll-label">
          Stadt suchen
        </label>
        <input
          id={`${id}-q`}
          type="search"
          className="ll-input"
          autoComplete="off"
          value={query}
          onChange={(e) => onInput(e.target.value)}
        />
        {good ? (
          <p ref={statusRef} role="status" className="ll-status">
            {status}
          </p>
        ) : (
          <p className="ll-status">{query.trim() ? `${results.length} Treffer` : ''}</p>
        )}
        <ul key={good ? 'list' : query} className="ll-results" aria-label="Ergebnisse">
          {shown.map((c, i) => (
            <li key={c}>
              <a href={`#${id}-${i}`} ref={i === 0 ? firstRef : undefined} onClick={noNav}>
                {c}
              </a>
            </li>
          ))}
          {more > 0 && <li className="ll-more">und {more} weitere</li>}
        </ul>
      </div>
      <Out
        rows={[
          ['activeElement', active],
          ['Status-Region', good ? `${changes} Änderung${changes === 1 ? '' : 'en'}` : 'keine'],
          [
            'Ausgabe (vereinfacht)',
            log.length ? (
              <ul className="ll-speech">
                {log.map((s, i) => (
                  <li key={`${i}-${s}`}>{s}</li>
                ))}
              </ul>
            ) : (
              '–'
            ),
          ],
        ]}
      />
    </>
  );
}

export function LiveSearchDemo() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [debounce, setDebounce] = useState(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const good = variant === 'good';
  return (
    <DemoFrame
      title="Live-Suche ansagen"
      variant={variant}
      onVariant={setVariant}
      task={
        <>
          Tipp langsam <kbd>ber</kbd>, dann <kbd>xyz</kbd>.
        </>
      }
      note={
        good ? (
          <>Fokus bleibt im Feld, die Zahl kommt per <code>role="status"</code>{debounce ? ', erst nach einer Pause.' : ', bei jedem Buchstaben.'}</>
        ) : (
          <>Die Zahl ist nicht zu hören, und der Fokus springt aus dem Feld.</>
        )
      }
    >
      <SearchApp key={`${variant}-${debounce}`} variant={variant} debounce={debounce} rootRef={rootRef} />
      <div className="ll-opts">
        <label className="ll-check">
          <input type="checkbox" checked={debounce} disabled={!good} onChange={(e) => setDebounce(e.target.checked)} />
          Ansage verzögern ({DEBOUNCE_MS} ms){good ? '' : ', nur bei Gut'}
        </label>
      </div>
    </DemoFrame>
  );
}

/* ================================================================ 2. Mehr laden oder Infinite Scroll */

const NEWS = [
  'Neuer Radweg am Fluss',
  'Bibliothek länger offen',
  'Stadtfest am Samstag',
  'Baustelle Hauptstraße',
  'Neue Buslinie 12',
  'Schwimmbad wieder offen',
  'Wochenmarkt zieht um',
  'Mehr Laternen im Park',
];
const PAGE = 5;
const GOOD_TOTAL = 20;
const BAD_CAP = 100;
const SIM_TABS = 20;

interface SimResult {
  reachedAt: number;
  items: number;
}

export function LoadMoreDemo() {
  const id = useId();
  const [variant, setVariant] = useState<Variant>('bad');
  const [count, setCount] = useState(PAGE);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [sim, setSim] = useState<SimResult | null>(null);
  const [running, setRunning] = useState(false);
  const good = variant === 'good';
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const moreRef = useRef<HTMLButtonElement>(null);
  const simRef = useRef<HTMLButtonElement>(null);
  const focusIndex = useRef<number | null>(null);
  const countRef = useRef(count);
  const alive = useRef(true);
  countRef.current = count;
  const active = useActiveElement(stageRef, `${count}|${busy}`);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  const reset = useCallback(() => {
    setCount(PAGE);
    setBusy(false);
    setStatus('');
    setSim(null);
    boxRef.current?.scrollTo({ top: 0 });
  }, []);

  useEffect(reset, [variant, reset]);

  // Schlecht: Infinite Scroll. Kommt der Sentinel in die Nähe, werden sofort 5 Einträge angehängt.
  useEffect(() => {
    if (good) return;
    const box = boxRef.current;
    const sentinel = sentinelRef.current;
    if (!box || !sentinel || count >= BAD_CAP) return;
    let t: number | undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setBusy(true);
        t = window.setTimeout(() => {
          setCount((c) => Math.min(BAD_CAP, c + PAGE));
          setBusy(false);
        }, 60);
      },
      { root: box, rootMargin: '0px 0px 60px 0px' },
    );
    io.observe(sentinel);
    return () => {
      io.disconnect();
      window.clearTimeout(t);
    };
  }, [good, count]);

  // Gut: Nach dem Laden den Fokus auf den ersten neuen Eintrag setzen
  useEffect(() => {
    const i = focusIndex.current;
    if (i === null) return;
    focusIndex.current = null;
    boxRef.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.focus();
  }, [count]);

  const loadMore = () => {
    if (busy || count >= GOOD_TOTAL) return;
    setBusy(true);
    setStatus('Meldungen werden geladen …');
    window.setTimeout(() => {
      if (!alive.current) return;
      const next = Math.min(GOOD_TOTAL, count + PAGE);
      const done = next >= GOOD_TOTAL;
      // Fokus auf den ersten neuen Eintrag. So geht er auch nicht verloren, wenn der Button verschwindet.
      focusIndex.current = count;
      setCount(next);
      setBusy(false);
      setStatus(done ? `${next - count} weitere geladen. Alle ${GOOD_TOTAL} Meldungen sind da.` : `${next - count} weitere geladen, ${next} von ${GOOD_TOTAL}.`);
    }, 350);
  };

  // Tab-Test: Fokus wie mit Tab von Element zu Element setzen, ab dem ersten Eintrag
  const simulate = async () => {
    if (running) return;
    const box = boxRef.current;
    if (!box) return;
    setRunning(true);
    reset();
    await wait(120);
    if (!alive.current) return;
    box.querySelector<HTMLElement>('a[href]')?.focus();
    let reachedAt = 0;
    for (let i = 1; i <= SIM_TABS; i++) {
      await wait(170);
      if (!alive.current) return;
      const list = Array.from(box.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'));
      const next = list[list.indexOf(document.activeElement as HTMLElement) + 1];
      if (!next) break;
      next.focus();
      if (next.dataset.footer) {
        reachedAt = i;
        break;
      }
    }
    await wait(150);
    if (!alive.current) return;
    setSim({ reachedAt, items: countRef.current });
    setRunning(false);
    simRef.current?.focus();
  };

  const items = Array.from({ length: count }, (_, i) => i);
  const done = count >= GOOD_TOTAL;

  return (
    <DemoFrame
      title="Bis zum Impressum?"
      variant={variant}
      onVariant={setVariant}
      task={
        <>
          Unter der Liste steht „Impressum“. Drück <kbd>Tab</kbd> oder starte den Tab-Test.
        </>
      }
      note={
        good ? (
          <>Laden per Button. Danach Fokus auf dem ersten neuen Eintrag, Zahl per Statusmeldung.</>
        ) : (
          <>Am Ende lädt es von selbst nach, das Impressum rückt weg. (Hier ist nach {BAD_CAP} Schluss.)</>
        )
      }
    >
      <div ref={stageRef} className="ll-stage" data-a11y-demo={variant} role="group" aria-label={`Meldungsliste, Variante ${good ? 'gut' : 'schlecht'}`}>
        <div ref={boxRef} className="ll-box">
          <ul className="ll-news" aria-label="Meldungen" aria-busy={good ? busy : undefined}>
            {items.map((i) => (
              <li key={i}>
                <a href={`#${id}-m${i}`} data-index={i} onClick={noNav}>
                  {i + 1}. {NEWS[i % NEWS.length]}
                </a>
              </li>
            ))}
          </ul>
          {good ? (
            !done && (
              <button ref={moreRef} type="button" className="ll-btn" onClick={loadMore} aria-disabled={busy || undefined}>
                Mehr Meldungen laden
              </button>
            )
          ) : (
            <div ref={sentinelRef} className="ll-sentinel">
              {busy ? 'Lädt …' : ''}
            </div>
          )}
          <p className="ll-footer">
            <a href={`#${id}-imp`} data-footer="1" onClick={noNav}>
              Impressum
            </a>
          </p>
        </div>
        {good && (
          <p role="status" className="ll-status ll-status-small">
            {status}
          </p>
        )}
      </div>
      <div className="ll-opts">
        <div className="ll-btn-row">
          <button ref={simRef} type="button" className="ll-btn ll-btn-alt" onClick={simulate} aria-disabled={running || undefined}>
            Tab-Test: {SIM_TABS} × Tab
          </button>
          <button type="button" className="ll-btn ll-btn-ghost" onClick={reset}>
            Zurücksetzen
          </button>
        </div>
      </div>
      <Out
        rows={[
          ['activeElement', active],
          ['Einträge im DOM', String(count)],
          [
            'Tab-Test',
            running
              ? 'läuft …'
              : sim
                ? sim.reachedAt
                  ? <span className="ll-ok">Impressum nach {sim.reachedAt} × Tab erreicht</span>
                  : <span className="ll-bad">Impressum nach {SIM_TABS} × Tab nicht erreicht, {sim.items} Einträge geladen</span>
                : '–',
          ],
        ]}
      />
    </DemoFrame>
  );
}

/* ================================================================ 3. Virtuelle Liste */

const TOTAL = 1000;
const ROW = 32;
const VIEW = 5;
const OVERSCAN = 2;
const FAR = 400;

interface VTest {
  before: string;
  after: string;
  kept: boolean;
}

export function VirtualListDemo() {
  const id = useId();
  const [variant, setVariant] = useState<Variant>('bad');
  const good = variant === 'good';
  const [scrollTop, setScrollTop] = useState(0);
  const [focused, setFocused] = useState<number | null>(null);
  const [domCount, setDomCount] = useState(0);
  const [speech, setSpeech] = useState('–');
  const [findable, setFindable] = useState(false);
  const [test, setTest] = useState<VTest | null>(null);
  const [running, setRunning] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const testRef = useRef<HTMLButtonElement>(null);
  const alive = useRef(true);
  const active = useActiveElement(stageRef, `${scrollTop}|${focused}|${variant}`);

  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
    };
  }, []);

  useEffect(() => {
    setFocused(null);
    setTest(null);
    setSpeech('–');
    boxRef.current?.scrollTo({ top: 0 });
    setScrollTop(0);
  }, [variant]);

  const first = Math.floor(scrollTop / ROW);
  const start = Math.max(0, first - OVERSCAN);
  const end = Math.min(TOTAL - 1, first + VIEW + OVERSCAN);
  const indices: number[] = [];
  for (let i = start; i <= end; i++) indices.push(i);
  // Gut: Die fokussierte Zeile bleibt gerendert, auch außerhalb des Fensters
  if (good && focused !== null && (focused < start || focused > end)) {
    indices.push(focused);
    indices.sort((a, b) => a - b);
  }

  // Nach jedem Rendern aus dem echten DOM messen
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const lis = Array.from(list.querySelectorAll('li'));
    setDomCount(lis.length);
    setFindable(lis.some((li) => li.textContent?.trim() === 'Eintrag 500'));
    const a = document.activeElement;
    const li = a instanceof HTMLElement && list.contains(a) ? a.closest('li') : null;
    if (!li) return;
    const size = li.getAttribute('aria-setsize');
    const pos = li.getAttribute('aria-posinset');
    // Vereinfacht: Ohne aria-setsize zählt nur, was im DOM steht
    const text = size && pos ? `${pos} von ${size}` : `${lis.indexOf(li) + 1} von ${lis.length}`;
    setSpeech(`„${shortText(a as Element)}, Link, ${text}“`);
  });

  const onFocusIn = (e: FocusEvent<HTMLUListElement>) => {
    const i = Number((e.target as HTMLElement).dataset.index);
    if (!Number.isNaN(i)) setFocused(i);
  };
  const onFocusOut = (e: FocusEvent<HTMLUListElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(null);
  };

  const runTest = async () => {
    const box = boxRef.current;
    if (running || !box) return;
    setRunning(true);
    setTest(null);
    box.scrollTop = 0;
    await wait(80);
    const link = listRef.current?.querySelector<HTMLElement>('[data-index="2"]');
    link?.focus();
    await wait(80);
    const before = describeActive(stageRef.current);
    box.scrollTop = FAR * ROW;
    await wait(200);
    if (!alive.current) return;
    const after = describeActive(stageRef.current);
    const kept = !!link && document.activeElement === link;
    setTest({ before, after, kept });
    setRunning(false);
    testRef.current?.focus();
  };

  return (
    <DemoFrame
      title="Virtuelle Liste"
      variant={variant}
      onVariant={setVariant}
      task={
        <>
          Scroll und fokussier mit <kbd>Tab</kbd>.
        </>
      }
      note={
        good ? (
          <>Position per <code>aria-posinset</code>/<code>aria-setsize</code>, die fokussierte Zeile bleibt.</>
        ) : (
          <>Gezählt wird nur das DOM. Scrollt der Fokus weg, landet er auf <code>body</code>.</>
        )
      }
    >
      <div ref={stageRef} className="ll-stage" data-a11y-demo={variant} role="group" aria-label={`Virtuelle Liste, Variante ${good ? 'gut' : 'schlecht'}`}>
        <div ref={boxRef} className="ll-vbox" style={{ height: VIEW * ROW }} onScroll={(e) => setScrollTop(e.currentTarget.scrollTop)}>
          <ul
            ref={listRef}
            className="ll-vlist"
            aria-label="Einträge"
            style={{ height: TOTAL * ROW }}
            onFocus={onFocusIn}
            onBlur={onFocusOut}
          >
            {indices.map((i) => (
              <li
                key={i}
                style={{ top: i * ROW, height: ROW }}
                aria-setsize={good ? TOTAL : undefined}
                aria-posinset={good ? i + 1 : undefined}
                className={i === focused ? 'is-kept' : undefined}
              >
                <a href={`#${id}-v${i}`} data-index={i} onClick={noNav}>
                  Eintrag {i + 1}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="ll-opts">
        <div className="ll-btn-row">
          <button ref={testRef} type="button" className="ll-btn ll-btn-alt" onClick={runTest} aria-disabled={running || undefined}>
            Fokus-Test starten
          </button>
        </div>
      </div>
      <Out
        rows={[
          ['li im DOM', `${domCount} von ${TOTAL}${findable ? '' : ', „Eintrag 500“ fehlt (Strg+F findet ihn nicht)'}`],
          ['activeElement', active],
          ['Ausgabe (vereinfacht)', speech],
          [
            'Test',
            running ? 'läuft …' : test ? (
              <span className={test.kept ? 'll-ok' : 'll-bad'}>
                vorher {test.before}, danach {test.after}
              </span>
            ) : (
              '–'
            ),
          ],
        ]}
      />
    </DemoFrame>
  );
}
