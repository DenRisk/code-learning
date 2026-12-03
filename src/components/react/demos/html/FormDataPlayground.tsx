'use client';

import { useCallback, useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { CodeView } from '@/components/playground/CodeView';
import { Select, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/formdata.css';

// FormData-Inspektor: Das Formular steht in einem iframe mit sandbox="allow-same-origin" ohne allow-forms.
// Der Browser schickt dort nie etwas ab: Laut Spezifikation bricht der Submit-Algorithmus im Sandbox-Fall ab,
// noch vor Validierung und submit-Event. Deshalb rechnet die Lern-Seite selbst aus, was gesendet würde:
// mit new FormData(form, submitter), URLSearchParams und new Request(...) (kein fetch, kein Netzwerk).

/** Lockerer Typ für Elemente aus dem iframe. instanceof klappt über Realm-Grenzen nicht. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type El = any;

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

// Kleines SVG als Bild für <input type="image">. Als data:-URL, damit nichts nachgeladen wird.
const MAP_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='88' height='36'><rect width='88' height='36' rx='6' fill='#c8efdc' stroke='#2f7a57'/><path d='M8 28 L26 10 L40 22 L52 14 L80 28' fill='none' stroke='#2f7a57' stroke-width='2'/><text x='44' y='31' font-family='sans-serif' font-size='10' text-anchor='middle' fill='#1e1226'>Karte</text></svg>";
const MAP_SRC = `data:image/svg+xml,${encodeURIComponent(MAP_SVG)}`;

const HTML = `<form id="bestellung" action="/api/bestellung" method="post" enctype="multipart/form-data">
  <div class="row"><label for="f-name">Name</label><input id="f-name" name="name" value="Anna" required></div>
  <div class="row"><label for="f-notiz">Notiz</label><textarea id="f-notiz" name="notiz" rows="2">Bitte klingeln</textarea></div>
  <div class="row"><label for="f-code">Gutschein</label><input id="f-code" name="gutschein" value="SOMMER"></div>
  <fieldset id="f-extras"><legend>Extras</legend>
    <label><input type="checkbox" name="extra" value="kaese" checked> Käse</label>
    <label><input type="checkbox" name="extra" value="oliven" checked> Oliven</label>
    <label><input type="checkbox" name="extra" value="chili"> Chili</label>
  </fieldset>
  <div class="row"><label for="f-lang">Sprachen</label><select id="f-lang" name="sprache" multiple size="3"><option value="de" selected>Deutsch</option><option value="en" selected>Englisch</option><option value="fr">Französisch</option></select></div>
  <div class="row"><label for="f-file">Anhang</label><input id="f-file" type="file" name="anhang"></div>
  <div class="btns">
    <button id="b-bestellen" type="submit" name="aktion" value="bestellen">Bestellen</button>
    <button id="b-entwurf" type="submit" name="aktion" value="entwurf" formaction="/api/entwurf" formnovalidate>Entwurf speichern</button>
    <button id="b-merken" name="aktion" value="merken" formmethod="get" formaction="/merkliste">Merken</button>
    <input id="b-karte" type="image" name="karte" alt="Ort auf der Karte wählen" src="${MAP_SRC}" width="88" height="36">
    <button id="b-vorschau" type="button" name="aktion" value="vorschau">Vorschau</button>
    <button id="b-reset" type="reset">Zurücksetzen</button>
  </div>
</form>
<p class="outside"><button id="b-extern" type="submit" name="aktion" value="extern">Button außerhalb des form</button></p>`;

const CSS = `form{display:flex;flex-direction:column;gap:10px;margin:0}
.row{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px}
.row label{min-width:80px;font-weight:600}
input,textarea,select,button{font:inherit;font-size:15px}
input:not([type]),textarea{flex:1 1 180px;min-width:0;padding:4px 8px;border:1px solid #8a7895;border-radius:6px}
input:disabled,textarea:disabled{background:#eee;color:#6b5a73}
fieldset{margin:0;padding:6px 10px 8px;border:1px solid #b9a5c4;border-radius:8px}
fieldset label{margin-right:12px;white-space:nowrap}
fieldset:disabled{color:#6b5a73;background:#f4f1f5}
select{min-width:140px;border:1px solid #8a7895;border-radius:6px}
input[type=file]{max-width:100%}
.btns{display:flex;flex-wrap:wrap;align-items:center;gap:8px;padding-top:4px;border-top:1px dashed #b9a5c4}
button{padding:6px 12px;border:1px solid #6b5a73;border-radius:8px;background:#f4f1f5;color:#1e1226;cursor:pointer}
button[type=submit],#b-merken{background:#c21366;border-color:#c21366;color:#fff}
#b-karte{border:1px solid #2f7a57;border-radius:6px}
.outside{margin:14px 0 0;padding-top:10px;border-top:2px solid #e3d9e8}
:focus-visible{outline:3px solid #2f6fbf;outline-offset:2px}`;

type SubmitterId = 'none' | 'b-bestellen' | 'b-entwurf' | 'b-merken' | 'b-karte' | 'b-vorschau' | 'b-reset' | 'b-extern';

const SUBMITTERS: { value: SubmitterId; label: string }[] = [
  { value: 'none', label: 'null (kein Submitter)' },
  { value: 'b-bestellen', label: 'Bestellen (type="submit")' },
  { value: 'b-entwurf', label: 'Entwurf speichern (formaction, formnovalidate)' },
  { value: 'b-merken', label: 'Merken (ohne type, formmethod="get")' },
  { value: 'b-karte', label: 'Karte (input type="image")' },
  { value: 'b-vorschau', label: 'Vorschau (type="button")' },
  { value: 'b-reset', label: 'Zurücksetzen (type="reset")' },
  { value: 'b-extern', label: 'Button außerhalb des form' },
];

const SUBMITTER_CODE: Record<SubmitterId, string> = {
  none: 'null',
  'b-bestellen': "document.getElementById('b-bestellen')",
  'b-entwurf': "document.getElementById('b-entwurf')",
  'b-merken': "document.getElementById('b-merken')",
  'b-karte': "document.getElementById('b-karte')",
  'b-vorschau': "document.getElementById('b-vorschau')",
  'b-reset': "document.getElementById('b-reset')",
  'b-extern': "document.getElementById('b-extern')",
};

interface Toggles {
  codeDisabled: boolean;
  notizNoName: boolean;
  extrasDisabled: boolean;
  formdataListener: boolean;
  manualContentType: boolean;
}

const DEFAULT_TOGGLES: Toggles = {
  codeDisabled: false,
  notizNoName: false,
  extrasDisabled: false,
  formdataListener: false,
  manualContentType: false,
};

interface Entry {
  name: string;
  /** Anzeige des Werts: String in Anführungszeichen oder File {…} */
  shown: string;
  isFile: boolean;
  dup: boolean;
}

interface View {
  error: { name: string; message: string } | null;
  entries: Entry[];
  getExtra: string;
  getAllExtra: string;
  fromEntries: string;
  keyCount: number;
  lost: string[];
  usp: string;
  /** Spec-Umwandlung: File → Dateiname (so baut der Browser eine GET-URL) */
  specPairs: string;
  submitterType: string;
  method: string;
  action: string;
  formActionProp: string | null;
  hasFormaction: boolean;
  enctype: string;
  novalidate: boolean;
  valid: boolean;
  formdataEvents: number;
  submitEvents: number;
  /** Für die fetch-Anzeige */
  fdRef: FormData | null;
  bigFile: boolean;
}

interface FetchView {
  contentType: string;
  body: string;
  truncated: boolean;
}

interface Snap {
  [key: string]: { label: string; value: string; def: string; kind: string };
}

/** Werte so anzeigen, wie die Konsole sie zeigt */
const q = (s: string) => JSON.stringify(s);

function showValue(v: FormDataEntryValue): { shown: string; isFile: boolean } {
  if (typeof v === 'string') return { shown: q(v), isFile: false };
  return { shown: `File { name: ${q(v.name)}, type: ${q(v.type)}, size: ${v.size} }`, isFile: true };
}

/** Aktueller Zustand aller benannten Felder, für den Vergleich vor und nach reset() */
function snapshot(form: El): Snap {
  const out: Snap = {};
  for (const el of Array.from(form.elements as ArrayLike<El>)) {
    const tag = String(el.tagName).toLowerCase();
    const type = String(el.type ?? '');
    if (tag === 'button' || tag === 'fieldset' || ['submit', 'reset', 'button', 'image'].includes(type)) continue;
    const name = el.getAttribute('name') || el.id;
    if (type === 'checkbox' || type === 'radio') {
      const label = `${name}=${el.value}`;
      out[label] = { label, value: String(el.checked), def: String(el.defaultChecked), kind: 'defaultChecked' };
    } else if (tag === 'select') {
      const opts = Array.from(el.options as ArrayLike<El>);
      const cur = opts.filter((o) => o.selected).map((o) => o.value);
      const def = opts.filter((o) => o.defaultSelected).map((o) => o.value);
      out[name] = { label: name, value: JSON.stringify(cur), def: JSON.stringify(def), kind: 'defaultSelected' };
    } else if (type === 'file') {
      const n = el.files?.length ?? 0;
      out[name] = { label: name, value: n === 1 ? '1 Datei' : `${n} Dateien`, def: '0 Dateien', kind: 'leere Dateiliste' };
    } else {
      out[name] = { label: name, value: q(el.value), def: q(el.defaultValue), kind: 'defaultValue' };
    }
  }
  return out;
}

interface ResetInfo {
  via: string;
  changed: string[];
  same: number;
}

interface LastEvent {
  text: ReactNode;
}

/** Playground: Was steckt in new FormData(form, submitter)? */
export default function FormDataPlayground() {
  const [submitter, setSubmitter] = useState<SubmitterId>('none');
  const [toggles, setToggles] = useState<Toggles>(DEFAULT_TOGGLES);
  const [view, setView] = useState<View | null>(null);
  const [fetchView, setFetchView] = useState<FetchView | null>(null);
  const [resetInfo, setResetInfo] = useState<ResetInfo | null>(null);
  const [lastEvent, setLastEvent] = useState<LastEvent | null>(null);
  const tableId = useId();

  const docRef = useRef<Document | null>(null);
  const hooked = useRef(new WeakSet<Document>());
  const submitterRef = useRef(submitter);
  submitterRef.current = submitter;
  const togglesRef = useRef(toggles);
  togglesRef.current = toggles;
  const counts = useRef({ formdata: 0, submit: 0 });
  const fetchRun = useRef(0);
  /** Zeitpunkt des letzten Enter in einem Feld: Erkennt implizites Absenden */
  const lastEnter = useRef(-1);
  /** Wer gerade reset auslöst (für die Erklärung) */
  const resetVia = useRef('Klick auf „Zurücksetzen“ (type="reset") in der Vorschau');

  /** Liest alles neu aus dem iframe. Jeder Aufruf erzeugt echte FormData-Objekte. */
  const compute = useCallback(() => {
    const doc = docRef.current;
    const form: El = doc?.getElementById('bestellung');
    if (!doc || !form) return;
    const sid = submitterRef.current;
    const sub: El = sid === 'none' ? null : doc.getElementById(sid);

    // Effektive Werte: Attribute am Submitter überschreiben die des Formulars (laut Spezifikation)
    const has = (a: string) => !!sub && sub.hasAttribute(a);
    const method = has('formmethod') ? String(sub.formMethod) : String(form.method);
    const hasFormaction = has('formaction');
    const action = hasFormaction ? String(sub.formAction) : String(form.action);
    const enctype = has('formenctype') ? String(sub.formEnctype) : String(form.enctype);
    const novalidate = has('formnovalidate') || form.noValidate === true;

    const base = {
      submitterType: sub ? String(sub.type) : '–',
      method,
      action,
      formActionProp: sub ? String(sub.formAction) : null,
      hasFormaction,
      enctype,
      novalidate,
      valid: !!form.checkValidity(),
    };

    let fd: FormData;
    try {
      fd = new FormData(form, sub);
    } catch (e) {
      const err = e as { name?: string; message?: string };
      setView({
        ...base,
        error: { name: String(err.name), message: String(err.message) },
        entries: [],
        getExtra: '–',
        getAllExtra: '–',
        fromEntries: '–',
        keyCount: 0,
        lost: [],
        usp: '–',
        specPairs: '–',
        formdataEvents: counts.current.formdata,
        submitEvents: counts.current.submit,
        fdRef: null,
        bigFile: false,
      });
      setFetchView(null);
      return;
    }

    const list = [...fd];
    const nameCount = new Map<string, number>();
    for (const [k] of list) nameCount.set(k, (nameCount.get(k) ?? 0) + 1);
    const entries: Entry[] = list.map(([name, v]) => ({ name, ...showValue(v), dup: (nameCount.get(name) ?? 0) > 1 }));

    const obj = Object.fromEntries(fd) as Record<string, FormDataEntryValue>;
    const objShown = Object.entries(obj).map(([k, v]) => `  ${q(k)}: ${typeof v === 'string' ? q(v) : 'File {…}'}`);
    const lost = [...nameCount.entries()].filter(([, n]) => n > 1).map(([k, n]) => `${k}: ${n - 1} von ${n} Werten verloren, übrig ${typeof obj[k] === 'string' ? q(obj[k] as string) : 'File'}`);

    // URLSearchParams akzeptiert laut MDN jedes iterierbare Objekt mit Paaren. TypeScript kennt FormData dort nicht.
    const usp = new URLSearchParams(fd as unknown as string[][]).toString();
    // So wandelt die Spezifikation für GET-URLs um: Statt der Datei steht ihr Name drin
    const specPairs = new URLSearchParams(list.map(([k, v]) => [k, typeof v === 'string' ? v : v.name])).toString();

    let fileBytes = 0;
    for (const [, v] of list) if (typeof v !== 'string') fileBytes += v.size;

    setView({
      ...base,
      error: null,
      entries,
      getExtra: fd.get('extra') === null ? 'null' : q(String(fd.get('extra'))),
      getAllExtra: JSON.stringify(fd.getAll('extra').map((v) => (typeof v === 'string' ? v : 'File'))),
      fromEntries: objShown.length ? `{\n${objShown.join(',\n')}\n}` : '{}',
      keyCount: Object.keys(obj).length,
      lost,
      usp,
      specPairs,
      formdataEvents: counts.current.formdata,
      submitEvents: counts.current.submit,
      fdRef: fd,
      bigFile: fileBytes > 1_000_000,
    });

    // fetch-Body messen, ohne etwas zu senden: new Request() baut nur das Objekt
    const run = ++fetchRun.current;
    const headers: Record<string, string> = togglesRef.current.manualContentType ? { 'Content-Type': 'multipart/form-data' } : {};
    const req = new Request(action.startsWith('http') ? action : String(form.action), { method: 'POST', body: fd, headers });
    const contentType = req.headers.get('content-type') ?? '(keiner)';
    if (fileBytes > 1_000_000) {
      setFetchView({ contentType, body: '(Body nicht angezeigt: Die gewählte Datei ist größer als 1 MB.)', truncated: false });
      return;
    }
    req.text().then((text) => {
      if (run !== fetchRun.current) return;
      const shown = text.replace(/\r\n/g, '\n');
      const limit = 1600;
      setFetchView({ contentType, body: shown.length > limit ? shown.slice(0, limit) : shown, truncated: shown.length > limit });
    });
  }, []);

  /** Schalter auf die Elemente im iframe anwenden (nur Attribute, Werte bleiben) */
  const applyToggles = useCallback(() => {
    const doc = docRef.current;
    if (!doc) return;
    const t = togglesRef.current;
    doc.getElementById('f-code')?.toggleAttribute('disabled', t.codeDisabled);
    doc.getElementById('f-extras')?.toggleAttribute('disabled', t.extrasDisabled);
    const notiz = doc.getElementById('f-notiz');
    if (notiz) {
      if (t.notizNoName) notiz.removeAttribute('name');
      else notiz.setAttribute('name', 'notiz');
    }
  }, []);

  const onRender = useCallback(
    (doc: Document) => {
      docRef.current = doc;
      if (!hooked.current.has(doc)) {
        hooked.current.add(doc);
        const isForm = (t: EventTarget | null) => (t as El)?.id === 'bestellung';
        doc.addEventListener('input', () => compute());
        doc.addEventListener('change', () => compute());
        // formdata feuert bei jedem new FormData(form) und bei jedem echten Absenden
        doc.addEventListener('formdata', (e) => {
          if (!isForm(e.target)) return;
          counts.current.formdata++;
          if (togglesRef.current.formdataListener) (e as FormDataEvent).formData.append('quelle', 'web');
        });
        // Sollte in der Sandbox nie feuern. Zur Sicherheit trotzdem abbrechen.
        doc.addEventListener('submit', (e) => {
          if (!isForm(e.target)) return;
          counts.current.submit++;
          e.preventDefault();
        });
        // reset feuert vor dem Zurücksetzen: vorher und danach vergleichen
        doc.addEventListener('reset', (e) => {
          if (!isForm(e.target)) return;
          const before = snapshot(e.target);
          const via = resetVia.current;
          resetVia.current = 'Klick auf „Zurücksetzen“ (type="reset") in der Vorschau';
          window.setTimeout(() => {
            const form: El = docRef.current?.getElementById('bestellung');
            if (!form) return;
            const after = snapshot(form);
            const changed: string[] = [];
            let same = 0;
            for (const k of Object.keys(after)) {
              const b = before[k];
              const a = after[k];
              if (b && b.value !== a.value) changed.push(`${a.label}: ${b.value} → ${a.value} (${a.kind})`);
              else same++;
            }
            setResetInfo({ via, changed, same });
            setLastEvent(null);
            compute();
          }, 0);
        });
        doc.addEventListener('keydown', (e) => {
          const tag = (e.target as El)?.tagName;
          if (e.key === 'Enter' && tag === 'INPUT') lastEnter.current = performance.now();
        });
        // Klicks auf Buttons in der Vorschau. Die Aktivierung (Submit) läuft nach dem click-Event,
        // deshalb erst danach messen (z.B. setzt ein Klick auf das Bild die Koordinaten).
        doc.addEventListener(
          'click',
          (e) => {
            const el = (e.target as El)?.closest?.('button, input[type=image]');
            if (!el?.id) return;
            const id = el.id as SubmitterId;
            const label = (el.textContent || el.alt || id).trim();
            const viaEnter = performance.now() - lastEnter.current < 200;
            window.setTimeout(() => {
              if (el.type !== 'reset') setResetInfo(null);
              if (el.type === 'submit' || el.type === 'image') {
                setSubmitter(id);
                submitterRef.current = id;
                setLastEvent({
                  text: (
                    <p>
                      {viaEnter ? (
                        <>
                          <strong>Enter im Feld:</strong> implizites Absenden. Der Browser hat einen Klick auf den
                          Default-Button „{label}“ ausgelöst, den ersten Submit-Button im Formular. Er ist jetzt der
                          Submitter in der Auswahl links.{' '}
                        </>
                      ) : (
                        <>
                          <strong>Klick auf „{label}“</strong>
                          {e.isTrusted ? '' : ' (vom Skript)'}: Das <C>click</C>-Event kam an, und der Button ist jetzt der
                          Submitter in der Auswahl links.{' '}
                        </>
                      )}
                      {id === 'b-extern'
                        ? 'Dieser Button hat keinen Form-Owner. Ein echter Klick würde nichts abschicken.'
                        : `submit-Events bisher: ${counts.current.submit}. Die Sandbox bricht das Absenden vor Validierung und submit-Event ab.`}
                    </p>
                  ),
                });
              } else if (el.type === 'button') {
                setLastEvent({
                  text: (
                    <p>
                      <strong>Klick auf „{label}“:</strong> <C>type=&quot;button&quot;</C> hat keine Standardaktion. Kein
                      Submit, kein Reset. Ohne eigenes Skript passiert nichts.
                    </p>
                  ),
                });
              }
              compute();
            }, 0);
          },
          true,
        );
      }
      applyToggles();
      compute();
    },
    [compute, applyToggles],
  );

  // Submitter oder Schalter geändert: Attribute setzen und neu messen
  useEffect(() => {
    applyToggles();
    compute();
  }, [submitter, toggles, applyToggles, compute]);

  const callReset = () => {
    const form: El = docRef.current?.getElementById('bestellung');
    if (!form) return;
    resetVia.current = 'form.reset() von der Lern-Seite';
    form.reset();
  };

  const reset = useCallback(() => {
    setSubmitter('none');
    submitterRef.current = 'none';
    setToggles(DEFAULT_TOGGLES);
    togglesRef.current = DEFAULT_TOGGLES;
    setResetInfo(null);
    setLastEvent(null);
    counts.current = { formdata: 0, submit: 0 };
    const doc = docRef.current;
    if (doc) {
      doc.body.innerHTML = HTML;
      applyToggles();
      compute();
    }
  }, [applyToggles, compute]);

  /** Neue Einstellung: alte Meldungen zu Klicks und Reset passen nicht mehr */
  const clearNotes = () => {
    setLastEvent(null);
    setResetInfo(null);
  };
  const set = (k: keyof Toggles) => (v: boolean) => {
    clearNotes();
    setToggles((t) => ({ ...t, [k]: v }));
  };
  const chooseSubmitter = (id: SubmitterId) => {
    clearNotes();
    setSubmitter(id);
  };
  const v = view;
  const isGet = v?.method === 'get';

  const code = [
    "const form = document.getElementById('bestellung');",
    `const submitter = ${SUBMITTER_CODE[submitter]};`,
    'const fd = new FormData(form, submitter);',
    ...(v?.error
      ? [`// ${v.error.name}: ${v.error.message}`]
      : [
          `fd.get('extra');     // ${v?.getExtra ?? ''}`,
          `fd.getAll('extra');  // ${v?.getAllExtra ?? ''}`,
          `Object.fromEntries(fd); // ${v ? `${v.keyCount} Schlüssel aus ${v.entries.length} Einträgen` : ''}`,
          'new URLSearchParams(fd).toString();',
          '',
          '// Nur gemessen, nicht gesendet: new Request() baut den Request, ohne ihn zu schicken',
          toggles.manualContentType
            ? "new Request(url, { method: 'POST', body: fd, headers: { 'Content-Type': 'multipart/form-data' } });"
            : "new Request(url, { method: 'POST', body: fd });",
        ]),
  ].join('\n');

  const submitterExplain = (): ReactNode => {
    if (!v) return null;
    if (v.error) {
      if (v.error.name === 'NotFoundError')
        return (
          <p>
            <strong>NotFoundError:</strong> Der Button gehört nicht zu diesem Formular (sein Form-Owner ist ein anderer oder
            fehlt). Er steht außerhalb von <C>&lt;form&gt;</C> und hat kein <C>form=&quot;bestellung&quot;</C>-Attribut.
          </p>
        );
      return (
        <p>
          <strong>TypeError:</strong> Das zweite Argument muss ein <strong>Submit-Button</strong> sein.{' '}
          <C>type=&quot;{v.submitterType}&quot;</C> ist keiner. Dieselben Fehler wirft{' '}
          <C>form.requestSubmit(submitter)</C>.
        </p>
      );
    }
    switch (submitter) {
      case 'none':
        return (
          <p>
            Ohne Submitter landet <strong>kein Button</strong> in den Daten. So sieht es auch aus, wenn ein Skript{' '}
            <C>form.submit()</C> oder <C>form.requestSubmit()</C> ohne Argument aufruft.
          </p>
        );
      case 'b-bestellen':
        return (
          <p>
            Der Submitter steuert sein Paar <C>aktion=bestellen</C> bei. Die anderen Buttons mit <C>name=&quot;aktion&quot;</C>{' '}
            fehlen: Buttons kommen laut Spezifikation <strong>nur als Submitter</strong> in die Daten.
          </p>
        );
      case 'b-entwurf':
        return (
          <p>
            <C>formaction</C> und <C>formnovalidate</C> am Button überschreiben die Werte des Formulars. Ziel ist jetzt{' '}
            <C>/api/entwurf</C>, und der Browser würde <strong>nicht validieren</strong>, auch wenn das Feld „Name“ leer ist.
          </p>
        );
      case 'b-merken':
        return (
          <p>
            Der Button hat <strong>kein type-Attribut</strong>. Er ist trotzdem ein Submit-Button: <C>button.type</C> liefert{' '}
            <C>&quot;{v.submitterType}&quot;</C>. Mit <C>formmethod=&quot;get&quot;</C> würden die Daten in der URL landen,
            die Datei nur als Dateiname.
          </p>
        );
      case 'b-karte':
        return (
          <p>
            Ein Bild-Button liefert statt eines Werts zwei Einträge: <C>karte.x</C> und <C>karte.y</C>. Sie bleiben{' '}
            <C>0</C>, bis jemand auf das Bild klickt. Klick in der Vorschau auf die Karte: Dann stehen die Koordinaten des
            Klicks drin.
          </p>
        );
      default:
        return null;
    }
  };

  return (
    <div className="fd-pg">
      <Playground
        title="FormData-Inspektor"
        previewLabel="Echtes Formular in der Vorschau (sendet nie etwas)"
        task={
          <p>
            Wähle den Submitter und schalte Felder ab. Tipp in die Felder, klick Checkboxen und Buttons in der Vorschau. Die
            Lern-Seite baut bei jeder Änderung ein echtes <C>new FormData(form, submitter)</C> und zeigt, was daraus wird.
            Achte auf doppelte Namen und auf die Datei.
          </p>
        }
        onReset={reset}
        controls={
          <>
            <Select label="Submitter (2. Argument)" value={submitter} options={SUBMITTERS} onChange={chooseSubmitter} />
            <Toggle label="Gutschein: disabled" checked={toggles.codeDisabled} onChange={set('codeDisabled')} />
            <Toggle label="Notiz: name entfernen" checked={toggles.notizNoName} onChange={set('notizNoName')} />
            <Toggle
              label="fieldset Extras: disabled"
              hint="Sperrt alle Checkboxen darin"
              checked={toggles.extrasDisabled}
              onChange={set('extrasDisabled')}
            />
            <Toggle
              label="formdata-Listener"
              hint="hängt quelle=web an"
              checked={toggles.formdataListener}
              onChange={set('formdataListener')}
            />
            <Toggle
              label="Content-Type selbst setzen"
              hint="für den fetch-Body unten"
              checked={toggles.manualContentType}
              onChange={set('manualContentType')}
            />
            <div className="pg-field">
              <span className="pg-field-head">Formular zurücksetzen</span>
              <button type="button" className="fd-act" onClick={callReset}>
                <code>form.reset()</code>
              </button>
            </div>
          </>
        }
        preview={<LivePreview title="Vorschau: Bestellformular" html={HTML} css={CSS} minHeight={360} onRender={onRender} />}
        aside={
          <div className="fd-out">
            <CodeView code={code} lang="text" label="Aktueller Code (JavaScript)" />
            <div className="fd-box">
              <h4 id={`${tableId}-h`} className="pg-sub">
                <C>[...new FormData(form, submitter)]</C>
              </h4>
              {!v ? (
                <p className="fd-hint">Die Werte erscheinen, sobald die Vorschau geladen ist.</p>
              ) : v.error ? (
                <p className="fd-error" role="status">
                  <strong>{v.error.name}</strong>: {v.error.message}
                </p>
              ) : (
                <div className="fd-table-wrap" tabIndex={0} role="region" aria-labelledby={`${tableId}-h`}>
                  <table className="fd-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Name</th>
                        <th scope="col">Wert</th>
                      </tr>
                    </thead>
                    <tbody>
                      {v.entries.map((e, i) => (
                        <tr key={i} className={e.dup ? 'is-dup' : undefined}>
                          <td>{i}</td>
                          <td>
                            <code>{e.name}</code>
                            {e.dup && <span className="fd-badge">doppelt</span>}
                          </td>
                          <td>
                            <code className={e.isFile ? 'fd-file' : undefined}>{e.shown}</code>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {v && !v.error && (
              <>
                <section className="fd-box">
                  <h4 className="pg-sub">get gegen getAll</h4>
                  <dl className="fd-dl">
                    <div>
                      <dt>
                        <C>fd.get(&apos;extra&apos;)</C>
                      </dt>
                      <dd>
                        <code>{v.getExtra}</code> <span className="fd-hint">nur der erste Wert</span>
                      </dd>
                    </div>
                    <div>
                      <dt>
                        <C>fd.getAll(&apos;extra&apos;)</C>
                      </dt>
                      <dd>
                        <code>{v.getAllExtra}</code> <span className="fd-hint">alle Werte, in Reihenfolge</span>
                      </dd>
                    </div>
                  </dl>
                </section>

                <section className="fd-box">
                  <h4 className="pg-sub">
                    <C>Object.fromEntries(fd)</C>: {v.keyCount} Schlüssel aus {v.entries.length} Einträgen
                  </h4>
                  <CodeView code={v.fromEntries} lang="text" label="Ergebnis" />
                  {v.lost.length > 0 ? (
                    <ul className="fd-lost">
                      {v.lost.map((l) => (
                        <li key={l}>{l}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="fd-hint">Kein Name kommt doppelt vor. Hier geht nichts verloren.</p>
                  )}
                </section>

                <section className="fd-box">
                  <h4 className="pg-sub">
                    <C>new URLSearchParams(fd).toString()</C>
                  </h4>
                  <p className="fd-mono">{v.usp || '(leer)'}</p>
                  {v.entries.some((e) => e.isFile) && (
                    <p className="fd-hint">
                      Die Datei wird zu <C>[object File]</C> (gemessen). Ein echtes GET-Formular schreibt laut Spezifikation den
                      Dateinamen hinein{isGet ? ':' : '.'}
                    </p>
                  )}
                  {isGet && (
                    <p className="fd-mono">
                      {v.action}?{v.specPairs}
                    </p>
                  )}
                </section>

                <section className="fd-box">
                  <h4 className="pg-sub">fetch-Body (gemessen mit new Request, nichts gesendet)</h4>
                  {fetchView ? (
                    <>
                      <p className="fd-ct">
                        <span>Content-Type:</span> <code>{fetchView.contentType}</code>
                      </p>
                      <p className="fd-hint">
                        {toggles.manualContentType
                          ? 'Dein eigener Header gewinnt, die boundary fehlt. Der Body unten trennt die Teile trotzdem mit einer boundary. Der Server findet sie nicht und kann den Body nicht zerlegen.'
                          : 'Der Browser setzt den Header selbst, mit der boundary, die die Teile im Body trennt.'}
                      </p>
                      <CodeView
                        code={fetchView.body + (fetchView.truncated ? '\n… (gekürzt)' : '')}
                        lang="text"
                        label="Body (multipart/form-data)"
                      />
                    </>
                  ) : (
                    <p className="fd-hint">–</p>
                  )}
                </section>
              </>
            )}
          </div>
        }
        computed={
          v
            ? [
                { label: 'submitter.type', value: v.submitterType, hint: submitter === 'none' ? 'kein Submitter' : undefined },
                {
                  label: 'Methode (effektiv)',
                  value: v.method,
                  hint: v.method === 'get' ? 'aus formmethod am Button' : 'aus method am form',
                },
                {
                  label: 'Ziel (effektiv)',
                  value: v.action,
                  hint: v.hasFormaction
                    ? 'aus formaction am Button'
                    : v.formActionProp !== null
                      ? `aus form.action. Achtung: submitter.formAction liefert hier ${q(v.formActionProp)}`
                      : 'aus form.action',
                },
                {
                  label: 'Kodierung (effektiv)',
                  value: isGet ? '– (GET: Daten in der URL)' : v.enctype,
                },
                {
                  label: 'Validierung beim Absenden',
                  value: v.novalidate ? 'übersprungen' : v.valid ? 'gültig' : 'ungültig',
                  hint: v.novalidate
                    ? 'formnovalidate am Button'
                    : `form.checkValidity() = ${v.valid}${submitter === 'none' ? '. Gilt für requestSubmit(), submit() prüft nicht' : ''}`,
                },
                {
                  label: 'formdata-Events',
                  value: String(v.formdataEvents),
                  hint: 'eins pro new FormData(form)',
                },
                { label: 'submit-Events', value: String(v.submitEvents), hint: 'bleibt 0: Die Sandbox bricht vorher ab' },
              ]
            : []
        }
        result={
          <div className="fd-result">
            <div aria-live="polite">
              {lastEvent?.text}
              {submitterExplain()}
              {v && !v.error && toggles.formdataListener && (
                <p>
                  Der <C>formdata</C>-Listener hat <C>quelle=web</C> angehängt. Er läuft bei jedem{' '}
                  <C>new FormData(form)</C> und bei jedem echten Absenden.
                </p>
              )}
              {v && !v.error && (toggles.codeDisabled || toggles.extrasDisabled) && (
                <p>
                  Gesperrte Felder (<C>disabled</C>, auch über ein gesperrtes <C>fieldset</C>) fehlen komplett. Nimm{' '}
                  <C>readonly</C>, wenn der Wert mitgeschickt werden soll.
                </p>
              )}
              {v && !v.error && toggles.notizNoName && (
                <p>
                  Ohne <C>name</C> kein Eintrag. Die Notiz ist noch sichtbar und ausfüllbar, wird aber nicht übermittelt.
                </p>
              )}
              {resetInfo && (
                <div className="fd-reset">
                  <p>
                    <strong>Reset</strong> ({resetInfo.via}): Das <C>reset</C>-Event feuerte, dann bekam jedes Feld seinen
                    Startwert zurück.
                  </p>
                  {resetInfo.changed.length > 0 ? (
                    <ul>
                      {resetInfo.changed.map((c) => (
                        <li key={c}>
                          <code>{c}</code>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p>Nichts hat sich geändert: Alle Felder standen schon auf ihrem Startwert.</p>
                  )}
                  <p className="fd-hint">
                    Reset ändert nur Werte, keine Attribute. <C>disabled</C> und das entfernte <C>name</C> bleiben, wie sie
                    sind.
                  </p>
                </div>
              )}
            </div>
          </div>
        }
        code={[{ lang: 'html', code: HTML.replace(MAP_SRC, 'data:image/svg+xml,…'), label: 'HTML der Vorschau (Ausgangszustand)' }]}
        note={
          <>
            Die Vorschau sendet nie etwas: Das iframe hat <C>sandbox</C> ohne <C>allow-forms</C>. Laut Spezifikation bricht der
            Browser das Absenden dort ab, noch vor Validierung und <C>submit</C>-Event. Alle Werte oben misst die Lern-Seite
            selbst mit echten APIs (<C>FormData</C>, <C>URLSearchParams</C>, <C>new Request</C>). <C>fetch</C> wird nicht
            aufgerufen, nichts verlässt deinen Browser. Die boundary und die Fehlermeldungen sind je nach Browser anders.
          </>
        }
      />
    </div>
  );
}
