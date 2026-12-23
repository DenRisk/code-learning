'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { entriesOf, useLiveField, type El } from './useLiveField';
import '../../../../styles/demos/labels.css';

// Drei kleine Demos zur Lektion „Labels, fieldset und legend“. label.control, .labels, :disabled, FormData
// und alle Breiten sind live aus der Vorschau gelesen. Abgeschickt wird nie etwas.

const BASE_CSS = `label{font-weight:600}
input,div[contenteditable]{font:inherit}
input:not([type]){box-sizing:border-box;width:100%;padding:3px 8px;border:1px solid #8a7895;border-radius:6px}
input[type]{width:18px;height:18px;margin:0 4px 0 0;vertical-align:-3px;accent-color:#c21366}
:focus{outline:3px solid #c21366;outline-offset:1px}`;

/* ---------- 1. Welches Feld gehört zum Label? ---------- */

type CaseId = 'ort' | 'agb' | 'telefon' | 'notiz';
interface LabelCase {
  option: string;
  html: string;
  task: ReactNode;
  /** Das Label, um das es geht (Position im Dokument) */
  label: number;
  labelName: string;
  fields: { selector: string; name: string }[];
  result: ReactNode;
}

const CASES: Record<CaseId, LabelCase> = {
  ort: {
    option: 'Doppelte id',
    html: `<label for="ort">Ort</label> (Rechnung)
<input id="ort" name="rechnung">
<label for="ort">Ort</label> (Lieferung)
<input id="ort" name="lieferung">`,
    task: 'Klick in der Vorschau auf das untere Wort „Ort“. Wohin springt der Cursor?',
    label: 1,
    labelName: 'Unteres Label „Ort“',
    fields: [
      { selector: '[name=rechnung]', name: 'Rechnung' },
      { selector: '[name=lieferung]', name: 'Lieferung' },
    ],
    result: (
      <>
        Der Browser nimmt das erste Element mit dieser <code>id</code>. Das zweite Feld geht leer aus.
      </>
    ),
  },
  agb: {
    option: 'for zeigt auf ein anderes Feld',
    html: `<label for="agb">
  <input type="checkbox" id="news">
  AGB gelesen
</label>
<p><input type="checkbox" id="agb">id="agb"</p>`,
    task: 'Klick in der Vorschau auf „AGB gelesen“. Welche Box bekommt den Haken?',
    label: 0,
    labelName: 'Label „AGB gelesen“',
    fields: [
      { selector: '#news', name: '#news' },
      { selector: '#agb', name: '#agb' },
    ],
    result: (
      <>
        <code>for</code> gewinnt. <code>#news</code> steckt im Label, gehört aber nicht dazu. Ein Klick direkt auf{' '}
        <code>#news</code> schaltet nur <code>#news</code> um.
      </>
    ),
  },
  telefon: {
    option: 'Zwei Felder im Label',
    html: `<label>
  Telefon
  <input name="vorwahl">
  <input name="nummer">
</label>`,
    task: 'Klick in der Vorschau auf „Telefon“. Welches Feld bekommt den Cursor?',
    label: 0,
    labelName: 'Label „Telefon“',
    fields: [
      { selector: '[name=vorwahl]', name: 'Vorwahl (oben)' },
      { selector: '[name=nummer]', name: 'Nummer (unten)' },
    ],
    result: 'Nur das erste Feld im Label gehört dazu. Das zweite braucht ein eigenes Label.',
  },
  notiz: {
    option: 'for zeigt auf ein div',
    html: `<label for="notiz">Notiz</label>
<div id="notiz" contenteditable>Text</div>`,
    task: 'Klick in der Vorschau auf „Notiz“. Passiert etwas?',
    label: 0,
    labelName: 'Label „Notiz“',
    fields: [{ selector: '#notiz', name: 'Das div' }],
    result: (
      <>
        Ein <code>div</code> kann kein Label haben, auch wenn man hineinschreiben kann. Der Klick tut nichts.
      </>
    ),
  },
};
const CASE_OPTIONS = (Object.keys(CASES) as CaseId[]).map((value) => ({ value, label: CASES[value].option }));

const CASE_CSS = `${BASE_CSS}
p{margin:8px 0 0;font-family:ui-monospace,monospace;font-size:14px}
input+label{display:inline-block;margin-top:8px}
label input:not([type]){display:block;margin-top:4px}
div[contenteditable]{margin-top:4px;padding:3px 8px;border:1px solid #8a7895;border-radius:6px}`;

export function LabelControlDemo() {
  const [id, setId] = useState<CaseId>('ort');
  const c = CASES[id];
  const { measured, update, onRender, docRef } = useLiveField((doc) => {
    const label: El = doc.querySelectorAll('label')[c.label];
    const fields = c.fields.map((f) => ({ name: f.name, el: doc.querySelector(f.selector) as El }));
    if (!label || fields.some((f) => !f.el)) return null;
    return {
      control: fields.find((f) => f.el === label.control)?.name ?? 'null',
      fields: fields.map((f) => ({ name: f.name, count: f.el.labels ? (f.el.labels.length as number) : null })),
    };
  });

  return (
    <MiniPlayground
      title="Welches Feld gehört zum Label?"
      task={c.task}
      onReset={() => {
        setId('ort');
        if (docRef.current) {
          docRef.current.body.innerHTML = CASES.ort.html;
          update();
        }
      }}
      controls={<Select label="Fall" value={id} options={CASE_OPTIONS} onChange={setId} />}
      result={c.result}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={c.html} /> }]}
    >
      <LivePreview title={`Vorschau: ${c.option}`} html={c.html} css={CASE_CSS} minHeight={90} onRender={onRender} />
      <Facts
        items={[
          { label: `${c.labelName}: control`, value: measured?.control ?? '…' },
          ...(measured?.fields ?? []).map((f) => ({
            label: `${f.name}: labels`,
            value: f.count === null ? 'undefined' : f.count === 0 ? '0 (kein Label)' : String(f.count),
            tone: f.count ? ('good' as const) : ('bad' as const),
          })),
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 2. fieldset sperren ---------- */

const FIELDSET_HTML = `<form>
  <fieldset id="club">
    <legend>
      <label><input type="checkbox" id="use" name="use">Clubkarte nutzen</label>
    </legend>
    <label for="nr">Kartennummer</label>
    <input id="nr" name="nr" value="4711">
    <fieldset id="art">
      <legend>
        <label><input type="radio" id="digital" name="art" value="digital" checked>Digitale Karte</label>
      </legend>
    </fieldset>
  </fieldset>
</form>`;
const FIELDSET_CSS = `${BASE_CSS}
form{margin:0}
fieldset{min-width:0;margin:0;padding:4px 12px 10px;border:1px solid #8a7895;border-radius:8px}
fieldset fieldset{margin-top:8px;padding:0 12px 4px;border-style:dashed}
label:has(:disabled){color:#6b6270}`;
const FIELDS = [
  { id: 'use', name: 'Checkbox' },
  { id: 'nr', name: 'Textfeld' },
  { id: 'digital', name: 'Radio' },
];

export function LabelFieldsetDemo() {
  const [locked, setLocked] = useState(true);
  const { measured, update, onRender, docRef } = useLiveField(
    (doc) => {
      const club: El = doc.getElementById('club');
      const use: El = doc.getElementById('use');
      if (!club || !use) return null;
      club.disabled = locked;
      use.checked = !locked;
      const sent = entriesOf(club.form);
      return FIELDS.map((f) => {
        const el: El = doc.getElementById(f.id);
        return {
          name: f.name,
          locked: el.matches(':disabled') as boolean,
          prop: el.disabled as boolean,
          sent: sent.some((e) => e.startsWith(`${el.name}=`)),
        };
      });
    },
    (e) => {
      const t = e.target as El;
      if (e.type === 'change' && t.id === 'use') setLocked(!t.checked);
    },
  );
  useEffect(update, [locked, update]);

  return (
    <MiniPlayground
      title="fieldset sperren"
      task="Setz den Haken bei „Clubkarte nutzen“ in der Vorschau. Er gibt die Gruppe frei."
      onReset={() => {
        setLocked(true);
        if (docRef.current) {
          docRef.current.body.innerHTML = FIELDSET_HTML;
          update();
        }
      }}
      controls={<Toggle label="disabled am äußeren fieldset" checked={locked} onChange={setLocked} />}
      result={
        locked ? (
          <>
            Nur die Checkbox in der ersten <code>legend</code> bleibt frei. Das Radio steht in der <code>legend</code> des
            inneren <code>fieldset</code>, das hilft ihm nicht.
          </>
        ) : (
          'Alle Felder sind bedienbar und werden mitgeschickt.'
        )
      }
      details={[
        {
          label: 'Code',
          content: (
            <MiniCode
              lang="html"
              code={locked ? FIELDSET_HTML.replace('id="club"', 'id="club" disabled') : FIELDSET_HTML.replace('name="use"', 'name="use" checked')}
            />
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: fieldset mit Clubkarte" html={FIELDSET_HTML} css={FIELDSET_CSS} minHeight={150} onRender={onRender} />
      <table className="lb-table">
        <thead>
          <tr>
            <th scope="col">Feld</th>
            <th scope="col">
              <code>:disabled</code>
            </th>
            <th scope="col">
              <code>.disabled</code>
            </th>
            <th scope="col">gesendet</th>
          </tr>
        </thead>
        <tbody>
          {FIELDS.map((f, i) => {
            const m = measured?.[i];
            return (
              <tr key={f.id}>
                <th scope="row">{f.name}</th>
                <td>{m ? m.locked ? <strong>ja</strong> : 'nein' : '…'}</td>
                <td>{m ? String(m.prop) : '…'}</td>
                <td>{m ? m.sent ? 'ja' : m.locked ? <strong>nein</strong> : 'kein Haken' : '…'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </MiniPlayground>
  );
}

/* ---------- 3. Zu breites fieldset ---------- */

const WIDTH_HTML = `<div class="spalte">
  <fieldset>
    <legend>Profil</legend>
    <a>www.annamustermann.example</a>
  </fieldset>
</div>`;

export function LabelWidthDemo() {
  const [zero, setZero] = useState(false);
  const [wrap, setWrap] = useState(false);
  const rules = [zero && 'fieldset {\n  min-inline-size: 0;\n}', wrap && 'a {\n  overflow-wrap: anywhere;\n}'].filter(Boolean).join('\n\n');
  const css = `html{overflow:hidden}
.spalte{width:180px;outline:2px dashed #8a7895;outline-offset:2px}
fieldset{margin:0;padding:4px 10px 10px;border:2px solid #c21366;border-radius:6px}
a{font-family:ui-monospace,monospace;font-size:14px}
${rules}`;

  const { measured, onRender } = useLiveField((doc) => {
    const box: El = doc.querySelector('.spalte');
    const fs: El = doc.querySelector('fieldset');
    if (!box || !fs) return null;
    return { column: box.clientWidth as number, fieldset: fs.offsetWidth as number, content: box.scrollWidth as number };
  });

  const tooWide = !!measured && measured.fieldset > measured.column;
  const sticksOut = !!measured && measured.content > measured.column;
  return (
    <MiniPlayground
      title="Warum ist das fieldset zu breit?"
      task="Der gestrichelte Rahmen ist die schmale Spalte. Bring alles hinein."
      onReset={() => {
        setZero(false);
        setWrap(false);
      }}
      controls={
        <>
          <Toggle label="fieldset { min-inline-size: 0 }" checked={zero} onChange={setZero} />
          <Toggle label="a { overflow-wrap: anywhere }" checked={wrap} onChange={setWrap} />
        </>
      }
      result={
        !measured ? null : tooWide ? (
          <>
            Das <code>fieldset</code> wird nie schmaler als die Adresse, die sich nicht umbrechen lässt.
          </>
        ) : sticksOut ? (
          <>
            Das <code>fieldset</code> passt, aber die Adresse ragt noch heraus.
          </>
        ) : zero ? (
          'Alles passt. Die Mindestbreite ist aufgehoben, und die Adresse darf umbrechen.'
        ) : (
          <>
            Diese Adresse bricht jetzt um. Ein anderer breiter Inhalt, z.B. eine Tabelle, würde das <code>fieldset</code> wieder
            aufdrücken.
          </>
        )
      }
      details={[
        {
          label: 'Code',
          content: (
            <>
              <MiniCode lang="css" code={`/* steht im Browser-Stylesheet */\nfieldset {\n  min-inline-size: min-content;\n}${rules && `\n\n/* deine Regeln */\n${rules}`}`} />
              <MiniCode lang="html" code={WIDTH_HTML} />
            </>
          ),
        },
      ]}
    >
      <LivePreview title="Vorschau: fieldset in einer schmalen Spalte" html={WIDTH_HTML} css={css} minHeight={104} onRender={onRender} />
      <Facts
        items={[
          { label: 'Breite der Spalte', value: measured ? `${measured.column} px` : '…' },
          { label: 'Breite des fieldset', value: measured ? `${measured.fieldset} px` : '…', tone: measured ? (tooWide ? 'bad' : 'good') : undefined },
          { label: 'Ragt etwas heraus?', value: measured ? (sticksOut ? 'ja' : 'nein') : '…', tone: measured ? (sticksOut ? 'bad' : 'good') : undefined },
        ]}
      />
    </MiniPlayground>
  );
}
