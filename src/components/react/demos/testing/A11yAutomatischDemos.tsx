'use client';

import { useState, type FormEvent, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import { TestReport, type TestCase } from '@/components/playground/TestReport';
import '../../../../styles/demos/testing-a11y-automatisch.css';

// Zwei Demos zur Lektion „Barrierefreiheit automatisch prüfen“. Alle Ergebnisse und Meldungen stammen aus Läufen
// mit Playwright 1.66 und axe-core 4.14 in Chromium, mit demselben HTML wie hier in den Formularen.

const stay = (event: FormEvent) => event.preventDefault();

/* ---------- 1. Wer merkt den Fehler? ---------- */

type FaultId = 'none' | 'label' | 'name' | 'div' | 'contrast' | 'order';
type CheckId = 'axe' | 'role' | 'keyboard';

const CHECK_NAMES: Record<CheckId, string> = {
  axe: 'has no axe violations',
  role: 'finds field and button by name',
  keyboard: 'reaches the button with Tab',
};

const FAULTS: Record<FaultId, { label: string; fails: Partial<Record<CheckId, string>>; text: ReactNode }> = {
  none: {
    label: 'Kein Fehler',
    fails: {},
    text: <>Alle drei sind grün, und hier stimmt es auch.</>,
  },
  label: {
    label: 'Absatz statt Label',
    fails: { axe: 'label: input', role: 'Error: element(s) not found' },
    text: <>Das Feld hat keinen Namen mehr. Das findet axe und auch die Suche nach dem Namen.</>,
  },
  name: {
    label: 'Falscher Name: „Search“',
    fails: { role: 'Error: element(s) not found' },
    text: (
      <>
        Unsichtbar steht <code>aria-label=&quot;Search&quot;</code> am Feld. axe genügt das: Ein Name ist da.
      </>
    ),
  },
  div: {
    label: 'div statt Knopf',
    fails: {
      role: 'Error: element(s) not found',
      keyboard: 'Expected: focused, Received: inactive',
    },
    text: <>Für axe ist das nur Text. Probiere es selbst: Mit der Tab-Taste kommst du nicht auf „Apply“.</>,
  },
  contrast: {
    label: 'Blasse Schrift',
    fails: { axe: 'color-contrast: label' },
    text: <>Nur axe misst Farben. Für Rolle, Name und Tastatur ist alles in Ordnung.</>,
  },
  order: {
    label: 'Reihenfolge per CSS gedreht',
    fails: {},
    text: (
      <>
        <strong>Zu Unrecht grün:</strong> „Apply“ steht vorn, Tab geht aber zuerst zum Feld. Das merkt nur ein Mensch.
      </>
    ),
  },
};

const FAULT_OPTIONS = (Object.keys(FAULTS) as FaultId[]).map((value) => ({ value, label: FAULTS[value].label }));

const CHECK_CODE = `// 1. axe
const { violations } = await new AxeBuilder({ page })
  .analyze();
// Regel und Selektor vergleichen
expect(found).toEqual([]);

// 2. Rolle und Name
const field = page.getByRole('textbox',
  { name: 'Coupon code' });
const apply = page.getByRole('button',
  { name: 'Apply' });
await expect(field).toBeVisible();
await expect(apply).toBeVisible();

// 3. Tastatur
await page.keyboard.press('Tab'); // Feld
await page.keyboard.press('Tab');
await expect(page.getByText('Apply'))
  .toBeFocused();`;

function CouponForm({ fault }: { fault: FaultId }) {
  const input = <input name="code" autoComplete="off" />;
  return (
    <form className="tax-form" data-order={fault === 'order' ? 'swapped' : undefined} onSubmit={stay} noValidate lang="en">
      <div className="tax-field" data-pale={fault === 'contrast' ? true : undefined}>
        {fault === 'label' ? (
          <>
            <p>Coupon code</p>
            {input}
          </>
        ) : (
          <label>
            Coupon code
            {fault === 'name' ? <input name="code" autoComplete="off" aria-label="Search" /> : input}
          </label>
        )}
      </div>
      {fault === 'div' ? <div className="tax-apply">Apply</div> : <button className="tax-apply">Apply</button>}
    </form>
  );
}

export function WerMerktEsDemo() {
  const [id, setId] = useState<FaultId>('none');
  const fault = FAULTS[id];
  const tests: TestCase[] = (Object.keys(CHECK_NAMES) as CheckId[]).map((check) => ({
    name: CHECK_NAMES[check],
    status: fault.fails[check] ? 'fail' : 'pass',
    message: fault.fails[check],
  }));
  return (
    <MiniPlayground
      title="Wer merkt den Fehler?"
      task="Rate vorher: Welcher Test wird rot?"
      onReset={() => setId('none')}
      controls={<Select label="Fehler im Formular" value={id} options={FAULT_OPTIONS} onChange={setId} />}
      result={fault.text}
      details={[
        { label: 'Code', content: <MiniCode lang="text" code={CHECK_CODE} label="Die drei Tests (Ausschnitt)" /> },
        {
          label: 'Hinweis',
          content: (
            <p className="tax-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Ergebnisse und Meldungen stammen aus einem Lauf mit Playwright und
              axe, die Meldungen sind gekürzt.
            </p>
          ),
        },
      ]}
    >
      <div className="tax-stage" data-a11y-demo={id === 'none' ? undefined : 'bad'}>
        <CouponForm key={id} fault={id} />
      </div>
      <TestReport tests={tests} file="coupon.spec.ts" />
    </MiniPlayground>
  );
}

/* ---------- 2. ARIA-Snapshot ---------- */

type ChangeId = 'none' | 'wrap' | 'hint' | 'label' | 'swap' | 'text' | 'contrast';

const TEMPLATE = ['textbox "Coupon code"', 'button "Apply"'];

const TEXT = 'text: Coupon code';
const FIELD = 'textbox "Coupon code"';
const APPLY = 'button "Apply"';

/** tree: Ausgabe von locator.ariaSnapshot() für das geänderte Formular */
const CHANGES: Record<ChangeId, { label: string; tree: string[]; text: ReactNode }> = {
  none: { label: 'Nichts', tree: [TEXT, FIELD, APPLY], text: <>Beide Zeilen der Vorlage kommen vor, in dieser Reihenfolge.</> },
  wrap: {
    label: 'div außen herum, neue CSS-Klasse',
    tree: [TEXT, FIELD, APPLY],
    text: <>Grün. Ein Snapshot des HTML wäre hier rot, obwohl sich für Nutzer nichts ändert.</>,
  },
  hint: {
    label: 'Neuer Absatz dazwischen',
    tree: [TEXT, FIELD, 'paragraph: One coupon per order', APPLY],
    text: <>Grün. Zusätzliche Elemente darf es geben, die Vorlage ist nur ein Ausschnitt.</>,
  },
  label: {
    label: 'Absatz statt Label',
    tree: ['paragraph: Coupon code', 'textbox', APPLY],
    text: <>Rot. Das Feld ist noch da, aber sein Name fehlt.</>,
  },
  swap: {
    label: 'Knopf vor dem Feld',
    tree: [APPLY, TEXT, FIELD],
    text: <>Rot. Beide Elemente sind da, aber in falscher Reihenfolge.</>,
  },
  text: {
    label: 'Knopf heißt jetzt „OK“',
    tree: [TEXT, FIELD, 'button "OK"'],
    text: <>Rot. Ist der neue Name gewollt, passt du die Vorlage an.</>,
  },
  contrast: {
    label: 'Blasse Schrift',
    tree: [TEXT, FIELD, APPLY],
    text: (
      <>
        <strong>Zu Unrecht grün:</strong> Farben stehen nicht im ARIA-Snapshot. Das ist Arbeit für axe.
      </>
    ),
  },
};

const CHANGE_OPTIONS = (Object.keys(CHANGES) as ChangeId[]).map((value) => ({ value, label: CHANGES[value].label }));

/** Die Regel von toMatchAriaSnapshot, auf eine Ebene vereinfacht: jede Zeile der Vorlage, in dieser Reihenfolge, Lücken erlaubt */
function matchesInOrder(template: string[], tree: string[]): boolean {
  let next = 0;
  for (const line of tree) if (line === template[next]) next++;
  return next === template.length;
}

function Tree({ title, lines }: { title: string; lines: string[] }) {
  return (
    <div className="tax-tree">
      <p>{title}</p>
      <ul lang="en" aria-label={title}>
        {lines.map((line) => (
          <li key={line}>- {line}</li>
        ))}
      </ul>
    </div>
  );
}

export function AriaSnapshotDemo() {
  const [id, setId] = useState<ChangeId>('none');
  const change = CHANGES[id];
  const ok = matchesInOrder(TEMPLATE, change.tree);
  return (
    <MiniPlayground
      title="Passt die Vorlage noch?"
      task="Rate vorher: Wird der Test rot?"
      onReset={() => setId('none')}
      controls={<Select label="Änderung am Formular" value={id} options={CHANGE_OPTIONS} onChange={setId} />}
      result={change.text}
      details={[
        {
          label: 'Hinweis',
          content: (
            <p className="tax-note">
              Vereinfachtes Modell: Die Testanzeige ist nachgebaut. Die Zeilen unter „Die Seite jetzt“ stammen aus Playwright.
            </p>
          ),
        },
      ]}
    >
      <div className="tax-trees">
        <Tree title="Die Vorlage im Test" lines={TEMPLATE} />
        <Tree title="Die Seite jetzt" lines={change.tree} />
      </div>
      <TestReport
        tests={[
          {
            name: 'coupon form keeps its structure',
            status: ok ? 'pass' : 'fail',
            message: ok ? undefined : 'toMatchAriaSnapshot(expected) failed',
          },
        ]}
        file="coupon.spec.ts"
      />
    </MiniPlayground>
  );
}
