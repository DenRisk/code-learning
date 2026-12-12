'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/tabs-carousel.css';

/*
 * Demos für accessibility/tabs-carousel.
 * Gemessen wird am echten DOM: tabIndex, aria-selected, aria-live, hidden, document.activeElement,
 * performance.now() und matchMedia. Simuliert sind nur die Ladezeit der Tab-Inhalte und die
 * Screenreader-Ansagen (vereinfachte Ausgabe).
 * Kein Fokus wird festgehalten: Tab und Shift + Tab führen immer aus den Demos hinaus.
 * Tastatur-Handler hängen nur an der Demo selbst, nie an document.
 */

/* ================================================================ Hilfen */

function textOf(el: Element): string {
  const raw = el.getAttribute('aria-label') ?? el.textContent ?? '';
  const t = raw.replace(/\s+/g, ' ').trim();
  return t.length > 26 ? `${t.slice(0, 24)}…` : t;
}

/** Kurze Beschreibung des fokussierten Elements für die Messwerte */
function describe(el: Element | null, root: Element | null): string {
  if (!el || el === document.body) return 'body (Fokus verloren oder außerhalb)';
  if (root && !root.contains(el)) return 'außerhalb der Demo';
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  // Vereinfacht: implizite Rolle nur für button und a[href]
  const implicit = tag === 'button' ? 'button' : tag === 'a' && el.hasAttribute('href') ? 'link' : '';
  const r = role ? `role="${role}"` : implicit ? `(${implicit})` : '(keine Rolle)';
  return `${tag} ${r} „${textOf(el)}“`;
}

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

/** Zählt, wie oft Tab innerhalb von root anhält (sichtbar, nicht deaktiviert, tabIndex ≥ 0) */
function countTabStops(root: Element): number {
  return [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && !el.closest('[hidden]'),
  ).length;
}

/* ================================================================ 1. Tabs-Labor */

const TABS = [
  { id: 'desc', label: 'Beschreibung', text: 'Leichte Regenjacke, wasserdicht und atmungsaktiv. Passt gefaltet in die Jackentasche.' },
  { id: 'size', label: 'Maße', text: 'Rückenlänge 72 cm, Gewicht 340 g. Erhältlich in den Größen S bis XXL.' },
  { id: 'care', label: 'Pflege', text: 'Bei 30 Grad waschen, nicht in den Trockner. Danach an der Luft trocknen lassen.' },
] as const;

type Mode = 'auto' | 'manual';
const LOAD_MS = 600; // simulierte Ladezeit pro Aktivierung

/** Simuliert: Jede Aktivierung lädt den Inhalt neu und zählt mit */
function useLoader(onLoad: () => void) {
  const [loading, setLoading] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const load = useCallback(() => {
    onLoad();
    setLoading(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setLoading(false), LOAD_MS);
  }, [onLoad]);
  return { loading, load };
}

function PanelBody({ text, loading }: { text: string; loading: boolean }) {
  return loading ? <p className="tbc-loading">Lädt … (simuliert)</p> : <p>{text}</p>;
}

/** Schlecht: divs mit Klick, jeder Tab ein Tab-Stopp, keine Rollen, Enter tut nichts */
function BadTabs({ onLoad }: { onLoad: () => void }) {
  const [sel, setSel] = useState(0);
  const { loading, load } = useLoader(onLoad);
  return (
    <div className="tbc-tabs" id="tbc-tabs-root">
      <div className="tbc-tablist">
        {TABS.map((t, i) => (
          <div
            key={t.id}
            className="tbc-tab"
            data-tab={t.label}
            data-active={i === sel || undefined}
            tabIndex={0}
            onClick={() => {
              setSel(i);
              load();
            }}
          >
            {t.label}
          </div>
        ))}
      </div>
      <div className="tbc-panel" data-panel={TABS[sel].label}>
        <PanelBody text={TABS[sel].text} loading={loading} />
      </div>
    </div>
  );
}

/** Gut: APG-Tabs mit Roving Tabindex, automatischer oder manueller Aktivierung */
function GoodTabs({ mode, onLoad }: { mode: Mode; onLoad: () => void }) {
  const [sel, setSel] = useState(0);
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const { loading, load } = useLoader(onLoad);

  const select = (i: number) => {
    if (i === sel) return;
    setSel(i);
    load();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const last = TABS.length - 1;
    const current = refs.current.indexOf(document.activeElement as HTMLButtonElement);
    if (current === -1) return;
    let next: number;
    if (e.key === 'ArrowRight') next = current === last ? 0 : current + 1;
    else if (e.key === 'ArrowLeft') next = current === 0 ? last : current - 1;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = last;
    else return;
    e.preventDefault();
    refs.current[next]?.focus();
    // Automatisch: Auswahl folgt dem Fokus. Von Hand: erst Enter oder Leertaste (Klick am Button)
    if (mode === 'auto') select(next);
  };

  return (
    <div className="tbc-tabs" id="tbc-tabs-root">
      <div className="tbc-tablist" role="tablist" aria-label="Produktinfos" onKeyDown={onKeyDown}>
        {TABS.map((t, i) => (
          <button
            key={t.id}
            ref={(el) => {
              refs.current[i] = el;
            }}
            type="button"
            role="tab"
            id={`tbc-tab-${t.id}`}
            className="tbc-tab"
            data-tab={t.label}
            aria-selected={i === sel}
            aria-controls={`tbc-panel-${t.id}`}
            tabIndex={i === sel ? 0 : -1}
            onClick={() => select(i)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {TABS.map((t, i) => (
        <div
          key={t.id}
          role="tabpanel"
          id={`tbc-panel-${t.id}`}
          className="tbc-panel"
          data-panel={t.label}
          aria-labelledby={`tbc-tab-${t.id}`}
          tabIndex={0}
          hidden={i !== sel}
        >
          <PanelBody text={t.text} loading={loading && i === sel} />
        </div>
      ))}
    </div>
  );
}

interface TabsMeasure {
  stops: number;
  tabs: { label: string; selected: string }[];
  focus: string;
  panel: string;
}

function TabsFoot({ variant, mode, setMode, loads, resetLoads }: { variant: Variant; mode: Mode; setMode: (m: Mode) => void; loads: number; resetLoads: () => void }) {
  const [m, setM] = useState<TabsMeasure | null>(null);

  useEffect(() => {
    resetLoads();
  }, [variant, mode, resetLoads]);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const root = document.getElementById('tbc-tabs-root');
      if (!root) return;
      const panels = [...root.querySelectorAll<HTMLElement>('[data-panel]')].filter((p) => !p.hidden);
      setM({
        stops: countTabStops(root),
        tabs: [...root.querySelectorAll('[data-tab]')].map((t) => ({
          label: t.getAttribute('data-tab') ?? '',
          selected: t.getAttribute('aria-selected') ?? 'fehlt',
        })),
        focus: describe(document.activeElement, root),
        panel: panels.map((p) => p.dataset.panel).join(', ') || 'keins',
      });
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();
    const mo = new MutationObserver(later);
    const root = document.getElementById('tbc-tabs-root')?.parentElement;
    if (root) mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-selected', 'hidden', 'tabindex', 'data-active'] });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [variant, mode]);

  return (
    <div className="tbc-foot">
      {variant === 'good' && (
        <div className="tbc-foot-mode">
          <Segmented
            label="Aktivierung"
            value={mode}
            options={[
              { value: 'auto', label: 'Automatisch' },
              { value: 'manual', label: 'Von Hand' },
            ]}
            onChange={setMode}
          />
        </div>
      )}
      <dl className="tbc-dl tbc-dl--3">
        <div>
          <dt>Tab-Stopps</dt>
          <dd className="tbc-big">{m?.stops ?? '–'}</dd>
        </div>
        <div>
          <dt>Geladen</dt>
          <dd className="tbc-big">{loads}</dd>
        </div>
        <div>
          <dt>Panel</dt>
          <dd>{m?.panel ?? '–'}</dd>
        </div>
        <div className="tbc-wide">
          <dt>aria-selected</dt>
          <dd>
            <ul className="tbc-chips">
              {m?.tabs.map((t) => (
                <li key={t.label} data-on={t.selected === 'true' || undefined}>
                  {t.label}: {t.selected}
                </li>
              ))}
            </ul>
          </dd>
        </div>
        <div className="tbc-wide">
          <dt>Fokus</dt>
          <dd className="tbc-mono">{m?.focus ?? '–'}</dd>
        </div>
      </dl>
    </div>
  );
}

export function TabsLab() {
  const [mode, setMode] = useState<Mode>('auto');
  const [loads, setLoads] = useState(0);
  const onLoad = useCallback(() => setLoads((n) => n + 1), []);
  const resetLoads = useCallback(() => setLoads(0), []);

  return (
    <div className="tbc-lab">
      <GoodBadStage
        title="Tabs"
        inspector="none"
        task={
          <p>
            <kbd>Tab</kbd> hinein, <kbd>Enter</kbd>. Bei „Gut“ auch <kbd>←</kbd> <kbd>→</kbd> <kbd>Pos1</kbd> <kbd>Ende</kbd>.
          </p>
        }
        bad={<BadTabs onLoad={onLoad} />}
        good={<GoodTabs mode={mode} onLoad={onLoad} />}
        badNote={
          <>
            Nur per Maus: <kbd>Enter</kbd> tut nichts, jeder Tab ist ein Tab-Stopp. Ohne Rollen und <code>aria-selected</code> fehlt die Auswahl.
          </>
        }
        goodNote={
          <>
            Ein Tab-Stopp für die Leiste, einer fürs Panel. Automatisch lädt jede Pfeiltaste, von Hand erst <kbd>Enter</kbd>.
          </>
        }
        footer={(v) => <TabsFoot variant={v} mode={mode} setMode={setMode} loads={loads} resetLoads={resetLoads} />}
      />
    </div>
  );
}

/* ================================================================ 2. Carousel-Labor */

const SLIDES = [
  { id: 'kajak', title: 'Kajak am Morgen', text: 'Zwei Stunden auf dem See.' },
  { id: 'klettern', title: 'Klettern für Einsteiger', text: 'Ausrüstung zum Ausleihen.' },
  { id: 'wandern', title: 'Herbstwanderung', text: '12 Kilometer mit Picknick.' },
] as const;

const MS = { bad: 2000, good: 5000 } as const; // Zeit pro Folie in dieser Demo

interface LogEntry {
  id: number;
  live: string;
  text: string;
}

interface CarouselProps {
  variant: Variant;
  running: boolean;
  setRunning: (r: boolean) => void;
  onChange: (index: number, live: string, auto: boolean) => void;
}

function useReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduce(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);
  return reduce;
}

function Carousel({ variant, running, setRunning, onChange }: CarouselProps) {
  const good = variant === 'good';
  const [index, setIndex] = useState(0);
  const [hover, setHover] = useState(false);
  const liveRef = useRef<HTMLDivElement>(null);
  const lastAuto = useRef(false);
  const prevIndex = useRef(index);

  // Gut: Maus über dem Carousel pausiert. Schlecht: läuft immer weiter.
  const rotating = running && !(good && hover);
  // Gut: aus, solange die Automatik eingeschaltet ist, sonst höflich. Schlecht: immer assertive.
  const live = good ? (running ? 'off' : 'polite') : 'assertive';

  useEffect(() => {
    if (!rotating) return;
    const t = window.setTimeout(() => {
      lastAuto.current = true;
      setIndex((i) => (i + 1) % SLIDES.length);
    }, MS[variant]);
    return () => window.clearTimeout(t);
  }, [rotating, index, variant]);

  // Nach jedem Wechsel: aria-live so lesen, wie es jetzt im DOM steht
  useEffect(() => {
    if (prevIndex.current === index) return; // auch bei doppeltem Effekt im Dev-Modus nichts melden
    prevIndex.current = index;
    onChange(index, liveRef.current?.getAttribute('aria-live') ?? 'fehlt', lastAuto.current);
    lastAuto.current = false;
  }, [index, onChange]);

  const go = (delta: number) => setIndex((i) => (i + delta + SLIDES.length) % SLIDES.length);

  // Gut: Tastaturfokus im Carousel stoppt die Automatik, bis man sie selbst wieder startet
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if (good && (e.target as HTMLElement).matches(':focus-visible')) setRunning(false);
  };
  const onPointer = (e: PointerEvent<HTMLElement>, on: boolean) => {
    if (e.pointerType === 'mouse') setHover(on);
  };
  const noJump = (e: MouseEvent<HTMLAnchorElement>) => e.preventDefault();

  if (!good) {
    const s = SLIDES[index];
    return (
      <div className="tbc-car" id="tbc-car-root">
        <div className="tbc-car-row">
          <button type="button" className="tbc-arrow" onClick={() => go(-1)}>
            <span aria-hidden="true">‹</span>
          </button>
          <div ref={liveRef} className="tbc-slides" aria-live="assertive">
            {/* Nur die aktuelle Folie steht im DOM: Beim Wechsel verschwindet der fokussierte Link */}
            <div key={s.id} className="tbc-slide">
              <p className="tbc-slide-title">{s.title}</p>
              <p className="tbc-slide-text">{s.text}</p>
              <a href={`#tbc-slide-${s.id}`} onClick={noJump}>
                Mehr erfahren
              </a>
            </div>
          </div>
          <button type="button" className="tbc-arrow" onClick={() => go(1)}>
            <span aria-hidden="true">›</span>
          </button>
        </div>
        <p className="tbc-dots" aria-hidden="true">
          {SLIDES.map((x, i) => (
            <span key={x.id} data-on={i === index || undefined} />
          ))}
        </p>
      </div>
    );
  }

  return (
    <section
      className="tbc-car"
      id="tbc-car-root"
      aria-roledescription="Karussell"
      aria-label="Kursangebote"
      onFocus={onFocus}
      onPointerEnter={(e) => onPointer(e, true)}
      onPointerLeave={(e) => onPointer(e, false)}
    >
      {/* Rotation-Button zuerst. Nur der Text wechselt, das Element bleibt (Fokus bleibt erhalten) */}
      <div className="tbc-car-controls">
        <button type="button" className="tbc-rot" onClick={() => setRunning(!running)}>
          {running ? 'Automatik stoppen' : 'Automatik starten'}
        </button>
        <button type="button" className="tbc-arrow" aria-label="Vorherige Folie" aria-controls="tbc-car-slides" onClick={() => go(-1)}>
          <span aria-hidden="true">‹</span>
        </button>
        <button type="button" className="tbc-arrow" aria-label="Nächste Folie" aria-controls="tbc-car-slides" onClick={() => go(1)}>
          <span aria-hidden="true">›</span>
        </button>
      </div>
      <div ref={liveRef} id="tbc-car-slides" className="tbc-slides" aria-live={live} aria-atomic="false">
        {SLIDES.map((s, i) => (
          <div
            key={s.id}
            className="tbc-slide"
            role="group"
            aria-roledescription="Folie"
            aria-labelledby={`tbc-slide-title-${s.id}`}
            hidden={i !== index}
          >
            <p className="tbc-slide-title" id={`tbc-slide-title-${s.id}`}>
              {s.title}
            </p>
            <p className="tbc-slide-text">{s.text}</p>
            <a href={`#tbc-slide-title-${s.id}`} onClick={noJump}>
              Mehr zu „{s.title}“
            </a>
          </div>
        ))}
      </div>
      <p className="tbc-dots" aria-hidden="true">
        {SLIDES.map((x, i) => (
          <span key={x.id} data-on={i === index || undefined} />
        ))}
      </p>
    </section>
  );
}

function CarouselFoot({
  variant,
  running,
  setRunning,
  reset,
  log,
  perSlide,
}: {
  variant: Variant;
  running: boolean;
  setRunning: (r: boolean) => void;
  reset: () => void;
  log: LogEntry[];
  perSlide: number | null;
}) {
  const reduce = useReducedMotion();
  const [focus, setFocus] = useState('–');
  const [live, setLive] = useState('–');

  useEffect(() => {
    reset();
  }, [variant, reset]);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const root = document.getElementById('tbc-car-root');
      setFocus(describe(document.activeElement, root));
      setLive(root?.querySelector('.tbc-slides')?.getAttribute('aria-live') ?? '–');
    };
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    later();
    // Auch nach jedem Wechsel messen: Verschwindet der fokussierte Link, gibt es kein focusout
    const id = window.setInterval(later, 250);
    document.addEventListener('focusin', later);
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(id);
      document.removeEventListener('focusin', later);
    };
  }, [variant]);

  return (
    <div className="tbc-foot">
      <div className="tbc-foot-row">
        <button type="button" className="tbc-demo-btn" onClick={() => setRunning(!running)}>
          {running ? 'Demo anhalten' : 'Demo starten'}
        </button>
        <span className="tbc-foot-hint">
          Weniger Bewegung: <strong>{reduce ? 'an' : 'aus'}</strong>
        </span>
      </div>
      <dl className="tbc-dl">
        <div>
          <dt>Zeit pro Folie</dt>
          <dd className="tbc-big">{perSlide === null ? '–' : `${(perSlide / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s`}</dd>
        </div>
        <div>
          <dt>aria-live</dt>
          <dd className="tbc-big tbc-mono">{live}</dd>
        </div>
        <div className="tbc-wide">
          <dt>Fokus</dt>
          <dd className="tbc-mono">{focus}</dd>
        </div>
      </dl>
      <p className="tbc-log-title">Ansagen (vereinfachte Ausgabe)</p>
      {log.length === 0 ? (
        <p className="tbc-foot-hint">Noch kein Wechsel.</p>
      ) : (
        <ol className="tbc-log">
          {log.map((l) => (
            <li key={l.id} data-live={l.live}>
              <span className="tbc-mono">{l.live}</span> {l.text}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

export function CarouselLab() {
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [perSlide, setPerSlide] = useState<number | null>(null);
  const lastAt = useRef<number | null>(null);
  const counter = useRef(0);

  const reset = useCallback(() => {
    setRunning(false);
    setLog([]);
    setPerSlide(null);
    lastAt.current = null;
  }, []);

  const onChange = useCallback((index: number, live: string, auto: boolean) => {
    const now = performance.now();
    // Nur automatische Wechsel direkt nacheinander zählen als „Zeit pro Folie“
    if (auto && lastAt.current !== null) setPerSlide(now - lastAt.current);
    lastAt.current = auto ? now : null;
    const title = SLIDES[index].title;
    const text =
      live === 'off'
        ? 'still, keine Ansage'
        : live === 'assertive'
          ? `„${title}“ (unterbricht)`
          : `„${title}“ (wartet)`;
    setLog((l) => [...l.slice(-1), { id: ++counter.current, live, text }]);
  }, []);

  // Zeitmessung neu beginnen, wenn die Automatik startet
  useEffect(() => {
    lastAt.current = running ? performance.now() : null;
  }, [running]);

  return (
    <div className="tbc-lab">
      <GoodBadStage
        title="Carousel"
        inspector="none"
        task={
          <p>
            Demo starten, dann mit <kbd>Tab</kbd> ins Carousel und warten.
          </p>
        }
        bad={<Carousel variant="bad" running={running} setRunning={setRunning} onChange={onChange} />}
        good={<Carousel variant="good" running={running} setRunning={setRunning} onChange={onChange} />}
        badNote={
          <>
            Kein Stopp-Button, kein Halt bei Fokus. <code>assertive</code> unterbricht ständig, der Fokus fällt auf <code>body</code>. Pfeile ohne Namen.
          </>
        }
        goodNote={
          <>
            Stopp-Button zuerst, Fokus stoppt, Maus pausiert. Beim Drehen <code>aria-live=&quot;off&quot;</code>, sonst <code>polite</code>.
          </>
        }
        footer={(v) => <CarouselFoot variant={v} running={running} setRunning={setRunning} reset={reset} log={log} perSlide={perSlide} />}
      />
    </div>
  );
}
