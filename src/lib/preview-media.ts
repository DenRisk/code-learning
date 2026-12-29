// Vorschauen der Karteikarten: Die Beispiele nennen Dateien, die es nicht gibt („hero.jpg“),
// oder fremde Seiten (YouTube, example.com). Damit die Vorschau nichts lädt und trotzdem etwas zeigt,
// ersetzt dieser Schritt sie beim Build durch eingebaute Platzhalter. Der gezeigte Code bleibt unverändert.
// Auf dem Platzhalter steht der Dateiname. Bei <picture> sieht man so, welche Quelle der Browser gewählt hat.
// Bei Größen im srcset (400w, 2x) steht nur der Name ohne Größe: Chrome nimmt von eingebauten Bildern
// immer das größte, weil nichts geladen werden muss. Ein Dateiname wäre dort eine falsche Auskunft.

interface Size {
  w: number;
  h: number;
}

const PHOTO: Size = { w: 300, h: 200 };
const VIDEO: Size = { w: 300, h: 169 };

const INK = '#1e1226';
const STAR = 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z';
// Kleine Symbole, an denen das Beispiel hängt (z.B. Sterne einer Bewertung)
const ICONS: [RegExp, string][] = [
  [/(star|stern)-(empty|leer)/, `<path d="${STAR}" fill="none" stroke="${INK}" stroke-width="1.5"/>`],
  [/star|stern/, `<path d="${STAR}" fill="${INK}"/>`],
  [/herz|heart/, `<path d="M12 20S4 15 4 9a4 4 0 0 1 8-1.5A4 4 0 0 1 20 9c0 6-8 11-8 11z" fill="${INK}"/>`],
  [/lupe|search/, `<path d="M15 15l5 5M16 10a6 6 0 1 1-12 0 6 6 0 0 1 12 0z" fill="none" stroke="${INK}" stroke-width="2"/>`],
  [/cart|korb/, `<path d="M3 4h3l2 11h10l2-8H7M10 20h.01M17 20h.01" fill="none" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`],
];

const fileName = (url: string) => url.split(/[?#]/)[0]!.split('/').pop() || url;
/** „foto-800.jpg“ → „foto“ */
const neutralName = (url: string) => fileName(url).replace(/(-\d+)?\.\w+$/, '');
const escapeXml = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dataUri = (svg: string) => `data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}`;

/** preserveAspectRatio="none": Das Bild verzerrt sich wie ein Foto, wenn CSS Breite und Höhe falsch setzt */
const svg = ({ w, h }: Size, viewBox: string, body: string) =>
  dataUri(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}" preserveAspectRatio="none">${body}</svg>`);

/** Foto mit Kreis bei 72 % / 30 %: dieselbe Stelle wie in den geschriebenen Vorschauen (object-position) */
function photo(name: string, { w, h }: Size, kind: 'image' | 'video' = 'image'): string {
  const font = Math.round(Math.min((w * 1.3) / name.length, Math.max(h / 8, 13)));
  // Beim Video liegen unten die Bedienelemente, dort steht der Name oben
  const label = `<text x="${w / 2}" y="${Math.round(h * (kind === 'video' ? 0.3 : 0.75))}" text-anchor="middle" dominant-baseline="central" font-family="system-ui,sans-serif" font-size="${font}" fill="${INK}">${escapeXml(name)}</text>`;
  const dot = `<circle cx="${Math.round(w * 0.72)}" cy="${Math.round(h * 0.3)}" r="${Math.round(h * 0.12)}" fill="#d6186f"/>`;
  return svg({ w, h }, `0 0 ${w} ${h}`, `<rect width="${w}" height="${h}" fill="#dbeafe"/>${kind === 'image' ? dot : ''}${label}`);
}

/** Platzhalter für eine Bilddatei. `size` steht im Markup, sonst entscheidet der Dateiname. */
function image(url: string, size?: Size): string {
  const name = fileName(url);
  if (!size && name.endsWith('.svg')) {
    if (/welle|linie/.test(name)) return svg({ w: 160, h: 12 }, '0 0 160 12', `<path d="M0 6q10-8 20 0t20 0 20 0 20 0 20 0 20 0 20 0 20 0" fill="none" stroke="${INK}" stroke-width="2"/>`);
    const icon = ICONS.find(([re]) => re.test(name));
    if (icon) return svg({ w: 24, h: 24 }, '0 0 24 24', icon[1]);
  }
  if (!size && name.startsWith('logo')) return photo(name, { w: 120, h: 40 });
  return photo(name, size ?? PHOTO);
}

// Ein Attribut mit Wert. Die Tag-Suche überspringt > in Anführungszeichen.
const ATTR = /\s([a-z-]+)\s*=\s*("[^"]*"|'[^']*'|[^\s"'>]+)/gi;
const TAG = /<(img|source|video|audio|track|iframe|use)\b((?:"[^"]*"|'[^']*'|[^'">])*)>/gi;

function readAttrs(attrs: string): Record<string, string> {
  return Object.fromEntries([...attrs.matchAll(ATTR)].map((m) => [m[1]!.toLowerCase(), m[2]!.replace(/^["']|["']$/g, '')]));
}
const without = (attrs: string, ...names: string[]) => attrs.replace(ATTR, (all, name: string) => (names.includes(name.toLowerCase()) ? '' : all));
const withValue = (attrs: string, name: string, value: string) =>
  attrs.replace(ATTR, (all, n: string) => (n.toLowerCase() === name ? ` ${name}="${value}"` : all));

function sizeOf(a: Record<string, string>): Size | undefined {
  const w = Number(a.width);
  const h = Number(a.height);
  return w > 0 && h > 0 ? { w, h } : undefined;
}

const isFile = (url: string | undefined): url is string => !!url && !/^(data:|#)/.test(url.trim());

/** Jede Datei im srcset bekommt die Größe, die ihr Deskriptor verspricht (400w, 2x) */
function srcset(value: string, size: Size | undefined): string {
  return value
    .split(',')
    .map((part) => {
      const [url = '', descriptor = ''] = part.trim().split(/\s+/);
      const n = parseFloat(descriptor);
      const base = size ?? PHOTO;
      if (!descriptor) return image(url, size);
      let own = size;
      if (descriptor.endsWith('w')) own = { w: n, h: Math.round((n * base.h) / base.w) };
      else if (descriptor.endsWith('x')) own = { w: base.w * n, h: base.h * n };
      return `${image(neutralName(url), own)} ${descriptor}`;
    })
    .join(', ');
}

function embeddedPage(url: string): string {
  const host = /^https?:\/\/([^/]+)/.exec(url)?.[1] ?? url;
  return escapeXml(
    `<body style="margin:0;padding:12px;font:14px/1.4 system-ui,sans-serif;color:${INK};background:#dbeafe">Hier steht die eingebettete Seite von ${escapeXml(host)}</body>`,
  );
}

/** Ersetzt in einem Beispiel alle Dateien und fremden Seiten durch eingebaute Platzhalter */
export function withPlaceholders(html: string): string {
  return html.replace(TAG, (all, rawTag: string, attrs: string, offset: number) => {
    const tag = rawTag.toLowerCase();
    const a = readAttrs(attrs);
    let next = attrs;

    if (tag === 'img' || tag === 'source') {
      // <source> ohne Maße: Das folgende <img> im selben <picture> kennt sie
      const following = tag === 'source' ? /<img\b((?:"[^"]*"|'[^']*'|[^'">])*)>/i.exec(html.slice(offset))?.[1] : undefined;
      const size = sizeOf(a) ?? (following ? sizeOf(readAttrs(following)) : undefined);
      if (isFile(a.srcset)) next = withValue(next, 'srcset', srcset(a.srcset, size));
      if (isFile(a.src)) next = tag === 'img' ? withValue(next, 'src', image(a.srcset ? neutralName(a.src) : a.src, size)) : without(next, 'src');
    } else if (tag === 'video') {
      const name = fileName(a.poster ?? a.src ?? 'Video');
      if (a.src || !a.poster) next = `${without(next, 'src', 'poster')} poster="${photo(name, sizeOf(a) ?? VIDEO, 'video')}"`;
      else if (isFile(a.poster)) next = withValue(next, 'poster', photo(name, sizeOf(a) ?? VIDEO, 'video'));
    } else if (tag === 'iframe') {
      if (isFile(a.src)) next = `${without(next, 'src')}${a.srcdoc === undefined ? ` srcdoc="${embeddedPage(a.src)}"` : ''}`;
    } else if (tag === 'use') {
      // Ohne # sucht der Browser eine Datei. Das Ergebnis ist dasselbe: Es erscheint nichts.
      if (isFile(a.href)) next = without(next, 'href');
    } else {
      next = without(next, 'src');
    }
    return next === attrs ? all : `<${rawTag}${next}>`;
  });
}
