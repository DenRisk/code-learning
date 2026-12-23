import { useCallback, useRef, useState } from 'react';

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Fenstergrenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type El = any;

/**
 * Verbindet eine kleine Formular-Demo mit den echten Feldern in ihrer LivePreview.
 * `sync` überträgt den Zustand der Demo auf die Felder und gibt die neu gemessenen Werte zurück.
 * `onEvent` läuft bei Eingaben in der Vorschau. Ohne `onEvent` wird nur neu gemessen.
 * Die Listener hängt die Lern-Seite an. Im iframe selbst läuft kein Skript, und es wird nie etwas abgeschickt.
 */
export function useLiveField<T>(sync: (doc: Document) => T | null, onEvent?: (event: Event, doc: Document) => void) {
  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const syncRef = useRef(sync);
  syncRef.current = sync;
  const eventRef = useRef(onEvent);
  eventRef.current = onEvent;
  const [measured, setMeasured] = useState<T | null>(null);

  const update = useCallback(() => {
    if (docRef.current) setMeasured(syncRef.current(docRef.current));
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        for (const type of ['input', 'change', 'focusout']) {
          doc.addEventListener(type, (e) => {
            eventRef.current?.(e, doc);
            // Erst nach dem Event messen: Dann steht auch :user-invalid fest
            window.setTimeout(update, 0);
          });
        }
        // Enter würde das Formular abschicken. Die Sandbox sperrt das ohnehin, meldet es aber in der Konsole.
        doc.addEventListener('keydown', (e) => {
          if (e.key === 'Enter') e.preventDefault();
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      update();
    },
    [update],
  );

  return { measured, update, onRender, docRef };
}

/** Eintragsliste wie beim Abschicken, z.B. ['land="de"'] */
export function entriesOf(form: El): string[] {
  let data: FormData;
  try {
    data = new FormData(form);
  } catch {
    // Manche Browser nehmen nur Formulare aus dem eigenen Fenster an
    data = new form.ownerDocument.defaultView.FormData(form);
  }
  return Array.from(data.entries()).map(([k, v]) => `${k}=${JSON.stringify(v)}`);
}
