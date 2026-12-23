'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { MiniGoodBad, VariantSwitch, type Variant } from '@/components/playground/MiniGoodBad';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { kbFocus } from './kb-focus';
import '../../../../styles/demos/tastatur-fokus.css';

const noNav = (e: MouseEvent) => e.preventDefault();

/* ================================================================ 1. Fokuspfad */

/**
 * Positiver tabindex würde die Tab-Reihenfolge der ganzen Lernseite verbiegen. Deshalb setzt die
 * schlechte Variante kein echtes tabindex="1", sondern data-tab="1" und simuliert die Reihenfolge
 * nur, solange der Fokus in der Demo ist. Erstes und letztes Element bleiben gleich, so kommst du
 * mit Tab und Shift + Tab ganz normal hinein und wieder heraus.
 */
export function FocusPathDemo() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [run, setRun] = useState(0);
  return (
    <MiniPlayground
      title="Wohin springt Tab?"
      task="Drück mehrmals Tab und folge der Linie. Vergleich dann „Gut“."
      controls={<VariantSwitch value={variant} onChange={setVariant} name="kb-path-variant" />}
      result={
        variant === 'bad' ? (
          <>
            Positive <code>tabindex</code>-Werte ziehen zwei Felder vor. „Merken“ ist ein <code>&lt;div&gt;</code> und fehlt ganz.
          </>
        ) : (
          <>
            Ohne <code>tabindex</code> folgt der Fokus dem HTML, also von oben nach unten. „Merken“ ist ein echter Button.
          </>
        )
      }
      onReset={() => {
        setVariant('bad');
        setRun((r) => r + 1);
      }}
    >
      <PathPage key={`${variant}-${run}`} variant={variant} />
    </MiniPlayground>
  );
}

/** Tab-Reihenfolge im Container. Simuliert positive Werte aus data-tab wie echte tabindex-Werte. */
function tabOrder(container: HTMLElement): HTMLElement[] {
  const els = [...container.querySelectorAll<HTMLElement>('a[href], button, input')].filter((el) => el.tabIndex >= 0);
  const weight = (el: HTMLElement) => Number(el.dataset.tab ?? 0);
  const positive = els.filter((el) => weight(el) > 0).sort((a, b) => weight(a) - weight(b));
  return [...positive, ...els.filter((el) => weight(el) === 0)];
}

interface Point {
  x: number;
  y: number;
}

function PathPage({ variant }: { variant: Variant }) {
  const bad = variant === 'bad';
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const last = useRef(-1);
  const [saved, setSaved] = useState(false);
  const [names, setNames] = useState<string[]>([]);
  const [points, setPoints] = useState<Point[]>([]);
  const [fakes, setFakes] = useState<Point[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [current, setCurrent] = useState(-1);

  const measure = useCallback(() => {
    const c = wrap.current;
    if (!c) return;
    const box = c.getBoundingClientRect();
    // Punkt an der linken Kante, vertikal mittig
    const at = (el: Element): Point => {
      const r = el.getBoundingClientRect();
      return { x: r.left - box.left + 4, y: r.top - box.top + r.height / 2 };
    };
    const order = tabOrder(c);
    setNames(order.map((el) => el.dataset.name ?? ''));
    setPoints(order.map(at));
    setFakes([...c.querySelectorAll('[data-kb-fake]')].map(at));
    setSize({ w: box.width, h: box.height });
  }, []);

  useLayoutEffect(() => {
    measure();
    const c = wrap.current;
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    return () => ro.disconnect();
  }, [measure]);

  // Welcher Punkt ist gerade fokussiert?
  useEffect(() => {
    const c = wrap.current;
    if (!c) return;
    const update = () => {
      const i = tabOrder(c).indexOf(document.activeElement as HTMLElement);
      if (i >= 0) last.current = i;
      setCurrent(i);
    };
    const later = () => window.setTimeout(update, 0);
    c.addEventListener('focusin', update);
    c.addEventListener('focusout', later);
    return () => {
      c.removeEventListener('focusin', update);
      c.removeEventListener('focusout', later);
    };
  }, []);

  // Nur in der schlechten Variante: Tab folgt den simulierten tabindex-Werten.
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (!bad || e.key !== 'Tab' || e.altKey || e.ctrlKey || e.metaKey || !wrap.current) return;
    const order = tabOrder(wrap.current);
    const i = order.indexOf(document.activeElement as HTMLElement);
    if (i === -1) return;
    const next = e.shiftKey ? i - 1 : i + 1;
    // Am Rand: Browser übernimmt, du verlässt die Demo ganz normal
    if (next < 0 || next >= order.length) return;
    e.preventDefault();
    order[next].focus();
  };

  // Taste zum Antippen: setzt den echten Fokus auf den nächsten Tab-Stopp, am Ende wieder auf den ersten
  const tab = () => {
    if (!wrap.current) return;
    const order = tabOrder(wrap.current);
    kbFocus(order[(last.current + 1) % order.length]);
  };

  return (
    <>
      <div className="mgb-stage" data-variant={variant} data-a11y-demo={variant} role="group" aria-label={`Demo, Variante ${bad ? 'schlecht' : 'gut'}`}>
        <div ref={wrap} className="kb-form-page" onKeyDown={onKeyDown}>
          <div className="kb-row">
            <a href="#" onClick={noNav} data-name="Start" data-tab={bad ? 1 : undefined}>
              Start
              {bad && <TabBadge n={1} />}
            </a>
            <a href="#" onClick={noNav} data-name="Rucksäcke">
              Rucksäcke
            </a>
          </div>
          <div className="kb-row kb-row--card">
            <span>Trinkflasche 1 L</span>
            {bad ? (
              <div className="kb-btn" data-kb-fake onClick={() => setSaved((s) => !s)}>
                {saved ? 'Gemerkt' : 'Merken'}
              </div>
            ) : (
              <button type="button" className="kb-btn" data-name="Merken" aria-pressed={saved} onClick={() => setSaved((s) => !s)}>
                Merken
              </button>
            )}
          </div>
          <div className="kb-fields">
            <div className="kb-field">
              <label htmlFor={`${id}-name`}>Name</label>
              <input id={`${id}-name`} type="text" autoComplete="off" data-name="Name" data-tab={bad ? 3 : undefined} />
              {bad && <TabBadge n={3} />}
            </div>
            <div className="kb-field">
              <label htmlFor={`${id}-mail`}>E-Mail</label>
              <input id={`${id}-mail`} type="email" autoComplete="off" data-name="E-Mail" data-tab={bad ? 2 : undefined} />
              {bad && <TabBadge n={2} />}
            </div>
          </div>
          <button type="button" className="kb-submit" data-name="Senden">
            Senden
          </button>
          {size.w > 0 && <FocusPath points={points} fakes={fakes} current={current} w={size.w} h={size.h} />}
        </div>
      </div>
      <div className="mgb-inspect">
        <div className="mgb-keys" role="group" aria-label="Tasten für die Demo">
          <button type="button" className="mgb-key" onMouseDown={(e) => e.preventDefault()} onClick={tab}>
            Tab
          </button>
        </div>
        <div className="mgb-box">
          <p className="mgb-box-title">Tab-Reihenfolge</p>
          <ol className="kb-order">
            {names.map((n, i) => (
              <li key={n} data-current={i === current || undefined}>
                {i + 1} {n}
              </li>
            ))}
            {bad && <li className="kb-order-no">✗ Merken</li>}
          </ol>
        </div>
      </div>
    </>
  );
}

function TabBadge({ n }: { n: number }) {
  return (
    <span className="kb-tabbadge" aria-hidden="true">
      tabindex={n}
    </span>
  );
}

function FocusPath({ points, fakes, current, w, h }: { points: Point[]; fakes: Point[]; current: number; w: number; h: number }) {
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return (
    <svg className="kb-path" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {points.length > 1 && <path className="kb-path-line" d={d} pathLength={1} />}
      {points.map((p, i) => (
        <g key={i} className={`kb-path-dot ${i === current ? 'is-current' : ''}`} style={{ ['--i' as string]: i }}>
          <circle cx={p.x} cy={p.y} r={i === current ? 12 : 9} />
          <text x={p.x} y={p.y + 4} textAnchor="middle">
            {i + 1}
          </text>
        </g>
      ))}
      {fakes.map((p, i) => (
        <g key={`f${i}`} className="kb-path-fake">
          <circle cx={p.x} cy={p.y} r={9} />
          <path d={`M${p.x - 3.5} ${p.y - 3.5} l7 7 m0 -7 l-7 7`} />
        </g>
      ))}
    </svg>
  );
}

/* ================================================================ 2. Fokus sichtbar */

export function FocusRingDemo() {
  return (
    <MiniGoodBad
      title="Siehst du, wo du bist?"
      task="Drück ein paar Mal Tab und schau nur auf die weiße Fläche. Wechsle dann zu „Gut“."
      bad={<ShopPage links={['Start', 'Rucksäcke', 'Kontakt']} ring={false} />}
      good={<ShopPage links={['Start', 'Rucksäcke', 'Kontakt']} />}
      badNote={
        <>
          <code>outline: none</code> versteckt den Fokus. Er wandert trotzdem weiter, nur das dunkle Feld verrät ihn noch.
        </>
      }
      goodNote={
        <>
          Ein deutlicher Rahmen per <code>:focus-visible</code> zeigt jederzeit, wo du bist.
        </>
      }
    />
  );
}

/* ================================================================ 3. Skip-Link */

const MENU = ['Start', 'Rucksäcke', 'Zelte', 'Schuhe', 'Kontakt'];

export function SkipLinkDemo() {
  return (
    <MiniGoodBad
      title="Der Weg zum Inhalt"
      task="Geh mit Tab bis zum Knopf „Merken“ und zähl mit. Bei „Gut“ drückst du nach dem ersten Tab auf Enter."
      bad={<ShopPage links={MENU} />}
      good={<ShopPage links={MENU} skip />}
      badNote="Vor dem Inhalt liegen fünf Menülinks. Erst der sechste Tab erreicht „Merken“, und das auf jeder Seite neu."
      goodNote="Der erste Tab zeigt den Skip-Link. Enter springt zur Überschrift, der nächste Tab ist schon bei „Merken“."
    />
  );
}

/** Mini-Seite mit Menü und einem Produkt. Die Links bleiben auf der Seite und markieren nur den aktiven Eintrag. */
function ShopPage({ links, ring = true, skip = false }: { links: string[]; ring?: boolean; skip?: boolean }) {
  const id = useId();
  const [page, setPage] = useState('Start');
  const [saved, setSaved] = useState(false);
  return (
    <div className={`kb-page ${ring ? '' : 'kb-noring'}`}>
      {skip && (
        <a
          className="kb-skip"
          href={`#${id}-main`}
          onClick={(e) => {
            e.preventDefault();
            document.getElementById(`${id}-main`)?.focus({ preventScroll: true });
          }}
        >
          Zum Inhalt springen
        </a>
      )}
      <ul className="kb-nav">
        {links.map((t) => (
          <li key={t}>
            <a
              href="#"
              aria-current={t === page ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                setPage(t);
              }}
            >
              {t}
            </a>
          </li>
        ))}
      </ul>
      {/* Ziel des Skip-Links: per Skript fokussierbar */}
      <h4 id={`${id}-main`} className="kb-h" tabIndex={skip ? -1 : undefined}>
        Neu im Shop
      </h4>
      <div className="kb-row kb-row--card">
        <span>Trinkflasche 1 L</span>
        <button type="button" className="kb-btn" aria-pressed={saved} onClick={() => setSaved((s) => !s)}>
          Merken
        </button>
      </div>
    </div>
  );
}
