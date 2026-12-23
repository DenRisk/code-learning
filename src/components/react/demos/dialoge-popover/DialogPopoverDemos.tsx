'use client';

import { useCallback, useEffect, useId, useRef, useState, type Dispatch, type ReactNode, type RefObject, type SetStateAction } from 'react';
import { DemoKeys, isKeyFocus } from '@/components/playground/DemoKeys';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/playground.css';
import '../../../../styles/demos/dialoge-popover.css';

/*
 * Demos für accessibility/dialoge-popover (Präfix .dpo-).
 * Alle Messwerte liest die Seite aus dem echten Browser: document.activeElement, focus() auf ein
 * Element dahinter, :modal und :popover-open, getComputedStyle, getBoundingClientRect.
 * Rolle und Name sind vereinfacht berechnet (nur role, aria-labelledby, aria-label).
 * Die schlechten Varianten halten den Fokus nie fest und haben einen Ausweg.
 * Tastatur-Handler an document reagieren nur auf Escape und nur, solange die Demo etwas offen hat.
 * Die Tasten zum Antippen stehen noch einmal in jeder Ebene, die den Rest sperrt oder beim Tippen daneben schließt.
 */

/* ================================================================ Hilfen */

function shortText(el: Element): string {
  const raw = el.getAttribute('aria-label') ?? el.textContent ?? '';
  const t = raw.replace(/\s+/g, ' ').trim();
  return t.length > 24 ? `${t.slice(0, 23)}…` : t;
}

// Buttons stehen ohne Art da, damit der Messwert am Handy in eine Zeile passt
const KINDS: Record<string, string> = { button: '', dialog: 'Dialog', a: 'Link' };

/** Kurze Beschreibung des fokussierten Elements */
function describe(el: Element | null): string {
  if (!el || el === document.body || el === document.documentElement) return 'body (verloren)';
  const tag = el.tagName.toLowerCase();
  if (el instanceof HTMLInputElement && el.type === 'checkbox') return 'Checkbox';
  if (tag === 'h4') return 'Überschrift';
  const kind = KINDS[tag];
  // Container wie main oder section: nur der Tag, kein Textinhalt
  if (kind === undefined) return tag;
  const name = shortText(el);
  return [kind, name && `„${name}“`].filter(Boolean).join(' ') || tag;
}

/** Vereinfacht: Rolle aus role oder dialog-Element, Name aus aria-labelledby oder aria-label */
function roleAndName(el: Element | null): string {
  if (!el) return '–';
  const role = el.getAttribute('role') ?? (el.tagName === 'DIALOG' ? 'dialog' : null);
  let name = '';
  const ids = el.getAttribute('aria-labelledby');
  if (ids) {
    name = ids
      .split(/\s+/)
      .map((id) => document.getElementById(id)?.textContent ?? '')
      .join(' ')
      .trim();
  }
  if (!name) name = el.getAttribute('aria-label')?.trim() ?? '';
  if (!role) return 'keine Rolle, kein Name';
  return name ? `${role} „${name}“` : `${role}, kein Name`;
}

/** Versucht, ein Element per Skript zu fokussieren. Gibt den Fokus danach zurück. */
function canFocus(target: HTMLElement | null, restore: Element | null): boolean {
  if (!target) return false;
  target.focus({ preventScroll: true });
  const ok = document.activeElement === target;
  if (ok && restore instanceof HTMLElement) {
    // Safari fokussiert Buttons beim Klick nicht: Dann war body aktiv, und das Ziel gibt den Fokus wieder ab
    if (restore === document.body) target.blur();
    else restore.focus({ preventScroll: true });
  }
  return ok;
}

function Meter({ rows }: { rows: { label: string; value: string }[] }) {
  return (
    <div className="dpo-meter">
      <dl className="pg-computed">
        {rows.map((r) => (
          <div key={r.label}>
            <dt>{r.label}</dt>
            <dd>
              <span className="pg-num">{r.value}</span>
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

/* ================================================================ 1. Dialog-Labor */

const FILES = ['Rechnung.pdf', 'Urlaub.jpg', 'Notizen.txt'];

interface DialogMeasure {
  roleName: string;
  afterOpen: string;
  background: string;
  afterClose: string;
}
const EMPTY_DIALOG: DialogMeasure = { roleName: '–', afterOpen: '–', background: '–', afterClose: '–' };
type SetDialogMeasure = Dispatch<SetStateAction<DialogMeasure>>;

const DIALOG_KEYS = ['Tab', 'Enter', 'Esc'] as const;
const VARIANTS = [
  { value: 'bad', label: 'Schlecht: div' },
  { value: 'good', label: 'Gut: dialog' },
] as const;

export function DialogLab() {
  const id = useId();
  const [variant, setVariant] = useState<'bad' | 'good'>('bad');
  const [m, setM] = useState<DialogMeasure>(EMPTY_DIALOG);
  const stage = useRef<HTMLDivElement>(null);
  return (
    <section className="gb not-prose dpo-lab" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <h3 id={`${id}-title`} className="gb-title">
          Dialog-Labor: Datei löschen
        </h3>
      </header>
      <p className="gb-task">
        Lösch per Tastatur, auch mal mit <kbd>Esc</kbd>.
      </p>
      <div className="dpo-controls">
        <Segmented label="Variante" value={variant} options={VARIANTS} onChange={setVariant} />
      </div>
      <div ref={stage} className="gb-stage dpo-stage dpo-dlg-stage" data-a11y-demo={variant}>
        {variant === 'bad' ? <BadFiles key="bad" onMeasure={setM} /> : <GoodFiles key="good" onMeasure={setM} stageRef={stage} />}
      </div>
      <DemoKeys stageRef={stage} keys={DIALOG_KEYS} />
      <p className={`dpo-verdict dpo-verdict--${variant}`}>
        {variant === 'bad' ? (
          <>
            <code>div</code> ohne Rolle und Namen, kein <kbd>Esc</kbd>, Fokus bleibt dahinter und geht verloren.
          </>
        ) : (
          <>
            <code>alertdialog</code> + <code>showModal()</code>: Start auf „Abbrechen“, Fokus kommt sicher an.
          </>
        )}
      </p>
      <Meter
        rows={[
          { label: 'Rolle', value: m.roleName },
          { label: 'Fokus offen', value: m.afterOpen },
          { label: 'Liste per focus()', value: m.background },
          { label: 'Fokus danach', value: m.afterClose },
        ]}
      />
    </section>
  );
}

function FileList({
  files,
  onDelete,
  triggerRef,
  headingRef,
  headingId,
  extra,
}: {
  extra?: ReactNode;
  files: string[];
  onDelete: (file: string) => void;
  triggerRef?: (file: string, el: HTMLButtonElement | null) => void;
  headingRef?: React.Ref<HTMLHeadingElement>;
  headingId?: string;
}) {
  return (
    <>
      <div className="dpo-list-head">
        <h4 className="dpo-list-title" id={headingId} ref={headingRef} tabIndex={headingRef ? -1 : undefined}>
          Meine Dateien ({files.length})
        </h4>
        {extra}
      </div>
      {files.length === 0 ? (
        <p className="dpo-empty">Keine Dateien mehr.</p>
      ) : (
        <ul className="dpo-files">
          {files.map((f) => (
            <li key={f}>
              <span>{f}</span>
              <button
                type="button"
                className="dpo-btn dpo-btn--danger"
                aria-label={`${f} löschen`}
                ref={triggerRef ? (el) => triggerRef(f, el) : undefined}
                onClick={() => onDelete(f)}
              >
                Löschen
              </button>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

/* ---------------------------------------------------------------- Schlecht */

function BadFiles({ onMeasure }: { onMeasure: SetDialogMeasure }) {
  const [files, setFiles] = useState(FILES);
  const [pending, setPending] = useState<string | null>(null);
  const overlay = useRef<HTMLDivElement>(null);
  const reset = useRef<HTMLButtonElement>(null);

  useEffect(() => onMeasure(EMPTY_DIALOG), [onMeasure]);

  // Nach dem Öffnen messen: Wo ist der Fokus, kommt man an die Liste dahinter?
  useEffect(() => {
    if (!pending) return;
    const frame = requestAnimationFrame(() => {
      const before = document.activeElement;
      const reachable = canFocus(reset.current, before);
      onMeasure((p) => ({
        ...p,
        roleName: roleAndName(overlay.current),
        afterOpen: describe(before),
        background: reachable ? 'erreichbar' : 'gesperrt',
        afterClose: '–',
      }));
    });
    return () => cancelAnimationFrame(frame);
  }, [pending, onMeasure]);

  const close = (remove: boolean) => {
    if (remove && pending) setFiles((f) => f.filter((x) => x !== pending));
    setPending(null);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => onMeasure((p) => ({ ...p, afterClose: describe(document.activeElement) }))),
    );
  };

  return (
    <div className="dpo-files-wrap">
      <FileList
        files={files}
        onDelete={setPending}
        extra={
          <button type="button" ref={reset} className="dpo-btn dpo-btn--small" onClick={() => setFiles(FILES)}>
            Zurücksetzen
          </button>
        }
      />
      {pending && (
        <div className="dpo-fake-overlay">
          <div className="dpo-fake" ref={overlay}>
            <p className="dpo-fake-title">Wirklich löschen?</p>
            <p>{pending} ist dann weg.</p>
            <div className="dpo-actions">
              <div className="dpo-btn" onClick={() => close(false)}>
                Abbrechen
              </div>
              <div className="dpo-btn dpo-btn--solid" onClick={() => close(true)}>
                Löschen
              </div>
            </div>
          </div>
          {/* Kein Teil des Musters: echter Ausweg, damit die Demo niemanden festhält */}
          <button type="button" className="dpo-exit" onClick={() => close(false)}>
            Notausgang: schließen
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Gut */

function GoodFiles({ onMeasure, stageRef }: { onMeasure: SetDialogMeasure; stageRef: RefObject<HTMLElement | null> }) {
  const id = useId();
  const [files, setFiles] = useState(FILES);
  const [pending, setPending] = useState<string | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const reset = useRef<HTMLButtonElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  // Wohin der Fokus nach dem Löschen soll. Wird nach dem Rendern ausgeführt.
  const focusAfterDelete = useRef<string | null>(null);

  useEffect(() => onMeasure(EMPTY_DIALOG), [onMeasure]);

  const setTrigger = useCallback((file: string, el: HTMLButtonElement | null) => {
    if (el) triggers.current.set(file, el);
    else triggers.current.delete(file);
  }, []);

  const open = (file: string) => {
    const d = dialog.current;
    if (!d) return;
    setPending(file);
    d.returnValue = '';
    d.showModal();
    // Bestätigung einer Löschung: Startfokus auf die harmlosere Wahl
    cancel.current?.focus();
    const before = document.activeElement;
    const reachable = canFocus(reset.current, before);
    onMeasure({
      roleName: roleAndName(d),
      afterOpen: describe(before),
      background: reachable ? 'erreichbar' : 'gesperrt (inert)',
      afterClose: '–',
    });
  };

  const onClose = () => {
    const d = dialog.current;
    const file = pending;
    setPending(null);
    if (d?.returnValue === 'delete' && file) {
      const index = files.indexOf(file);
      const rest = files.filter((f) => f !== file);
      // Der Auslöser verschwindet: nächste Datei, sonst vorherige, sonst die Überschrift
      focusAfterDelete.current = rest[index] ?? rest[index - 1] ?? '__heading';
      setFiles(rest);
      return;
    }
    // Abbrechen oder Esc: zurück zum Auslöser (der Browser macht das auch, sicher ist sicher)
    if (file) triggers.current.get(file)?.focus();
    requestAnimationFrame(() => onMeasure((p) => ({ ...p, afterClose: describe(document.activeElement) })));
  };

  useEffect(() => {
    const target = focusAfterDelete.current;
    if (!target) return;
    focusAfterDelete.current = null;
    (target === '__heading' ? heading.current : triggers.current.get(target))?.focus();
    onMeasure((p) => ({ ...p, afterClose: describe(document.activeElement) }));
  }, [files, onMeasure]);

  return (
    <div className="dpo-files-wrap">
      <FileList
        files={files}
        onDelete={open}
        triggerRef={setTrigger}
        headingRef={heading}
        headingId={`${id}-list`}
        extra={
          <button type="button" ref={reset} className="dpo-btn dpo-btn--small" onClick={() => setFiles(FILES)}>
            Zurücksetzen
          </button>
        }
      />
      <dialog
        ref={dialog}
        className="dpo-dialog"
        role="alertdialog"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        onClose={onClose}
      >
        <h4 id={`${id}-t`} className="dpo-fake-title">
          Datei löschen?
        </h4>
        <p id={`${id}-d`}>{pending ?? 'Die Datei'} wird endgültig gelöscht.</p>
        <form method="dialog" className="dpo-actions">
          <button ref={cancel} value="cancel" className="dpo-btn">
            Abbrechen
          </button>
          <button value="delete" className="dpo-btn dpo-btn--solid">
            Löschen
          </button>
        </form>
        <DemoKeys stageRef={stageRef} keys={DIALOG_KEYS} inside />
      </dialog>
    </div>
  );
}

/* ================================================================ 2. Popover oder Dialog? */

type OpenMode = 'popover' | 'show' | 'modal';

const MODES = [
  { value: 'popover', label: 'popover' },
  { value: 'show', label: 'show()' },
  { value: 'modal', label: 'showModal()' },
] as const;

interface LayerMeasure {
  state: string;
  afterOpen: string;
  background: string;
  esc: string;
  afterClose: string;
}
const EMPTY_LAYER: LayerMeasure = { state: '–', afterOpen: '–', background: '–', esc: '–', afterClose: '–' };

export function PopoverLab() {
  const id = useId();
  const [mode, setMode] = useState<OpenMode>('popover');
  const [m, setM] = useState<LayerMeasure>(EMPTY_LAYER);
  const layer = useRef<HTMLElement | null>(null);
  const stage = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const behind = useRef<HTMLButtonElement>(null);

  const isOpen = () => {
    const el = layer.current;
    if (!el) return false;
    return el instanceof HTMLDialogElement ? el.open : el.matches(':popover-open');
  };

  const measureOpen = useCallback(() => {
    const el = layer.current;
    if (!el) return;
    const modal = el.matches(':modal');
    const popoverOpen = el.matches(':popover-open');
    const before = document.activeElement;
    const reachable = canFocus(behind.current, before);
    setM({
      state: modal ? ':modal passt' : popoverOpen ? ':popover-open passt, nicht :modal' : 'offen, nicht :modal',
      afterOpen: describe(before),
      background: reachable ? 'ja' : 'nein, inert',
      esc: 'noch nicht gedrückt',
      afterClose: '–',
    });
  }, []);

  const measureClose = useCallback(() => {
    requestAnimationFrame(() => setM((p) => ({ ...p, afterClose: describe(document.activeElement) })));
  }, []);

  // Neue Variante: alles schließen, Messwerte leeren
  useEffect(() => {
    setM(EMPTY_LAYER);
    const el = layer.current;
    if (!el) return;
    const onToggle = (e: Event) => {
      const state = (e as ToggleEvent).newState;
      if (state === 'open') measureOpen();
      else measureClose();
    };
    if (mode === 'popover') el.addEventListener('toggle', onToggle);
    else el.addEventListener('close', measureClose);
    return () => {
      el.removeEventListener('toggle', onToggle);
      el.removeEventListener('close', measureClose);
      if (el instanceof HTMLDialogElement && el.open) el.close();
      if (!(el instanceof HTMLDialogElement) && el.matches(':popover-open')) el.hidePopover();
    };
  }, [mode, measureOpen, measureClose]);

  // Escape nur beobachten, nie abfangen: Schließt der Browser die Ebene?
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || !isOpen()) return;
      setTimeout(() => setM((p) => ({ ...p, esc: isOpen() ? 'nein, bleibt offen' : 'ja, geschlossen' })), 0);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, []);

  const openDialog = () => {
    const d = layer.current;
    if (!(d instanceof HTMLDialogElement) || d.open) return;
    if (mode === 'modal') d.showModal();
    else d.show();
    measureOpen();
  };

  const content = (
    <>
      <h4 id={`${id}-t`} className="dpo-fake-title">
        Filter
      </h4>
      <label className="dpo-check">
        <input type="checkbox" /> Nur reduzierte Artikel
      </label>
    </>
  );

  return (
    <section className="gb not-prose dpo-lab" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <h3 id={`${id}-title`} className="gb-title">
          Popover oder Dialog?
        </h3>
      </header>
      <p className="gb-task">
        Öffne den Filter, drück <kbd>Tab</kbd> und dann <kbd>Esc</kbd>. Vergleich die drei Wege.
      </p>
      <div className="dpo-controls">
        <Segmented label="Öffnen mit" value={mode} options={MODES} onChange={setMode} />
      </div>
      <div ref={stage} className="gb-stage dpo-stage" data-a11y-demo="good">
        <div className="dpo-row">
          {mode === 'popover' ? (
            <button type="button" ref={trigger} className="dpo-btn dpo-btn--solid" popoverTarget={`${id}-layer`}>
              Filter öffnen
            </button>
          ) : (
            <button type="button" ref={trigger} className="dpo-btn dpo-btn--solid" onClick={openDialog}>
              Filter öffnen
            </button>
          )}
          <button type="button" ref={behind} className="dpo-btn">
            Zur Liste
          </button>
        </div>
        {mode === 'popover' ? (
          <div
            key="popover"
            id={`${id}-layer`}
            ref={(el) => {
              layer.current = el;
            }}
            popover="auto"
            role="dialog"
            aria-labelledby={`${id}-t`}
            className="dpo-layer dpo-layer--popover"
          >
            {content}
            <button type="button" className="dpo-btn" popoverTarget={`${id}-layer`} popoverTargetAction="hide">
              Fertig
            </button>
            <DemoKeys stageRef={stage} keys={DIALOG_KEYS} inside />
          </div>
        ) : (
          <dialog
            key={mode}
            ref={(el) => {
              layer.current = el;
            }}
            aria-labelledby={`${id}-t`}
            className={`dpo-layer ${mode === 'show' ? 'dpo-layer--inline' : 'dpo-layer--modal'}`}
          >
            {content}
            <button type="button" className="dpo-btn" onClick={() => (layer.current as HTMLDialogElement | null)?.close()}>
              Fertig
            </button>
            {mode === 'modal' && <DemoKeys stageRef={stage} keys={DIALOG_KEYS} inside />}
          </dialog>
        )}
      </div>
      <DemoKeys stageRef={stage} keys={DIALOG_KEYS} />
      <Meter
        rows={[
          { label: 'Zustand', value: m.state },
          { label: 'Fokus nach dem Öffnen', value: m.afterOpen },
          { label: '„Zur Liste“ per focus() erreichbar?', value: m.background },
          { label: 'Esc schließt?', value: m.esc },
          { label: 'Fokus nach dem Schließen', value: m.afterClose },
        ]}
      />
    </section>
  );
}

/* ================================================================ 3. Tooltip-Labor */

type TipMode = 'title' | 'css' | 'apg';

const TIP_MODES = [
  { value: 'title', label: 'title' },
  { value: 'css', label: 'CSS :hover' },
  { value: 'apg', label: 'APG-Tooltip' },
] as const;

const TIP_TEXT = 'Nur für dich sichtbar, bis du veröffentlichst.';

interface TipMeasure {
  visible: string;
  description: string;
  gap: string;
  last: string;
}

export function TooltipLab() {
  const id = useId();
  const [mode, setMode] = useState<TipMode>('apg');
  const [open, setOpen] = useState(false);
  const [m, setM] = useState<TipMeasure>({ visible: '–', description: '–', gap: '–', last: '–' });
  const stage = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const tip = useRef<HTMLSpanElement>(null);
  const hovering = useRef(false);
  const wasVisible = useRef(false);

  const tipVisible = useCallback(() => {
    const t = tip.current;
    if (!t) return null;
    return getComputedStyle(t).display !== 'none';
  }, []);

  const measure = useCallback(() => {
    const b = button.current;
    if (!b) return;
    const t = tip.current;
    const visible = tipVisible();
    let description = 'keine';
    const ids = b.getAttribute('aria-describedby');
    if (ids && document.getElementById(ids)?.textContent?.trim()) description = 'Tooltip-Text per aria-describedby';
    else if (b.title) description = 'Text aus title';
    let gap = '–';
    if (t && visible) {
      gap = `${Math.round(t.getBoundingClientRect().top - b.getBoundingClientRect().bottom)} px`;
    }
    const lostOnTheWay = mode === 'css' && wasVisible.current && visible === false && document.activeElement !== b;
    wasVisible.current = visible === true;
    setM((p) => ({
      ...p,
      ...(lostOnTheWay ? { last: 'Auf dem Weg zur Blase verschwunden' } : {}),
      visible: visible === null ? 'nicht messbar (Browser)' : visible ? 'ja' : 'nein',
      description,
      gap,
    }));
  }, [tipVisible, mode]);

  const later = useCallback(() => requestAnimationFrame(measure), [measure]);

  useEffect(() => {
    setOpen(false);
    setM({ visible: '–', description: '–', gap: '–', last: 'noch nichts' });
    requestAnimationFrame(measure);
  }, [mode, measure]);

  useEffect(() => {
    later();
  }, [open, later]);

  // Escape: In der APG-Variante schließt es den Tooltip. In allen Varianten wird nur beobachtet, nie abgefangen.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const b = button.current;
      if (!b || (!hovering.current && document.activeElement !== b)) return;
      const wasVisible = tipVisible();
      if (mode === 'apg') setOpen(false);
      requestAnimationFrame(() => {
        const now = tipVisible();
        let last: string;
        if (wasVisible === null) last = 'Esc: title steuert der Browser';
        else if (!wasVisible) last = 'Esc: kein Tooltip da';
        else if (now) last = 'Esc: keine Wirkung';
        else last = document.activeElement === b ? 'Esc: zu, Fokus bleibt' : 'Esc: zu, Maus steht noch';
        setM((p) => ({ ...p, last }));
        measure();
      });
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [mode, measure, tipVisible]);

  const onFocus = () => {
    if (mode === 'apg') setOpen(true);
    requestAnimationFrame(() => {
      const v = tipVisible();
      // Nur bei Tastatur-Fokus zählt der Test
      if (!button.current || !isKeyFocus(button.current)) return measure();
      setM((p) => ({
        ...p,
        last: v === null ? 'Tab: title zeigt nichts' : v ? 'Tab: Tooltip erscheint' : 'Tab: kein Tooltip',
      }));
      measure();
    });
  };

  const onBlur = () => {
    if (mode === 'apg' && !hovering.current) setOpen(false);
    later();
  };

  const enter = () => {
    hovering.current = true;
    if (mode === 'apg') setOpen(true);
    later();
  };
  const leave = () => {
    hovering.current = false;
    if (mode === 'apg' && document.activeElement !== button.current) setOpen(false);
    later();
  };

  const onTipEnter = () => {
    if (tipVisible()) setM((p) => ({ ...p, last: 'Maus auf der Blase: bleibt' }));
  };

  return (
    <section className="gb not-prose dpo-lab" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <h3 id={`${id}-title`} className="gb-title">
          Tooltip-Labor
        </h3>
      </header>
      <p className="gb-task">
        Maus auf „Speichern“, dann auf den Hinweis. Danach <kbd>Tab</kbd> und <kbd>Esc</kbd>.
      </p>
      <div className="dpo-controls">
        <Segmented label="Bauweise" value={mode} options={TIP_MODES} onChange={setMode} />
      </div>
      <div ref={stage} className="gb-stage dpo-stage dpo-tip-stage" data-a11y-demo={mode === 'apg' ? 'good' : 'bad'} onMouseMove={later}>
        <p className="dpo-tip-intro">Entwurf „Sommerfest“</p>
        {mode === 'title' && (
          <button type="button" ref={button} className="dpo-btn dpo-btn--solid" title={TIP_TEXT} onFocus={onFocus} onBlur={onBlur}>
            Speichern
          </button>
        )}
        {mode === 'css' && (
          <span className="dpo-css-wrap" onMouseEnter={() => (hovering.current = true)} onMouseLeave={() => { hovering.current = false; later(); }}>
            <button type="button" ref={button} className="dpo-btn dpo-btn--solid dpo-css-btn" onFocus={onFocus} onBlur={onBlur}>
              Speichern
            </button>
            <span ref={tip} className="dpo-css-tip" onMouseEnter={onTipEnter}>
              {TIP_TEXT}
            </span>
          </span>
        )}
        {mode === 'apg' && (
          <span className="dpo-apg-wrap" onMouseEnter={enter} onMouseLeave={leave}>
            <button
              type="button"
              ref={button}
              className="dpo-btn dpo-btn--solid"
              aria-describedby={`${id}-tip`}
              onFocus={onFocus}
              onBlur={onBlur}
            >
              Speichern
            </button>
            <span
              ref={tip}
              id={`${id}-tip`}
              role="tooltip"
              className="dpo-apg-tip"
              data-open={open || undefined}
              onMouseEnter={onTipEnter}
            >
              <span className="dpo-apg-bubble">{TIP_TEXT}</span>
            </span>
          </span>
        )}
      </div>
      <DemoKeys stageRef={stage} keys={['Tab', 'Esc']} />
      <Meter
        rows={[
          { label: 'Tooltip sichtbar', value: m.visible },
          { label: 'Beschreibung (vereinfacht)', value: m.description },
          { label: 'Lücke Button → Tooltip', value: m.gap },
          { label: 'Letzter Test', value: m.last },
        ]}
      />
    </section>
  );
}
