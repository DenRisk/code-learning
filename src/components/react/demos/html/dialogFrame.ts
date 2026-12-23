// Helfer für Demos mit <dialog> in einer LivePreview (html/dialog, html/native-statt-js).
// Der Dialog liegt im iframe. Er sperrt nur das Dokument der Vorschau, nie die Lern-Seite.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type El = any;

/** Kurze Beschreibung des fokussierten Elements */
export function describeFocus(el: El): string {
  if (!el || el.localName === 'body') return 'body';
  if (el.localName === 'input') return `Feld „${el.labels?.[0]?.textContent?.trim() ?? ''}“`;
  const text = String(el.textContent ?? '').trim();
  return el.localName === 'button' ? `Button „${text}“` : el.localName;
}

/** Führt etwas im iframe aus und gibt den Fokus der Lern-Seite danach zurück */
export function keepOuterFocus(run: () => void) {
  const outer = document.activeElement as HTMLElement | null;
  run();
  if (outer && outer !== document.body && document.activeElement !== outer) outer.focus({ preventScroll: true });
}

/** Lässt sich das Element gerade per Skript fokussieren? Der Fokus liegt danach wieder dort, wo er war. */
export function canFocus(doc: Document, el: El): boolean {
  let ok = false;
  const prev: El = doc.activeElement;
  const outer = document.activeElement as HTMLElement | null;
  el.focus({ preventScroll: true });
  ok = doc.activeElement === el;
  if (ok && prev !== el) {
    if (prev && prev !== doc.body) prev.focus({ preventScroll: true });
    else el.blur();
  }
  if (outer && outer !== document.body && document.activeElement !== outer) outer.focus({ preventScroll: true });
  return ok;
}

const watched = new WeakSet<object>();

/** Ruft fn nach jeder Änderung des open-Attributs auf. Mehrfacher Aufruf für dasselbe Element schadet nicht. */
export function watchOpen(dialog: El, fn: (dialog: El) => void) {
  if (!dialog || watched.has(dialog)) return;
  watched.add(dialog);
  new MutationObserver(() => fn(dialog)).observe(dialog, { attributes: true, attributeFilter: ['open'] });
}

const helped = new WeakSet<Document>();

/** Kennt der Browser den Befehl an einem Button nicht, führt ihn die Lern-Seite aus. Sonst passiert nichts. */
export function commandFallback(doc: Document) {
  if (helped.has(doc)) return;
  helped.add(doc);
  doc.addEventListener('click', (e) => {
    const btn: El = (e.target as El)?.closest?.('button[commandfor]');
    const cmd = btn?.getAttribute('command');
    if (!btn || btn.command === cmd) return;
    const d: El = doc.getElementById(btn.getAttribute('commandfor'));
    const value = btn.getAttribute('value') ?? undefined;
    if (cmd === 'show-modal' && !d.open) d.showModal();
    else if (cmd === 'request-close' && d.requestClose) d.requestClose(value);
    else if (cmd === 'close' || cmd === 'request-close') d.close(value);
  });
}

/** Aussehen von Buttons und Dialogen in der Vorschau. Der Fokus ist immer sichtbar, auch nach einem Klick. */
export const DIALOG_BASE_CSS = `button, input {
  font: inherit;
  padding: 5px 12px;
  border: 1px solid #5b4a63;
  border-radius: 6px;
  background: #f3eef7;
  color: #1e1226;
}

:focus {
  outline: 3px solid #c21366;
  outline-offset: 2px;
}

dialog {
  outline: none;
  box-sizing: border-box;
  max-width: 270px;
  padding: 14px 16px;
  border: 1px solid #5b4a63;
  border-radius: 10px;
}

dialog::backdrop {
  background: rgb(30 18 38 / 0.5);
}

p {
  margin: 0 0 10px;
}`;
