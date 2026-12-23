'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { cleanHtml, FORM_CSS, useLiveForm, type El } from './useLiveForm';
import '../../../../styles/demos/form-submit.css';

// Vier kleine Demos zur Lektion „Aufbau und Übermittlung“.
// Die Sandbox bricht jedes Abschicken ab. Die Lern-Seite liest deshalb das echte Formular im iframe aus
// (form.action, formMethod, checkValidity, FormData) und baut daraus selbst, was der Browser senden würde.

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

type Pair = [string, string];

/** Die echte Eintragsliste des Browsers */
function entriesOf(form: El, submitter: El = null): Pair[] {
  let fd: FormData;
  try {
    fd = new FormData(form, submitter);
  } catch {
    // Ältere Browser ohne den Parameter submitter: Button-Eintrag selbst anhängen
    fd = new FormData(form);
    if (submitter?.name) fd.append(submitter.name, submitter.value);
  }
  return Array.from(fd.entries()).map(([k, v]) => [k, typeof v === 'string' ? v : v.name]);
}

const pathOf = (url: URL) => url.pathname + url.search;

function Request({ text, label }: { text: string | null; label: string }) {
  return (
    <div className="fs-req" role="group" aria-label={label}>
      <span className="fs-req-label">{label}</span>
      <pre>{text ?? '…'}</pre>
    </div>
  );
}

const MEASURED = (
  <p>
    Die Vorschau sendet nichts. Die Lern-Seite liest das echte Formular aus und baut den Request daraus nach. Er ist verkürzt.
  </p>
);

/* ---------- 1. GET ersetzt die Query ---------- */

type Method = 'get' | 'post';
const METHODS = [
  { value: 'get' as const, label: 'get' },
  { value: 'post' as const, label: 'post' },
];

export function FormQueryDemo() {
  const [method, setMethod] = useState<Method>('get');
  const [hidden, setHidden] = useState(false);
  const [request, setRequest] = useState<string | null>(null);
  const html = `<form action="/suche${hidden ? '' : '?lang=de'}"
  method="${method}">${hidden ? '\n  <input type="hidden"\n    name="lang" value="de">' : ''}
  <label>Suche
    <input name="q" data-keep="q" value="rote Schuhe">
  </label>
</form>`;

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form: El = doc.querySelector('form');
      if (!form) return;
      const data = new URLSearchParams(entriesOf(form)).toString();
      const url = new URL(form.action);
      // Bei GET ersetzt der Browser die Query der Action, bei POST bleibt sie stehen
      if (form.method === 'get') url.search = data;
      setRequest(form.method === 'get' ? `GET ${pathOf(url)}` : `POST ${pathOf(url)}\n\n${data}`);
    },
  });

  return (
    <MiniPlayground
      title="Wo bleibt lang=de?"
      task={
        <>
          Am Anfang steht <C>/suche?lang=de</C> in der <C>action</C>. Wechsle die Methode und such <C>lang=de</C> im Request.
        </>
      }
      onReset={() => {
        setMethod('get');
        setHidden(false);
        resetForm();
      }}
      controls={
        <>
          <Segmented label="method" value={method} options={METHODS} onChange={setMethod} />
          <Toggle label="lang=de als verstecktes Feld" hint="statt in der action" checked={hidden} onChange={setHidden} />
        </>
      }
      result={
        hidden ? (
          <>
            <C>lang</C> ist jetzt ein Feld wie jedes andere und kommt immer mit.
          </>
        ) : method === 'get' ? (
          <>
            <C>lang=de</C> ist weg. Bei GET ersetzen die Formulardaten die Query aus <C>action</C>.
          </>
        ) : (
          <>
            <C>lang=de</C> bleibt in der URL. Die Formulardaten stehen im Body darunter.
          </>
        )
      }
      details={[
        {
          label: 'HTML',
          content: (
            <>
              <MiniCode lang="html" code={cleanHtml(html)} />
              {MEASURED}
            </>
          ),
        },
      ]}
    >
      <LivePreview key={frameKey} title="Vorschau: Suchformular" html={html} css={FORM_CSS} minHeight={58} onRender={onRender} />
      <Request label="Request" text={request} />
    </MiniPlayground>
  );
}

/* ---------- 2. Welche Felder kommen mit? ---------- */

type FieldState = 'normal' | 'readonly' | 'disabled' | 'noname' | 'outside' | 'linked';
const FIELD_OPTIONS = [
  { value: 'normal' as const, label: 'normales Feld' },
  { value: 'readonly' as const, label: 'readonly' },
  { value: 'disabled' as const, label: 'disabled' },
  { value: 'noname' as const, label: 'ohne name' },
  { value: 'outside' as const, label: 'außerhalb von <form>' },
  { value: 'linked' as const, label: 'außerhalb, mit form="profil"' },
];

const FIELD_RESULT: Record<FieldState, ReactNode> = {
  normal: 'Das Feld hat einen Namen und gehört zum Formular. Es kommt mit.',
  readonly: (
    <>
      Mit <C>readonly</C> lässt sich der Wert nicht ändern. Mitgeschickt wird er trotzdem.
    </>
  ),
  disabled: (
    <>
      Felder mit <C>disabled</C> fehlen immer, auch wenn ein Wert drinsteht.
    </>
  ),
  noname: (
    <>
      Ohne <C>name</C> gibt es keinen Eintrag, egal welcher Wert drinsteht.
    </>
  ),
  outside: 'Das Feld steht außerhalb und gehört zu keinem Formular. Deshalb fehlt es.',
  linked: (
    <>
      Das Feld steht außerhalb, gehört aber über <C>form=&quot;profil&quot;</C> dazu.
    </>
  ),
};

export function FormEntryDemo() {
  const [state, setState] = useState<FieldState>('normal');
  const [m, setM] = useState<{ entries: Pair[]; kunde: string | null; news: string | null } | null>(null);

  const attrs = [
    state === 'noname' ? '' : ' name="kunde"',
    ' data-keep="kunde" value="4711"',
    state === 'readonly' || state === 'disabled' ? ` ${state}` : '',
    state === 'linked' ? '\n    form="profil"' : '',
  ].join('');
  const outside = state === 'outside' || state === 'linked';
  const field = `<label>Kundennr.
    <input${attrs}>
  </label>`;
  const html = `<form id="profil">${outside ? '' : `\n  ${field}`}
  <label>
    <input type="checkbox"
      name="newsletter" data-keep="news">
    Newsletter
  </label>
</form>${outside ? `\n${field.replace(/\n {2}/g, '\n')}` : ''}`;

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form = doc.querySelector('form');
      if (!form) return;
      const entries = entriesOf(form);
      const find = (name: string) => entries.find(([k]) => k === name)?.[1] ?? null;
      setM({ entries, kunde: find('kunde'), news: find('newsletter') });
    },
  });

  const row = (label: string, name: string, v: string | null | undefined) => ({
    label,
    value: v === undefined ? '…' : v === null ? 'fehlt' : <span className="fs-val">{`dabei: ${name}=${v}`}</span>,
    tone: v === undefined ? undefined : v === null ? ('bad' as const) : ('good' as const),
  });

  return (
    <MiniPlayground
      title="Welches Feld kommt mit?"
      task="Ändere das Feld „Kundennr.“. Hak auch „Newsletter“ in der Vorschau an."
      onReset={() => {
        setState('normal');
        resetForm();
      }}
      controls={<Select label="Feld „Kundennr.“" value={state} options={FIELD_OPTIONS} onChange={setState} />}
      result={
        <>
          <p>{FIELD_RESULT[state]}</p>
          <p>
            {m?.news ? (
              <>
                Der Haken sitzt. Ohne <C>value</C> wird <C>on</C> gesendet.
              </>
            ) : (
              'Eine Checkbox ohne Haken fehlt ganz.'
            )}
          </p>
        </>
      }
      details={[{ label: 'HTML', content: <MiniCode lang="html" code={cleanHtml(html)} /> }]}
    >
      <LivePreview
        key={frameKey}
        title="Vorschau: Formular mit Kundennummer und Newsletter"
        html={html}
        css={`${FORM_CSS}
form { padding: 8px; border: 2px dashed #c21366; border-radius: 8px; }
form + label { margin-top: 8px; padding: 0 10px; }`}
        minHeight={150}
        onRender={onRender}
      />
      <Facts items={[row('Kundennr.', 'kunde', m?.kunde), row('Newsletter', 'newsletter', m?.news)]} />
    </MiniPlayground>
  );
}

/* ---------- 3. Drei Formate ---------- */

type Enc = 'application/x-www-form-urlencoded' | 'multipart/form-data' | 'text/plain';
const ENCODINGS = [
  { value: 'application/x-www-form-urlencoded' as const, label: 'application/x-www-form-urlencoded' },
  { value: 'multipart/form-data' as const, label: 'multipart/form-data' },
  { value: 'text/plain' as const, label: 'text/plain' },
];

const ENC_RESULT: Record<Enc, ReactNode> = {
  'application/x-www-form-urlencoded': (
    <>
      Leerzeichen werden zu <C>+</C>. <C>ü</C> und <C>&amp;</C> werden zu Codes mit <C>%</C>.
    </>
  ),
  'multipart/form-data': (
    <>
      Jedes Feld wird ein eigener Teil, der Text bleibt lesbar. <C>BOUNDARY</C> steht für den Trenner, den der Browser selbst erzeugt.
    </>
  ),
  'text/plain': 'Eine Zeile pro Feld, ohne Kodierung. Das taugt nur zum Debuggen.',
};

/** Feldnamen in multipart: Zeilenumbrüche und " werden ersetzt */
const escapeName = (s: string) => s.replace(/\n/g, '%0A').replace(/\r/g, '%0D').replace(/"/g, '%22');

export function FormEncodingDemo() {
  const [enc, setEnc] = useState<Enc>('application/x-www-form-urlencoded');
  const [body, setBody] = useState<string | null>(null);
  const html = `<form action="/suche"
  method="post"
  enctype="${enc}">
  <label>Suche
    <input name="q" data-keep="q" value="Grüne Schuhe &amp; mehr">
  </label>
</form>`;

  const { onRender, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form: El = doc.querySelector('form');
      if (!form) return;
      const entries = entriesOf(form);
      setBody(
        form.enctype === 'multipart/form-data'
          ? `${entries.map(([k, v]) => `--BOUNDARY\nContent-Disposition: form-data; name="${escapeName(k)}"\n\n${v}\n`).join('')}--BOUNDARY--`
          : form.enctype === 'text/plain'
            ? entries.map(([k, v]) => `${k}=${v}`).join('\n')
            : new URLSearchParams(entries).toString(),
      );
    },
  });

  return (
    <MiniPlayground
      title="Ein Text, drei Formate"
      task="Wechsle das Format und vergleich den Body. Du kannst auch den Text ändern."
      onReset={() => {
        setEnc('application/x-www-form-urlencoded');
        resetForm();
      }}
      controls={<Select label="enctype" value={enc} options={ENCODINGS} onChange={setEnc} />}
      result={ENC_RESULT[enc]}
      details={[
        {
          label: 'HTML',
          content: (
            <>
              <MiniCode lang="html" code={cleanHtml(html)} />
              {MEASURED}
            </>
          ),
        },
      ]}
    >
      <LivePreview key={frameKey} title="Vorschau: Suchformular" html={html} css={FORM_CSS} minHeight={58} onRender={onRender} />
      <Request label="Body des Requests" text={body} />
    </MiniPlayground>
  );
}

/* ---------- 4. Klick oder Enter ---------- */

type Trigger = 'suchen' | 'entwurf' | 'enter';
const TRIGGERS = [
  { value: 'suchen' as const, label: 'Suchen' },
  { value: 'entwurf' as const, label: 'Entwurf' },
  { value: 'enter' as const, label: 'Enter' },
];

const BTN_SUCHEN = `<button>Suchen</button>`;
const BTN_ENTWURF = `<button
      formaction="/api/entwurf"
      formmethod="post" formnovalidate
      name="aktion" value="entwurf">Entwurf</button>`;

export function FormSubmitterDemo() {
  const [trigger, setTrigger] = useState<Trigger>('enter');
  const [draftFirst, setDraftFirst] = useState(false);
  const [m, setM] = useState<{ button: string; request: string; check: 'aus' | 'ok' | 'leer' } | null>(null);
  const buttons = draftFirst ? [BTN_ENTWURF, BTN_SUCHEN] : [BTN_SUCHEN, BTN_ENTWURF];
  const html = `<form action="/suche">
  <label>Suche
    <input name="q" data-keep="q"
      value="Schuhe" required>
  </label>
  <div class="btns">
    ${buttons.join('\n    ')}
  </div>
</form>`;

  const { onRender, measure, frameKey, resetForm } = useLiveForm({
    measure: (doc) => {
      const form: El = doc.querySelector('form');
      if (!form) return;
      // Standard-Button: der erste Submit-Button des Formulars
      const first: El = Array.from(form.elements as ArrayLike<El>).find((e) => e.type === 'submit');
      const btn: El = trigger === 'enter' ? first : doc.querySelector(trigger === 'entwurf' ? 'button[name]' : 'button:not([name])');
      if (!btn) return;
      const method = btn.hasAttribute('formmethod') ? btn.formMethod : form.method;
      const url = new URL(btn.hasAttribute('formaction') ? btn.formAction : form.action);
      const data = new URLSearchParams(entriesOf(form, btn)).toString();
      if (method === 'get') url.search = data;
      setM({
        button: btn.textContent,
        request: method === 'get' ? `GET ${pathOf(url)}` : `POST ${pathOf(url)}\n\n${data}`,
        check: btn.formNoValidate || form.noValidate ? 'aus' : form.checkValidity() ? 'ok' : 'leer',
      });
    },
    onButton: (btn, viaEnter) => setTrigger(viaEnter ? 'enter' : btn.name ? 'entwurf' : 'suchen'),
  });

  // Der Auslöser ändert das HTML nicht. Deshalb neu messen.
  useEffect(() => measure(), [trigger, measure]);

  const blocked = m?.check === 'leer';
  return (
    <MiniPlayground
      title="Was macht Enter?"
      task="Wähle den Auslöser, oder klick und drück Enter in der Vorschau. Was ändert sich, wenn „Entwurf“ vorne steht?"
      onReset={() => {
        setTrigger('enter');
        setDraftFirst(false);
        resetForm();
      }}
      controls={
        <>
          <Segmented label="Abgeschickt mit" value={trigger} options={TRIGGERS} onChange={setTrigger} />
          <Toggle label="„Entwurf“ steht zuerst im HTML" checked={draftFirst} onChange={setDraftFirst} />
        </>
      }
      result={
        <>
          {trigger === 'enter' && <>Enter klickt den ersten Submit-Button, also „{m?.button ?? 'Suchen'}“. </>}
          {blocked ? (
            <>Das Pflichtfeld ist leer. Der Browser zeigt eine Meldung und sendet nichts.</>
          ) : m?.check === 'aus' ? (
            <>„Entwurf“ bringt eigene Werte für Ziel und Methode mit und schaltet die Prüfung ab.</>
          ) : (
            <>Für „Suchen“ gelten die Werte des Formulars. Leer mal das Suchfeld.</>
          )}
        </>
      }
      details={[
        {
          label: 'HTML',
          content: (
            <>
              <MiniCode lang="html" code={cleanHtml(html)} />
              {MEASURED}
            </>
          ),
        },
      ]}
    >
      <LivePreview key={frameKey} title="Vorschau: Suchformular mit zwei Buttons" html={html} css={FORM_CSS} minHeight={104} onRender={onRender} />
      <Request label={`Request nach „${m?.button ?? 'Suchen'}“`} text={blocked ? 'keiner' : (m?.request ?? null)} />
    </MiniPlayground>
  );
}
