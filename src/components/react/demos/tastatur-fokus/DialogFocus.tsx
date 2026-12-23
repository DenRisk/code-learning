'use client';

import { useEffect, useId, useRef, useState, type MouseEvent, type Ref } from 'react';
import { AnnounceBox, KeyButtons, VariantSwitch, useAnnounceLog, type Variant } from '@/components/playground/MiniGoodBad';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { kbFocus } from './kb-focus';
import '../../../../styles/demos/tastatur-fokus.css';

// Der Fokus soll in der Bühne bleiben, wenn man die Tasten antippt.
const keep = (e: MouseEvent) => e.preventDefault();

/**
 * Lektion Tastatur und Fokus: Fokus-Management in Dialogen.
 * Schlecht: ein div-Overlay. Der Fokus bleibt dahinter, Escape tut nichts.
 * Gut: natives <dialog> mit showModal(). Fokus geht hinein und danach zurück zum Auslöser.
 */
export default function DialogFocus() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [run, setRun] = useState(0);
  return (
    <MiniPlayground
      title="Ein Dialog, zwei Bauweisen"
      task="Öffne „Eintrag löschen“ mit Tab und Enter. Drück danach weiter Tab, dann Esc."
      controls={<VariantSwitch value={variant} onChange={setVariant} name="kb-dialog-variant" />}
      result={
        variant === 'bad' ? (
          <>Der Fokus bleibt hinter dem Overlay auf verdeckten Knöpfen. „Abbrechen“ erreicht Tab nie, und Esc tut nichts.</>
        ) : (
          <>
            <code>showModal()</code> holt den Fokus auf „Abbrechen“. Die Seite dahinter ist gesperrt. Nach Esc steht der Fokus
            wieder auf „Eintrag löschen“.
          </>
        )
      }
      onReset={() => {
        setVariant('bad');
        setRun((r) => r + 1);
      }}
    >
      <Stage key={`${variant}-${run}`} variant={variant} />
    </MiniPlayground>
  );
}

function Stage({ variant }: { variant: Variant }) {
  const stageRef = useRef<HTMLDivElement>(null);
  const { lines, note } = useAnnounceLog(stageRef, variant);

  // Schickt einen Tastendruck wie KeyButtons. In der schlechten Variante hört niemand darauf.
  const esc = () => {
    const stage = stageRef.current;
    const a = document.activeElement;
    if (!stage) return;
    const target = a && stage.contains(a) ? a : stage;
    target.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true, cancelable: true }));
    note('Esc gedrückt: Nichts passiert.');
  };

  return (
    <>
      <div ref={stageRef} className="mgb-stage" data-variant={variant} data-a11y-demo={variant} role="group" aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}>
        {variant === 'bad' ? <BadDialog /> : <GoodDialog />}
      </div>
      <div className="kb-inspect">
        <KeyButtons stageRef={stageRef} onNothing={() => note('Enter gedrückt: Nichts passiert.')} />
        <div className="mgb-keys">
          <button type="button" className="mgb-key" onMouseDown={keep} onClick={esc}>
            Esc
          </button>
        </div>
        <AnnounceBox lines={lines} empty="Drück Tab." />
      </div>
    </>
  );
}

function FileRow({ onDelete, triggerRef, status }: { onDelete: () => void; triggerRef: Ref<HTMLButtonElement>; status: string }) {
  return (
    <>
      <p className="kb-file-name">Urlaubsfotos.zip</p>
      <div className="kb-file-actions">
        <button type="button" className="kb-act">
          Umbenennen
        </button>
        <button type="button" className="kb-act kb-act--danger" ref={triggerRef} aria-haspopup="dialog" onClick={onDelete}>
          Eintrag löschen
        </button>
        <button type="button" className="kb-act">
          Teilen
        </button>
      </div>
      <p className="kb-file-status">{status}</p>
    </>
  );
}

/* ---------------------------------------------------------------- Schlecht */

function BadDialog() {
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('');
  const trigger = useRef<HTMLButtonElement>(null);
  const close = (text: string, returnFocus = false) => {
    setOpen(false);
    setStatus(text);
    if (returnFocus) trigger.current?.focus({ preventScroll: true });
  };
  return (
    <div className="kb-dlg-wrap">
      <FileRow onDelete={() => setOpen(true)} triggerRef={trigger} status={status} />
      {open && (
        <div className="kb-fake-overlay">
          <div className="kb-fake-dialog">
            <p className="kb-fake-title">Eintrag löschen?</p>
            <div className="kb-dlg-actions">
              <div className="kb-act" onClick={() => close('Abgebrochen.')}>
                Abbrechen
              </div>
              <div className="kb-act kb-act--solid" onClick={() => close('Gelöscht (nur in der Demo).')}>
                Löschen
              </div>
            </div>
          </div>
          {/* Kein Teil des Musters: echter Ausweg, damit die Demo niemanden festhält */}
          <button type="button" className="kb-escape" onClick={() => close('Über den Notausgang geschlossen.', true)}>
            Notausgang der Demo
          </button>
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Gut */

function GoodDialog() {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const cancel = useRef<HTMLButtonElement>(null);
  const confirm = useRef<HTMLButtonElement>(null);
  const keys = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState('');
  const [focused, setFocused] = useState('');

  const open = () => {
    const d = dialog.current;
    if (!d) return;
    d.returnValue = '';
    d.showModal();
    // Bei destruktiven Aktionen zuerst die harmlose Option fokussieren
    kbFocus(cancel.current ?? undefined);
  };

  const onClose = () => {
    const value = dialog.current?.returnValue;
    setStatus(value === 'confirm' ? 'Gelöscht (nur in der Demo).' : value === 'cancel' ? 'Abgebrochen.' : 'Mit Esc geschlossen.');
    // Sicherheitshalber selbst zurückgeben, statt sich auf den Browser zu verlassen
    kbFocus(trigger.current ?? undefined);
  };

  // Tasten der Demo im Dialog. Eigener Listener, damit der Klick nicht bis zur Bühne kommt und dort als Ansage erscheint.
  useEffect(() => {
    const el = keys.current;
    if (!el) return;
    const stay = (e: Event) => e.preventDefault();
    const press = (e: Event) => {
      e.stopPropagation();
      const key = e.target instanceof Element ? e.target.closest<HTMLElement>('[data-key]')?.dataset.key : undefined;
      if (key === 'Tab') kbFocus((document.activeElement === cancel.current ? confirm.current : cancel.current) ?? undefined);
      if (key === 'Esc') dialog.current?.close();
    };
    el.addEventListener('mousedown', stay);
    el.addEventListener('click', press);
    return () => {
      el.removeEventListener('mousedown', stay);
      el.removeEventListener('click', press);
    };
  }, []);

  return (
    <div className="kb-dlg-wrap">
      <FileRow onDelete={open} triggerRef={trigger} status={status} />
      <dialog ref={dialog} className="kb-dialog" aria-labelledby={`${id}-title`} onClose={onClose}>
        <h4 id={`${id}-title`} className="kb-dialog-title">
          Eintrag löschen?
        </h4>
        <p>Das kann nicht rückgängig gemacht werden.</p>
        <form method="dialog" className="kb-dlg-actions">
          <button ref={cancel} value="cancel" className="kb-act" onFocus={() => setFocused('Abbrechen')}>
            Abbrechen
          </button>
          <button ref={confirm} value="confirm" className="kb-act kb-act--solid" onFocus={() => setFocused('Löschen')}>
            Löschen
          </button>
        </form>
        {/* Alles außerhalb ist jetzt inert, auch die Tasten der Demo. Darum gibt es sie hier noch einmal, ohne eigenen Tab-Stopp. */}
        <div ref={keys} className="kb-dialog-keys" role="group" aria-label="Tasten für die Demo">
          <button type="button" className="mgb-key" tabIndex={-1} data-key="Tab">
            Tab
          </button>
          <button type="button" className="mgb-key" tabIndex={-1} data-key="Esc">
            Esc
          </button>
          <span>Fokus: „{focused}“</span>
        </div>
      </dialog>
    </div>
  );
}
