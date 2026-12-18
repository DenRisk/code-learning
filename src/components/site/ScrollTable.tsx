'use client';

import { useEffect, useRef, useState, type TableHTMLAttributes } from 'react';

/**
 * Markdown-Tabelle in einem waagerecht scrollbaren Rahmen.
 * Nur wenn die Tabelle wirklich breiter ist als der Platz, wird der Rahmen per Tastatur erreichbar
 * (tabIndex 0 + Name), damit man ihn mit den Pfeiltasten scrollen kann. Sonst kein zusätzlicher Tab-Stopp.
 */
export function ScrollTable(props: TableHTMLAttributes<HTMLTableElement>) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrolls, setScrolls] = useState(false);
  const [label, setLabel] = useState('Tabelle');

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Eindeutiger Name aus den Spaltenköpfen, damit mehrere Tabellen auf einer Seite unterscheidbar sind
    const headsOf = (box: Element) =>
      [...box.querySelectorAll('thead th')].map((th) => th.textContent?.trim()).filter(Boolean).join(', ');
    const heads = headsOf(el);
    if (heads) {
      // Gleiche Spaltenköpfe weiter oben auf der Seite: durchnummerieren, damit die Namen eindeutig bleiben
      const same = [...document.querySelectorAll('.table-scroll')].filter((box) => headsOf(box) === heads);
      const nr = same.indexOf(el) + 1;
      setLabel(`Tabelle: ${heads}${same.length > 1 ? ` (${nr} von ${same.length})` : ''}`);
    }
    const check = () => setScrolls(el.scrollWidth > el.clientWidth + 1);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    // Auch die Tabelle selbst: Wächst sie nach dem Einhängen (Schrift lädt, Inhalt ändert sich), bleibt der Rahmen gleich groß
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      className="table-scroll"
      {...(scrolls ? { tabIndex: 0, role: 'region', 'aria-label': `${label} (waagerecht scrollbar)` } : {})}
    >
      <table {...props} />
    </div>
  );
}
