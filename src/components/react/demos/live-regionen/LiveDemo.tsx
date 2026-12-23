'use client';

import { useState, type ReactNode } from 'react';
import { VariantSwitch, type Variant } from '@/components/playground/MiniGoodBad';
import { MiniPlayground } from '@/components/playground/MiniPlayground';
import { SimReaderPanel, useSimReader, type SimReader } from './sim-reader';
import '../../../../styles/demos/live-regionen.css';

interface Props {
  title: string;
  task: ReactNode;
  badNote: ReactNode;
  goodNote: ReactNode;
  /** Hinweis im leeren Verlauf */
  empty: string;
  stage: (variant: Variant, reader: SimReader) => ReactNode;
}

/** Gut/Schlecht-Demo mit simuliertem Screenreader unter der Bühne */
export function LiveDemo({ title, task, badNote, goodNote, empty, stage }: Props) {
  const [variant, setVariant] = useState<Variant>('bad');
  const [run, setRun] = useState(0);
  return (
    <MiniPlayground
      title={title}
      task={task}
      controls={<VariantSwitch value={variant} onChange={setVariant} name={`lr-${title}`} />}
      result={variant === 'bad' ? badNote : goodNote}
      onReset={() => {
        setVariant('bad');
        setRun((r) => r + 1);
      }}
    >
      <Run key={`${variant}-${run}`} variant={variant} stage={stage} empty={empty} />
    </MiniPlayground>
  );
}

// Eigene Komponente, damit Umschalten und Zurücksetzen auch den Verlauf leeren
function Run({ variant, stage, empty }: Pick<Props, 'stage' | 'empty'> & { variant: Variant }) {
  const reader = useSimReader();
  return (
    <>
      <div className="mgb-stage" data-variant={variant} data-a11y-demo={variant} role="group" aria-label={`Demo, Variante ${variant === 'bad' ? 'schlecht' : 'gut'}`}>
        {stage(variant, reader)}
      </div>
      <SimReaderPanel reader={reader} empty={empty} />
    </>
  );
}
