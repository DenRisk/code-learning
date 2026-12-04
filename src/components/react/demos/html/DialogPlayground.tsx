'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/dialog.css';

// Dialog-Labor (html/dialog). Der Dialog steht direkt auf der Lern-Seite, nicht in LivePreview:
// Das Vorschau-iframe hat weder allow-scripts noch allow-forms, dort könnte form method="dialog" nie schließen.
// Das Markup ist fest (kein eingegebenes HTML). Die Lern-Seite ruft show(), showModal() usw. selbst auf und
// liest danach echte Werte: dialog.open, :modal, closedBy, returnValue, document.activeElement, getComputedStyle.
// Sicherheitsnetz: Bleibt ein modaler Dialog nach zweimal Escape offen (closedby="none", cancel abgefangen),
// schließt die Demo ihn selbst und schreibt das als „Notausgang der Demo“ ins Protokoll.
// Nichts verlässt den Browser: kein fetch, kein Speichern.

type OpenMode = 'modal' | 'show' | 'attr';
type Trigger = 'js' | 'command';
type FocusTarget = 'none' | 'input' | 'dialog';
type ClosedBy = 'unset' | 'any' | 'closerequest' | 'none';
type XMode = 'close' | 'requestClose';

interface Settings {
  mode: OpenMode;
  trigger: Trigger;
  focus: FocusTarget;
  closedBy: ClosedBy;
  xMode: XMode;
  preventCancel: boolean;
  noValidate: boolean;
  resetReturn: boolean;
}

const DEFAULTS: Settings = {
  mode: 'modal',
  trigger: 'js',
  focus: 'none',
  closedBy: 'unset',
  xMode: 'close',
  preventCancel: false,
  noValidate: true,
  resetReturn: true,
};

interface Support {
  closedBy: boolean;
  requestClose: boolean;
  command: boolean;
  openPseudo: boolean;
}

interface LogEntry {
  id: number;
  t: number;
  kind: 'call' | 'event' | 'demo' | 'warn';
  text: string;
}

interface Snap {
  open: boolean;
  modal: boolean;
  openPseudo: boolean | null;
  closedBy: string | null;
  returnValue: string;
  position: string;
  backdrop: string | null;
  active: string;
}

interface InertTest {
  focusable: boolean;
  inertAttr: boolean;
  mode: OpenMode;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Kurzbeschreibung eines Elements für die Anzeige */
function desc(el: Element | null): string {
  if (!el) return 'null';
  const tag = el.tagName.toLowerCase();
  if (tag === 'body') return 'body';
  const label = el.getAttribute('aria-label') ?? el.getAttribute('data-name') ?? '';
  if (label) return `${tag} „${label}“`;
  const text = (el.textContent ?? '').replace(/\s+/g, ' ').trim();
  if (tag === 'button' && text) return `button „${text}“`;
  if (tag === 'input') return 'input „Anzeigename“';
  if (tag === 'dialog') return 'dialog';
  return text ? `${tag} „${text.slice(0, 30)}“` : tag;
}

const q = (s: string) => `"${s}"`;

function buildHtml(s: Settings, support: Support): string {
  const opener =
    s.mode === 'modal' && s.trigger === 'command' && support.command
      ? '<button type="button" commandfor="profil" command="show-modal">Profil bearbeiten</button>'
      : '<button type="button" id="oeffnen">Profil bearbeiten</button>';
  const closedBy = s.closedBy === 'unset' ? '' : ` closedby="${s.closedBy}"`;
  const dlgFocus = s.focus === 'dialog' ? ' autofocus' : '';
  const inputFocus = s.focus === 'input' ? ' autofocus' : '';
  const nv = s.noValidate ? ' formnovalidate' : '';
  return `${opener}
<button type="button" id="aussen">Von außen schließen</button>

<dialog id="profil" aria-labelledby="profil-titel"${closedBy}${dlgFocus}>
  <h2 id="profil-titel">Profil bearbeiten</h2>
  <button type="button" id="x" aria-label="Schließen">×</button>
  <form method="dialog">
    <label for="name">Anzeigename</label>
    <input id="name" name="name" required${inputFocus}>
    <button value="abbrechen"${nv}>Abbrechen</button>
    <button value="speichern">Speichern</button>
  </form>
</dialog>`;
}

function buildJs(s: Settings, support: Support): string {
  const lines: string[] = ["const dialog = document.getElementById('profil');", ''];
  const openCall =
    s.mode === 'modal' ? 'dialog.showModal();' : s.mode === 'show' ? 'dialog.show();' : "dialog.setAttribute('open', ''); // nicht empfohlen";
  if (s.mode === 'modal' && s.trigger === 'command' && support.command) {
    lines.push('// Öffnen: ohne JavaScript über command="show-modal"');
    if (s.resetReturn) lines.push("dialog.addEventListener('beforetoggle', (e) => {", "  if (e.newState === 'open') dialog.returnValue = '';", '});');
  } else {
    lines.push("document.getElementById('oeffnen').addEventListener('click', () => {");
    if (s.resetReturn) lines.push("  dialog.returnValue = ''; // sonst bleibt der alte Wert stehen");
    lines.push(`  ${openCall}`, '});');
  }
  lines.push('');
  const xCall = s.xMode === 'requestClose' && support.requestClose ? "dialog.requestClose('x'); // feuert erst cancel" : "dialog.close('x'); // kein cancel";
  lines.push(`document.getElementById('x').addEventListener('click', () => ${xCall});`);
  lines.push("document.getElementById('aussen').addEventListener('click', () => dialog.close('aussen'));");
  if (s.preventCancel) {
    lines.push('', "dialog.addEventListener('cancel', (e) => {", '  e.preventDefault(); // wirkt nur, wenn e.cancelable true ist', '});');
  }
  lines.push('', "dialog.addEventListener('close', () => {", '  console.log(dialog.returnValue);', '});');
  return lines.join('\n');
}

export default function DialogPlayground() {
  const uid = useId();
  const dialogId = `${uid}-dlg`;
  const titleId = `${uid}-title`;
  const inputId = `${uid}-name`;
  const hintId = `${uid}-hint`;

  const [s, setS] = useState<Settings>(DEFAULTS);
  const [support, setSupport] = useState<Support>({ closedBy: false, requestClose: false, command: false, openPseudo: false });
  const [log, setLog] = useState<LogEntry[]>([]);
  const [snap, setSnap] = useState<Snap | null>(null);
  const [focusBefore, setFocusBefore] = useState('–');
  const [focusAfterOpen, setFocusAfterOpen] = useState('–');
  const [focusAfterClose, setFocusAfterClose] = useState('–');
  const [inert, setInert] = useState<InertTest | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [openedAs, setOpenedAs] = useState<OpenMode | null>(null);

  const dlg = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const outside = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const settings = useRef(s);
  const t0 = useRef(0);
  const logId = useRef(0);
  const stuck = useRef(0);
  const escTimer = useRef<number | undefined>(undefined);

  useEffect(() => {
    settings.current = s;
  }, [s]);

  // Feature-Erkennung erst im Browser
  useEffect(() => {
    let openPseudo = false;
    try {
      openPseudo = CSS.supports('selector(:open)');
    } catch {
      openPseudo = false;
    }
    setSupport({
      closedBy: 'closedBy' in HTMLDialogElement.prototype,
      requestClose: 'requestClose' in HTMLDialogElement.prototype,
      command: 'command' in HTMLButtonElement.prototype,
      openPseudo,
    });
  }, []);

  const add = useCallback((kind: LogEntry['kind'], text: string) => {
    const t = Math.round(performance.now() - t0.current);
    logId.current += 1;
    const id = logId.current;
    setLog((l) => [...l, { id, t, kind, text }].slice(-40));
  }, []);

  const measure = useCallback(() => {
    const d = dlg.current;
    if (!d) return;
    let openPseudo: boolean | null = null;
    try {
      openPseudo = d.matches(':open');
    } catch {
      openPseudo = null;
    }
    let backdrop: string | null = null;
    const modal = d.matches(':modal');
    if (modal) {
      try {
        backdrop = getComputedStyle(d, '::backdrop').backgroundColor || null;
      } catch {
        backdrop = null;
      }
    }
    const cb = (d as HTMLDialogElement & { closedBy?: string }).closedBy;
    setSnap({
      open: d.open,
      modal,
      openPseudo,
      closedBy: typeof cb === 'string' ? cb : null,
      returnValue: d.returnValue,
      position: getComputedStyle(d).position,
      backdrop,
      active: desc(document.activeElement),
    });
    setIsOpen(d.open);
  }, []);

  // Attribute, die React nicht (zuverlässig) selbst setzt: autofocus als echtes Attribut, closedby, command
  useEffect(() => {
    const d = dlg.current;
    const i = input.current;
    const t = trigger.current;
    if (!d || !i || !t) return;
    i.toggleAttribute('autofocus', s.focus === 'input');
    d.toggleAttribute('autofocus', s.focus === 'dialog');
    if (s.closedBy === 'unset') d.removeAttribute('closedby');
    else d.setAttribute('closedby', s.closedBy);
    if (s.mode === 'modal' && s.trigger === 'command' && support.command) {
      t.setAttribute('commandfor', dialogId);
      t.setAttribute('command', 'show-modal');
    } else {
      t.removeAttribute('commandfor');
      t.removeAttribute('command');
    }
    measure();
  }, [s, support.command, dialogId, measure]);

  /** Nach dem Öffnen messen: Fokus, Hintergrund-Test, Zustand */
  const afterOpen = useCallback(
    (mode: OpenMode) => {
      const d = dlg.current;
      const bg = outside.current;
      if (!d || !bg) return;
      setFocusAfterOpen(desc(document.activeElement));
      // Test: Lässt sich der Hintergrund-Button per Skript fokussieren? Danach Fokus zurück.
      const prev = document.activeElement as HTMLElement | null;
      bg.focus({ preventScroll: true });
      const focusable = document.activeElement === bg;
      if (focusable && prev && prev !== bg) prev.focus({ preventScroll: true });
      setInert({ focusable, inertAttr: bg.closest('[inert]') !== null, mode });
      setOpenedAs(mode);
      measure();
    },
    [measure],
  );

  const startRun = useCallback(() => {
    t0.current = performance.now();
    stuck.current = 0;
    setLog([]);
    setFocusBefore(desc(document.activeElement));
    setFocusAfterClose('–');
  }, []);

  const openDialog = () => {
    const d = dlg.current;
    if (!d) return;
    const cur = settings.current;
    if (cur.mode === 'modal' && cur.trigger === 'command' && support.command) {
      // Der Browser öffnet nach dem click-Event selbst (Aktivierungsverhalten des Buttons)
      startRun();
      if (cur.resetReturn && !d.open) d.returnValue = '';
      add('call', 'Klick auf Button mit command="show-modal"');
      window.setTimeout(() => afterOpen('modal'), 0);
      return;
    }
    if (d.open) {
      add('warn', 'Der Dialog ist schon offen.');
      return;
    }
    startRun();
    if (cur.resetReturn) d.returnValue = '';
    try {
      if (cur.mode === 'modal') {
        add('call', 'dialog.showModal()');
        d.showModal();
      } else if (cur.mode === 'show') {
        add('call', 'dialog.show()');
        d.show();
      } else {
        add('call', "dialog.setAttribute('open', '')");
        d.setAttribute('open', '');
      }
    } catch (e) {
      add('warn', `Fehler: ${(e as Error).name}: ${(e as Error).message}`);
    }
    add('demo', `Direkt danach: open = ${d.open}, Fokus auf ${desc(document.activeElement)}`);
    afterOpen(cur.mode);
  };

  // Native Listener: genau wie im Browser, ohne Reacts Event-Bubbling
  useEffect(() => {
    const d = dlg.current;
    if (!d) return;
    const form = d.querySelector('form');
    const onCancel = (e: Event) => {
      add('event', `cancel (cancelable = ${e.cancelable})`);
      if (settings.current.preventCancel) {
        e.preventDefault();
        add(
          e.defaultPrevented ? 'demo' : 'warn',
          e.defaultPrevented ? 'preventDefault(): Schließen verhindert' : 'preventDefault() wirkungslos, weil cancelable = false',
        );
      }
    };
    const onClose = () => {
      add('event', `close (returnValue = ${q(d.returnValue)})`);
      setFocusAfterClose(desc(document.activeElement));
      stuck.current = 0;
      measure();
    };
    const onToggle = (e: Event) => {
      const te = e as Event & { oldState?: string; newState?: string };
      add('event', `${e.type} (${te.oldState} → ${te.newState})`);
      if (e.type === 'toggle') measure();
    };
    const onCommand = (e: Event) => {
      add('event', `command (command = ${q(String((e as Event & { command?: string }).command))})`);
    };
    const onSubmit = (e: Event) => {
      const sub = (e as SubmitEvent).submitter as HTMLButtonElement | null;
      add('event', `submit am form (submitter value = ${q(sub?.value ?? '')})`);
    };
    const onInvalid = () => add('warn', 'invalid: Pflichtfeld leer, Validierung stoppt das Absenden. Dialog bleibt offen.');
    d.addEventListener('cancel', onCancel);
    d.addEventListener('close', onClose);
    d.addEventListener('beforetoggle', onToggle);
    d.addEventListener('toggle', onToggle);
    d.addEventListener('command', onCommand);
    form?.addEventListener('submit', onSubmit);
    form?.addEventListener('invalid', onInvalid, true);
    return () => {
      d.removeEventListener('cancel', onCancel);
      d.removeEventListener('close', onClose);
      d.removeEventListener('beforetoggle', onToggle);
      d.removeEventListener('toggle', onToggle);
      d.removeEventListener('command', onCommand);
      form?.removeEventListener('submit', onSubmit);
      form?.removeEventListener('invalid', onInvalid, true);
    };
  }, [add, measure]);

  // Fokus live verfolgen und Escape-Notausgang
  useEffect(() => {
    const onFocus = () => setSnap((v) => (v ? { ...v, active: desc(document.activeElement) } : v));
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      const d = dlg.current;
      if (!d || !d.open) return;
      add('event', 'keydown Escape (am document)');
      if (!d.matches(':modal')) return;
      window.clearTimeout(escTimer.current);
      escTimer.current = window.setTimeout(() => {
        if (!d.open || !d.matches(':modal')) return;
        stuck.current += 1;
        if (stuck.current >= 2) {
          stuck.current = 0;
          add('demo', 'Notausgang der Demo: dialog.close("notausgang"). Das macht nicht der Browser.');
          d.close('notausgang');
        } else {
          add('warn', 'Dialog bleibt offen. Drück noch einmal Escape. Bleibt er dann auch offen, schließt ihn die Demo selbst.');
          measure();
        }
      }, 150);
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('focusout', onFocus);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('focusout', onFocus);
      document.removeEventListener('keydown', onKey);
      window.clearTimeout(escTimer.current);
    };
  }, [add, measure]);

  // Beim Verlassen der Seite nichts offen lassen
  useEffect(() => {
    const d = dlg.current;
    return () => {
      if (d?.open) d.close();
    };
  }, []);

  const onX = () => {
    const d = dlg.current;
    if (!d) return;
    if (settings.current.xMode === 'requestClose' && support.requestClose) {
      add('call', "dialog.requestClose('x')");
      d.requestClose('x');
    } else {
      add('call', "dialog.close('x')");
      d.close('x');
    }
    add('demo', `Direkt danach: open = ${d.open}, returnValue = ${q(d.returnValue)}`);
    measure();
  };

  const onOutside = () => {
    const d = dlg.current;
    if (!d) return;
    if (!d.open) {
      add('warn', 'Klick auf „Von außen schließen“: Der Dialog ist gar nicht offen.');
      return;
    }
    add('call', "Klick außerhalb des Dialogs: dialog.close('aussen')");
    d.close('aussen');
    measure();
  };

  const onRemoveAttr = () => {
    const d = dlg.current;
    if (!d) return;
    add('call', "dialog.removeAttribute('open')");
    d.removeAttribute('open');
    add('demo', `Direkt danach: open = ${d.open}. Ein close-Event kommt laut Spezifikation nicht.`);
    setFocusAfterClose(desc(document.activeElement));
    measure();
    window.setTimeout(() => {
      setFocusAfterClose(desc(document.activeElement));
      measure();
    }, 60);
  };

  const closeIfOpen = () => {
    const d = dlg.current;
    if (d?.open) {
      if (d.matches(':modal') || d.hasAttribute('open')) d.close();
    }
  };

  const set = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    closeIfOpen();
    setS((v) => ({ ...v, [key]: value }));
  };

  const reset = () => {
    closeIfOpen();
    const d = dlg.current;
    if (d) d.returnValue = '';
    if (input.current) input.current.value = '';
    setS(DEFAULTS);
    setLog([]);
    setFocusBefore('–');
    setFocusAfterOpen('–');
    setFocusAfterClose('–');
    setInert(null);
    setOpenedAs(null);
    window.setTimeout(measure, 0);
  };

  const cmdActive = s.mode === 'modal' && s.trigger === 'command' && support.command;
  const escBlocked = s.mode === 'modal' && (s.closedBy === 'none' || s.preventCancel);

  /* ------------------------------------------------------------ Erklärung */
  const result = (() => {
    const parts: ReactNode[] = [];
    if (s.mode === 'modal') {
      parts.push(
        <p key="m">
          <C>showModal()</C> legt den Dialog in den <strong>Top Layer</strong> und blockiert das Dokument: Alles außer dem
          Dialog wird inert. Ohne <C>closedby</C> gilt der Zustand „Close Request“: <kbd>Esc</kbd> schließt, ein Klick
          auf den Hintergrund nicht.
        </p>,
      );
    } else if (s.mode === 'show') {
      parts.push(
        <p key="s">
          <C>show()</C> öffnet <strong>nicht modal</strong>: kein Top Layer, kein <C>::backdrop</C>, der Hintergrund bleibt
          bedienbar. Ohne <C>closedby</C> gilt „None“: <kbd>Esc</kbd> schließt nicht. Den Fokus setzt <C>show()</C> trotzdem in
          den Dialog.
        </p>,
      );
    } else {
      parts.push(
        <p key="a">
          Das <C>open</C>-Attribut zeigt den Dialog nur an. Es gibt keinen Fokuswechsel, und der Browser merkt sich kein
          „vorher fokussiertes Element“. Entfernst du das Attribut wieder, feuert laut Spezifikation kein{' '}
          <C>close</C>-Event.
        </p>,
      );
    }
    if (s.closedBy !== 'unset') {
      parts.push(
        <p key="cb">
          <C>closedby=&quot;{s.closedBy}&quot;</C>:{' '}
          {s.closedBy === 'any'
            ? 'Esc und ein Klick außerhalb (Light Dismiss) schließen.'
            : s.closedBy === 'closerequest'
              ? 'Nur Close Requests wie Esc schließen, auch bei show().'
              : 'Esc schließt nicht. Nur deine Buttons oder close() schließen.'}
          {!support.closedBy && ' Dein Browser kennt closedby noch nicht und ignoriert das Attribut.'}
        </p>,
      );
    }
    if (s.preventCancel) {
      parts.push(
        <p key="pc">
          <C>preventDefault()</C> im <C>cancel</C>-Handler hält den Dialog nur offen, wenn das Event abbrechbar ist. Bei{' '}
          <kbd>Esc</kbd> ist es das laut Spezifikation nur nach einer Nutzeraktivierung: Zweimal <kbd>Esc</kbd> hintereinander
          schließt trotzdem. Bei <C>requestClose()</C> ist <C>cancel</C> immer abbrechbar.
        </p>,
      );
    }
    return <>{parts}</>;
  })();

  const computed = snap
    ? [
        { label: 'dialog.open', value: String(snap.open), hint: 'spiegelt das open-Attribut' },
        { label: "matches(':modal')", value: String(snap.modal), hint: 'nur nach showModal() true' },
        ...(snap.openPseudo !== null && support.openPseudo
          ? [{ label: "matches(':open')", value: String(snap.openPseudo), hint: 'true, sobald das open-Attribut da ist' }]
          : []),
        {
          label: 'dialog.closedBy',
          value: snap.closedBy === null ? 'nicht unterstützt' : q(snap.closedBy),
          hint: 'berechneter Zustand, auch ohne Attribut',
        },
        { label: 'dialog.returnValue', value: q(snap.returnValue) },
        { label: 'position (berechnet)', value: snap.position, hint: 'UA-Stil: fixed bei :modal, sonst absolute' },
        ...(snap.backdrop ? [{ label: '::backdrop background-color', value: snap.backdrop, hint: 'per getComputedStyle(dialog, "::backdrop")' }] : []),
        { label: 'document.activeElement', value: snap.active, hint: 'live' },
        { label: 'Fokus vor dem Öffnen', value: focusBefore },
        {
          label: 'Fokus nach dem Öffnen',
          value: focusAfterOpen,
          hint:
            openedAs && openedAs !== 'attr' && s.focus === 'dialog' && focusAfterOpen !== 'dialog'
              ? 'Laut Spezifikation versucht der Browser zuerst den dialog. Er ist hier nicht fokussierbar, also greift die Fokus-Delegation.'
              : openedAs && openedAs !== 'attr' && s.focus === 'input' && focusAfterOpen !== 'input „Anzeigename“'
                ? 'Abweichung: erwartet war das Feld mit autofocus.'
                : undefined,
        },
        { label: 'Fokus nach dem Schließen', value: focusAfterClose },
        ...(inert
          ? [
              {
                label: 'Hintergrund-Button per focus() erreichbar?',
                value: inert.focusable ? 'ja' : 'nein (inert)',
                hint: `gemessen beim letzten Öffnen (${inert.mode === 'modal' ? 'showModal' : inert.mode === 'show' ? 'show' : 'open-Attribut'})`,
              },
              {
                label: "closest('[inert]')",
                value: inert.inertAttr ? 'gefunden' : 'null',
                hint: 'Modal-Inertheit ist kein Attribut',
              },
            ]
          : []),
      ]
    : [];

  const controls = (
    <>
      <Segmented<OpenMode>
        label="Öffnen mit"
        value={s.mode}
        options={[
          { value: 'modal', label: 'showModal()' },
          { value: 'show', label: 'show()' },
          { value: 'attr', label: 'open-Attribut' },
        ]}
        onChange={(v) => set('mode', v)}
      />
      {s.mode === 'modal' && (
        <Segmented<Trigger>
          label="Auslöser"
          value={support.command ? s.trigger : 'js'}
          options={support.command ? [
            { value: 'js', label: 'JavaScript' },
            { value: 'command', label: 'command-Attribut' },
          ] : [{ value: 'js', label: 'JavaScript' }]}
          onChange={(v) => set('trigger', v)}
        />
      )}
      <Select<FocusTarget>
        label="autofocus"
        value={s.focus}
        options={[
          { value: 'none', label: 'kein autofocus' },
          { value: 'input', label: 'am Eingabefeld' },
          { value: 'dialog', label: 'am dialog selbst' },
        ]}
        onChange={(v) => set('focus', v)}
      />
      <Select<ClosedBy>
        label={support.closedBy ? 'closedby' : 'closedby (nicht unterstützt)'}
        value={s.closedBy}
        options={[
          { value: 'unset', label: 'nicht gesetzt (auto)' },
          { value: 'any', label: 'any (Light Dismiss)' },
          { value: 'closerequest', label: 'closerequest' },
          { value: 'none', label: 'none' },
        ]}
        onChange={(v) => set('closedBy', v)}
      />
      <Segmented<XMode>
        label="×-Button ruft"
        value={support.requestClose ? s.xMode : 'close'}
        options={support.requestClose ? [
          { value: 'close', label: 'close()' },
          { value: 'requestClose', label: 'requestClose()' },
        ] : [{ value: 'close', label: 'close()' }]}
        onChange={(v) => set('xMode', v)}
      />
      <Toggle
        label="cancel abfangen"
        hint="preventDefault() im cancel-Handler"
        checked={s.preventCancel}
        onChange={(v) => set('preventCancel', v)}
      />
      <Toggle
        label="formnovalidate an „Abbrechen“"
        hint="Eingabefeld ist required"
        checked={s.noValidate}
        onChange={(v) => set('noValidate', v)}
      />
      <Toggle
        label="returnValue vor dem Öffnen leeren"
        checked={s.resetReturn}
        onChange={(v) => set('resetReturn', v)}
      />
    </>
  );

  const preview = (
    <div className={`dlg-stage${isOpen && openedAs !== 'modal' ? ' is-inline-open' : ''}`}>
      <p className="dlg-page">Seite hinter dem Dialog</p>
      <div className="dlg-row">
        <button ref={trigger} type="button" className="dlg-btn dlg-btn--solid" onClick={openDialog}>
          Profil bearbeiten
        </button>
        <button ref={outside} type="button" className="dlg-btn" onClick={onOutside}>
          Von außen schließen
        </button>
        {s.mode === 'attr' && (
          <button type="button" className="dlg-btn" onClick={onRemoveAttr}>
            open-Attribut entfernen
          </button>
        )}
      </div>
      <dialog ref={dlg} id={dialogId} className="dlg-dialog" aria-labelledby={titleId} aria-describedby={escBlocked ? hintId : undefined}>
        <div className="dlg-head">
          <h4 id={titleId} className="dlg-title">
            Profil bearbeiten
          </h4>
          <button type="button" className="dlg-x" aria-label="Schließen" onClick={onX}>
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <form method="dialog" className="dlg-form">
          <label htmlFor={inputId}>Anzeigename</label>
          <input ref={input} id={inputId} name="name" required autoComplete="off" className="dlg-input" />
          {escBlocked && (
            <p id={hintId} className="dlg-note">
              <kbd>Esc</kbd> schließt hier eventuell nicht (das ist die Einstellung). Nach zweimal <kbd>Esc</kbd> schließt
              die Demo selbst. Oder nimm „Abbrechen“.
            </p>
          )}
          <div className="dlg-actions">
            <button value="abbrechen" formNoValidate={s.noValidate} className="dlg-btn">
              Abbrechen
            </button>
            <button value="speichern" className="dlg-btn dlg-btn--solid">
              Speichern
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );

  const aside = (
    <>
      <div className="dlg-log-wrap">
        <h4 className="pg-sub">Ereignisse (live)</h4>
        <div className="dlg-log" role="region" aria-label="Ereignisprotokoll" tabIndex={0}>
          {log.length === 0 ? (
            <p className="dlg-log-empty">Noch nichts passiert. Öffne den Dialog mit „Profil bearbeiten“.</p>
          ) : (
            <ol>
              {log.map((e) => (
                <li key={e.id} className={`dlg-log-${e.kind}`}>
                  <span className="dlg-log-t">+{e.t} ms</span>
                  <span className="dlg-log-k">{e.kind === 'call' ? 'Aufruf' : e.kind === 'event' ? 'Event' : e.kind === 'warn' ? 'Hinweis' : 'Demo'}</span>
                  <span className="dlg-log-x">{e.text}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </div>
      <CodeView code={buildJs(s, support)} lang="text" label="Aktueller Code (JavaScript)" />
    </>
  );

  return (
    <Playground
      title="Dialog-Labor: modal, nicht modal, Fokus und Schließen"
      previewLabel="Seite mit Dialog"
      task={
        <p>
          Öffne den Dialog mit <kbd>Enter</kbd> auf „Profil bearbeiten“ und schließ ihn auf verschiedene Arten: <kbd>Esc</kbd>,
          ×, „Abbrechen“, „Speichern“ oder ein Klick daneben. Vergleich dann <C>showModal()</C> mit <C>show()</C> und dem{' '}
          <C>open</C>-Attribut. Rechts siehst du, was der Browser misst.
        </p>
      }
      controls={controls}
      preview={preview}
      aside={aside}
      computed={computed}
      result={result}
      code={[{ lang: 'html', code: buildHtml(s, support), label: 'Aktuelles HTML' }]}
      onReset={reset}
      note={
        <>
          Gemessen in deinem Browser: Die Lern-Seite ruft die Methoden selbst auf und liest danach <C>dialog.open</C>,{' '}
          <C>:modal</C>, <C>closedBy</C>, <C>returnValue</C> und <C>document.activeElement</C>. Der Hintergrund-Test ruft{' '}
          <C>focus()</C> am Button „Von außen schließen“ auf und gibt den Fokus danach zurück. Der Dialog steht direkt auf
          der Seite, weil die übliche Vorschau ohne Skripte und Formulare läuft. Grundlagen zum Fokus:{' '}
          <Link href="/accessibility/tastatur-fokus/">Tastatur und Fokus</Link>.
        </>
      }
    />
  );
}
