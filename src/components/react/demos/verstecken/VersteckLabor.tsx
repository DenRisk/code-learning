'use client';

import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { Icon } from '@/components/react/Icon';
import { Select } from '@/components/playground/controls';
import '../../../../styles/playground.css';
import '../../../../styles/demos/a11y-verstecken.css';

/*
 * Versteck-Labor für accessibility/verstecken.
 * Ein Kasten mit Text und Button. Die gewählte Technik wird echt auf den Kasten angewendet.
 * Gemessen wird im Browser:
 *  - Sehen: checkVisibility(), Größe und Lage der Box des Buttons
 *  - Tastatur: button.focus(), danach document.activeElement. Der Fokus geht sofort zurück.
 *  - Maus: document.elementFromPoint() in der Mitte des Buttons
 * Nicht messbar und deshalb klar gekennzeichnet:
 *  - Accessibility Tree: vereinfachte Regel (WAI-ARIA 1.2, HTML)
 *  - Suche im Browser: aus HTML-Spezifikation und MDN-Kompatibilitätsdaten
 * Gemessen wird nur nach einer Auswahl, nie beim Laden: Sonst würde die Messung den Fokus verschieben.
 */

type Tech =
  | 'none'
  | 'hidden'
  | 'until-found'
  | 'display'
  | 'visibility'
  | 'opacity'
  | 'aria-hidden'
  | 'inert'
  | 'vh'
  | 'vh-focusable'
  | 'offscreen';

interface TechInfo {
  label: string;
  /** Wie es im HTML/CSS aussieht (eine Zeile) */
  code: string;
  /** Suche im Browser: laut Quelle, nicht messbar */
  find: { value: string; hint: string };
  /** Bewusst schlechtes Muster? Dann data-a11y-demo="bad" */
  bad?: boolean;
  /** Ein bis zwei Sätze: wofür gut, wo die Falle ist */
  verdict: ReactNode;
}

const NOT_SPEC = { value: 'nicht festgelegt', hint: 'Die Spezifikation regelt es nicht. Prüf es selbst mit Strg+F.' };

const TECHS: Record<Tech, TechInfo> = {
  none: {
    label: 'nichts (Ausgangslage)',
    code: '<div class="box">…<button>Einlösen</button></div>',
    find: { value: 'ja', hint: 'Normaler, sichtbarer Text' },
    verdict: <>Alles ist da: sehen, hören, Tab, Klick, Suche.</>,
  },
  hidden: {
    label: 'Attribut hidden',
    code: '<div class="box" hidden>…</div>',
    find: { value: 'nein', hint: 'HTML: wird nicht dargestellt' },
    verdict: (
      <>
        Weg für alle. Richtig für Inhalte, die gerade nicht gelten, z.B. ein zugeklapptes Panel.
      </>
    ),
  },
  'until-found': {
    label: 'hidden="until-found"',
    code: '<div class="box" hidden="until-found">…</div>',
    find: { value: 'ja, öffnet sich', hint: 'HTML: Suche und Sprungmarken finden den Inhalt. Safari erst teilweise.' },
    verdict: (
      <>
        Weg wie bei <code>hidden</code>, aber die Suche im Browser findet den Text und klappt den Kasten auf. Probier
        es: <kbd>Strg</kbd> + <kbd>F</kbd> und such nach „Zimtstern“.
      </>
    ),
  },
  display: {
    label: 'display: none',
    code: '.box { display: none; }',
    find: { value: 'nein', hint: 'Keine Box, kein Text auf der Seite' },
    verdict: <>Wie <code>hidden</code>: weg für alle.</>,
  },
  visibility: {
    label: 'visibility: hidden',
    code: '.box { visibility: hidden; }',
    find: NOT_SPEC,
    verdict: <>Weg für alle, nur der Platz bleibt frei.</>,
  },
  opacity: {
    label: 'opacity: 0',
    code: '.box { opacity: 0; }',
    find: NOT_SPEC,
    bad: true,
    verdict: (
      <>
        <strong>Kein Verstecken.</strong> Nur durchsichtig: Der Button bleibt fokussierbar, klickbar und hörbar.
      </>
    ),
  },
  'aria-hidden': {
    label: 'aria-hidden="true"',
    code: '<div class="box" aria-hidden="true">…</div>',
    find: { value: 'ja', hint: 'aria-hidden ändert nur den Accessibility Tree, nicht die Anzeige' },
    bad: true,
    verdict: (
      <>
        <strong>Falle:</strong> Der Button ist zu sehen und per <kbd>Tab</kbd> erreichbar, aber für Screenreader
        versteckt. axe meldet das als <code>aria-hidden-focus</code>.
      </>
    ),
  },
  inert: {
    label: 'Attribut inert',
    code: '<div class="box" inert>…</div>',
    find: { value: 'nein', hint: 'HTML: Suche soll inert ignorieren. Chrome ab 124, Firefox ab 120, Safari noch nicht' },
    verdict: (
      <>
        Sichtbar, aber gesperrt: kein Fokus, kein Klick, kein Screenreader. Zeig das auch optisch, z.B. abgedunkelt.
      </>
    ),
  },
  vh: {
    label: 'visually hidden (Klasse)',
    code: '<div class="box visually-hidden">…</div>',
    find: NOT_SPEC,
    bad: true,
    verdict: (
      <>
        Richtig für <strong>Text</strong>, falsch für Buttons: Der Fokus landet auf etwas Unsichtbarem.
      </>
    ),
  },
  'vh-focusable': {
    label: 'visually hidden, beim Fokus sichtbar',
    code: '.visually-hidden-focusable:not(:focus-within) { … }',
    find: NOT_SPEC,
    verdict: (
      <>
        Das Skip-Link-Muster: unsichtbar, bis der Fokus hineinkommt. Dann ist es zu sehen. Drück <kbd>Tab</kbd> vom
        Auswahlfeld aus.
      </>
    ),
  },
  offscreen: {
    label: 'aus dem Bild geschoben',
    code: '.box { position: absolute; left: -10000px; }',
    find: NOT_SPEC,
    bad: true,
    verdict: (
      <>
        Wie visually hidden: Text okay, Button nicht. Der Fokus verschwindet nach links aus dem Bild.
      </>
    ),
  },
};

const OPTIONS = (Object.keys(TECHS) as Tech[]).map((value) => ({ value, label: TECHS[value].label }));

interface Measured {
  visible: boolean;
  focusable: boolean;
  visibleWhenFocused: boolean;
  /** null: gerade nicht messbar (Vorschau nicht im Bild) */
  hit: boolean | null;
  inTree: boolean;
}

/** Sichtbare Fläche: Box des Elements, beschnitten von overflow und clip-path der Vorfahren bis zur Bühne */
function visibleArea(el: HTMLElement, stop: HTMLElement | null): number {
  let r = el.getBoundingClientRect();
  let left = r.left;
  let top = r.top;
  let right = r.right;
  let bottom = r.bottom;
  for (let n: HTMLElement | null = el; n && n !== stop; n = n.parentElement) {
    const s = getComputedStyle(n);
    // clip-path: inset(50%) oder mehr schneidet alles weg (Visually-hidden-Muster)
    const inset = /^inset\((\d+(?:\.\d+)?)%\)$/.exec(s.clipPath);
    if (inset && Number(inset[1]) >= 50) return 0;
    if (n !== el && (s.overflowX !== 'visible' || s.overflowY !== 'visible')) {
      r = n.getBoundingClientRect();
      left = Math.max(left, r.left);
      top = Math.max(top, r.top);
      right = Math.min(right, r.right);
      bottom = Math.min(bottom, r.bottom);
    }
  }
  return Math.max(0, right - left) * Math.max(0, bottom - top);
}

/** Ist das Element zu sehen? checkVisibility() plus sichtbare Fläche und Lage auf der Seite */
function isVisible(el: HTMLElement, stage: HTMLElement | null): boolean {
  const opts = { opacityProperty: true, visibilityProperty: true, contentVisibilityAuto: true };
  const cv = (el as HTMLElement & { checkVisibility?: (o: typeof opts) => boolean }).checkVisibility;
  if (cv && !cv.call(el, opts)) return false;
  const r = el.getBoundingClientRect();
  // Ganz außerhalb der Seite (z.B. left: -10000px)?
  if (r.right + window.scrollX <= 0 || r.bottom + window.scrollY <= 0) return false;
  return visibleArea(el, stage) > 4;
}

/** Vereinfachte Regel: nicht im Accessibility Tree, wenn nicht gerendert, visibility: hidden, aria-hidden oder inert */
function treeRule(el: HTMLElement): boolean {
  const cv = (el as HTMLElement & { checkVisibility?: (o?: object) => boolean }).checkVisibility;
  const rendered = cv ? cv.call(el) : el.getClientRects().length > 0;
  if (!rendered) return false;
  if (getComputedStyle(el).visibility !== 'visible') return false;
  if (el.closest('[inert]')) return false;
  if (el.closest('[aria-hidden="true"]')) return false;
  return true;
}

/** Trifft ein Klick in die Mitte den Button? null = Vorschau gerade nicht im Bild */
function hitTest(el: HTMLElement): boolean | null {
  const r = el.getBoundingClientRect();
  if (r.width === 0 || r.height === 0) return false;
  if (r.right + window.scrollX <= 0) return false;
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return null;
  const at = document.elementFromPoint(x, y);
  return Boolean(at && el.contains(at));
}

export default function VersteckLabor() {
  const [tech, setTech] = useState<Tech>('none');
  const [m, setM] = useState<Measured | null>(null);
  const [revealed, setRevealed] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);
  const measureNext = useRef(false);
  const id = useId();
  const info = TECHS[tech];

  // Technik echt anwenden: vorher alles zurücksetzen
  useLayoutEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    box.removeAttribute('hidden');
    box.removeAttribute('aria-hidden');
    box.inert = false;
    box.style.cssText = '';
    box.classList.remove('vst-vh', 'vst-vh-focusable', 'vst-offscreen');
    if (tech === 'hidden') box.hidden = true;
    if (tech === 'until-found') box.setAttribute('hidden', 'until-found');
    if (tech === 'display') box.style.display = 'none';
    if (tech === 'visibility') box.style.visibility = 'hidden';
    if (tech === 'opacity') box.style.opacity = '0';
    if (tech === 'aria-hidden') box.setAttribute('aria-hidden', 'true');
    if (tech === 'inert') box.inert = true;
    if (tech === 'vh') box.classList.add('vst-vh');
    if (tech === 'vh-focusable') box.classList.add('vst-vh-focusable');
    if (tech === 'offscreen') box.classList.add('vst-offscreen');
    setRevealed(false);
  }, [tech]);

  const measure = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const stage = stageRef.current;
    const visible = isVisible(btn, stage);
    // Echter Versuch: focus(), dann activeElement. Danach sofort zurück zum Bedienelement.
    const prev = document.activeElement as HTMLElement | null;
    btn.focus({ preventScroll: true });
    const focusable = document.activeElement === btn;
    const visibleWhenFocused = focusable && isVisible(btn, stage);
    if (focusable) {
      if (prev && prev !== document.body && prev !== btn) prev.focus({ preventScroll: true });
      else btn.blur();
    }
    setM({ visible, focusable, visibleWhenFocused, hit: hitTest(btn), inTree: treeRule(btn) });
  }, []);

  // Nach jeder Auswahl messen (nicht beim ersten Laden: die Messung würde den Fokus verschieben)
  useEffect(() => {
    if (!measureNext.current) return;
    measureNext.current = false;
    measure();
  }, [tech, revealed, measure]);

  // Klick-Messung hängt von der Lage ab: beim Scrollen nachmessen, ohne den Fokus anzufassen
  useEffect(() => {
    if (!m) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const btn = btnRef.current;
        if (!btn) return;
        const hit = hitTest(btn);
        setM((p) => (p && p.hit !== hit ? { ...p, hit } : p));
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, [m]);

  // hidden="until-found": Die Suche im Browser feuert beforematch und entfernt dann das Attribut
  useEffect(() => {
    const box = boxRef.current;
    if (!box) return;
    const onMatch = () => {
      measureNext.current = true;
      setRevealed(true);
    };
    box.addEventListener('beforematch', onMatch);
    return () => box.removeEventListener('beforematch', onMatch);
  }, []);

  const choose = (t: Tech) => {
    measureNext.current = true;
    setTech(t);
  };

  const yesNo = (v: boolean) => (v ? 'ja' : 'nein');
  const rows: { label: string; value: string; src: string; warn?: boolean }[] = [
    {
      label: 'Sehen',
      value: m ? (m.visible ? 'ja' : m.visibleWhenFocused ? 'nein, beim Fokus ja' : 'nein') : '–',
      src: 'gemessen',
    },
    {
      label: 'Tastatur',
      value: m ? (m.focusable ? (m.visibleWhenFocused ? 'ja' : 'ja, aber unsichtbar!') : 'nein') : '–',
      src: 'gemessen',
      warn: !!m && m.focusable && !m.visibleWhenFocused,
    },
    { label: 'Maus, Touch', value: m ? (m.hit === null ? 'scroll zur Vorschau' : yesNo(m.hit)) : '–', src: 'gemessen' },
    {
      label: 'Screenreader',
      value: m ? yesNo(m.inTree) : '–',
      src: 'Regel',
      warn: !!m && !m.inTree && m.focusable,
    },
    { label: 'Strg+F', value: revealed ? 'gefunden, offen' : m ? info.find.value : '–', src: 'Quelle' },
  ];

  return (
    <section className="gb pg not-prose vst-lab" aria-labelledby={`${id}-t`} data-pagefind-ignore>
      <header className="gb-head">
        <div>
          <p className="gb-kicker">
            <Icon name="play" size={14} className="fill-current" /> Playground
          </p>
          <h3 id={`${id}-t`} className="gb-title">
            Versteck-Labor
          </h3>
        </div>
      </header>
      <p className="gb-task vst-lab-task">
        Wähl eine Technik für den rosa Kasten. Wo passen „Sehen“ und „Tastatur“ nicht zusammen?
      </p>

      <div className="vst-lab-grid">
        <div className="vst-lab-left">
          <Select label="Technik am Kasten" value={tech} options={OPTIONS} onChange={choose} />
          <div ref={stageRef} className="vst-stage" data-a11y-demo={info.bad ? 'bad' : undefined}>
            <div ref={boxRef} className="vst-box">
              <span>
                Code <span className="vst-code-word">ZIMTSTERN</span>
              </span>
              <button ref={btnRef} type="button" className="vst-btn">
                Einlösen
              </button>
            </div>
          </div>
        </div>
        <div className="vst-lab-right">
          <table className="vst-res">
            <caption>Ergebnis für den Button</caption>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <th scope="row">{r.label}</th>
                  <td>
                    <span className={r.warn ? 'vst-warn' : 'vst-val'}>{r.value}</span>{' '}
                    <span className="vst-src">{r.src}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {/* Live-Region bleibt immer im DOM, nur der Text ändert sich */}
          <p className="vst-verdict" role="status">
            {revealed ? (
              <>
                Gefunden: Der Browser hat <code>beforematch</code> gefeuert und <code>hidden</code> entfernt.
              </>
            ) : m ? (
              info.verdict
            ) : (
              ''
            )}
          </p>
        </div>
      </div>
    </section>
  );
}
