'use client';

import { useId, useState } from 'react';
import { Segmented, Slider } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-progress-meter.css';

// low, high und optimum (html/progress-meter). Ein echtes meter, low und high sind fest.
// Die Farbe wählt der Browser. Die Bereiche darunter folgen den Regeln der HTML-Spezifikation.

type Optimum = '0' | '50' | '100';
type Zone = 'gut' | 'mittel' | 'schlecht';

const LOW = 30;
const HIGH = 70;

const CASES: Record<Optimum, { label: string; zones: [Zone, Zone, Zone]; why: string }> = {
  '0': { label: 'Speicher belegt', zones: ['gut', 'mittel', 'schlecht'], why: 'optimum liegt unter low: Wenig ist gut.' },
  '50': { label: 'Luftfeuchtigkeit', zones: ['mittel', 'gut', 'mittel'], why: 'optimum liegt dazwischen: Die Mitte ist gut.' },
  '100': { label: 'Akku', zones: ['schlecht', 'mittel', 'gut'], why: 'optimum liegt über high: Viel ist gut.' },
};

/** Eine Grenze gehört zum besseren Bereich: bei optimum 0 zählt 30 noch als gut, bei 100 zählt 70 schon als gut */
function zoneIndex(optimum: Optimum, value: number) {
  if (optimum === '0') return value <= LOW ? 0 : value <= HIGH ? 1 : 2;
  if (optimum === '100') return value >= HIGH ? 2 : value >= LOW ? 1 : 0;
  return value < LOW ? 0 : value <= HIGH ? 1 : 2;
}

export default function MeterZonesPlayground() {
  const id = useId();
  const [optimum, setOptimum] = useState<Optimum>('0');
  const [value, setValue] = useState(80);
  const { label, zones, why } = CASES[optimum];
  const active = zoneIndex(optimum, value);

  return (
    <div className="pgm-mini">
      <Playground
        title="Gut oder schlecht?"
        task="Lass den Wert bei 80 und wechsle optimum."
        controls={
          <>
            <Segmented
              label="optimum"
              value={optimum}
              options={[
                { value: '0', label: '0' },
                { value: '50', label: '50' },
                { value: '100', label: '100' },
              ]}
              onChange={setOptimum}
            />
            <Slider label="value" value={value} min={0} max={100} step={10} onChange={setValue} />
          </>
        }
        preview={
          <div className="pgm-stage">
            <div className="pgm-row">
              <div className="pgm-head">
                <label htmlFor={id}>{label}</label>
                <span>{value} %</span>
              </div>
              <meter id={id} className="pgm-native" min={0} max={100} low={LOW} high={HIGH} optimum={Number(optimum)} value={value} />
              <div className="pgm-zones" aria-hidden="true">
                {zones.map((zone, i) => (
                  <span key={i} className={`pgm-${zone}${i === active ? ' pgm-here' : ''}`}>
                    {zone}
                  </span>
                ))}
              </div>
            </div>
          </div>
        }
        result={
          <p>
            {value} % ist hier <strong>{zones[active]}</strong>. {why}
          </p>
        }
        onReset={() => {
          setOptimum('0');
          setValue(80);
        }}
      />
    </div>
  );
}
