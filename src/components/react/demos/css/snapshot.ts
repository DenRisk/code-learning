// Pixel eines CSS-Effekts messen: Ein iframe lässt sich nicht pixelweise auslesen. Deshalb zeichnet der Browser
// dieselbe Fläche als SVG-Bild mit <foreignObject> in eine Canvas, und die Seite liest dort die Pixel.
// Bilder laden keine externen Ressourcen und führen kein Skript aus. `style` kommt nur aus festen Reglerwerten.

export type RGBA = [number, number, number, number];

/** Zeichnet eine Fläche W × H mit dem angegebenen Inline-Stil. `defs`: optionales SVG-Markup für url(#id). */
export async function snapshot(style: string, W: number, H: number, defs = ''): Promise<(x: number, y: number) => RGBA> {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${defs}<foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px;${style.replace(/"/g, "'")}"></div></foreignObject></svg>`;
  const img = new Image();
  img.width = W;
  img.height = H;
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Kein Canvas-Kontext');
  ctx.drawImage(img, 0, 0);
  const { data } = ctx.getImageData(0, 0, W, H);
  return (x, y) => {
    const i = (y * W + x) * 4;
    return [data[i], data[i + 1], data[i + 2], data[i + 3]];
  };
}
