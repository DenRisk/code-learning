'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground, type Fact } from '@/components/playground/MiniPlayground';
import { cleanHtml, FORM_CSS, useLiveForm, type El } from './useLiveForm';
import '../../../../styles/demos/formdata.css';

// Vier kleine Demos zur Lektion „FormData und Button-Typen“.
// Die Formulare stehen in einem iframe mit Sandbox und schicken nie etwas ab. Die Lern-Seite baut daraus
// echte FormData-Objekte und zeigt, was darin steht.

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;
const Val = ({ children }: { children: ReactNode }) => <span className="fd-val">{children}</span>;

/** Werte so anzeigen, wie die Konsole sie zeigt */
const q = (s: string) => JSON.stringify(s);
const showValue = (v: FormDataEntryValue) => (typeof v === 'string' ? q(v) : `File { name: ${q(v.name)}, size: ${v.size} }`);
const showEntries = (fd: FormData): [string, string][] => Array.from(fd.entries()).map(([k, v]) => [k, showValue(v)]);

/** Der erste Submit-Button des Formulars: Ihn klickt der Browser bei Enter */
const firstSubmit = (form: El): El => Array.from(form.elements as ArrayLike<El>).find((e) => e.type === 'submit') ?? null;

/* ---------- 1. Button-Typen ---------- */

type BtnType = 'fehlt' | 'button' | 'reset';
const TYPE_OPTIONS = [
  { value: 'fehlt' as const, label: 'fehlt' },
  { value: 'button' as const, label: 'button' },
  { value: 'reset' as const, label: 'reset' },
];

const TYPE_RESULT: Record<BtnType, ReactNode> = {
  fehlt: 'Ohne type schickt „Abbrechen“ das Formular ab. Weil der Button vorne steht, klickt ihn auch Enter.',
  button: '„Abbrechen“ schickt nichts ab. Enter klickt jetzt „Speichern“.',
  reset: '„Abbrechen“ setzt den Namen auf „Mia“ zurück. Enter klickt „Speichern“.',
};

interface LastClick {
  label: string;
  type: string;
  viaEnter: boolean;
}

function clickText({ label, type, viaEnter }: LastClick): string {
  if (viaEnter) return `Enter hat „${label}“ geklickt. Das Formular würde abgeschickt.`;
  if (type === 'submit') return `Klick auf „${label}“: Das Formular würde abgeschickt.`;
  if (type === 'reset') return `Klick auf „${label}“: Im Feld steht wieder der Startwert.`;
  return `Klick auf „${label}“: Es passiert nichts, solange kein JavaScript reagiert.`;
}

export function ButtonTypeDemo() {
  const [type, setType] = useState<BtnType>('fehlt');
  const [last, setLast] = useState<LastClick | null>(null);
  const [m, setM] = useState<{ type: string; enter: string } | null>(null);
  const html = `<form>
  <label>Name
    <input name="name" data-keep="name" value="Mia">
  </label>
  <div class="btns">
    <button${type === 'fehlt' ? '' : ` type="${type}"`}>Abbrechen</button>
    <button>Speichern</button>
  </div>
</form>`;

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const btn = doc.querySelector('button');
      if (btn) setM({ type: btn.type, enter: firstSubmit(btn.form)?.textContent ?? '' });
    },
    onButton: (btn, viaEnter) => setLast({ label: btn.textContent, type: btn.type, viaEnter }),
  });

  return (
    <MiniPlayground
      title="Abbrechen oder abschicken?"
      task="Ändere den Namen in der Vorschau und klick „Abbrechen“. Drück auch Enter im Feld."
      onReset={() => {
        setType('fehlt');
        setLast(null);
        resetForm();
      }}
      controls={
        <Segmented
          label="type von „Abbrechen“"
          value={type}
          options={TYPE_OPTIONS}
          onChange={(v) => {
            setType(v);
            setLast(null);
          }}
        />
      }
      result={last ? clickText(last) : TYPE_RESULT[type]}
      details={[
        { label: 'HTML', content: <MiniCode lang="html" code={cleanHtml(html)} /> },
        {
          label: 'Nichts gesendet?',
          content: (
            <p>
              Das Formular steht in einem iframe mit <C>sandbox</C>, aber ohne <C>allow-forms</C>. Der Browser bricht das
              Absenden dort sofort ab, noch vor der Prüfung und dem <C>submit</C>-Event. Ein Reset läuft ganz normal.
            </p>
          ),
        },
      ]}
    >
      <LivePreview key={frameKey} title="Vorschau: Mias Profil" html={html} css={FORM_CSS} minHeight={104} onRender={onRender} />
      <Facts
        items={[
          { label: <C>button.type</C>, value: m ? <Val>{q(m.type)}</Val> : '…' },
          { label: 'Enter klickt', value: m ? `„${m.enter}“` : '…' },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. Der Submitter als zweites Argument ---------- */

type SubmitterId = 'null' | 'bestellen' | 'entwurf' | 'vorschau' | 'extern';
const SUBMITTERS = [
  { value: 'null' as const, label: 'null (kein Button)' },
  { value: 'bestellen' as const, label: '„Bestellen“' },
  { value: 'entwurf' as const, label: '„Entwurf“' },
  { value: 'vorschau' as const, label: '„Vorschau“ (type="button")' },
  { value: 'extern' as const, label: '„Extern“ (außerhalb von <form>)' },
];

const SUBMITTER_RESULT: Record<SubmitterId, ReactNode> = {
  null: 'Ohne Button fehlt die Aktion. Der Server weiß nicht, was gemeint war.',
  bestellen: (
    <>
      <C>aktion=bestellen</C> ist dabei. Die anderen Buttons fehlen, denn nur der Submitter kommt mit.
    </>
  ),
  entwurf: (
    <>
      Gleicher Name, anderer Wert. So unterscheidet der Server die beiden Aktionen.
    </>
  ),
  vorschau: (
    <>
      Fehler: <C>type=&quot;button&quot;</C> ist kein Submit-Button.
    </>
  ),
  extern: 'Fehler: Der Button steht außerhalb des Rahmens. Er gehört nicht zum Formular.',
};

const ORDER_HTML = `<form>
  <label>Name
    <input name="name" value="Anna">
  </label>
  <div class="btns">
    <button id="bestellen"
      name="aktion" value="bestellen">Bestellen</button>
    <button id="entwurf"
      name="aktion" value="entwurf">Entwurf</button>
    <button id="vorschau" type="button"
      name="aktion" value="vorschau">Vorschau</button>
  </div>
</form>
<button id="extern"
  name="aktion" value="extern">Extern</button>`;

export function SubmitterArgumentDemo() {
  const [submitter, setSubmitter] = useState<SubmitterId>('null');
  const [m, setM] = useState<{ entries: [string, string][] } | { error: string; message: string } | null>(null);

  const { onRender, measure, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form: El = doc.querySelector('form');
      if (!form) return;
      try {
        const btn: El = submitter === 'null' ? null : doc.getElementById(submitter);
        setM({ entries: showEntries(new FormData(form, btn)) });
      } catch (e) {
        const err = e as { name?: string; message?: string };
        setM({ error: String(err.name), message: String(err.message) });
      }
    },
    onButton: (btn) => setSubmitter(btn.id as SubmitterId),
  });

  // Der Submitter ändert das HTML nicht. Deshalb neu messen.
  useEffect(() => measure(), [submitter, measure]);

  const items: Fact[] = !m
    ? [{ label: 'Einträge', value: '…' }]
    : 'error' in m
      ? [{ label: 'Kein FormData', value: m.error, tone: 'bad' }]
      : m.entries.map(([k, v]) => ({ label: <C>{k}</C>, value: <Val>{v}</Val> }));

  return (
    <MiniPlayground
      title="Welcher Button steht in den Daten?"
      task={
        <>
          Wähle das zweite Argument von <C>new FormData(form, …)</C>, oder klick einen Button in der Vorschau.
        </>
      }
      onReset={() => {
        setSubmitter('null');
        resetForm();
      }}
      controls={<Select label="Zweites Argument" value={submitter} options={SUBMITTERS} onChange={setSubmitter} />}
      result={SUBMITTER_RESULT[submitter]}
      details={[
        { label: 'HTML', content: <MiniCode lang="html" code={ORDER_HTML} /> },
        ...(m && 'error' in m
          ? [
              {
                label: 'Fehlermeldung',
                content: (
                  <p>
                    <Val>{m.message}</Val>
                    <br />
                    Der Wortlaut kommt aus deinem Browser. Denselben Fehler wirft <C>form.requestSubmit(btn)</C>.
                  </p>
                ),
              },
            ]
          : []),
      ]}
    >
      <LivePreview
        key={frameKey}
        title="Vorschau: Bestellformular mit drei Buttons, ein vierter steht außerhalb"
        html={ORDER_HTML}
        css={`${FORM_CSS}
form { margin-bottom: 8px; padding: 8px; border: 2px dashed #c21366; border-radius: 8px; }
.btns { gap: 6px; }
button { padding: 5px 8px; font-size: 15px; }`}
        minHeight={166}
        onRender={onRender}
      />
      <Facts items={items} />
    </MiniPlayground>
  );
}

/* ---------- 3. Welche Felder fehlen? ---------- */

export function MissingFieldDemo() {
  const [noName, setNoName] = useState(false);
  const [locked, setLocked] = useState(false);
  const [entries, setEntries] = useState<[string, string][] | null>(null);
  const html = `<form>
  <label>Notiz
    <input ${noName ? 'id' : 'name'}="notiz" data-keep="notiz" value="Bitte klingeln">
  </label>
  <fieldset${locked ? ' disabled' : ''}>
    <legend>Extras</legend>
    <label><input type="checkbox" data-keep="k"
      name="extra" value="kaese" checked> Käse</label>
    <label><input type="checkbox" data-keep="o"
      name="extra" value="oliven" checked> Oliven</label>
  </fieldset>
  <label>Anhang
    <input type="file" name="anhang">
  </label>
</form>`;

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form = doc.querySelector('form');
      if (form) setEntries(showEntries(new FormData(form)));
    },
  });

  return (
    <MiniPlayground
      title="Was steht in der Liste?"
      task="Sag vorher, welche Zeilen verschwinden. Du kannst auch Haken wegnehmen."
      onReset={() => {
        setNoName(false);
        setLocked(false);
        resetForm();
      }}
      controls={
        <>
          <Toggle label="Notiz: id statt name" checked={noName} onChange={setNoName} />
          <Toggle label="Extras: fieldset disabled" checked={locked} onChange={setLocked} />
        </>
      }
      result={
        noName && locked
          ? 'Übrig bleibt nur das Datei-Feld. Es kommt auch ohne Datei mit, als leeres File.'
          : noName
            ? 'Die Notiz ist noch ausfüllbar, aber ohne name fehlt sie in der Liste.'
            : locked
              ? 'Ein gesperrtes fieldset sperrt alle Felder darin. Beide Extras fehlen.'
              : 'Jedes angehakte Extra ist ein eigener Eintrag. Das leere Datei-Feld kommt auch mit.'
      }
      details={[{ label: 'HTML', content: <MiniCode lang="html" code={cleanHtml(html)} /> }]}
    >
      <LivePreview
        key={frameKey}
        title="Vorschau: Bestellformular mit Notiz, Extras und Anhang"
        html={html}
        css={`${FORM_CSS}
form { gap: 6px; }
fieldset { display: flex; gap: 4px 16px; margin: 0; padding: 2px 10px 6px; border: 1px solid #8a7895; border-radius: 6px; }
fieldset:disabled { color: #5f5f5f; background: #eee; }
input[type=file] { flex: 1 1 150px; min-width: 0; font-size: 14px; }`}
        minHeight={156}
        onRender={onRender}
      />
      {entries && entries.length === 0 ? (
        <Facts items={[{ label: 'Einträge', value: 'keine' }]} />
      ) : (
        <Facts items={entries ? entries.map(([k, v]) => ({ label: <C>{k}</C>, value: <Val>{v}</Val> })) : [{ label: 'Einträge', value: '…' }]} />
      )}
    </MiniPlayground>
  );
}

/* ---------- 4. Liste oder Objekt ---------- */

const EXTRAS_HTML = `<form>
  <label><input type="checkbox"
    name="extra" value="kaese" checked> Käse</label>
  <label><input type="checkbox"
    name="extra" value="oliven" checked> Oliven</label>
  <label><input type="checkbox"
    name="extra" value="chili"> Chili</label>
</form>`;

export function FromEntriesDemo() {
  const [m, setM] = useState<{ all: string[]; get: string | null; obj: string | undefined; url: string } | null>(null);

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form = doc.querySelector('form');
      if (!form) return;
      const fd = new FormData(form);
      setM({
        all: fd.getAll('extra').map(String),
        get: fd.get('extra') as string | null,
        obj: (Object.fromEntries(fd) as Record<string, string>).extra,
        // TypeScript kennt FormData hier nicht, der Browser schon
        url: new URLSearchParams(fd as unknown as string[][]).toString(),
      });
    },
  });

  const n = m?.all.length ?? 2;
  return (
    <MiniPlayground
      title="Wie viele Extras bleiben übrig?"
      task="Hak in der Vorschau verschiedene Extras an und vergleich die Zeilen darunter."
      onReset={resetForm}
      result={
        n > 1 ? (
          <>
            {n} Haken, aber im Objekt steht nur der letzte Wert. <C>getAll</C> und die URL behalten alle.
          </>
        ) : n === 1 ? (
          'Mit einem Haken stimmt alles überein. Der Fehler fällt so nicht auf.'
        ) : (
          <>
            Ohne Haken gibt es keinen Eintrag. <C>getAll</C> liefert trotzdem ein Array.
          </>
        )
      }
      details={[{ label: 'HTML', content: <MiniCode lang="html" code={EXTRAS_HTML} /> }]}
    >
      <LivePreview
        key={frameKey}
        title="Vorschau: drei Checkboxen für Extras"
        html={EXTRAS_HTML}
        css={`${FORM_CSS}
form { display: flex; flex-wrap: wrap; gap: 8px 20px; }`}
        minHeight={48}
        onRender={onRender}
      />
      <Facts
        items={[
          { label: <C>fd.getAll(&apos;extra&apos;)</C>, value: <Val>{m ? JSON.stringify(m.all).replace(/,/g, ', ') : '…'}</Val> },
          { label: <C>fd.get(&apos;extra&apos;)</C>, value: <Val>{m ? (m.get === null ? 'null' : q(m.get)) : '…'}</Val> },
          {
            label: <C>Object.fromEntries(fd).extra</C>,
            value: <Val>{m ? (m.obj === undefined ? 'undefined' : q(m.obj)) : '…'}</Val>,
            tone: n > 1 ? 'bad' : undefined,
          },
          { label: 'als URL', value: <Val>{m ? m.url || '(leer)' : '…'}</Val> },
        ]}
      />
    </MiniPlayground>
  );
}
