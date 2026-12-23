'use client';

import { useEffect, useId, useRef, useState, type KeyboardEvent, type MouseEvent } from 'react';
import { KeyButtons } from '@/components/playground/MiniGoodBad';
import { Icon } from '@/components/react/Icon';
import '../../../../styles/demos/a11y-verstecken.css';

/*
 * „Fehler finden“ für accessibility/verstecken: Ein Filter-Panel ist offen.
 * Schlecht: Der Hintergrund bekommt aria-hidden="true". Seine Bedienelemente bleiben per Tab und Klick erreichbar.
 * Gut: Der Hintergrund bekommt inert. Tab, Klick und Screenreader erreichen nur noch das Panel.
 * Kein Fokus wird festgehalten: Tab führt aus der Demo hinaus, Escape und „Schließen“ schließen das Panel.
 * Am Handy gibt es kein Tab und kein Esc: Die Knöpfe unter der Bühne setzen den echten Fokus und schicken Escape.
 * Die Bühne trägt data-a11y-demo="bad" bzw. "good" (schlechte Variante ist von axe ausgenommen).
 * „Jetzt messen“ ruft focus() auf jedem Kandidaten auf und prüft document.activeElement.
 */

type Variant = 'bad' | 'good';

const FOCUSABLE = 'a[href], button, input, select, textarea, [tabindex]';

function nameOf(el: Element): string {
  if (el instanceof HTMLInputElement && el.labels?.length) return el.labels[0].textContent?.trim() ?? '';
  return el.textContent?.replace(/\s+/g, ' ').trim() ?? '';
}

function Shop({ variant, rootId }: { variant: Variant; rootId: string }) {
  const [open, setOpen] = useState(true);
  const panelRef = useRef<HTMLDivElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);
  const bgRef = useRef<HTMLDivElement>(null);
  const wasOpen = useRef(open);

  // inert und aria-hidden direkt am DOM setzen, damit beide Varianten gleich gebaut sind
  useEffect(() => {
    const bg = bgRef.current;
    if (!bg) return;
    bg.inert = variant === 'good' && open;
    if (variant === 'bad' && open) bg.setAttribute('aria-hidden', 'true');
    else bg.removeAttribute('aria-hidden');
  }, [variant, open]);

  // Fokus nur bei einem Wechsel bewegen, nicht beim ersten Anzeigen
  useEffect(() => {
    if (wasOpen.current === open) return;
    wasOpen.current = open;
    if (open) panelRef.current?.querySelector<HTMLElement>('input, button')?.focus();
    else openerRef.current?.focus();
  }, [open]);

  const noNav = (e: MouseEvent) => e.preventDefault();
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && open) {
      e.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <div className="vst-shop" id={rootId} onKeyDown={onKeyDown}>
      <div ref={bgRef} className={`vst-page ${open ? 'is-dimmed' : ''}`}>
        <div className="vst-row">
          <button type="button" className="vst-btn vst-btn--sm">
            In den Warenkorb
          </button>
          <a href="#" onClick={noNav}>
            Details
          </a>
          {!open && (
            <button ref={openerRef} type="button" className="vst-btn vst-btn--sm vst-btn--ghost" onClick={() => setOpen(true)}>
              Filter öffnen
            </button>
          )}
        </div>
      </div>
      {open && (
        <div ref={panelRef} className="vst-panel" role="group" aria-label="Filter">
          <label className="vst-check">
            <input type="checkbox" /> Wasserdicht
          </label>
          <button type="button" className="vst-btn vst-btn--sm vst-btn--ghost" onClick={() => setOpen(false)}>
            Schließen
          </button>
        </div>
      )}
    </div>
  );
}

interface Stop {
  name: string;
  behind: boolean;
}

export default function FokusInsNichts() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [stops, setStops] = useState<Stop[] | null>(null);
  const measureRef = useRef<HTMLButtonElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const rootId = `${id}-shop`;

  useEffect(() => setStops(null), [variant]);

  // Messen: focus() auf jedem Kandidaten, dann activeElement prüfen. Danach Fokus zurück zum Mess-Button.
  const measure = () => {
    const root = document.getElementById(rootId);
    if (!root) return;
    const found: Stop[] = [];
    for (const el of root.querySelectorAll<HTMLElement>(FOCUSABLE)) {
      el.focus({ preventScroll: true });
      if (document.activeElement === el && el.tabIndex >= 0) found.push({ name: nameOf(el), behind: !el.closest('.vst-panel') });
    }
    measureRef.current?.focus({ preventScroll: true });
    setStops(found);
  };

  // Escape an das fokussierte Element der Bühne schicken, sonst an das Panel
  const pressEsc = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const active = document.activeElement;
    const target = active && active !== stage && stage.contains(active) ? active : stage.querySelector('.vst-panel');
    target?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
  };

  const bad = variant === 'bad';
  return (
    <section className="gb not-prose vst-fx" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Fehler finden: Wo landet Tab?
          </h3>
        </div>
        <fieldset className="gb-switch">
          <legend className="sr-only">Variante der Demo</legend>
          {(['bad', 'good'] as const).map((v) => (
            <label key={v} className="gb-switch-opt" data-variant={v}>
              <input type="radio" name={`${id}-variant`} value={v} checked={variant === v} onChange={() => setVariant(v)} />
              <Icon name={v === 'bad' ? 'cross' : 'check'} size={15} strokeWidth={2.5} />
              {v === 'bad' ? 'Schlecht' : 'Gut'}
            </label>
          ))}
        </fieldset>
      </header>
      <p className="gb-task vst-lab-task">
        Drück mehrmals <kbd>Tab</kbd>, dann <kbd>Esc</kbd>.
      </p>

      <div
        ref={stageRef}
        className="vst-fx-stage"
        data-a11y-demo={variant}
        role="group"
        aria-label={`Demo, Variante ${bad ? 'schlecht' : 'gut'}`}
      >
        <Shop key={variant} variant={variant} rootId={rootId} />
      </div>

      <div className="vst-keys">
        <KeyButtons key={variant} stageRef={stageRef} enter={false} />
        <button type="button" className="mgb-key" onMouseDown={(e) => e.preventDefault()} onClick={pressEsc}>
          Esc
        </button>
        <button ref={measureRef} type="button" className="btn btn-ghost vst-measure" onClick={measure}>
          Jetzt messen
        </button>
      </div>

      <p className="vst-fx-note">
        <span className={`verdict verdict-${variant}`}>
          <Icon name={bad ? 'cross' : 'check'} size={16} strokeWidth={2.5} />
          {bad ? 'Schlecht:' : 'Gut:'}
        </span>{' '}
        {bad ? (
          <>
            <code>aria-hidden</code> am Shop: Tab und Klick gehen weiter.
          </>
        ) : (
          <>
            <code>inert</code> am Shop: Tab, Klick und Screenreader gesperrt.
          </>
        )}
      </p>

      {stops && (
        <div className="vst-foot">
          <span className="vst-foot-title">Tab-Stopps, gemessen</span>
          <ol aria-label="Gemessen mit focus() und activeElement, in DOM-Reihenfolge">
            {stops.map((s, i) => (
              <li key={i}>
                {s.name}{' '}
                {s.behind ? <strong className="vst-warn">hinter dem Panel!</strong> : <span className="vst-src">im Panel</span>}
              </li>
            ))}
          </ol>
        </div>
      )}
    </section>
  );
}
