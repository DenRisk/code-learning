// Animierte Grafik: der alt-Entscheidungsbaum (vereinfacht nach W3C WAI „An alt Decision Tree“).
// Baut sich Schritt für Schritt auf, sobald er ins Bild scrollt. Darunter die Langfassung als Text.
import type { CSSProperties } from 'react';
import { RevealOnView } from '@/components/figures/RevealOnView';
import '@/styles/figures/alt-decision-tree.css';

const steps = [
  {
    q: 'Enthält das Bild Text?',
    sub: 'Schrift, die man lesen soll',
    r1: 'Text steht daneben: alt=""',
    r2: 'Sonst genau den Text ins alt',
  },
  {
    q: 'Ist es ein Link oder Button?',
    sub: 'oder ein Teil davon',
    r1: 'Ziel oder Aktion beschreiben,',
    r2: 'z. B. „Suchen“, „Startseite“',
  },
  {
    q: 'Trägt es zur Bedeutung bei?',
    sub: 'Foto, Illustration, Diagramm',
    r1: 'Kurz die Bedeutung nennen.',
    r2: 'Diagramm: plus Langfassung',
  },
  {
    q: 'Ist es reine Deko?',
    sub: 'oder gar nicht für Nutzer gedacht',
    r1: 'alt=""',
    r2: 'Screenreader überspringt es',
  },
];
const rowH = 128;
const top = 16;
const endY = top + steps.length * rowH;

export function AltDecisionTree() {
  return (
    // Startet die Aufbau-Animation erst, wenn die Grafik sichtbar wird. Ohne JavaScript ist sie sofort komplett da.
    <RevealOnView threshold={0.25} className="figure adt" data-adt="">
      <svg viewBox={`0 0 680 ${endY + 64}`} className="adt-svg" role="img" aria-labelledby="adt-title">
        <title id="adt-title">
          Der alt-Entscheidungsbaum als Flussdiagramm mit vier Fragen. Die ausführliche Fassung steht als Text unter der
          Grafik.
        </title>
        <defs>
          <marker
            id="adt-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="7"
            markerHeight="7"
            orient="auto-start-reverse"
          >
            <path d="M0 0 10 5 0 10Z" className="adt-arrowhead"></path>
          </marker>
        </defs>
        {steps.map((s, i) => {
          const y = top + i * rowH;
          return (
            <g key={s.q} style={{ '--i': i } as CSSProperties}>
              <g className="adt-q">
                <rect x="16" y={y} width="320" height="72" rx="14" className="adt-qbox" />
                <circle cx="46" cy={y + 36} r="15" className="adt-num-bg" />
                <text x="46" y={y + 41} textAnchor="middle" className="adt-num">
                  {i + 1}
                </text>
                <text x="72" y={y + 32} className="adt-qtext">
                  {s.q}
                </text>
                <text x="72" y={y + 53} className="adt-sub">
                  {s.sub}
                </text>
              </g>
              <path d={`M336 ${y + 36}H390`} className="adt-line adt-yes" markerEnd="url(#adt-arrow)" />
              <text x="363" y={y + 27} textAnchor="middle" className="adt-label adt-yes-label">
                Ja
              </text>
              <g className="adt-r">
                <rect x="396" y={y} width="268" height="72" rx="14" className="adt-rbox" />
                <text x="412" y={y + 31} className="adt-rtext">
                  {s.r1}
                </text>
                <text x="412" y={y + 53} className="adt-rsub">
                  {s.r2}
                </text>
              </g>
              <path d={`M176 ${y + 72}V${y + rowH - 4}`} className="adt-line adt-no" markerEnd="url(#adt-arrow)" />
              <text x="188" y={y + 104} className="adt-label adt-no-label">
                Nein
              </text>
            </g>
          );
        })}
        <g className="adt-end" style={{ '--i': steps.length } as CSSProperties}>
          <rect x="16" y={endY} width="320" height="48" rx="14" className="adt-endbox" />
          <text x="176" y={endY + 30} textAnchor="middle" className="adt-sub">
            Passt nichts? Im Images Tutorial nachlesen.
          </text>
        </g>
      </svg>

      <details className="adt-details">
        <summary>Entscheidungsbaum als Text</summary>
        <ol>
          <li>
            <strong>Enthält das Bild Text?</strong> Steht derselbe Text gleich daneben als echter Text, oder ist er nur
            Deko: <code>alt=""</code>. Hat der Text eine Funktion, zum Beispiel bei einem Icon: die Funktion
            beschreiben. Steht der Text nirgendwo sonst: genau diesen Text ins <code>alt</code>.
          </li>
          <li>
            <strong>Ist das Bild ein Link oder Button</strong> oder ein Teil davon, und ohne das Bild wäre unklar, was
            passiert? Ziel oder Aktion beschreiben.
          </li>
          <li>
            <strong>Trägt das Bild zur Bedeutung bei?</strong> Einfaches Bild: kurz die Bedeutung nennen. Diagramm oder
            komplexe Info: die Info zusätzlich anderswo auf der Seite bereitstellen. Wiederholt es nur Text daneben:{' '}
            <code>alt=""</code>.
          </li>
          <li>
            <strong>Ist es reine Deko</strong> oder gar nicht für Nutzer gedacht? <code>alt=""</code>.
          </li>
          <li>
            <strong>Passt nichts davon?</strong> Im Images Tutorial des W3C nachlesen.
          </li>
        </ol>
      </details>

      <figcaption>
        Vereinfacht nach dem „alt Decision Tree“ der W3C WAI. Die Fragen gehst du der Reihe nach durch. Die erste Frage
        mit „Ja“ entscheidet. Die Grafik ist selbst ein komplexes Bild: Deshalb gibt es oben einen kurzen Namen und hier
        die Langfassung als Text.
      </figcaption>
    </RevealOnView>
  );
}

export default AltDecisionTree;
