'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/iframe-sandbox.css';

// Drei kleine Demos zu sandbox. Sicherheitsregeln:
// - Es laufen nur die festen Skripte unten. Keine Eingabe der Besucher landet im iframe.
// - allow-scripts und allow-same-origin werden nie zusammen gerendert. Ein srcdoc-Dokument hätte sonst
//   die Herkunft dieser Seite und könnte sein eigenes sandbox-Attribut entfernen.
// - Das Skript meldet Ergebnisse per postMessage. Die Seite nimmt nur Nachrichten an, deren event.source
//   das contentWindow genau dieses iframes ist.
// - Nichts navigiert die Hauptseite. Popups schließt das Skript sofort wieder. confirm() läuft nur nach einem Klick.

type Flag = 'allow-scripts' | 'allow-forms' | 'allow-modals' | 'allow-popups' | 'allow-same-origin';

/** Ids der Meldungen aus dem iframe. Alles andere wird ignoriert. */
const IDS = ['script', 'origin', 'storage', 'cookie', 'parentDoc', 'form', 'popup', 'modal'] as const;
type Id = (typeof IDS)[number];

const PRELUDE = `var PARENT = __PARENT_ORIGIN__;
function send(id, value) {
  parent.postMessage({ lab: 'sbx', id: id, value: value }, PARENT);
}
// Fehler abfangen und nur ihren Namen melden
function probe(fn) {
  try { return fn(); } catch (e) { return e.name; }
}
document.getElementById('status').textContent = 'Das Skript lief.';
send('script', 'läuft');
`;

const ORIGIN_SCRIPT = `send('origin', String(self.origin));
send('storage', probe(function () {
  void localStorage.length;
  return 'lesbar';
}));
send('cookie', probe(function () {
  return document.cookie === '' ? 'leerer Text' : 'lesbar';
}));
send('parentDoc', probe(function () {
  void parent.document.title;
  return 'lesbar';
}));`;

const RIGHTS_SCRIPT = `var form = document.getElementById('f');
var fired = false;
form.addEventListener('submit', function (e) {
  fired = true;
  e.preventDefault(); // nichts verlässt das iframe
});
document.getElementById('form').onclick = function () {
  fired = false;
  form.requestSubmit();
  send('form', fired ? 'erlaubt' : 'gesperrt');
};

document.getElementById('popup').onclick = function () {
  var w = probe(function () {
    return window.open('about:blank', '_blank',
      'popup,width=320,height=200');
  });
  if (w && typeof w === 'object') {
    w.close();
    send('popup', 'erlaubt');
  } else {
    send('popup', 'gesperrt');
  }
};

document.getElementById('modal').onclick = function () {
  var t = performance.now();
  var answer = confirm('Dieser Dialog kommt aus dem iframe.');
  var ms = performance.now() - t;
  // sofort false: Es erschien kein Dialog
  send('modal', !answer && ms < 50 ? 'gesperrt' : 'erlaubt');
};`;

const RIGHTS_BODY = `<form id="f" action="about:blank" hidden></form>
<div class="btns">
<button type="button" id="form">Absenden</button>
<button type="button" id="popup">Fenster</button>
<button type="button" id="modal">Dialog</button>
</div>`;

function buildSrcdoc(parentOrigin: string, body: string, script: string) {
  return `<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Testdokument</title>
<style>
:root{color-scheme:light;font:15px/1.45 system-ui,sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:12px 14px}
p{margin:0}
.btns{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}
button{font:inherit;font-size:14px;padding:6px 2px;border:1px solid #6b5a73;border-radius:8px;background:#f4f1f5;color:#1e1226;cursor:pointer}
:focus-visible{outline:3px solid #2f6fbf;outline-offset:2px}
</style></head><body>
<p id="status">Das Skript lief nicht.</p>
${body}
<script>(function () {
${PRELUDE.replace('__PARENT_ORIGIN__', JSON.stringify(parentOrigin))}${script}
})();</script>
</body></html>`;
}

interface Measured {
  /** Zu welchem iframe (key) die Werte gehören */
  key: string;
  inside: Partial<Record<Id, string>>;
  msgOrigin: string | null;
  /** Von außen: contentDocument und der Text darin */
  doc: string | null;
  text: string | null;
  settled: boolean;
}

const emptyMeasured = (key: string): Measured => ({ key, inside: {}, msgOrigin: null, doc: null, text: null, settled: false });

interface LabProps {
  title: string;
  flags: readonly Flag[];
  run: number;
  body?: string;
  script?: string;
  /** Hohes iframe für die Knöpfe */
  tall?: boolean;
}

/** iframe mit festem Testskript. Jede Änderung der Flags erzeugt ein neues iframe, denn neue Flags gelten erst beim Laden. */
function useSandboxLab({ title, flags, run, body = '', script = '', tall }: LabProps): { frame: ReactNode; m: Measured; blocked: boolean; sandbox: string } {
  const [parentOrigin, setParentOrigin] = useState('');
  const [meas, setMeas] = useState<Measured>(() => emptyMeasured(''));
  const frameRef = useRef<HTMLIFrameElement>(null);
  const timer = useRef<number | undefined>(undefined);

  const blocked = flags.includes('allow-scripts') && flags.includes('allow-same-origin');
  const sandbox = flags.join(' ');
  const frameKey = `${sandbox}|${run}`;
  const m = meas.key === frameKey ? meas : emptyMeasured(frameKey);

  const patch = useCallback((key: string, p: Partial<Measured>) => {
    setMeas((cur) => ({ ...(cur.key === key ? cur : emptyMeasured(key)), ...p, key }));
  }, []);

  // Erst nach dem Einhängen rendern: Ein iframe aus dem statischen HTML könnte seine Meldungen
  // senden, bevor React den message-Listener angehängt hat.
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) return;
      const data = event.data as { lab?: unknown; id?: unknown; value?: unknown } | null;
      if (!data || data.lab !== 'sbx' || typeof data.id !== 'string' || typeof data.value !== 'string') return;
      if (!(IDS as readonly string[]).includes(data.id)) return;
      const id = data.id as Id;
      const value = data.value.slice(0, 80);
      const key = frame.dataset.key ?? '';
      setMeas((cur) => {
        const base = cur.key === key ? cur : emptyMeasured(key);
        return { ...base, msgOrigin: event.origin, inside: { ...base.inside, [id]: value } };
      });
    };
    window.addEventListener('message', onMessage);
    setParentOrigin(window.location.origin);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearTimeout(timer.current);
    };
  }, []);

  const onLoad = useCallback(() => {
    const read = () => {
      const frame = frameRef.current;
      if (!frame) return;
      // Bei fremder (auch opaker) Herkunft liefert contentDocument null
      const doc = frame.contentDocument;
      patch(frame.dataset.key ?? '', {
        doc: doc ? 'Document' : 'null',
        text: doc?.getElementById('status')?.textContent ?? null,
      });
      return frame.dataset.key;
    };
    read();
    window.clearTimeout(timer.current);
    // Meldungen aus dem Skript kommen asynchron. Nach einer kurzen Pause gilt: Was fehlt, kam nicht.
    timer.current = window.setTimeout(() => {
      const key = read();
      if (key !== undefined) patch(key, { settled: true });
    }, 600);
  }, [patch]);

  const frame =
    parentOrigin && !blocked ? (
      <iframe
        key={frameKey}
        ref={frameRef}
        data-key={frameKey}
        className={`pg-frame sbx-frame${tall ? ' sbx-frame--tall' : ''}`}
        title={title}
        sandbox={sandbox}
        srcDoc={buildSrcdoc(parentOrigin, body, script)}
        onLoad={onLoad}
      />
    ) : (
      <div className={`sbx-wait${tall ? ' sbx-frame--tall' : ''}`} />
    );
  return { frame, m, blocked, sandbox };
}

const frameCode = (sandbox: string) => `<iframe
  title="Testdokument"
  sandbox="${sandbox}"
  srcdoc="…"></iframe>`;

const scriptState = (m: Measured) => (m.inside.script ? 'läuft' : m.settled ? 'läuft nicht' : 'misst …');

/* ---------- 1. Rechte einzeln erlauben ---------- */

export function SandboxRightsDemo() {
  const [forms, setForms] = useState(false);
  const [popups, setPopups] = useState(false);
  const [modals, setModals] = useState(false);
  const [run, setRun] = useState(0);
  const flags: Flag[] = ['allow-scripts'];
  if (forms) flags.push('allow-forms');
  if (popups) flags.push('allow-popups');
  if (modals) flags.push('allow-modals');
  const { frame, m, sandbox } = useSandboxLab({
    title: 'Testdokument mit drei Knöpfen',
    flags,
    run,
    body: RIGHTS_BODY,
    script: RIGHTS_SCRIPT,
    tall: true,
  });
  const fact = (label: string, id: Id) => {
    const v = m.inside[id];
    return { label, value: v ?? 'noch nicht geklickt', tone: v ? (v === 'erlaubt' ? ('good' as const) : ('bad' as const)) : undefined };
  };
  const popupBlocker = popups && m.inside.popup === 'gesperrt';

  return (
    <MiniPlayground
      title="Rechte einzeln erlauben"
      task="Klick im iframe auf die drei Knöpfe. Erlaub dann ein Recht und klick noch einmal."
      onReset={() => {
        setForms(false);
        setPopups(false);
        setModals(false);
        setRun((r) => r + 1);
      }}
      controls={
        <>
          <Toggle label="allow-forms" checked={forms} onChange={setForms} />
          <Toggle label="allow-popups" checked={popups} onChange={setPopups} />
          <Toggle label="allow-modals" checked={modals} onChange={setModals} />
        </>
      }
      result={
        popupBlocker
          ? 'Kein Fenster trotz allow-popups: Vermutlich hat der Popup-Blocker deines Browsers es verhindert.'
          : flags.length === 1
            ? 'Nur Skripte sind erlaubt. Alles andere scheitert still.'
            : 'Jedes Schlüsselwort hebt genau eine Sperre auf. Die anderen bleiben.'
      }
      details={[
        { label: 'iframe', content: <MiniCode lang="html" code={frameCode(sandbox)} /> },
        { label: 'Skript', content: <MiniCode lang="text" code={RIGHTS_SCRIPT} label="Testskript im iframe" /> },
      ]}
    >
      {frame}
      <Facts items={[fact('Formular absenden', 'form'), fact('Fenster öffnen', 'popup'), fact('Dialog zeigen', 'modal')]} />
    </MiniPlayground>
  );
}

/* ---------- 2. Was ein Skript in der Sandbox erreicht ---------- */

export function SandboxOriginDemo() {
  const [scripts, setScripts] = useState(true);
  const [run, setRun] = useState(0);
  const { frame, m, sandbox } = useSandboxLab({
    title: 'Testdokument mit Skript',
    flags: scripts ? ['allow-scripts'] : [],
    run,
    script: ORIGIN_SCRIPT,
  });
  const value = (id: Id) => (scripts ? (m.inside[id] ?? 'misst …') : 'nicht gelesen');

  return (
    <MiniPlayground
      title="Was erreicht das Skript im iframe?"
      task="Das iframe kommt von dieser Seite. Lies, was sein Skript trotzdem nicht darf."
      onReset={() => {
        setScripts(true);
        setRun((r) => r + 1);
      }}
      controls={<Toggle label="allow-scripts" checked={scripts} onChange={setScripts} />}
      result={
        scripts
          ? 'Das Skript läuft, aber mit einer opaken Herkunft. An Speicher und Seite kommt es nicht heran.'
          : 'Kein Skript läuft, auch kein onclick im HTML. Das ist die strengste Einstellung.'
      }
      details={[
        { label: 'iframe', content: <MiniCode lang="html" code={frameCode(sandbox)} /> },
        { label: 'Skript', content: <MiniCode lang="text" code={ORIGIN_SCRIPT} label="Testskript im iframe" /> },
        {
          label: 'Meldungen',
          content: (
            <p>
              Das Skript schickt seine Ergebnisse per <code>postMessage</code>. Bei der Seite kommen sie mit{' '}
              <code>event.origin</code> {m.msgOrigin === null ? '…' : <code>{JSON.stringify(m.msgOrigin)}</code>} an. Deshalb prüft sie{' '}
              <code>event.source</code>.
            </p>
          ),
        },
      ]}
    >
      {frame}
      <Facts
        items={[
          { label: 'self.origin', value: m.inside.origin && scripts ? JSON.stringify(m.inside.origin) : value('origin') },
          { label: 'localStorage', value: value('storage') },
          { label: 'document.cookie', value: value('cookie') },
          { label: 'parent.document', value: value('parentDoc') },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. Die gefährliche Kombination ---------- */

export function SandboxComboDemo() {
  const [scripts, setScripts] = useState(true);
  const [sameOrigin, setSameOrigin] = useState(false);
  const [run, setRun] = useState(0);
  const flags: Flag[] = [];
  if (scripts) flags.push('allow-scripts');
  if (sameOrigin) flags.push('allow-same-origin');
  const { frame, m, blocked, sandbox } = useSandboxLab({ title: 'Testdokument mit und ohne Skript', flags, run });

  return (
    <MiniPlayground
      title="Skripte oder gleiche Herkunft?"
      task="Schalte erst nur eins von beiden ein, dann beide."
      onReset={() => {
        setScripts(true);
        setSameOrigin(false);
        setRun((r) => r + 1);
      }}
      controls={
        <>
          <Toggle label="allow-scripts" checked={scripts} onChange={setScripts} />
          <Toggle label="allow-same-origin" checked={sameOrigin} onChange={setSameOrigin} />
        </>
      }
      result={
        blocked
          ? 'Beides zusammen hebt die Sandbox praktisch auf, weil der Inhalt von dieser Seite stammt.'
          : scripts
            ? 'Das Skript läuft. Dafür sind Seite und iframe füreinander gesperrt.'
            : sameOrigin
              ? 'Kein Skript läuft. Dafür darf die Seite hineinschauen und den Text lesen.'
              : 'Kein Skript läuft, und die Seite kann nicht hineinschauen.'
      }
      details={[{ label: 'iframe', content: <MiniCode lang="html" code={frameCode(sandbox)} /> }]}
    >
      {blocked ? (
        <div className="sbx-blocked">
          <p>
            <strong>Das iframe wird nicht geladen.</strong>
          </p>
          <p>
            Das Skript hätte die Herkunft dieser Seite. Es könnte sein <code>sandbox</code>-Attribut entfernen und sich ohne Sperren neu laden.
          </p>
        </div>
      ) : (
        <>
          {frame}
          <Facts
            items={[
              { label: 'Skript im iframe', value: scriptState(m) },
              { label: 'contentDocument', value: m.doc ?? 'misst …' },
              { label: 'Text, den die Seite liest', value: m.text ?? (m.doc ? 'nicht lesbar' : 'misst …') },
            ]}
          />
        </>
      )}
    </MiniPlayground>
  );
}
