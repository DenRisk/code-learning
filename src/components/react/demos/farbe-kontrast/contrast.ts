// Kontrastberechnung exakt nach WCAG 2.2 (Definitionen „relative luminance“ und „contrast ratio“).
// Für die Anzeige wird abgerundet, geprüft wird immer mit dem exakten Wert.

export type Rgb = [number, number, number];

/** Akzeptiert #rgb und #rrggbb, mit oder ohne #. Gibt null bei ungültiger Eingabe. */
export function parseHex(input: string): Rgb | null {
  const m = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(input.trim());
  if (!m) return null;
  let h = m[1];
  if (h.length === 3) h = [...h].map((ch) => ch + ch).join('');
  const n = parseInt(h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function toHex([r, g, b]: Rgb): string {
  return `#${[r, g, b].map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
}

/** Schritt 1 und 2: 0–255 auf 0–1 normieren, dann die Gamma-Kurve rückgängig machen. */
export function channelToLinear(value8bit: number): number {
  const c = value8bit / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

/** Schritt 3: gewichten. Grün zählt am meisten, weil das Auge dafür am empfindlichsten ist. */
export function relativeLuminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map(channelToLinear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Schritt 4: (L1 + 0.05) / (L2 + 0.05), L1 ist die hellere Farbe. Ergebnis zwischen 1 und 21. */
export function contrastRatio(a: Rgb, b: Rgb): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/** Zwei Nachkommastellen, abgerundet: 4,499 wird zu „4,49“ und nie zu „4,50“. */
export function formatRatio(ratio: number): string {
  const floored = Math.floor(ratio * 100) / 100;
  return floored.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/** Lineare Mischung in sRGB, t = 0 ergibt a, t = 1 ergibt b. */
export function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [0, 1, 2].map((i) => Math.round(a[i] + (b[i] - a[i]) * t)) as Rgb;
}

/**
 * Sucht die nächstgelegene Textfarbe, die das Ziel erreicht:
 * mischt schrittweise Richtung Schwarz oder Weiß und nimmt den kürzeren Weg.
 */
export function nearestPassing(fg: Rgb, bg: Rgb, target: number): Rgb | null {
  let best: { t: number; color: Rgb } | null = null;
  for (const end of [[0, 0, 0], [255, 255, 255]] as Rgb[]) {
    for (let t = 0; t <= 1.0001; t += 0.005) {
      const c = mix(fg, end, t);
      if (contrastRatio(c, bg) >= target) {
        if (!best || t < best.t) best = { t, color: c };
        break;
      }
    }
  }
  return best?.color ?? null;
}
