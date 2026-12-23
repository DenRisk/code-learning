'use client';

import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-contenteditable.css';

/*
 * Zwei kleine Playgrounds für html/contenteditable, beide mit einem echten bearbeitbaren Feld.
 * 1. Was Enter baut: zeigt die Knoten, die der Browser ins Feld schreibt.
 * 2. Der Cursor springt: ein Handler schreibt den Text beim Tippen oder erst beim Verlassen neu.
 * Sicherheit: Was getippt wird, bleibt im Feld. Außerhalb erscheinen nur Text und Tag-Namen, nie HTML.
 * Einfügen und Ziehen sind abgeschaltet, damit kein fremdes HTML ins Feld kommt.
 */

const blockEvent = (event: { preventDefault: () => void }) => event.preventDefault();

/* ------------------------------------------------------------------------------------------ */
/* 1. Welche Knoten entstehen beim Tippen?                                                    */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'true' | 'plaintext-only';

const START = 'Milch';
const MAX_LINES = 4;
const MAX_CHARS = 32;

const cut = (s: string) => (s.length > MAX_CHARS ? `${s.slice(0, MAX_CHARS - 1)}…` : s);

/** Beschreibt einen Knoten als Text: Tag-Namen ohne Attribute, Sonderzeichen sichtbar */
function describe(node: Node): string {
  if (node instanceof Text) {
    return `"${node.data.replaceAll('\n', '\\n').replaceAll('\u00a0', '&nbsp;')}"`;
  }
  const tag = node.nodeName.toLowerCase();
  if (tag === 'br') return '<br>';
  return `<${tag}>${[...node.childNodes].map(describe).join('')}</${tag}>`;
}

function describeField(field: HTMLElement): string[] {
  const all = [...field.childNodes].map((n) => cut(describe(n)));
  return all.length > MAX_LINES ? [...all.slice(0, MAX_LINES - 1), `… und ${all.length - MAX_LINES + 1} weitere`] : all;
}

function modeText(mode: Mode, elements: number) {
  if (elements === 0) return 'Im Feld steht nur Text, kein Element.';
  const count = elements === 1 ? '1 Element' : `${elements} Elemente`;
  return mode === 'true' ? `${count} dazu, nicht von deinem Code.` : `${count} im Feld.`;
}

export function EditorDomPlayground() {
  const id = useId();
  const [mode, setMode] = useState<Mode>('true');
  const [lines, setLines] = useState<string[]>([`"${START}"`]);
  const [elements, setElements] = useState(0);
  const field = useRef<HTMLDivElement>(null);

  const read = useCallback(() => {
    if (!field.current) return;
    setLines(describeField(field.current));
    setElements(field.current.querySelectorAll('*').length);
  }, []);

  const fill = useCallback(() => {
    if (field.current) field.current.textContent = START;
    read();
  }, [read]);

  useEffect(fill, [fill, mode]);

  return (
    <div className="cted-mini">
      <Playground
        title="Was Enter baut"
        task="Drück am Ende Enter und tipp weiter."
        onReset={() => {
          setMode('true');
          fill();
        }}
        controls={
          <Segmented
            label="contenteditable"
            value={mode}
            options={[
              { value: 'true', label: 'true' },
              { value: 'plaintext-only', label: 'plaintext-only' },
            ]}
            onChange={setMode}
          />
        }
        preview={
          <div className="cted-stage">
            <p id={`${id}-l`} className="cted-label">
              Einkaufsliste
            </p>
            <div
              ref={field}
              className="cted-field cted-field-tall"
              contentEditable={mode}
              suppressContentEditableWarning
              role="textbox"
              aria-multiline="true"
              aria-labelledby={`${id}-l`}
              spellCheck={false}
              onInput={read}
              onPaste={blockEvent}
              onDrop={blockEvent}
            />
            <p className="cted-label">Knoten im Feld</p>
            <pre className="cted-nodes">{lines.join('\n') || '(leer)'}</pre>
          </div>
        }
        result={<p role="status">{modeText(mode, elements)}</p>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wer beim Tippen in das Feld schreibt, verliert den Cursor                               */
/* ------------------------------------------------------------------------------------------ */

type When = 'input' | 'blur';

/** Wie viele Zeichen stehen im Feld vor dem Cursor? */
function caretOffset(field: HTMLElement): number {
  const selection = getSelection();
  if (!selection?.focusNode || !field.contains(selection.focusNode)) return 0;
  const range = document.createRange();
  range.setStart(field, 0);
  range.setEnd(selection.focusNode, selection.focusOffset);
  return range.toString().length;
}

export function CursorJumpPlayground() {
  const id = useId();
  const [when, setWhen] = useState<When>('input');
  const [state, setState] = useState({ caret: 0, length: 0, left: false });
  const field = useRef<HTMLDivElement>(null);

  const restart = (next: When) => {
    if (field.current) field.current.textContent = '';
    setWhen(next);
    setState({ caret: 0, length: 0, left: false });
  };

  const handle = (type: When) => {
    const box = field.current;
    if (!box) return;
    if (type === when) box.textContent = (box.textContent ?? '').toUpperCase();
    setState({ caret: caretOffset(box), length: box.textContent?.length ?? 0, left: type === 'blur' });
  };

  let text = 'Noch nichts getippt.';
  if (state.length > 0) {
    if (when === 'input') text = 'Der Text ist neu, der Cursor steht wieder vorn.';
    else text = state.left ? 'Erst beim Verlassen wird der Text groß.' : 'Der Cursor bleibt, wo er hingehört.';
  }

  return (
    <div className="cted-mini">
      <Playground
        title="Der Cursor springt"
        task="Tipp abc ins Feld."
        onReset={() => restart('input')}
        controls={
          <Segmented
            label="Großschreiben"
            value={when}
            options={[
              { value: 'input', label: 'beim Tippen' },
              { value: 'blur', label: 'beim Verlassen' },
            ]}
            onChange={restart}
          />
        }
        preview={
          <div className="cted-stage">
            <p id={`${id}-l`} className="cted-label">
              Kürzel
            </p>
            <div
              ref={field}
              className="cted-field"
              contentEditable="plaintext-only"
              suppressContentEditableWarning
              role="textbox"
              aria-labelledby={`${id}-l`}
              spellCheck={false}
              autoCapitalize="none"
              onKeyDown={(e) => {
                if (e.key === 'Enter') e.preventDefault();
              }}
              onInput={() => handle('input')}
              onBlur={() => handle('blur')}
              onPaste={blockEvent}
              onDrop={blockEvent}
            />
            <p className="cted-caret">
              Zeichen vor dem Cursor: {state.left ? '–' : state.caret} von {state.length}
            </p>
          </div>
        }
        result={<p role="status">{text}</p>}
        code={[
          {
            lang: 'html',
            label: 'Der Handler',
            code: `box.addEventListener('${when}', () => {\n  const text = box.textContent;\n  box.textContent = text.toUpperCase();\n});`,
          },
        ]}
      />
    </div>
  );
}
