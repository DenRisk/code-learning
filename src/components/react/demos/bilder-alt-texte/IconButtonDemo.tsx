'use client';

import { useState } from 'react';
import GoodBadStage from '../../GoodBadStage';
import '../../../../styles/demos/bilder-alt-texte.css';

/* Eigene Icons (nicht in icons.ts). In der schlechten Variante absichtlich ohne aria-hidden. */
function SearchSvg({ hidden }: { hidden?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden={hidden || undefined} focusable="false">
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.5-3.5" />
    </svg>
  );
}

function CartSvg({ hidden }: { hidden?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden={hidden || undefined} focusable="false">
      <path d="M3 4h2l2.2 10.2a1.5 1.5 0 0 0 1.5 1.2h8.6a1.5 1.5 0 0 0 1.5-1.1L20.5 8H6.2" />
      <circle cx="9.5" cy="19.5" r="1.3" />
      <circle cx="17" cy="19.5" r="1.3" />
    </svg>
  );
}

function HeartSvg({ hidden, filled }: { hidden?: boolean; filled?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="20" height="20" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" aria-hidden={hidden || undefined} focusable="false">
      <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />
    </svg>
  );
}

function BadToolbar() {
  const [fav, setFav] = useState(false);
  return (
    <div className="alt-toolbar">
      <span className="alt-brand">Kiezrad</span>
      <div className="alt-tools">
        {/* Nur ein SVG, kein Name */}
        <button type="button" className="alt-iconbtn">
          <SearchSvg />
        </button>
        {/* Einziger Text ist die Zahl im Badge */}
        <button type="button" className="alt-iconbtn">
          <CartSvg />
          <span className="alt-badge">2</span>
        </button>
        {/* div mit Klick: keine Rolle, kein Fokus */}
        <div className="alt-fakeicon" onClick={() => setFav((f) => !f)} style={{ color: fav ? '#d6186f' : undefined }}>
          <HeartSvg filled={fav} />
        </div>
      </div>
    </div>
  );
}

function GoodToolbar() {
  const [fav, setFav] = useState(false);
  return (
    <div className="alt-toolbar">
      <span className="alt-brand">Kiezrad</span>
      <div className="alt-tools">
        {/* Muster 1: aria-label am Button, SVG versteckt */}
        <button type="button" className="alt-iconbtn" aria-label="Suchen">
          <SearchSvg hidden />
        </button>
        {/* Muster 2: visuell versteckter Text, Badge-Zahl gehört in den Namen */}
        <button type="button" className="alt-iconbtn">
          <CartSvg hidden />
          <span className="alt-badge" aria-hidden="true">
            2
          </span>
          <span className="sr-only">Warenkorb, 2 Artikel</span>
        </button>
        {/* Muster 3: sichtbarer Text, SVG versteckt */}
        <button type="button" className="alt-textbtn" aria-pressed={fav} onClick={() => setFav((f) => !f)}>
          <HeartSvg hidden filled={fav} />
          Merken
        </button>
      </div>
    </div>
  );
}

/**
 * Lektion „Bilder & Alt-Texte“: Icon-Buttons ohne und mit zugänglichem Namen.
 */
export default function IconButtonDemo() {
  return (
    <GoodBadStage
      title="Icon-Buttons: Was hört man?"
      task={
        <p>
          Klicke in die Demo und drücke mehrmals <kbd>Tab</kbd>. Rechts siehst du, was ein Screenreader beim Fokus ungefähr vorliest.
          Vergleiche dann mit der guten Variante.
        </p>
      }
      inspector="announce"
      bad={<BadToolbar />}
      good={<GoodToolbar />}
      badNote={
        <>
          Die Lupe hat keinen Namen: Man hört nur „Schalter“. Beim Warenkorb ist die Zahl „2“ der einzige Text. Das Herz ist ein{' '}
          <code>&lt;div&gt;</code> mit Klick-Handler: per <kbd>Tab</kbd> kommst du gar nicht hin.
        </>
      }
      goodNote={
        <>
          Drei saubere Muster: <code>aria-label="Suchen"</code>, ein visuell versteckter Text „Warenkorb, 2 Artikel“ und sichtbarer Text
          „Merken“. Die SVGs haben überall <code>aria-hidden="true"</code>, denn der Name kommt vom Button.
        </>
      }
    />
  );
}
