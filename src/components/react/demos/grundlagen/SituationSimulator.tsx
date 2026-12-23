'use client';

import { useId, useState, type ReactNode } from 'react';
import { MiniGoodBad, type Variant } from '@/components/playground/MiniGoodBad';
import { Segmented } from '@/components/playground/controls';
import '../../../../styles/demos/grundlagen.css';

type Situation = 'sun' | 'blur' | 'nomouse';

const SITUATIONS = [
  { value: 'sun', label: 'Sonne' },
  { value: 'blur', label: 'Unscharf' },
  { value: 'nomouse', label: 'Ohne Maus' },
] as const;

const NOTES: Record<Situation, Record<Variant, ReactNode>> = {
  sun: {
    bad: 'Grelles Licht schluckt Kontraste. Preis und Button sind blass und verschwinden fast.',
    good: 'Kräftige Kontraste bleiben lesbar, auch wenn das Licht stört.',
  },
  blur: {
    bad: 'Ohne Brille verschwimmt kleine, blasse Schrift zuerst. Den Button erkennst du kaum.',
    good: 'Größere Schrift und kräftige Farben erkennst du auch unscharf noch.',
  },
  nomouse: {
    bad: (
      <>
        Tab erreicht nichts, denn der „Button“ ist nur ein <code>&lt;div&gt;</code>.
      </>
    ),
    good: (
      <>
        Echte <code>&lt;button&gt;</code>-Elemente erreichst du mit Tab, und Enter löst sie aus.
      </>
    ),
  },
};

/**
 * Lektion Grundlagen: Einschränkungen selbst erleben.
 * Dieselbe Produktkarte, schlecht und gut gebaut, in drei simulierten Situationen.
 */
export default function SituationSimulator() {
  const [situation, setSituation] = useState<Situation>('sun');
  const wrap = (card: ReactNode) => (
    <div className="sit-wrap" data-situation={situation}>
      <div className="sit-view">{card}</div>
      {situation === 'nomouse' && <div className="sit-nomouse" aria-hidden="true" onPointerDown={(e) => e.preventDefault()} />}
    </div>
  );
  return (
    <MiniGoodBad
      title="Dieselbe Produktkarte, zwei Bauweisen"
      task="Wähle eine Situation und leg den Rucksack in den Warenkorb. Vergleich dann „Gut“."
      controls={<Segmented label="Simulierte Situation" value={situation} options={SITUATIONS} onChange={setSituation} />}
      inspector={situation === 'nomouse' ? 'announce' : 'none'}
      bad={wrap(<BadCard />)}
      good={wrap(<GoodCard />)}
      badNote={NOTES[situation].bad}
      goodNote={NOTES[situation].good}
      onReset={() => setSituation('sun')}
      details={[
        {
          label: 'So sind sie gebaut',
          content: (
            <>
              <p>
                <strong>Schlecht:</strong> Hellgrauer, kleiner Text auf Weiß. Der „Button“ ist ein{' '}
                <code>&lt;div&gt;</code>, der Screenreader sagt nur den Text. Das Herz hat keinen Namen und ist winzig.
              </p>
              <p>
                <strong>Gut:</strong> Kräftige Farben und größere Schrift. Beide Buttons sind echte{' '}
                <code>&lt;button&gt;</code>-Elemente mit Namen und mindestens 44 px hoch und breit.
              </p>
            </>
          ),
        },
      ]}
    />
  );
}

// Absichtlich schlecht: blasse Farben, div statt Button, Herz ohne Namen
function BadCard() {
  const [added, setAdded] = useState(false);
  return (
    <div className="sit-card sit-card--bad">
      <div className="sit-head">
        <Backpack />
        <div className="sit-text">
          <div className="sit-name">Wanderrucksack 28 L</div>
          <div className="sit-info">1,1 kg, mit Laptopfach</div>
        </div>
        <div className="sit-heart">♡</div>
      </div>
      <div className="sit-price">89,00 €</div>
      <div className="sit-buy" onClick={() => setAdded(true)}>
        {added ? 'Im Warenkorb' : 'In den Warenkorb'}
      </div>
    </div>
  );
}

function GoodCard() {
  const id = useId();
  const [fav, setFav] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <article className="sit-card sit-card--good" aria-labelledby={id}>
      <div className="sit-head">
        <Backpack />
        <div className="sit-text">
          <h4 id={id} className="sit-name">
            Wanderrucksack 28 L
          </h4>
          <p className="sit-info">1,1 kg, mit Laptopfach</p>
        </div>
        <button type="button" className="sit-heart" aria-pressed={fav} onClick={() => setFav((f) => !f)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill={fav ? '#d6186f' : 'none'} stroke="#d6186f" strokeWidth="2">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
          <span className="sr-only">Merken</span>
        </button>
      </div>
      <div className="sit-row">
        <p className="sit-price">89,00 €</p>
        <p role="status" className="sit-status">
          {count > 0 ? `Im Warenkorb: ${count}` : ''}
        </p>
      </div>
      <button type="button" className="sit-buy" onClick={() => setCount((n) => n + 1)}>
        In den Warenkorb
      </button>
    </article>
  );
}

function Backpack() {
  return (
    <svg className="sit-img" viewBox="28 6 64 80" width="35" height="44" aria-hidden="true">
      <rect x="34" y="18" width="52" height="64" rx="16" fill="#6b2a8c" />
      <rect x="42" y="46" width="36" height="26" rx="8" fill="#ff8a5b" />
      <path d="M48 18c0-8 24-8 24 0" fill="none" stroke="#2a1236" strokeWidth="5" strokeLinecap="round" />
      <rect x="54" y="52" width="12" height="4" rx="2" fill="#2a1236" />
    </svg>
  );
}
