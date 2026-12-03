'use client';

import { useCallback, useLayoutEffect, useRef, useState, type MouseEvent } from 'react';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import '../../../../styles/demos/formulare.css';

const ITEMS = ['Milch', 'Brot', 'Äpfel', 'Käse', 'Kaffee', 'Tomaten'];

type Score = { hit: number; miss: number };
type Scores = Record<Variant, Score>;
const ZERO: Scores = { bad: { hit: 0, miss: 0 }, good: { hit: 0, miss: 0 } };

/** Zufälliger Eintrag, aber nicht derselbe wie vorher */
function pick(prev: number): number {
  let next = prev;
  while (next === prev) next = Math.floor(Math.random() * ITEMS.length);
  return next;
}

/**
 * Lektion Formulare: Zielgröße 2.5.8. Winzige Löschen-Buttons gegen große.
 * „Zittern“ streut jeden Mausklick ein paar Pixel, wie bei Tremor oder im fahrenden Bus.
 */
export default function TargetSizeTrainer() {
  const [tremor, setTremor] = useState(true);
  const [circles, setCircles] = useState(false);
  const [scores, setScores] = useState<Scores>(ZERO);

  const record = useCallback((variant: Variant, hit: boolean) => {
    setScores((s) => ({
      ...s,
      [variant]: { hit: s[variant].hit + (hit ? 1 : 0), miss: s[variant].miss + (hit ? 0 : 1) },
    }));
  }, []);

  return (
    <GoodBadStage
      title="Klickziele treffen"
      inspector="none"
      task={
        <>
          <p>
            Entferne den Eintrag, der oben in der Bühne steht, mit seinem ×-Button. Mach das ein paar Mal in beiden
            Varianten und vergleiche die Trefferquote unten.
          </p>
          <div className="fo-toggles">
            <label className="fo-toggle">
              <input type="checkbox" checked={tremor} onChange={(e) => setTremor(e.target.checked)} />
              <span className="fo-toggle-track" aria-hidden="true" />
              <span>
                <span className="fo-toggle-label">Zittern simulieren</span>
                <span className="fo-toggle-hint">Jeder Mausklick landet 5 bis 14 px daneben</span>
              </span>
            </label>
            <label className="fo-toggle">
              <input type="checkbox" checked={circles} onChange={(e) => setCircles(e.target.checked)} />
              <span className="fo-toggle-track" aria-hidden="true" />
              <span>
                <span className="fo-toggle-label">24-px-Kreise zeigen</span>
                <span className="fo-toggle-hint">Der Abstandstest aus WCAG 2.5.8</span>
              </span>
            </label>
          </div>
        </>
      }
      bad={<ShoppingList variant="bad" tremor={tremor} circles={circles} onResult={(hit) => record('bad', hit)} />}
      good={<ShoppingList variant="good" tremor={tremor} circles={circles} onResult={(hit) => record('good', hit)} />}
      badNote={
        <>
          Die Buttons sind 16 × 16 px groß und liegen nur 18 px auseinander. Die gedachten 24-px-Kreise überlappen sich,
          also fällt die Liste bei 2.5.8 durch. Mit leichtem Zittern triffst du oft den Nachbarn. Und alle Buttons heißen
          nur „×“.
        </>
      }
      goodNote={
        <>
          Jeder Button hat eine Fläche von 44 × 44 px, das Icon darf trotzdem klein bleiben. Der Abstandstest ist gar nicht
          nötig, weil alle Ziele größer als 24 × 24 px sind. Der Name „Milch entfernen“ sagt, was passiert.
        </>
      }
      footer={() => (
        <div className="fo-score">
          <p className="fo-score-title">Deine Trefferquote</p>
          <dl className="fo-score-list">
            {(['bad', 'good'] as const).map((v) => (
              <div key={v} className="fo-score-row" data-variant={v}>
                <dt>{v === 'bad' ? 'Schlecht (16 px)' : 'Gut (44 px)'}</dt>
                <dd>
                  {scores[v].hit} Treffer, {scores[v].miss} daneben
                </dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn btn-ghost" onClick={() => setScores(ZERO)}>
            Zähler zurücksetzen
          </button>
        </div>
      )}
    />
  );
}

interface Ring {
  cx: number;
  cy: number;
  overlap: boolean;
}

interface ListProps {
  variant: Variant;
  tremor: boolean;
  circles: boolean;
  onResult: (hit: boolean) => void;
}

function ShoppingList({ variant, tremor, circles, onResult }: ListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  // Fester Start (gleich auf Server und Client), danach zufällig
  const [target, setTarget] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [marker, setMarker] = useState<{ x: number; y: number; n: number } | null>(null);
  const [rings, setRings] = useState<Ring[]>([]);

  // Ein Klick-Handler für die ganze Liste. So können wir den Klickpunkt bei „Zittern“ verschieben.
  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const list = listRef.current;
    if (!list) return;
    // detail === 0: Auslösung per Tastatur (Enter, Leertaste). Die zittert nicht.
    const pointer = e.detail > 0;
    let btn = (e.target as Element).closest<HTMLButtonElement>('button[data-item]');
    if (pointer && tremor) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 5 + Math.random() * 9;
      const x = e.clientX + Math.cos(angle) * dist;
      const y = e.clientY + Math.sin(angle) * dist;
      const hitEl = document.elementFromPoint(x, y);
      btn = hitEl && list.contains(hitEl) ? hitEl.closest<HTMLButtonElement>('button[data-item]') : null;
      const rect = list.getBoundingClientRect();
      setMarker({ x: x - rect.left, y: y - rect.top, n: Date.now() });
    }
    if (!pointer && !btn) return;
    const item = btn?.dataset.item ?? null;
    const ok = item === ITEMS[target];
    onResult(ok);
    if (ok) {
      setFeedback({ ok: true, text: `Treffer bei ${item}! Weiter mit dem nächsten Eintrag.` });
      setTarget((t) => pick(t));
    } else {
      setFeedback({ ok: false, text: item ? `Daneben: Du hast ${item} erwischt.` : 'Daneben: kein Button getroffen.' });
    }
  };

  // 24-px-Kreise um alle Ziele, die kleiner als 24 × 24 px sind
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!circles || !list) {
      setRings([]);
      return;
    }
    const measure = () => {
      const lr = list.getBoundingClientRect();
      const rects = [...list.querySelectorAll('button[data-item]')].map((b) => {
        const r = b.getBoundingClientRect();
        return { x: r.left - lr.left, y: r.top - lr.top, w: r.width, h: r.height };
      });
      const small = rects.map((r) => r.w < 24 || r.h < 24);
      const centers = rects.map((r) => ({ cx: r.x + r.w / 2, cy: r.y + r.h / 2 }));
      const next: Ring[] = [];
      rects.forEach((_, i) => {
        if (!small[i]) return;
        const c = centers[i];
        const overlap = rects.some((o, j) => {
          if (j === i) return false;
          // Kreis gegen Kreis: überlappen, wenn die Mittelpunkte näher als 24 px sind
          if (small[j]) return Math.hypot(c.cx - centers[j].cx, c.cy - centers[j].cy) < 24;
          // Kreis gegen großes Ziel: Abstand vom Mittelpunkt zum Rechteck
          const dx = Math.max(o.x - c.cx, 0, c.cx - (o.x + o.w));
          const dy = Math.max(o.y - c.cy, 0, c.cy - (o.y + o.h));
          return Math.hypot(dx, dy) < 12;
        });
        next.push({ ...c, overlap });
      });
      setRings(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [circles]);

  const failing = rings.filter((r) => r.overlap).length;

  return (
    <div className={`fo-shop fo-shop--${variant}`}>
      <p className="fo-prompt">
        Entferne: <strong>{ITEMS[target]}</strong>
      </p>
      {/* Ein Klick-Handler für den ganzen Bereich (Event Delegation). Die Buttons selbst sind echte <button>. */}
      <div ref={listRef} className="fo-list-area" onClick={handleClick}>
        <ul className="fo-list">
          {ITEMS.map((item, i) => (
            <li key={item} className="fo-row" data-target={i === target || undefined}>
              <span>{item}</span>
              {variant === 'bad' ? (
                <button type="button" className="fo-x-bad" data-item={item}>
                  ×
                </button>
              ) : (
                <button type="button" className="fo-x-good" data-item={item} aria-label={`${item} entfernen`}>
                  <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
                    <path d="M7 7l10 10M17 7 7 17" />
                  </svg>
                </button>
              )}
            </li>
          ))}
        </ul>
        {rings.map((r, i) => (
          <span
            key={i}
            className="fo-ring"
            data-overlap={r.overlap || undefined}
            style={{ left: r.cx - 12, top: r.cy - 12 }}
            aria-hidden="true"
          />
        ))}
        {marker && <span key={marker.n} className="fo-marker" style={{ left: marker.x, top: marker.y }} aria-hidden="true" />}
      </div>
      {circles && (
        <p className="fo-ring-result" data-ok={failing === 0 || undefined}>
          {rings.length === 0
            ? 'Alle Buttons sind mindestens 24 × 24 px groß. Der Kreis-Test ist nicht nötig.'
            : failing > 0
              ? `${failing} von ${rings.length} Kreisen überlappen: Die Liste besteht 2.5.8 nicht.`
              : 'Kein Kreis überlappt: Die Liste besteht 2.5.8.'}
        </p>
      )}
      <p className="fo-feedback" data-ok={feedback?.ok || undefined}>
        {feedback?.text ?? ' '}
      </p>
    </div>
  );
}
