'use client';

import { useCallback, useId, useLayoutEffect, useRef, useState, type MouseEvent, type SyntheticEvent } from 'react';
import { MiniGoodBad, type Variant } from '@/components/playground/MiniGoodBad';
import { Toggle } from '@/components/playground/controls';
import '../../../../styles/demos/formulare.css';

/* ================================================================ 1. Labels und Gruppen */

const SHIPPING = [
  { value: 'standard', label: 'Standard (3 bis 5 Werktage)' },
  { value: 'express', label: 'Express (1 Werktag)' },
] as const;

type Shipping = (typeof SHIPPING)[number]['value'];

/** Dieselben Felder, einmal nur mit Platzhalter und losem Text, einmal mit label, fieldset und legend. */
export function LabelDemo() {
  return (
    <MiniGoodBad
      title="Welches Feld ist das?"
      task="Geh mit Tab durch die Felder und tipp in das Textfeld. Weißt du noch, was hineingehört?"
      enter={false}
      bad={<BadFields />}
      good={<GoodFields />}
      badNote="Sobald du tippst, ist „E-Mail“ weg. Die Optionsfelder sind unbeschriftet, weil der Text daneben nicht verknüpft ist."
      goodNote={
        <>
          Das <code>&lt;label&gt;</code> bleibt stehen und wird vorgelesen. Ein Tipp auf den Text wählt die Option.
        </>
      }
    />
  );
}

function BadFields() {
  const name = useId();
  const [ship, setShip] = useState<Shipping>('standard');
  return (
    <div className="fo-form">
      <input className="fo-bad-input" type="text" placeholder="E-Mail" />
      <div>
        <div className="fo-bad-question">Lieferart</div>
        {SHIPPING.map((s) => (
          <div key={s.value} className="fo-option">
            <input type="radio" name={name} value={s.value} checked={ship === s.value} onChange={() => setShip(s.value)} />
            <span className="fo-option-text">{s.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GoodFields() {
  const id = useId();
  const [ship, setShip] = useState<Shipping>('standard');
  return (
    <div className="fo-form">
      <div className="fo-field">
        <label htmlFor={`${id}-mail`} className="fo-label">
          E-Mail-Adresse
        </label>
        <input id={`${id}-mail`} className="fo-input" type="email" autoComplete="email" placeholder="z.B. name@example.com" />
      </div>
      <fieldset className="fo-fieldset">
        <legend className="fo-label">Lieferart</legend>
        {SHIPPING.map((s) => (
          <div key={s.value} className="fo-option">
            <input
              id={`${id}-${s.value}`}
              type="radio"
              name={`${id}-ship`}
              value={s.value}
              checked={ship === s.value}
              onChange={() => setShip(s.value)}
            />
            <label htmlFor={`${id}-${s.value}`} className="fo-option-text">
              {s.label}
            </label>
          </div>
        ))}
      </fieldset>
    </div>
  );
}

/* ================================================================ 2. Fehlermeldung */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Dieselbe Regel für beide Varianten. Nur die Rückmeldung unterscheidet sich. */
function checkEmail(value: string): string {
  const v = value.trim();
  if (!v) return 'Gib deine E-Mail-Adresse ein.';
  return EMAIL_RE.test(v) ? '' : 'Schreib die E-Mail-Adresse so: name@example.com.';
}

/** Absenden mit Fehler: nur roter Rahmen oder Text, aria-invalid und Fokus aufs Feld. */
export function ErrorDemo() {
  return (
    <MiniGoodBad
      title="Fehler: nur rot oder erklärt?"
      task="Schick das Feld leer ab, dann ohne @."
      bad={<BadError />}
      good={<GoodError />}
      badNote={
        <>
          Nur ein roter Rahmen, kein Text. „Absenden“ ist ein <code>&lt;div&gt;</code>: Tab kommt nicht hin.
        </>
      }
      goodNote={
        <>
          Der Fokus springt ins Feld, der Fehlertext wird mitgelesen.
        </>
      }
    />
  );
}

function BadError() {
  const id = useId();
  const [value, setValue] = useState('');
  const [tried, setTried] = useState(false);
  const [done, setDone] = useState(false);
  return (
    <div className="fo-form">
      <div className="fo-field">
        <label htmlFor={id} className="fo-label">
          E-Mail-Adresse
        </label>
        <input
          id={id}
          className={`fo-input ${tried && checkEmail(value) ? 'is-red' : ''}`}
          type="text"
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setDone(false);
          }}
        />
      </div>
      <div className="fo-row-end">
        {/* Absichtlich falsch: kein Button */}
        <div
          className="fo-submit"
          onClick={() => {
            setTried(true);
            setDone(!checkEmail(value));
          }}
        >
          Absenden
        </div>
        {done && <span className="fo-success">Danke!</span>}
      </div>
    </div>
  );
}

function GoodError() {
  const id = useId();
  const errId = `${id}-error`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState(false);
  // Fehler erst nach dem ersten Absenden zeigen, danach bei jeder Änderung neu prüfen
  const error = submitted ? checkEmail(value) : '';

  const onSubmit = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const ok = !checkEmail(value);
    setSubmitted(true);
    setDone(ok);
    // Kurz warten: Erst steht der Fehlertext im DOM, dann kommt der Fokus. Die Ansage des Buttons ist dann schon vorbei.
    if (!ok) window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 60);
  };


  return (
    <form className="fo-form" noValidate onSubmit={onSubmit}>
      <div className="fo-field">
        <label htmlFor={id} className="fo-label">
          E-Mail-Adresse
        </label>
        <input
          ref={inputRef}
          id={id}
          className="fo-input"
          type="email"
          autoComplete="email"
          required
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? errId : undefined}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setDone(false);
          }}
        />
        {error && (
          <p id={errId} className="fo-error">
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3 2.5 20h19L12 3Z" />
              <path d="M12 10v4M12 17v.5" />
            </svg>
            <span>{error}</span>
          </p>
        )}
      </div>
      <div className="fo-row-end">
        <button type="submit" className="fo-submit">
          Absenden
        </button>
        {/* Die Region steht von Anfang an im DOM */}
        <p role="status" className="fo-success">
          {done ? 'Danke, ist angekommen!' : ''}
        </p>
      </div>
    </form>
  );
}

/* ================================================================ 3. Zielgröße */

const ITEMS = ['Milch', 'Brot', 'Äpfel', 'Käse'];

type Scores = Record<Variant, { hit: number; all: number }>;
const ZERO: Scores = { bad: { hit: 0, all: 0 }, good: { hit: 0, all: 0 } };

/** Zufälliger Eintrag, aber nicht derselbe wie vorher */
function pick(prev: number): number {
  let next = prev;
  while (next === prev) next = Math.floor(Math.random() * ITEMS.length);
  return next;
}

interface RingCount {
  all: number;
  overlap: number;
}

/** 2.5.8: winzige Löschen-Buttons gegen große. „Zittern“ streut jeden Tipp ein paar Pixel, wie bei Tremor oder im Bus. */
export function TargetSizeDemo() {
  const [tremor, setTremor] = useState(true);
  const [circles, setCircles] = useState(false);
  const [scores, setScores] = useState<Scores>(ZERO);
  const [rings, setRings] = useState<RingCount>({ all: 0, overlap: 0 });

  const record = (v: Variant, hit: boolean) => setScores((s) => ({ ...s, [v]: { hit: s[v].hit + (hit ? 1 : 0), all: s[v].all + 1 } }));

  const list = (v: Variant) => <ShoppingList variant={v} tremor={tremor} circles={circles} onResult={(hit) => record(v, hit)} onRings={setRings} />;
  const score = (
    <p className="fo-score">
      Treffer: Schlecht {scores.bad.hit}/{scores.bad.all}, Gut {scores.good.hit}/{scores.good.all}
    </p>
  );

  return (
    <MiniGoodBad
      title="Klickziele treffen"
      task="Lösch den genannten Eintrag. Das Zittern verschiebt jeden Tipp um 5 bis 14 px."
      inspector="none"
      controls={
          <div className="fo-toggles">
            <Toggle label="Zittern" checked={tremor} onChange={setTremor} />
            <Toggle label="24-px-Kreise" checked={circles} onChange={setCircles} />
          </div>
      }
      bad={list('bad')}
      good={list('good')}
      badNote={
        <>
          <p>
            {circles && rings.all > 0
              ? rings.overlap > 0
                ? `${rings.overlap} von ${rings.all} Kreisen überlappen: Die Liste besteht 2.5.8 nicht.`
                : 'Kein Kreis überlappt: Die Liste besteht 2.5.8.'
              : 'Buttons mit 16 px, dicht an dicht: Du erwischst leicht den Nachbarn.'}
          </p>
          {score}
        </>
      }
      goodNote={
        <>
          <p>{circles ? 'Alle Buttons sind größer als 24 px. Der Kreis-Test ist nicht nötig.' : 'Buttons mit 44 px: Auch mit Zittern triffst du fast immer.'}</p>
          {score}
        </>
      }
      details={[
        {
          label: 'Größe und Name',
          content: (
            <>
              <p>
                <strong>Schlecht:</strong> 16 × 16 px, die Mitten liegen nur 18 px auseinander. Und alle Buttons heißen nur „×“.
              </p>
              <p>
                <strong>Gut:</strong> Die Fläche ist 44 × 44 px, das Icon bleibt klein. Der Name „Milch entfernen“ sagt, was
                passiert.
              </p>
            </>
          ),
        },
      ]}
      onReset={() => {
        setTremor(true);
        setCircles(false);
        setScores(ZERO);
      }}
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
  onRings: (count: RingCount) => void;
}

function ShoppingList({ variant, tremor, circles, onResult, onRings }: ListProps) {
  const listRef = useRef<HTMLDivElement>(null);
  // Fester Start (gleich auf Server und Client), danach zufällig
  const [target, setTarget] = useState(1);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [marker, setMarker] = useState<{ x: number; y: number; n: number } | null>(null);
  const [rings, setRings] = useState<Ring[]>([]);

  // Ein Klick-Handler für die ganze Liste. So lässt sich der Klickpunkt beim „Zittern“ verschieben.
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
      setFeedback({ ok: true, text: `✓ Treffer: ${item}` });
      setTarget((t) => pick(t));
    } else {
      setFeedback({ ok: false, text: item ? `✗ ${item} erwischt` : '✗ Kein Button' });
    }
  };

  // 24-px-Kreise um alle Ziele, die kleiner als 24 × 24 px sind
  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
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
    onRings({ all: next.length, overlap: next.filter((r) => r.overlap).length });
  }, [onRings]);

  useLayoutEffect(() => {
    const list = listRef.current;
    if (!circles || !list) {
      setRings([]);
      return;
    }
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [circles, measure]);

  return (
    <div className={`fo-shop fo-shop--${variant}`}>
      <div className="fo-prompt">
        <p>
          Entferne: <strong>{ITEMS[target]}</strong>
        </p>
        <p className="fo-feedback" data-ok={feedback?.ok}>
          {feedback?.text}
        </p>
      </div>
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
          <span key={i} className="fo-ring" data-overlap={r.overlap || undefined} style={{ left: r.cx - 12, top: r.cy - 12 }} aria-hidden="true" />
        ))}
        {marker && <span key={marker.n} className="fo-marker" style={{ left: marker.x, top: marker.y }} aria-hidden="true" />}
      </div>
    </div>
  );
}
