'use client';

import { useEffect, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-details-summary.css';

// Weich öffnen (html/details-summary). Dasselbe CSS wie in den Codeblöcken der Lektion, nur mit eigener
// Klasse und in prefers-reduced-motion: no-preference. Keine Eingaben, drei feste Varianten.

type Mode = 'none' | 'fade' | 'size';
type Limit = 'motion' | 'height' | null;

const RULES: Record<Mode, string> = {
  none: '',
  fade: `.dsm-anim::details-content {
  opacity: 0;
  transition: opacity 0.5s, content-visibility 0.5s allow-discrete;
}
.dsm-anim[open]::details-content { opacity: 1; }`,
  size: `.dsm-anim { interpolate-size: allow-keywords; }
.dsm-anim::details-content {
  height: 0;
  overflow: clip;
  transition: height 0.5s, content-visibility 0.5s allow-discrete;
}
.dsm-anim[open]::details-content { height: auto; }`,
};

function message(mode: Mode, limit: Limit) {
  if (mode === 'none') return 'Der Inhalt ist sofort da und sofort weg.';
  if (limit === 'motion') return 'Dein System reduziert Bewegung. Darum gibt es hier keinen Übergang.';
  if (mode === 'fade') return 'Der Platz ist sofort da, der Text blendet ein.';
  return limit === 'height'
    ? 'Dein Browser kennt interpolate-size nicht. Die Höhe springt.'
    : 'Die Höhe wächst von 0 bis auto.';
}

export default function DetailsAnimationPlayground() {
  const [mode, setMode] = useState<Mode>('fade');
  const [limit, setLimit] = useState<Limit>(null);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) setLimit('motion');
    else if (!CSS.supports('interpolate-size', 'allow-keywords')) setLimit('height');
  }, []);

  return (
    <Playground
      title="Weich öffnen"
      task="Klick auf „Versand“, auf und wieder zu."
      controls={
        <Segmented
          label="Übergang"
          value={mode}
          options={[
            { value: 'none', label: 'ohne' },
            { value: 'fade', label: 'Deckkraft' },
            { value: 'size', label: 'Höhe' },
          ]}
          onChange={setMode}
        />
      }
      preview={
        <div className="dsm-stage">
          <style>{`@media (prefers-reduced-motion: no-preference) {\n${RULES[mode]}\n}`}</style>
          <details className="dsm-item dsm-anim">
            <summary>Versand</summary>
            <p>2 bis 3 Werktage. Ab 50 Euro kostenlos.</p>
          </details>
        </div>
      }
      result={message(mode, limit)}
      onReset={() => setMode('fade')}
    />
  );
}
