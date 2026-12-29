'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-portale-dialoge.css';

// Drei kleine Demos zur Lektion „Portale und Dialoge“. Portale und Dialog sind echt.
// Das Portalziel liegt jeweils in der Demo und nicht in document.body, damit nichts auf der Seite liegen bleibt.

/* ---------- 1. Abgeschnittenes Menü ---------- */

type Where = 'card' | 'zindex' | 'portal';

const WHERE_OPTIONS = [
  { value: 'card' as const, label: 'In Karte' },
  { value: 'zindex' as const, label: 'z-index' },
  { value: 'portal' as const, label: 'Portal' },
];

const WHERE_CODE: Record<Where, string> = {
  card: `<article className="card">
  <button onClick={toggle}>Aktionen</button>
  {open && <Menu />}
</article>`,
  zindex: `<article className="card">
  <button onClick={toggle}>Aktionen</button>
  {open && <Menu style={{ zIndex: 9999 }} />}
</article>`,
  portal: `<article className="card">
  <button onClick={toggle}>Aktionen</button>
  {open && createPortal(<Menu />, target)}
</article>`,
};

const WHERE_RESULT: Record<Where, ReactNode> = {
  card: (
    <>
      <strong>Abgeschnitten.</strong> Die Karte hat <code>overflow: hidden</code>, und das Menü liegt im DOM in der Karte.
    </>
  ),
  zindex: (
    <>
      <strong>Immer noch abgeschnitten.</strong> <code>z-index: 9999</code> ändert nur, was oben liegt. Den Rand der Karte hebt es nicht auf.
    </>
  ),
  portal: (
    <>
      <strong>Ganz zu sehen.</strong> Das Menü liegt im DOM jetzt neben der Karte. Die Karte kann es nicht mehr abschneiden.
    </>
  ),
};

export function MenuPortalDemo() {
  const [where, setWhere] = useState<Where>('card');
  const [open, setOpen] = useState(true);
  const [target, setTarget] = useState<HTMLElement | null>(null);

  const menu = (
    <div className="rpd-menu" role="group" aria-label="Aktionen für Keyboard" data-front={where === 'zindex' || undefined}>
      {['Merken', 'Vergleichen', 'Entfernen'].map((label) => (
        <button key={label} type="button" onClick={() => setOpen(false)}>
          {label}
        </button>
      ))}
    </div>
  );

  return (
    <MiniPlayground
      title="Das abgeschnittene Menü"
      task="Wechsle, wo das Menü liegt. Wann siehst du alle drei Einträge?"
      onReset={() => {
        setWhere('card');
        setOpen(true);
      }}
      controls={
        <Segmented
          label="Menü"
          value={where}
          options={WHERE_OPTIONS}
          onChange={(next) => {
            setWhere(next);
            setOpen(true);
          }}
        />
      }
      result={open ? WHERE_RESULT[where] : <>Das Menü ist zu. Öffne es mit „Aktionen“.</>}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={WHERE_CODE[where]} label="Gekürzter Code der Demo" /> },
        {
          label: 'Portalziel',
          content: (
            <p>
              <code>target</code> ist hier ein leeres <code>div</code> neben der Karte. In einer App nimmst du meist <code>document.body</code>.
            </p>
          ),
        },
      ]}
    >
      <div className="rpd-shop">
        <article className="rpd-card" key={where}>
          <strong>Keyboard</strong>
          <span>49,99 €</span>
          <button type="button" className="rpd-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
            Aktionen
          </button>
          {open && where !== 'portal' && menu}
        </article>
        <div className="rpd-target" ref={setTarget}>
          {open && where === 'portal' && target && createPortal(menu, target)}
        </div>
      </div>
    </MiniPlayground>
  );
}

/* ---------- 2. Klick im Portal ---------- */

interface Hit {
  from: string;
  react: boolean;
  dom: boolean;
}

const CLICK_CODE = (stop: boolean) => `<article onClick={openDetails}>
  <button>Details</button>
  {createPortal(
    <div${stop ? ' onClick={(e) => e.stopPropagation()}' : ''}>
      <button>Merken</button>
    </div>,
    target,
  )}
</article>

// zum Vergleich, in einem Effect angemeldet:
card.addEventListener('click', …);`;

export function KlickPortalDemo() {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  const [stop, setStop] = useState(false);
  const [hit, setHit] = useState<Hit | null>(null);
  const card = useRef<HTMLElement>(null);

  // Der native Listener zeigt den Weg durch den DOM-Baum.
  useEffect(() => {
    const node = card.current;
    if (!node) return;
    const onDom = () => setHit((h) => h && { ...h, dom: true });
    node.addEventListener('click', onDom);
    return () => node.removeEventListener('click', onDom);
  }, []);

  // Läuft vor allen anderen Handlern und beginnt eine neue Messung.
  const begin = (from: string) => setHit({ from, react: false, dom: false });
  const ran = (value: boolean | undefined) => (value === undefined ? '–' : value ? 'lief' : 'lief nicht');

  return (
    <MiniPlayground
      title="Welcher Baum zählt?"
      task="Tipp auf beide Knöpfe. Bei welchem merkt die Karte etwas vom Klick?"
      onReset={() => {
        setStop(false);
        setHit(null);
      }}
      controls={
        <Toggle
          label="Klick im Portal anhalten"
          checked={stop}
          onChange={(next) => {
            setStop(next);
            setHit(null);
          }}
        />
      }
      result={
        !hit ? (
          <>Noch kein Klick.</>
        ) : hit.from === 'Details' ? (
          <>„Details“ liegt in beiden Bäumen in der Karte. Beide Handler laufen.</>
        ) : hit.react ? (
          <>
            <strong>Die Karte reagiert auf einen Klick, der im DOM neben ihr passiert.</strong> React folgt dem React-Baum.
          </>
        ) : (
          <>
            <code>stopPropagation()</code> hält den Klick im Portal an. Die Karte erfährt nichts davon.
          </>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={CLICK_CODE(stop)} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rpd-boxes">
        <article className="rpd-box" ref={card} onClick={() => setHit((h) => h && { ...h, react: true })}>
          <span className="rpd-name">Karte mit onClick</span>
          <button type="button" className="rpd-btn" onClickCapture={() => begin('Details')}>
            Details
          </button>
          {target &&
            createPortal(
              <div onClick={(e) => stop && e.stopPropagation()}>
                <button type="button" className="rpd-btn" onClickCapture={() => begin('Merken')}>
                  Merken
                </button>
              </div>,
              target,
            )}
        </article>
        <div className="rpd-box" data-portal="">
          <span className="rpd-name">Portalziel, im DOM daneben</span>
          <div ref={setTarget} className="rpd-slot" />
        </div>
      </div>
      <Facts
        items={[
          { label: 'Geklickt', value: hit ? `„${hit.from}“` : '–' },
          {
            label: (
              <>
                React: <code>onClick</code> der Karte
              </>
            ),
            value: ran(hit?.react),
          },
          { label: 'DOM: Listener an der Karte', value: ran(hit?.dom) },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Dialog und State ---------- */

const DIALOG_CODE = (sync: boolean) => `useEffect(() => {
  const dialog = ref.current;
  if (!isOpen || !dialog) return;
  dialog.showModal();
  return () => dialog.close();
}, [isOpen]);

<button onClick={() => setIsOpen(true)}>
  Warenkorb leeren
</button>
<dialog ref={ref}${sync ? ' onClose={() => setIsOpen(false)}' : ''}>
  …
</dialog>`;

export function DialogStateDemo() {
  const titleId = useId();
  const [sync, setSync] = useState(true);
  const [isOpen, setIsOpen] = useState(false);
  const [shown, setShown] = useState(false);
  const [stuck, setStuck] = useState(false);
  const [items, setItems] = useState(3);
  const [focus, setFocus] = useState('–');
  const dialogRef = useRef<HTMLDialogElement>(null);
  const openerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!isOpen || !dialog) return;
    dialog.returnValue = '';
    dialog.showModal();
    return () => dialog.close();
  }, [isOpen]);

  const restart = (nextSync: boolean) => {
    setSync(nextSync);
    setIsOpen(false);
    setShown(false);
    setStuck(false);
    setItems(3);
    setFocus('–');
  };

  return (
    <MiniPlayground
      title="Dialog und State"
      task="Öffne den Dialog, schließe ihn mit „Abbrechen“ oder Esc und öffne ihn noch einmal. Klappt das auch ohne onClose?"
      onReset={() => restart(true)}
      controls={<Toggle label="onClose setzt isOpen zurück" checked={sync} onChange={restart} />}
      result={
        shown ? (
          <>Der Dialog ist offen.</>
        ) : stuck ? (
          <>
            <strong>Nichts passiert.</strong> <code>isOpen</code> war schon <code>true</code>. Es ändert sich nicht, also läuft auch der Effect nicht.
          </>
        ) : isOpen ? (
          <>
            <strong>State und Dialog passen nicht zusammen.</strong> Der Browser hat ihn geschlossen, React weiß nichts davon. Öffne ihn noch einmal.
          </>
        ) : focus === '–' ? (
          <>Der Dialog ist zu.</>
        ) : (
          <>State und Dialog passen zusammen. Du kannst ihn wieder öffnen.</>
        )
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={DIALOG_CODE(sync)} label="Gekürzter Code der Demo" /> }]}
    >
      <div className="rpd-cart">
        <span>Warenkorb: {items} Artikel</span>
        <button
          ref={openerRef}
          type="button"
          className="rpd-btn"
          onClick={() => {
            if (isOpen) setStuck(true);
            else setShown(true);
            setIsOpen(true);
          }}
        >
          Warenkorb leeren
        </button>
      </div>
      <Facts
        items={[
          { label: <code>isOpen</code>, value: String(isOpen) },
          { label: 'Dialog', value: shown ? 'offen' : 'zu' },
          { label: 'Fokus nach dem Schließen', value: focus },
        ]}
      />
      <dialog
        ref={dialogRef}
        className="rpd-dialog"
        aria-labelledby={titleId}
        onClose={(e) => {
          if (e.currentTarget.open) return;
          setShown(false);
          setFocus(document.activeElement === openerRef.current ? 'am Knopf' : 'woanders');
          if (e.currentTarget.returnValue === 'clear') setItems(0);
          if (sync) setIsOpen(false);
        }}
      >
        <h4 id={titleId}>Warenkorb leeren?</h4>
        <p>Alle Artikel werden entfernt.</p>
        <form method="dialog">
          <button className="rpd-btn" value="cancel">
            Abbrechen
          </button>
          <button className="rpd-btn" value="clear">
            Leeren
          </button>
        </form>
      </dialog>
    </MiniPlayground>
  );
}
