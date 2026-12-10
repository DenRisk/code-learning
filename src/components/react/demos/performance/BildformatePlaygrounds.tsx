'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/bildformate.css';

/*
 * Drei kleine Playgrounds für performance/bildformate.
 * 1. Echte Kodierung: ein selbst gezeichnetes Canvas-Bild per canvas.toBlob als PNG, JPEG, WebP und AVIF.
 *    Ob der Browser ein Format kodieren kann, zeigt blob.type (laut HTML-Spezifikation sonst PNG).
 * 2. Speicher nach dem Dekodieren: Breite × Höhe × 4 Bytes. Reine Rechnung, vereinfachtes Modell.
 * 3. Welches Format? Nachschlagen nach web.dev und MDN, keine Messung.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="bfo-mini">{children}</div>;
}

const nf = new Intl.NumberFormat('de-DE');
const nf1 = new Intl.NumberFormat('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const mb = (bytes: number) => (bytes < 100000 ? `${nf.format(Math.round(bytes / 1000))} KB` : `${nf1.format(bytes / 1e6)} MB`);
/** Faktor lesbar: 123 ×, 3,1 ×, bei zu kleinen Dateien in Prozent */
const factor = (r: number) => (r >= 10 ? `${nf.format(Math.round(r))} ×` : r >= 0.9 ? `${nf1.format(r)} ×` : `${nf.format(Math.round(r * 100))} % (zu klein)`);

/* ------------------------------------------------------------------------------------------ */
/* 1. Gleiches Bild, vier Formate                                                             */
/* ------------------------------------------------------------------------------------------ */

type Motif = 'foto' | 'grafik';
type Fmt = 'png' | 'jpeg' | 'webp' | 'avif';

const W = 320;
const H = 200;
const FORMATS: { id: Fmt; mime: string; label: string }[] = [
  { id: 'png', mime: 'image/png', label: 'PNG' },
  { id: 'jpeg', mime: 'image/jpeg', label: 'JPEG' },
  { id: 'webp', mime: 'image/webp', label: 'WebP' },
  { id: 'avif', mime: 'image/avif', label: 'AVIF' },
];

/** Ausschnitt, der vergrößert gezeigt wird: Kanten, an denen Artefakte auffallen */
const CROP: Record<Motif, { x: number; y: number; w: number; h: number }> = {
  foto: { x: 150, y: 92, w: 80, h: 50 },
  grafik: { x: 20, y: 22, w: 80, h: 50 },
};

/** Fester Zufall, damit das Bild bei jedem Laden gleich ist */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Foto-ähnlich: weiche Verläufe, Hügel, Bäume und Bildrauschen wie bei einer Kamera */
function drawPhoto(ctx: CanvasRenderingContext2D) {
  const rnd = mulberry32(42);
  const sky = ctx.createLinearGradient(0, 0, 0, H * 0.7);
  sky.addColorStop(0, '#3f6fb8');
  sky.addColorStop(1, '#f2c08a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  const sun = ctx.createRadialGradient(250, 62, 4, 250, 62, 50);
  sun.addColorStop(0, 'rgba(255,246,220,1)');
  sun.addColorStop(1, 'rgba(255,246,220,0)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, W, H);
  const hills: [number, number, number, string, string][] = [
    [112, 14, 0.021, '#5d8a4a', '#3c6634'],
    [138, 10, 0.034, '#4b7a3c', '#2e5228'],
    [166, 8, 0.05, '#6c8f3e', '#3f5d27'],
  ];
  hills.forEach(([base, amp, f, top, bottom], i) => {
    const g = ctx.createLinearGradient(0, base - amp, 0, H);
    g.addColorStop(0, top);
    g.addColorStop(1, bottom);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(0, H);
    for (let x = 0; x <= W; x += 4) ctx.lineTo(x, base + amp * Math.sin(x * f + i * 1.7));
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  });
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W;
    const y = 112 + rnd() * 70;
    const r = 3 + rnd() * 6;
    ctx.fillStyle = `rgb(${20 + rnd() * 30},${55 + rnd() * 40},${25 + rnd() * 20})`;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 0.7, r * 1.4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Bildrauschen: jeder Pixel etwas heller oder dunkler
  const img = ctx.getImageData(0, 0, W, H);
  const d = img.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (rnd() - 0.5) * 26;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
}

/** Grafik: flache Farben, harte Kanten, Text */
function drawGraphic(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#d6186f';
  ctx.fillRect(16, 16, 132, 64);
  ctx.fillStyle = '#ffffff';
  ctx.font = '700 30px system-ui, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('LOGO', 34, 49);
  ctx.fillStyle = '#1f6fb8';
  ctx.beginPath();
  ctx.arc(240, 52, 36, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#1e1226';
  ctx.lineWidth = 1;
  for (let x = 16.5; x < 310; x += 24) {
    ctx.beginPath();
    ctx.moveTo(x, 104);
    ctx.lineTo(x, 136);
    ctx.stroke();
  }
  ctx.fillStyle = '#1e1226';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.fillText('Preis: 19,90 € pro Monat', 16, 164);
  ctx.fillStyle = '#e8a33d';
  ctx.fillRect(16, 182, 288, 6);
}

interface Encoded {
  fmt: Fmt;
  /** Typ, den der Browser wirklich geliefert hat */
  type: string;
  size: number;
  blob: Blob;
}

function toBlob(canvas: HTMLCanvasElement, mime: string, quality: number) {
  return new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, mime, quality));
}

export function EncoderPlayground() {
  const [motif, setMotif] = useState<Motif>('foto');
  const [quality, setQuality] = useState(75);
  const [view, setView] = useState<Fmt>('jpeg');
  const [res, setRes] = useState<{ key: string; list: Encoded[] } | null>(null);
  const [failed, setFailed] = useState(false);
  const sources = useRef<Partial<Record<Motif, HTMLCanvasElement>>>({});
  const origRef = useRef<HTMLCanvasElement>(null);
  const encRef = useRef<HTMLCanvasElement>(null);
  const key = `${motif}-${quality}`;
  const radioName = useId();

  const source = (m: Motif) => {
    let c = sources.current[m];
    if (!c) {
      c = document.createElement('canvas');
      c.width = W;
      c.height = H;
      const ctx = c.getContext('2d');
      if (!ctx) return null;
      if (m === 'foto') drawPhoto(ctx);
      else drawGraphic(ctx);
      sources.current[m] = c;
    }
    return c;
  };

  // Kodieren: kurz warten, damit Ziehen am Regler nicht bei jedem Schritt vier Bilder erzeugt
  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(async () => {
      const c = source(motif);
      if (!c) {
        setFailed(true);
        return;
      }
      const list: Encoded[] = [];
      for (const f of FORMATS) {
        const blob = await toBlob(c, f.mime, quality / 100);
        if (cancelled) return;
        if (blob) list.push({ fmt: f.id, type: blob.type, size: blob.size, blob });
      }
      setRes({ key: `${motif}-${quality}`, list });
    }, 150);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [motif, quality]);

  // Original-Ausschnitt zeichnen
  useEffect(() => {
    const c = source(motif);
    const out = origRef.current?.getContext('2d');
    if (!c || !out) return;
    const r = CROP[motif];
    out.imageSmoothingEnabled = false;
    out.drawImage(c, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
  }, [motif]);

  const current = res?.list.find((e) => e.fmt === view);
  const viewMime = FORMATS.find((f) => f.id === view)!.mime;
  const viewSupported = !!current && current.type === viewMime;

  // Kodiertes Bild dekodieren und denselben Ausschnitt zeichnen
  useEffect(() => {
    if (!current || !viewSupported || res?.key !== key) return;
    let cancelled = false;
    createImageBitmap(current.blob).then(
      (bmp) => {
        const out = encRef.current?.getContext('2d');
        if (cancelled || !out) return;
        const r = CROP[motif];
        out.imageSmoothingEnabled = false;
        out.clearRect(0, 0, r.w, r.h);
        out.drawImage(bmp, r.x, r.y, r.w, r.h, 0, 0, r.w, r.h);
        bmp.close();
      },
      () => {},
    );
    return () => {
      cancelled = true;
    };
  }, [current, viewSupported, res, key, motif]);

  const raw = W * H * 4;
  const stale = res?.key !== key;
  const ok = (res?.list ?? []).filter((e) => e.type === FORMATS.find((f) => f.id === e.fmt)!.mime);
  const max = Math.max(1, ...ok.map((e) => e.size));
  const sorted = [...ok].sort((a, b) => a.size - b.size);
  const label = (f: Fmt) => FORMATS.find((x) => x.id === f)!.label;
  const sizeOf = (f: Fmt) => ok.find((e) => e.fmt === f)?.size;

  let text: ReactNode = 'Kodiert gerade …';
  if (failed) text = 'Dieser Browser stellt keine Canvas bereit.';
  else if (res && sorted.length > 0) {
    const small = sorted[0];
    const big = sorted[sorted.length - 1];
    const png = sizeOf('png');
    const jpg = sizeOf('jpeg');
    let why = '';
    if (motif === 'foto' && big.fmt === 'png') why = ' Verlustfreies PNG muss jedes Rauschen speichern.';
    else if (motif === 'grafik' && png !== undefined && jpg !== undefined && png < jpg)
      why = ` Flache Farben: Hier ist verlustfreies PNG sogar kleiner als JPEG bei Qualität ${quality}.`;
    else if (motif === 'grafik') why = ' Schau auf die Kanten im Ausschnitt: Dort zeigen verlustbehaftete Formate Störungen.';
    text = (
      <>
        Am kleinsten: <b>{label(small.fmt)}</b>, am größten: <b>{label(big.fmt)}</b>.
        {why}
      </>
    );
  }

  return (
    <Mini>
      <Playground
        title="Gleiches Bild, vier Formate"
        task={<p>Dein Browser kodiert ein 320 × 200-Bild. Wie groß wird jedes Format?</p>}
        onReset={() => {
          setMotif('foto');
          setQuality(75);
          setView('jpeg');
        }}
        controls={
          <>
            <Segmented
              label="Motiv"
              value={motif}
              options={[
                { value: 'foto', label: 'Foto-artig' },
                { value: 'grafik', label: 'Grafik mit Text' },
              ]}
              onChange={setMotif}
            />
            <Slider label="Qualität (JPEG, WebP, AVIF)" value={quality} min={5} max={100} step={5} onChange={setQuality} />
          </>
        }
        preview={
          <div className="bfo-box">
            <div className="bfo-tiles">
              <figure className="bfo-tile">
                <canvas ref={origRef} width={CROP[motif].w} height={CROP[motif].h} role="img" aria-label="Original, Ausschnitt vergrößert" />
                <figcaption>Original</figcaption>
              </figure>
              <figure className="bfo-tile">
                {viewSupported ? (
                  <canvas
                    ref={encRef}
                    width={CROP[motif].w}
                    height={CROP[motif].h}
                    role="img"
                    aria-label={`${label(view)} bei Qualität ${quality}, Ausschnitt vergrößert`}
                    data-stale={stale || undefined}
                  />
                ) : (
                  <div className="bfo-missing">{res ? `Kein ${label(view)}-Encoder in diesem Browser` : '…'}</div>
                )}
                <figcaption>
                  {label(view)}
                  {view === 'png' ? ' (verlustfrei)' : ` · Qualität ${quality}`}
                </figcaption>
              </figure>
            </div>
            <fieldset className="bfo-bars" aria-busy={stale}>
              <legend className="bfo-small bfo-soft">Dateigröße je Format, Auswahl zeigt den Ausschnitt</legend>
              {FORMATS.map((f) => {
                const e = res?.list.find((x) => x.fmt === f.id);
                const supported = !!e && e.type === f.mime;
                return (
                  <label key={f.id} className="bfo-bar-row" data-on={view === f.id || undefined} data-stale={stale || undefined}>
                    <input type="radio" name={radioName} value={f.id} checked={view === f.id} onChange={() => setView(f.id)} />
                    <span>{f.label}</span>
                    <span className="bfo-bar-track" aria-hidden="true">
                      {supported && <span className="bfo-bar" style={{ width: `${(e.size / max) * 100}%` }} />}
                    </span>
                    <span className="bfo-bar-n">
                      {!e ? '…' : supported ? `${nf.format(e.size)} B` : 'kein Encoder'}
                    </span>
                  </label>
                );
              })}
            </fieldset>
            <p className="bfo-verdict" role="status">
              {text}
            </p>
          </div>
        }
        note={`Auf diesem Gerät berechnet. Unkomprimiert: ${nf.format(raw)} Bytes. Ohne Encoder liefert toBlob PNG.`}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Speicher nach dem Dekodieren                                                            */
/* ------------------------------------------------------------------------------------------ */

type FileId = '800' | '1600' | '2400' | '4000';
const FILES: Record<FileId, { w: number; h: number }> = {
  '800': { w: 800, h: 533 },
  '1600': { w: 1600, h: 1067 },
  '2400': { w: 2400, h: 1600 },
  '4000': { w: 4000, h: 2667 },
};
type Dpr = '1' | '2' | '3';

const deviceDpr = (): Dpr => {
  const d = Math.round(window.devicePixelRatio || 1);
  return d >= 3 ? '3' : d === 2 ? '2' : '1';
};

export function DecodedMemoryPlayground() {
  const [file, setFile] = useState<FileId>('4000');
  const [cssW, setCssW] = useState(360);
  const [dpr, setDpr] = useState<Dpr>('2');
  const [realDpr, setRealDpr] = useState<number | null>(null);

  useEffect(() => {
    setRealDpr(window.devicePixelRatio || 1);
    setDpr(deviceDpr());
  }, []);

  const f = FILES[file];
  const d = Number(dpr);
  const needW = Math.round(cssW * d);
  const needH = Math.round((cssW * d * f.h) / f.w);
  const memFile = f.w * f.h * 4;
  const memNeed = needW * needH * 4;
  const ratio = memFile / memNeed;

  // Zeichnung: beide Rechtecke im selben Maßstab, oben links ausgerichtet
  const s = 280 / Math.max(f.w, needW);
  const fw = f.w * s;
  const fh = f.h * s;
  const nw = needW * s;
  const nh = needH * s;
  const vbH = Math.max(fh, nh) + 12;

  let text: string;
  if (ratio > 1.1) {
    text = `${factor(ratio).replace(' ×', '')}-mal zu viele Pixel: mehr Speicher, mehr Bytes, längeres Dekodieren.`;
  } else if (ratio >= 0.9) {
    text = 'Passt etwa zur Anzeige. Mehr Pixel würde niemand sehen.';
  } else {
    text = `Zu klein: Der Browser skaliert auf ${nf.format(needW)} Pixel Breite hoch, das Bild wird unscharf.`;
  }

  return (
    <Mini>
      <Playground
        title="Pixel kosten Speicher"
        task={<p>Gerechnet: Breite × Höhe × 4 Bytes, egal wie klein die Datei ist.</p>}
        onReset={() => {
          setFile('4000');
          setCssW(360);
          setDpr(deviceDpr());
        }}
        controls={
          <>
            <Select
              label="Datei (Breite × Höhe)"
              value={file}
              options={(Object.keys(FILES) as FileId[]).map((k) => ({ value: k, label: `${nf.format(FILES[k].w)} × ${nf.format(FILES[k].h)}` }))}
              onChange={setFile}
            />
            <Slider label="Angezeigte Breite" value={cssW} min={120} max={1200} step={20} unit=" CSS-px" onChange={setCssW} />
            <Segmented
              label="Device Pixel Ratio"
              value={dpr}
              options={[
                { value: '1', label: '1' },
                { value: '2', label: '2' },
                { value: '3', label: '3' },
              ]}
              onChange={setDpr}
            />
          </>
        }
        preview={
          <div className="bfo-box">
            <div className="bfo-svgbox">
              <svg viewBox={`0 0 300 ${vbH}`} preserveAspectRatio="xMinYMid meet" role="img" aria-labelledby="bfo-mem-t">
                <title id="bfo-mem-t">{`Datei ${f.w} × ${f.h} Pixel gegen benötigte ${needW} × ${needH} Pixel, im selben Maßstab`}</title>
                <rect x={10} y={6} width={fw} height={fh} fill="#fde7f1" stroke="#c21366" strokeWidth={1.5} />
                <rect x={10} y={6} width={nw} height={nh} fill="rgba(31,111,184,0.28)" stroke="#1f6fb8" strokeWidth={1.5} strokeDasharray="5 3" />
                {fw - nw > 60 && fh > 40 && (
                  <text x={10 + fw - 6} y={6 + fh - 8} textAnchor="end" fontSize={12} fill="#8a0f47" fontFamily="system-ui, sans-serif">
                    Datei
                  </text>
                )}
                {(
                  <text x={nw > 54 && nh > 20 ? 16 : 10 + nw + 6} y={nw > 54 && nh > 20 ? 22 : 6 + Math.min(nh, 14) / 2 + 5} fontSize={12} fill="#0f3e6b" fontFamily="system-ui, sans-serif" fontWeight={700}>
                    nötig
                  </text>
                )}
              </svg>
            </div>
            <dl className="bfo-vals">
              <div>
                <dt>Datei dekodiert</dt>
                <dd>{mb(memFile)}</dd>
              </div>
              <div>
                <dt>
                  Nötig ({nf.format(needW)} × {nf.format(needH)})
                </dt>
                <dd>{mb(memNeed)}</dd>
              </div>
              <div>
                <dt>Verhältnis</dt>
                <dd>{factor(ratio)}</dd>
              </div>
            </dl>
            <p className="bfo-verdict" role="status">
              {text}
            </p>
          </div>
        }
        note={`Modell: 4 Bytes pro Pixel (RGBA), 1 MB = 10⁶ Bytes. Dein devicePixelRatio: ${realDpr === null ? '…' : nf.format(Math.round(realDpr * 100) / 100)}.`}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Welches Format?                                                                         */
/* ------------------------------------------------------------------------------------------ */

type Kind = 'foto' | 'freisteller' | 'logo' | 'diagramm' | 'screenshot' | 'animation';

const KINDS: Record<Kind, { label: string; pick: string; fallback: string; why: string; source: string; code: string }> = {
  foto: {
    label: 'Foto',
    pick: 'AVIF oder WebP, verlustbehaftet',
    fallback: 'JPEG',
    why: 'Fotos haben Rauschen und viele Farben. Dort wirkt verlustbehaftete Kompression am besten, und kleine Fehler fallen kaum auf.',
    source: 'web.dev, MDN',
    code: `<picture>
  <source type="image/avif" srcset="foto.avif">
  <source type="image/webp" srcset="foto.webp">
  <img src="foto.jpg" width="1200" height="800" alt="…">
</picture>`,
  },
  freisteller: {
    label: 'Foto mit Transparenz',
    pick: 'WebP oder AVIF',
    fallback: 'PNG',
    why: 'JPEG kennt keine Transparenz. WebP und AVIF können transparent und trotzdem verlustbehaftet sein. Ein PNG-Foto wäre verlustfrei und groß.',
    source: 'web.dev',
    code: `<picture>
  <source type="image/avif" srcset="schuh.avif">
  <source type="image/webp" srcset="schuh.webp">
  <img src="schuh.png" width="800" height="800" alt="…">
</picture>`,
  },
  logo: {
    label: 'Logo oder Icon',
    pick: 'SVG',
    fallback: 'nur ohne SVG: WebP verlustfrei, PNG',
    why: 'Einfache Formen beschreibt ein Vektorformat in wenigen Bytes, und es bleibt bei jedem Zoom und jeder Pixeldichte scharf.',
    source: 'web.dev, MDN',
    code: `<img src="logo.svg" width="120" height="40" alt="Firma XY">`,
  },
  diagramm: {
    label: 'Diagramm oder Chart',
    pick: 'SVG',
    fallback: 'PNG (verlustfrei)',
    why: 'Linien und Beschriftungen müssen in jeder Größe genau sein. MDN rät dafür zu SVG.',
    source: 'MDN',
    code: `<figure>
  <img src="umsatz.svg" width="640" height="360" alt="Umsatz 2026 je Quartal …">
</figure>`,
  },
  screenshot: {
    label: 'Screenshot mit Text',
    pick: 'verlustfrei: WebP oder PNG',
    fallback: 'PNG',
    why: 'Um Text und harte Kanten fallen Unschärfe und Farbsäume sofort auf. Verlustbehaftet nur nach Sichtprüfung, möglichst ohne Chroma-Subsampling.',
    source: 'MDN, web.dev',
    code: `<picture>
  <source type="image/webp" srcset="dialog.webp">
  <img src="dialog.png" width="900" height="600" alt="…">
</picture>`,
  },
  animation: {
    label: 'Animation (statt GIF)',
    pick: 'Video: WebM, dazu MP4',
    fallback: 'MP4',
    why: 'GIF hat nur 256 Farben und ergibt viel größere Dateien als ein Video. Die Attribute bringen das GIF-Verhalten zurück.',
    source: 'web.dev',
    code: `<video autoplay muted loop playsinline width="480" height="270">
  <source src="tanz.webm" type="video/webm">
  <source src="tanz.mp4" type="video/mp4">
</video>`,
  },
};

export function FormatLookupPlayground() {
  const [kind, setKind] = useState<Kind>('foto');
  const k = KINDS[kind];
  return (
    <Mini>
      <Playground
        title="Welches Format passt?"
        task={<p>Wähle, was auf dem Bild ist. Die Empfehlung folgt web.dev und MDN, sie ist keine Messung.</p>}
        onReset={() => setKind('foto')}
        controls={
          <Select label="Was zeigt das Bild?" value={kind} options={(Object.keys(KINDS) as Kind[]).map((v) => ({ value: v, label: KINDS[v].label }))} onChange={setKind} />
        }
        preview={
          <div className="bfo-box">
            <dl className="bfo-pick">
              <div>
                <dt>Format</dt>
                <dd>
                  <b>{k.pick}</b>
                </dd>
              </div>
              <div>
                <dt>Fallback</dt>
                <dd>{k.fallback}</dd>
              </div>
            </dl>
            <p className="bfo-small">{k.why}</p>
            <p className="bfo-small bfo-soft">Quelle: {k.source}</p>
          </div>
        }
        code={[{ lang: 'html', code: k.code, label: 'So lieferst du es aus' }]}
      />
    </Mini>
  );
}
