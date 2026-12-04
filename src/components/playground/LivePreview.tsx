'use client';

import { useEffect, useRef, useState } from 'react';

// Grundstil im iframe. Die Vorschau ist bewusst "nackt": keine Styles der Lern-Seite,
// damit du siehst, was dein CSS allein bewirkt.
const BASE_CSS = `:root{color-scheme:light;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:16px}`;

interface Props {
  /** Pflicht: Name des iframes für Screenreader, z.B. "Vorschau: Box Model" */
  title: string;
  /** Inhalt von <body> */
  html: string;
  css: string;
  /** Mindesthöhe in px. Die Höhe wächst mit dem Inhalt. */
  minHeight?: number;
  /** Wird nach jedem Rendern aufgerufen, z.B. um Werte mit getComputedStyle zu messen */
  onRender?: (doc: Document) => void;
}

/**
 * Isolierte Live-Vorschau in einem iframe mit sandbox="allow-same-origin" (ohne allow-scripts).
 * - Im iframe läuft kein JavaScript, auch nicht aus eingegebenem HTML (z.B. onerror="…").
 * - Formulare werden nicht abgeschickt, Popups und Navigation sind gesperrt.
 * - allow-same-origin erlaubt nur der Lern-Seite, hineinzuschauen und Werte zu messen.
 * HTML und CSS werden nach dem ersten Laden direkt ersetzt statt das iframe neu zu laden: kein Flackern.
 */
export function LivePreview({ title, html, css, minHeight = 160, onRender }: Props) {
  const ref = useRef<HTMLIFrameElement>(null);
  const [doc, setDoc] = useState<Document | null>(null);
  const [height, setHeight] = useState(minHeight);
  const onRenderRef = useRef(onRender);
  onRenderRef.current = onRender;
  // onLoad kann während der Hydration feuern, bevor React die Komponente eingehängt hat.
  // Ein setState dann erzeugt eine Warnung. Der Effekt unten fängt diesen Fall ohnehin ab.
  const mounted = useRef(false);

  // Das Grundgerüst wird nur einmal gesetzt
  const [srcDoc] = useState(
    () =>
      `<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${BASE_CSS}</style><style id="pg-css"></style></head><body></body></html>`,
  );

  // Das iframe kann schon vor der Hydration fertig geladen sein (dann verpasst React onLoad).
  // Deshalb beim Einhängen prüfen und kurz nachfassen, bis das Grundgerüst da ist.
  useEffect(() => {
    mounted.current = true;
    const frame = ref.current;
    const ready = () => {
      const d = frame?.contentDocument;
      if (d?.readyState === 'complete' && d.getElementById('pg-css')) {
        setDoc((cur) => cur ?? d);
        return true;
      }
      return false;
    };
    let timer: number | undefined;
    if (!ready()) {
      let tries = 0;
      timer = window.setInterval(() => {
        if (ready() || ++tries > 100) window.clearInterval(timer);
      }, 100);
    }
    return () => {
      mounted.current = false;
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (!doc) return;
    const style = doc.getElementById('pg-css');
    if (style) style.textContent = css;
    if (doc.body.innerHTML !== html) doc.body.innerHTML = html;
    // setTimeout statt requestAnimationFrame: läuft auch in Hintergrund-Tabs.
    // Das Messen selbst (offsetHeight, getComputedStyle) erzwingt ohnehin ein aktuelles Layout.
    const timer = window.setTimeout(() => {
      setHeight(Math.max(minHeight, Math.ceil(doc.documentElement.offsetHeight)));
      onRenderRef.current?.(doc);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [doc, html, css, minHeight]);

  // Höhe nachführen, wenn sich der Inhalt anders ändert (z.B. Bilder laden, Breite ändert sich)
  useEffect(() => {
    if (!doc) return;
    const ro = new ResizeObserver(() => {
      setHeight(Math.max(minHeight, Math.ceil(doc.documentElement.offsetHeight)));
      onRenderRef.current?.(doc);
    });
    ro.observe(doc.body);
    // Auch das iframe selbst: Ändert sich seine Breite von außen, meldet der Body im iframe das nicht zuverlässig
    if (ref.current) ro.observe(ref.current);
    return () => ro.disconnect();
  }, [doc, minHeight]);

  return (
    <iframe
      ref={ref}
      title={title}
      className="pg-frame"
      sandbox="allow-same-origin"
      srcDoc={srcDoc}
      style={{ height }}
      onLoad={(e) => {
        if (mounted.current) setDoc(e.currentTarget.contentDocument);
      }}
    />
  );
}
