'use client';

import { useEffect, useId, useRef, useState } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { Icon } from '../../Icon';
import { MiniFrame, landmarkLabel, outline, type OutlineEntry } from './miniPage';
import '../../../../styles/demos/semantic-html.css';

const BAD = `
<div class="top">
  <div class="logo">Kochbuch</div>
  <div class="menu">
    <span class="navlink">Rezepte</span>
    <span class="navlink">Über uns</span>
  </div>
</div>
<div class="recipe">
  <h1 class="h1">Rezepte</h1>
  <h4 class="h2">Pasta mit Tomaten</h4>
  <p><b class="fake">Zutaten</b></p>
  <div class="items"><div>400 g Nudeln</div><div>6 Tomaten</div></div>
  <p><b class="fake">Zubereitung</b></p>
  <div class="steps"><div>1. Nudeln kochen.</div><div>2. Tomaten schmoren.</div></div>
  <h4 class="h2">Bunter Salat</h4>
  <p><b class="fake">Zutaten</b></p>
  <div class="items"><div>1 Kopfsalat</div><div>1 Gurke</div></div>
</div>
<div class="foot"><div>© 2026 Kochbuch</div></div>`;

const GOOD = `
<header class="top">
  <a class="logo" href="#rezepte">Kochbuch</a>
  <nav class="menu" aria-label="Hauptmenü">
    <ul>
      <li><a class="navlink" href="#rezepte">Rezepte</a></li>
      <li><a class="navlink" href="#ueber">Über uns</a></li>
    </ul>
  </nav>
</header>
<main class="recipe" id="rezepte">
  <h1 class="h1">Rezepte</h1>
  <h2 class="h2">Pasta mit Tomaten</h2>
  <h3 class="h3">Zutaten</h3>
  <ul class="items"><li>400 g Nudeln</li><li>6 Tomaten</li></ul>
  <h3 class="h3">Zubereitung</h3>
  <ol class="steps"><li>Nudeln kochen.</li><li>Tomaten schmoren.</li></ol>
  <h2 class="h2">Bunter Salat</h2>
  <h3 class="h3">Zutaten</h3>
  <ul class="items"><li>1 Kopfsalat</li><li>1 Gurke</li></ul>
</main>
<footer class="foot" id="ueber"><p>© 2026 Kochbuch</p></footer>`;

/**
 * Lektion 2: So springt ein Screenreader-Nutzer durch eine Seite.
 * Simuliert die Elementliste (NVDA) bzw. den Rotor (VoiceOver) mit Überschriften und Landmarks.
 */
export default function ElementList() {
  return (
    <GoodBadStage
      title="Springen per Überschrift und Landmark"
      inspector="none"
      task={
        <p>
          Screenreader können alle Überschriften oder alle Landmarks einer Seite als Liste zeigen. Wähle rechts eine Liste
          und springe zu einem Eintrag. Achte darauf, was in der schlechten Variante fehlt.
        </p>
      }
      bad={<Navigator body={BAD} variant="bad" />}
      good={<Navigator body={GOOD} variant="good" />}
      badNote={
        <>
          Die Überschriften wurden nach Größe gewählt: Nach der <code>h1</code> kommt gleich eine <code>h4</code>.
          „Zutaten“ und „Zubereitung“ sind nur fetter Text und fehlen in der Liste. Landmarks gibt es gar keine.
        </>
      }
      goodNote={
        <>
          Die Liste liest sich wie ein Inhaltsverzeichnis: <code>h1</code>, darunter <code>h2</code> pro Rezept,
          darunter <code>h3</code>. Über die Landmarks springst du direkt zu Menü, Hauptinhalt oder Fußbereich.
        </>
      }
    />
  );
}

function problems(headings: OutlineEntry[], landmarks: OutlineEntry[], fakes: string[]): string[] {
  const out: string[] = [];
  headings.forEach((h, i) => {
    const prev = headings[i - 1];
    if (prev?.level && h.level && h.level > prev.level + 1) {
      out.push(`Ebene übersprungen: H${prev.level} → H${h.level} bei „${h.name}“.`);
    }
  });
  if (!headings.some((h) => h.level === 1)) out.push('Keine Überschrift der Ebene 1.');
  [...new Set(fakes)].forEach((f) => out.push(`„${f}“ sieht aus wie eine Überschrift, ist aber nur fetter Text.`));
  if (landmarks.length === 0) out.push('Keine Landmarks: Springen nach Bereichen geht nicht.');
  else if (!landmarks.some((l) => l.role === 'main')) out.push('Kein Hauptbereich (main).');
  return out;
}

function Navigator({ body, variant }: { body: string; variant: 'bad' | 'good' }) {
  const id = useId();
  const frame = useRef<HTMLIFrameElement>(null);
  // DOMParser gibt es nur im Browser, deshalb erst nach dem Hydrieren berechnen
  const [parsed, setParsed] = useState<ReturnType<typeof outline> | null>(null);
  useEffect(() => setParsed(outline(body)), [body]);
  const data = parsed ?? { headings: [], landmarks: [], fakes: [] };
  const [mode, setMode] = useState<'headings' | 'landmarks'>('headings');
  const [current, setCurrent] = useState<number | null>(null);
  const [status, setStatus] = useState('');
  const list = mode === 'headings' ? data.headings : data.landmarks;
  const issues = parsed ? problems(data.headings, data.landmarks, data.fakes) : [];

  const jump = (entry: OutlineEntry) => {
    setCurrent(entry.index);
    setStatus(entry.kind === 'heading' ? `Überschrift Ebene ${entry.level}, ${entry.name}` : `${landmarkLabel(entry.role)}${entry.name ? `, ${entry.name}` : ''}`);
    const doc = frame.current?.contentDocument;
    if (!doc) return;
    const target = doc.body.querySelectorAll('*')[entry.index] as HTMLElement | undefined;
    if (!target) return;
    doc.querySelectorAll('.is-jump').forEach((el) => el.classList.remove('is-jump'));
    target.classList.add('is-jump');
    // Nur im iframe scrollen, nicht die Lernseite
    const scroller = doc.scrollingElement ?? doc.documentElement;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    scroller.scrollTo({ top: Math.max(0, target.getBoundingClientRect().top + scroller.scrollTop - 12), behavior: reduce ? 'auto' : 'smooth' });
  };

  const label = (e: OutlineEntry) => (e.kind === 'heading' ? `H${e.level}` : landmarkLabel(e.role));

  return (
    <div className="sh-split">
      <div className="sh-grid">
      <MiniFrame ref={frame} body={body} title={`Mini-Seite Kochbuch, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`} />
      <div className="gb-inspector sh-inspector">
        <p className="gb-inspector-title">
          <Icon name="list" size={16} /> Elementliste im Screenreader
        </p>
        <fieldset className="sh-seg">
          <legend className="sr-only">Welche Liste?</legend>
          {(
            [
              ['headings', 'Überschriften', data.headings.length],
              ['landmarks', 'Landmarks', data.landmarks.length],
            ] as const
          ).map(([value, text, count]) => (
            <label key={value}>
              <input
                type="radio"
                name={`${id}-mode`}
                value={value}
                checked={mode === value}
                onChange={() => {
                  setMode(value);
                  setCurrent(null);
                  setStatus('');
                }}
              />
              {text} ({count})
            </label>
          ))}
        </fieldset>

        {!parsed ? (
          <p className="sh-empty">Liste wird erstellt …</p>
        ) : list.length === 0 ? (
          <p className="sh-empty">
            {mode === 'landmarks' ? 'Keine Landmarks gefunden. Der Screenreader kann nicht nach Bereichen springen.' : 'Keine Überschriften gefunden.'}
          </p>
        ) : (
          <ul className="sh-rotor" aria-label={mode === 'headings' ? 'Überschriften der Mini-Seite' : 'Landmarks der Mini-Seite'}>
            {list.map((e) => (
              <li key={e.index} style={e.kind === 'heading' ? { paddingLeft: `${((e.level ?? 1) - 1) * 14}px` } : undefined}>
                <button type="button" className="sh-rotor-btn" aria-current={current === e.index ? 'true' : undefined} onClick={() => jump(e)}>
                  <span className="sh-rotor-tag">{label(e)}</span>
                  <span>{e.name || (e.kind === 'landmark' ? 'ohne Namen' : '')}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        <p className="sh-jumped">{status ? `Gesprungen zu: ${status}` : 'Noch nicht gesprungen.'}</p>

        <div className="sh-issues">
          {!parsed ? null : issues.length === 0 ? (
            <p className="sh-issue sh-issue--ok">
              <Icon name="check" size={15} strokeWidth={2.5} /> Gliederung ohne Lücken, alle Bereiche anspringbar.
            </p>
          ) : (
            <ul aria-label="Gefundene Probleme">
              {issues.map((t) => (
                <li key={t} className="sh-issue">
                  <Icon name="alert" size={15} /> {t}
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
