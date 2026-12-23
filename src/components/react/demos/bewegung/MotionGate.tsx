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
  /** Bei der Rückfrage abgelehnt: Die Demo beschreibt die Bewegung dann in Worten. */
  onDecline: () => void;
  /** Start-Button beim Erscheinen fokussieren (z.B. nachdem der Nutzer etwas angehalten hat) */
  focusOnMount?: boolean;
}

/**
 * Schutz vor starker Bewegung in den schlechten Varianten:
 * Warnung vorab, Start nur per Klick, und bei „Bewegung reduzieren“ im System eine Rückfrage.
 */
export default function MotionGate({ systemReduced, warning, label, onPlay, onDecline, focusOnMount = false }: Props) {
  const [asking, setAsking] = useState(false);
  const id = useId();
  const questionRef = useRef<HTMLParagraphElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);
  const acted = useRef(false);

  useEffect(() => {
    if (focusOnMount) playRef.current?.focus({ preventScroll: true });
    // Absichtlich nur beim ersten Erscheinen
  }, []);

  // Fokus mitnehmen, wenn der geklickte Button verschwindet
  useEffect(() => {
    if (!acted.current) return;
    (asking ? questionRef.current : playRef.current)?.focus({ preventScroll: true });
  }, [asking]);

  const answer = (then: () => void) => {
    setAsking(false);
    then();
  };

  if (asking) {
    return (
      <div className="mo-gate mo-gate--ask" role="group" aria-labelledby={`${id}-q`}>
        <p id={`${id}-q`} ref={questionRef} tabIndex={-1} className="mo-ask-q">
          Dein System meldet „Bewegung reduzieren“. Trotzdem abspielen?
        </p>
        <div className="mo-row">
          <button type="button" className="btn btn-ghost mo-btn mo-btn-light" onClick={() => answer(onPlay)}>
            Ja
          </button>
          <button type="button" className="btn btn-primary mo-btn" onClick={() => answer(onDecline)}>
            Nur beschreiben
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mo-gate">
      <p>
        <strong>
          <Icon name="alert" size={15} /> Achtung, starke Bewegung:
        </strong>{' '}
        {warning}
      </p>
      <button
        ref={playRef}
        type="button"
        className="btn btn-primary mo-btn"
        onClick={() => {
          acted.current = true;
          if (systemReduced) setAsking(true);
          else onPlay();
        }}
      >
        <Icon name="play" size={16} /> {label}
      </button>
    </div>
  );
}
