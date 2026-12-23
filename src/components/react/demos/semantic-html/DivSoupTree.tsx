'use client';

import { useEffect, useRef, useState } from 'react';
import { AnnounceBox, VariantSwitch, tabStops, type LogLine, type Variant } from '@/components/playground/MiniGoodBad';
import { MiniCode, MiniPlayground, MiniViews } from '@/components/playground/MiniPlayground';
import { announce, type A11yNode } from '../../../../lib/a11y';
import { MiniFrame, TreeList, countRoles, miniTree } from './miniPage';
import '../../../../styles/demos/semantic-html.css';

/* Dieselbe Mini-Seite zweimal. Gleiche Klassen, gleiche Optik, anderes Markup. */
const BODY: Record<Variant, string> = {
  bad: `<div class="top">
  <div class="menu">
    <span class="navlink">Start</span>
    <span class="navlink">Rucksäcke</span>
  </div>
</div>
<div class="content">
  <div class="h1">Neue Produkte</div>
  <div class="h2">Rucksack 28 L</div>
  <div class="price">89,00 €</div>
  <div class="btn">In den Warenkorb</div>
</div>
<div class="foot">
  <span class="navlink">Impressum</span>
</div>`,
  good: `<header class="top">
  <nav aria-label="Hauptmenü">
    <ul class="menu">
      <li><a class="navlink" href="#start">Start</a></li>
      <li><a class="navlink" href="#r">Rucksäcke</a></li>
    </ul>
  </nav>
</header>
<main class="content" id="start">
  <h1 class="h1">Neue Produkte</h1>
  <h2 class="h2" id="r">Rucksack 28 L</h2>
  <p class="price">89,00 €</p>
  <button type="button" class="btn">In den Warenkorb</button>
</main>
<footer class="foot">
  <a class="navlink" href="#start">Impressum</a>
</footer>`,
};

type View = 'page' | 'tree';

/**
 * Lektion Semantic HTML: Div-Suppe und semantisches HTML sehen gleich aus.
 * Der Baum zeigt, was für Screenreader davon übrig bleibt.
 */
export default function DivSoupTree() {
  const [variant, setVariant] = useState<Variant>('bad');
  const [view, setView] = useState<View>('page');
  const [run, setRun] = useState(0);
  // DOMParser gibt es nur im Browser, deshalb erst nach dem Hydrieren berechnen
  const [trees, setTrees] = useState<Record<Variant, A11yNode[]>>({ bad: [], good: [] });
  useEffect(() => setTrees({ bad: miniTree(BODY.bad), good: miniTree(BODY.good) }), []);

  const frame = useRef<HTMLIFrameElement>(null);
  const [lines, setLines] = useState<LogLine[]>([]);
  const change = (v: Variant) => {
    setVariant(v);
    setLines([]);
  };

  // Am Handy gibt es keine Tab-Taste: Der Knopf setzt den echten Fokus in der Mini-Seite.
  const tab = () => {
    const doc = frame.current?.contentDocument;
    if (!doc?.body) return;
    const stops = tabStops(doc.body);
    const old = doc.querySelector('[data-kb-focus]');
    const next = stops[stops.indexOf(old as HTMLElement) + 1] ?? stops[0];
    old?.removeAttribute('data-kb-focus');
    if (!next) {
      setLines([{ id: 0, text: 'Tab erreicht nichts.', plain: true }]);
      return;
    }
    next.setAttribute('data-kb-focus', '');
    next.focus({ preventScroll: true });
    setLines([{ id: stops.indexOf(next) + 1, text: announce(next) }]);
  };

  const c = countRoles(trees[variant]);
  return (
    <MiniPlayground
      title="Gleiche Optik, anderer Accessibility Tree"
      task="Wechsle die Variante: Die Seite sieht gleich aus. Schau dann in den Baum."
      controls={<VariantSwitch value={variant} onChange={change} name="sh-soup" />}
      onReset={() => {
        change('bad');
        setView('page');
        setRun((r) => r + 1);
      }}
      result={
        <>
          {c.landmarks} Landmarks, {c.headings} Überschriften, {c.links} Links, {c.buttons} Schalter.{' '}
          <strong>{variant === 'bad' ? 'Nur loser Text.' : 'Ganz ohne role.'}</strong>
        </>
      }
      details={[{ label: 'HTML der Mini-Seite', content: <MiniCode code={BODY[variant]} lang="html" /> }]}
    >
      <MiniViews
        label="Ansicht"
        value={view}
        onChange={setView}
        views={[
          {
            id: 'page',
            label: 'Seite',
            content: (
              <div className="sh-stack">
                <div data-a11y-demo={variant}>
                  <MiniFrame
                    key={`${variant}-${run}`}
                    ref={frame}
                    body={BODY[variant]}
                    title={`Mini-Seite Bergladen, Variante ${variant === 'bad' ? 'Div-Suppe' : 'semantisch'}`}
                    height={196}
                  />
                </div>
                <div className="mgb-inspect">
                  <div className="mgb-keys" role="group" aria-label="Taste für die Demo">
                    <button type="button" className="mgb-key" onMouseDown={(e) => e.preventDefault()} onClick={tab}>
                      Tab
                    </button>
                  </div>
                  <AnnounceBox lines={lines} rows={1} empty="Drück Tab." />
                </div>
              </div>
            ),
          },
          {
            id: 'tree',
            label: 'Accessibility Tree, vereinfacht',
            content: (
              <div className="mgb-box sh-tree">
                <TreeList nodes={trees[variant]} />
              </div>
            ),
          },
        ]}
      />
    </MiniPlayground>
  );
}
