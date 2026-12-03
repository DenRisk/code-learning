'use client';

import { useState, type CSSProperties, type ReactNode } from 'react';
import GoodBadStage from '../../GoodBadStage';

type Condition = 'sun' | 'blur' | 'nomouse';

const CONDITIONS: { id: Condition; label: string; hint: string }[] = [
  { id: 'sun', label: 'Grelles Sonnenlicht', hint: 'Kontraste verblassen' },
  { id: 'blur', label: 'Unscharf sehen', hint: 'Brille vergessen' },
  { id: 'nomouse', label: 'Maus kaputt', hint: 'Nur Tastatur' },
];

/**
 * Lektion 1: Einschränkungen selbst erleben.
 * Dieselbe Produktkarte, schlecht und gut gebaut, unter simulierten Bedingungen.
 */
export default function SituationSimulator() {
  const [active, setActive] = useState<Set<Condition>>(new Set(['sun']));
  const [cart, setCart] = useState(0);

  const toggle = (id: Condition) =>
    setActive((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const filter = [active.has('sun') ? 'contrast(0.42) brightness(1.32)' : '', active.has('blur') ? 'blur(1.4px)' : '']
    .filter(Boolean)
    .join(' ');

  const wrap = (node: ReactNode) => (
    <div className="sim-wrap">
      <div style={{ filter: filter || undefined, transition: 'filter 300ms ease' } as CSSProperties}>{node}</div>
      {active.has('nomouse') && (
        <div className="sim-nomouse" aria-hidden="true" onPointerDown={(e) => e.preventDefault()}>
          <span>Maus aus. Nutze <kbd>Tab</kbd> und <kbd>Enter</kbd>.</span>
        </div>
      )}
    </div>
  );

  return (
    <GoodBadStage
      title="Dieselbe Produktkarte, zwei Bauweisen"
      task={
        <>
          <p>Schalte Situationen ein, die jedem passieren können. Versuche dann, den Rucksack in den Warenkorb zu legen.</p>
          <fieldset className="sim-conditions">
            <legend className="sr-only">Simulierte Situationen</legend>
            {CONDITIONS.map((c) => (
              <label key={c.id} className="sim-toggle">
                <input type="checkbox" checked={active.has(c.id)} onChange={() => toggle(c.id)} />
                <span className="sim-toggle-track" aria-hidden="true" />
                <span>
                  <span className="font-semibold text-fg">{c.label}</span>
                  <span className="block text-[13px]">{c.hint}</span>
                </span>
              </label>
            ))}
          </fieldset>
        </>
      }
      bad={wrap(<BadCard onAdd={() => setCart((n) => n + 1)} />)}
      good={wrap(<GoodCard onAdd={() => setCart((n) => n + 1)} cart={cart} />)}
      badNote={
        <>
          Hellgrauer Text auf Weiß verschwindet im Sonnenlicht. Der „Button“ ist ein <code>&lt;div&gt;</code>: ohne Maus
          kommst du nie hin, und der Screenreader sagt nur den Text. Das Herz-Icon hat keinen Namen und ist winzig.
        </>
      }
      goodNote={
        <>
          Kräftige Kontraste bleiben lesbar, auch wenn das Licht stört. Echte <code>&lt;button&gt;</code>-Elemente
          erreichst du mit <kbd>Tab</kbd>, sie haben einen Namen und mindestens 44 × 44 px Fläche.
        </>
      }
    />
  );
}

function BadCard({ onAdd }: { onAdd: () => void }) {
  const [added, setAdded] = useState(false);
  return (
    <div className="sim-card">
      <div className="sim-img sim-img--bad" aria-hidden="true">
        <Backpack />
      </div>
      <div className="flex items-start justify-between gap-2">
        <div style={{ fontWeight: 600, fontSize: 18 }}>Wanderrucksack 28 L</div>
        <div style={{ cursor: 'pointer', color: '#cdbfd3', fontSize: 14, width: 16, height: 16, lineHeight: '16px' }} onClick={() => {}}>
          ♡
        </div>
      </div>
      <div style={{ color: '#c4b8c8', fontSize: 13 }}>Wasserabweisend, 1,1 kg, Laptopfach</div>
      <div style={{ color: '#e7a3bd', fontSize: 22, fontWeight: 700, marginTop: 8 }}>89,00 €</div>
      <div style={{ color: '#cfc4d2', fontSize: 12 }}>Versandkostenfrei ab 50 €</div>
      <div
        className="sim-fakebtn"
        onClick={() => {
          setAdded(true);
          onAdd();
        }}
      >
        {added ? 'Im Warenkorb' : 'In den Warenkorb'}
      </div>
    </div>
  );
}

function GoodCard({ onAdd, cart }: { onAdd: () => void; cart: number }) {
  const [fav, setFav] = useState(false);
  const [added, setAdded] = useState(false);
  return (
    <article className="sim-card" aria-labelledby="sim-good-title">
      <div className="sim-img" aria-hidden="true">
        <Backpack />
      </div>
      <div className="flex items-start justify-between gap-2">
        <h4 id="sim-good-title" style={{ fontWeight: 700, fontSize: 18, fontFamily: 'inherit', letterSpacing: 0 }}>
          Wanderrucksack 28 L
        </h4>
        <button type="button" className="sim-iconbtn" aria-pressed={fav} onClick={() => setFav((f) => !f)}>
          <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill={fav ? '#d6186f' : 'none'} stroke="#d6186f" strokeWidth="2">
            <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
          </svg>
          <span className="sr-only">Merken</span>
        </button>
      </div>
      <p style={{ color: '#5b4a63', fontSize: 15 }}>Wasserabweisend, 1,1 kg, Laptopfach</p>
      <p style={{ color: '#1e1226', fontSize: 22, fontWeight: 800, marginTop: 8 }}>89,00 €</p>
      <p style={{ color: '#5b4a63', fontSize: 14 }}>Versandkostenfrei ab 50 €</p>
      <button
        type="button"
        className="sim-btn"
        onClick={() => {
          setAdded(true);
          onAdd();
        }}
      >
        {added ? 'Noch einen in den Warenkorb' : 'In den Warenkorb'}
      </button>
      <p role="status" style={{ marginTop: 8, fontSize: 14, color: '#0e5c4b', fontWeight: 600, minHeight: 21 }}>
        {added ? `Im Warenkorb: ${cart} ${cart === 1 ? 'Rucksack' : 'Rucksäcke'}` : ''}
      </p>
    </article>
  );
}

function Backpack() {
  return (
    <svg viewBox="0 0 120 90" width="120" height="90">
      <rect x="34" y="18" width="52" height="64" rx="16" fill="#6b2a8c" />
      <rect x="42" y="46" width="36" height="26" rx="8" fill="#ff8a5b" />
      <path d="M48 18c0-8 24-8 24 0" fill="none" stroke="#2a1236" strokeWidth="5" strokeLinecap="round" />
      <rect x="54" y="52" width="12" height="4" rx="2" fill="#2a1236" />
    </svg>
  );
}
