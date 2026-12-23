'use client';

import {
  useEffect,
  useId,
  useRef,
  useState,
  type FocusEvent as ReactFocusEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { DemoKeys } from '@/components/playground/DemoKeys';
import { Segmented } from '@/components/playground/controls';
import { announce, getRole } from '@/lib/a11y';
import '../../../../styles/playground.css';
import '../../../../styles/demos/menues.css';

/*
 * Demos für accessibility/menues.
 * Alle Messwerte kommen aus dem echten DOM: tabIndex, getClientRects, aria-expanded,
 * document.activeElement, dialog.matches(':modal'). Die Ausgabe im Log ist eine eigene,
 * vereinfachte Berechnung (src/lib/a11y) und keine echte Screenreader-Ausgabe.
 * Kein Fokus wird festgehalten: Tab führt immer aus den Demos hinaus.
 */

/* ================================================================ Hilfen */

function textOf(el: Element): string {
  const t = (el.getAttribute('aria-label') ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
  return t.length > 26 ? `${t.slice(0, 24)}…` : t;
}

/** Kurze Beschreibung für die Messwerte */
function short(el: Element | null, root?: Element | null): string {
  if (!el || el === document.body) return 'body';
  const tag = el.tagName.toLowerCase();
  const role = el.getAttribute('role');
  const outside = root && !root.contains(el) ? ', außerhalb' : '';
  return `${tag}${role ? ` (${role})` : ''} „${textOf(el)}“${outside}`;
}

/** Vereinfachte Ansage beim Fokus */
function say(el: Element): string {
  let text = announce(el);
  if (el.getAttribute('aria-haspopup') === 'menu') text = text.replace('Untermenü', 'öffnet Menü');
  if (el.getAttribute('role') === 'menuitem') {
    const menu = el.closest('[role="menu"]');
    // Nur Einträge dieses Menüs zählen, nicht die eines Untermenüs
    const items = menu ? [...menu.querySelectorAll('[role="menuitem"]')].filter((x) => x.closest('[role="menu"]') === menu) : [];
    const i = items.indexOf(el);
    if (i >= 0) text += `, ${i + 1} von ${items.length}`;
  }
  return text;
}

/** Elemente, die Tab gerade erreicht: fokussierbar, tabIndex >= 0, sichtbar, nicht inert */
function tabStops(root: Element): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('a[href], button, input, select, textarea, [tabindex]')].filter(
    (el) => el.tabIndex >= 0 && !(el as HTMLButtonElement).disabled && el.getClientRects().length > 0 && !el.closest('[inert]'),
  );
}

/** Ruft measure() nach jeder Fokus- oder Attributänderung erneut auf */
function useLive<T>(rootRef: RefObject<HTMLElement | null>, measure: () => T, init: T, key: unknown): T {
  const [value, setValue] = useState<T>(init);
  const fn = useRef(measure);
  useEffect(() => {
    fn.current = measure;
  });
  useEffect(() => {
    let frame = 0;
    const later = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setValue(fn.current()));
    };
    later();
    const root = rootRef.current;
    const mo = new MutationObserver(later);
    if (root) mo.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ['aria-expanded', 'hidden', 'open', 'tabindex'] });
    document.addEventListener('focusin', later);
    document.addEventListener('focusout', later);
    // Hover ändert nur CSS, kein Attribut: deshalb auch bei Mausbewegung neu messen
    root?.addEventListener('mouseover', later);
    root?.addEventListener('mouseout', later);
    return () => {
      cancelAnimationFrame(frame);
      mo.disconnect();
      root?.removeEventListener('mouseover', later);
      root?.removeEventListener('mouseout', later);
      document.removeEventListener('focusin', later);
      document.removeEventListener('focusout', later);
    };
  }, [rootRef, key]);
  return value;
}

interface Line {
  id: number;
  text: string;
}

/** Vereinfachte Ausgabe: Fokuswechsel, geänderter Zustand am fokussierten Element, Statusmeldungen */
function useAnnounceLog(rootRef: RefObject<HTMLElement | null>, key: unknown): Line | null {
  const [line, setLine] = useState<Line | null>(null);
  const counter = useRef(0);
  useEffect(() => {
    setLine(null);
    const root = rootRef.current;
    if (!root) return;
    const push = (text: string) => setLine({ id: ++counter.current, text });
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element;
      if (el && el !== root) push(say(el));
    };
    const mo = new MutationObserver((records) => {
      for (const r of records) {
        const t = r.target instanceof Element ? r.target : r.target.parentElement;
        if (!t) continue;
        if (r.type === 'attributes' && t === document.activeElement) push(say(t));
        const status = t.closest('[role="status"]');
        if (r.type !== 'attributes' && status && status.textContent?.trim()) push(`Statusmeldung: ${status.textContent.trim()}`);
      }
    });
    mo.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['aria-expanded'] });
    root.addEventListener('focusin', onFocus);
    return () => {
      mo.disconnect();
      root.removeEventListener('focusin', onFocus);
    };
  }, [rootRef, key]);
  return line;
}

function Meter({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <dl className="pg-computed mnu-meter">
      {rows.map((r) => (
        <div key={r.label}>
          <dt>{r.label}</dt>
          <dd>
            <span className="pg-num">{r.value}</span>
          </dd>
        </div>
      ))}
    </dl>
  );
}

function Log({ line, empty }: { line: Line | null; empty: ReactNode }) {
  return (
    <div className="mnu-log">
      <p className="mnu-log-title">Zuletzt angesagt, ungefähr</p>
      <p key={line?.id} className={line ? 'mnu-log-line' : 'mnu-log-empty'}>
        {line ? `„${line.text}“` : empty}
      </p>
    </div>
  );
}

function Lab({ title, task, children }: { title: string; task: ReactNode; children: ReactNode }) {
  const id = useId();
  return (
    <section className="gb not-prose mnu-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <h3 id={`${id}-t`} className="gb-title">
          {title}
        </h3>
      </header>
      <p className="gb-task">{task}</p>
      {children}
    </section>
  );
}

function Caret() {
  return (
    <svg className="mnu-caret" viewBox="0 0 12 12" width="12" height="12" aria-hidden="true" focusable="false">
      <path d="M2 4l4 4 4-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/* ================================================================ Bausteine */

const SUB = ['Kameras', 'Objektive', 'Zubehör'] as const;

/** Website-Navigation nach dem APG-Beispiel „Disclosure Navigation Menu“ */
function DisclosureNav({ label }: { label: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [current, setCurrent] = useState('Start');
  const navRef = useRef<HTMLElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Esc: zuerst den Fokus auf den Button, dann zuklappen. So fällt er nie auf body.
  const onKeyDown = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' && open) {
      btnRef.current?.focus();
      setOpen(false);
    }
  };
  // Fokus verlässt die Navigation: zuklappen
  const onBlur = (e: ReactFocusEvent<HTMLElement>) => {
    if (!navRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
  };
  const link = (name: string) => (
    <a
      href={`#${id}-${name}`}
      className="mnu-link"
      aria-current={current === name ? 'page' : undefined}
      onClick={(e: ReactMouseEvent<HTMLAnchorElement>) => {
        e.preventDefault(); // Demo: nicht wirklich navigieren
        setCurrent(name);
      }}
    >
      {name}
    </a>
  );

  return (
    <nav ref={navRef} aria-label={label} className="mnu-nav" onKeyDown={onKeyDown} onBlur={onBlur}>
      <ul className="mnu-top">
        <li>{link('Start')}</li>
        <li className="mnu-has-sub">
          <button
            ref={btnRef}
            type="button"
            className="mnu-top-btn"
            aria-expanded={open}
            aria-controls={`${id}-sub`}
            onClick={() => setOpen((o) => !o)}
          >
            Produkte <Caret />
          </button>
          <ul id={`${id}-sub`} className="mnu-sub" hidden={!open}>
            {SUB.map((n) => (
              <li key={n}>{link(n)}</li>
            ))}
          </ul>
        </li>
        <li>{link('Hilfe')}</li>
      </ul>
    </nav>
  );
}

const ACTIONS = ['Umbenennen', 'Duplizieren', 'Archivieren', 'Löschen'] as const;

/** Menu Button nach APG: Fokus wandert per focus() durch die Einträge */
function ActionMenu() {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [done, setDone] = useState('');
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const itemRefs = useRef<(HTMLLIElement | null)[]>([]);
  const pending = useRef<number | null>(null);

  // Nach dem Öffnen: Fokus auf den gewünschten Eintrag (erst jetzt ist er sichtbar)
  useEffect(() => {
    if (open && pending.current !== null) {
      itemRefs.current[pending.current]?.focus();
      pending.current = null;
    }
  }, [open]);

  const openAt = (i: number) => {
    if (open) return itemRefs.current[i]?.focus();
    pending.current = i;
    setOpen(true);
  };
  const closeToButton = () => {
    btnRef.current?.focus(); // erst Fokus zurück, dann verstecken
    setOpen(false);
  };
  const activate = (i: number) => {
    if (i < 0) return;
    setDone(`${ACTIONS[i]} ausgeführt`);
    closeToButton();
  };

  const onButtonKey = (e: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      openAt(0);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      openAt(ACTIONS.length - 1);
    }
  };

  const onMenuKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const items = itemRefs.current.filter((x): x is HTMLLIElement => x !== null);
    const cur = items.indexOf(document.activeElement as HTMLLIElement);
    const last = items.length - 1;
    const focusAt = (i: number) => items[i]?.focus();
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        focusAt(cur >= last ? 0 : cur + 1);
        break;
      case 'ArrowUp':
        e.preventDefault();
        focusAt(cur <= 0 ? last : cur - 1);
        break;
      case 'Home':
        e.preventDefault();
        focusAt(0);
        break;
      case 'End':
        e.preventDefault();
        focusAt(last);
        break;
      case 'Escape':
        e.preventDefault();
        closeToButton();
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        activate(cur);
        break;
      case 'Tab':
        // Tab verlässt das Menü. Erst nach dem Fokuswechsel zuklappen.
        window.setTimeout(() => setOpen(false), 0);
        break;
      default:
        // Type-ahead: erster Eintrag nach dem aktuellen, der mit dem Zeichen beginnt
        if (e.key.length === 1 && e.key.trim() && !e.ctrlKey && !e.metaKey && !e.altKey) {
          const ch = e.key.toLocaleLowerCase('de');
          for (let k = 1; k <= items.length; k++) {
            const i = (cur + k) % items.length;
            if (ACTIONS[i].toLocaleLowerCase('de').startsWith(ch)) {
              focusAt(i);
              break;
            }
          }
        }
    }
  };

  const onBlur = (e: ReactFocusEvent<HTMLDivElement>) => {
    if (!wrapRef.current?.contains(e.relatedTarget as Node | null)) setOpen(false);
  };

  return (
    <div ref={wrapRef} className="mnu-app" onBlur={onBlur}>
      <div className="mnu-app-bar">
        <span className="mnu-file">Bericht.pdf</span>
        <button
          ref={btnRef}
          id={`${id}-btn`}
          type="button"
          className="mnu-menubtn"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={`${id}-menu`}
          onClick={() => (open ? setOpen(false) : openAt(0))}
          onKeyDown={onButtonKey}
        >
          Aktionen <Caret />
        </button>
      </div>
      <ul id={`${id}-menu`} role="menu" aria-labelledby={`${id}-btn`} className="mnu-menu" hidden={!open} onKeyDown={onMenuKey}>
        {ACTIONS.map((a, i) => (
          <li
            key={a}
            ref={(el) => {
              itemRefs.current[i] = el;
            }}
            role="menuitem"
            tabIndex={-1}
            className="mnu-item"
            onClick={() => activate(i)}
          >
            {a}
          </li>
        ))}
      </ul>
      <p role="status" className="mnu-status">
        {done}
      </p>
    </div>
  );
}

/* ================================================================ 1. Navigation oder App-Menü? */

type Pattern = 'nav' | 'menu';
const PATTERNS = [
  { value: 'nav', label: 'Website-Navigation' },
  { value: 'menu', label: 'App-Menü' },
] as const;

export function NavOrMenuPlayground() {
  const [pattern, setPattern] = useState<Pattern>('nav');
  const [afterEsc, setAfterEsc] = useState('–');
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAfterEsc('–');
    const root = rootRef.current;
    if (!root) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') requestAnimationFrame(() => setAfterEsc(short(document.activeElement, root)));
    };
    root.addEventListener('keydown', onKey);
    return () => root.removeEventListener('keydown', onKey);
  }, [pattern]);

  const live = useLive(
    rootRef,
    () => {
      const root = rootRef.current;
      if (!root) return { stops: '–', expanded: '–' };
      const trigger = root.querySelector('[aria-expanded]');
      return { stops: String(tabStops(root).length), expanded: trigger?.getAttribute('aria-expanded') ?? '–' };
    },
    { stops: '–', expanded: '–' },
    pattern,
  );
  const line = useAnnounceLog(rootRef, pattern);

  return (
    <Lab
      title="Navigation oder App-Menü?"
      task={
        <>
          Mit <kbd>Tab</kbd> hinein, <kbd>Enter</kbd> öffnet, <kbd>Esc</kbd> schließt. Vergleiche die Tab-Stopps.
        </>
      }
    >
      <div className="mnu-controls">
        <Segmented label="Muster" value={pattern} options={PATTERNS} onChange={setPattern} />
      </div>
      <div ref={rootRef} className="gb-stage mnu-stage" data-a11y-demo="good">
        {pattern === 'nav' ? <DisclosureNav key="nav" label="Shop" /> : <ActionMenu key="menu" />}
      </div>
      <DemoKeys stageRef={rootRef} keys={pattern === 'nav' ? ['Tab', 'Enter', 'Esc'] : ['Tab', 'Enter', '↓', '↑', 'Esc']} />
      <Meter
        rows={[
          { label: 'Tab-Stopps jetzt', value: live.stops },
          { label: 'aria-expanded', value: live.expanded },
          { label: 'Fokus nach Esc', value: afterEsc },
        ]}
      />
      <Log line={line} empty="Noch nichts. Drück Tab." />
    </Lab>
  );
}

/* ================================================================ 2. Hover-Menü mit role="menu" */

function HoverOnlyNav() {
  const id = useId();
  const stop = (e: ReactMouseEvent<HTMLAnchorElement>) => e.preventDefault();
  const item = (name: string, extra?: Record<string, string>) => (
    <a role="menuitem" href={`#${id}-${name}`} className="mnu-link" onClick={stop} {...extra}>
      {name}
    </a>
  );
  return (
    <nav aria-label="Shop, Hover-Menü" className="mnu-nav">
      {/* Absichtlich schlecht: role="menu" ohne Pfeiltasten, Untermenü nur bei :hover */}
      <ul role="menu" className="mnu-top">
        <li role="none">{item('Start')}</li>
        <li role="none" className="mnu-has-sub mnu-hover">
          <a role="menuitem" aria-haspopup="true" href={`#${id}-produkte`} className="mnu-link" onClick={stop}>
            Produkte <Caret />
          </a>
          <ul role="menu" className="mnu-sub mnu-sub--hover">
            {SUB.map((n) => (
              <li key={n} role="none">
                {item(n)}
              </li>
            ))}
          </ul>
        </li>
        <li role="none">{item('Hilfe')}</li>
      </ul>
    </nav>
  );
}

const STAGE_VARIANTS = [
  { value: 'bad', label: 'Schlecht: Hover' },
  { value: 'good', label: 'Gut: Disclosure' },
] as const;

export function HoverMenuLab() {
  const [variant, setVariant] = useState<'bad' | 'good'>('bad');
  const [reached, setReached] = useState<string[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setReached([]);
    const root = rootRef.current;
    if (!root) return;
    const onFocus = (e: FocusEvent) => {
      const el = e.target as Element;
      if (el.closest('.mnu-sub')) {
        const name = textOf(el);
        setReached((r) => (r.includes(name) ? r : [...r, name]));
      }
    };
    root.addEventListener('focusin', onFocus);
    return () => root.removeEventListener('focusin', onFocus);
  }, [variant]);

  const live = useLive(
    rootRef,
    () => {
      const root = rootRef.current;
      const first = root?.querySelector('a');
      return {
        visible: root ? String([...root.querySelectorAll('.mnu-sub a')].filter((a) => a.getClientRects().length > 0).length) : '–',
        role: first ? getRole(first) : '–',
      };
    },
    { visible: '–', role: '–' },
    variant,
  );

  return (
    <Lab
      title="Hover-Menü oder Disclosure"
      task={
        <>
          Erreichst du „Objektive“ mit <kbd>Tab</kbd> und <kbd>Enter</kbd>? Danach mit der Maus.
        </>
      }
    >
      <div className="mnu-controls">
        <Segmented label="Variante" value={variant} options={STAGE_VARIANTS} onChange={setVariant} />
      </div>
      <div ref={rootRef} className="gb-stage mnu-stage" data-a11y-demo={variant}>
        {variant === 'bad' ? <HoverOnlyNav key="bad" /> : <DisclosureNav key="good" label="Shop, Disclosure" />}
      </div>
      <DemoKeys stageRef={rootRef} keys={['Tab', 'Enter']} />
      <p className={`mnu-verdict mnu-verdict--${variant}`}>
        {variant === 'bad' ? (
          <>
            Nur bei <code>:hover</code>, <code>role=&quot;menu&quot;</code> ohne Pfeiltasten.
          </>
        ) : (
          <>
            Button mit <code>aria-expanded</code>, Links bleiben Links.
          </>
        )}
      </p>
      <Meter
        rows={[
          { label: 'Unterpunkte mit Fokus', value: `${reached.length} von ${SUB.length}` },
          { label: 'Unterpunkte sichtbar', value: `${live.visible} von ${SUB.length}` },
          { label: 'Rolle von „Start“', value: live.role },
        ]}
      />
    </Lab>
  );
}

/* ================================================================ 3. Hamburger-Menü */

type Panel = 'disclosure' | 'dialog';
const PANELS = [
  { value: 'disclosure', label: 'Aufklappen' },
  { value: 'dialog', label: 'Modaler Dialog' },
] as const;
const PANEL_KEYS = ['Tab', 'Enter', 'Esc'] as const;
const MAIN_LINKS = ['Start', 'Produkte', 'Angebote', 'Hilfe'] as const;

function Burger() {
  return (
    <svg viewBox="0 0 20 20" width="18" height="18" aria-hidden="true" focusable="false">
      <path d="M3 5h14M3 10h14M3 15h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}

export function HamburgerPlayground() {
  const id = useId();
  const [panel, setPanel] = useState<Panel>('disclosure');
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const dlgRef = useRef<HTMLDialogElement>(null);

  // Muster gewechselt: alles zu
  useEffect(() => {
    if (dlgRef.current?.open) dlgRef.current.close();
    setOpen(false);
  }, [panel]);

  const toggle = () => {
    if (panel === 'dialog') {
      dlgRef.current?.showModal(); // sperrt den Rest, Fokus geht hinein
      setOpen(true);
    } else setOpen((o) => !o);
  };
  const onNavKey = (e: ReactKeyboardEvent<HTMLElement>) => {
    if (e.key === 'Escape' && open) {
      btnRef.current?.focus();
      setOpen(false);
    }
  };
  const stop = (e: ReactMouseEvent<HTMLAnchorElement>) => {
    e.preventDefault(); // Demo: nicht navigieren
    if (panel === 'dialog') dlgRef.current?.close();
  };
  const links = (
    <ul className="mnu-phone-list">
      {MAIN_LINKS.map((n) => (
        <li key={n}>
          <a href={`#${id}-${n}`} className="mnu-link" onClick={stop}>
            {n}
          </a>
        </li>
      ))}
    </ul>
  );

  const live = useLive(
    rootRef,
    () => {
      const btn = btnRef.current;
      const modal = dlgRef.current?.matches(':modal') ?? false;
      return {
        expanded: btn?.getAttribute('aria-expanded') ?? '–',
        focus: short(document.activeElement),
        rest: modal ? 'nein (inert)' : 'ja',
      };
    },
    { expanded: '–', focus: '–', rest: '–' },
    panel,
  );

  return (
    <Lab
      title="Hamburger-Menü"
      task={
        <>
          <kbd>Enter</kbd> öffnet, <kbd>Esc</kbd> schließt. Erreichst du bei offenem Menü „Sommerangebote“?
        </>
      }
    >
      <div className="mnu-controls">
        <Segmented label="Panel als" value={panel} options={PANELS} onChange={setPanel} />
      </div>
      <div ref={rootRef} className="gb-stage mnu-stage mnu-phone-stage" data-a11y-demo="good">
        <div className="mnu-phone">
          {panel === 'disclosure' ? (
            <nav aria-label="Hauptmenü" className="mnu-phone-nav" onKeyDown={onNavKey}>
              <div className="mnu-phone-bar">
                <span className="mnu-logo">Shop</span>
                <button
                  ref={btnRef}
                  type="button"
                  className="mnu-burger"
                  aria-expanded={open}
                  aria-controls={`${id}-list`}
                  onClick={toggle}
                >
                  <Burger /> Menü
                </button>
              </div>
              <div id={`${id}-list`} hidden={!open}>
                {links}
              </div>
            </nav>
          ) : (
            <>
              <div className="mnu-phone-bar">
                <span className="mnu-logo">Shop</span>
                <button
                  ref={btnRef}
                  type="button"
                  className="mnu-burger"
                  aria-haspopup="dialog"
                  aria-expanded={open}
                  aria-controls={`${id}-dlg`}
                  onClick={toggle}
                >
                  <Burger /> Menü
                </button>
              </div>
              <dialog
                ref={dlgRef}
                id={`${id}-dlg`}
                className="mnu-sheet"
                aria-label="Menü"
                onClose={() => {
                  setOpen(false);
                  btnRef.current?.focus(); // Fokus sicher zurück zum Auslöser
                }}
              >
                <button type="button" className="mnu-sheet-close" onClick={() => dlgRef.current?.close()}>
                  Menü schließen
                </button>
                <nav aria-label="Hauptmenü">{links}</nav>
                <DemoKeys stageRef={rootRef} keys={PANEL_KEYS} inside />
              </dialog>
            </>
          )}
          <p className="mnu-phone-main">
            Neu im Shop:{' '}
            <a href={`#${id}-sommer`} className="mnu-link mnu-inline" onClick={(e) => e.preventDefault()}>
              Sommerangebote
            </a>
          </p>
        </div>
      </div>
      <DemoKeys stageRef={rootRef} keys={PANEL_KEYS} />
      <Meter
        rows={[
          { label: 'aria-expanded', value: live.expanded },
          { label: 'Fokus jetzt', value: live.focus },
          { label: 'Rest bedienbar', value: live.rest },
        ]}
      />
    </Lab>
  );
}
