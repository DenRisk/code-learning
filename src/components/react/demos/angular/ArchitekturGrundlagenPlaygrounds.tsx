'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-architektur-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/architektur-grundlagen (Kursbuchung eines Fitnessstudios).
 * Hier läuft kein Angular. Gezeigt werden Konventionen, keine Framework-Regeln:
 * - Ordner nach Feature statt nach Code-Art (angular.dev/style-guide, geprüft Dezember 2026, Angular 22.3).
 * - Schichten feature, ui, data-access, util mit Abhängigkeiten nach unten
 *   (Konvention, beschrieben in nx.dev/docs/kb/project-dependency-rules).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Ordner nach Typ oder nach Feature                                                        */
/* ------------------------------------------------------------------------------------------ */

type Schnitt = 'typ' | 'feature';
type Aenderung = 'buchen' | 'konto' | 'lazy';

interface Ordner {
  name: string;
  files: string[];
}

const NACH_TYP: Ordner[] = [
  { name: 'components/', files: ['kursplan-page.ts', 'kurs-karte.ts', 'konto-seite.ts'] },
  { name: 'services/', files: ['kurs-api.ts', 'kurs-store.ts', 'konto-api.ts'] },
  { name: 'models/', files: ['kurs.ts', 'konto.ts'] },
];

const NACH_FEATURE: Ordner[] = [
  { name: 'kurse/', files: ['kursplan-page.ts', 'kurs-karte.ts', 'kurs-api.ts', 'kurs-store.ts', 'kurs.ts'] },
  { name: 'konto/', files: ['konto-seite.ts', 'konto-api.ts', 'konto.ts'] },
];

const BETROFFEN: Record<Aenderung, string[]> = {
  buchen: ['kurs-karte.ts', 'kurs-store.ts', 'kurs-api.ts', 'kurs.ts'],
  konto: ['konto-seite.ts', 'konto-api.ts', 'konto.ts'],
  lazy: ['kursplan-page.ts', 'kurs-karte.ts', 'kurs-api.ts', 'kurs-store.ts', 'kurs.ts'],
};

const WAS: Record<Aenderung, string> = {
  buchen: 'Buchen bekommt eine Warteliste.',
  konto: 'Das Konto-Feature fällt weg.',
  lazy: 'Kurse sollen lazy laden.',
};

export function OrdnerSchnittPlayground() {
  const [schnitt, setSchnitt] = useState<Schnitt>('typ');
  const [aenderung, setAenderung] = useState<Aenderung>('buchen');

  const ordner = schnitt === 'typ' ? NACH_TYP : NACH_FEATURE;
  const hit = BETROFFEN[aenderung];
  const touched = ordner.filter((o) => o.files.some((f) => hit.includes(f)));

  const msg =
    schnitt === 'typ'
      ? `${WAS[aenderung]} Du suchst in ${touched.length} Ordnern, dazwischen liegen fremde Dateien.`
      : `${WAS[aenderung]} Alles liegt in einem Ordner: ${touched[0]?.name ?? ''}`;

  return (
    <div className="ngar-mini">
      <Playground
        title="Nach Typ oder Feature?"
        task={<p>Wähl eine Änderung und sieh, welche Dateien sie berührt.</p>}
        onReset={() => {
          setSchnitt('typ');
          setAenderung('buchen');
        }}
        controls={
          <div className="ngar-ctl">
            <Segmented
              label="Ordner"
              value={schnitt}
              options={[
                { value: 'typ', label: 'Nach Typ' },
                { value: 'feature', label: 'Nach Feature' },
              ]}
              onChange={setSchnitt}
            />
            <Select
              label="Änderung"
              value={aenderung}
              options={[
                { value: 'buchen', label: 'Warteliste' },
                { value: 'konto', label: 'Konto weg' },
                { value: 'lazy', label: 'Kurse lazy' },
              ]}
              onChange={setAenderung}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <ul className="ngar-tree" aria-label={`Ordner in src/app, betroffene Dateien markiert`}>
            {ordner.map((o) => (
              <li key={o.name}>
                <span className="ngar-dir" data-hit={touched.includes(o) || undefined}>
                  {o.name}
                </span>
                <ul>
                  {o.files.map((f) => (
                    <li key={f} className="ngar-file" data-hit={hit.includes(f) || undefined}>
                      {f}
                      {hit.includes(f) && <span className="ngar-sr"> (ändern)</span>}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        }
        result={
          <p role="status" className="ngar-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Darf dieser Import sein?                                                                 */
/* ------------------------------------------------------------------------------------------ */

type Schicht = 'feature' | 'ui' | 'data-access' | 'util';
type ImportFall = 'seite-karte' | 'seite-store' | 'karte-store' | 'zeit-store' | 'konto-intern' | 'konto-index';

interface Fall {
  label: string;
  von: Schicht;
  nach: Schicht;
  code: string;
  ok: boolean;
  msg: string;
}

const FAELLE: Record<ImportFall, Fall> = {
  'seite-karte': {
    label: 'Seite→Karte',
    von: 'feature',
    nach: 'ui',
    code: `// kurse/kursplan-page.ts
import { KursKarte } from './ui/kurs-karte';`,
    ok: true,
    msg: 'Erlaubt: Die Seite (feature) nutzt eine Karte (ui). Die Abhängigkeit zeigt nach unten.',
  },
  'seite-store': {
    label: 'Seite→Store',
    von: 'feature',
    nach: 'data-access',
    code: `// kurse/kursplan-page.ts
import { KursStore } from './data-access/kurs-store';`,
    ok: true,
    msg: 'Erlaubt: Die Seite holt Daten aus dem Store. Feature darf ui, data-access und util nutzen.',
  },
  'karte-store': {
    label: 'Karte→Store',
    von: 'ui',
    nach: 'data-access',
    code: `// kurse/ui/kurs-karte.ts
import { KursStore } from '../data-access/kurs-store';`,
    ok: false,
    msg: 'Verboten: ui darf nur ui und util nutzen. Mit Store ist die Karte nur noch mit Store nutzbar und testbar.',
  },
  'zeit-store': {
    label: 'Zeit→Store',
    von: 'util',
    nach: 'data-access',
    code: `// kurse/util/kurs-zeit.ts
import { KursStore } from '../data-access/kurs-store';`,
    ok: false,
    msg: 'Verboten: util nutzt nur util. Eine reine Funktion mit Store ist nicht mehr rein.',
  },
  'konto-intern': {
    label: 'Konto→intern',
    von: 'feature',
    nach: 'data-access',
    code: `// konto/konto-seite.ts
import { KursStore } from '../kurse/data-access/kurs-store';`,
    ok: false,
    msg: 'Verboten: Konto greift in die Interna von Kurse. Jeder Umbau dort bricht Konto.',
  },
  'konto-index': {
    label: 'Konto→index',
    von: 'feature',
    nach: 'data-access',
    code: `// konto/konto-seite.ts
import { BuchungApi } from '../kurse';`,
    ok: true,
    msg: 'Erlaubt: Konto nutzt nur, was kurse/index.ts exportiert. Das ist die öffentliche API.',
  },
};

const SCHICHTEN: { s: Schicht; bsp: string }[] = [
  { s: 'feature', bsp: 'KursplanPage' },
  { s: 'ui', bsp: 'KursKarte' },
  { s: 'data-access', bsp: 'KursStore, KursApi' },
  { s: 'util', bsp: 'kursZeit()' },
];

export function ImportRegelPlayground() {
  const [fall, setFall] = useState<ImportFall>('seite-karte');
  const f = FAELLE[fall];

  return (
    <div className="ngar-mini">
      <Playground
        title="Darf dieser Import sein?"
        task={<p>Wähl einen Import. Abhängigkeiten sollen nach unten zeigen.</p>}
        onReset={() => setFall('seite-karte')}
        controls={
          <div className="ngar-ctl">
            <Select
              label="Import"
              value={fall}
              options={(Object.keys(FAELLE) as ImportFall[]).map((k) => ({ value: k, label: FAELLE[k].label }))}
              onChange={setFall}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngar-stack">
            <pre className="ngar-code" data-bad={!f.ok || undefined}>
              <code>{f.code}</code>
            </pre>
            <ol className="ngar-layers" aria-label="Schichten von oben nach unten">
              {SCHICHTEN.map(({ s, bsp }) => (
                <li key={s} data-von={f.von === s || undefined} data-nach={f.nach === s || undefined}>
                  <strong>{s}</strong>
                  <span className="ngar-bsp">{bsp}</span>
                  {f.von === s && <span className="ngar-tag">von</span>}
                  {f.nach === s && <span className="ngar-tag">nach</span>}
                </li>
              ))}
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngar-result" data-ok={f.ok ? 'ja' : 'nein'}>
            {f.msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular. Die Regeln sind eine Konvention.</>}
      />
    </div>
  );
}
