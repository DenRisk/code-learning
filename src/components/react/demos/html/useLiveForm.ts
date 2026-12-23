'use client';

import { useCallback, useRef, useState } from 'react';

// Gemeinsamer Unterbau der Formular-Demos (formular-grundlagen, formdata-buttons, input-typen).
// Das Formular steht in einer LivePreview: iframe mit Sandbox, ohne Skripte und ohne allow-forms.
// Der Browser schickt dort nie etwas ab. Die Listener hängt die Lern-Seite von außen an.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type El = any;

interface Handlers {
  /** Liest das Formular neu aus. Läuft nach jedem Rendern und nach jeder Eingabe. */
  measure: (doc: Document) => void;
  /** Klick auf einen Button in der Vorschau. viaEnter: Der Browser hat ihn nach Enter im Textfeld geklickt. */
  onButton?: (btn: El, viaEnter: boolean) => void;
  /** Eingabe durch den Nutzer, vor dem Messen */
  onInput?: () => void;
}

/** Grundstil für die kleinen Formulare. Die Vorschau ist immer hell. */
export const FORM_CSS = `body { padding: 12px; }
form { display: grid; gap: 8px; }
label { display: flex; flex-wrap: wrap; align-items: center; gap: 2px 8px; }
input, button { box-sizing: border-box; font: inherit; }
input:not([type]), input[type=text], input[type=email], input[type=number], input[type=date] {
  flex: 1 1 150px; min-width: 0; padding: 4px 8px;
  border: 1px solid #8a7895; border-radius: 6px;
}
input:disabled { color: #5f5f5f; background: #eee; }
input[type=checkbox] { width: 18px; height: 18px; margin: 0; }
.btns { display: flex; flex-wrap: wrap; gap: 8px; }
button {
  padding: 5px 12px; border: 1px solid #5b4a63; border-radius: 8px;
  color: #1e1226; background: #f6ecf2; cursor: pointer;
}
:focus-visible { outline: 3px solid #2f6fbf; outline-offset: 2px; }`;

export function useLiveForm(handlers: Handlers) {
  const ref = useRef(handlers);
  ref.current = handlers;
  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const seen = useRef(new WeakSet<object>());
  /** Eingaben des Nutzers nach name, damit sie einen Umbau des HTML überstehen */
  const typed = useRef(new Map<string, string | boolean>());
  const lastEnter = useRef(-1000);
  const [frameKey, setFrameKey] = useState(0);

  const measure = useCallback(() => {
    if (docRef.current) ref.current.measure(docRef.current);
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        const input = (e: Event) => {
          const t = e.target as El;
          if (t?.dataset?.keep) typed.current.set(t.dataset.keep, t.type === 'checkbox' ? t.checked : t.value);
          ref.current.onInput?.();
          measure();
        };
        doc.addEventListener('input', input);
        doc.addEventListener('change', input);
        doc.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' && (e.target as El)?.localName === 'input') lastEnter.current = performance.now();
        });
        doc.addEventListener('click', (e) => {
          const btn = (e.target as El)?.closest?.('button');
          if (!btn) return;
          // Die Sandbox bricht das Abschicken ohnehin ab. Ein Reset soll dagegen wirklich laufen.
          if (btn.type === 'submit') e.preventDefault();
          const viaEnter = performance.now() - lastEnter.current < 200;
          lastEnter.current = -1000;
          ref.current.onButton?.(btn, viaEnter);
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
        doc.addEventListener('reset', () => {
          typed.current.clear();
          // reset feuert vor dem Zurücksetzen
          window.setTimeout(measure, 0);
        });
      }
      doc.querySelectorAll('[data-keep]').forEach((node) => {
        const el = node as El;
        if (seen.current.has(el)) return;
        seen.current.add(el);
        const v = typed.current.get(el.dataset.keep);
        if (typeof v === 'boolean') el.checked = v;
        else if (v !== undefined) el.value = v;
      });
      measure();
    },
    [measure],
  );

  /** Frisches iframe: Eingaben, Haken und Fokus sind wieder wie am Anfang */
  const resetForm = useCallback(() => {
    typed.current.clear();
    docRef.current = null;
    setFrameKey((k) => k + 1);
  }, []);

  return { docRef, onRender, measure, resetForm, frameKey };
}

/** HTML der Vorschau für die Code-Ansicht, ohne das interne data-keep */
export const cleanHtml = (html: string) => html.replace(/ data-keep="[^"]*"/g, '');
