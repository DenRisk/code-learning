/**
 * Fokus über eine Taste zum Antippen. Nach einem Fingertipp zeigt der Browser keinen Fokusring,
 * deshalb trägt das Element solange data-kb-focus (Ring in mini-goodbad.css), wie bei KeyButtons.
 */
export function kbFocus(el: HTMLElement | undefined) {
  if (!el) return;
  if (document.activeElement === el) el.blur();
  el.setAttribute('data-kb-focus', '');
  el.addEventListener('blur', () => el.removeAttribute('data-kb-focus'), { once: true });
  el.focus({ preventScroll: true });
}
