'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { Icon } from '../../Icon';
import { ChartScene, LogoScene, ProductScene, SearchScene, SignScene, WaveScene } from './scenes';
import '../../../../styles/demos/bilder-alt-texte.css';

interface Option {
  /** null heißt: kein alt-Attribut */
  alt: string | null;
  /** Warum diese Antwort passt oder nicht */
  why: string;
}

interface Situation {
  title: string;
  context: string;
  scene: ReactNode;
  options: Option[];
  answer: number;
  /** Merksatz nach der Antwort */
  lesson: ReactNode;
}

const SITUATIONS: Situation[] = [
  {
    title: 'Logo im Link zur Startseite',
    context: 'Das Logo ist der einzige Inhalt eines Links. Der Link führt zur Startseite.',
    scene: <LogoScene />,
    options: [
      { alt: 'Logo', why: 'Sagt nur, dass es ein Logo ist. Wohin der Link führt, bleibt offen.' },
      { alt: 'Violettes Rad-Symbol mit Schriftzug Kiezrad', why: 'Beschreibt das Aussehen. Bei einem Link zählt aber das Ziel.' },
      { alt: 'Kiezrad – Startseite', why: 'Richtig: Ein verlinktes Bild ist funktional. Der Text nennt das Ziel des Links.' },
      { alt: '', why: 'Dann hat der Link gar keinen Namen. Der Screenreader sagt nur „Link“.' },
    ],
    answer: 2,
    lesson: 'Funktionale Bilder: Ziel oder Aktion beschreiben, nicht das Aussehen.',
  },
  {
    title: 'Wellenlinie zwischen zwei Abschnitten',
    context: 'Die Welle trennt zwei Abschnitte optisch. Sie trägt keine eigene Information.',
    scene: <WaveScene />,
    options: [
      { alt: '', why: 'Richtig: Reine Deko bekommt ein leeres alt. Der Screenreader überspringt das Bild.' },
      { alt: 'Welle', why: 'Erzeugt nur Rauschen. Niemand verpasst etwas, wenn die Welle fehlt.' },
      { alt: 'Dekorative Trennlinie', why: 'Füllwörter für Deko sind ein bekannter Fehler (F39). Leeres alt ist hier richtig.' },
      { alt: null, why: 'Ohne alt weiß der Screenreader nicht, ob das Bild wichtig ist. Manche lesen dann den Dateinamen vor (F65).' },
    ],
    answer: 0,
    lesson: (
      <>
        Frag dich: Was würdest du hinschreiben, wenn das Bild fehlt? Lautet die Antwort „nichts“, nimm <code>alt=""</code>.
      </>
    ),
  },
  {
    title: 'Lupe als Such-Button',
    context: 'Die Lupe ist ein Bild in einem Button neben dem Suchfeld. Ein Klick startet die Suche.',
    scene: <SearchScene />,
    options: [
      { alt: 'Lupe', why: 'Beschreibt, was zu sehen ist. Der Button braucht aber den Namen seiner Aktion.' },
      { alt: 'Suchen', why: 'Richtig: Kurz und genau die Aktion. Auch Sprachsteuerung kann den Button so ansprechen.' },
      { alt: 'Lupen-Icon', why: 'Wieder das Aussehen, dazu ein unnötiges „Icon“.' },
      { alt: '', why: 'Dann hat der Button keinen Namen. Es bleibt nur „Schalter“.' },
    ],
    answer: 1,
    lesson: 'Bei Buttons zählt die Aktion: „Suchen“, „Seite drucken“, „Schließen“.',
  },
  {
    title: 'Produktfoto im Shop',
    context: 'Produktseite. Name und Preis stehen als Text daneben, das Aussehen nicht.',
    scene: <ProductScene />,
    options: [
      { alt: 'Bild von einem Rucksack', why: '„Bild von“ sagt der Screenreader schon selbst. Und die Info zum Aussehen fehlt.' },
      { alt: 'Rucksack kaufen günstig Wandern Outdoor Trekking', why: 'Keyword-Spam für Suchmaschinen. Das nervt beim Zuhören und sagt nichts übers Bild.' },
      { alt: 'rucksack_final_v2.jpg', why: 'Ein Dateiname hilft niemandem.' },
      { alt: 'Violetter Wanderrucksack mit orangefarbener Fronttasche', why: 'Richtig: Kurz und konkret. Das Foto zeigt Farbe und Form, und genau das steht nicht im Text.' },
    ],
    answer: 3,
    lesson: 'Informative Bilder: kurz die wesentliche Info. Ohne „Bild von“ und ohne SEO-Füllwörter.',
  },
  {
    title: 'Balkendiagramm mit Tabelle',
    context: 'Umsatz pro Quartal 2026. Die Zahlen stehen in der Tabelle darunter.',
    scene: <ChartScene />,
    options: [
      { alt: 'Diagramm', why: 'Die eigentliche Aussage fehlt komplett.' },
      {
        alt: 'Balkendiagramm: Umsatz pro Quartal 2026, Q4 am stärksten. Zahlen in der Tabelle darunter.',
        why: 'Richtig: Kurz sagen, was es ist und was es zeigt, und auf die Langfassung verweisen.',
      },
      { alt: 'Vier violette Balken, der letzte ist pink und am höchsten', why: 'Beschreibt Formen und Farben, aber nicht die Bedeutung.' },
      { alt: '', why: 'Das Diagramm trägt Information. Ganz verstecken ist hier falsch, auch wenn die Tabelle folgt.' },
    ],
    answer: 1,
    lesson: 'Komplexe Bilder: kurzes alt plus Langbeschreibung, zum Beispiel als echte Tabelle.',
  },
  {
    title: 'Schild mit Öffnungszeiten',
    context: 'Die Öffnungszeiten stehen nur auf diesem Schild, nirgendwo sonst als Text.',
    scene: <SignScene />,
    options: [
      { alt: 'Schild', why: 'Die wichtige Info, die Uhrzeit, geht verloren.' },
      { alt: 'Öffnungszeiten', why: 'Nennt nur das Thema. Wann geöffnet ist, erfährt man nicht.' },
      { alt: '', why: 'Der Text steht nirgendwo sonst. Mit leerem alt fehlt er für Screenreader komplett.' },
      { alt: 'Heute bis 20 Uhr geöffnet', why: 'Richtig: Bei Text in Bildern kommt genau derselbe Text ins alt.' },
    ],
    answer: 3,
    lesson: 'Text in Bildern: derselbe Text ins alt. Noch besser ist echter Text, der sich vergrößern lässt (1.4.5).',
  },
];

/** „Richtig: …“ am Anfang entfernen, wenn der Text als Erklärung wiederverwendet wird */
const clean = (why: string) => why.replace(/^Richtig: /, '');

function AltCode({ alt }: { alt: string | null }) {
  if (alt === null) return <span className="alt-noattr">kein alt-Attribut</span>;
  return <code>alt="{alt}"</code>;
}

/** Eine Antwort nach dem Antippen: Zeichen, Wort, Alt-Text und Begründung */
function Verdict({ option, right }: { option: Option; right: boolean }) {
  return (
    <div className="alt-verdict" data-state={right ? 'right' : 'wrong'}>
      <Icon name={right ? 'check' : 'cross'} size={16} strokeWidth={2.75} />
      <p>
        <strong>{right ? 'Richtig:' : 'Nicht ganz:'}</strong> <AltCode alt={option.alt} />
        <br />
        {clean(option.why)}
      </p>
    </div>
  );
}

/**
 * Lektion „Bilder & Alt-Texte“: Sechs Bilder im Kontext, jeweils den besten Alt-Text wählen.
 * Nach der Antwort steht die Erklärung am Platz der Antworten, damit alles auf einen Bildschirm passt.
 */
export default function AltTextTrainer() {
  const id = useId();
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<(number | null)[]>(() => SITUATIONS.map(() => null));
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  /** Wohin der Fokus nach einer Aktion geht, wenn der geklickte Button verschwindet */
  const focusNext = useRef<'heading' | 'next' | null>(null);

  const done = step >= SITUATIONS.length;
  const s = SITUATIONS[Math.min(step, SITUATIONS.length - 1)]!;
  const picked = done ? null : choice[step]!;
  const isRight = (i: number) => choice[i] === SITUATIONS[i]!.answer;
  const score = SITUATIONS.filter((_, i) => isRight(i)).length;

  useEffect(() => {
    if (!focusNext.current) return;
    const el = focusNext.current === 'next' ? nextRef.current : (scoreRef.current ?? headingRef.current);
    focusNext.current = null;
    el?.focus({ preventScroll: true });
  }, [step, choice]);

  const answer = (i: number) => {
    focusNext.current = 'next';
    setChoice((c) => c.map((v, j) => (j === step ? i : v)));
  };
  const next = () => {
    focusNext.current = 'heading';
    setStep(step + 1);
  };
  const restart = () => {
    setChoice(SITUATIONS.map(() => null));
    setStep(0);
  };

  return (
    <MiniPlayground title="Alt-Text-Trainer" onReset={restart}>
      <div className="alt-progress">
        <span className="alt-dots" aria-hidden="true">
          {SITUATIONS.map((_, i) => (
            <span key={i} className="alt-dot" data-state={choice[i] === null ? (i === step ? 'current' : undefined) : isRight(i) ? 'right' : 'wrong'} />
          ))}
        </span>
        <span>
          {done ? 'Auswertung' : `Bild ${step + 1} von ${SITUATIONS.length}`}, {score} richtig
        </span>
      </div>

      {done ? (
        <div className="alt-summary">
          <p ref={scoreRef} tabIndex={-1} className="alt-summary-score">
            Du hast {score} von {SITUATIONS.length} richtig.
          </p>
          <ol>
            {SITUATIONS.map((sit, i) => (
              <li key={sit.title} className="alt-verdict" data-state={isRight(i) ? 'right' : 'wrong'}>
                <Icon name={isRight(i) ? 'check' : 'cross'} size={16} strokeWidth={2.75} />
                <span>
                  <span className="sr-only">{isRight(i) ? 'Richtig: ' : 'Falsch: '}</span>
                  <strong>{sit.title}:</strong> <AltCode alt={sit.options[sit.answer]!.alt} />
                </span>
              </li>
            ))}
          </ol>
        </div>
      ) : (
        <>
          {/* Nach der Antwort zeigt das CSS nur noch das Bild selbst, klein neben der Überschrift */}
          <div className="alt-scene" data-answered={picked !== null || undefined}>
            <h4 ref={headingRef} tabIndex={-1} className="alt-scene-heading" id={`${id}-sit`}>
              {s.title}
            </h4>
            {picked === null && <p className="alt-scene-context">{s.context}</p>}
            {s.scene}
          </div>
          {picked === null && (
            <div className="alt-options" role="group" aria-labelledby={`${id}-q`}>
              <p id={`${id}-q`} className="alt-question">
                Welcher Alt-Text passt am besten?
              </p>
              {s.options.map((o, i) => (
                <button key={`${step}-${i}`} type="button" className="alt-option" onClick={() => answer(i)}>
                  <AltCode alt={o.alt} />
                </button>
              ))}
            </div>
          )}
        </>
      )}

      {/* Bleibt immer im DOM, damit die Rückmeldung angesagt wird */}
      <div className="alt-feedback" role="status">
        {picked !== null && (
          <>
            <Verdict option={s.options[picked]!} right={picked === s.answer} />
            {picked !== s.answer && <Verdict option={s.options[s.answer]!} right />}
            <p>
              <strong>Merke:</strong> {s.lesson}
            </p>
          </>
        )}
      </div>
      {picked !== null && (
        <button ref={nextRef} type="button" className="btn btn-primary alt-next" onClick={next}>
          {step === SITUATIONS.length - 1 ? 'Zur Auswertung' : 'Nächstes Bild'} <Icon name="arrowRight" size={18} />
        </button>
      )}
    </MiniPlayground>
  );
}
