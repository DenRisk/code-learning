'use client';

import { useId, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-progress-meter.css';

// Eigener Balken und :indeterminate (html/progress-meter). Zwei echte progress-Elemente mit demselben value:
// oben die Darstellung des Browsers, unten das CSS aus der Lektion. Nur feste Werte, keine Eingaben.

type Value = 'none' | '0' | '60';

function message(value: Value, rule: boolean) {
  if (value === '60') return 'Beide Balken zeigen 60 von 100.';
  if (value === '0') return 'value="0" heißt: Es geht los, noch nichts ist fertig.';
  return rule
    ? 'Das Muster zeigt: Es läuft, die Dauer ist unbekannt.'
    : 'Nur der obere Balken zeigt, dass etwas läuft. Deinem fehlt eine Regel dafür.';
}

export default function ProgressStylePlayground() {
  const id = useId();
  const [value, setValue] = useState<Value>('60');
  const [rule, setRule] = useState(false);
  // undefined: React lässt das Attribut weg, der Balken ist unbestimmt
  const current = value === 'none' ? undefined : Number(value);

  return (
    <div className="pgm-mini">
      <Playground
        title="Eigener Balken"
        task="Stell value auf „ohne“ und schalte dann die Regel ein."
        controls={
          <>
            <Segmented
              label="value"
              value={value}
              options={[
                { value: 'none', label: 'ohne' },
                { value: '0', label: '0' },
                { value: '60', label: '60' },
              ]}
              onChange={setValue}
            />
            <Toggle label="Regel für :indeterminate" checked={rule} onChange={setRule} />
          </>
        }
        preview={
          <div className="pgm-stage">
            <div className="pgm-row">
              <label htmlFor={`${id}-a`}>Vom Browser</label>
              <progress id={`${id}-a`} className="pgm-native" max={100} value={current} />
            </div>
            <div className="pgm-row">
              <label htmlFor={`${id}-b`}>Eigenes CSS</label>
              <progress id={`${id}-b`} className={rule ? 'pgm-own pgm-rule' : 'pgm-own'} max={100} value={current} />
            </div>
          </div>
        }
        result={message(value, rule)}
        onReset={() => {
          setValue('60');
          setRule(false);
        }}
      />
    </div>
  );
}
