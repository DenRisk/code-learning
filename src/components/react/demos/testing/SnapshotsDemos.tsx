'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import { SHOTS } from './snapshots-bilder';
import '../../../../styles/demos/testing-snapshots.css';

// Drei Demos zur Lektion „Snapshots und Bildvergleiche“. Meldungen, Diffs, Pixelzahlen und Screenshots
// stammen aus Läufen mit Vitest 5.1.2 (gekürzt).

const MODEL = 'Vereinfachtes Modell: Die Testanzeige ist nachgebaut, die Meldungen sind aus Vitest übernommen und gekürzt.';

function Lines({ lines }: { lines: readonly string[] }) {
  return (
    <span className="tsna-lines">
      {lines.map((l, i) => (
        <span key={i}>{l}</span>
      ))}
    </span>
  );
}

/* ---------- 1. Snapshot-Datei: lokal, mit -u und in der CI ---------- */

type FileCase = 'missing' | 'same' | 'changed' | 'obsolete';
type RunMode = 'local' | 'update' | 'ci';

const NOW: Record<FileCase, string | null> = { missing: 'Total: 50.96', same: 'Total: 50.96', changed: 'Total: 51.96', obsolete: null };
const STORED: Record<FileCase, string | null> = { missing: null, same: 'Total: 50.96', changed: 'Total: 50.96', obsolete: 'Total: 50.96' };

const FILE_OPTIONS: { value: FileCase; label: string }[] = [
  { value: 'missing', label: 'Der Test ist neu' },
  { value: 'same', label: 'Die Ausgabe ist gleich geblieben' },
  { value: 'changed', label: 'Die Ausgabe hat sich geändert' },
  { value: 'obsolete', label: 'Der Test wurde gelöscht' },
];

const FILE_TEXT: Record<FileCase, Record<RunMode, ReactNode>> = {
  missing: {
    local: <>Vitest legt den Eintrag an, der Test ist grün. Geprüft wurde noch nichts.</>,
    update: <>Wie ohne <code>-u</code>: Vitest legt den Eintrag an.</>,
    ci: <>In der CI schreibt Vitest nichts. Hier hat jemand vergessen, die Datei zu committen.</>,
  },
  same: {
    local: <>Ausgabe und Datei stimmen überein.</>,
    update: <>Es gibt nichts zu aktualisieren.</>,
    ci: <>Ausgabe und Datei stimmen überein.</>,
  },
  changed: {
    local: <>Rot, und die Datei bleibt, wie sie ist. Du entscheidest, ob die neue Summe stimmt.</>,
    update: <>Grün, weil Vitest die neue Ausgabe übernimmt. Ob sie stimmt, prüft dabei niemand.</>,
    ci: <>Rot wie auf deinem Rechner. Die Datei bleibt unverändert.</>,
  },
  obsolete: {
    local: <>Der Eintrag ist übrig. Vitest nennt ihn „obsolete“, der Lauf bleibt aber grün.</>,
    update: <>Vitest räumt den übrigen Eintrag weg.</>,
    ci: <>Ein übriger Eintrag macht den Lauf in der CI rot.</>,
  },
};

/** Regeln von `update`: lokal „new“, mit -u „all“, in der CI „none“ */
function runSnapshot(id: FileCase, mode: RunMode): { after: string | null; ok: boolean; message?: ReactNode } {
  const now = NOW[id];
  const stored = STORED[id];
  if (mode === 'update') return { after: now, ok: true };
  if (now === stored) return { after: stored, ok: true };
  if (now === null) return { after: stored, ok: mode !== 'ci', message: mode === 'ci' ? 'Obsolete snapshots found when no snapshot update is expected.' : undefined };
  if (stored === null) return mode === 'ci' ? { after: null, ok: false, message: 'Snapshot `prints the receipt 1` mismatched' } : { after: now, ok: true };
  return { after: stored, ok: false, message: <Lines lines={[`- ${stored}`, `+ ${now}`]} /> };
}

export function SnapshotDateiDemo() {
  const [id, setId] = useState<FileCase>('missing');
  const [mode, setMode] = useState<RunMode>('local');
  const { after, ok, message } = runSnapshot(id, mode);
  const box = (label: string, text: string | null) => (
    <div className="tsna-file">
      <span>{label}</span>
      <code data-empty={text === null}>{text ?? 'kein Eintrag'}</code>
    </div>
  );
  return (
    <MiniPlayground
      title="Lokal, mit -u, in der CI"
      task="Vergleiche die drei Läufe."
      onReset={() => {
        setId('missing');
        setMode('local');
      }}
      controls={
        <>
          <Select label="Situation" value={id} options={FILE_OPTIONS} onChange={setId} />
          <Segmented
            label="Lauf"
            value={mode}
            options={[
              { value: 'local', label: 'lokal' },
              { value: 'update', label: 'lokal, -u' },
              { value: 'ci', label: 'CI' },
            ]}
            onChange={setMode}
          />
        </>
      }
      result={FILE_TEXT[id][mode]}
      details={[{ label: 'Hinweis', content: <p className="tsna-note">{MODEL}</p> }]}
    >
      <div className="tsna-files">
        {box('Datei vorher', STORED[id])}
        {box('Datei nachher', after)}
      </div>
      <TestReport tests={[{ name: id === 'obsolete' ? 'receipt.test.ts' : 'prints the receipt', status: ok ? 'pass' : 'fail', message }]} label="Testlauf" />
    </MiniPlayground>
  );
}

/* ---------- 2. Snapshot oder gezielte Prüfung ---------- */

type Change = 'none' | 'class' | 'type' | 'text';

const CHANGE_OPTIONS: { value: Change; label: string }[] = [
  { value: 'none', label: 'Nichts' },
  { value: 'class', label: 'Neue CSS-Klasse am Knopf' },
  { value: 'type', label: 'Knopf bekommt type="button"' },
  { value: 'text', label: 'Prozentzeichen vergessen' },
];

const BUTTON_ATTR: Record<Change, string> = { none: '', class: ' class="primary"', type: ' type="button"', text: '' };

/** Das Formular aus der Lektion, dazu die gewählte Änderung */
function mountCoupon(root: HTMLElement, check: (code: string) => Promise<number>, change: Change) {
  root.innerHTML = `
    <form>
      <label>Coupon code <input name="code" required autocomplete="off"></label>
      <button${BUTTON_ATTR[change]}>Apply</button>
      <p role="status"></p>
    </form>`;
  const form = root.querySelector('form')!;
  const status = root.querySelector('p')!;

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const code = String(new FormData(form).get('code'));
    const percent = await check(code);
    status.textContent = percent ? `${percent}${change === 'text' ? '' : '%'} off` : 'Unknown coupon';
  });
}

/** Nur die Zeile, die neu ist */
const HTML_DIFF: Record<Change, readonly string[]> = {
  none: [],
  class: ['+ class="primary"'],
  type: ['+ type="button"'],
  text: [],
};

const TWO_TESTS = `test('renders the coupon form', () => {
  mountCoupon(document.body, async () => 10);
  expect(document.body).toMatchSnapshot();
});

test('shows the discount', async () => {
  mountCoupon(document.body, async () => 10);
  // Code eintippen, auf Apply klicken
  const message = await screen.findByText('10% off');
  expect(message).toBeVisible();
});`;

interface FormRun {
  change: Change;
  /** HTML direkt nach dem Aufbau, das vergleicht der Snapshot */
  html: string;
  /** Text in der Statuszeile nach dem Klick, das vergleicht die gezielte Prüfung */
  status: string;
}

export function SnapshotOderPruefungDemo() {
  const root = useRef<HTMLDivElement>(null);
  const [change, setChange] = useState<Change>('none');
  const [updated, setUpdated] = useState(false);
  const [run, setRun] = useState<FormRun | null>(null);
  const [baseline, setBaseline] = useState<string | null>(null);

  // Beide Tests laufen wirklich: Formular aufbauen, HTML merken, Code eintragen, klicken, Status lesen
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let active = true;
    mountCoupon(el, async () => 10, 'none');
    setBaseline(el.innerHTML);
    mountCoupon(el, async () => 10, change);
    const html = el.innerHTML;
    el.querySelector('input')!.value = 'SAVE10';
    el.querySelector('button')!.click();
    const timer = setTimeout(() => {
      if (active) setRun({ change, html, status: el.querySelector('p')!.textContent ?? '' });
    });
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [change]);

  const done = run !== null && run.change === change;
  const snapshotOk = done && (updated || run.html === baseline);
  const checkOk = done && run.status === '10% off';
  const tests: TestCase[] = [
    {
      name: 'renders the coupon form (Snapshot)',
      status: !done ? 'open' : snapshotOk ? 'pass' : 'fail',
      message: done && !snapshotOk ? <Lines lines={HTML_DIFF[change]} /> : undefined,
    },
    {
      name: 'shows the discount (gezielt)',
      status: !done ? 'open' : checkOk ? 'pass' : 'fail',
      message:
        done && !checkOk ? (
          <Lines lines={['Unable to find an element with the text: 10% off']} />
        ) : undefined,
    },
  ];
  const canUpdate = done && !snapshotOk;

  const text: Record<Change, ReactNode> = {
    none: <>Beide Tests sind grün. Der Rabatt erscheint.</>,
    class: updated ? <>Hier war das richtig, denn die Änderung ist harmlos.</> : <>Fehlalarm: Das Formular funktioniert wie vorher.</>,
    type: updated ? (
      <>Der Snapshot ist grün, und der Fehler steht jetzt als erwartet in der Datei.</>
    ) : (
      <>Echter Fehler: Der Klick schickt nichts mehr ab. Aktualisiere jetzt den Snapshot.</>
    ),
    text: <>Echter Fehler. Der Snapshot kennt nur den Zustand vor dem Klick und bleibt grün.</>,
  };

  const choose = (next: Change) => {
    setChange(next);
    setUpdated(false);
  };

  return (
    <MiniPlayground
      title="Snapshot oder gezielt?"
      task="Welcher Test wird zu Recht rot?"
      onReset={() => choose('none')}
      controls={
        <>
          <Select label="Änderung" value={change} options={CHANGE_OPTIONS} onChange={choose} />
          <button type="button" className="tsna-btn" aria-disabled={!canUpdate} onClick={() => canUpdate && setUpdated(true)}>
            Snapshot aktualisieren (-u)
          </button>
        </>
      }
      result={text[change]}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={TWO_TESTS} label="Die beiden Tests" /> },
        { label: 'Hinweis', content: <p className="tsna-note">{MODEL} Das Formular ist echt und wird bei jeder Änderung neu aufgebaut und bedient.</p> },
      ]}
    >
      <div className="tsna-page" ref={root} lang="en" inert />
      <TestReport tests={tests} file="coupon.test.ts" />
    </MiniPlayground>
  );
}

/* ---------- 3. Bildvergleich mit Toleranz ---------- */

type Shot = 'tone' | 'font' | 'typo' | 'orange';
type Tolerance = '0' | '0.02' | '0.1';

const TOTAL_PIXELS = 160 * 48;

const SHOT_DATA: Record<Shot, { label: string; image: string; diff?: string; pixels: number; ratio: string; alt: string }> = {
  tone: { label: 'Etwas helleres Grün', image: SHOTS.tone, pixels: 0, ratio: '0', alt: 'Knopf „Apply“, etwas helleres Grün' },
  font: { label: 'Andere Schrift', image: SHOTS.font, diff: SHOTS.fontDiff, pixels: 111, ratio: '0.02', alt: 'Knopf „Apply“, kaum sichtbar andere Schrift' },
  typo: { label: 'Tippfehler im Text', image: SHOTS.typo, diff: SHOTS.typoDiff, pixels: 234, ratio: '0.04', alt: 'Knopf mit dem falschen Text „Aply“' },
  orange: { label: 'Falsche Farbe', image: SHOTS.orange, diff: SHOTS.orangeDiff, pixels: 7063, ratio: '0.92', alt: 'Knopf „Apply“ in Orange statt Grün' },
};

const SHOT_OPTIONS = (Object.keys(SHOT_DATA) as Shot[]).map((value) => ({ value, label: SHOT_DATA[value].label }));

function shotText(shot: Shot, ok: boolean): ReactNode {
  if (shot === 'tone') return <>Du siehst den Unterschied, Vitest nicht. Pro Pixel ist eine kleine Abweichung der Farbe erlaubt.</>;
  if (shot === 'font') return ok ? <>Die andere Schrift geht jetzt durch. Prüfe mit derselben Toleranz den Tippfehler.</> : <>Fehlalarm. So etwas passiert auf einem anderen Betriebssystem.</>;
  if (shot === 'typo') return ok ? <>Die Toleranz ist zu groß: Der Tippfehler rutscht durch.</> : <>Gefunden. Der Tippfehler ändert aber nur rund 3 % der Pixel, viel Abstand zur Schrift bleibt da nicht.</>;
  return <>Fast jeder Pixel ist anders. Das findet der Test mit jeder dieser Toleranzen.</>;
}

export function BildvergleichDemo() {
  const [shot, setShot] = useState<Shot>('font');
  const [tolerance, setTolerance] = useState<Tolerance>('0');
  const data = SHOT_DATA[shot];
  const ok = data.pixels <= Number(tolerance) * TOTAL_PIXELS;
  return (
    <MiniPlayground
      title="Erlaubte Abweichung"
      task="Lass die andere Schrift durch, aber nicht den Tippfehler."
      onReset={() => {
        setShot('font');
        setTolerance('0');
      }}
      controls={
        <>
          <Select label="Was ist anders?" value={shot} options={SHOT_OPTIONS} onChange={setShot} />
          <Segmented
            label="Erlaubte Pixel"
            value={tolerance}
            options={[
              { value: '0', label: 'keine' },
              { value: '0.02', label: '2 %' },
              { value: '0.1', label: '10 %' },
            ]}
            onChange={setTolerance}
          />
        </>
      }
      result={shotText(shot, ok)}
      details={[
        {
          label: 'Hinweis',
          content: (
            <p className="tsna-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Bilder (am Handy nur die Mitte des Knopfs) und Pixelzahlen stammen aus einem Lauf mit Vitest 5.1.2 in Chromium unter Windows. Der Anteil in der Meldung ist aufgerundet.
            </p>
          ),
        },
      ]}
    >
      <div className="tsna-shots">
        <figure>
          <figcaption>Referenz</figcaption>
          <img src={SHOTS.reference} width={160} height={48} alt="Grüner Knopf „Apply“" />
        </figure>
        <figure>
          <figcaption>Jetzt</figcaption>
          <img src={data.image} width={160} height={48} alt={data.alt} />
        </figure>
        <figure>
          <figcaption>Diff</figcaption>
          {data.diff ? <img src={data.diff} width={160} height={48} alt="Abweichende Pixel sind rot" /> : <span className="tsna-nodiff">kein Unterschied</span>}
        </figure>
      </div>
      <TestReport
        tests={[{ name: 'looks like a primary button', status: ok ? 'pass' : 'fail', message: ok ? undefined : `${data.pixels} pixels (ratio ${data.ratio}) differ.` }]}
        file="coupon.vrt.test.ts"
      />
    </MiniPlayground>
  );
}
