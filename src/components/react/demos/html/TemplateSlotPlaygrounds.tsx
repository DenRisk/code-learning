'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-template-slot.css';

/*
 * Zwei kleine Playgrounds für html/template-slot, beide mit echtem DOM direkt auf der Lern-Seite.
 * 1. Vorlage stempeln: ein echtes <template>. Gezählt wird, was in content und in der Liste liegt.
 * 2. Welcher Slot?: ein echtes Custom Element mit Shadow Root. assignedSlot liefert der Browser.
 * Beide bauen ihr DOM im Effekt: React verwaltet nur die leeren Container. Eingaben gibt es keine.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Original oder Kopie einfügen                                                            */
/* ------------------------------------------------------------------------------------------ */

type Source = 'original' | 'copy';

const MAX_ROWS = 3;

function createTemplate() {
  const template = document.createElement('template');
  template.innerHTML = '<li>Laufschuh</li>';
  return template;
}

export function TemplateStampPlayground() {
  const [source, setSource] = useState<Source>('original');
  const [clicks, setClicks] = useState(0);
  const [counts, setCounts] = useState({ template: 1, list: 0 });
  const template = useRef<HTMLTemplateElement | null>(null);
  const list = useRef<HTMLUListElement>(null);

  const restart = (next: Source) => {
    template.current = null;
    list.current?.replaceChildren();
    setSource(next);
    setClicks(0);
    setCounts({ template: 1, list: 0 });
  };

  const insert = () => {
    const ul = list.current;
    if (!ul || ul.children.length >= MAX_ROWS) return;
    template.current ??= createTemplate();
    const { content } = template.current;
    ul.append(source === 'copy' ? content.cloneNode(true) : content);
    setClicks((n) => n + 1);
    setCounts({ template: content.children.length, list: ul.children.length });
  };

  let text = 'Noch nichts eingefügt.';
  if (counts.list >= MAX_ROWS) text = 'Drei Kopien, die Vorlage ist noch da.';
  else if (clicks > 0 && source === 'copy') text = 'Kopie eingefügt. Die Vorlage bleibt.';
  else if (clicks === 1) text = 'Das li ist umgezogen, die Vorlage leer.';
  else if (clicks > 1) text = 'Vorlage leer: Es kommt nichts dazu.';

  return (
    <div className="tsl-mini">
      <Playground
        title="Vorlage stempeln"
        task="Füge zweimal ein. Dann mit „Kopie“."
        onReset={() => restart('original')}
        controls={
          <Segmented
            label="Was kommt in die Liste?"
            value={source}
            options={[
              { value: 'original', label: 'Original' },
              { value: 'copy', label: 'Kopie' },
            ]}
            onChange={restart}
          />
        }
        preview={
          <>
            <button type="button" className="btn btn-ghost" onClick={insert}>
              Einfügen
            </button>
            <div className="tsl-stage">
              <div>
                <p className="tsl-label">Vorlage: {counts.template} li</p>
                <div className="tsl-box tsl-box-tpl">
                  <p className="tsl-empty">{counts.template > 0 ? 'li mit „Laufschuh“' : 'leer'}</p>
                </div>
              </div>
              <div>
                <p className="tsl-label">Liste: {counts.list} li</p>
                <div className="tsl-box">
                  <ul ref={list} />
                </div>
              </div>
            </div>
          </>
        }
        result={<p role="status">{text}</p>}
        code={[
          {
            lang: 'html',
            label: 'Bei jedem Klick',
            code: `const c = template.content;\nlist.append(${source === 'copy' ? 'c.cloneNode(true)' : 'c'});`,
          },
        ]}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Das slot-Attribut entscheidet, wo ein Kind erscheint                                    */
/* ------------------------------------------------------------------------------------------ */

type SlotAttr = 'title' | 'titel' | 'none';

const CARD_TAG = 'tsl-product-card';

/** Fester Inhalt des Shadow Root. Die Beschriftungen zeigen, wo die beiden Slots liegen. */
const CARD_SHADOW = `<style>
  :host { display: grid; gap: 6px; }
  div { padding: 5px 10px; border: 1px dashed #8a7895; border-radius: 8px; }
  small { float: right; color: #5b4a63; font: 12px/1.7 ui-monospace, monospace; }
  .title { background: #fde7c8; font-weight: 700; }
</style>
<div class="title"><small>slot name="title"</small><slot name="title">Ohne Titel</slot></div>
<div><small>slot</small><slot></slot></div>`;

/** Erst im Browser aufrufen: HTMLElement gibt es beim Vorrendern nicht */
function defineCard() {
  if (customElements.get(CARD_TAG)) return;
  customElements.define(
    CARD_TAG,
    class extends HTMLElement {
      constructor() {
        super();
        const template = document.createElement('template');
        template.innerHTML = CARD_SHADOW;
        this.attachShadow({ mode: 'open' }).append(template.content.cloneNode(true));
      }
    },
  );
}

const SLOT_TEXT: Record<SlotAttr, string> = {
  title: 'Der Name passt: Das b steht oben.',
  titel: 'Tippfehler: Das b ist unsichtbar.',
  none: 'Ohne Attribut: Das b steht unten.',
};

export function SlotAssignPlayground() {
  const [attr, setAttr] = useState<SlotAttr>('title');
  const [measured, setMeasured] = useState('…');
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = host.current;
    if (!box) return;
    defineCard();
    const card = document.createElement(CARD_TAG);
    const name = document.createElement('b');
    name.textContent = 'Laufschuh';
    if (attr !== 'none') name.slot = attr;
    const price = document.createElement('p');
    price.textContent = '79 €';
    card.append(name, price);
    box.replaceChildren(card);
    const slot = name.assignedSlot;
    setMeasured(slot ? `<slot${slot.name ? ` name="${slot.name}"` : ''}>` : 'null');
    return () => box.replaceChildren();
  }, [attr]);

  return (
    <div className="tsl-mini">
      <Playground
        title="Welcher Slot?"
        task="Ändere das Attribut am b."
        onReset={() => setAttr('title')}
        controls={
          <Segmented
            label="slot-Attribut"
            value={attr}
            options={[
              { value: 'title', label: 'title' },
              { value: 'titel', label: 'titel' },
              { value: 'none', label: 'keins' },
            ]}
            onChange={setAttr}
          />
        }
        preview={<div ref={host} className="tsl-host" />}
        result={
          <p role="status">
            {SLOT_TEXT[attr]}
            <br />
            <code>assignedSlot</code>: <code>{measured}</code>
          </p>
        }
        code={[
          {
            lang: 'html',
            label: 'HTML der Seite',
            code: `<product-card>\n  <b${attr === 'none' ? '' : ` slot="${attr}"`}>Laufschuh</b>\n  <p>79 €</p>\n</product-card>`,
          },
        ]}
      />
    </div>
  );
}
