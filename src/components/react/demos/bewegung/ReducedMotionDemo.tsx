'use client';

import { useRef, useState } from 'react';
import { MiniGoodBad } from '@/components/playground/MiniGoodBad';
import { Toggle } from '@/components/playground/controls';
import { Icon } from '../../Icon';
import MotionGate from './MotionGate';
import { useSystemReducedMotion } from './useReducedMotion';
import '../../../../styles/demos/bewegung.css';

const BAD_DESCRIPTION =
  'Die Szene zoomt und kippt, die Hügel rutschen, die Karte fliegt sich drehend herein.';

/**
 * Lektion „Bewegung“: Dieselbe Einblend-Animation, einmal ohne und einmal mit Rücksicht auf „Bewegung reduzieren“.
 * Die Szene trägt data-motion-demo: global.css schaltet hier nichts ab, die Demo steuert die Bewegung selbst.
 */
export default function ReducedMotionDemo() {
  const system = useSystemReducedMotion();
  const [simulate, setSimulate] = useState(false);
  /** Was zuletzt abgespielt wurde. Leer: Der allgemeine Hinweis steht da. */
  const [log, setLog] = useState('');
  const reduce = simulate || system === true;

  return (
    <MiniGoodBad
      title="Bewegung reduzieren: ignoriert oder respektiert?"
      task="Spiel beide Varianten ab."
      inspector="none"
      controls={
        system ? (
          <p className="mo-system">
            <Icon name="info" size={16} /> Dein System meldet <code>reduce</code>.
          </p>
        ) : (
          <Toggle
            label="„Bewegung reduzieren“ simulieren"
            hint={system === null ? 'Dein System wird abgefragt.' : 'Dein System meldet no-preference.'}
            checked={simulate}
            onChange={(v) => {
              setSimulate(v);
              setLog('');
            }}
          />
        )
      }
      onVariant={() => setLog('')}
      onReset={() => {
        setSimulate(false);
        setLog('');
      }}
      bad={<MotionScene variant="bad" reduce={reduce} system={system} onLog={setLog} />}
      good={<MotionScene variant="good" reduce={reduce} system={system} onLog={setLog} />}
      badNote={log || 'Alles zoomt und dreht sich, egal was eingestellt ist.'}
      goodNote={
        log ||
        (reduce
          ? 'Mit „reduce“ ändert sich nur die Deckkraft. Die Nachricht kommt trotzdem an.'
          : 'Ohne Einstellung gibt es ein kurzes, kleines Einblenden.')
      }
      details={[
        {
          label: 'Beschreibung statt Bewegung',
          content: (
            <>
              <p>
                <strong>Schlecht:</strong> {BAD_DESCRIPTION} Alles gleichzeitig, etwa 1,5 Sekunden lang, auch bei{' '}
                <code>reduce</code>.
              </p>
              <p>
                <strong>Gut:</strong> Nur die Karte erscheint, in etwa 0,3 Sekunden. Ohne Einstellung wächst sie dabei minimal. Bei{' '}
                <code>reduce</code> blendet sie nur ein.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

interface SceneProps {
  variant: 'bad' | 'good';
  reduce: boolean;
  system: boolean | null;
  onLog: (text: string) => void;
}

function MotionScene({ variant, reduce, system, onLog }: SceneProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const hillsRef = useRef<SVGGElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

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
    onLog(
      reduce
        ? 'Abgespielt: Zoom, Drehung und Parallax, obwohl „reduce“ aktiv ist.'
        : 'Abgespielt: Zoom, Drehung und Parallax über die ganze Fläche. Das kann schwindelig machen.',
    );
  };

  const playGood = () => {
    const card = cardRef.current;
    if (!card) return;
    stopAll();
    if (reduce) {
      // Nur Deckkraft: keine Größen- oder Positionsänderung
      card.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
      onLog('Abgespielt: nur Überblenden, weil „reduce“ aktiv ist. Nichts bewegt sich durch den Raum.');
    } else {
      card.animate([{ opacity: 0, transform: 'scale(0.96)' }, { opacity: 1, transform: 'none' }], {
        duration: 320,
        easing: 'cubic-bezier(.23,1,.32,1)',
      });
      onLog('Abgespielt: kurzes Einblenden mit ganz leichtem Vergrößern. Der Hintergrund bleibt still.');
    }
  };

  return (
    <div data-motion-demo className="mo-wrap">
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
          </div>
        </div>
      </div>
      {variant === 'bad' ? (
        <MotionGate
          systemReduced={system}
          label="Abspielen"
          warning="Zoom und Drehung."
          onPlay={playBad}
          onDecline={() => onLog(`Das würde passieren: ${BAD_DESCRIPTION}`)}
        />
      ) : (
        <button type="button" className="btn btn-primary mo-btn mo-play" onClick={playGood}>
          <Icon name="play" size={16} /> Abspielen
        </button>
      )}
    </div>
  );
}
