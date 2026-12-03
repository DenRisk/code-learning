'use client';

import { useEffect, useId, useState } from 'react';
import type { A11yNode } from '../../../../lib/a11y';
import GoodBadStage from '../../GoodBadStage';
import { Icon } from '../../Icon';
import { MiniFrame, TreeList, countRoles, miniTree } from './miniPage';
import '../../../../styles/demos/semantic-html.css';

/* Dieselbe Mini-Seite zweimal. Gleiche Klassen, gleiche Optik, anderes Markup. */

const BAD = `
<div class="top">
  <div class="logo">Bergladen</div>
  <div class="menu">
    <span class="navlink">Start</span>
    <span class="navlink">Rucksäcke</span>
    <span class="navlink">Kontakt</span>
  </div>
</div>
<div class="layout">
  <div>
    <div class="h1">Neue Produkte</div>
    <div class="card">
      <div class="h2">Wanderrucksack 28 L</div>
      <div class="price">89,00 €</div>
      <div class="btn">In den Warenkorb</div>
    </div>
    <span class="navlink more">Alle Rucksäcke ansehen</span>
  </div>
  <div class="side">
    <div class="h2">Tipp der Woche</div>
    <div>Schweres nah an den Rücken packen.</div>
  </div>
</div>
<div class="foot">
  <div class="legal">
    <span class="navlink">Impressum</span>
    <span class="navlink">Datenschutz</span>
  </div>
  <div>© 2026 Bergladen</div>
</div>`;

const GOOD = `
<header class="top">
  <a class="logo" href="#start">Bergladen</a>
  <nav class="menu" aria-label="Hauptmenü">
    <ul>
      <li><a class="navlink" href="#start">Start</a></li>
      <li><a class="navlink" href="#rucksaecke">Rucksäcke</a></li>
      <li><a class="navlink" href="#kontakt">Kontakt</a></li>
    </ul>
  </nav>
</header>
<div class="layout">
  <main id="start">
    <h1 class="h1">Neue Produkte</h1>
    <article class="card" aria-labelledby="p1">
      <h2 class="h2" id="p1">Wanderrucksack 28 L</h2>
      <p class="price">89,00 €</p>
      <button type="button" class="btn">In den Warenkorb</button>
    </article>
    <a class="navlink more" id="rucksaecke" href="#rucksaecke">Alle Rucksäcke ansehen</a>
  </main>
  <aside class="side" aria-labelledby="tipp">
    <h2 class="h2" id="tipp">Tipp der Woche</h2>
    <p>Schweres nah an den Rücken packen.</p>
  </aside>
</div>
<footer class="foot" id="kontakt">
  <nav class="legal" aria-label="Rechtliches">
    <ul>
      <li><a class="navlink" href="#kontakt">Impressum</a></li>
      <li><a class="navlink" href="#kontakt">Datenschutz</a></li>
    </ul>
  </nav>
  <p>© 2026 Bergladen</p>
</footer>`;

/**
 * Lektion 2: Div-Suppe und semantisches HTML sehen gleich aus.
 * Rechts daneben steht, was im Accessibility Tree davon übrig bleibt.
 */
export default function DivSoupTree() {
  return (
    <GoodBadStage
      title="Gleiche Optik, anderer Accessibility Tree"
      inspector="none"
      task={
        <p>
          Beide Varianten sehen gleich aus. Wechsle zwischen <strong>Schlecht</strong> und <strong>Gut</strong> und
          vergleiche den Baum rechts. Probier in der Mini-Seite auch <kbd>Tab</kbd>: Welche Elemente erreichst du? Die
          Mini-Seite läuft in einem eigenen Rahmen (<code>iframe</code>), damit ihre Landmarks nicht mit dieser Lernseite
          vermischt werden.
        </p>
      }
      bad={<Split body={BAD} variant="bad" />}
      good={<Split body={GOOD} variant="good" />}
      badNote={
        <>
          Nur <code>&lt;div&gt;</code> und <code>&lt;span&gt;</code>: Der Baum besteht aus losem Text. Keine Landmarks,
          keine Überschriften, keine Liste. Der „Button“ hat keine Rolle und ist per <kbd>Tab</kbd> nicht erreichbar, die
          „Links“ ebenso.
        </>
      }
      goodNote={
        <>
          <code>header</code>, <code>nav</code>, <code>main</code>, <code>aside</code> und <code>footer</code> ergeben
          fünf Arten von Landmarks. Dazu kommen echte Überschriften, Listen, Links mit <code>href</code> und ein{' '}
          <code>&lt;button&gt;</code>. Kein einziges ARIA-Attribut für Rollen nötig.
        </>
      }
    />
  );
}

function Split({ body, variant }: { body: string; variant: 'bad' | 'good' }) {
  // DOMParser gibt es nur im Browser, deshalb erst nach dem Hydrieren berechnen
  const [tree, setTree] = useState<A11yNode[]>([]);
  useEffect(() => setTree(miniTree(body)), [body]);
  const counts = countRoles(tree);
  const id = useId();
  const stats = [
    { label: 'Landmarks', value: counts.landmarks },
    { label: 'Überschriften', value: counts.headings },
    { label: 'Links', value: counts.links },
    { label: 'Schalter', value: counts.buttons },
  ];
  return (
    <div className="sh-split">
      <div className="sh-grid">
      <MiniFrame body={body} title={`Mini-Seite Bergladen, Variante ${variant === 'bad' ? 'Div-Suppe' : 'semantisch'}`} />
      <div className="gb-inspector sh-inspector">
        <p className="gb-inspector-title" id={`${id}-tree`}>
          <Icon name="list" size={16} /> Accessibility Tree
        </p>
        <dl className="sh-stats">
          {stats.map((s) => (
            <div key={s.label} className={s.value === 0 ? 'is-zero' : undefined}>
              <dt>{s.label}</dt>
              <dd>{s.value}</dd>
            </div>
          ))}
        </dl>
        <div className="sh-tree-scroll" tabIndex={0} role="group" aria-labelledby={`${id}-tree`}>
          <TreeList nodes={tree} />
        </div>
        <p className="gb-inspector-foot">Vereinfacht: Rolle und Name, so wie ein Screenreader sie bekommt.</p>
      </div>
      </div>
    </div>
  );
}
