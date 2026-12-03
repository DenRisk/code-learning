'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import '../../../../styles/demos/tastatur-fokus.css';

/**
 * Lektion 3: Tastatur-Spielplatz. Dieselbe Mini-Seite schlecht und gut gebaut.
 * Ein eingeblendeter Fokuspfad zeichnet die Tab-Reihenfolge nach.
 *
 * Positiver tabindex würde die Tab-Reihenfolge der ganzen Lernseite verbiegen. Deshalb setzt die
 * schlechte Variante kein echtes tabindex="1", sondern data-tab="1" und simuliert die Reihenfolge
 * nur, solange der Fokus in der Demo ist. Erstes und letztes Element bleiben gleich, so kommst du
 * mit Tab und Shift + Tab ganz normal hinein und wieder heraus.
 */
export default function FocusPathPlayground() {
  const [showPath, setShowPath] = useState(false);
  const id = useId();
  return (
    <GoodBadStage
      title="Tastatur-Spielplatz mit Fokuspfad"
      inspector="announce"
      task={
        <>
          <p>
            Klick in die weiße Fläche über der Mini-Seite und drück mehrmals <kbd>Tab</kbd>. Siehst du, wo du gerade bist?
            Schalte danach den Fokuspfad ein. Er zeigt die Tab-Reihenfolge als nummerierte Punkte.
          </p>
          <label className="kb-toggle" htmlFor={`${id}-path`}>
            <input id={`${id}-path`} type="checkbox" checked={showPath} onChange={(e) => setShowPath(e.target.checked)} />
            <span className="kb-toggle-track" aria-hidden="true" />
            <span className="kb-toggle-text">Fokuspfad einblenden</span>
          </label>
        </>
      }
      bad={<Playground variant="bad" showPath={showPath} />}
      good={<Playground variant="good" showPath={showPath} />}
      badNote={
        <>
          <code>outline: none</code> versteckt den Fokus. Die „Merken“-Knöpfe sind <code>&lt;div&gt;</code>s und kein
          Tab-Stopp. Und positive <code>tabindex</code>-Werte reißen „E-Mail“ und „Name“ nach vorn: Der Fokus springt
          von oben nach unten und wieder zurück. Einen Skip-Link gibt es nicht.
        </>
      }
      goodNote={
        <>
          Der erste <kbd>Tab</kbd> zeigt den Skip-Link „Zum Inhalt springen“. Danach folgt der Fokus der Lesereihenfolge,
          weil die DOM-Reihenfolge stimmt. Ein deutlicher Fokusrahmen per <code>:focus-visible</code> zeigt jederzeit,
          wo du bist.
        </>
      }
    />
  );
}

/* ---------------------------------------------------------------- Mini-Seite */

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]';

/** Tab-Reihenfolge im Container. Simuliert positive Werte aus data-tab wie echte tabindex-Werte. */
function tabOrder(container: HTMLElement): HTMLElement[] {
  const els = [...container.querySelectorAll<HTMLElement>(TABBABLE)].filter((el) => el.tabIndex >= 0);
  const weight = (el: HTMLElement) => Number(el.dataset.tab ?? 0);
  const positive = els.filter((el) => weight(el) > 0).sort((a, b) => weight(a) - weight(b));
  return [...positive, ...els.filter((el) => weight(el) === 0)];
}

interface Point {
  x: number;
  y: number;
}

function Playground({ variant, showPath }: { variant: Variant; showPath: boolean }) {
  const bad = variant === 'bad';
  const id = useId();
  const wrap = useRef<HTMLDivElement>(null);
  const [saved, setSaved] = useState<Record<string, boolean>>({});
  const [points, setPoints] = useState<Point[]>([]);
  const [fakes, setFakes] = useState<Point[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [current, setCurrent] = useState(-1);

  const measure = useCallback(() => {
    const c = wrap.current;
    if (!c) return;
    const box = c.getBoundingClientRect();
    const at = (el: Element): Point => {
      const r = el.getBoundingClientRect();
      // Punkt an der linken Kante, vertikal mittig. Versteckter Skip-Link: oben am Rand
      return { x: Math.max(12, r.left - box.left), y: Math.min(box.height - 12, Math.max(12, r.top - box.top + r.height / 2)) };
    };
    setPoints(tabOrder(c).map(at));
    setFakes([...c.querySelectorAll('[data-kb-fake]')].map(at));
    setSize({ w: box.width, h: box.height });
  }, []);

  useLayoutEffect(() => {
    if (!showPath) return;
    measure();
    const c = wrap.current;
    if (!c) return;
    const ro = new ResizeObserver(measure);
    ro.observe(c);
    return () => ro.disconnect();
  }, [showPath, measure, variant]);

  // Welcher Punkt ist gerade fokussiert?
  useEffect(() => {
    const c = wrap.current;
    if (!c) return;
    const update = () => setCurrent(tabOrder(c).indexOf(document.activeElement as HTMLElement));
    c.addEventListener('focusin', update);
    c.addEventListener('focusout', update);
    return () => {
      c.removeEventListener('focusin', update);
      c.removeEventListener('focusout', update);
    };
  }, []);

  // Nur in der schlechten Variante: Tab folgt den simulierten tabindex-Werten. Der Listener hängt am Container.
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

  const noNav = (e: MouseEvent) => e.preventDefault();
  const toggle = (key: string) => setSaved((s) => ({ ...s, [key]: !s[key] }));

  const skip = (e: MouseEvent<HTMLAnchorElement>) => {
    e.preventDefault();
    document.getElementById(`${id}-main`)?.focus();
  };

  const cards = [
    { key: 'a', title: 'Wanderrucksack 28 L', price: '89,00 €' },
    { key: 'b', title: 'Trinkflasche 1 L', price: '19,00 €' },
  ];

  return (
    <div ref={wrap} className={`kb-play ${bad ? 'kb-play--bad' : 'kb-play--good'}`} onKeyDown={onKeyDown}>
      {!bad && (
        <a className="kb-skip" href={`#${id}-main`} onClick={skip}>
          Zum Inhalt springen
        </a>
      )}
      <div className="kb-top">
        <span className="kb-logo">Bergladen</span>
        <ul className="kb-nav">
          {['Start', 'Rucksäcke', 'Kontakt'].map((t) => (
            <li key={t}>
              <a href="#" onClick={noNav} data-tab={bad && t === 'Start' ? 1 : undefined}>
                {t}
              </a>
              {bad && t === 'Start' && <TabBadge n={1} />}
            </li>
          ))}
        </ul>
      </div>

      <div className="kb-main">
        {/* Ziel des Skip-Links: die erste Überschrift im Inhalt, per Skript fokussierbar */}
        <h4 id={`${id}-main`} className="kb-h" tabIndex={-1}>
          Neu im Shop
        </h4>
        <ul className="kb-cards">
          {cards.map((c) => (
            <li key={c.key} className="kb-card">
              <span className="kb-card-title">{c.title}</span>
              <span className="kb-card-price">{c.price}</span>
              {bad ? (
                <div className="kb-btn" data-kb-fake onClick={() => toggle(c.key)}>
                  {saved[c.key] ? 'Gemerkt' : 'Merken'}
                </div>
              ) : (
                <button type="button" className="kb-btn" aria-pressed={!!saved[c.key]} onClick={() => toggle(c.key)}>
                  {saved[c.key] ? 'Gemerkt' : 'Merken'}
                  <span className="sr-only">: {c.title}</span>
                </button>
              )}
            </li>
          ))}
        </ul>

        <form className="kb-form" onSubmit={(e) => e.preventDefault()}>
          <div className="kb-field">
            <label htmlFor={`${id}-name`}>Name</label>
            <input id={`${id}-name`} type="text" autoComplete="off" data-tab={bad ? 3 : undefined} />
            {bad && <TabBadge n={3} />}
          </div>
          <div className="kb-field">
            <label htmlFor={`${id}-mail`}>E-Mail</label>
            <input id={`${id}-mail`} type="email" autoComplete="off" data-tab={bad ? 2 : undefined} />
            {bad && <TabBadge n={2} />}
          </div>
          <button type="submit" className="kb-submit">
            Senden
          </button>
        </form>
      </div>

      {showPath && size.w > 0 && <FocusPath key={variant} points={points} fakes={fakes} current={current} w={size.w} h={size.h} />}
    </div>
  );
}

function TabBadge({ n }: { n: number }) {
  return (
    <span className="kb-tabbadge" aria-hidden="true">
      tabindex={n}
    </span>
  );
}

/* ---------------------------------------------------------------- Fokuspfad */

function FocusPath({ points, fakes, current, w, h }: { points: Point[]; fakes: Point[]; current: number; w: number; h: number }) {
  const d = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ');
  return (
    <svg className="kb-path" width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" focusable="false">
      {points.length > 1 && <path className="kb-path-line" d={d} pathLength={1} />}
      {points.map((p, i) => (
        <g key={i} className={`kb-path-dot ${i === current ? 'is-current' : ''}`} style={{ ['--i' as string]: i }}>
          <circle cx={p.x} cy={p.y} r={i === current ? 13 : 10} />
          <text x={p.x} y={p.y + 4} textAnchor="middle">
            {i + 1}
          </text>
        </g>
      ))}
      {fakes.map((p, i) => (
        <g key={`f${i}`} className="kb-path-fake">
          <circle cx={p.x} cy={p.y} r={10} />
          <path d={`M${p.x - 4} ${p.y - 4} L${p.x + 4} ${p.y + 4} M${p.x + 4} ${p.y - 4} L${p.x - 4} ${p.y + 4}`} />
        </g>
      ))}
    </svg>
  );
}
