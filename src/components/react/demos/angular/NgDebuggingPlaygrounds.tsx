'use client';

import { useState } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-debugging.css';

/*
 * Zwei kleine Modelle für angular/debugging (Ticketliste eines IT-Supports).
 * Hier läuft kein Angular. Nachgebautes Verhalten, geprüft Dezember 2026, Angular 22.3:
 * - packages/core/src/errors.ts (22.3.x): formatRuntimeError hängt nur bei ngDevMode und negativem Code
 *   „Find more at https://v22.angular.dev/errors/NG0…“ an; im Production-Build ist der Text `false`,
 *   die Meldung besteht nur aus dem Code.
 * - injector_compatibility.ts: Text von NG0203. list_reconciliation.ts: NG0955 per console.warn, nur Dev.
 * - NG0100: zweite Prüfrunde nur im Dev-Modus (siehe angular/cdref-fehler).
 * - discovery_utils.ts: getComponent (null ohne Komponente), getOwningComponent, getListeners
 *   (type 'dom' | 'output', ohne addEventListener-Listener).
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Dev-Modus oder Production-Build                                                          */
/* ------------------------------------------------------------------------------------------ */

type Fehler = 'ng0203' | 'ng0100' | 'ng0955';
type Build = 'dev' | 'prod';

interface Ausgabe {
  art: 'error' | 'warn' | 'none';
  zeilen: string[];
  msg: string;
}

const AUSGABEN: Record<Fehler, Record<Build, Ausgabe>> = {
  ng0203: {
    dev: {
      art: 'error',
      zeilen: [
        'NG0203: The `TicketStore` token injection failed. …',
        'Find more at …/errors/NG0203',
        'at TicketListe.ngOnInit (ticket-liste.ts:6)',
      ],
      msg: 'Code, Text und Link. Der Stack zeigt deine Datei, weil ng serve Source Maps baut.',
    },
    prod: {
      art: 'error',
      zeilen: ['NG0203', 'at main-[hash].js:1'],
      msg: 'Nur der Code. Den Text liefert die Fehlerseite, die Zeile nur eine Source Map.',
    },
  },
  ng0100: {
    dev: {
      art: 'error',
      zeilen: [
        'NG0100: ExpressionChangedAfterItHasBeenCheckedError: …',
        "Previous value: 'Offen: 3'. Current value: 'Offen: 2'.",
        'Expression location: TicketListe component.',
      ],
      msg: 'Nur der Dev-Modus prüft ein zweites Mal und findet den geänderten Wert.',
    },
    prod: {
      art: 'none',
      zeilen: ['(keine Meldung)'],
      msg: 'Keine zweite Prüfung, keine Meldung. Der Fehler im Datenfluss bleibt trotzdem.',
    },
  },
  ng0955: {
    dev: {
      art: 'warn',
      zeilen: [
        'NG0955: The provided track expression resulted in duplicated keys for a given collection. …',
        'Find more at …/errors/NG0955',
      ],
      msg: 'Eine Warnung, kein Fehler: Der ErrorHandler bekommt sie nicht zu sehen.',
    },
    prod: {
      art: 'none',
      zeilen: ['(keine Meldung)'],
      msg: 'Keine Prüfung der Schlüssel. Doppelte Schlüssel bleiben und können Zeilen vertauschen.',
    },
  },
};

const FEHLER_OPTIONS: { value: Fehler; label: string }[] = [
  { value: 'ng0203', label: 'NG0203 inject()' },
  { value: 'ng0100', label: 'NG0100 Wert geändert' },
  { value: 'ng0955', label: 'NG0955 track doppelt' },
];

const BUILD_OPTIONS: { value: Build; label: string }[] = [
  { value: 'dev', label: 'ng serve' },
  { value: 'prod', label: 'ng build' },
];

export function DevProdPlayground() {
  const [fehler, setFehler] = useState<Fehler>('ng0203');
  const [build, setBuild] = useState<Build>('dev');
  const a = AUSGABEN[fehler][build];
  const text = build === 'dev' && a.art !== 'none';

  return (
    <div className="ngdbg-mini">
      <Playground
        title="Dev oder Production?"
        task={<p>Wähle einen Fehler und vergleiche beide Builds.</p>}
        onReset={() => {
          setFehler('ng0203');
          setBuild('dev');
        }}
        controls={
          <div className="ngdbg-ctl">
            <Select label="Fehler" value={fehler} options={FEHLER_OPTIONS} onChange={setFehler} />
            <Segmented label="Build" value={build} options={BUILD_OPTIONS} onChange={setBuild} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdbg-stack">
            <ol className="ngdbg-console" data-art={a.art} aria-label="Konsole">
              {a.zeilen.map((z, i) => (
                <li key={i}>{z}</li>
              ))}
            </ol>
            <p className="ngdbg-chips">
              <span className="ngdbg-chip" data-on={text || undefined}>
                Text: {text ? 'ja' : 'nein'}
              </span>
              <span className="ngdbg-chip" data-on={text || undefined}>
                Link: {text ? 'ja' : 'nein'}
              </span>
              <span className="ngdbg-chip" data-bad>
                Bug: noch da
              </span>
            </p>
          </div>
        }
        result={
          <p role="status" className="ngdbg-result">
            {a.msg}
          </p>
        }
        note={<>Modell, kein echtes Angular. Meldungen gekürzt.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. ng.* in der Konsole                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Element$0 = 'zeile' | 'button';
type Befehl = 'getComponent' | 'getOwningComponent' | 'getListeners';

const ERGEBNIS: Record<Befehl, Record<Element$0, { out: string; msg: string }>> = {
  getComponent: {
    zeile: {
      out: 'TicketZeile { ticket: ƒ, erledigt: … }',
      msg: 'Am Host-Element hängt TicketZeile. Du siehst ihre Felder und Inputs.',
    },
    button: {
      out: 'null',
      msg: 'Am <button> hängt keine Komponente, darum null.',
    },
  },
  getOwningComponent: {
    zeile: {
      out: 'TicketListe { store: …, … }',
      msg: '<app-ticket-zeile> steht im Template von TicketListe.',
    },
    button: {
      out: 'TicketZeile { ticket: ƒ, … }',
      msg: 'Der Button steht im Template von TicketZeile.',
    },
  },
  getListeners: {
    zeile: {
      out: "[{ name: 'erledigt', type: 'output' }]",
      msg: 'Am Host hört TicketListe auf das Output erledigt.',
    },
    button: {
      out: "[{ name: 'click', type: 'dom' }]",
      msg: 'Der Listener aus (click). Listener per addEventListener fehlen in der Liste.',
    },
  },
};

const EL_OPTIONS: { value: Element$0; label: string }[] = [
  { value: 'zeile', label: 'Zeile' },
  { value: 'button', label: 'Button' },
];

const BEFEHL_OPTIONS: { value: Befehl; label: string }[] = [
  { value: 'getComponent', label: 'getComponent' },
  { value: 'getOwningComponent', label: 'getOwningComponent' },
  { value: 'getListeners', label: 'getListeners' },
];

export function NgKonsolePlayground() {
  const [el, setEl] = useState<Element$0>('zeile');
  const [befehl, setBefehl] = useState<Befehl>('getComponent');
  const e = ERGEBNIS[befehl][el];

  return (
    <div className="ngdbg-mini">
      <Playground
        title="ng.* in der Konsole"
        task={<p>Wähle das Element $0 und einen Befehl.</p>}
        onReset={() => {
          setEl('zeile');
          setBefehl('getComponent');
        }}
        controls={
          <div className="ngdbg-ctl">
            <Segmented label="$0 ist" value={el} options={EL_OPTIONS} onChange={setEl} />
            <Select label="Befehl" value={befehl} options={BEFEHL_OPTIONS} onChange={setBefehl} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngdbg-stack">
            <ul className="ngdbg-tree" aria-label="DOM-Ausschnitt, $0 markiert">
              <li>{'<app-ticket-liste>'}</li>
              <li data-depth="1" data-sel={el === 'zeile' || undefined}>
                {'<app-ticket-zeile>'}
                {el === 'zeile' && <span className="ngdbg-sel"> = $0</span>}
              </li>
              <li data-depth="2" data-sel={el === 'button' || undefined}>
                {'<button>Erledigt</button>'}
                {el === 'button' && <span className="ngdbg-sel"> = $0</span>}
              </li>
            </ul>
            <ol className="ngdbg-console" data-art="none" aria-label="Konsole">
              <li>{`> ng.${befehl}($0)`}</li>
              <li className="ngdbg-out">{e.out}</li>
            </ol>
          </div>
        }
        result={
          <p role="status" className="ngdbg-result">
            {e.msg}
          </p>
        }
        note={<>Modell, kein echtes Angular. Ausgaben gekürzt.</>}
      />
    </div>
  );
}
