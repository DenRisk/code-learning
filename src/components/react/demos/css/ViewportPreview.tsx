'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { LivePreview } from '@/components/playground/LivePreview';
import '../../../../styles/demos/viewport-preview.css';

interface Props {
  /** Name des iframes für Screenreader */
  title: string;
  html: string;
  css: string;
  /** Breite des iframes in CSS-Pixeln. Das ist der Viewport für das CSS darin. */
  width: number;
  /** Diese Breite füllt die Bühne ganz aus. Schmalere Fenster erscheinen dann auch schmaler. Standard: width */
  base?: number;
  /** Höchste sichtbare Höhe in px. Höhere Fenster werden stärker verkleinert. */
  maxHeight?: number;
  /** Statt zu verkleinern: fester Maßstab. Gezeigt wird nur der Ausschnitt links oben, `height` px hoch. */
  crop?: { scale: number; height: number };
  /** Zeile über dem Fenster */
  label?: string;
  minHeight?: number;
  onRender?: (doc: Document) => void;
}

/**
 * Vorschau mit eigener Fensterbreite. transform verkleinert nur die Darstellung:
 * Media Queries, vw und innerWidth im iframe richten sich weiter nach `width`.
 */
export function ViewportPreview({ title, html, css, width, base = width, maxHeight, crop, label, minHeight = 60, onRender }: Props) {
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const docRef = useRef<Document | null>(null);
  const onRenderRef = useRef(onRender);
  onRenderRef.current = onRender;
  const widthRef = useRef(width);
  widthRef.current = width;
  const [size, setSize] = useState({ stage: 300, frame: minHeight });
  // Chrome rundet die Breite eines iframes auf ganze Pixel. Mit zoom: 2 bleibt ein halber Pixel erhalten.
  // Nimmt ein Browser den Inhalt des iframes nicht mit, sieht dieser ein doppelt so breites Fenster: dann ohne zoom.
  const [zoomFails, setZoomFails] = useState(false);
  const zoom = !Number.isInteger(width) && !zoomFails ? 2 : 1;
  const zoomRef = useRef(zoom);
  zoomRef.current = zoom;

  const measure = useCallback(() => {
    if (!stage.current || !inner.current) return;
    // offsetHeight ist die Layout-Höhe, transform ändert sie nicht
    const next = { stage: stage.current.clientWidth, frame: inner.current.offsetHeight };
    setSize((p) => (p.stage === next.stage && p.frame === next.frame ? p : next));
  }, []);

  useEffect(() => {
    if (!stage.current || !inner.current) return;
    const ro = new ResizeObserver(measure);
    ro.observe(stage.current);
    ro.observe(inner.current);
    return () => ro.disconnect();
  }, [measure]);

  const render = useCallback((doc: Document) => {
    docRef.current = doc;
    // Erst das Layout der Lern-Seite aktualisieren: Dabei bekommt das iframe seine neue Breite
    const win = doc.defaultView;
    win?.frameElement?.getBoundingClientRect();
    if (win && zoomRef.current > 1 && win.innerWidth > widthRef.current * 1.5) {
      setZoomFails(true);
      return;
    }
    onRenderRef.current?.(doc);
  }, []);

  // Nach jeder Änderung noch einmal messen: Das iframe bekommt seine neue Breite erst im nächsten Layout
  useEffect(() => {
    const t = window.setTimeout(() => {
      measure();
      if (docRef.current) render(docRef.current);
    }, 60);
    return () => window.clearTimeout(t);
  }, [width, zoom, html, css, measure, render]);

  let scale = crop?.scale ?? Math.min(1, size.stage / base);
  if (!crop && maxHeight) scale = Math.min(scale, maxHeight / Math.max(1, size.frame));

  return (
    <div ref={stage} className="vpp-stage">
      {label && <p className="vpp-label">{label}</p>}
      <div className="vpp-window" style={crop ? { height: crop.height } : { width: width * scale, height: size.frame * scale }}>
        <div ref={inner} className="vpp-inner" style={{ width, zoom, transform: scale / zoom === 1 ? undefined : `scale(${scale / zoom})` }}>
          <LivePreview title={title} html={html} css={css} minHeight={minHeight} onRender={render} />
        </div>
      </div>
    </div>
  );
}
