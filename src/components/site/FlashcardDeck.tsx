'use client';

import { useEffect, useRef, useState } from 'react';
import { LivePreview } from '../playground/LivePreview';
import { Icon } from '../react/Icon';
import { CodeFrame } from './CodeFrame';
import { readKnownCards, setCardKnown } from '../../lib/card-store';
import type { CardCode, Flashcard } from '../../lib/flashcards';

/** Code auf einer Karte, beim Build schon hervorgehoben */
function CardCodeBlock({ code }: { code: CardCode }) {
  return (
    <div className="fc-code">
      <CodeFrame label={code.label}>
        <div dangerouslySetInnerHTML={{ __html: code.html }} />
      </CodeFrame>
    </div>
  );
}

const shuffle = <T,>(list: T[]) => {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

/**
 * Kartenstapel: Vorderseite lesen, Antwort aufdecken, „Nochmal“ oder „Gewusst“.
 * „Gewusst“ wird lokal gespeichert, damit du später nur die offenen Karten üben kannst.
 */
export function FlashcardDeck({ cards }: { cards: Flashcard[] }) {
  const [order, setOrder] = useState<Flashcard[]>(cards);
  const [pos, setPos] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [round, setRound] = useState<Record<string, boolean>>({});
  const [known, setKnown] = useState<Set<string>>(() => new Set());

  // Fokus nach jedem Schritt auf den nächsten sinnvollen Knopf (nicht beim ersten Laden)
  const acted = useRef(false);
  const revealRef = useRef<HTMLButtonElement>(null);
  const knownRef = useRef<HTMLButtonElement>(null);
  const doneRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => setKnown(readKnownCards()), []);

  useEffect(() => {
    if (!acted.current) return;
    if (pos >= order.length) doneRef.current?.focus();
    else (flipped ? knownRef : revealRef).current?.focus();
  }, [pos, flipped, order.length]);

  const start = (list: Flashcard[]) => {
    acted.current = true;
    setOrder(list);
    setPos(0);
    setFlipped(false);
    setRound({});
  };

  const answer = (ok: boolean) => {
    const card = order[pos];
    acted.current = true;
    setKnown(setCardKnown(card.id, ok));
    setRound((r) => ({ ...r, [card.id]: ok }));
    setFlipped(false);
    setPos((p) => p + 1);
  };

  const open = cards.filter((c) => !known.has(c.id));
  const knownCount = cards.length - open.length;

  if (cards.length === 0) return <p className="text-fg-soft">Für diese Lektion gibt es noch keine Karteikarten.</p>;

  const toolbar = (
    <div className="fc-toolbar">
      <span className="text-[14px] text-fg-soft">
        Gewusst: {knownCount} von {cards.length}
      </span>
      <span className="flex flex-wrap gap-2">
        {open.length > 0 && open.length < cards.length && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => start(open)}>
            Nur offene ({open.length})
          </button>
        )}
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => start(shuffle(cards))}>
          <Icon name="reset" size={14} /> Mischen
        </button>
      </span>
    </div>
  );

  if (pos >= order.length) {
    const again = order.filter((c) => round[c.id] === false);
    return (
      <div>
        {toolbar}
        <div className="fc-card">
          <h2 ref={doneRef} tabIndex={-1} className="fc-done-title outline-none">
            Runde geschafft
          </h2>
          <p className="mt-2 text-fg-soft">
            {order.length - again.length} gewusst, {again.length} nochmal.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            {again.length > 0 && (
              <button type="button" className="btn btn-primary" onClick={() => start(again)}>
                Nochmal-Karten üben ({again.length})
              </button>
            )}
            <button type="button" className={`btn ${again.length > 0 ? 'btn-ghost' : 'btn-primary'}`} onClick={() => start(cards)}>
              Alle von vorn
            </button>
          </div>
        </div>
      </div>
    );
  }

  const card = order[pos];
  return (
    <div>
      {toolbar}
      <article className="fc-card" aria-label={`Karte ${pos + 1} von ${order.length}`}>
        <div className="fc-meta">
          <span className="fc-kind">{card.kind}</span>
          <span className="tabular-nums">
            {pos + 1} / {order.length}
          </span>
        </div>
        <div className="fc-front rich" dangerouslySetInnerHTML={{ __html: card.frontHtml }} />
        {/* Bei Übungen ersetzt die Lösung den Startcode, damit die Karte kurz bleibt */}
        {card.frontCode && !(flipped && card.kind === 'Übung' && card.backCode) && <CardCodeBlock code={card.frontCode} />}
        {/* Nur der Antworttext wird vorgelesen, Code und Vorschau stehen danach zum Erkunden bereit */}
        <div aria-live="polite">
          {flipped && <div className="fc-back rich" dangerouslySetInnerHTML={{ __html: card.backHtml }} />}
        </div>
        {flipped && card.backCode && <CardCodeBlock code={card.backCode} />}
        {flipped && card.preview && (
          <div className="fc-preview">
            <p className="fc-preview-label">So sieht das Ergebnis aus</p>
            <LivePreview title={`Ergebnis: ${card.kind}`} html={card.preview.html} css={card.preview.css} minHeight={60} />
          </div>
        )}
        <div className="fc-progress" aria-hidden="true">
          <span style={{ transform: `scaleX(${pos / order.length})` }} />
        </div>
      </article>
      <div className="fc-actions">
        {!flipped ? (
          <button key="reveal" ref={revealRef} type="button" className="btn btn-primary" onClick={() => { acted.current = true; setFlipped(true); }}>
            Antwort zeigen
          </button>
        ) : (
          <>
            <button key="again" type="button" className="btn btn-ghost" onClick={() => answer(false)}>
              <Icon name="reset" size={16} /> Nochmal
            </button>
            <button key="known" ref={knownRef} type="button" className="btn btn-primary" onClick={() => answer(true)}>
              <Icon name="check" size={16} strokeWidth={2.5} /> Gewusst
            </button>
          </>
        )}
      </div>
    </div>
  );
}
