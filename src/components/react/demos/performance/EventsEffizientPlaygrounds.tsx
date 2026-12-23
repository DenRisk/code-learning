'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { Facts, MiniPlayground } from '@/components/playground/MiniPlayground';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/events-effizient.css';

/*
 * Drei kleine Playgrounds für performance/events-effizient.
 * 1. Eine Bewegung, vier Handler: rohe Events gegen Debounce, Throttle und rAF-Bündelung (echte Zähler).
 * 2. Passiv oder nicht: wheel- und touchmove-Listener auf einer Scrollbox. Gezählt wird, ob preventDefault() wirkt.
 * 3. Delegation: 500 Buttons mit je einem Listener oder einem Listener am Container. Gezählt wird, welche Klicks ankommen.
 * Arbeit (30-ms-Schleife) läuft nur, wenn du sie einschaltest und in der Box scrollst.
 */

const fmt = (n: number, digits = 0) =>
  (Math.round(n * 10 ** digits) / 10 ** digits || 0).toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });

function Mini({ children }: { children: ReactNode }) {
  return <div className="evf-mini">{children}</div>;
}

/** Fester Busy-Loop: blockiert den Hauptthread für ms Millisekunden */
function busy(ms: number) {
  const end = performance.now() + ms;
  let n = 0;
  while (performance.now() < end) n++;
  return n;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Eine Bewegung, vier Handler                                                              */
/* ------------------------------------------------------------------------------------------ */

type Lane = 'raw' | 'deb' | 'thr' | 'raf';
const LANES: { id: Lane; label: string }[] = [
  { id: 'raw', label: 'Events' },
  { id: 'deb', label: 'Debounce' },
  { id: 'thr', label: 'Throttle' },
  { id: 'raf', label: 'rAF' },
];
const WINDOW_MS = 3000;
const emptyTimes = (): Record<Lane, number[]> => ({ raw: [], deb: [], thr: [], raf: [] });
const emptyCounts = (): Record<Lane, number> => ({ raw: 0, deb: 0, thr: 0, raf: 0 });

interface RateSnap {
  counts: Record<Lane, number>;
  ticks: Record<Lane, number[]>;
  coalesced: number;
  pointerEvents: number;
}

export function EventRatesPlayground() {
  const [wait, setWait] = useState(300);
  const [snap, setSnap] = useState<RateSnap | null>(null);
  const [coalescedSupported, setCoalescedSupported] = useState<boolean | null>(null);
  const padRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLSpanElement>(null);
  const times = useRef(emptyTimes());
  const counts = useRef(emptyCounts());
  const coalesced = useRef(0);
  const pointerEvents = useRef(0);
  const pos = useRef({ x: 40, y: 40 });
  const waitRef = useRef(wait);
  const debTimer = useRef(0);
  const thrTimer = useRef(0);
  const thrLast = useRef(0);
  const rafId = useRef(0);
  const renderTimer = useRef(0);
  const alive = useRef(false);

  useEffect(() => {
    waitRef.current = wait;
  }, [wait]);

  const render = useCallback(() => {
    if (!alive.current) return;
    const all = [...times.current.raw, ...times.current.deb, ...times.current.thr, ...times.current.raf];
    const end = all.length ? Math.max(...all) : 0;
    const start = end - WINDOW_MS;
    const ticks = emptyTimes();
    for (const l of LANES) {
      ticks[l.id] = times.current[l.id].filter((t) => t >= start).map((t) => ((t - start) / WINDOW_MS) * 100);
    }
    setSnap({ counts: { ...counts.current }, ticks, coalesced: coalesced.current, pointerEvents: pointerEvents.current });
  }, []);

  // Anzeige höchstens alle 50 ms neu zeichnen (die Anzeige ist nicht Teil der Messung)
  const scheduleRender = useCallback(() => {
    if (renderTimer.current) return;
    renderTimer.current = window.setTimeout(() => {
      renderTimer.current = 0;
      render();
    }, 50);
  }, [render]);

  const record = useCallback(
    (lane: Lane) => {
      const now = performance.now();
      counts.current[lane]++;
      const arr = times.current[lane];
      arr.push(now);
      while (arr.length && arr[0] < now - WINDOW_MS - 2000) arr.shift();
      scheduleRender();
    },
    [scheduleRender],
  );

  /** Ein rohes Event: zählt und ruft die drei begrenzten Varianten auf (gleiche Logik wie im Text) */
  const onRaw = useCallback(() => {
    record('raw');
    const w = waitRef.current;

    // Debounce: erst wenn w ms Ruhe war
    window.clearTimeout(debTimer.current);
    debTimer.current = window.setTimeout(() => record('deb'), w);

    // Throttle: sofort, dann höchstens alle w ms, letzter Aufruf am Ende
    const now = performance.now();
    const rest = w - (now - thrLast.current);
    window.clearTimeout(thrTimer.current);
    if (rest <= 0) {
      thrLast.current = now;
      record('thr');
    } else {
      thrTimer.current = window.setTimeout(() => {
        thrLast.current = performance.now();
        record('thr');
      }, rest);
    }

    // rAF: höchstens einmal pro Frame, dort auch den Punkt bewegen
    if (!rafId.current) {
      rafId.current = requestAnimationFrame(() => {
        rafId.current = 0;
        record('raf');
        const dot = dotRef.current;
        if (dot) dot.style.transform = `translate(${pos.current.x}px, ${pos.current.y}px)`;
      });
    }
  }, [record]);

  useEffect(() => {
    alive.current = true;
    const pad = padRef.current;
    if (!pad) return;
    setCoalescedSupported(typeof PointerEvent !== 'undefined' && 'getCoalescedEvents' in PointerEvent.prototype);
    const ac = new AbortController();
    pad.addEventListener(
      'pointermove',
      (e) => {
        const r = pad.getBoundingClientRect();
        pos.current = { x: e.clientX - r.left, y: e.clientY - r.top };
        pointerEvents.current++;
        coalesced.current += typeof e.getCoalescedEvents === 'function' ? Math.max(1, e.getCoalescedEvents().length) : 1;
        onRaw();
      },
      { signal: ac.signal },
    );
    pad.addEventListener(
      'keydown',
      (e) => {
        const step = 8;
        const d: Record<string, [number, number]> = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
        const m = d[e.key];
        if (!m) return;
        e.preventDefault(); // Pfeiltasten sollen hier nicht die Seite scrollen
        const w = pad.clientWidth;
        const h = pad.clientHeight;
        pos.current = { x: Math.min(w - 9, Math.max(9, pos.current.x + m[0])), y: Math.min(h - 9, Math.max(9, pos.current.y + m[1])) };
        onRaw();
      },
      { signal: ac.signal },
    );
    return () => {
      alive.current = false;
      ac.abort();
      window.clearTimeout(debTimer.current);
      window.clearTimeout(thrTimer.current);
      window.clearTimeout(renderTimer.current);
      renderTimer.current = 0;
      cancelAnimationFrame(rafId.current);
      rafId.current = 0;
    };
  }, [onRaw]);

  const reset = () => {
    window.clearTimeout(debTimer.current);
    window.clearTimeout(thrTimer.current);
    times.current = emptyTimes();
    counts.current = emptyCounts();
    coalesced.current = 0;
    pointerEvents.current = 0;
    thrLast.current = 0;
    setSnap(null);
  };

  const c = snap?.counts ?? emptyCounts();
  const share = (n: number) => (c.raw ? `${fmt((n / c.raw) * 100)} %` : '');

  return (
    <Mini>
      <Playground
        title="Eine Bewegung, vier Handler"
        task={<p>Maus, Finger oder Pfeiltasten auf der Fläche: Wie oft läuft jeder Handler?</p>}
        onReset={() => {
          setWait(300);
          reset();
        }}
        controls={
          <>
            <Slider label="Wartezeit" value={wait} min={50} max={1000} step={50} unit=" ms" onChange={(v) => {
              setWait(v);
              reset();
            }} />
          </>
        }
        preview={
          <>
            <div
              ref={padRef}
              className="evf-pad"
              tabIndex={0}
              role="group"
              aria-label="Bewegungsfläche: Zeiger bewegen oder Pfeiltasten drücken"
            >
              <span ref={dotRef} className="evf-pad-dot" style={{ transform: 'translate(40px, 40px)' }} />
              <span className="evf-pad-hint">Hier bewegen · Pfeiltasten</span>
            </div>
            <div className="evf-lanes" aria-label="Aufrufe der letzten 3 Sekunden">
              {LANES.map((l) => (
                <Lanerow key={l.id} lane={l.id} label={l.label} ticks={snap?.ticks[l.id] ?? []} count={c[l.id]} share={l.id === 'raw' ? '' : share(c[l.id])} />
              ))}
            </div>
            {snap && snap.pointerEvents > 0 && (
              <p className="evf-small">
                <code>getCoalescedEvents()</code>:{' '}
                {coalescedSupported ? `${snap.coalesced} Punkte in ${snap.pointerEvents} pointermove-Events` : 'nicht unterstützt'}
              </p>
            )}
          </>
        }
        result={
          c.raw === 0 ? (
            <p>Noch keine Events. Jede Bahn zeigt die letzten 3 Sekunden.</p>
          ) : (
            <p>
              Debounce {c.deb}-mal (nach {wait} ms Ruhe), Throttle {c.thr}-mal (alle {wait} ms), rAF {c.raf}-mal (pro Frame) bei {c.raw} Events.
            </p>
          )
        }
        note="Echte Zähler auf diesem Gerät, je nach Browser und Bildrate anders."
      />
    </Mini>
  );
}

function Lanerow({ lane, label, ticks, count, share }: { lane: Lane; label: string; ticks: number[]; count: number; share: string }) {
  return (
    <>
      <span>{label}</span>
      <span className="evf-lane-track" aria-hidden="true">
        {ticks.map((x, i) => (
          <span key={i} className={`evf-tick evf-tick-${lane}`} style={{ left: `${x}%` }} />
        ))}
      </span>
      <span className="evf-num">
        {count}
        {share && ` · ${share}`}
      </span>
    </>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Passiv oder nicht                                                                        */
/* ------------------------------------------------------------------------------------------ */

interface PassiveStats {
  events: number;
  prevented: number;
  ignoredPassive: number;
  notCancelable: number;
  synthetic: number;
  scrollTop: number;
}
const emptyPassive = (): PassiveStats => ({ events: 0, prevented: 0, ignoredPassive: 0, notCancelable: 0, synthetic: 0, scrollTop: 0 });

export function PassiveListenerPlayground() {
  const [passive, setPassive] = useState(true);
  const [prevent, setPrevent] = useState(true);
  const [work, setWork] = useState(false);
  const [stats, setStats] = useState<PassiveStats>(emptyPassive);
  const boxRef = useRef<HTMLDivElement>(null);
  const s = useRef(emptyPassive());
  const preventRef = useRef(prevent);
  const workRef = useRef(work);
  const renderTimer = useRef(0);

  useEffect(() => {
    preventRef.current = prevent;
    workRef.current = work;
  }, [prevent, work]);

  const reset = () => {
    s.current = emptyPassive();
    if (boxRef.current) boxRef.current.scrollTop = 0;
    setStats(emptyPassive());
  };

  // Listener neu anhängen, wenn sich passive ändert. AbortController entfernt den alten.
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const ac = new AbortController();
    const show = () => {
      if (renderTimer.current) return;
      renderTimer.current = window.setTimeout(() => {
        renderTimer.current = 0;
        s.current.scrollTop = box.scrollTop;
        setStats({ ...s.current });
      }, 80);
    };
    const onEvent = (e: Event) => {
      s.current.events++;
      if (!e.isTrusted) s.current.synthetic++;
      if (workRef.current) busy(30);
      if (preventRef.current) {
        e.preventDefault();
        if (e.defaultPrevented) s.current.prevented++;
        else if (passive) s.current.ignoredPassive++;
        else s.current.notCancelable++;
      }
      show();
    };
    box.addEventListener('wheel', onEvent, { passive, signal: ac.signal });
    box.addEventListener('touchmove', onEvent, { passive, signal: ac.signal });
    box.addEventListener('scroll', show, { signal: ac.signal });
    return () => {
      ac.abort();
      window.clearTimeout(renderTimer.current);
      renderTimer.current = 0;
    };
  }, [passive]);

  const sendTest = () => {
    boxRef.current?.dispatchEvent(new WheelEvent('wheel', { deltaY: 40, cancelable: true }));
  };

  let result: ReactNode;
  if (stats.events === 0) {
    result = <p>Scroll in der Box mit Mausrad, Touchpad oder Finger, oder sende ein Test-Event.</p>;
  } else if (!prevent) {
    result = (
      <p>
        Ohne preventDefault() scrollt die Box, ob passiv oder nicht.
        {!passive && work && ' Mit passive: false wartet sie aber jedes Mal auf die Arbeit.'}
      </p>
    );
  } else if (stats.ignoredPassive > 0 && stats.prevented === 0) {
    result = (
      <p>
        {stats.ignoredPassive}-mal ignoriert: Im passiven Listener bleibt <code>defaultPrevented</code> false. Der Browser wartet nicht.
      </p>
    );
  } else if (stats.prevented > 0) {
    result = (
      <p>
        {stats.prevented}-mal verhindert: Der Browser wartet vor jedem Scrollschritt auf den Listener
        {stats.notCancelable > 0 ? `, ${stats.notCancelable}-mal war das Event schon nicht mehr abbrechbar` : ''}.
      </p>
    );
  } else {
    result = <p>{stats.notCancelable}-mal war das Event nicht abbrechbar (cancelable ist false), z.B. weil das Scrollen schon lief.</p>;
  }

  return (
    <MiniPlayground
      title="Passiv oder nicht?"
      task="Scroll in der Box. Schalte dann passive: true aus und scroll noch einmal."
      onReset={() => {
        setPassive(true);
        setPrevent(true);
        setWork(false);
        reset();
      }}
      controls={
        <>
          <Toggle
            label="passive: true"
            checked={passive}
            onChange={(v) => {
              setPassive(v);
              reset();
            }}
          />
          <Toggle
            label="preventDefault() aufrufen"
            checked={prevent}
            onChange={(v) => {
              setPrevent(v);
              reset();
            }}
          />
          <Toggle label="30 ms Arbeit pro Event" checked={work} onChange={setWork} />
        </>
      }
      result={result}
      details={[
        {
          label: 'Zähler',
          content: (
            <>
              <Facts
                items={[
                  { label: 'Events', value: stats.synthetic > 0 ? `${stats.events} (davon ${stats.synthetic} Test)` : stats.events },
                  { label: 'preventDefault() hat gewirkt', value: `${stats.prevented} von ${stats.prevented + stats.ignoredPassive + stats.notCancelable}` },
                  { label: 'scrollTop', value: `${fmt(stats.scrollTop)} px` },
                ]}
              />
              <p>Gezählt auf diesem Gerät.</p>
            </>
          ),
        },
      ]}
    >
      <div ref={boxRef} className="evf-scroll" tabIndex={0} role="region" aria-label="Scrollbox mit wheel- und touchmove-Listener">
        <ol>
          {Array.from({ length: 24 }, (_, i) => (
            <li key={i}>Zeile {i + 1}</li>
          ))}
        </ol>
      </div>
      <div className="evf-row">
        <button type="button" className="btn btn-ghost evf-btn-s" onClick={sendTest}>
          Test-Event senden
        </button>
        <span className="evf-small">scrollt nie</span>
      </div>
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Ein Listener für alle                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'single' | 'delegated';
const BUTTONS = 500;

interface DelegStats {
  mode: Mode;
  buttons: number;
  handled: number;
  unhandled: number;
}

export function DelegationPlayground() {
  const [mode, setMode] = useState<Mode>('single');
  const [version, setVersion] = useState(0);
  const [stats, setStats] = useState<DelegStats | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const st = useRef<DelegStats | null>(null);

  useEffect(() => {
    const grid = gridRef.current;
    const wrap = wrapRef.current;
    if (!grid || !wrap) return;
    const ac = new AbortController();
    const { signal } = ac;

    const frag = document.createDocumentFragment();
    for (let i = 0; i < BUTTONS; i++) {
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.dataset.i = String(i);
      b.setAttribute('aria-label', `Button ${i + 1}`);
      frag.append(b);
    }
    grid.replaceChildren(frag);
    const s: DelegStats = { mode, buttons: BUTTONS, handled: 0, unhandled: 0 };
    st.current = s;

    const select = (btn: HTMLElement) => {
      s.handled++;
      btn.removeAttribute('data-miss');
      btn.setAttribute('data-hit', '');
    };

    if (mode === 'single') {
      grid.querySelectorAll<HTMLButtonElement>('button').forEach((b) => {
        b.addEventListener('click', () => select(b), { signal }); // eine neue Funktion pro Button
      });
    } else {
      grid.addEventListener(
        'click',
        (e) => {
          const b = (e.target as Element).closest('button[data-i]');
          if (b && grid.contains(b)) select(b as HTMLElement);
        },
        { signal },
      );
    }

    // Diagnose am äußeren Element: vorher (capture) und nachher (bubble) zählen,
    // so fällt jeder Klick auf, auf den kein Handler reagiert hat
    let before = 0;
    wrap.addEventListener('click', () => (before = s.handled), { signal, capture: true });
    wrap.addEventListener(
      'click',
      (e) => {
        const b = (e.target as Element).closest('button[data-i]');
        if (!b || !grid.contains(b)) return;
        if (s.handled === before) {
          s.unhandled++;
          b.setAttribute('data-miss', '');
        }
        setStats({ ...s });
      },
      { signal },
    );
    setStats({ ...s });
    return () => ac.abort();
  }, [mode, version]);

  const addTen = () => {
    const grid = gridRef.current;
    const s = st.current;
    if (!grid || !s) return;
    for (let k = 0; k < 10; k++) {
      const i = s.buttons + k;
      const b = document.createElement('button');
      b.type = 'button';
      b.tabIndex = -1;
      b.dataset.i = String(i);
      b.dataset.new = '';
      b.setAttribute('aria-label', `Neuer Button ${i + 1}`);
      grid.append(b);
    }
    s.buttons += 10;
    setStats({ ...s });
    showInBox(grid.lastElementChild);
  };

  /** Scrollt nur das Feld, nicht die Seite */
  const showInBox = (el: Element | null) => {
    const box = gridRef.current?.parentElement;
    if (!box || !el) return;
    const b = box.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    if (r.top < b.top) box.scrollTop -= b.top - r.top + 6;
    else if (r.bottom > b.bottom) box.scrollTop += r.bottom - b.bottom + 6;
  };

  const clickOne = (kind: 'old' | 'new') => {
    const list = gridRef.current?.querySelectorAll<HTMLButtonElement>(kind === 'new' ? 'button[data-new]' : 'button:not([data-new])');
    if (!list?.length) return;
    const b = list[Math.floor(Math.random() * list.length)];
    showInBox(b);
    b.click();
  };

  const fresh = stats && stats.mode === mode ? stats : null;
  const buttons = fresh?.buttons ?? BUTTONS;
  const added = buttons - BUTTONS;
  const listeners = mode === 'single' ? BUTTONS : 1;

  return (
    <MiniPlayground
      title="Ein Listener für alle"
      task="Füge neue Buttons hinzu und klick einen. Wiederhole das mit „Delegiert“."
      onReset={() => {
        setMode('single');
        setVersion((v) => v + 1);
      }}
      controls={
        <Segmented
          label="Listener"
          value={mode}
          options={[
            { value: 'single', label: 'Pro Button' },
            { value: 'delegated', label: 'Delegiert' },
          ]}
          onChange={setMode}
        />
      }
      result={
        fresh && fresh.unhandled > 0 ? (
          'Neue Buttons haben keinen Listener. Der Klick verpufft.'
        ) : mode === 'delegated' ? (
          <>
            Der eine Listener am Container findet per <code>closest()</code> jeden Button, auch neue.
          </>
        ) : added > 0 ? (
          'Die neuen Buttons sind da, aber ohne Listener. Klick einen an.'
        ) : (
          'Jeder Button hat seinen eigenen Listener. Wer hängt bei neuen Buttons einen an?'
        )
      }
    >
      <div ref={wrapRef}>
        <div className="evf-grid-wrap" tabIndex={0} role="region" aria-label={`${buttons} Buttons`}>
          <div ref={gridRef} className="evf-grid" />
        </div>
      </div>
      <div className="evf-row">
        <button type="button" className="btn btn-ghost evf-btn-s" onClick={addTen} aria-label="+10 neue Buttons">
          +10
        </button>
        <button type="button" className="btn btn-ghost evf-btn-s" onClick={() => clickOne('old')}>
          Alten klicken
        </button>
        <button type="button" className="btn btn-ghost evf-btn-s" onClick={() => clickOne('new')} disabled={added === 0}>
          Neuen klicken
        </button>
      </div>
      <Facts
        items={[
          { label: 'Listener', value: `${listeners} für ${buttons} Buttons` },
          { label: 'Klicks mit Handler (grün)', value: fresh?.handled ?? 0 },
          { label: 'Klicks ohne Handler (rot)', value: fresh?.unhandled ?? 0, tone: fresh && fresh.unhandled > 0 ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
