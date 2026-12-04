'use client';

import Link from 'next/link';
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Segmented, Slider, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/viewport-einheiten.css';

/* ------------------------------------------------------------------------------------------------
 * Teil 1: Messung im iframe. Das iframe der Vorschau ist für das CSS darin der Viewport.
 * ---------------------------------------------------------------------------------------------- */

type WM = 'none' | 'root' | 'element';
type RootOverflow = 'auto' | 'scroll' | 'gutter';

interface State {
  width: number;
  height: number;
  wm: WM;
  tall: boolean;
  strip: boolean;
  rootOverflow: RootOverflow;
}

const START: State = { width: 360, height: 280, wm: 'none', tall: false, strip: true, rootOverflow: 'auto' };

const MIN_W = 240;
const MAX_W = 900;
const MIN_H = 160;
const MAX_H = 560;
const TALL_PX = 900;

/** Mess-Elemente: Einheit, gemessene Achse (width oder height) */
const UNITS = [
  { key: 'vw', prop: 'width' },
  { key: 'svw', prop: 'width' },
  { key: 'lvw', prop: 'width' },
  { key: 'dvw', prop: 'width' },
  { key: 'vh', prop: 'height' },
  { key: 'svh', prop: 'height' },
  { key: 'lvh', prop: 'height' },
  { key: 'dvh', prop: 'height' },
  { key: 'vi', prop: 'width' },
  { key: 'vb', prop: 'width' },
  { key: 'vmin', prop: 'width' },
  { key: 'vmax', prop: 'width' },
] as const;
type UnitKey = (typeof UNITS)[number]['key'];

const fmt = (n: number) => n.toLocaleString('de-DE', { maximumFractionDigits: 2, useGrouping: false });
const near = (a: number, b: number) => Math.abs(a - b) < 0.6;

function buildCss(s: State): string {
  const parts: string[] = [];
  parts.push(`/* Der Streifen soll bündig am linken Rand beginnen */
body {
  margin: 0;
  padding: 0;
}`);
  if (s.rootOverflow === 'scroll') {
    parts.push(`/* Senkrechte Scrollbar immer anzeigen */
:root {
  overflow-y: scroll;
}`);
  } else if (s.rootOverflow === 'gutter') {
    parts.push(`/* Platz für die Scrollbar immer reservieren */
:root {
  scrollbar-gutter: stable;
}`);
  }
  if (s.wm === 'root') {
    parts.push(`/* Root senkrecht, Inhalt wieder waagerecht */
:root {
  writing-mode: vertical-rl;
}
body {
  writing-mode: horizontal-tb;
}`);
  }
  parts.push(`/* Sichtbarer Rahmen: genau 100vw × 100vh, fest am Viewport */
.viewport-frame {
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  box-sizing: border-box;
  border: 3px dashed #c21366;
  pointer-events: none;
}`);
  if (s.strip) {
    parts.push(`/* Streifen über die "volle" Breite */
.strip {
  width: 100vw;
}`);
  }
  if (s.tall) {
    parts.push(`/* Langer Inhalt: höher als das iframe */
.tall {
  height: ${TALL_PX}px;
}`);
  }
  parts.push(`/* Mess-Elemente: unsichtbar, fest am Viewport */
.probes {
  position: fixed;
  top: 0;
  left: 0;
  width: 0;
  height: 0;
  overflow: hidden;
  visibility: hidden;
}
.probe {
  position: absolute;
  top: 0;
  left: 0;
  width: 1px;
  height: 1px;${s.wm === 'element' ? '\n  writing-mode: vertical-rl; /* nur die Mess-Elemente */' : ''}
}
${UNITS.map((u) => `.p-${u.key} { ${u.prop}: 100${u.key}; }`).join('\n')}

/* Dicke einer klassischen Scrollbar auf diesem System (0 bei Overlay-Scrollbars) */
.sb-test {
  position: absolute;
  width: 100px;
  height: 100px;
  overflow: scroll;
}`);
  return parts.join('\n\n');
}

function buildHtml(s: State): string {
  const lines = [
    '<div class="viewport-frame"></div>',
    '<p class="intro">Dieses iframe ist der Viewport. Der gestrichelte Rahmen ist 100vw × 100vh groß.</p>',
  ];
  if (s.strip) lines.push('<div class="strip">width: 100vw</div>');
  if (s.tall) lines.push(`<div class="tall">Langer Inhalt, ${TALL_PX}px hoch</div>`);
  lines.push('<div class="probes">');
  UNITS.forEach((u) => lines.push(`  <div class="probe p-${u.key}"></div>`));
  lines.push('  <div class="sb-test"></div>');
  lines.push('</div>');
  return lines.join('\n');
}

// Nur zur Darstellung, steht nicht im gezeigten Code
const VISUAL_CSS = `.intro{margin:12px;font-size:14px;line-height:1.4}
.strip{box-sizing:border-box;padding:6px 12px;background:#bfe0ff;font:600 13px/1.3 ui-monospace,monospace;color:#1e1226}
.tall{box-sizing:border-box;margin:12px;padding:10px;border-radius:8px;background:repeating-linear-gradient(180deg,#f3eef6 0 40px,#e9dff0 40px 80px);font-size:13px}
`;

interface Measured {
  iw: number;
  ih: number;
  cw: number;
  ch: number;
  sw: number;
  sh: number;
  units: Record<UnitKey, number>;
  rootWM: string;
  probeWM: string;
  /** offsetWidth − clientWidth eines Test-Elements mit overflow: scroll (0 bei Overlay-Scrollbars) */
  sbSys: number;
}

/** Die eigene Erwartung nach dem Editor's Draft von CSS Values 4, zum Vergleich mit der Messung */
function expected(s: State, m: Measured) {
  // Root reserviert die senkrechte Scrollbar immer: dann werden vw-Einheiten laut Spezifikation kleiner
  const reserves = s.rootOverflow !== 'auto' && m.sbSys > 0;
  const vw = reserves ? m.iw - m.sbSys : m.iw;
  const vh = m.ih;
  const probeVertical = m.probeWM.startsWith('vertical') || m.probeWM.startsWith('sideways');
  const rootVertical = m.rootWM.startsWith('vertical') || m.rootWM.startsWith('sideways');
  return {
    vw,
    vh,
    // Editor's Draft: Achse des Elements selbst
    viBox: probeVertical ? vh : vw,
    // MDN: Achse des Root-Elements
    viRoot: rootVertical ? vh : vw,
    vbBox: probeVertical ? vw : vh,
    vbRoot: rootVertical ? vw : vh,
    reserves,
  };
}

/** Playground: Was ergeben die Viewport-Einheiten im iframe? */
export default function ViewportUnitsPlayground() {
  const [s, setS] = useState<State>(START);
  const [m, setM] = useState<Measured | null>(null);
  const [stageW, setStageW] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const docRef = useRef<Document | null>(null);

  const set =
    <K extends keyof State>(k: K) =>
    (v: State[K]) =>
      setS((p) => ({ ...p, [k]: v }));

  const css = buildCss(s);
  const html = buildHtml(s);
  const scale = stageW > 0 ? Math.min(1, stageW / s.width) : 1;

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const update = () => setStageW(stage.clientWidth);
    update();
    const ro = new ResizeObserver(update);
    ro.observe(stage);
    return () => ro.disconnect();
  }, []);

  const measure = useCallback((doc: Document) => {
    const win = doc.defaultView;
    if (!win) return;
    // Layout der Lern-Seite aktualisieren, damit das iframe seine neue Größe hat
    win.frameElement?.getBoundingClientRect();
    const root = doc.documentElement;
    const units = {} as Record<UnitKey, number>;
    for (const u of UNITS) {
      const el = doc.querySelector<HTMLElement>(`.p-${u.key}`);
      if (!el) return;
      const r = el.getBoundingClientRect();
      units[u.key] = u.prop === 'width' ? r.width : r.height;
    }
    const probe = doc.querySelector<HTMLElement>('.probe');
    const sb = doc.querySelector<HTMLElement>('.sb-test');
    const rcs = win.getComputedStyle(root);
    setM({
      iw: win.innerWidth,
      ih: win.innerHeight,
      cw: root.clientWidth,
      ch: root.clientHeight,
      sw: root.scrollWidth,
      sh: root.scrollHeight,
      units,
      rootWM: rcs.writingMode,
      probeWM: probe ? win.getComputedStyle(probe).writingMode : 'horizontal-tb',
      sbSys: sb ? sb.offsetWidth - sb.clientWidth : 0,
    });
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      measure(doc);
    },
    [measure],
  );

  // Nach Größenänderungen selbst nachmessen: Der ResizeObserver der Vorschau meldet nicht jede Änderung zuverlässig.
  useEffect(() => {
    const timers = [60, 300].map((ms) =>
      window.setTimeout(() => {
        if (docRef.current) measure(docRef.current);
      }, ms),
    );
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [s, measure]);

  const computed: ComputedValue[] = m
    ? [
        {
          label: 'innerWidth × innerHeight',
          value: `${fmt(m.iw)} × ${fmt(m.ih)}px`,
          hint: 'Viewport des iframes, Scrollbars mitgezählt',
        },
        {
          label: 'clientWidth × clientHeight von html',
          value: `${fmt(m.cw)} × ${fmt(m.ch)}px`,
          hint: 'Viewport ohne Scrollbars',
        },
        {
          label: 'Klassische Scrollbar auf diesem System',
          value: m.sbSys > 0 ? `${fmt(m.sbSys)}px breit` : 'keine (Overlay)',
          hint: 'offsetWidth − clientWidth eines Test-Elements mit overflow: scroll',
        },
        {
          label: 'innerWidth − clientWidth',
          value: `${fmt(m.iw - m.cw)}px`,
          hint: 'Platz, den die Scrollbar des iframes gerade wegnimmt',
        },
        {
          label: 'scrollWidth / clientWidth',
          value: `${fmt(m.sw)} / ${fmt(m.cw)}px`,
          hint: m.sw > m.cw ? `seitlich scrollbar, ${fmt(m.sw - m.cw)}px Überstand` : 'nichts ragt seitlich über',
        },
        {
          label: 'scrollHeight / clientHeight',
          value: `${fmt(m.sh)} / ${fmt(m.ch)}px`,
          hint: m.sh > m.ch ? 'senkrecht scrollbar' : 'passt in die Höhe',
        },
        {
          label: 'writing-mode',
          value: `html: ${m.rootWM}, .probe: ${m.probeWM}`,
          hint: 'getComputedStyle im iframe',
        },
      ]
    : [];

  return (
    <Playground
      title="Viewport-Einheiten im iframe messen"
      task={
        <p>
          Das iframe unten ist für das CSS darin der Viewport. Ändere Breite und Höhe und lies ab, was <code>100vw</code>,{' '}
          <code>100svh</code>, <code>100vi</code> und die anderen Einheiten ergeben. Schalte dann langen Inhalt ein: Der
          Streifen mit <code>width: 100vw</code> zeigt, ob dein System klassische Scrollbars hat.
        </p>
      }
      onReset={() => setS(START)}
      controls={
        <>
          <Slider label="Breite des iframes" value={s.width} min={MIN_W} max={MAX_W} step={1} unit="px" onChange={set('width')} />
          <Slider label="Höhe des iframes" value={s.height} min={MIN_H} max={MAX_H} step={1} unit="px" onChange={set('height')} />
          <Toggle
            label="Inhalt höher als das iframe"
            hint={`ein Block mit ${TALL_PX}px Höhe`}
            checked={s.tall}
            onChange={set('tall')}
          />
          <Toggle label="Streifen mit width: 100vw" checked={s.strip} onChange={set('strip')} />
          <Segmented
            label="Scrollbar am Root-Element"
            value={s.rootOverflow}
            options={[
              { value: 'auto', label: 'Standard' },
              { value: 'scroll', label: 'overflow-y: scroll' },
              { value: 'gutter', label: 'scrollbar-gutter: stable' },
            ]}
            onChange={set('rootOverflow')}
          />
          <Segmented
            label="writing-mode"
            value={s.wm}
            options={[
              { value: 'none', label: 'alles waagerecht' },
              { value: 'root', label: 'vertical-rl an :root' },
              { value: 'element', label: 'vertical-rl nur an .probe' },
            ]}
            onChange={set('wm')}
          />
        </>
      }
      previewLabel={`Vorschau: iframe ${s.width} × ${s.height}px`}
      preview={
        <div ref={stageRef} className="vpu-stage">
          <div className="vpu-scaler" style={{ height: s.height * scale }}>
            <div
              className="vpu-frame"
              style={{ width: `${s.width}px`, transform: scale < 1 ? `scale(${scale})` : undefined, '--vpu-h': `${s.height}px` } as CSSProperties}
            >
              <LivePreview
                title="Vorschau: Viewport-Einheiten im iframe"
                html={html}
                css={`${VISUAL_CSS}\n${css}`}
                minHeight={s.height}
                onRender={onRender}
              />
            </div>
          </div>
          {scale < 1 && (
            <p className="vpu-scale-note">
              Auf {Math.round(scale * 100)} % verkleinert angezeigt. Das iframe ist trotzdem {s.width}px breit.
            </p>
          )}
        </div>
      }
      aside={m ? <UnitTable s={s} m={m} /> : null}
      computed={computed}
      result={m ? <Explain s={s} m={m} /> : null}
      code={[
        { lang: 'css', code: css },
        { lang: 'html', code: html },
      ]}
      note={
        <>
          Gemessen wird im iframe: <code>getBoundingClientRect()</code> der unsichtbaren Mess-Elemente,{' '}
          <code>innerWidth</code>, <code>clientWidth</code>, <code>scrollWidth</code> und <code>getComputedStyle</code>. Die
          Erwartung in der Tabelle rechnet die Demo selbst nach dem Editor&apos;s Draft von CSS Values 4. Ein iframe auf dem
          Desktop hat keine ein- und ausfahrenden Browser-Leisten. Deshalb sind <code>svh</code>, <code>lvh</code> und{' '}
          <code>dvh</code> hier gleich. Den Unterschied auf dem Handy zeigt das Modell weiter unten. Ist die Bühne schmaler
          als das iframe, wird es mit <code>transform: scale()</code> verkleinert. Das ändert den Viewport im iframe nicht.
          Farben und Abstände der Vorschau stehen nicht im gezeigten Code.
        </>
      }
    />
  );
}

function relation(v: number, m: Measured): string {
  const hits: string[] = [];
  if (near(v, m.iw)) hits.push('innerWidth');
  if (near(v, m.cw) && !near(m.cw, m.iw)) hits.push('clientWidth');
  if (near(v, m.ih)) hits.push('innerHeight');
  if (near(v, m.ch) && !near(m.ch, m.ih)) hits.push('clientHeight');
  return hits.length ? `= ${hits.join(' = ')}` : '–';
}

/** Tabelle: jede Einheit mit Messwert, Bezug und eigener Erwartung */
function UnitTable({ s, m }: { s: State; m: Measured }) {
  const e = expected(s, m);
  const expect: Record<UnitKey, number | null> = {
    vw: e.vw,
    svw: e.vw,
    lvw: e.vw,
    dvw: e.vw,
    vh: e.vh,
    svh: e.vh,
    lvh: e.vh,
    dvh: e.vh,
    vi: e.viBox,
    vb: e.vbBox,
    vmin: Math.min(e.vw, e.vh),
    vmax: Math.max(e.vw, e.vh),
  };
  return (
    <div className="pg-diagram">
      <div className="vpu-table-wrap" tabIndex={0} role="region" aria-label="Messwerte der Viewport-Einheiten, waagerecht scrollbar">
        <table className="vpu-table">
          <caption>100 von jeder Einheit, im iframe gemessen (getBoundingClientRect)</caption>
          <thead>
            <tr>
              <th scope="col">Einheit</th>
              <th scope="col">gemessen</th>
              <th scope="col">Bezug</th>
              <th scope="col">laut Spec erwartet</th>
            </tr>
          </thead>
          <tbody>
            {UNITS.map((u) => {
              const v = m.units[u.key];
              const exp = expect[u.key];
              const ok = exp === null || near(v, exp);
              return (
                <tr key={u.key} data-ok={ok}>
                  <th scope="row">
                    <code>100{u.key}</code>
                  </th>
                  <td>{fmt(v)}px</td>
                  <td>{relation(v, m)}</td>
                  <td>{exp === null ? '–' : ok ? `${fmt(exp)}px` : `${fmt(exp)}px (abweichend)`}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="vpu-table-note">
        Erwartung: <code>v*</code>, <code>sv*</code>, <code>lv*</code> und <code>dv*</code> sind ohne Browser-Leisten
        gleich. Scrollbars zählen nicht mit, außer das Root-Element reserviert sie immer. <code>vi</code>/<code>vb</code>{' '}
        nach dem Editor&apos;s Draft: Achse des Elements selbst.
      </p>
    </div>
  );
}

/** Erklärt das Ergebnis auf Grundlage der Messung */
function Explain({ s, m }: { s: State; m: Measured }) {
  const parts: ReactNode[] = [];
  const u = m.units;
  const e = expected(s, m);
  const contentTaller = m.sh > m.ch;

  parts.push(
    <p key="vp">
      Das iframe ist {s.width} × {s.height}px groß. <code>100vw</code> = <strong>{fmt(u.vw)}px</strong>,{' '}
      <code>100vh</code> = <strong>{fmt(u.vh)}px</strong>. Die Einheiten im iframe richten sich nach dem iframe, nicht nach
      deinem Browserfenster.
    </p>,
  );

  const heightsEqual = near(u.svh, u.lvh) && near(u.lvh, u.dvh) && near(u.dvh, u.vh);
  parts.push(
    heightsEqual ? (
      <p key="sld">
        <code>100svh</code>, <code>100lvh</code>, <code>100dvh</code> und <code>100vh</code> sind alle {fmt(u.vh)}px. Ohne
        ein- und ausfahrende Leisten sind kleiner, großer und dynamischer Viewport gleich groß.
      </p>
    ) : (
      <p key="sld" className="vpu-check" data-kind="bad">
        Dein Browser liefert hier unterschiedliche Höhen: svh {fmt(u.svh)}px, lvh {fmt(u.lvh)}px, dvh {fmt(u.dvh)}px. In
        einem iframe ohne Browser-Leisten war das nicht zu erwarten.
      </p>
    ),
  );

  // Scrollbar und 100vw
  const sb = m.sbSys;
  const reduced = sb > 0 && near(u.vw, m.iw - sb);
  if (sb === 0) {
    parts.push(
      <p key="sb" className="vpu-check">
        <strong>Dein System zeigt gerade keine klassischen Scrollbars.</strong> Ein Test-Element mit{' '}
        <code>overflow: scroll</code> verliert keinen Platz (offsetWidth − clientWidth = 0). Scrollbars liegen also als
        Overlay über dem Inhalt oder sind ausgeblendet.
        {contentTaller ? (
          <>
            {' '}
            Der Inhalt ist zwar höher als das iframe (scrollHeight {fmt(m.sh)}px, clientHeight {fmt(m.ch)}px), aber{' '}
            <code>100vw</code> ist genauso breit wie der Platz, und der Streifen ragt nicht über.
          </>
        ) : null}{' '}
        Mit klassischen Scrollbars (z.B. Windows in der Standardeinstellung) sähe das anders aus.
      </p>,
    );
  } else if (!contentTaller && s.rootOverflow === 'auto') {
    parts.push(
      <p key="sb">
        Dein System hat klassische Scrollbars ({fmt(sb)}px breit, an einem Test-Element gemessen). Der Inhalt passt aber ins
        iframe, es gibt noch keine Scrollbar. Schalte „Inhalt höher als das iframe“ ein.
      </p>,
    );
  } else if (!reduced) {
    parts.push(
      <p key="sb">
        <strong>Klassische Scrollbar:</strong> Sie nimmt {fmt(m.iw - m.cw)}px Breite weg. Platz bleibt {fmt(m.cw)}px
        (clientWidth), <code>100vw</code> sind aber {fmt(u.vw)}px.{' '}
        {s.strip ? (
          m.sw > m.cw ? (
            <>
              Der Streifen ragt deshalb {fmt(m.sw - m.cw)}px über, und das iframe scrollt seitlich. Am Rahmen siehst du es
              auch: Seine rechte Kante liegt unter der Scrollbar. Wie du solche Überstände in einer echten Seite findest,
              zeigt <Link href="/css/css-debugging/">CSS-Debugging</Link>.
            </>
          ) : (
            <>Der Streifen ragt trotzdem nicht über. Das passt nicht zur Erwartung, maßgeblich ist der Browser.</>
          )
        ) : (
          <>Schalte den Streifen ein: Er wird seitlich überstehen.</>
        )}
      </p>,
    );
  } else {
    parts.push(
      <p key="sb">
        <strong>Klassische Scrollbar, aber reserviert:</strong> Sie ist {fmt(sb)}px breit. <code>100vw</code> ={' '}
        {fmt(u.vw)}px, also schon ohne Scrollbar gerechnet. {s.strip ? (
          m.sw > Math.max(m.cw, u.vw) + 0.5 ? (
            <>Trotzdem ragt etwas {fmt(m.sw - Math.max(m.cw, u.vw))}px über.</>
          ) : (
            <>Der Streifen passt, nichts ragt über.</>
          )
        ) : null}{' '}
        Warum, steht im nächsten Absatz.
      </p>,
    );
  }

  if (s.rootOverflow !== 'auto') {
    const what = s.rootOverflow === 'scroll' ? <code>overflow-y: scroll</code> : <code>scrollbar-gutter: stable</code>;
    if (sb === 0) {
      parts.push(
        <p key="root">
          {what} am Root reserviert hier keinen Platz, weil dein System keine klassischen Scrollbars zeigt. Die Ausnahme der
          Spezifikation spielt dann keine Rolle.
        </p>,
      );
    } else if (reduced) {
      parts.push(
        <p key="root">
          Mit {what} am Root ist der Platz für die Scrollbar immer reserviert, auch wenn nichts zu scrollen ist. Laut
          Spezifikation werden die vw-Einheiten dann um die Scrollbar kleiner. Dein Browser tut das: <code>100vw</code> ={' '}
          {fmt(m.iw)} − {fmt(sb)} = {fmt(u.vw)}px.
          {!near(m.cw, u.vw) ? (
            <>
              {' '}
              Auffällig: <code>clientWidth</code> meldet trotzdem {fmt(m.cw)}px, <code>scrollWidth</code> aber{' '}
              {fmt(m.sw)}px. Ohne sichtbare Scrollbar zählt dein Browser die reservierte Rinne bei <code>clientWidth</code>{' '}
              nicht ab.
            </>
          ) : null}
        </p>,
      );
    } else {
      parts.push(
        <p key="root" className="vpu-check" data-kind="bad">
          Mit {what} am Root ist der Platz für die Scrollbar immer reserviert. Der Editor&apos;s Draft von CSS Values 4 sagt:
          Dann werden die vw-Einheiten um die Scrollbar kleiner ({fmt(e.vw)}px). Dein Browser liefert aber {fmt(u.vw)}px.
          Er setzt diese Regel (noch) nicht um. Maßgeblich für dein Layout ist der Browser.
        </p>,
      );
    }
  }

  // vi und vb
  if (near(m.iw, m.ih)) {
    parts.push(
      <p key="vi">
        Breite und Höhe sind gleich. Ob <code>vi</code> die Breite oder die Höhe meint, siehst du erst, wenn sich die beiden
        unterscheiden.
      </p>,
    );
  } else {
    const viIsW = near(u.vi, u.vw);
    const axis = viIsW ? 'die Breite' : near(u.vi, u.vh) ? 'die Höhe' : 'keine der beiden';
    let who: ReactNode;
    if (s.wm === 'none') {
      who = <>Alles ist waagerecht, also ist die Inline-Achse die Breite.</>;
    } else {
      const box = near(u.vi, e.viBox);
      const rootAx = near(u.vi, e.viRoot);
      who = box ? (
        <>
          Dein Browser nimmt die Achse <strong>des Elements selbst</strong> ({m.probeWM}). So steht es im aktuellen
          Editor&apos;s Draft. MDN beschreibt noch die Achse des Root-Elements.
        </>
      ) : rootAx ? (
        <>
          Dein Browser nimmt die Achse <strong>des Root-Elements</strong> ({m.rootWM}). So beschreibt es MDN. Der aktuelle
          Editor&apos;s Draft spricht von der Achse des Elements selbst.
        </>
      ) : (
        <>Das passt weder zur Achse des Elements noch zu der des Root-Elements.</>
      );
    }
    parts.push(
      <p key="vi">
        <code>100vi</code> = {fmt(u.vi)}px, also {axis}. <code>100vb</code> = {fmt(u.vb)}px. {who}
      </p>,
    );
  }
  return <>{parts}</>;
}

/* ------------------------------------------------------------------------------------------------
 * Teil 2: Modell einer mobilen Adressleiste. Keine Messung, sondern eine vereinfachte Darstellung.
 * Dazu eine echte Messung auf dieser Seite (svh/lvh/dvh/visualViewport), die nur auf Mobilgeräten Unterschiede zeigt.
 * ---------------------------------------------------------------------------------------------- */

type Widget = 'resizes-visual' | 'resizes-content' | 'overlays-content';

interface ModelState {
  /** Wie weit die Adressleiste ausgefahren ist, 0–100 % */
  bar: number;
  keyboard: boolean;
  widget: Widget;
}

const MODEL_START: ModelState = { bar: 100, keyboard: false, widget: 'resizes-visual' };

// Modellwerte in CSS-Pixeln. Ausgedacht, nicht gemessen.
const SCREEN = 640;
const BAR = 56;
const KB = 260;
const S = 0.5; // Darstellungsmaßstab

interface PageMeasure {
  svh: number;
  lvh: number;
  dvh: number;
  vh: number;
  ih: number;
  vvh: number | null;
}

/** Modell: Welche Höhe hätte jede Einheit bei ein- oder ausgefahrener Adressleiste? */
export function AddressBarModel() {
  const [st, setSt] = useState<ModelState>(MODEL_START);
  const [pm, setPm] = useState<PageMeasure | null>(null);
  const probes = useRef<Record<'svh' | 'lvh' | 'dvh' | 'vh', HTMLDivElement | null>>({ svh: null, lvh: null, dvh: null, vh: null });

  // Echte Messung auf der Lern-Seite selbst. Feste Mess-Elemente, kein Code aus Eingaben.
  useEffect(() => {
    let timer = 0;
    const read = () => {
      const p = probes.current;
      if (!p.svh || !p.lvh || !p.dvh || !p.vh) return;
      setPm({
        svh: p.svh.getBoundingClientRect().height,
        lvh: p.lvh.getBoundingClientRect().height,
        dvh: p.dvh.getBoundingClientRect().height,
        vh: p.vh.getBoundingClientRect().height,
        ih: window.innerHeight,
        vvh: window.visualViewport ? window.visualViewport.height : null,
      });
    };
    // Gedrosselt per Timer: läuft auch, wenn requestAnimationFrame pausiert
    const schedule = () => {
      if (timer) return;
      timer = window.setTimeout(() => {
        timer = 0;
        read();
      }, 120);
    };
    read();
    window.addEventListener('resize', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.visualViewport?.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('resize', schedule);
      window.removeEventListener('scroll', schedule);
      window.visualViewport?.removeEventListener('resize', schedule);
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  const b = (BAR * st.bar) / 100;
  const kbOpen = st.keyboard;
  // Tastatur verkleinert den Layout-Viewport nur mit resizes-content (vereinfacht: alle Einheiten schrumpfen)
  const kbLayout = kbOpen && st.widget === 'resizes-content' ? KB : 0;
  const lvh = SCREEN - kbLayout;
  const svh = SCREEN - BAR - kbLayout;
  const dvh = SCREEN - b - kbLayout;
  const visual = SCREEN - b - (kbOpen && st.widget !== 'overlays-content' ? KB : 0);
  const kbTop = SCREEN - KB; // Oberkante der Tastatur, vom oberen Bildschirmrand

  const bars = [
    { key: 'lvh', tag: 'lvh', h: lvh, cls: 'lvh' },
    { key: 'svh', tag: 'svh', h: svh, cls: 'svh' },
    { key: 'dvh', tag: 'dvh', h: dvh, cls: 'dvh' },
  ];

  const visibleBottom = kbOpen ? kbTop : SCREEN; // bis wohin man Inhalt sieht
  const desc = `Modell: Bildschirm ${SCREEN}px hoch, Adressleiste ${fmt(b)}px sichtbar${kbOpen ? `, Tastatur ${KB}px offen mit ${st.widget}` : ''}. Seite beginnt bei ${fmt(b)}px. 100lvh: ${fmt(lvh)}px, endet bei ${fmt(b + lvh)}px. 100svh: ${fmt(svh)}px, endet bei ${fmt(b + svh)}px. 100dvh: ${fmt(dvh)}px, endet bei ${fmt(b + dvh)}px. Sichtbar bis ${fmt(visibleBottom)}px.`;

  const overflowLvh = b + lvh - visibleBottom;

  return (
    <Playground
      title="Modell: Adressleiste, Tastatur und die drei Viewports"
      task={
        <p>
          Das ist <strong>keine Messung</strong>, sondern ein vereinfachtes Modell eines Handys mit Adressleiste oben. Fahr die
          Leiste ein und aus und beobachte, welche Höhe <code>100lvh</code>, <code>100svh</code> und <code>100dvh</code> hätten.
          Öffne dann die Bildschirmtastatur und wechsle <code>interactive-widget</code>.
        </p>
      }
      onReset={() => setSt(MODEL_START)}
      previewLabel="Modell (keine Messung)"
      controls={
        <>
          <Slider
            label="Adressleiste ausgefahren"
            value={st.bar}
            min={0}
            max={100}
            step={5}
            unit=" %"
            onChange={(v) => setSt((p) => ({ ...p, bar: v }))}
          />
          <button
            type="button"
            className="btn btn-ghost vpu-btn"
            onClick={() => setSt((p) => ({ ...p, bar: p.bar > 50 ? 0 : 100 }))}
          >
            {st.bar > 50 ? 'Leiste einfahren (wie beim Runterscrollen)' : 'Leiste ausfahren (wie beim Hochscrollen)'}
          </button>
          <Toggle label="Bildschirmtastatur offen" checked={st.keyboard} onChange={(v) => setSt((p) => ({ ...p, keyboard: v }))} />
          <Segmented
            label="interactive-widget im Viewport-Meta-Tag"
            value={st.widget}
            options={[
              { value: 'resizes-visual', label: 'resizes-visual (Standard)' },
              { value: 'resizes-content', label: 'resizes-content' },
              { value: 'overlays-content', label: 'overlays-content' },
            ]}
            onChange={(v) => setSt((p) => ({ ...p, widget: v }))}
          />
        </>
      }
      preview={
        <div className="vpu-model" role="img" aria-label={desc}>
          <p className="vpu-model-badge" aria-hidden="true">
            Modell
          </p>
          <div className="vpu-model-row" aria-hidden="true">
            <div className="vpu-phone" style={{ height: SCREEN * S }}>
              <div className="vpu-addr" style={{ height: b * S }}>
                <span>adresse.example</span>
              </div>
              <div className="vpu-page" style={{ top: b * S }}>
                <span>Seite</span>
              </div>
              {kbOpen && (
                <div className="vpu-kb" data-widget={st.widget} style={{ height: KB * S }}>
                  <span>Tastatur</span>
                </div>
              )}
            </div>
            <div className="vpu-bars" style={{ height: (SCREEN + BAR) * S }}>
              <div className="vpu-line" style={{ top: SCREEN * S }}>
                <span>Unterkante Bildschirm</span>
              </div>
              {kbOpen && (
                <div className="vpu-line vpu-line-kb" style={{ top: kbTop * S }}>
                  <span>Oberkante Tastatur</span>
                </div>
              )}
              {bars.map((bar) => {
                const top = b * S;
                const h = bar.h * S;
                const visible = Math.max(0, Math.min(h, visibleBottom * S - top));
                return (
                  <div key={bar.key} className={`vpu-bar vpu-bar-${bar.cls}`} style={{ top, height: h }}>
                    <span className="vpu-bar-hidden" style={{ top: visible, height: Math.max(0, h - visible) }} />
                    <span className="vpu-bar-tag">{bar.tag}</span>
                  </div>
                );
              })}
            </div>
          </div>
          <ul className="vpu-legend" aria-hidden="true">
            <li><span className="vpu-swatch vpu-bar-lvh" /> 100lvh = 100vh</li>
            <li><span className="vpu-swatch vpu-bar-svh" /> 100svh</li>
            <li><span className="vpu-swatch vpu-bar-dvh" /> 100dvh</li>
            <li><span className="vpu-swatch vpu-swatch-hidden" /> verdeckt (unter dem Bildschirmrand oder der Tastatur)</li>
          </ul>
        </div>
      }
      result={
        <>
          <p>
            <strong>Modellwerte</strong> (ausgedacht: Bildschirm {SCREEN}px, Adressleiste {BAR}px, Tastatur {KB}px). Die
            Adressleiste ist zu {st.bar} % ausgefahren, sichtbar sind {fmt(b)}px davon.
          </p>
          <ul className="vpu-list">
            <li>
              <code>100lvh</code> und <code>100vh</code>: {fmt(lvh)}px.{' '}
              {overflowLvh > 0.5 ? (
                <>Der Block ragt {fmt(overflowLvh)}px unter den sichtbaren Bereich.</>
              ) : (
                <>Passt genau.</>
              )}
            </li>
            <li>
              <code>100svh</code>: {fmt(svh)}px. Ändert sich beim Scrollen nicht.{' '}
              {st.bar < 100 ? <>Bei eingefahrener Leiste bleibt unten Platz frei.</> : <>Passt mit ausgefahrener Leiste genau.</>}
            </li>
            <li>
              <code>100dvh</code>: {fmt(dvh)}px. Folgt der Leiste. Laut Spezifikation darf der Browser das während der
              Animation auch erst am Ende tun.
            </li>
            <li>
              <code>visualViewport.height</code>: {fmt(visual)}px.{' '}
              {kbOpen
                ? st.widget === 'resizes-visual'
                  ? 'Mit resizes-visual verkleinert die Tastatur nur den Visual Viewport. Die Einheiten bleiben gleich, die Tastatur liegt über dem unteren Teil der Seite.'
                  : st.widget === 'resizes-content'
                    ? 'Mit resizes-content wird auch der Layout-Viewport kleiner. Laut MDN ändern sich dann die Viewport-Einheiten. Im Modell schrumpfen alle drei um die Tastatur.'
                    : 'Mit overlays-content wird kein Viewport kleiner. Die Tastatur liegt über der Seite, auch der Visual Viewport bleibt gleich.'
                : 'Ohne Tastatur ist er so hoch wie der sichtbare Bereich unter der Leiste.'}
            </li>
          </ul>
          <PageMeasureView pm={pm} />
        </>
      }
      note={
        <>
          Das Modell vereinfacht: Echte Browser haben Leisten oben, unten oder beides, und wann sie ein- und ausfahren,
          entscheidet der Browser. Werte und Verhalten folgen der Beschreibung in CSS Values 4, auf MDN und im Chrome-Blog,
          gemessen ist nur der Kasten „Auf diesem Gerät gemessen“. Die Animation läuft nur ohne die Einstellung „Bewegung
          reduzieren“.
        </>
      }
      aside={
        <div className="vpu-probes" aria-hidden="true">
          <div ref={(el) => void (probes.current.svh = el)} style={{ height: '100svh' }} />
          <div ref={(el) => void (probes.current.lvh = el)} style={{ height: '100lvh' }} />
          <div ref={(el) => void (probes.current.dvh = el)} style={{ height: '100dvh' }} />
          <div ref={(el) => void (probes.current.vh = el)} style={{ height: '100vh' }} />
        </div>
      }
    />
  );
}

/** Echte Messung auf der Lern-Seite: Auf dem Desktop sind alle gleich, auf dem Handy nicht */
function PageMeasureView({ pm }: { pm: PageMeasure | null }) {
  if (!pm) return null;
  const allEqual = near(pm.svh, pm.lvh) && near(pm.lvh, pm.dvh);
  return (
    <div className="vpu-real">
      <p className="vpu-real-title">
        <strong>Auf diesem Gerät gemessen</strong> (diese Lern-Seite, nicht das Modell):
      </p>
      <p>
        <code>100svh</code> = {fmt(pm.svh)}px, <code>100lvh</code> = {fmt(pm.lvh)}px, <code>100dvh</code> = {fmt(pm.dvh)}px,{' '}
        <code>100vh</code> = {fmt(pm.vh)}px, <code>innerHeight</code> = {fmt(pm.ih)}px
        {pm.vvh !== null ? (
          <>
            , <code>visualViewport.height</code> = {fmt(pm.vvh)}px
          </>
        ) : null}
        .
      </p>
      <p>
        {allEqual
          ? 'Alle drei sind gleich: Dein Browser hat gerade keine ein- und ausfahrenden Leisten (typisch für Desktop). Öffne die Seite auf dem Handy und scrolle, dann ändert sich dvh.'
          : `Klein und groß unterscheiden sich um ${fmt(pm.lvh - pm.svh)}px: Das ist die Höhe der Leisten, die dein Browser ein- und ausfährt. Scroll ein Stück und beobachte dvh.`}
      </p>
    </div>
  );
}

