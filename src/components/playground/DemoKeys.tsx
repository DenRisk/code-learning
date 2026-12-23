'use client';

import { useEffect, useRef, useState, type MouseEvent, type ReactNode, type RefObject } from 'react';
import { MiniPlayground } from './MiniPlayground';
import { VariantSwitch, tabStops, type Variant } from './MiniGoodBad';
import '../../styles/demo-keys.css';

/*
 * Tasten zum Antippen, denn am Handy gibt es kein Tab, kein Esc und keine Pfeiltasten.
 * Jeder Knopf schickt einen Tastendruck an das fokussierte Element der Bühne. Was ein Browser danach
 * von selbst tut (Fokus weiter, Klick, Dialog schließen), macht pressKey nach, denn auf
 * nachgestellte Tastendrücke reagiert er nicht.
 * Solange man die Knöpfe benutzt, trägt die Bühne data-keys-on: Dann zeigt demo-keys.css den Fokus,
 * den der Browser nach einem Fingertipp nicht zeigen würde.
 */

const KEYS: Record<string, { key: string; code: string; name?: string }> = {
  Tab: { key: 'Tab', code: 'Tab' },
  Enter: { key: 'Enter', code: 'Enter' },
  Leertaste: { key: ' ', code: 'Space' },
  Esc: { key: 'Escape', code: 'Escape' },
  '↑': { key: 'ArrowUp', code: 'ArrowUp', name: 'Pfeil nach oben' },
  '↓': { key: 'ArrowDown', code: 'ArrowDown', name: 'Pfeil nach unten' },
  '←': { key: 'ArrowLeft', code: 'ArrowLeft', name: 'Pfeil nach links' },
  '→': { key: 'ArrowRight', code: 'ArrowRight', name: 'Pfeil nach rechts' },
  Pos1: { key: 'Home', code: 'Home' },
  Ende: { key: 'End', code: 'End' },
  '*': { key: '*', code: 'NumpadMultiply', name: 'Stern' },
};

const FOCUSABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';

/** true, wenn der Fokus von der Tastatur kommt: echt (:focus-visible) oder über die Knöpfe */
export function isKeyFocus(el: Element): boolean {
  return el.matches(':focus-visible') || !!el.closest('[data-keys-on]');
}

/** Tab-Stopps wie im Browser: Ein offenes Popover kommt direkt nach seinem Auslöser. */
function stopsIn(scope: Element): HTMLElement[] {
  let all = tabStops(scope).filter((el) => !el.closest('.dk-keys'));
  for (const pop of scope.querySelectorAll('[popover]:popover-open')) {
    const at = all.find((el) => el.getAttribute('popovertarget') === pop.id && !pop.contains(el));
    if (!at) continue;
    const inner = all.filter((el) => pop.contains(el));
    all = all.filter((el) => !pop.contains(el));
    all.splice(all.indexOf(at) + 1, 0, ...inner);
  }
  return all;
}

function send(el: Element, type: 'keydown' | 'keyup', key: string, code: string): boolean {
  return el.dispatchEvent(new KeyboardEvent(type, { key, code, bubbles: true, cancelable: true }));
}

/** Hängt ein Zeichen an ein Textfeld an, so wie Tippen am Ende des Feldes */
function typeInto(el: HTMLInputElement, char: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(el, el.value + char);
  el.dispatchEvent(new Event('input', { bubbles: true }));
}

interface KeysProps {
  stageRef: RefObject<HTMLElement | null>;
  /** Tab, Enter, Leertaste, Esc, ↑ ↓ ← →, Pos1, Ende oder ein einzelnes Zeichen */
  keys: readonly string[];
  /** Zeichen auch ohne Fokus schicken (dann an die Bühne). Sonst holt der erste Druck den Fokus in die Bühne. */
  anywhere?: boolean;
  /** Knöpfe in einem Dialog oder Popover der Bühne: kein eigener Tab-Stopp */
  inside?: boolean;
  /** Nach jedem Druck: Hat sich in der Bühne etwas geändert (DOM oder Fokus)? */
  onPress?: (label: string, changed: boolean) => void;
  /** Unter den Tasten kurz melden, wenn eine Taste nichts bewirkt */
  report?: boolean;
}

export function DemoKeys({ stageRef, keys, anywhere = false, inside = false, onPress, report = false }: KeysProps) {
  // Zuletzt benutztes Element: Safari auf dem iPhone fokussiert Buttons beim Antippen nicht.
  const last = useRef<HTMLElement | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    const inStage = (t: EventTarget | null): t is HTMLElement =>
      t instanceof HTMLElement && !t.closest('.dk-keys') && t !== stageRef.current && !!stageRef.current?.contains(t);
    const onFocus = (e: FocusEvent) => {
      if (inStage(e.target)) last.current = e.target;
    };
    const onPointer = (e: PointerEvent) => {
      if (!inStage(e.target)) return;
      stageRef.current?.removeAttribute('data-keys-on');
      last.current = e.target.closest<HTMLElement>(FOCUSABLE) ?? last.current;
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [stageRef]);

  const press = (label: string, button: HTMLElement) => {
    const stage = stageRef.current;
    if (!stage) return;
    const { key, code } = KEYS[label] ?? { key: label, code: `Key${label.toUpperCase()}` };
    const modal = stage.querySelector<HTMLDialogElement>('dialog:modal');
    const scope = modal ?? stage;
    stage.setAttribute('data-keys-on', '');

    const active = document.activeElement;
    let cur: HTMLElement | null = null;
    if (active instanceof HTMLElement && active !== scope && scope.contains(active) && !active.closest('.dk-keys')) cur = active;
    else if (last.current && scope !== last.current && scope.contains(last.current) && last.current.checkVisibility({ visibilityProperty: true })) cur = last.current;

    setMsg('');
    if (onPress || report) {
      let changed = false;
      const note = () => (changed = true);
      stage.addEventListener('scroll', note, true);
      const mo = new MutationObserver(note);
      mo.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true });
      window.setTimeout(() => {
        mo.disconnect();
        stage.removeEventListener('scroll', note, true);
        if (!stage.isConnected) return;
        const did = changed || document.activeElement !== active;
        onPress?.(label, did);
        if (report && !did) setMsg(label === 'Tab' ? 'Tab findet hier nichts.' : `${KEYS[label]?.name ?? label}: nichts passiert.`);
      }, 60);
    }

    const focus = (el: HTMLElement) => el.focus({ preventScroll: true });
    const first = () => {
      const el = stopsIn(scope)[0];
      if (el) focus(el);
      return el;
    };

    if (key === 'Tab') {
      if (cur && !send(cur, 'keydown', key, code)) return;
      const stops = stopsIn(scope);
      const from = cur;
      const at = from ? stops.indexOf(from) : -1;
      const next = !from
        ? stops[0]
        : at >= 0
          ? stops[at + 1]
          : stops.find((s) => from.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
      if (next) return focus(next);
      if (modal) return void first();
      // Nach dem letzten Stopp verlässt der Fokus die Bühne, wie im Browser. Der nächste Druck fängt vorn an.
      last.current = null;
      if (from) focus(button);
      return;
    }

    let target: Element;
    if (cur) {
      if (document.activeElement !== cur) focus(cur);
      target = cur;
    } else if (key === 'Escape' || (anywhere && key.length === 1)) {
      target = scope;
    } else {
      const el = first();
      // Ein Zeichen für ein Textfeld wird gleich getippt, alles andere holt nur den Fokus.
      if (!(el instanceof HTMLInputElement) || key.length !== 1) return;
      target = el;
    }

    const go = send(target, 'keydown', key, code);
    if (go && target instanceof HTMLElement) {
      if (key === 'Enter' && target.matches('button,a[href],summary')) target.click();
      else if (key === ' ' && target.matches('button,summary,input[type="checkbox"],input[type="radio"]')) target.click();
      else if (key === 'ArrowLeft' || key === 'ArrowRight') target.scrollLeft += key === 'ArrowRight' ? 40 : -40;
      else if (key === 'Escape') {
        const pop = [...stage.querySelectorAll<HTMLElement>('[popover]:popover-open')].at(-1);
        if (pop) pop.hidePopover();
        else modal?.close();
      } else if (key.length === 1 && target instanceof HTMLInputElement && target.type === 'text') typeInto(target, key);
    }
    if (target.isConnected) send(target, 'keyup', key, code);
  };

  // Der Fokus soll in der Bühne bleiben, wenn man die Tasten antippt.
  const keep = (e: MouseEvent) => e.preventDefault();
  return (
    <div className="dk-keys" role="group" aria-label="Tasten für die Demo">
      {keys.map((k) => (
        <button
          key={k}
          type="button"
          className="mgb-key"
          tabIndex={inside ? -1 : undefined}
          aria-label={KEYS[k]?.name}
          onMouseDown={keep}
          onClick={(e) => press(k, e.currentTarget)}
        >
          {k}
        </button>
      ))}
      {report && (
        <span className="dk-msg" role="status">
          {msg}
        </span>
      )}
    </div>
  );
}

interface StageProps {
  title: string;
  task: ReactNode;
  variant: Variant;
  onVariant: (v: Variant) => void;
  bad: ReactNode;
  good: ReactNode;
  /** Ein bis zwei kurze Sätze */
  badNote: ReactNode;
  goodNote: ReactNode;
  /** Direkt unter der Bühne, meist <DemoKeys> */
  keys: ReactNode;
  /** Weitere Bedienelemente unter dem Umschalter */
  controls?: ReactNode;
  stageRef: RefObject<HTMLDivElement | null>;
  /** Messwerte unter den Tasten */
  children?: ReactNode;
  onReset?: () => void;
}

/** Gut/Schlecht-Demo mit Tasten nach Wahl und eigenen Messwerten. Umschalten und Zurücksetzen fangen frisch an. */
export function KeyStage({ title, task, variant, onVariant, bad, good, badNote, goodNote, keys, controls, stageRef, children, onReset }: StageProps) {
  const [run, setRun] = useState(0);
  return (
    <MiniPlayground
      title={title}
      task={task}
      controls={
        <>
          <VariantSwitch value={variant} onChange={onVariant} name={`dk-${title}`} />
          {controls}
        </>
      }
      result={variant === 'bad' ? badNote : goodNote}
      onReset={() => {
        onVariant('bad');
        setRun((r) => r + 1);
        onReset?.();
      }}
    >
      <div
        ref={stageRef}
        key={`${variant}-${run}`}
        className="mgb-stage"
        data-variant={variant}
        data-a11y-demo={variant}
        role="group"
        aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}
      >
        {variant === 'bad' ? bad : good}
      </div>
      {keys}
      {children}
    </MiniPlayground>
  );
}
