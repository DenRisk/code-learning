'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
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
  /** Merksatz nach dem Prüfen */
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
    context: 'Ein Diagramm zum Umsatz pro Quartal. Die genauen Zahlen stehen in der Tabelle darunter.',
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

/**
 * Lektion „Bilder & Alt-Texte“: Sechs Bilder im Kontext, jeweils den besten Alt-Text wählen.
 */
export default function AltTextTrainer() {
  const id = useId();
  const [step, setStep] = useState(0);
  const [choice, setChoice] = useState<(number | null)[]>(() => SITUATIONS.map(() => null));
  const [checked, setChecked] = useState<boolean[]>(() => SITUATIONS.map(() => false));
  const [done, setDone] = useState(false);
  const [nudge, setNudge] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const scoreRef = useRef<HTMLParagraphElement>(null);
  const navigated = useRef(false);

  const s = SITUATIONS[step];
  const picked = choice[step];
  const isChecked = checked[step];
  const isRight = picked === s.answer;
  const score = SITUATIONS.reduce((sum, sit, i) => sum + (checked[i] && choice[i] === sit.answer ? 1 : 0), 0);

  // Nach dem Blättern den Fokus auf die neue Überschrift setzen (nur nach einer Aktion, nicht beim Laden)
  useEffect(() => {
    if (!navigated.current) return;
    if (done) scoreRef.current?.focus();
    else headingRef.current?.focus();
  }, [step, done]);

  const go = (next: number) => {
    navigated.current = true;
    setNudge(false);
    if (next >= SITUATIONS.length) setDone(true);
    else setStep(next);
  };

  const restart = () => {
    navigated.current = true;
    setChoice(SITUATIONS.map(() => null));
    setChecked(SITUATIONS.map(() => false));
    setDone(false);
    setStep(0);
  };

  const check = () => {
    if (picked === null) {
      setNudge(true);
      return;
    }
    setNudge(false);
    setChecked((c) => c.map((v, i) => (i === step ? true : v)));
  };

  const dotState = (i: number) => {
    if (!done && i === step) return 'current';
    if (!checked[i]) return undefined;
    return choice[i] === SITUATIONS[i].answer ? 'right' : 'wrong';
  };

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="play" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Alt-Text-Trainer
          </h3>
        </div>
      </header>
      <p className="gb-task">
        Sechs Bilder, sechs Situationen. Wähle jeweils den besten Alt-Text. Achte dabei auf den Zweck des Bildes im Kontext, nicht nur
        darauf, was zu sehen ist.
      </p>

      <div className="alt-progress">
        <span className="alt-dots" aria-hidden="true">
          {SITUATIONS.map((_, i) => (
            <span key={i} className="alt-dot" data-state={dotState(i)} />
          ))}
        </span>
        <span>{done ? 'Auswertung' : `Situation ${step + 1} von ${SITUATIONS.length}`}</span>
        <span>· {score} richtig</span>
      </div>

      {done ? (
        <div className="alt-summary">
          <p ref={scoreRef} tabIndex={-1} className="alt-summary-score">
            Du hast {score} von {SITUATIONS.length} richtig.
          </p>
          <ol>
            {SITUATIONS.map((sit, i) => {
              const right = checked[i] && choice[i] === sit.answer;
              return (
                <li key={sit.title} data-state={right ? 'right' : 'wrong'}>
                  <Icon name={right ? 'check' : 'cross'} size={16} strokeWidth={2.5} />
                  <span>
                    <span className="sr-only">{right ? 'Richtig: ' : 'Falsch oder offen: '}</span>
                    <strong>{sit.title}:</strong> <AltCode alt={sit.options[sit.answer].alt} />
                  </span>
                </li>
              );
            })}
          </ol>
          <div className="alt-actions">
            <button type="button" className="btn btn-primary" onClick={restart}>
              <Icon name="reset" size={18} /> Noch mal von vorn
            </button>
          </div>
        </div>
      ) : (
        <div className="alt-body">
          <div className="alt-scene">
            <h4 ref={headingRef} tabIndex={-1} className="alt-scene-heading" id={`${id}-sit`}>
              {s.title}
            </h4>
            <p className="alt-scene-context">{s.context}</p>
            {s.scene}
          </div>

          <div>
            <fieldset className="alt-fieldset" key={step}>
              <legend>Welcher Alt-Text passt am besten?</legend>
              {s.options.map((o, i) => {
                const state = isChecked ? (i === s.answer ? 'right' : i === picked ? 'wrong' : undefined) : undefined;
                return (
                  <label key={i} className="quiz-option" data-state={state}>
                    <input
                      type="radio"
                      name={`${id}-opt-${step}`}
                      value={i}
                      checked={picked === i}
                      disabled={isChecked}
                      onChange={() => {
                        setNudge(false);
                        setChoice((c) => c.map((v, j) => (j === step ? i : v)));
                      }}
                    />
                    <span className="alt-option-text">
                      <AltCode alt={o.alt} />
                      {state === 'right' && <span className="sr-only"> (richtige Antwort)</span>}
                      {state === 'wrong' && <span className="sr-only"> (deine Antwort, falsch)</span>}
                    </span>
                  </label>
                );
              })}
            </fieldset>

            <div className="alt-feedback" role="status">
              {nudge && !isChecked && <p className="alt-feedback-inner is-wrong">Wähle zuerst eine Antwort aus.</p>}
              {isChecked && picked !== null && (
                <div className={`alt-feedback-inner ${isRight ? 'is-right' : 'is-wrong'}`}>
                  <p>
                    <strong>{isRight ? 'Richtig.' : 'Nicht ganz.'}</strong> {clean(s.options[picked].why)}
                  </p>
                  {!isRight && (
                    <p>
                      Besser: <AltCode alt={s.options[s.answer].alt} />. {clean(s.options[s.answer].why)}
                    </p>
                  )}
                  <p>
                    <strong>Merke:</strong> {s.lesson}
                  </p>
                </div>
              )}
            </div>

            <div className="alt-actions">
              {step > 0 && (
                <button type="button" className="btn btn-ghost" onClick={() => go(step - 1)}>
                  <Icon name="arrowLeft" size={18} /> Zurück
                </button>
              )}
              {isChecked ? (
                <button type="button" className="btn btn-primary" onClick={() => go(step + 1)}>
                  {step === SITUATIONS.length - 1 ? 'Zur Auswertung' : 'Nächste Situation'} <Icon name="arrowRight" size={18} />
                </button>
              ) : (
                <button type="button" className="btn btn-primary" onClick={check}>
                  <Icon name="check" size={18} /> Antwort prüfen
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
