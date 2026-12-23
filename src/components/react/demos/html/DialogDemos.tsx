'use client';

import { useCallback, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { canFocus, commandFallback, describeFocus, DIALOG_BASE_CSS, keepOuterFocus, watchOpen, type El } from './dialogFrame';
import '../../../../styles/demos/dialog.css';

// Vier kleine Demos zur Lektion „dialog“. Alle Dialoge sind echt und liegen im iframe der Vorschau.
// Dort läuft kein Skript: Die Lern-Seite ruft showModal() usw. von außen auf und liest danach echte Werte.
// Ein Modal sperrt nur das Dokument im iframe. Regler und Zurücksetzen bleiben also immer bedienbar.
// method="dialog" fehlt, weil die Sandbox das Absenden von Formularen verbietet.

const dialogOf = (doc: Document | null): El => doc?.getElementById('d') ?? null;

/* ---------- 1. Drei Wege, einen Dialog zu zeigen ---------- */

type OpenMode = 'modal' | 'show' | 'attr';
const OPEN_OPTIONS = [
  { value: 'modal' as const, label: 'showModal()' },
  { value: 'show' as const, label: 'show()' },
  { value: 'attr' as const, label: 'open' },
];

const OPEN_HTML = `<button type="button" id="back">Zurück</button>
<p>Rechnung.pdf</p>

<dialog id="d" aria-labelledby="t">
  <p id="t">Wirklich löschen?</p>
  <button type="button" commandfor="d"
    command="close">Abbrechen</button>
</dialog>`;

const OPEN_JS: Record<OpenMode, string> = {
  modal: 'dialog.showModal();',
  show: 'dialog.show();',
  attr: "// nicht empfohlen\ndialog.setAttribute('open', '');",
};

const OPEN_RESULT: Record<OpenMode, ReactNode> = {
  modal: 'Ein echtes Modal: „Zurück“ ist gesperrt, bis du den Dialog schließt.',
  show: 'Kein Modal: „Zurück“ bleibt bedienbar, und Esc tut nichts.',
  attr: 'Der Dialog ist nur zu sehen. Fokus, Sperre und Esc fehlen.',
};

interface OpenMeasure {
  locked: boolean;
  focusIn: boolean;
  esc: boolean;
}

export function DialogOpenDemo() {
  const [mode, setMode] = useState<OpenMode>('modal');
  const [open, setOpen] = useState(false);
  const [m, setM] = useState<OpenMeasure | null>(null);
  const docRef = useRef<Document | null>(null);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    commandFallback(doc);
    watchOpen(dialogOf(doc), (d) => setOpen(d.open));
  }, []);

  const close = () => keepOuterFocus(() => dialogOf(docRef.current)?.close());

  const toggle = () => {
    const doc = docRef.current;
    const d = dialogOf(doc);
    if (!doc || !d) return;
    if (d.open) return close();
    if (mode === 'modal') d.showModal();
    else if (mode === 'show') d.show();
    else d.setAttribute('open', '');
    const focusIn = d.contains(doc.activeElement);
    const locked = !canFocus(doc, doc.getElementById('back'));
    // closedBy liefert den geltenden Wert. Ältere Browser kennen es nicht, dort entscheidet :modal.
    setM({ focusIn, locked, esc: typeof d.closedBy === 'string' ? d.closedBy !== 'none' : d.matches(':modal') });
  };

  const choose = (v: OpenMode) => {
    close();
    setMode(v);
    setM(null);
  };

  const fact = (label: string, v?: boolean) => ({ label, value: v === undefined ? '–' : v ? 'ja' : 'nein', tone: v === undefined ? undefined : v ? ('good' as const) : ('bad' as const) });

  return (
    <MiniPlayground
      title="Drei Wege, ein Dialog"
      task="Öffne den Dialog und tipp auf „Zurück“. Bekommt der Button einen rosa Rahmen?"
      onReset={() => choose('modal')}
      controls={
        <>
          <Segmented label="Öffnen mit" value={mode} options={OPEN_OPTIONS} onChange={choose} />
          <button type="button" className="dlg-btn" onClick={toggle}>
            {open ? 'Dialog schließen' : 'Dialog öffnen'}
          </button>
        </>
      }
      result={m ? OPEN_RESULT[mode] : 'Der Dialog ist noch zu.'}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="text" label="JavaScript" code={OPEN_JS[mode]} />
              <MiniCode lang="html" code={OPEN_HTML} />
            </>
          ),
        },
        {
          label: 'So wird gemessen',
          content: (
            <p>
              Nach dem Öffnen ruft die Demo <code>focus()</code> auf „Zurück“ auf. Klappt das nicht, ist der Button gesperrt. Ob Esc schließt,
              sagt <code>dialog.closedBy</code>. Der Dialog sperrt nur die Vorschau, nicht diese Seite.
            </p>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Seite mit Dialog" html={OPEN_HTML} css={DIALOG_BASE_CSS} minHeight={160} onRender={onRender} />
      <Facts items={[fact('„Zurück“ ist gesperrt', m?.locked), fact('Fokus springt in den Dialog', m?.focusIn), fact('Esc schließt', m?.esc)]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Fokus ---------- */

type AutoFocus = 'none' | 'input' | 'dialog';
const FOCUS_OPTIONS = [
  { value: 'none' as const, label: 'nirgends' },
  { value: 'input' as const, label: 'am Feld' },
  { value: 'dialog' as const, label: 'am dialog' },
];

const FOCUS_RESULT: Record<AutoFocus, ReactNode> = {
  none: 'Der Browser nimmt das erste Element, das man mit Tab erreicht. Das ist der ×-Button.',
  input: 'Der Fokus landet im Feld. Du kannst sofort tippen.',
  dialog: 'Der Dialog selbst ist nicht fokussierbar. Der Browser sucht deshalb in ihm weiter.',
};

const focusHtml = (f: AutoFocus) => `<button type="button" commandfor="d"
  command="show-modal">Profil</button>

<dialog id="d" aria-label="Profil"${f === 'dialog' ? ' autofocus' : ''}>
  <p><button type="button" commandfor="d"
    command="close"
    aria-label="Schließen">×</button></p>
  <label for="name">Name</label>
  <input id="name" size="12"${f === 'input' ? ' autofocus' : ''}>
</dialog>`;

export function DialogFocusDemo() {
  const [auto, setAuto] = useState<AutoFocus>('none');
  const [opened, setOpened] = useState<string | null>(null);
  const [closed, setClosed] = useState<string | null>(null);
  const docRef = useRef<Document | null>(null);
  const html = focusHtml(auto);

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    commandFallback(doc);
    watchOpen(dialogOf(doc), (d) => {
      const where = describeFocus(doc.activeElement);
      if (d.open) {
        setOpened(where);
        setClosed(null);
      } else setClosed(where);
    });
  }, []);

  const choose = (v: AutoFocus) => {
    keepOuterFocus(() => dialogOf(docRef.current)?.close());
    setAuto(v);
    setOpened(null);
    setClosed(null);
  };

  return (
    <MiniPlayground
      title="Wo landet der Fokus?"
      task="Tipp in der Vorschau auf „Profil“ und schließ den Dialog wieder. Der rosa Rahmen zeigt den Fokus."
      onReset={() => choose('none')}
      controls={<Segmented label="autofocus steht" value={auto} options={FOCUS_OPTIONS} onChange={choose} />}
      result={opened ? FOCUS_RESULT[auto] : 'Der Dialog ist noch zu. Sag vorher, wo der Fokus landet.'}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={html} /> }]}
    >
      <LivePreview title="Vorschau: Button Profil mit Dialog" html={html} css={DIALOG_BASE_CSS} minHeight={190} onRender={onRender} />
      <Facts
        items={[
          { label: 'Fokus nach dem Öffnen', value: opened ?? '–' },
          { label: 'Fokus nach dem Schließen', value: closed ?? '–' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. returnValue ---------- */

const RETURN_HTML = `<p>Profil von Anna</p>

<dialog id="d" aria-labelledby="t">
  <p id="t">Name ändern?</p>
  <button type="button" commandfor="d"
    command="close">Abbrechen</button>
  <button type="button" commandfor="d"
    command="close"
    value="speichern">Speichern</button>
</dialog>`;

export function DialogReturnValueDemo() {
  const [clear, setClear] = useState(false);
  const [last, setLast] = useState<{ how: string; value: string; before: string } | null>(null);
  const docRef = useRef<Document | null>(null);
  const how = useRef('Esc');
  /** returnValue direkt vor dem Öffnen */
  const before = useRef('');
  const hooked = useRef(new WeakSet<Document>());

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    if (!hooked.current.has(doc)) {
      hooked.current.add(doc);
      doc.addEventListener(
        'click',
        (e) => {
          const btn: El = (e.target as El)?.closest?.('button');
          if (btn) how.current = `„${btn.textContent.trim()}“`;
        },
        true,
      );
      commandFallback(doc);
    }
    watchOpen(dialogOf(doc), (d) => {
      if (d.open) how.current = 'Esc';
      // returnValue setzt der Browser erst nach dem Entfernen von open. Der Observer läuft danach.
      else setLast({ how: how.current, value: d.returnValue, before: before.current });
    });
  }, []);

  const openDialog = () => {
    const d = dialogOf(docRef.current);
    if (!d || d.open) return;
    if (clear) d.returnValue = '';
    before.current = d.returnValue;
    d.showModal();
  };

  const reset = () => {
    const d = dialogOf(docRef.current);
    keepOuterFocus(() => d?.close());
    if (d) d.returnValue = '';
    setClear(false);
    // Das Schließen meldet der Observer erst gleich danach
    window.setTimeout(() => setLast(null), 0);
  };

  const saved = last?.how === '„Speichern“';
  return (
    <MiniPlayground
      title="Der alte Wert bleibt stehen"
      task="Öffne den Dialog und tipp auf „Speichern“. Öffne ihn noch einmal und brich ab."
      onReset={reset}
      controls={
        <>
          <Toggle label="returnValue vor dem Öffnen leeren" checked={clear} onChange={setClear} />
          <button type="button" className="dlg-btn" onClick={openDialog}>
            Dialog öffnen
          </button>
        </>
      }
      result={
        !last
          ? 'Noch nichts geschlossen. Am Anfang ist returnValue leer.'
          : saved
            ? 'Der value des Buttons steht jetzt in returnValue. Öffne den Dialog noch einmal und brich ab.'
            : last.value
              ? 'Die Falle: Du hast abgebrochen, aber der Wert vom letzten Mal steht noch da.'
              : last.before
                ? 'Dein Browser hat den alten Wert bei Esc geleert. Nicht jeder tut das. Leere ihn deshalb selbst.'
                : 'Beim Abbrechen kommt kein Wert mit. Es ist auch kein alter übrig, also bleibt returnValue leer.'
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="text" label="JavaScript" code={`${clear ? "dialog.returnValue = '';\n" : ''}dialog.showModal();`} />
              <MiniCode lang="html" code={RETURN_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Dialog mit Abbrechen und Speichern" html={RETURN_HTML} css={DIALOG_BASE_CSS} minHeight={160} onRender={onRender} />
      <Facts
        items={[
          { label: 'Zuletzt geschlossen mit', value: last?.how ?? '–' },
          { label: 'dialog.returnValue', value: `"${last?.value ?? ''}"`, tone: last && !saved && last.value ? 'bad' : undefined },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 4. cancel abfangen ---------- */

const CANCEL_HTML = `<p>Nachricht an Ben</p>

<dialog id="d" aria-labelledby="t">
  <p id="t">Ungespeicherter Text</p>
  <button type="button" commandfor="d"
    command="request-close">×</button>
  <button type="button" commandfor="d"
    command="close">Verwerfen</button>
</dialog>`;

interface Attempt {
  how: 'Esc' | 'requestClose()' | 'close()';
  /** null: Es kam kein cancel-Event */
  cancelable: boolean | null;
  open: boolean;
}

function cancelResult(block: boolean, a: Attempt | undefined): ReactNode {
  if (!a) return 'Noch kein Versuch. Mit „Verwerfen“ kommst du immer hinaus.';
  if (a.how === 'close()') return 'close() schließt sofort. Ein cancel-Event gibt es dabei nicht.';
  if (!block) return 'Erst kommt cancel, dann schließt der Dialog. Schalte das Abfangen ein.';
  if (a.how === 'requestClose()') return a.open ? 'Abgefangen. Bei requestClose() klappt das jedes Mal.' : 'Der Dialog ist zu.';
  return a.open
    ? 'Abgefangen. Drück jetzt noch einmal Esc, ohne vorher zu klicken.'
    : 'Dieses cancel ließ sich nicht abbrechen. Der Dialog schließt trotzdem.';
}

export function DialogCancelDemo() {
  const [block, setBlock] = useState(true);
  const [log, setLog] = useState<Attempt[]>([]);
  const docRef = useRef<Document | null>(null);
  const blockRef = useRef(block);
  blockRef.current = block;
  const hooked = useRef(new WeakSet<Document>());

  const onRender = useCallback((doc: Document) => {
    docRef.current = doc;
    if (hooked.current.has(doc)) return;
    hooked.current.add(doc);
    const add = (a: Omit<Attempt, 'open'>) =>
      // Kurz warten: Erst dann steht fest, ob der Dialog offen geblieben ist
      window.setTimeout(() => setLog((l) => [{ ...a, open: Boolean(dialogOf(doc)?.open) }, ...l].slice(0, 3)), 30);
    let how: Attempt['how'] = 'Esc';
    doc.addEventListener(
      'click',
      (e) => {
        const cmd = (e.target as El)?.closest?.('button')?.getAttribute('command');
        if (cmd === 'close') add({ how: 'close()', cancelable: null });
        if (cmd !== 'request-close') return;
        how = 'requestClose()';
        window.setTimeout(() => (how = 'Esc'), 20);
      },
      true,
    );
    doc.addEventListener(
      'cancel',
      (e) => {
        const cancelable = e.cancelable;
        if (blockRef.current) e.preventDefault();
        add({ how, cancelable });
      },
      true,
    );
    commandFallback(doc);
  }, []);

  const reset = () => {
    keepOuterFocus(() => dialogOf(docRef.current)?.close());
    setBlock(true);
    setLog([]);
  };

  return (
    <MiniPlayground
      title="Wer lässt sich aufhalten?"
      task="Öffne den Dialog. Versuch, ihn mit × und mit „Verwerfen“ zu schließen. Am Rechner auch mit zweimal Esc."
      onReset={reset}
      controls={
        <>
          <Toggle label="cancel abfangen" hint="preventDefault() im cancel-Handler" checked={block} onChange={setBlock} />
          <button
            type="button"
            className="dlg-btn"
            onClick={() => {
              const d = dialogOf(docRef.current);
              if (d && !d.open) d.showModal();
            }}
          >
            Dialog öffnen
          </button>
        </>
      }
      result={cancelResult(block, log[0])}
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode
                lang="text"
                label="JavaScript"
                code={block ? "dialog.addEventListener(\n  'cancel',\n  (event) => event.preventDefault()\n);" : '// cancel wird nicht abgefangen'}
              />
              <MiniCode lang="html" code={CANCEL_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: Dialog mit ungespeichertem Text" html={CANCEL_HTML} css={DIALOG_BASE_CSS} minHeight={160} onRender={onRender} />
      <ol className="dlg-log" aria-label="Letzte Versuche, der neueste zuerst">
        {log.length === 0 && <li>Die letzten drei Versuche erscheinen in dieser Liste.</li>}
        {log.map((a, i) => (
          <li key={i}>
            <code>{a.how}</code> → {a.cancelable === null ? 'kein cancel' : a.cancelable ? 'cancel, abbrechbar' : 'cancel, nicht abbrechbar'} →{' '}
            <strong>{a.open ? 'offen' : 'zu'}</strong>
          </li>
        ))}
      </ol>
    </MiniPlayground>
  );
}
