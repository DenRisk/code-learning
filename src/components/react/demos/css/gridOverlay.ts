// Zeichnet Grid-Linien mit Nummern in eine Vorschau und ordnet Items den Linien zu.
// Grundlage sind Messwerte: Spuren aus getComputedStyle, Rechtecke aus getBoundingClientRect.
// Aufbau der Vorschau: <div class="stage"><div class="grid">…</div></div>

/** Was die Demo über eine Achse weiß: explizite Spuren und implizite Spuren davor */
export interface AxisInfo {
  explicit: number;
  before?: number;
}

export interface GridMeasure {
  /** Spurgrößen in px, explizite und implizite */
  cols: number[];
  rows: number[];
  /** Start- und Endlinie eines Items (1 = erste explizite Linie), null = passt zu keiner Spur */
  locate: (el: Element) => { col: [number, number] | null; row: [number, number] | null };
}

/** Styles für Bühne und Linien. Das Grid liegt über den Linien, damit sie keinen Text durchstreichen. Nur Darstellung, steht nicht im gezeigten Code. */
export const GRID_LINES_CSS = `body{padding:0}
.stage{position:relative;padding:28px 30px}
.stage .grid{position:relative;z-index:1}
.item{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-width:0;min-height:30px;border:2px solid #4f8fcf;border-radius:4px;background:#dcecff;color:#1e1226;font:600 13px/1.2 ui-monospace,monospace}
.pink{border-color:#c21366;background:#fbd0e3}
.ov{position:absolute;left:0;top:0;width:0;height:0;pointer-events:none}
.ov>*{position:absolute;box-sizing:border-box}
.vl{border-left:2px solid #1d4ed8;margin-left:-1px}
.hl{border-top:2px solid #1d4ed8;margin-top:-1px}
.vl.imp{border-left:2px dashed #b45309}
.hl.imp{border-top:2px dashed #b45309}
.lab{padding:1px 3px;border-radius:3px;background:#fff;color:#1d4ed8;font:700 12px/1.2 ui-monospace,monospace;white-space:nowrap}
.lab.imp{color:#a3470a}`;

const near = (a: number, b: number) => Math.abs(a - b) < 1.5;

/** "[a] 100px 22.5px" → [100, 22.5]. Liniennamen in eckigen Klammern fallen weg. */
const parseTracks = (value: string) =>
  value
    .replace(/\[[^\]]*\]/g, ' ')
    .trim()
    .split(/\s+/)
    .map(parseFloat)
    .filter(Number.isFinite);

function axis(sizes: number[], gap: number, origin: number) {
  const starts: number[] = [];
  let pos = origin;
  sizes.forEach((s) => {
    starts.push(pos);
    pos += s + gap;
  });
  const ends = starts.map((p, i) => p + sizes[i]);
  const n = sizes.length;
  // Linien liegen am Rand und in der Mitte jeder Lücke
  const lines = Array.from({ length: n + 1 }, (_, i) => (i === 0 ? origin : i === n ? ends[n - 1] : (ends[i - 1] + starts[i]) / 2));
  return { starts, ends, lines };
}

/**
 * Misst das Grid und zeichnet die Linien der angegebenen Achsen.
 * Oben und links stehen die positiven Nummern, mit negative: true unten und rechts die negativen.
 */
export function drawGridLines(doc: Document, axes: { cols?: AxisInfo; rows?: AxisInfo; negative?: boolean }): GridMeasure | null {
  const win = doc.defaultView;
  const stage = doc.querySelector<HTMLElement>('.stage');
  const grid = doc.querySelector<HTMLElement>('.grid');
  if (!win || !stage || !grid) return null;
  stage.querySelector('.ov')?.remove();

  const cs = win.getComputedStyle(grid);
  const cols = parseTracks(cs.gridTemplateColumns);
  const rows = parseTracks(cs.gridTemplateRows);
  const sr = stage.getBoundingClientRect();
  const gr = grid.getBoundingClientRect();
  const ox = gr.left - sr.left;
  const oy = gr.top - sr.top;
  const x = axis(cols, parseFloat(cs.columnGap) || 0, ox);
  const y = axis(rows, parseFloat(cs.rowGap) || 0, oy);
  const w = x.lines[x.lines.length - 1] - ox;
  const h = y.lines[y.lines.length - 1] - oy;

  const ov = doc.createElement('div');
  ov.className = 'ov';
  ov.setAttribute('aria-hidden', 'true');
  const add = (cls: string, style: Partial<CSSStyleDeclaration>, text = '') => {
    const d = doc.createElement('div');
    d.className = cls;
    Object.assign(d.style, style);
    d.textContent = text;
    ov.appendChild(d);
  };
  const each = (lines: number[], a: AxisInfo, draw: (p: number, cls: string, pos: string | null, neg: string | null) => void) =>
    lines.forEach((p, i) => {
      const r = i - (a.before ?? 0); // 0 = erste explizite Linie
      draw(p, r < 0 || r > a.explicit ? ' imp' : '', r >= 0 ? String(r + 1) : null, axes.negative && r <= a.explicit ? String(r - a.explicit - 1) : null);
    });
  if (axes.cols)
    each(x.lines, axes.cols, (p, cls, pos, neg) => {
      add(`vl${cls}`, { left: `${p}px`, top: `${oy - 5}px`, height: `${h + 10}px` });
      if (pos) add(`lab${cls}`, { left: `${p}px`, top: `${oy - 7}px`, transform: 'translate(-50%,-100%)' }, pos);
      if (neg) add(`lab${cls}`, { left: `${p}px`, top: `${oy + h + 7}px`, transform: 'translateX(-50%)' }, neg);
    });
  if (axes.rows)
    each(y.lines, axes.rows, (p, cls, pos, neg) => {
      add(`hl${cls}`, { left: `${ox - 5}px`, top: `${p}px`, width: `${w + 10}px` });
      if (pos) add(`lab${cls}`, { left: `${ox - 7}px`, top: `${p}px`, transform: 'translate(-100%,-50%)' }, pos);
      if (neg) add(`lab${cls}`, { left: `${ox + w + 7}px`, top: `${p}px`, transform: 'translateY(-50%)' }, neg);
    });
  stage.appendChild(ov);

  const range = (a: ReturnType<typeof axis>, from: number, to: number, before = 0): [number, number] | null => {
    const i = a.starts.findIndex((p) => near(p, from));
    const j = a.ends.findIndex((p) => near(p, to));
    return i < 0 || j < i ? null : [i - before + 1, j - before + 2];
  };
  return {
    cols,
    rows,
    locate: (el) => {
      const r = el.getBoundingClientRect();
      return {
        col: range(x, r.left - sr.left, r.right - sr.left, axes.cols?.before),
        row: range(y, r.top - sr.top, r.bottom - sr.top, axes.rows?.before),
      };
    },
  };
}
