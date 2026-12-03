'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { Icon } from '../../Icon';

interface Props {
  /** Echte Systemeinstellung: true = „Bewegung reduzieren“ ist an */
  systemReduced: boolean | null;
  /** Was gleich passiert, steht immer vor dem Abspielen da */
  warning: ReactNode;
  /** Text auf dem Start-Button */
  label: string;
  onPlay: () => void;
  /** Beschreibung in Worten, falls jemand die Animation lieber nicht sehen will */
  describe: ReactNode;
  /** Start-Button beim Erscheinen fokussieren (z.B. nachdem der Nutzer etwas angehalten hat) */
  focusOnMount?: boolean;
}

type Phase = 'idle' | 'ask' | 'declined';

/**
 * Schutz vor starker Bewegung in den schlechten Varianten:
 * Warnung vorab, Start nur per Klick, und bei „Bewegung reduzieren“ im System eine Rückfrage.
 */
export default function MotionGate({ systemReduced, warning, label, onPlay, describe, focusOnMount = false }: Props) {
  const [phase, setPhase] = useState<Phase>('idle');
  const id = useId();
  const questionRef = useRef<HTMLParagraphElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const acted = useRef(false);

  useEffect(() => {
    if (focusOnMount) playRef.current?.focus();
    // Absichtlich nur beim ersten Erscheinen
  }, []);

  // Fokus mitnehmen, wenn der geklickte Button verschwindet
  useEffect(() => {
    if (!acted.current) return;
    if (phase === 'ask') questionRef.current?.focus();
    else playRef.current?.focus();
  }, [phase]);

  const start = () => {
    acted.current = true;
    if (systemReduced) setPhase('ask');
    else {
      setPhase('idle');
      onPlay();
    }
  };

  return (
    <div className="mo-gate">
      <p className="mo-warn">
        <Icon name="alert" size={18} />
        <span>
          <strong>Achtung, starke Bewegung.</strong> {warning}
          {systemReduced && <> Dein System meldet „Bewegung reduzieren“. Deshalb fragen wir vor dem Abspielen noch einmal nach.</>}
        </span>
      </p>

      {phase === 'ask' ? (
        <div className="mo-ask" role="group" aria-labelledby={`${id}-q`}>
          <p id={`${id}-q`} ref={questionRef} tabIndex={-1} className="mo-ask-q">
            Diese Variante ignoriert deine Einstellung absichtlich. Trotzdem abspielen?
          </p>
          <div className="mo-row">
            <button
              type="button"
              className="btn btn-ghost mo-btn-light"
              onClick={() => {
                setPhase('idle');
                onPlay();
              }}
            >
              Ja, trotzdem abspielen
            </button>
            <button type="button" className="btn btn-primary" onClick={() => setPhase('declined')}>
              Nein, nur beschreiben
            </button>
          </div>
        </div>
      ) : (
        <button ref={playRef} type="button" className="btn btn-primary" onClick={start}>
          <Icon name="play" size={16} /> {label}
        </button>
      )}

      {phase === 'declined' && (
        <p className="mo-describe">
          <strong>Das würde passieren:</strong> {describe}
        </p>
      )}
    </div>
  );
}
