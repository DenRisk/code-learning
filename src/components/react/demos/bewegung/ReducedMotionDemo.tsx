'use client';

import { useRef, useState } from 'react';
import GoodBadStage from '../../GoodBadStage';
import { Icon } from '../../Icon';
import MotionGate from './MotionGate';
import { useSystemReducedMotion } from './useReducedMotion';
import '../../../../styles/demos/bewegung.css';

/**
 * Lektion „Bewegung“: Dieselbe Einblend-Animation, einmal ohne und einmal mit Rücksicht auf „Bewegung reduzieren“.
 * Die Szene trägt data-motion-demo: global.css schaltet hier nichts ab, die Demo steuert die Bewegung selbst.
 */
export default function ReducedMotionDemo() {
  const system = useSystemReducedMotion();
  const [simulate, setSimulate] = useState(false);
  const effective = simulate || system === true;

  return (
    <GoodBadStage
      title="Bewegung reduzieren: ignoriert oder respektiert?"
      task={
        <>
          <p>
            Spiele die Animation in beiden Varianten ab. Schalte dann „Bewegung reduzieren simulieren“ ein und vergleiche noch einmal.
          </p>
          <div className="mo-panel">
            <p className="mo-system">
              <Icon name="info" size={18} />
              <span>
                Dein System meldet gerade:{' '}
                {system === null ? (
                  <strong>wird ermittelt …</strong>
                ) : (
                  <>
                    <code>{system ? 'reduce' : 'no-preference'}</code>{' '}
                    {system ? '(„Bewegung reduzieren“ ist an)' : '(keine Einstellung gesetzt)'}
                  </>
                )}
              </span>
            </p>
            <label className="mo-switch">
              <input type="checkbox" role="switch" checked={simulate} onChange={(e) => setSimulate(e.target.checked)} />
              <span className="mo-switch-track" aria-hidden="true" />
              <span className="mo-switch-label">Bewegung reduzieren simulieren</span>
            </label>
            <p className="mo-effective">
              Die Demo verhält sich jetzt wie bei <code>{effective ? 'reduce' : 'no-preference'}</code>.
            </p>
          </div>
        </>
      }
      inspector="none"
      bad={<MotionScene variant="bad" reduce={effective} system={system} />}
      good={<MotionScene variant="good" reduce={effective} system={system} />}
      badNote={
        <>
          Die Animation zoomt, dreht und verschiebt die ganze Szene, egal was eingestellt ist. Großflächiges Zoomen, Parallax und
          Drehungen sind typische Auslöser für Schwindel und Übelkeit.
        </>
      }
      goodNote={
        <>
          Ohne Einstellung gibt es ein kurzes, kleines Einblenden. Bei <code>reduce</code> ändert sich nur die Deckkraft. Die Info
          „Hier ist etwas Neues“ kommt trotzdem an, aber nichts bewegt sich durch den Raum.
        </>
      }
    />
  );
}

function MotionScene({ variant, reduce, system }: { variant: 'bad' | 'good'; reduce: boolean; system: boolean | null }) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const hillsRef = useRef<SVGGElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [log, setLog] = useState('');

  const stopAll = () => {
    [sceneRef.current, hillsRef.current, cardRef.current].forEach((el) => el?.getAnimations().forEach((a) => a.cancel()));
  };

  const playBad = () => {
    const scene = sceneRef.current;
    const hills = hillsRef.current;
    const card = cardRef.current;
    if (!scene || !hills || !card) return;
    stopAll();
    // Absichtlich schlecht: ignoriert die Einstellung, zoomt und dreht großflächig, Hintergrund läuft als Parallax mit
    const timing = { duration: 1600, easing: 'cubic-bezier(.2,.8,.2,1)' };
    scene.animate([{ transform: 'scale(1.5) rotate(-6deg)' }, { transform: 'scale(0.92) rotate(2deg)', offset: 0.6 }, { transform: 'none' }], timing);
    hills.animate([{ transform: 'translateX(-120px)' }, { transform: 'translateX(40px)', offset: 0.6 }, { transform: 'none' }], timing);
    card.animate(
      [
        { transform: 'translate(-160%, 80%) scale(0.2) rotate(-240deg)', opacity: 0 },
        { transform: 'translate(12%, -10%) scale(1.2) rotate(10deg)', opacity: 1, offset: 0.65 },
        { transform: 'none', opacity: 1 },
      ],
      timing,
    );
    setLog(
      reduce
        ? 'Abgespielt: Zoom, Drehung und Parallax, obwohl „reduce“ aktiv ist. Die Einstellung wurde ignoriert.'
        : 'Abgespielt: Zoom, Drehung und Parallax über die ganze Fläche.',
    );
  };

  const playGood = () => {
    const card = cardRef.current;
    if (!card) return;
    stopAll();
    if (reduce) {
      // Nur Deckkraft: keine Größen- oder Positionsänderung
      card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      setLog('Abgespielt: nur Überblenden (Deckkraft), weil „reduce“ aktiv ist. Hintergrund bleibt still.');
    } else {
      card.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(.23,1,.32,1)',
      });
      setLog('Abgespielt: kurzes Einblenden mit ganz leichtem Vergrößern. Hintergrund bleibt still.');
    }
  };

  return (
    <div data-motion-demo className="mo-scene-wrap">
      <div className="mo-viewport">
        <div ref={sceneRef} className="mo-scene">
          <svg className="mo-landscape" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
            <rect width="400" height="200" fill="#fff1f5" />
            <circle cx="320" cy="56" r="26" fill="#ff8a5b" />
            <g ref={hillsRef}>
              <path d="M-140 170c60-50 120-60 190-30s140 20 200-20 160-30 290 20v80h-680Z" fill="#e7c6d6" />
              <path d="M-140 190c80-40 150-40 220-10s150 10 220-20 150-10 240 20v40h-680Z" fill="#6b2a8c" />
            </g>
          </svg>
          <div ref={cardRef} className="mo-card">
            <p className="mo-card-kicker">Neu</p>
            <p className="mo-card-title">Herbsttouren sind online</p>
            <p className="mo-card-text">Kajak, Klettern, Wandern</p>
          </div>
        </div>
      </div>

      <div className="mo-controls">
        {variant === 'bad' ? (
          <MotionGate
            systemReduced={system}
            label="Animation abspielen"
            warning="Diese Variante zoomt und dreht die ganze Szene etwa 1,5 Sekunden lang. Wenn dir bei Bewegung schnell schwindelig wird, lies stattdessen die Beschreibung."
            onPlay={playBad}
            describe="Die Szene startet stark vergrößert und gekippt, die Hügel rutschen seitlich durch, und die Karte fliegt sich drehend von unten links herein. Alles gleichzeitig, auch bei „Bewegung reduzieren“."
          />
        ) : (
          <button type="button" className="btn btn-primary" onClick={playGood}>
            <Icon name="play" size={16} /> Animation abspielen
          </button>
        )}
        <p className="mo-log" aria-live="off">
          {log || 'Noch nichts abgespielt.'}
        </p>
      </div>
    </div>
  );
}
