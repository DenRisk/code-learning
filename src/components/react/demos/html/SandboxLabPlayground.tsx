'use client';

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/iframe-sandbox.css';

// Sandbox-Labor: Ein srcdoc-iframe mit einstellbaren sandbox-Flags und einem FESTEN Testskript.
// Sicherheitsregeln dieser Demo:
// - Es läuft nur das Skript unten. Keine Eingabe der Besucher landet im iframe.
// - allow-scripts und allow-same-origin werden nie zusammen gerendert. Ein srcdoc-Dokument hätte sonst
//   die Herkunft dieser Seite und könnte sein eigenes sandbox-Attribut entfernen (Warnung der Spezifikation).
// - Das Skript meldet Ergebnisse per postMessage. Die Seite nimmt nur Nachrichten an, deren event.source
//   das contentWindow genau dieses iframes ist.
// - Nichts navigiert die Hauptseite. Popups schließt das Skript sofort wieder. confirm() läuft nur nach einem Klick.

type Flag = 'allow-scripts' | 'allow-forms' | 'allow-modals' | 'allow-popups' | 'allow-same-origin';

const FLAGS: { flag: Flag; hint: string }[] = [
  { flag: 'allow-scripts', hint: 'JavaScript im iframe' },
  { flag: 'allow-forms', hint: 'Formulare dürfen absenden' },
  { flag: 'allow-modals', hint: 'alert(), confirm(), prompt(), print()' },
  { flag: 'allow-popups', hint: 'window.open(), target="_blank"' },
  { flag: 'allow-same-origin', hint: 'echte Herkunft statt opaker Herkunft' },
];

type Flags = Record<Flag, boolean>;

const DEFAULT_FLAGS: Flags = {
  'allow-scripts': true,
  'allow-forms': false,
  'allow-modals': false,
  'allow-popups': false,
  'allow-same-origin': false,
};

/** Ids der Meldungen aus dem iframe. Alles andere wird ignoriert. */
const INSIDE_IDS = ['script', 'origin', 'storage', 'cookie', 'parentDoc', 'form', 'popup', 'modal'] as const;
type InsideId = (typeof INSIDE_IDS)[number];

// Das Testskript. Es ist fest und wird nur mit der Herkunft dieser Seite ergänzt (für targetOrigin).
const SCRIPT = `(function () {
  var PARENT = __PARENT_ORIGIN__;
  // Ergebnisse an die Lern-Seite. targetOrigin ist ihre Herkunft, nicht "*".
  function send(id, value) {
    parent.postMessage({ lab: 'sbx', id: id, value: value }, PARENT);
  }
  // Fehler abfangen und nur ihren Namen melden (z.B. SecurityError)
  function probe(fn) {
    try { return fn(); } catch (e) { return 'wirft ' + e.name; }
  }
  document.getElementById('status').textContent = 'Skript läuft.';
  send('script', 'läuft');
  send('origin', String(self.origin));
  send('storage', probe(function () { void localStorage.length; return 'lesbar'; }));
  send('cookie', probe(function () {
    return document.cookie === '' ? 'leerer String' : 'String mit Inhalt';
  }));
  send('parentDoc', probe(function () { void parent.document.title; return 'lesbar'; }));

  // Formular: Feuert das submit-Event? preventDefault verhindert jede Navigation.
  var form = document.getElementById('f');
  var fired = false;
  form.addEventListener('submit', function (e) { fired = true; e.preventDefault(); });
  form.requestSubmit();
  send('form', fired ? 'submit-Event feuerte' : 'kein submit-Event');

  // Popup nur nach Klick (braucht eine Nutzeraktivierung) und sofort wieder schließen
  document.getElementById('popup').addEventListener('click', function () {
    var w = probe(function () {
      return window.open('about:blank', '_blank', 'popup,width=320,height=200');
    });
    if (w && typeof w === 'object') {
      w.close();
      send('popup', 'Fenster geöffnet und geschlossen');
    } else {
      send('popup', typeof w === 'string' ? w : 'null (blockiert)');
    }
  });

  // confirm() nur nach Klick: Mit allow-modals erscheint ein echter Dialog
  document.getElementById('modal').addEventListener('click', function () {
    var t = performance.now();
    var answer = confirm('Dieser Dialog kommt aus dem iframe. OK oder Abbrechen schließt ihn.');
    var ms = Math.round(performance.now() - t);
    send('modal', !answer && ms < 50 ? 'sofort false: blockiert' : 'Dialog erschien');
  });
})();`;

/** srcdoc des Testdokuments. Ohne Skripting zeigt noscript einen Hinweis und versteckt die Knöpfe. */
function buildSrcdoc(parentOrigin: string) {
  const script = SCRIPT.replace('__PARENT_ORIGIN__', JSON.stringify(parentOrigin));
  return `<!doctype html><html lang="de"><head><meta charset="utf-8">
<style>
:root{color-scheme:light;font:15px/1.45 system-ui,sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:12px 14px}
p{margin:0 0 8px}
#status{font-weight:700}
.btns{display:flex;flex-wrap:wrap;gap:8px}
button{font:inherit;padding:6px 12px;border:1px solid #6b5a73;border-radius:8px;background:#f4f1f5;color:#1e1226;cursor:pointer}
:focus-visible{outline:3px solid #2f6fbf;outline-offset:2px}
.ns{color:#5b4a63}
</style>
<noscript><style>.btns{display:none}</style></noscript>
</head><body>
<p id="status">Skript lief nicht.</p>
<noscript><p class="ns">noscript ist sichtbar: Skripting ist in diesem Dokument aus.</p></noscript>
<form id="f" action="about:blank" hidden></form>
<div class="btns">
<button type="button" id="popup">window.open() testen</button>
<button type="button" id="modal">confirm() testen</button>
</div>
<script>
${script}
</script>
</body></html>`;
}

/** Sandbox-Wert in fester Reihenfolge */
const sandboxValue = (f: Flags) =>
  FLAGS.map((x) => x.flag)
    .filter((k) => f[k])
    .join(' ');

interface Outside {
  contentDocument: string;
  windowOrigin: string;
  noscript: string;
  status: string;
}

interface Measured {
  /** Zu welchem iframe (key) die Werte gehören */
  key: string;
  inside: Partial<Record<InsideId, string>>;
  msgOrigin: string | null;
  outside: Outside | null;
  settled: boolean;
}

const emptyMeasured = (key: string): Measured => ({ key, inside: {}, msgOrigin: null, outside: null, settled: false });

interface Row {
  key: string;
  label: ReactNode;
  where: 'innen' | 'außen';
  expected: string;
  measured: string;
  /** false: (noch) kein Vergleich möglich */
  comparable: boolean;
  why: ReactNode;
  /** Eigener Hinweis, falls Messung und Erwartung abweichen */
  diffHint?: string;
}

const C = ({ children }: { children: ReactNode }) => <code>{children}</code>;

/** Playground: Welche Fähigkeiten nimmt sandbox einem srcdoc-iframe? */
export default function SandboxLabPlayground() {
  const [flags, setFlags] = useState<Flags>(DEFAULT_FLAGS);
  const [run, setRun] = useState(0);
  const [mounted, setMounted] = useState(false);
  const [parentOrigin, setParentOrigin] = useState('');
  const [meas, setMeas] = useState<Measured>(() => emptyMeasured(''));
  const [ignored, setIgnored] = useState(0);
  const frameRef = useRef<HTMLIFrameElement>(null);
  const settleTimer = useRef<number | undefined>(undefined);

  const blocked = flags['allow-scripts'] && flags['allow-same-origin'];
  const sandbox = sandboxValue(flags);
  // Jede Änderung erzeugt ein neues iframe (key). Messwerte gehören immer zu genau einem key.
  const frameKey = `${sandbox}|${run}`;
  const keyRef = useRef(frameKey);
  useEffect(() => {
    keyRef.current = frameKey;
  }, [frameKey]);
  const update = useCallback((key: string, patch: Partial<Omit<Measured, 'key'>>) => {
    setMeas((cur) => ({ ...(cur.key === key ? cur : emptyMeasured(key)), ...patch, key }));
  }, []);
  const current = meas.key === frameKey ? meas : emptyMeasured(frameKey);
  const { inside, msgOrigin, outside, settled } = current;

  // Erst nach dem Einhängen rendern: Ein iframe aus dem statischen HTML könnte seine Meldungen
  // senden, bevor React den message-Listener angehängt hat.
  useEffect(() => {
    setMounted(true);
    setParentOrigin(window.location.origin);
  }, []);

  // Nachrichten nur von genau diesem iframe annehmen
  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      const frame = frameRef.current;
      if (!frame || event.source !== frame.contentWindow) {
        // Fremde Nachrichten (andere iframes, Erweiterungen) zählen wir nur
        if ((event.data as { lab?: string } | null)?.lab === 'sbx') setIgnored((n) => n + 1);
        return;
      }
      const data = event.data as { lab?: unknown; id?: unknown; value?: unknown } | null;
      if (!data || data.lab !== 'sbx' || typeof data.id !== 'string' || typeof data.value !== 'string') return;
      if (!(INSIDE_IDS as readonly string[]).includes(data.id)) return;
      const id = data.id as InsideId;
      const value = data.value.slice(0, 80);
      const key = frame.dataset.key ?? '';
      setMeas((cur) => {
        const base = cur.key === key ? cur : emptyMeasured(key);
        return { ...base, msgOrigin: event.origin, inside: { ...base.inside, [id]: value } };
      });
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  useEffect(() => {
    window.clearTimeout(settleTimer.current);
  }, [frameKey]);
  useEffect(() => () => window.clearTimeout(settleTimer.current), []);

  /** Von außen lesen, was die Lern-Seite über das iframe erfahren darf */
  const readOutside = useCallback(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const key = frame.dataset.key ?? '';
    let contentDocument: string;
    let doc: Document | null = null;
    try {
      doc = frame.contentDocument;
      contentDocument = doc ? 'Document' : 'null';
    } catch (e) {
      contentDocument = `wirft ${(e as Error).name}`;
    }
    let windowOrigin: string;
    try {
      windowOrigin = String((frame.contentWindow as Window).origin);
    } catch (e) {
      windowOrigin = `wirft ${(e as Error).name}`;
    }
    let noscript = 'nicht lesbar';
    let status = 'nicht lesbar';
    if (doc) {
      // Ohne Skripting parst der Browser den Inhalt von noscript als Elemente, mit Skripting als Text
      const ns = doc.querySelector('body noscript');
      noscript = ns ? (ns.firstElementChild ? 'als Elemente geparst' : 'als Text geparst') : 'nicht gefunden';
      status = doc.getElementById('status')?.textContent ?? 'nicht gefunden';
    }
    update(key, { outside: { contentDocument, windowOrigin, noscript, status } });
    return key;
  }, [update]);

  const onLoad = useCallback(() => {
    readOutside();
    window.clearTimeout(settleTimer.current);
    // Meldungen aus dem Skript kommen asynchron. Nach einer kurzen Pause gilt: Was fehlt, kam nicht.
    // setTimeout statt requestAnimationFrame: läuft auch in Hintergrund-Tabs.
    settleTimer.current = window.setTimeout(() => {
      const key = readOutside();
      if (key !== undefined && key === keyRef.current) update(key, { settled: true });
    }, 600);
  }, [readOutside, update]);

  const set = (flag: Flag) => (v: boolean) => setFlags((f) => ({ ...f, [flag]: v }));
  const reset = () => {
    setFlags(DEFAULT_FLAGS);
    setRun((r) => r + 1);
    setIgnored(0);
  };

  const scripts = flags['allow-scripts'];
  const sameOrigin = flags['allow-same-origin'];
  const scriptRan = inside.script === 'läuft';

  /** Messwert für Tests im iframe */
  const inMeasured = (id: InsideId, clickHint?: string) => {
    const v = inside[id];
    if (v) return v;
    if (!settled) return 'misst …';
    if (!scriptRan) return 'nicht messbar: Skript lief nicht';
    return clickHint ?? 'keine Meldung';
  };

  const rows: Row[] = [
    {
      key: 'script',
      label: 'Skript im iframe',
      where: 'innen',
      expected: scripts ? 'läuft' : 'läuft nicht',
      // Keine Meldung nach dem Laden plus kurzer Pause: Das Skript lief nicht
      measured: inside.script ?? (settled ? 'läuft nicht' : 'misst …'),
      comparable: settled || !!inside.script,
      why: scripts ? (
        <>
          <C>allow-scripts</C> hebt das Flag „sandboxed scripts“ auf.
        </>
      ) : (
        <>
          Ohne <C>allow-scripts</C> ist Skripting im Dokument aus. Auch <C>onclick</C> und <C>javascript:</C>-Links laufen nicht.
        </>
      ),
    },
    {
      key: 'origin',
      label: <C>self.origin</C>,
      where: 'innen',
      expected: scripts ? 'null' : '–',
      measured: scripts ? inMeasured('origin') : '–',
      comparable: scripts && !!inside.origin,
      why: (
        <>
          Ohne <C>allow-same-origin</C> bekommt das Dokument eine neue <strong>opake Herkunft</strong>. Als Text heißt sie <C>"null"</C>.
        </>
      ),
    },
    {
      key: 'storage',
      label: <C>localStorage</C>,
      where: 'innen',
      expected: scripts ? 'wirft SecurityError' : '–',
      measured: scripts ? inMeasured('storage') : '–',
      comparable: scripts && !!inside.storage,
      why: <>Laut Spezifikation wirft der Zugriff bei opaker Herkunft einen SecurityError.</>,
    },
    {
      key: 'cookie',
      label: <C>document.cookie</C>,
      where: 'innen',
      expected: scripts ? 'wirft SecurityError' : '–',
      measured: scripts ? inMeasured('cookie') : '–',
      comparable: scripts && !!inside.cookie,
      why: (
        <>
          Die Spezifikation nennt diesen Fall in einer Notiz: in einer Sandbox mit opaker Herkunft SecurityError beim Lesen und Schreiben. Sonderfall: Der Algorithmus selbst prüft vorher, ob das Dokument „cookie-avers“ ist (kein HTTP(S)-URL, wie <C>about:srcdoc</C>) und liefert dann einen leeren String. Weicht dein Browser ab, siehst du hier einen Hinweis.
        </>
      ),
    },
    {
      key: 'parentDoc',
      label: <C>parent.document</C>,
      where: 'innen',
      expected: scripts ? 'wirft SecurityError' : '–',
      measured: scripts ? inMeasured('parentDoc') : '–',
      comparable: scripts && !!inside.parentDoc,
      why: <>Opak heißt: nie gleiche Herkunft, auch nicht mit der eigenen Eltern-Seite. Nur wenige Eigenschaften wie <C>postMessage</C> gehen über die Grenze.</>,
    },
    {
      key: 'form',
      label: <C>form.requestSubmit()</C>,
      where: 'innen',
      expected: !scripts ? '–' : flags['allow-forms'] ? 'submit-Event feuerte' : 'kein submit-Event',
      measured: scripts ? inMeasured('form') : '–',
      comparable: scripts && !!inside.form,
      why: (
        <>
          Ohne <C>allow-forms</C> bricht der Submit-Algorithmus ganz am Anfang ab, noch vor Validierung und <C>submit</C>-Event. Das Skript ruft <C>preventDefault()</C> auf, es navigiert also nichts.
        </>
      ),
    },
    {
      key: 'popup',
      label: (
        <>
          <C>window.open()</C> nach Klick
        </>
      ),
      where: 'innen',
      expected: !scripts ? '–' : flags['allow-popups'] ? 'Fenster geöffnet und geschlossen' : 'null (blockiert)',
      measured: scripts ? inMeasured('popup', 'noch nicht geklickt') : '–',
      comparable: scripts && !!inside.popup,
      diffHint: 'null trotz allow-popups: Vermutlich hat der Popup-Blocker deines Browsers das Fenster verhindert. Die Sandbox war es dann nicht.',
      why: (
        <>
          Klick auf „window.open() testen“ im iframe. Ohne <C>allow-popups</C> liefert <C>window.open()</C> <C>null</C>. Mit dem Flag öffnet sich kurz ein leeres Fenster, das das Skript sofort schließt. Es erbt die Sandbox, solange <C>allow-popups-to-escape-sandbox</C> fehlt.
        </>
      ),
    },
    {
      key: 'modal',
      label: (
        <>
          <C>confirm()</C> nach Klick
        </>
      ),
      where: 'innen',
      expected: !scripts ? '–' : flags['allow-modals'] ? 'Dialog erschien' : 'sofort false: blockiert',
      measured: scripts ? inMeasured('modal', 'noch nicht geklickt') : '–',
      comparable: scripts && !!inside.modal,
      why: (
        <>
          Nur nach deinem Klick auf „confirm() testen“, weil ein echter Dialog die Seite blockiert. Ohne <C>allow-modals</C> kehrt <C>confirm()</C> sofort mit <C>false</C> zurück. Gemessen wird die Dauer des Aufrufs.
        </>
      ),
    },
    {
      key: 'msgOrigin',
      label: (
        <>
          <C>event.origin</C> der Meldungen
        </>
      ),
      where: 'außen',
      expected: scripts ? '"null"' : '–',
      measured: !scripts ? '–' : msgOrigin !== null ? JSON.stringify(msgOrigin) : settled ? 'keine Meldung' : 'misst …',
      comparable: scripts && msgOrigin !== null,
      why: (
        <>
          Jedes sandboxed iframe ohne <C>allow-same-origin</C> sendet mit <C>"null"</C>. Deshalb prüft die Seite <C>event.source === iframe.contentWindow</C>, nicht nur die Herkunft.
        </>
      ),
    },
    {
      key: 'contentDocument',
      label: <C>iframe.contentDocument</C>,
      where: 'außen',
      expected: sameOrigin ? 'Document' : 'null',
      measured: outside?.contentDocument ?? 'misst …',
      comparable: !!outside,
      why: sameOrigin ? (
        <>
          Mit <C>allow-same-origin</C> hat das srcdoc-Dokument die Herkunft dieser Seite. Die Seite darf hineinschauen, wie bei der Vorschau in den anderen Lektionen.
        </>
      ) : (
        <>Bei fremder (hier: opaker) Herkunft liefert der Getter <C>null</C>.</>
      ),
    },
    {
      key: 'windowOrigin',
      label: <C>iframe.contentWindow.origin</C>,
      where: 'außen',
      expected: sameOrigin ? parentOrigin || 'Herkunft dieser Seite' : 'wirft SecurityError',
      measured: outside?.windowOrigin ?? 'misst …',
      comparable: !!outside && !!parentOrigin,
      why: <>Über die Herkunftsgrenze hinweg erlaubt ein WindowProxy nur wenige Eigenschaften. <C>origin</C> gehört nicht dazu.</>,
    },
    {
      key: 'noscript',
      label: (
        <>
          <C>noscript</C> im iframe
        </>
      ),
      where: 'außen',
      expected: sameOrigin ? (scripts ? 'als Text geparst' : 'als Elemente geparst') : 'nicht lesbar',
      measured: outside?.noscript ?? 'misst …',
      comparable: !!outside,
      why: (
        <>
          Lesbar nur mit <C>allow-same-origin</C>. Ist Skripting aus, parst der Browser den Inhalt von <C>noscript</C> als Elemente und zeigt ihn an.
        </>
      ),
    },
  ];

  const differs = (r: Row) => r.comparable && r.measured !== r.expected;
  const diffCount = blocked ? 0 : rows.filter(differs).length;

  const srcdoc = parentOrigin ? buildSrcdoc(parentOrigin) : '';
  const iframeCode = `<iframe
  title="Sandbox-Labor: Testdokument"
  sandbox="${sandbox}"
  srcdoc="…Testdokument mit festem Skript…"></iframe>`;

  const preview = blocked ? (
    <div className="sbx-blocked" role="note" aria-label="Kombination wird nicht gerendert">
      <p className="sbx-blocked-head">Diese Kombination rendert das Labor nicht.</p>
      <p>
        <C>allow-scripts</C> plus <C>allow-same-origin</C> auf einem srcdoc-Dokument heißt: Skripte laufen, und das Dokument hat die{' '}
        <strong>Herkunft dieser Seite</strong>. Die Spezifikation warnt genau davor: Die eingebettete Seite kann ihr eigenes{' '}
        <C>sandbox</C>-Attribut entfernen und sich neu laden. Dann ist sie gar nicht mehr in einer Sandbox.
      </p>
      <pre className="sbx-pre" tabIndex={0} role="region" aria-label="Beispielcode, wird nicht ausgeführt">
        <code>{`// Würde im iframe laufen (nur als Text gezeigt):
const me = window.frameElement;   // gleiche Herkunft: erlaubt
me.removeAttribute('sandbox');
location.reload();                // neu laden, jetzt ohne Sandbox
// oder direkt: parent.document, parent.localStorage …`}</code>
      </pre>
      <p>
        Sicher ist die Kombination nur, wenn der Inhalt von einer <strong>anderen Herkunft</strong> kommt, z.B. einer eigenen Domain für fremde Inhalte. Dann kommt das Skript gar nicht an das iframe-Element heran.
      </p>
    </div>
  ) : (
    <div className="sbx-stage">
      {mounted && parentOrigin ? (
        <iframe
          key={frameKey}
          ref={frameRef}
          data-key={frameKey}
          className="pg-frame sbx-frame"
          title="Sandbox-Labor: Testdokument"
          sandbox={sandbox}
          srcDoc={srcdoc}
          onLoad={onLoad}
        />
      ) : (
        <p className="sbx-wait">Labor wird vorbereitet …</p>
      )}
      <button type="button" className="btn btn-ghost sbx-rerun" onClick={() => setRun((r) => r + 1)}>
        iframe neu laden und neu messen
      </button>
    </div>
  );

  const aside = blocked ? null : (
    <div className="sbx-results">
      <p className="sbx-summary" role="status">
        {!settled
          ? 'Misst …'
          : diffCount === 0
            ? 'Alle Messwerte passen zur Spezifikation.'
            : `${diffCount} ${diffCount === 1 ? 'Messwert weicht' : 'Messwerte weichen'} von der Erwartung ab (siehe Hinweis).`}
      </p>
      <ul className="sbx-list">
        {rows.map((r) => (
          <li key={r.key} className={`sbx-row${differs(r) ? ' is-diff' : ''}`}>
            <div className="sbx-row-head">
              <span className="sbx-test">{r.label}</span>
              <span className="sbx-where">{r.where === 'innen' ? 'im iframe gemessen' : 'von außen gelesen'}</span>
            </div>
            <dl className="sbx-vals">
              <div>
                <dt>Laut Spezifikation</dt>
                <dd>{r.expected}</dd>
              </div>
              <div>
                <dt>Gemessen</dt>
                <dd>{r.measured}</dd>
              </div>
            </dl>
            <p className="sbx-why">{r.why}</p>
            {differs(r) && (
              <p className="sbx-diff">
                <strong>Hinweis:</strong>{' '}
                {r.diffHint ??
                  'Dein Browser weicht hier von der Erwartung ab. Das kann an einer Browser-Eigenheit liegen oder an einer Vereinfachung in dieser Demo.'}
              </p>
            )}
          </li>
        ))}
      </ul>
      {ignored > 0 && (
        <p className="sbx-ignored">
          {ignored} Meldung(en) mit passendem Format, aber falschem <C>event.source</C> ignoriert (z.B. von einem alten iframe).
        </p>
      )}
    </div>
  );

  return (
    <Playground
      title="Sandbox-Labor"
      previewLabel="iframe mit festem Testskript"
      task={
        <p>
          Schalte sandbox-Flags an und aus. Bei jeder Änderung entsteht ein neues iframe, denn neue Flags gelten laut Spezifikation erst beim nächsten Laden. Ein festes Skript im iframe prüft, was es darf, und meldet es per <C>postMessage</C>. Die Seite liest außerdem von außen, was sie über das iframe erfährt. Die Knöpfe im iframe testen Popups und Dialoge erst auf deinen Klick.
        </p>
      }
      controls={
        <>
          {FLAGS.map(({ flag, hint }) => (
            <Toggle key={flag} label={flag} hint={hint} checked={flags[flag]} onChange={set(flag)} />
          ))}
        </>
      }
      preview={preview}
      aside={aside}
      code={[{ lang: 'html', code: iframeCode, label: 'Aktuelles iframe' }, { lang: 'html', code: `<script>\n${SCRIPT}\n</script>`, label: 'Testskript im iframe (fest)' }]}
      result={
        blocked ? (
          <p>
            Kein iframe: <C>allow-scripts</C> und <C>allow-same-origin</C> sind beide an. Bei gleicher Herkunft hebt diese Kombination die Sandbox praktisch auf.
          </p>
        ) : (
          <p>
            {sandbox === '' ? (
              <>
                <C>sandbox=""</C>: alle Einschränkungen aktiv.
              </>
            ) : (
              <>
                <C>sandbox="{sandbox}"</C>: Diese Flags heben je eine Einschränkung auf, alle anderen bleiben.
              </>
            )}{' '}
            {scripts
              ? scriptRan
                ? 'Das Skript läuft, aber in einer opaken Herkunft: kein Speicher, kein Zugriff auf die Eltern-Seite.'
                : settled
                  ? 'Das Skript hat sich nicht gemeldet.'
                  : ''
              : sameOrigin
                ? `Kein Skript im iframe. Dafür darf diese Seite hineinschauen: Der Status im iframe lautet „${outside?.status ?? '…'}“. So arbeitet die Vorschau in den anderen Lektionen.`
                : 'Kein Skript im iframe, und diese Seite kann nicht hineinschauen. Das ist die strengste Einstellung.'}
          </p>
        )
      }
      note={
        <>
          Gemessen in deinem Browser. Nicht getestet werden <C>allow-top-navigation</C> und Downloads, weil sie die Seite verlassen oder Dateien speichern würden. Die Erwartungen sind aus der HTML-Spezifikation abgeleitet und vereinfacht.
        </>
      }
      onReset={reset}
    />
  );
}
