'use client';

import { useEffect, useRef, useState } from 'react';
import { VariantSwitch, type Variant } from '@/components/playground/MiniGoodBad';
import { MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import { MiniFrame, landmarkLabel, outline, type OutlineEntry } from './miniPage';
import '../../../../styles/demos/semantic-html.css';

const BODY: Record<Variant, string> = {
  bad: `
<div class="top">
  <div class="menu"><span class="navlink">Rezepte</span><span class="navlink">Über uns</span></div>
</div>
<div class="content">
  <h1 class="h1">Rezepte</h1>
  <h4 class="h2">Pasta mit Tomaten</h4>
  <p><b class="h3">Zutaten</b></p>
  <div class="items"><div>400 g Nudeln</div><div>6 Tomaten</div></div>
  <p><b class="h3">Zubereitung</b></p>
  <div class="steps"><div>1. Nudeln kochen.</div><div>2. Tomaten schmoren.</div></div>
</div>
<div class="foot"><div>© 2026 Kochbuch</div></div>`,
  good: `
<header class="top">
  <nav aria-label="Hauptmenü">
    <ul class="menu"><li><a class="navlink" href="#rezepte">Rezepte</a></li><li><a class="navlink" href="#ueber">Über uns</a></li></ul>
  </nav>
</header>
<main class="content" id="rezepte">
  <h1 class="h1">Rezepte</h1>
  <h2 class="h2">Pasta mit Tomaten</h2>
  <h3 class="h3">Zutaten</h3>
  <ul class="items"><li>400 g Nudeln</li><li>6 Tomaten</li></ul>
  <h3 class="h3">Zubereitung</h3>
  <ol class="steps"><li>Nudeln kochen.</li><li>Tomaten schmoren.</li></ol>
</main>
<footer class="foot" id="ueber"><p>© 2026 Kochbuch</p></footer>`,
};

type Mode = 'headings' | 'landmarks';

const NOTES: Record<Variant, Record<Mode, string>> = {
  bad: {
    headings: 'Nach Ebene 1 kommt gleich Ebene 4. „Zutaten“ und „Zubereitung“ fehlen: Sie sind nur fetter Text.',
    landmarks: 'Alles steckt in div-Elementen. Springen nach Bereichen geht nicht.',
  },
  good: {
    headings: 'Wie ein Inhaltsverzeichnis: Keine Ebene wird übersprungen.',
    landmarks: 'Du springst direkt zum Menü, zum Hauptbereich oder zum Fußbereich.',
  },
};

const EMPTY: Record<Variant, Record<Mode, OutlineEntry[]>> = {
  bad: { headings: [], landmarks: [] },
  good: { headings: [], landmarks: [] },
};

/**
 * Lektion Semantic HTML: So springt ein Screenreader-Nutzer durch eine Seite.
 * Simuliert die Elementliste (NVDA) bzw. den Rotor (VoiceOver) mit Überschriften und Landmarks.
 */
export default function ElementList() {
  const frame = useRef<HTMLIFrameElement>(null);
  const [variant, setVariant] = useState<Variant>('bad');
  const [mode, setMode] = useState<Mode>('headings');
  const [current, setCurrent] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  // DOMParser gibt es nur im Browser, deshalb erst nach dem Hydrieren berechnen
  const [lists, setLists] = useState<typeof EMPTY | null>(null);
  useEffect(() => setLists({ bad: outline(BODY.bad), good: outline(BODY.good) }), []);

  const jump = (entry: OutlineEntry) => {
    setCurrent(entry.index);
    const doc = frame.current?.contentDocument;
    const target = doc?.body.querySelectorAll('*')[entry.index];
    if (!doc || !target) return;
    doc.querySelectorAll('.is-jump').forEach((el) => el.classList.remove('is-jump'));
    target.classList.add('is-jump');
    // Nur im iframe scrollen, nicht die Lernseite
    const scroller = doc.scrollingElement ?? doc.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + scroller.scrollTop - 12), behavior: reduce ? 'auto' : 'smooth' });
  };

  const change = (v: Variant, m: Mode) => {
    setVariant(v);
    setMode(m);
    setCurrent(null);
    frame.current?.contentDocument?.querySelectorAll('.is-jump').forEach((el) => el.classList.remove('is-jump'));
  };

  const list = (m: Mode) => {
    const entries = (lists ?? EMPTY)[variant][m];
    return (
      <div className="mgb-box sh-list">
        {entries.length > 0 ? (
          <ul>
            {entries.map((e) => (
              <li key={e.index} style={e.level ? { paddingLeft: (e.level - 1) * 12 } : undefined}>
                <button type="button" className="sh-list-btn" aria-current={current === e.index ? 'true' : undefined} onClick={() => jump(e)}>
                  <span className="sh-list-tag">{e.level ? `H${e.level}` : landmarkLabel(e.role)}</span>
                  <span>{e.name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="sh-list-empty">{lists ? 'Keine Einträge gefunden.' : 'Liste wird erstellt …'}</p>
        )}
      </div>
    );
  };

  const label = (m: Mode, text: string) => `${text} (${(lists ?? EMPTY)[variant][m].length})`;
  return (
    <MiniPlayground
      title="Springen per Überschrift und Landmark"
      task="Tippe auf einen Eintrag der Liste: Die Seite springt dorthin. Was fehlt bei „Schlecht“?"
      controls={<VariantSwitch value={variant} onChange={(v) => change(v, mode)} name="sh-jump" />}
      result={NOTES[variant][mode]}
      onReset={() => {
        change('bad', 'headings');
        setRun((r) => r + 1);
      }}
    >
      <div data-a11y-demo={variant}>
        <MiniFrame
          key={`${variant}-${run}`}
          ref={frame}
          body={BODY[variant]}
          title={`Mini-Seite Kochbuch, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}
          height={132}
        />
      </div>
      <MiniViews
        label="Liste im Screenreader"
        value={mode}
        onChange={(m) => change(variant, m)}
        views={[
          { id: 'headings', label: label('headings', 'Überschriften'), content: list('headings') },
          { id: 'landmarks', label: label('landmarks', 'Landmarks'), content: list('landmarks') },
        ]}
      />
    </MiniPlayground>
  );
}
