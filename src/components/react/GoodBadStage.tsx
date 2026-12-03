'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { announce, buildTree, roleLabel, type A11yNode } from '../../lib/a11y';
import { Icon } from './Icon';

export type Variant = 'bad' | 'good';

interface Props {
  title: string;
  /** Was soll man ausprobieren? */
  task: ReactNode;
  bad: ReactNode;
  good: ReactNode;
  badNote: ReactNode;
  goodNote: ReactNode;
  /** Rechte Spalte: Screenreader-Ansage beim Fokus, Accessibility Tree oder eigener Inhalt */
  inspector?: 'announce' | 'tree' | 'none';
  /** Eigener Inhalt unter der Bühne, bekommt die aktuelle Variante */
  footer?: (variant: Variant) => ReactNode;
  initial?: Variant;
  /** Bühne dunkel statt hell */
  dark?: boolean;
}

/**
 * Bühne für Gut/Schlecht-Demos. Die schlechte Variante ist absichtlich fehlerhaft,
 * bleibt aber in ihrem Rahmen: Man kann sie jederzeit per Umschalter verlassen.
 */
export default function GoodBadStage({ title, task, bad, good, badNote, goodNote, inspector = 'announce', footer, initial = 'bad', dark = false }: Props) {
  const [variant, setVariant] = useState<Variant>(initial);
  const stageRef = useRef<HTMLDivElement>(null);
  const id = useId();

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            {title}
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

      <div className="gb-task">{task}</div>

      <div className={`gb-body ${inspector === 'none' ? 'gb-body--single' : ''}`}>
        <div
          ref={stageRef}
          className={`gb-stage ${dark ? 'gb-stage--dark' : ''}`}
          data-variant={variant}
          data-a11y-demo={variant}
          role="group"
          aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}
        >
          <span className={`gb-badge gb-badge--${variant}`} aria-hidden="true">
            <Icon name={variant === 'bad' ? 'cross' : 'check'} size={13} strokeWidth={3} />
            {variant === 'bad' ? 'Schlecht' : 'Gut'}
          </span>
          <div key={variant} className="gb-stage-inner">
            {variant === 'bad' ? bad : good}
          </div>
        </div>
        {inspector === 'announce' && <AnnounceLog stageRef={stageRef} variant={variant} />}
        {inspector === 'tree' && <TreeView stageRef={stageRef} variant={variant} />}
      </div>

      <div className={`gb-note gb-note--${variant}`}>
        <span className={`verdict verdict-${variant}`}>
          <Icon name={variant === 'bad' ? 'cross' : 'check'} size={16} strokeWidth={2.5} />
          {variant === 'bad' ? 'Was hier schiefläuft' : 'Was hier gut läuft'}
        </span>
        <div className="mt-1">{variant === 'bad' ? badNote : goodNote}</div>
      </div>
      {footer?.(variant)}
    </section>
  );
}

/* ---------------------------------------------------------------- Screenreader-Log */

function AnnounceLog({ stageRef, variant }: { stageRef: React.RefObject<HTMLDivElement | null>; variant: Variant }) {
  const [lines, setLines] = useState<{ id: number; text: string }[]>([]);
  const counter = useRef(0);

  useEffect(() => {
    setLines([]);
    const stage = stageRef.current;
    if (!stage) return;
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element;
      if (!el || el === stage) return;
      const text = announce(el);
      setLines((l) => [...l.slice(-7), { id: ++counter.current, text }]);
    };
    const onInput = (e: Event) => {
      const el = e.target as HTMLInputElement;
      if (el.type === 'checkbox' || el.type === 'radio') {
        setLines((l) => [...l.slice(-7), { id: ++counter.current, text: announce(el) }]);
      }
    };
    stage.addEventListener('focusin', onFocus);
    stage.addEventListener('change', onInput);
    return () => {
      stage.removeEventListener('focusin', onFocus);
      stage.removeEventListener('change', onInput);
    };
  }, [stageRef, variant]);

  return (
    <div className="gb-inspector">
      <p className="gb-inspector-title">
        <Icon name="speaker" size={16} /> So ungefähr klingt es im Screenreader
      </p>
      {lines.length === 0 ? (
        <p className="gb-inspector-empty">
          Klicke in die Demo und drücke <span className="whitespace-nowrap"><kbd>Tab</kbd>.</span> Hier erscheint, was vorgelesen würde.
        </p>
      ) : (
        <ol className="gb-log">
          {lines.map((l, i) => (
            <li key={l.id} data-latest={i === lines.length - 1 || undefined}>
              „{l.text}“
            </li>
          ))}
        </ol>
      )}
      <p className="gb-inspector-foot">Vereinfacht. Echte Screenreader formulieren je nach Programm etwas anders.</p>
    </div>
  );
}

/* ---------------------------------------------------------------- Accessibility Tree */

function TreeView({ stageRef, variant }: { stageRef: React.RefObject<HTMLDivElement | null>; variant: Variant }) {
  const [tree, setTree] = useState<A11yNode[]>([]);

  useEffect(() => {
    const stage = stageRef.current?.querySelector('.gb-stage-inner');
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
  }, [stageRef, variant]);

  const interesting = countMeaningful(tree);

  return (
    <div className="gb-inspector">
      <p className="gb-inspector-title">
        <Icon name="list" size={16} /> Accessibility Tree
      </p>
      <p className="gb-inspector-foot mt-0 mb-3">Das „sieht“ ein Screenreader: Rolle und Name. {interesting === 0 ? 'Hier: nur loser Text.' : ''}</p>
      <ul className="gb-tree">
        {tree.map((n, i) => (
          <TreeNode key={i} node={n} />
        ))}
      </ul>
    </div>
  );
}

function countMeaningful(nodes: A11yNode[]): number {
  return nodes.reduce((sum, n) => sum + (n.role !== 'text' ? 1 : 0) + countMeaningful(n.children), 0);
}

function TreeNode({ node }: { node: A11yNode }) {
  const isText = node.role === 'text';
  return (
    <li>
      <span className={`gb-tree-row ${isText ? 'is-text' : ''} ${node.missingName ? 'is-missing' : ''}`}>
        {!isText && (
          <span className="gb-tree-role">
            {node.role === 'heading' ? `Überschrift ${node.level ?? ''}` : roleLabel(node.role)}
          </span>
        )}
        <span className="gb-tree-name">{isText ? `„${node.name}“` : node.name ? `„${node.name}“` : node.missingName ? 'kein Name!' : ''}</span>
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
