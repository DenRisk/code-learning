'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode, type RefObject } from 'react';
import { announce, buildTree, roleLabel, type A11yNode } from '@/lib/a11y';
import { Icon } from '@/components/react/Icon';
import { MiniPlayground, type MiniDetail } from './MiniPlayground';
import '../../styles/mini-goodbad.css';

export type Variant = 'bad' | 'good';

const FOCUSABLE = 'a[href],button,input,select,textarea,summary,[tabindex]';

/** Alles, was die Tab-Taste in der Bühne erreicht, in Reihenfolge. Positive tabindex-Werte kommen wie im Browser zuerst. */
export function tabStops(root: Element): HTMLElement[] {
  const all = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(
    (el) => el.tabIndex >= 0 && !el.matches(':disabled') && !el.closest('[inert]') && el.checkVisibility({ visibilityProperty: true }) && !isSkippedRadio(el, root),
  );
  const positive = all.filter((el) => el.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...all.filter((el) => el.tabIndex === 0)];
}

// Eine Radio-Gruppe ist ein einziger Tab-Stopp: der gewählte Knopf, sonst der erste.
function isSkippedRadio(el: HTMLElement, root: Element): boolean {
  if (!(el instanceof HTMLInputElement) || el.type !== 'radio' || !el.name || el.checked) return false;
  const group = [...root.querySelectorAll<HTMLInputElement>('input[type="radio"]')].filter((r) => r.name === el.name);
  return group.some((r) => r.checked) || group[0] !== el;
}

export interface LogLine {
  id: number;
  text: string;
  /** Kein Zitat aus dem Screenreader, sondern ein Hinweis der Demo */
  plain?: boolean;
}

/** Merkt sich, was ein Screenreader ungefähr sagen würde: beim Fokus und nach einem Klick (Zustand geändert). */
export function useAnnounceLog(stageRef: RefObject<HTMLElement | null>, key: unknown, max = 1) {
  const [lines, setLines] = useState<LogLine[]>([]);
  const counter = useRef(0);
  /** Eigene Zeile ohne Anführungszeichen, z.B. „Enter: Nichts passiert.“ */
  const note = useCallback((text: string) => setLines((l) => [...l.slice(Math.max(0, l.length - max + 1)), { id: ++counter.current, text, plain: true }]), [max]);
  useEffect(() => {
    setLines([]);
    const stage = stageRef.current;
    if (!stage) return;
    const timers = new Set<number>();
    const say = (el: Element) => {
      const text = announce(el);
      setLines((l) => (l.at(-1)?.text === text ? l : [...l.slice(Math.max(0, l.length - max + 1)), { id: ++counter.current, text }]));
    };
    const onFocus = (e: FocusEvent) => {
      if (e.target instanceof Element && e.target !== stage) say(e.target);
    };
    // Safari auf dem iPhone fokussiert Buttons beim Antippen nicht. Darum zählt auch der Klick.
    const onClick = (e: MouseEvent) => {
      const el = e.target instanceof Element ? e.target.closest(FOCUSABLE) : null;
      if (!el || el === stage || !stage.contains(el)) return;
      const t = window.setTimeout(() => {
        timers.delete(t);
        if (el.isConnected) say(el);
      }, 30);
      timers.add(t);
    };
    stage.addEventListener('focusin', onFocus);
    stage.addEventListener('click', onClick);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      stage.removeEventListener('focusin', onFocus);
      stage.removeEventListener('click', onClick);
    };
  }, [stageRef, key, max]);
  return { lines, note };
}

/** Dunkler Kasten: was ein Screenreader ungefähr sagt. `rows` gibt die Höhe vor, damit nichts springt. */
export function AnnounceBox({ lines, rows = 2, empty = 'Noch nichts angesagt.' }: { lines: LogLine[]; rows?: number; empty?: string }) {
  return (
    <div className="mgb-box" style={{ minHeight: `${rows * 1.45 + 2.9}em` }}>
      <p className="mgb-box-title">
        <Icon name="speaker" size={14} /> Screenreader, ungefähr
      </p>
      {lines.length === 0 ? (
        <p className="mgb-empty">{empty}</p>
      ) : (
        <ol className="mgb-log">
          {lines.map((l, i) => (
            <li key={l.id} data-latest={i === lines.length - 1 || undefined}>
              {l.plain ? l.text : `„${l.text}“`}
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}

/** Accessibility Tree der Bühne, vereinfacht. Passt sich an, wenn sich die Bühne ändert. */
export function TreeBox({ stageRef, watch }: { stageRef: RefObject<HTMLElement | null>; watch: unknown }) {
  const [tree, setTree] = useState<A11yNode[]>([]);
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => setTree(buildTree(stage));
    update();
    const mo = new MutationObserver(update);
    mo.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true });
    stage.addEventListener('change', update);
    return () => {
      mo.disconnect();
      stage.removeEventListener('change', update);
    };
  }, [stageRef, watch]);
  return (
    <div className="mgb-box">
      <p className="mgb-box-title">
        <Icon name="list" size={14} /> Accessibility Tree, vereinfacht
      </p>
      <ul className="gb-tree">
        {tree.map((n, i) => (
          <TreeNode key={i} node={n} />
        ))}
      </ul>
    </div>
  );
}

function TreeNode({ node }: { node: A11yNode }) {
  const isText = node.role === 'text';
  return (
    <li>
      <span className={`gb-tree-row ${isText ? 'is-text' : ''} ${node.missingName ? 'is-missing' : ''}`}>
        {!isText && <span className="gb-tree-role">{node.role === 'heading' ? `Überschrift ${node.level ?? ''}` : roleLabel(node.role)}</span>}
        <span className="gb-tree-name">{node.name ? `„${node.name}“` : node.missingName ? 'kein Name!' : ''}</span>
        {node.states.length > 0 && !isText && <span className="gb-tree-state">{node.states.join(', ')}</span>}
      </span>
      {node.children.length > 0 && (
        <ul>
          {node.children.map((c, i) => (
            <TreeNode key={i} node={c} />
          ))}
        </ul>
      )}
    </li>
  );
}

/**
 * Tasten zum Antippen, denn am Handy gibt es kein Tab.
 * „Tab“ setzt den echten Fokus auf den nächsten Tab-Stopp der Bühne.
 * „Enter“ schickt den Tastendruck. Nur native Elemente lösen daraus einen Klick aus, wie im Browser.
 * Ändert sich danach nichts in der Bühne, meldet `onNothing` das. `onNoStop` meldet, dass Tab nichts findet.
 */
export function KeyButtons({ stageRef, enter = true, onNothing, onNoStop }: { stageRef: RefObject<HTMLElement | null>; enter?: boolean; onNothing?: () => void; onNoStop?: () => void }) {
  const last = useRef<HTMLElement | null>(null);
  const focus = (el: HTMLElement) => {
    last.current = el;
    if (document.activeElement === el) el.blur();
    el.setAttribute('data-kb-focus', '');
    el.addEventListener('blur', () => el.removeAttribute('data-kb-focus'), { once: true });
    el.focus({ preventScroll: true });
  };
  const current = () => {
    const stage = stageRef.current;
    const a = document.activeElement;
    if (stage && a instanceof HTMLElement && a !== stage && stage.contains(a)) return a;
    return last.current?.isConnected && stage?.contains(last.current) ? last.current : null;
  };
  const tab = () => {
    const stage = stageRef.current;
    if (!stage) return;
    const stops = tabStops(stage);
    if (stops.length === 0) return onNoStop?.();
    const cur = current();
    // Steht der Fokus auf keinem Tab-Stopp (z.B. angeklicktes div), geht es mit dem nächsten Stopp danach weiter.
    const at = cur ? stops.indexOf(cur) : -1;
    const next = at >= 0 ? stops[at + 1] : cur && stops.find((s) => cur.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING);
    focus(next || stops[0]!);
  };
  const press = () => {
    const el = current();
    if (!el) return tab();
    if (document.activeElement !== el) focus(el);
    const stage = stageRef.current!;
    let changed = false;
    const mo = new MutationObserver(() => (changed = true));
    mo.observe(stage, { subtree: true, childList: true, attributes: true, characterData: true });
    window.setTimeout(() => {
      mo.disconnect();
      if (!changed && stage.isConnected) onNothing?.();
    }, 60);
    const go = el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
    if (go && el.matches('button,a[href],summary')) el.click();
    // Enter in einem Textfeld schickt das Formular ab. Das macht der Browser nur bei echten Tasten.
    if (go && el instanceof HTMLInputElement && !['checkbox', 'radio', 'button', 'reset', 'range', 'color', 'file'].includes(el.type)) el.form?.requestSubmit();
    el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', bubbles: true, cancelable: true }));
  };
  // Der Fokus soll in der Bühne bleiben, wenn man die Tasten antippt.
  const keep = (e: React.MouseEvent) => e.preventDefault();
  return (
    <div className="mgb-keys" role="group" aria-label="Tasten für die Demo">
      <button type="button" className="mgb-key" onMouseDown={keep} onClick={tab}>
        Tab
      </button>
      {enter && (
        <button type="button" className="mgb-key" onMouseDown={keep} onClick={press}>
          Enter
        </button>
      )}
    </div>
  );
}

/** Umschalter Schlecht/Gut, mit Zeichen und Wort statt nur Farbe */
export function VariantSwitch({ value, onChange, name }: { value: Variant; onChange: (v: Variant) => void; name: string }) {
  return (
    <fieldset className="gb-switch mgb-switch">
      <legend className="sr-only">Variante der Demo</legend>
      {(['bad', 'good'] as const).map((v) => (
        <label key={v} className="gb-switch-opt" data-variant={v}>
          <input type="radio" name={name} value={v} checked={value === v} onChange={() => onChange(v)} />
          <Icon name={v === 'bad' ? 'cross' : 'check'} size={14} strokeWidth={2.5} />
          {v === 'bad' ? 'Schlecht' : 'Gut'}
        </label>
      ))}
    </fieldset>
  );
}

interface Props {
  title: string;
  /** Ein Satz: was du ausprobieren sollst */
  task?: ReactNode;
  /** Die Variante bekommt beim Umschalten und Zurücksetzen einen frischen Zustand. */
  bad: ReactNode;
  good: ReactNode;
  /** Ein bis zwei kurze Sätze */
  badNote: ReactNode;
  goodNote: ReactNode;
  /** Unter der Bühne: Ansage mit Tasten, Baum oder nichts */
  inspector?: 'announce' | 'tree' | 'none';
  /** Taste „Enter“ anbieten (nur bei inspector="announce") */
  enter?: boolean;
  /** Weitere Bedienelemente unter dem Umschalter, höchstens zwei */
  controls?: ReactNode;
  details?: MiniDetail[];
  initial?: Variant;
  onVariant?: (v: Variant) => void;
  onReset?: () => void;
}

/**
 * Kleine Gut/Schlecht-Demo, kompakte Fassung von GoodBadStage (≤ 640 px bei 375 px Breite).
 * Die schlechte Bühne ist mit data-a11y-demo="bad" markiert und wird von axe übersprungen.
 */
export function MiniGoodBad({ title, task, bad, good, badNote, goodNote, inspector = 'announce', enter = true, controls, details, initial = 'bad', onVariant, onReset }: Props) {
  const [variant, setVariant] = useState<Variant>(initial);
  const [run, setRun] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const { lines, note } = useAnnounceLog(stageRef, `${variant}-${run}`);
  const change = useCallback(
    (v: Variant) => {
      setVariant(v);
      onVariant?.(v);
    },
    [onVariant],
  );
  return (
    <MiniPlayground
      title={title}
      task={task}
      controls={
        <>
          <VariantSwitch value={variant} onChange={change} name={`mgb-${title}`} />
          {controls}
        </>
      }
      result={variant === 'bad' ? badNote : goodNote}
      details={details}
      onReset={() => {
        change(initial);
        setRun((r) => r + 1);
        onReset?.();
      }}
    >
      <div ref={stageRef} key={`${variant}-${run}`} className="mgb-stage" data-variant={variant} data-a11y-demo={variant} role="group" aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}>
        {variant === 'bad' ? bad : good}
      </div>
      {inspector === 'announce' && (
        <div className="mgb-inspect">
          <KeyButtons key={`${variant}-${run}`} stageRef={stageRef} enter={enter} onNothing={() => note('Enter gedrückt: Nichts passiert.')} onNoStop={() => note('Tab findet hier nichts.')} />
          <AnnounceBox lines={lines} empty="Drück Tab oder tippe etwas an." />
        </div>
      )}
      {inspector === 'tree' && <TreeBox stageRef={stageRef} watch={`${variant}-${run}`} />}
    </MiniPlayground>
  );
}
