'use client';

import Link from 'next/link';
import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/filter-clip-path.css';

// Nebenwirkungen-Labor: Welche Effekt-Eigenschaft macht ihr Element zum Stacking Context,
// zum Containing Block für absolute und fixe Nachfahren und zur Backdrop Root?
// Gemessen mit elementFromPoint (wer liegt oben, wird das fixe Kind getroffen) und getBoundingClientRect (wo landen die Kinder).
// Die Erwartung stammt aus den Spezifikationen (Filter Effects 1/2, CSS Masking 1, CSS Transforms 1, CSS Will Change 1).

type Opt = 'none' | 'filter-none' | 'filter-blur0' | 'filter-drop' | 'backdrop' | 'clip' | 'mask' | 'opacity' | 'transform' | 'will-change';

const OPTS: { value: Opt; label: string; decl: string; prop: string }[] = [
  { value: 'none', label: 'keine Effekt-Eigenschaft', decl: '', prop: 'filter' },
  { value: 'filter-none', label: 'filter: none', decl: 'filter: none;', prop: 'filter' },
  { value: 'filter-blur0', label: 'filter: blur(0)', decl: 'filter: blur(0);', prop: 'filter' },
  { value: 'filter-drop', label: 'filter: drop-shadow(…)', decl: 'filter: drop-shadow(0 4px 6px rgb(30 18 38 / 0.5));', prop: 'filter' },
  { value: 'backdrop', label: 'backdrop-filter: blur(4px)', decl: 'backdrop-filter: blur(4px);', prop: 'backdrop-filter' },
  { value: 'clip', label: 'clip-path: inset(0)', decl: 'clip-path: inset(0);', prop: 'clip-path' },
  { value: 'mask', label: 'mask-image: linear-gradient(#000 0 0)', decl: 'mask-image: linear-gradient(#000 0 0);', prop: 'mask-image' },
  { value: 'opacity', label: 'opacity: 0.99 (zum Vergleich)', decl: 'opacity: 0.99;', prop: 'opacity' },
  { value: 'transform', label: 'transform: translateX(0) (zum Vergleich)', decl: 'transform: translateX(0);', prop: 'transform' },
  { value: 'will-change', label: 'will-change: filter', decl: 'will-change: filter;', prop: 'will-change' },
];

interface Expect {
  sc: boolean;
  cb: boolean;
  bdRoot: boolean;
  /** Wird das fixe Kind (am Viewport, außerhalb der Box) laut Spezifikation getroffen? */
  fixHit: boolean;
  why: string;
}

const EXPECT: Record<Opt, Expect> = {
  none: { sc: false, cb: false, bdRoot: false, fixHit: true, why: 'Ohne Effekt-Eigenschaft entsteht nichts davon.' },
  'filter-none': { sc: false, cb: false, bdRoot: false, fixHit: true, why: 'none ist der Anfangswert und löst nichts aus.' },
  'filter-blur0': { sc: true, cb: true, bdRoot: true, fixHit: true, why: 'Filter Effects 1: jeder Wert außer none erzeugt Stacking Context und Containing Block für absolute und fixe Nachfahren. Filter Effects 2 macht das Element zur Backdrop Root.' },
  'filter-drop': { sc: true, cb: true, bdRoot: true, fixHit: true, why: 'Wie blur(0): Es zählt nur, dass der Wert nicht none ist.' },
  backdrop: { sc: true, cb: true, bdRoot: true, fixHit: true, why: 'Filter Effects 2: backdrop-filter außer none erzeugt Stacking Context und Containing Block und ist selbst Backdrop Root.' },
  clip: { sc: true, cb: false, bdRoot: true, fixHit: false, why: 'CSS Masking 1: Stacking Context ja, über einen Containing Block steht dort nichts. Der Clip gilt für das Element samt Nachfahren, und abgeschnittene Bereiche bekommen keine Treffer.' },
  mask: { sc: true, cb: false, bdRoot: true, fixHit: true, why: 'CSS Masking 1: Stacking Context ja, kein Containing Block. Außerhalb der Maskenfläche ist alles unsichtbar, aber laut Spezifikation ändern Masken das Hit-Testing nicht.' },
  opacity: { sc: true, cb: false, bdRoot: true, fixHit: true, why: 'opacity unter 1: Stacking Context und Backdrop Root, aber kein Containing Block.' },
  transform: { sc: true, cb: true, bdRoot: false, fixHit: true, why: 'CSS Transforms 1: Stacking Context und Containing Block. Filter Effects 2 nennt transform ausdrücklich nicht als Backdrop Root.' },
  'will-change': { sc: true, cb: true, bdRoot: true, fixHit: true, why: 'CSS Will Change 1: will-change bewirkt Stacking Context und Containing Block, wenn ein Wert der genannten Eigenschaft es täte. Filter Effects 2 zählt es auch zur Backdrop Root.' },
};

type Where = 'stage' | 'fx' | 'viewport' | 'anders';
interface Measured {
  css: string;
  value: string;
  top: 'kid' | 'cover' | 'anders';
  abs: Where;
  fix: Where;
  fixHit: boolean;
  fixHitName: string;
  popoverOpen: boolean | null;
}

const near = (a: number, b: number) => Math.abs(a - b) < 1;
const nameOf = (el: Element | null) => (!el ? 'nichts' : el.classList.length ? `.${el.classList[0]}` : el.localName);

export default function EffectSideEffectsPlayground() {
  const [opt, setOpt] = useState<Opt>('filter-blur0');
  const [popover, setPopover] = useState(false);
  const [m, setM] = useState<Measured | null>(null);
  const popRef = useRef(popover);
  popRef.current = popover;
  const optRef = useRef(opt);
  optRef.current = opt;

  const o = OPTS.find((x) => x.value === opt)!;
  const exp = EXPECT[opt];
  const shownCss = `.karte {\n  /* kein position, kein z-index */\n  ${o.decl || '/* keine Effekt-Eigenschaft */'}\n}`;
  const css = `.buehne{position:relative;padding:30px 18px 18px;background:repeating-linear-gradient(45deg,#0e7490 0 8px,#fde68a 8px 16px);font:600 13px/1.2 system-ui,sans-serif}
.karte{box-sizing:border-box;width:230px;max-width:100%;height:132px;padding:8px;border:3px dashed #1e1226}
.kind{position:relative;z-index:10;display:inline-block;padding:4px 8px;background:#2f9e44;color:#fff}
.deckel{position:absolute;left:70px;top:36px;z-index:5;padding:4px 8px;background:#1e1226;color:#fff}
.glas{width:118px;margin-top:12px;padding:10px;border:1px solid #fff;background:rgb(255 255 255 / 0.2);backdrop-filter:blur(6px);color:#1e1226}
.glas span{padding:1px 4px;border-radius:3px;background:#fff}
.abs,.fix{padding:2px 6px;font-style:normal;color:#fff}
.abs{position:absolute;right:0;top:0;background:#7c3aed}
.fix{position:fixed;right:0;bottom:0;background:#c21366}
.fix[popover]{inset:auto 0 0 auto;margin:0;border:0;overflow:visible}
${shownCss}`;
  const html = `<div class="buehne"><div class="karte"><span class="kind">z-index: 10</span><div class="glas"><span>Glas mit backdrop-filter</span></div><i class="abs">absolute</i><i class="fix"${popover ? ' popover="manual"' : ''}>fixed</i></div><div class="deckel">z-index: 5</div></div>`;

  const onRender = useCallback(
    (doc: Document) => {
      const win = doc.defaultView;
      const q = (sel: string) => doc.querySelector(sel);
      const stage = q('.buehne');
      const fx = q('.karte');
      const kid = q('.kind');
      const cover = q('.deckel');
      const abs = q('.abs');
      const fix = q('.fix');
      if (!win || !stage || !fx || !kid || !cover || !abs || !fix) return;
      let popoverOpen: boolean | null = null;
      if (fix.hasAttribute('popover')) {
        const pop = fix as HTMLElement;
        try {
          if (popRef.current && !pop.matches(':popover-open')) pop.showPopover();
          popoverOpen = pop.matches(':popover-open');
        } catch {
          popoverOpen = false;
        }
      }
      const prop = OPTS.find((x) => x.value === optRef.current)?.prop ?? 'filter';
      const value = win.getComputedStyle(fx).getPropertyValue(prop);

      // Wer liegt oben? Mitte der Überlappung von .kind und .deckel
      const k = kid.getBoundingClientRect();
      const c = cover.getBoundingClientRect();
      const ix = (Math.max(k.left, c.left) + Math.min(k.right, c.right)) / 2;
      const iy = (Math.max(k.top, c.top) + Math.min(k.bottom, c.bottom)) / 2;
      const hit = doc.elementFromPoint(ix, iy);
      const top = hit && kid.contains(hit) ? 'kid' : hit && cover.contains(hit) ? 'cover' : 'anders';

      const s = stage.getBoundingClientRect();
      const f = fx.getBoundingClientRect();
      const cs = win.getComputedStyle(fx);
      const bt = parseFloat(cs.borderTopWidth) || 0;
      const br = parseFloat(cs.borderRightWidth) || 0;
      const bb = parseFloat(cs.borderBottomWidth) || 0;
      const a = abs.getBoundingClientRect();
      const absWhere: Where = near(a.right, s.right) && near(a.top, s.top) ? 'stage' : near(a.right, f.right - br) && near(a.top, f.top + bt) ? 'fx' : 'anders';
      const x = fix.getBoundingClientRect();
      const vw = doc.documentElement.clientWidth;
      const vh = doc.documentElement.clientHeight;
      const fixWhere: Where = near(x.right, vw) && near(x.bottom, vh) ? 'viewport' : near(x.right, f.right - br) && near(x.bottom, f.bottom - bb) ? 'fx' : 'anders';
      const fh = doc.elementFromPoint((x.left + x.right) / 2, (x.top + x.bottom) / 2);
      setM({
        css: doc.getElementById('pg-css')?.textContent ?? '',
        value,
        top,
        abs: absWhere,
        fix: fixWhere,
        fixHit: !!fh && fix.contains(fh),
        fixHitName: nameOf(fh),
        popoverOpen,
      });
    },
    [],
  );

  const live = m && m.css === css ? m : null;
  const expFix: Where = popover ? 'viewport' : exp.cb ? 'fx' : 'viewport';
  const expAbs: Where = exp.cb ? 'fx' : 'stage';
  const expFixHit = popover ? true : exp.fixHit;
  const where = (w: Where) => (w === 'stage' ? '.buehne (position: relative)' : w === 'fx' ? '.karte' : w === 'viewport' ? 'Viewport' : 'anders');

  const rows: { label: string; exp: string; got: string | null; ok: boolean | null; note?: string }[] = [
    {
      label: 'Stacking Context',
      exp: exp.sc ? 'ja: .deckel (z-index: 5) liegt über .kind' : 'nein: .kind (z-index: 10) liegt oben',
      got: live ? (live.top === 'kid' ? '.kind liegt oben' : live.top === 'cover' ? '.deckel liegt oben' : 'weder noch') : null,
      ok: live ? (live.top === 'cover') === exp.sc : null,
    },
    {
      label: 'Containing Block für absolute',
      exp: where(expAbs),
      got: live ? where(live.abs) : null,
      ok: live ? live.abs === expAbs : null,
    },
    {
      label: 'Containing Block für fixed',
      exp: where(expFix),
      got: live ? where(live.fix) : null,
      ok: live ? live.fix === expFix : null,
    },
    {
      label: 'fixed-Kind wird getroffen',
      exp: expFixHit ? 'ja' : 'nein (abgeschnitten)',
      got: live ? (live.fixHit ? 'ja' : `nein, getroffen: ${live.fixHitName}`) : null,
      ok: live ? live.fixHit === expFixHit : null,
      note: opt === 'mask' && !popover && live && !live.fixHit ? 'Chrome schneidet Treffer an der Maskenfläche ab.' : undefined,
    },
    {
      label: 'Backdrop Root für .glas',
      exp: exp.bdRoot ? 'ja: Glas sieht nur den Inhalt von .karte' : 'nein: Glas sieht die Streifen dahinter',
      got: null,
      ok: null,
      note: 'Nicht messbar: Das Abbild zeichnet backdrop-filter nicht. Schau in die Vorschau.',
    },
  ];

  const computed: ComputedValue[] = [];
  if (live) {
    computed.push({ label: o.prop, value: live.value || '(leer)', hint: 'getComputedStyle(.karte) in der Vorschau' });
    if (popover) computed.push({ label: ':popover-open', value: live.popoverOpen ? 'true' : 'false', hint: 'fixed-Kind im Top Layer' });
  }

  return (
    <Playground
      title="Nebenwirkungen-Labor: Stacking Context, Containing Block, Backdrop Root"
      task={
        <p>
          Gib <code>.karte</code> eine Effekt-Eigenschaft. Darin stecken ein Kind mit <code>z-index: 10</code>, ein Glas-Feld mit{' '}
          <code>backdrop-filter</code>, ein absolutes und ein fixes Kind. Daneben liegt ein Geschwister mit <code>z-index: 5</code>. Vergleich{' '}
          <code>filter: none</code> mit <code>filter: blur(0)</code>, dann <code>clip-path</code> und <code>mask-image</code>. Zum Schluss öffnest
          du das fixe Kind als Popover im Top Layer.
        </p>
      }
      onReset={() => {
        setOpt('filter-blur0');
        setPopover(false);
      }}
      controls={
        <>
          <Select label="Eigenschaft an .karte" value={opt} options={OPTS.map(({ value, label }) => ({ value, label }))} onChange={setOpt} />
          <Toggle
            label="fixed-Kind als Popover öffnen"
            checked={popover}
            onChange={setPopover}
            hint='popover="manual", geöffnet mit showPopover() von der Lern-Seite aus'
          />
        </>
      }
      preview={<LivePreview title="Vorschau: Nebenwirkungen von Effekt-Eigenschaften" html={html} css={css} minHeight={210} onRender={onRender} />}
      aside={
        <div className="pg-diagram fcp-out">
          <div className="fcp-table-wrap" tabIndex={0} role="region" aria-label="Erwartung und Messung, waagerecht scrollbar">
            <table className="fcp-table">
              <caption>Erwartung laut Spezifikation und Messung in deinem Browser</caption>
              <thead>
                <tr>
                  <th scope="col">Frage</th>
                  <th scope="col">Erwartung</th>
                  <th scope="col">Gemessen</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.label}>
                    <th scope="row">{r.label}</th>
                    <td>{r.exp}</td>
                    <td className={r.ok === false ? 'fcp-bad' : undefined}>
                      {r.got ?? (r.ok === null && r.note ? '–' : 'misst …')}
                      {r.ok === false ? ' (weicht ab)' : ''}
                      {r.note && <span className="fcp-soft" style={{ display: 'block', fontWeight: 400 }}>{r.note}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="fcp-soft">{popover ? 'Popover liegen im Top Layer: Containing Block ist der Viewport, Clip und Filter der Vorfahren wirken nicht.' : exp.why}</p>
        </div>
      }
      computed={computed}
      result={<Explain opt={opt} popover={popover} m={live} />}
      code={[{ lang: 'css', code: shownCss }]}
      note={
        <>
          Gemessen: <code>elementFromPoint</code> in der Mitte der Überlappung von <code>.kind</code> und <code>.deckel</code> sowie in der Mitte
          des fixen Kinds, dazu <code>getBoundingClientRect</code> der Kinder im Vergleich mit der Padding-Box von <code>.buehne</code>,{' '}
          <code>.karte</code> und dem Viewport des iframes. Die Erwartung ist aus den Spezifikationen abgeleitet (eigene Zusammenfassung). Mehr in{' '}
          <Link href="/css/stacking-context/">Stacking Context</Link> und <Link href="/css/position/">position</Link>.
        </>
      }
    />
  );
}

function Explain({ opt, popover, m }: { opt: Opt; popover: boolean; m: Measured | null }) {
  const lines: ReactNode[] = [];
  const exp = EXPECT[opt];
  if (opt === 'filter-blur0')
    lines.push(
      <p key="b0">
        <code>blur(0)</code> verändert kein Pixel. Für die Nebenwirkungen zählt aber nur, dass der Wert nicht <code>none</code> ist: Das grüne
        Kind rutscht unter den Deckel, und die absoluten und fixen Kinder kleben an der Karte.
      </p>,
    );
  if (opt === 'clip' || opt === 'mask')
    lines.push(
      <p key="cm">
        {opt === 'clip' ? 'clip-path' : 'mask-image'} erzeugt einen Stacking Context, aber keinen Containing Block. Das fixe Kind bleibt also
        rechts unten am Viewport, wird dort aber {opt === 'clip' ? 'weggeschnitten' : 'weggemaskiert'}, weil der Effekt für das Element samt
        Nachfahren gilt. Es ist unsichtbar, obwohl seine Box am richtigen Ort liegt.
        {opt === 'mask' && m && !m.fixHit && !popover
          ? ' Gemessen in Chrome 156: Es wird auch nicht getroffen. Laut CSS Masking 1 ändern Masken das Hit-Testing nicht, hier weicht Chrome ab.'
          : ''}
      </p>,
    );
  if (opt === 'transform')
    lines.push(
      <p key="tf">
        <code>transform</code> erzeugt Stacking Context und Containing Block wie <code>filter</code>, ist aber keine Backdrop Root. Das Glas-Feld
        sieht weiter die Streifen hinter der Karte. Mehr dazu in <Link href="/css/transforms/">Transformationen und 3D</Link>.
      </p>,
    );
  if (exp.bdRoot && !popover)
    lines.push(
      <p key="bd">
        Die Karte ist jetzt Backdrop Root. Der <code>backdrop-filter</code> des Glas-Felds sieht nur, was innerhalb der Karte vor ihm gemalt
        wurde, also nichts. Die Streifen dahinter erscheinen im Glas scharf. Das ist der häufigste Grund für „backdrop-filter wirkt nicht“.
      </p>,
    );
  if (popover)
    lines.push(
      <p key="pop">
        Das fixe Kind liegt jetzt im Top Layer. Dort gilt der Viewport als Containing Block, und Effekte der Vorfahren wirken nicht. So lösen auch
        Dialoge mit <code>showModal()</code> das Problem. Siehe <Link href="/html/dialog/">dialog</Link>.
      </p>,
    );
  if (!lines.length) lines.push(<p key="n">{exp.why}</p>);
  return <>{lines}</>;
}
