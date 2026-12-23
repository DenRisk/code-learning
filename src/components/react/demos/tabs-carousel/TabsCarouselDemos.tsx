'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type PointerEvent } from 'react';
import { DemoKeys, KeyStage, isKeyFocus } from '@/components/playground/DemoKeys';
import { type Variant } from '@/components/playground/MiniGoodBad';
import { Facts } from '@/components/playground/MiniPlayground';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/tabs-carousel.css';

/*
 * Demos für accessibility/tabs-carousel.
 * Gemessen wird am echten DOM: tabIndex, aria-selected, aria-live, hidden, document.activeElement,
 * und performance.now(). Simuliert sind nur die Ladezeit der Tab-Inhalte und die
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
  if (!el || el === document.body) return 'body';
  if (root && !root.contains(el)) return 'außerhalb';
  const tag = el.tagName.toLowerCase();
  // Rolle, sonst der Tag. Vereinfacht: implizite Rolle nur für button und a[href]
  const implicit = tag === 'button' ? 'button' : tag === 'a' && el.hasAttribute('href') ? 'link' : '';
  return `${(el.getAttribute('role') ?? implicit) || tag} „${textOf(el)}“`;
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
  { id: 'desc', label: 'Beschreibung', text: 'Leichte Regenjacke, wasserdicht und atmungsaktiv.' },
  { id: 'size', label: 'Maße', text: 'Rückenlänge 72 cm, Gewicht 340 g. Größen S bis XXL.' },
  { id: 'care', label: 'Pflege', text: 'Bei 30 Grad waschen, an der Luft trocknen lassen.' },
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
  selected: string;
  focus: string;
}

function TabsFoot({ variant, mode, loads }: { variant: Variant; mode: Mode; loads: number }) {
  const [m, setM] = useState<TabsMeasure | null>(null);

  useEffect(() => {
    let frame = 0;
    const measure = () => {
      const root = document.getElementById('tbc-tabs-root');
      if (!root) return;
      setM({
        stops: countTabStops(root),
        selected: root.querySelector('[aria-selected="true"]')?.textContent ?? 'fehlt',
        focus: describe(document.activeElement, root),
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
    <Facts
      items={[
        { label: 'Tab-Stopps', value: m?.stops ?? '–' },
        { label: 'Inhalte geladen', value: `${loads} ×` },
        { label: <code>aria-selected=&quot;true&quot;</code>, value: m?.selected ?? '–' },
        { label: 'Fokus', value: m?.focus ?? '–' },
      ]}
    />
  );
}

const TAB_KEYS = ['Tab', 'Enter', '←', '→', 'Pos1', 'Ende'] as const;

export function TabsLab() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [mode, setMode] = useState<Mode>('auto');
  const [loads, setLoads] = useState(0);
  const stage = useRef<HTMLDivElement>(null);
  const onLoad = useCallback(() => setLoads((n) => n + 1), []);

  return (
    <div className="tbc-lab">
      <KeyStage
        title="Tabs"
        task={
          <>
            Drück <kbd>Tab</kbd> und <kbd>Enter</kbd>. Bei „Gut“ auch <kbd>←</kbd> und <kbd>→</kbd>.
          </>
        }
        variant={variant}
        onVariant={(v) => {
          setVariant(v);
          setLoads(0);
        }}
        stageRef={stage}
        controls={
          variant === 'good' && (
            <Segmented
              label="Aktivierung"
              value={mode}
              options={[
                { value: 'auto', label: 'Automatisch' },
                { value: 'manual', label: 'Von Hand' },
              ]}
              onChange={(m) => {
                setMode(m);
                setLoads(0);
              }}
            />
          )
        }
        keys={<DemoKeys stageRef={stage} keys={TAB_KEYS} />}
        bad={<BadTabs onLoad={onLoad} />}
        good={<GoodTabs mode={mode} onLoad={onLoad} />}
        badNote={
          <>
            Nur per Maus: <kbd>Enter</kbd> tut nichts. Jeder Tab ist ein Tab-Stopp, und die Auswahl ist nur zu sehen.
          </>
        }
        goodNote={
          <>
            Ein Tab-Stopp für die Leiste, einer fürs Panel.{' '}
            {mode === 'auto' ? 'Jede Pfeiltaste lädt sofort.' : (<>Erst <kbd>Enter</kbd> lädt.</>)}
          </>
        }
        onReset={() => {
          setMode('auto');
          setLoads(0);
        }}
      >
        <TabsFoot variant={variant} mode={mode} loads={loads} />
      </KeyStage>
    </div>
  );
}

/* ================================================================ 2. Carousel-Labor */

const SLIDES = [
  { id: 'kajak', title: 'Kajak', text: 'Zwei Stunden auf dem See.' },
  { id: 'klettern', title: 'Klettern', text: 'Ausrüstung zum Ausleihen.' },
  { id: 'wandern', title: 'Wandern', text: '12 Kilometer mit Picknick.' },
] as const;

const MS = { bad: 2000, good: 5000 } as const; // Zeit pro Folie in dieser Demo

interface LogEntry {
  text: string;
}

interface CarouselProps {
  variant: Variant;
  running: boolean;
  setRunning: (r: boolean) => void;
  onChange: (index: number, live: string, auto: boolean) => void;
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
    if (good && isKeyFocus(e.target)) setRunning(false);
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

function CarouselFoot({ variant, log, perSlide }: { variant: Variant; log: LogEntry | null; perSlide: number | null }) {
  const [focus, setFocus] = useState('–');
  const [live, setLive] = useState('–');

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
    <Facts
      items={[
        {
          label: 'Zeit pro Folie',
          value: perSlide === null ? '–' : `${(perSlide / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} s`,
        },
        { label: <code>aria-live</code>, value: live },
        { label: 'Fokus', value: focus },
        { label: 'Ansage, etwa', value: log?.text ?? 'noch kein Wechsel' },
      ]}
    />
  );
}

export function CarouselLab() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [running, setRunning] = useState(false);
  const [log, setLog] = useState<LogEntry | null>(null);
  const [perSlide, setPerSlide] = useState<number | null>(null);
  const lastAt = useRef<number | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  const reset = useCallback(() => {
    setRunning(false);
    setLog(null);
    setPerSlide(null);
    lastAt.current = null;
  }, []);

  const onChange = useCallback((index: number, live: string, auto: boolean) => {
    const now = performance.now();
    // Nur automatische Wechsel direkt nacheinander zählen als „Zeit pro Folie“
    if (auto && lastAt.current !== null) setPerSlide(now - lastAt.current);
    lastAt.current = auto ? now : null;
    const title = SLIDES[index].title;
    setLog({ text: live === 'off' ? 'still' : live === 'assertive' ? `„${title}“, unterbricht` : `„${title}“, wartet` });
  }, []);

  // Zeitmessung neu beginnen, wenn die Automatik startet
  useEffect(() => {
    lastAt.current = running ? performance.now() : null;
  }, [running]);

  return (
    <div className="tbc-lab">
      <KeyStage
        title="Carousel"
        task={
          <>
            Starte die Automatik, geh mit <kbd>Tab</kbd> auf den Link in der Folie und warte.
          </>
        }
        variant={variant}
        onVariant={(v) => {
          setVariant(v);
          reset();
        }}
        stageRef={stage}
        keys={
          <div className="tbc-keys">
            {variant === 'bad' && (
              // Kein Teil des Musters: Die schlechte Variante hat selbst keinen Stopp-Button
              <button type="button" className="tbc-demo-btn" onClick={() => setRunning(!running)}>
                {running ? 'Demo anhalten' : 'Demo starten'}
              </button>
            )}
            <DemoKeys stageRef={stage} keys={['Tab', 'Enter']} />
          </div>
        }
        bad={<Carousel variant="bad" running={running} setRunning={setRunning} onChange={onChange} />}
        good={<Carousel variant="good" running={running} setRunning={setRunning} onChange={onChange} />}
        badNote={
          <>
            Kein Stopp-Button, kein Halt bei Fokus. Beim Wechsel fällt der Fokus auf <code>body</code>, und jede Folie unterbricht.
          </>
        }
        goodNote={
          <>
            Fokus stoppt das Drehen, die Maus pausiert es. Beim Drehen bleibt es still.
          </>
        }
        onReset={reset}
      >
        <CarouselFoot variant={variant} log={log} perSlide={perSlide} />
      </KeyStage>
    </div>
  );
}
