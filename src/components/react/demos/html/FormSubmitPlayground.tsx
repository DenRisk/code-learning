'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Segmented, Select } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/form-submit.css';

// „Was schickt dieses Formular?“
// Die Vorschau ist ein iframe mit sandbox="allow-same-origin" ohne allow-forms: Der Browser bricht jede
// Übermittlung laut Spezifikation sofort ab (noch vor Validierung und submit-Event). Deshalb berechnet die
// Lern-Seite selbst, was gesendet würde, und zwar mit echten DOM-APIs am Formular im iframe:
// form.action, form.method, form.enctype, button.formMethod/formAction, form.elements,
// form.checkValidity() und new FormData(form, submitter). Kodiert wird mit URLSearchParams
// bzw. nach den Regeln der Spezifikation (text/plain, multipart schematisch).
// Eingaben verlassen den Browser nie: kein fetch, kein Speichern, kein Logging.

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

type Method = 'get' | 'post' | 'dialog';
type ActionKind = 'none' | 'relative' | 'absolute';
type Enc = 'application/x-www-form-urlencoded' | 'multipart/form-data' | 'text/plain';
type Sub = 'suchen' | 'entwurf' | 'enter';

const ACTIONS: Record<ActionKind, string | null> = {
  none: null,
  relative: 'suche?sort=preis',
  absolute: 'https://shop.example/suche',
};

const DEFAULTS = { method: 'get' as Method, action: 'relative' as ActionKind, enc: 'application/x-www-form-urlencoded' as Enc, sub: 'suchen' as Sub };

const HTML = `<form id="profil">
  <label>Suchbegriff <input name="q" value="Grüne Schuhe &amp; mehr" required></label>
  <input type="hidden" name="quelle" value="startseite">
  <label><input type="checkbox" name="newsletter"> Newsletter</label>
  <label>Kundennr. <input name="kunde" value="4711" disabled></label>
  <label>Notiz <input value="ohne name"></label>
  <p class="btns">
    <button>Suchen</button>
    <button name="aktion" value="entwurf" formmethod="post" formaction="/api/entwurf" formnovalidate>Entwurf speichern</button>
  </p>
</form>
<label>PLZ <input name="plz" value="10115" form="profil"></label>
<label>Ort <input name="ort" value="Berlin"></label>`;

const CSS = `form{margin:0 0 12px;padding:28px 12px 10px;border:2px dashed #c21366;border-radius:10px;position:relative}
form::before{content:"form#profil";position:absolute;top:4px;left:10px;font:12px ui-monospace,monospace;color:#8a1048}
label{display:block;margin:0 0 8px}
input:not([type]){font:inherit;width:12em;max-width:100%;padding:3px 6px;border:1px solid #8a7895;border-radius:6px}
input:disabled{background:#eee;color:#6b6b6b}
.btns{display:flex;flex-wrap:wrap;gap:8px;margin:4px 0 0}
button{font:inherit;padding:6px 12px;border:1px solid #5b4a63;border-radius:8px;background:#f6ecf2;cursor:pointer}
button[name]{background:#fff}`;

interface FieldRow {
  key: string;
  tag: string;
  inRequest: boolean;
  reason: ReactNode;
}

interface Analysis {
  formActionMeasured: string;
  docUrl: string;
  submitterLabel: string;
  submitterTag: string;
  submitterIsDefault: boolean;
  method: string;
  methodFrom: 'formmethod' | 'form';
  actionRaw: string;
  actionFrom: 'formaction' | 'form';
  actionUrl: string;
  standIn: boolean;
  enctype: string;
  noValidate: boolean;
  noValidateFrom: string;
  valid: boolean;
  invalidNames: string[];
  entries: [string, string][];
  fdFallback: boolean;
  rows: FieldRow[];
  elementsNames: string[];
  consistent: boolean;
  request: string | null;
  targetUrl: string | null;
  submitterValue: string | null;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Kurzbeschreibung eines Elements aus dem echten DOM */
function describe(el: El): string {
  const tag = String(el.localName);
  const attrs: string[] = [];
  for (const n of ['type', 'name', 'value', 'form', 'formmethod', 'formaction', 'formnovalidate', 'required', 'disabled']) {
    if (!el.hasAttribute(n)) continue;
    const v = el.getAttribute(n);
    attrs.push(v === '' ? n : `${n}="${v}"`);
  }
  const open = `<${tag}${attrs.length ? ' ' + attrs.join(' ') : ''}>`;
  return tag === 'button' ? `${open}${el.textContent}</button>` : open;
}

/** Feldnamen für multipart: LF, CR und " werden laut Spezifikation zu %0A, %0D und %22 */
const escapeName = (s: string) => s.replace(/\n/g, '%0A').replace(/\r/g, '%0D').replace(/"/g, '%22');
/** Werte: einzelne CR oder LF werden zu CRLF (zur Anzeige als Zeilenumbruch) */
const normalizeNewlines = (s: string) => s.replace(/\r\n|\r|\n/g, '\n');

function analyse(doc: Document, sub: Sub, pageUrl: string): Analysis | null {
  const form: El = doc.getElementById('profil');
  if (!form) return null;
  const btnSuchen: El = doc.querySelector('button:not([name])');
  const btnEntwurf: El = doc.querySelector('button[name="aktion"]');
  // Standard-Button für die implizite Übermittlung: erster Submit-Button in Baumreihenfolge, dessen Form Owner das Formular ist
  const defaultButton: El = Array.from(form.elements as ArrayLike<El>).find((e) => e.type === 'submit' && e.form === form) ?? null;
  const submitter: El = sub === 'suchen' ? btnSuchen : sub === 'entwurf' ? btnEntwurf : defaultButton;
  if (!submitter) return null;

  const methodFrom = submitter.hasAttribute('formmethod') ? 'formmethod' : 'form';
  const method = String(methodFrom === 'formmethod' ? submitter.formMethod : form.method);
  const actionFrom = submitter.hasAttribute('formaction') ? 'formaction' : 'form';
  const actionRaw = String((actionFrom === 'formaction' ? submitter.getAttribute('formaction') : form.getAttribute('action')) ?? '');
  const actionMeasured = String(actionFrom === 'formaction' ? submitter.formAction : form.action);
  // Leere Action = URL des Dokuments. Im iframe ist das about:srcdoc, deshalb steht hier die URL der Lernseite.
  const standIn = actionRaw.trim() === '';
  const actionUrl = standIn ? pageUrl : actionMeasured;
  const enctype = String(submitter.hasAttribute('formenctype') ? submitter.formEnctype : form.enctype);

  const noValidate = Boolean(submitter.formNoValidate) || Boolean(form.noValidate);
  const noValidateFrom = submitter.formNoValidate ? 'formnovalidate am Button' : form.noValidate ? 'novalidate am Formular' : '';
  // checkValidity() feuert nur invalid-Events, zeigt aber keine Meldung an
  const valid = Boolean(form.checkValidity());
  const invalidNames = Array.from(form.elements as ArrayLike<El>)
    .filter((e) => e.willValidate && !e.validity.valid)
    .map((e) => String(e.name || '(ohne name)'));

  // Die echte Eintragsliste des Browsers
  let fd: FormData;
  let fdFallback = false;
  try {
    fd = new FormData(form, submitter);
  } catch {
    // Ältere Browser ohne submitter-Parameter: Button-Eintrag selbst anhängen
    fd = new FormData(form);
    fdFallback = true;
    if (submitter.name) fd.append(submitter.name, submitter.value);
  }
  const entries: [string, string][] = Array.from(fd.entries()).map(([k, v]) => [k, typeof v === 'string' ? v : (v as File).name]);

  // Unsere Erklärung, Regel für Regel wie in „constructing the entry list“
  const rows: FieldRow[] = [];
  const all = Array.from(doc.querySelectorAll('input, button, select, textarea')) as El[];
  all.forEach((el, i) => {
    const tag = describe(el);
    const key = `${i}`;
    const outside = !form.contains(el);
    if (el.form !== form) {
      rows.push({ key, tag, inRequest: false, reason: <>Kein Form Owner: Das Feld steht außerhalb von <C>form</C> und hat kein <C>form</C>-Attribut.</> });
      return;
    }
    if (el.matches(':disabled')) {
      rows.push({ key, tag, inRequest: false, reason: <>Gesperrt (<C>disabled</C>). Gesperrte Felder fehlen immer, auch mit Wert.</> });
      return;
    }
    if (el.type === 'submit' && el !== submitter) {
      rows.push({ key, tag, inRequest: false, reason: <>Ein Button, aber nicht der Submitter. Buttons kommen nur mit, wenn sie das Formular abschicken.</> });
      return;
    }
    if ((el.type === 'checkbox' || el.type === 'radio') && !el.checked) {
      rows.push({ key, tag, inRequest: false, reason: <>Checkbox ohne Haken. Nicht angehakte Checkboxen fehlen ganz, es gibt kein <C>newsletter=off</C>.</> });
      return;
    }
    if (!el.name) {
      rows.push({
        key,
        tag,
        inRequest: false,
        reason: el.type === 'submit' ? <>Der Submitter, aber ohne <C>name</C>. Ohne Namen kein Eintrag.</> : <>Kein <C>name</C>. Ohne Namen kein Eintrag, egal welcher Wert drinsteht.</>,
      });
      return;
    }
    const value = el.type === 'checkbox' || el.type === 'radio' ? (el.hasAttribute('value') ? el.value : 'on') : el.value;
    let reason: ReactNode = <>Hat einen Namen und ist dabei: <C>{`${el.name}=${value}`}</C></>;
    if (outside) reason = <>Steht außerhalb, gehört aber über <C>form=&quot;profil&quot;</C> dazu: <C>{`${el.name}=${value}`}</C></>;
    else if (el.type === 'hidden') reason = <>Unsichtbar, wird aber ganz normal mitgeschickt: <C>{`${el.name}=${value}`}</C></>;
    else if (el.type === 'checkbox') reason = <>Angehakt. Ohne <C>value</C>-Attribut ist der Wert <C>on</C>.</>;
    else if (el === submitter) reason = <>Der Submitter mit <C>name</C> und <C>value</C>: <C>{`${el.name}=${value}`}</C></>;
    rows.push({ key, tag, inRequest: true, reason });
  });
  const ours = rows.filter((r) => r.inRequest).length;
  const consistent = ours === entries.length;
  const elementsNames = Array.from(form.elements as ArrayLike<El>).map((e) => String(e.name || `(${e.localName} ohne name)`));

  // Request zusammenbauen
  let request: string | null = null;
  let targetUrl: string | null = null;
  const usp = new URLSearchParams(entries).toString();
  if (method === 'get' || method === 'post') {
    let url: URL;
    try {
      url = new URL(actionUrl);
    } catch {
      return null;
    }
    if (method === 'get') {
      // „mutate action URL“: Die Query der Action wird ersetzt, nicht ergänzt. Fragment bleibt.
      url.search = usp;
      targetUrl = usp === '' ? url.href.replace(/(#|$)/, '?$1') : url.href;
      const u = new URL(targetUrl);
      request = `GET ${u.pathname}${u.search || (usp === '' ? '?' : '')} HTTP/1.1\nHost: ${u.host}`;
    } else {
      targetUrl = url.href.replace(/#.*$/, '');
      const head = `POST ${url.pathname}${url.search} HTTP/1.1\nHost: ${url.host}`;
      if (enctype === 'multipart/form-data') {
        const parts = entries
          .map(([k, v]) => `--BOUNDARY\nContent-Disposition: form-data; name="${escapeName(k)}"\n\n${normalizeNewlines(v)}`)
          .join('\n');
        request = `${head}\nContent-Type: multipart/form-data; boundary=BOUNDARY\n\n${parts}${parts ? '\n' : ''}--BOUNDARY--`;
      } else if (enctype === 'text/plain') {
        const body = entries.map(([k, v]) => `${k}=${v}`).join('\n');
        request = `${head}\nContent-Type: text/plain\n\n${body}`;
      } else {
        request = `${head}\nContent-Type: application/x-www-form-urlencoded\n\n${usp}`;
      }
    }
  }

  return {
    formActionMeasured: String(form.action),
    docUrl: doc.URL,
    submitterLabel: String(submitter.textContent),
    submitterTag: describe(submitter),
    submitterIsDefault: submitter === defaultButton,
    method,
    methodFrom,
    actionRaw,
    actionFrom,
    actionUrl,
    standIn,
    enctype,
    noValidate,
    noValidateFrom,
    valid,
    invalidNames,
    entries,
    fdFallback,
    rows,
    elementsNames,
    consistent,
    request,
    targetUrl,
    submitterValue: submitter.hasAttribute('value') ? String(submitter.value) : null,
  };
}

/** Playground: Was schickt dieses Formular? */
export default function FormSubmitPlayground() {
  const [method, setMethod] = useState<Method>(DEFAULTS.method);
  const [action, setAction] = useState<ActionKind>(DEFAULTS.action);
  const [enc, setEnc] = useState<Enc>(DEFAULTS.enc);
  const [sub, setSub] = useState<Sub>(DEFAULTS.sub);
  const [a, setA] = useState<Analysis | null>(null);
  const [code, setCode] = useState('');
  const [event, setEvent] = useState<string | null>(null);
  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const state = useRef({ method, action, enc, sub });
  state.current = { method, action, enc, sub };
  const pendingEnter = useRef(false);

  /** Attribute am echten Formular setzen, danach alles neu messen */
  const sync = useCallback(() => {
    const doc = docRef.current;
    const form: El = doc?.getElementById('profil');
    if (!doc || !form) return;
    const s = state.current;
    // Feste Reihenfolge, damit der angezeigte Code stabil bleibt
    for (const n of ['action', 'method', 'enctype']) form.removeAttribute(n);
    const act = ACTIONS[s.action];
    if (act !== null) form.setAttribute('action', act);
    form.setAttribute('method', s.method);
    form.setAttribute('enctype', s.enc);
    setCode(doc.body.innerHTML);
    const pageUrl = window.location.origin + window.location.pathname;
    setA(analyse(doc, s.sub, pageUrl));
  }, []);

  useEffect(() => {
    sync();
  }, [method, action, enc, sub, sync]);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        // Die Listener hängt die Lern-Seite an. Im iframe selbst läuft kein Skript.
        doc.addEventListener('input', () => {
          setEvent('Du hast in der Vorschau etwas geändert. Alles wurde neu berechnet.');
          sync();
        });
        doc.addEventListener('change', () => sync());
        doc.addEventListener('keydown', (e) => {
          const t = e.target as El;
          if (e.key === 'Enter' && t?.localName === 'input' && t.type !== 'checkbox' && t.type !== 'submit') {
            pendingEnter.current = true;
            window.setTimeout(() => {
              pendingEnter.current = false;
            }, 0);
          }
        });
        doc.addEventListener('click', (e) => {
          const btn = (e.target as El)?.closest?.('button');
          if (!btn) return;
          // Kein echtes Abschicken. Die Sandbox würde es ohnehin abbrechen.
          e.preventDefault();
          if (pendingEnter.current) {
            setEvent('Enter im Textfeld: Der Browser hat einen click auf den Standard-Button ausgelöst (implizite Übermittlung).');
            setSub('enter');
          } else {
            setEvent(`Klick auf „${btn.textContent}“ in der Vorschau.`);
            setSub(btn.hasAttribute('name') ? 'entwurf' : 'suchen');
          }
        });
        doc.addEventListener('submit', (e) => e.preventDefault());
      }
      sync();
    },
    [sync],
  );

  const reset = useCallback(() => {
    setMethod(DEFAULTS.method);
    setAction(DEFAULTS.action);
    setEnc(DEFAULTS.enc);
    setSub(DEFAULTS.sub);
    setEvent(null);
    const doc = docRef.current;
    if (doc) {
      doc.body.innerHTML = HTML;
      // Neues HTML, alte Werte: nach dem nächsten Rendern mit den Standardwerten messen
      window.setTimeout(sync, 0);
    }
  }, [sync]);

  const computed = a
    ? [
        {
          label: 'form.action',
          value: a.formActionMeasured,
          hint: a.standIn && a.actionFrom === 'form' ? `Kein action-Attribut: Der Getter liefert die URL des Dokuments. Das iframe hat die URL ${a.docUrl}.` : 'Gegen die Basis-URL aufgelöst, immer absolut.',
        },
        {
          label: 'Submitter',
          value: a.submitterTag,
          hint: sub === 'enter' ? 'Enter: Der Browser klickt den Standard-Button, den ersten Submit-Button des Formulars.' : a.submitterIsDefault ? 'Der erste Submit-Button, also auch der Standard-Button für Enter.' : 'Nicht der Standard-Button.',
        },
        {
          label: 'Methode',
          value: a.method.toUpperCase(),
          hint: a.methodFrom === 'formmethod' ? 'Aus submitter.formMethod: formmethod am Button überschreibt die Form.' : 'Aus form.method.',
        },
        { label: 'enctype', value: a.enctype, hint: a.method === 'get' ? 'Bei GET ohne Wirkung: Die Daten landen immer urlencoded in der URL.' : a.method === 'dialog' ? 'Bei dialog ohne Wirkung.' : 'Aus form.enctype.' },
        {
          label: 'Validierung',
          value: a.noValidate ? 'übersprungen' : a.valid ? 'gültig' : 'ungültig',
          hint: a.noValidate ? `Wegen ${a.noValidateFrom}.` : a.valid ? 'form.checkValidity() liefert true.' : `form.checkValidity() liefert false. Ungültig: ${a.invalidNames.join(', ')}.`,
        },
        { label: 'form.elements', value: `${a.elementsNames.length} Elemente`, hint: a.elementsNames.join(', ') },
      ]
    : [];

  const blocked = a && !a.noValidate && !a.valid;

  return (
    <div className="fs-pg">
      <Playground
        title="Was schickt dieses Formular?"
        previewLabel="Echtes Formular in der Vorschau"
        task={
          <p>
            Stell Methode, <C>action</C> und <C>enctype</C> ein und wähle, womit abgeschickt wird. Du kannst auch direkt in
            der Vorschau tippen, die Checkbox anhaken, einen Button klicken oder im Suchfeld Enter drücken. Achte darauf,
            welche Felder fehlen und warum.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Segmented
              label="method"
              value={method}
              options={[
                { value: 'get', label: 'get' },
                { value: 'post', label: 'post' },
                { value: 'dialog', label: 'dialog' },
              ]}
              onChange={setMethod}
            />
            <Select
              label="action"
              value={action}
              options={[
                { value: 'none', label: 'leer (kein Attribut)' },
                { value: 'relative', label: 'relativ: suche?sort=preis' },
                { value: 'absolute', label: 'absolut: https://shop.example/suche' },
              ]}
              onChange={setAction}
            />
            <Select
              label="enctype"
              value={enc}
              options={[
                { value: 'application/x-www-form-urlencoded', label: 'application/x-www-form-urlencoded' },
                { value: 'multipart/form-data', label: 'multipart/form-data' },
                { value: 'text/plain', label: 'text/plain' },
              ]}
              onChange={setEnc}
            />
            <Segmented
              label="Abgeschickt mit"
              value={sub}
              options={[
                { value: 'suchen', label: 'Suchen' },
                { value: 'entwurf', label: 'Entwurf' },
                { value: 'enter', label: 'Enter' },
              ]}
              onChange={(v) => {
                setEvent(null);
                setSub(v);
              }}
            />
          </>
        }
        preview={<LivePreview title="Vorschau: Formular mit Suchfeld, versteckten und gesperrten Feldern" html={HTML} css={CSS} minHeight={260} onRender={onRender} />}
        aside={
          a && (
            <div className="fs-aside">
              <h4 className="pg-sub">Welche Felder kommen mit?</h4>
              <ul className="fs-rows">
                {a.rows.map((r) => (
                  <li key={r.key} className={`fs-row ${r.inRequest ? 'is-in' : 'is-out'}`}>
                    <span className="fs-badge">{r.inRequest ? 'dabei' : 'fehlt'}</span>
                    <code className="fs-tag">{r.tag}</code>
                    <p className="fs-why">{r.reason}</p>
                  </li>
                ))}
              </ul>
              {!a.consistent && (
                <p className="fsub-warn">
                  Hinweis: Dein Browser liefert in <C>FormData</C> {a.entries.length} Einträge, unsere Erklärung zählt{' '}
                  {a.rows.filter((r) => r.inRequest).length}. Der Request unten nutzt die Werte des Browsers.
                </p>
              )}
              <h4 className="pg-sub">
                {blocked ? 'Kein Request: Validierung schlägt fehl' : a.method === 'dialog' ? 'Kein Request' : 'Request, den der Browser senden würde (vereinfacht)'}
              </h4>
              {a.method === 'dialog' ? (
                <p className="fs-info">
                  Mit <C>method=&quot;dialog&quot;</C> gibt es nie einen Request. Laut Spezifikation schließt das Formular den
                  nächsten umgebenden <C>&lt;dialog&gt;</C>. Hier gibt es keinen, also passiert nach Validierung und{' '}
                  <C>submit</C>-Event nichts.{' '}
                  {a.submitterValue !== null ? (
                    <>
                      In einem Dialog würde <C>dialog.returnValue</C> zu <C>&quot;{a.submitterValue}&quot;</C>, dem{' '}
                      <C>value</C> des Buttons.
                    </>
                  ) : (
                    <>Der Button hat kein <C>value</C>. In einem Dialog bliebe <C>dialog.returnValue</C> deshalb unverändert.</>
                  )}
                </p>
              ) : blocked ? (
                <p className="fs-info">
                  Das Pflichtfeld <C>{a.invalidNames.join(', ')}</C> ist leer. Bei einer echten Übermittlung zeigt der Browser
                  eine Meldung, feuert kein <C>submit</C>-Event und sendet nichts. Probier „Entwurf“: Der Button hat{' '}
                  <C>formnovalidate</C>.
                </p>
              ) : (
                a.request && (
                  <>
                    {a.targetUrl && (
                      <p className="fs-url">
                        Ziel: <code>{a.targetUrl}</code>
                        {a.standIn && ' (Annahme: Das Formular stünde direkt auf dieser Seite.)'}
                      </p>
                    )}
                    <CodeView code={a.request} lang="text" label={a.method === 'get' ? 'Request-Zeile und Host' : 'Request-Zeile, Header und Body'} />
                  </>
                )
              )}
            </div>
          )
        }
        computed={computed}
        result={
          a && (
            <div className="fs-result" aria-live="polite">
              {event && (
                <p>
                  <strong>Letzte Aktion:</strong> {event}
                </p>
              )}
              <ol className="fsub-steps">
                <li>
                  <strong>Submitter:</strong> {sub === 'enter' ? <>Enter im Suchfeld löst die implizite Übermittlung aus. Der Browser klickt den Standard-Button „{a.submitterLabel}“.</> : <>Der Button „{a.submitterLabel}“.</>}
                  {a.methodFrom === 'formmethod' && (
                    <>
                      {' '}
                      Er hat <C>formmethod</C>, <C>formaction</C> und <C>formnovalidate</C>. Diese Attribute gelten nur, wenn genau
                      dieser Button abschickt.
                    </>
                  )}
                </li>
                <li>
                  <strong>Validierung:</strong>{' '}
                  {a.noValidate ? (
                    <>übersprungen ({a.noValidateFrom}).</>
                  ) : a.valid ? (
                    <>alle Felder gültig.</>
                  ) : (
                    <>schlägt fehl. Hier endet die Übermittlung.</>
                  )}
                </li>
                {!blocked && (
                  <>
                    <li>
                      <strong>submit-Event:</strong> Der Browser feuert <C>submit</C> am Formular, <C>event.submitter</C> ist der
                      Button. Ein Handler könnte jetzt mit <C>preventDefault()</C> abbrechen.
                    </li>
                    <li>
                      <strong>Eintragsliste:</strong> {a.entries.length} Einträge:{' '}
                      {a.entries.map(([k, v], i) => (
                        <C key={i}>{`${k}=${v}`}</C>
                      )).reduce<ReactNode[]>((acc, n, i) => (i ? [...acc, ', ', n] : [n]), [])}
                      .
                    </li>
                    <li>
                      <strong>Ergebnis:</strong>{' '}
                      {a.method === 'dialog' ? (
                        <>kein Request, nur „Dialog schließen“. <C>action</C> und <C>enctype</C> spielen keine Rolle.</>
                      ) : a.method === 'get' ? (
                        <>
                          GET hängt die Daten urlencoded als Query an die URL. Leerzeichen werden zu <C>+</C>, <C>&amp;</C> zu{' '}
                          <C>%26</C>, <C>ü</C> zu <C>%C3%BC</C> (UTF-8).
                          {a.actionRaw.includes('?') && (
                            <>
                              {' '}
                              Die Query aus der <C>action</C> (<C>{a.actionRaw.slice(a.actionRaw.indexOf('?'))}</C>) ist weg: Der
                              Browser ersetzt sie, statt sie zu ergänzen.
                            </>
                          )}
                        </>
                      ) : a.enctype === 'multipart/form-data' ? (
                        <>
                          POST mit <C>multipart/form-data</C>: Jedes Feld wird ein eigener Teil. Die Teile trennt eine{' '}
                          <strong>Boundary</strong>, eine Zeichenkette, die der Browser selbst erzeugt und im{' '}
                          <C>Content-Type</C> mitschickt. <C>BOUNDARY</C> ist hier nur ein Platzhalter.
                        </>
                      ) : a.enctype === 'text/plain' ? (
                        <>
                          POST mit <C>text/plain</C>: eine Zeile <C>name=wert</C> pro Feld, ohne Kodierung. Laut Spezifikation ist das
                          Format mehrdeutig und nicht zuverlässig maschinenlesbar. Nur zum Debuggen.
                        </>
                      ) : (
                        <>
                          POST mit <C>application/x-www-form-urlencoded</C>: dasselbe Format wie die Query bei GET, aber im Body.
                          Die URL bleibt, wie sie ist.
                        </>
                      )}
                    </li>
                  </>
                )}
              </ol>
            </div>
          )
        }
        code={code ? [{ lang: 'html', code: code, label: 'Aktuelles HTML (body der Vorschau)' }] : []}
        note={
          <>
            Die Vorschau schickt nie etwas ab: Das iframe hat eine Sandbox ohne <C>allow-forms</C>, und laut Spezifikation
            bricht der Browser die Übermittlung dann ganz am Anfang ab, noch vor Validierung und <C>submit</C>-Event. Die
            Lern-Seite misst deshalb mit echten DOM-APIs (<C>form.action</C>, <C>formMethod</C>, <C>checkValidity()</C>,{' '}
            <C>new FormData(form, submitter)</C>, <C>URLSearchParams</C>) und baut den Request daraus selbst zusammen.
            Vereinfacht: nur die wichtigsten Header, Schreibweise wie HTTP/1.1, Zeilenenden als einfache Umbrüche (echt: CRLF).
            Deine Eingaben verlassen den Browser nicht.
            {a?.fdFallback && ' Dein Browser kennt new FormData(form, submitter) noch nicht. Den Button-Eintrag hängt die Seite hier selbst an.'}
          </>
        }
      />
    </div>
  );
}
