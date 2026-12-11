'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import { Toggle } from '@/components/playground/controls';
import { getDescription, getName, getRole, getStates } from '@/lib/a11y';
import '../../../../styles/demos/screenreader-accessibility-tree.css';

/**
 * Lektion „Screenreader und der Accessibility Tree“: DOM und Baum nebeneinander.
 * Die Vorschau ist echtes DOM (inert, also nicht bedienbar und nicht im echten Baum der Seite).
 * Der Baum daneben wird mit eigenen, vereinfachten Regeln aus diesem DOM berechnet:
 * Rolle, Name und Beschreibung über src/lib/a11y.ts, Verstecken über hidden, display, visibility und aria-hidden.
 */

type Line =
  | { kind: 'node'; depth: number; role: string; name: string; desc: string; states: string[]; level?: number }
  | { kind: 'text'; depth: number; text: string }
  | { kind: 'gone'; depth: number; tag: string; reason: string }
  | { kind: 'flat'; depth: number; tag: string; reason: string };

/** Warum fällt ein Element samt Kindern aus dem Baum? (vereinfacht) */
function hiddenReason(el: Element): string {
  if ((el as HTMLElement).hidden) return 'hidden';
  const style = getComputedStyle(el);
  if (style.display === 'none') return 'display: none';
  if (style.visibility === 'hidden') return 'visibility: hidden';
  if (el.getAttribute('aria-hidden') === 'true') return 'aria-hidden="true"';
  return '';
}

// Rollen, deren Kinder nicht als eigene Knoten erscheinen (der Text steckt schon im Namen)
const LEAF = new Set(['button', 'link', 'heading', 'img', 'textbox', 'checkbox', 'radio']);

function walk(parent: Element, depth: number, out: Line[]) {
  parent.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const text = child.textContent?.replace(/\s+/g, ' ').trim();
      if (text) out.push({ kind: 'text', depth, text });
      return;
    }
    if (child.nodeType !== Node.ELEMENT_NODE) return;
    const el = child as Element;
    const tag = el.localName;
    const reason = hiddenReason(el);
    if (reason) {
      out.push({ kind: 'gone', depth, tag, reason });
      return;
    }
    const role = getRole(el);
    if (role === 'generic' || role === 'presentation') {
      out.push({ kind: 'flat', depth, tag, reason: role === 'generic' ? 'generic' : 'presentation' });
      walk(el, depth, out);
      return;
    }
    const level = /^h([1-6])$/.exec(tag);
    out.push({
      kind: 'node',
      depth,
      role,
      name: getName(el).name,
      desc: getDescription(el),
      states: getStates(el),
      level: level ? Number(level[1]) : undefined,
    });
    if (!LEAF.has(role)) walk(el, depth + 1, out);
  });
}

interface Opts {
  role: boolean;
  label: boolean;
  desc: boolean;
  hidden: boolean;
}

const START: Opts = { role: false, label: false, desc: false, hidden: false };

/** Kompakte DOM-Ansicht wie im Elements-Panel. Neue Attribute werden hervorgehoben. */
function DomView({ o }: { o: Opts }) {
  const attr = (on: boolean, text: string) => (on ? <mark className="srt-attr"> {text}</mark> : null);
  return (
    <pre className="srt-dom">
      {'<h3>Newsletter</h3>\n<div class="btn"'}
      {attr(o.role, 'role="button" tabindex="0"')}
      {attr(o.label, 'aria-label="Newsletter abonnieren"')}
      {attr(o.desc, 'aria-describedby="hint"')}
      {'>Abonnieren</div>\n<p id="hint"'}
      {attr(o.hidden, 'hidden')}
      {'>…</p>'}
    </pre>
  );
}

export default function TreeToggles() {
  const id = useId();
  const hintId = `${id}-hint`;
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLDivElement>(null);
  const hintRef = useRef<HTMLParagraphElement>(null);
  const [o, setO] = useState<Opts>(START);
  const [lines, setLines] = useState<Line[]>([]);
  const [values, setValues] = useState<ComputedValue[]>([]);

  const set = (key: keyof Opts) => (v: boolean) => setO((prev) => ({ ...prev, [key]: v }));

  // Nach jedem Rendern: Baum und Werte aus dem echten DOM neu berechnen
  useEffect(() => {
    const root = rootRef.current;
    const btn = btnRef.current;
    const hint = hintRef.current;
    if (!root || !btn || !hint) return;
    const out: Line[] = [];
    walk(root, 0, out);
    setLines(out);
    setValues([{ label: 'display von p (gemessen)', value: getComputedStyle(hint).display }]);
  }, [o]);

  return (
    <div className="srt-mini">
      <Playground
        title="DOM und Baum"
        task={<p>Schalte Attribute ein und vergleiche.</p>}
        onReset={() => setO(START)}
        controls={
          <div className="srt-toggles">
            <Toggle label="role=button" checked={o.role} onChange={set('role')} />
            <Toggle label="aria-label" checked={o.label} onChange={set('label')} />
            <Toggle label="describedby" checked={o.desc} onChange={set('desc')} />
            <Toggle label="p hidden" checked={o.hidden} onChange={set('hidden')} />
          </div>
        }
        preview={
          <div className="srt-card" data-a11y-demo="bad" ref={rootRef} inert>
            <h3 className="srt-card-h">Newsletter</h3>
            <div
              ref={btnRef}
              className="srt-card-btn"
              role={o.role ? 'button' : undefined}
              tabIndex={o.role ? 0 : undefined}
              aria-label={o.label ? 'Newsletter abonnieren' : undefined}
              aria-describedby={o.desc ? hintId : undefined}
            >
              Abonnieren
            </div>
            <p id={hintId} ref={hintRef} className="srt-card-hint" hidden={o.hidden}>
              Einmal pro Woche, jederzeit kündbar.
            </p>
          </div>
        }
        aside={
          <div className="srt-split">
            <div className="srt-tree-box">
              <p className="srt-tree-title">DOM (dein HTML)</p>
              <DomView o={o} />
            </div>
            <div className="srt-tree-box">
              <p className="srt-tree-title">Accessibility Tree (vereinfachte Regeln)</p>
              <ul className="srt-tree" aria-label="Accessibility Tree, vereinfacht">
                {lines.map((l, i) => (
                  <li key={i} className={`srt-line srt-${l.kind}`} style={{ paddingInlineStart: `${l.depth * 14}px` }}>
                    {l.kind === 'node' && (
                      <>
                        <span className="srt-role">{l.role}</span>
                        {l.name && <span className="srt-name"> „{l.name}“</span>}
                        {l.level && <span className="srt-meta"> Ebene {l.level}</span>}
                        {l.states.length > 0 && <span className="srt-meta"> {l.states.join(', ')}</span>}
                        {l.desc && <span className="srt-desc">Beschreibung: „{l.desc}“</span>}
                      </>
                    )}
                    {l.kind === 'text' && <span className="srt-text">Text „{l.text}“</span>}
                    {l.kind === 'flat' && (
                      <span className="srt-dim">
                        {l.tag}: {l.reason}, aufgelöst
                      </span>
                    )}
                    {l.kind === 'gone' && (
                      <span className="srt-dim">
                        <s>{l.tag}</s> entfernt ({l.reason})
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        }
        computed={values}
        result={<Result o={o} />}
              />
    </div>
  );
}

function Result({ o }: { o: Opts }) {
  if (!o.role) {
    return (
      <p>
        Ein <code>div</code> ohne Rolle ist <code>generic</code>: nur Text, kein Button.
        {(o.label || o.desc) && <> ARIA hilft hier nicht.</>}
      </p>
    );
  }
  return (
    <p>
      Ein Knoten <code>button</code>, Name aus {o.label ? <code>aria-label</code> : 'dem Inhalt'}.
      {o.desc && o.hidden && <> Der Hinweis ist weg, seine Beschreibung bleibt.</>}
      {o.desc && !o.hidden && <> Der Hinweis steht doppelt: als Absatz und als Beschreibung.</>}
    </p>
  );
}
