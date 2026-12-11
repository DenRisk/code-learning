'use client';

import { useId, useRef, useState, type Ref } from 'react';
import GoodBadStage from '../../GoodBadStage';
import '../../../../styles/demos/tastatur-fokus.css';

/**
 * Lektion 3: Fokus-Management in Dialogen.
 * Schlecht: ein div-Overlay. Der Fokus bleibt dahinter, Escape tut nichts.
 * Gut: natives <dialog> mit showModal(). Fokus geht hinein und danach zurück zum Auslöser.
 */
export default function DialogFocus() {
  return (
    <GoodBadStage
      title="Ein Dialog, zwei Bauweisen"
      inspector="announce"
      task={
        <p>
          Geh mit <kbd>Tab</kbd> zu „Eintrag löschen“ und drück <kbd>Enter</kbd>. Drück dann weiter <kbd>Tab</kbd> und
          probier <kbd>Esc</kbd>. Rechts siehst du, wo der Fokus landet.
        </p>
      }
      bad={<BadDialog />}
      good={<GoodDialog />}
      badNote={
        <>
          Das Overlay ist nur ein <code>&lt;div&gt;</code>. Der Fokus bleibt auf dem Auslöser hinter dem Overlay, mit{' '}
          <kbd>Tab</kbd> landest du auf verdeckten Knöpfen. <kbd>Esc</kbd> tut nichts, „Abbrechen“ und „Löschen“ gehen nur
          mit der Maus. Den Notausgang gibt es nur, damit die Demo dich nicht festhält.
        </>
      }
      goodNote={
        <>
          <code>showModal()</code> legt den Dialog über alles und macht den Rest der Seite inert. Der Fokus springt auf
          die harmlose Option „Abbrechen“, <kbd>Tab</kbd> erreicht die Seite dahinter nicht mehr (höchstens die
          Browserleiste), <kbd>Esc</kbd> schließt. Danach steht der
          Fokus wieder auf „Eintrag löschen“.
        </>
      }
    />
  );
}

function FileRow({ onDelete, triggerRef, status }: { onDelete: () => void; triggerRef?: Ref<HTMLButtonElement>; status: string }) {
  return (
    <div className="kb-file">
      <p className="kb-file-name">
        Urlaubsfotos.zip <span className="kb-file-meta">24 MB</span>
      </p>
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
    </div>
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
    if (returnFocus) trigger.current?.focus();
  };
  return (
    <div className="kb-dlg-wrap">
      <FileRow onDelete={() => setOpen(true)} triggerRef={trigger} status={status} />
      {open && (
        <div className="kb-fake-overlay">
          <div className="kb-fake-dialog">
            <p className="kb-fake-title">Eintrag löschen?</p>
            <p>Das kann nicht rückgängig gemacht werden.</p>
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
            Notausgang: Demo-Dialog schließen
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
  const [status, setStatus] = useState('');

  const open = () => {
    const d = dialog.current;
    if (!d) return;
    d.returnValue = '';
    d.showModal();
    // Bei destruktiven Aktionen zuerst die harmlose Option fokussieren
    cancel.current?.focus();
  };

  const onClose = () => {
    const value = dialog.current?.returnValue;
    setStatus(value === 'confirm' ? 'Gelöscht (nur in der Demo).' : value === 'cancel' ? 'Abgebrochen.' : 'Mit Escape geschlossen.');
    // Sicherheitshalber selbst zurückgeben, statt sich auf den Browser zu verlassen
    trigger.current?.focus();
  };

  return (
    <div className="kb-dlg-wrap">
      <FileRow onDelete={open} triggerRef={trigger} status={status} />
      <dialog ref={dialog} className="kb-dialog" aria-labelledby={`${id}-title`} onClose={onClose}>
        <h4 id={`${id}-title`} className="kb-dialog-title">
          Eintrag löschen?
        </h4>
        <p>Das kann nicht rückgängig gemacht werden.</p>
        <form method="dialog" className="kb-dlg-actions">
          <button ref={cancel} value="cancel" className="kb-act">
            Abbrechen
          </button>
          <button value="confirm" className="kb-act kb-act--solid">
            Löschen
          </button>
        </form>
      </dialog>
    </div>
  );
}
