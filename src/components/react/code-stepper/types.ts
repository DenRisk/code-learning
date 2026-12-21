// Datenformat für den CodeStepper: ein Codeabschnitt und die Schritte seiner Ausführung.
// Reine Daten ohne React, damit scripts/check-js.mjs die Dateien importieren und den Code
// gegen die Schritte prüfen kann (die Konsolenausgabe aller Schritte = echte Ausgabe des Codes).
//
// Werte sind Anzeige-Strings so, wie man sie in der Konsole sähe ('Ada', 42, undefined, [1, 2]).
// Eine Referenz auf ein Objekt aus `memory.objects` schreibst du als '@id' (z. B. '@cart').
// Die Anzeige verbindet Variable und Objekt dann über Farbe und Namen.

/** Eine Variable oder Eigenschaft: Name und angezeigter Wert */
export type StepEntry = [name: string, value: string];

/** Markierung für einen Eintrag, z. B. gerade geändert oder in der Temporal Dead Zone */
export type StepMark = 'new' | 'changed' | 'tdz' | 'uninitialized' | 'gone';

export interface StepFrame {
  /** Name des Execution Context, z. B. 'global', 'createCounter()' */
  name: string;
  /** Lokale Variablen dieses Aufrufs */
  vars?: StepEntry[];
  /** Kurzer Zusatz, z. B. 'gibt 3 zurück' */
  note?: string;
}

export interface StepBinding {
  name: string;
  value: string;
  /** Zu welchem Scope die Variable gehört, z. B. 'global' oder 'createCounter' */
  scope?: string;
  mark?: StepMark;
}

export interface StepObject {
  /** Kennung für Referenzen ('@id') */
  id: string;
  /** Anzeige, z. B. 'Object', 'Array', 'Function counter' */
  label?: string;
  props?: StepEntry[];
  /** Nicht mehr erreichbar: kann von der Garbage Collection entfernt werden */
  unreachable?: boolean;
  mark?: StepMark;
}

export interface StepScope {
  /** z. B. 'global', 'createCounter', 'Block (if)' */
  name: string;
  vars: StepEntry[];
  /** Name des äußeren Scopes (Scope Chain); fehlt beim äußersten */
  parent?: string;
  /** Hervorheben, z. B. weil gerade dort gesucht wird */
  active?: boolean;
  /** Markierung pro Variable, gleiche Reihenfolge wie vars */
  marks?: (StepMark | undefined)[];
}

export interface StepQueue {
  /** z. B. 'Web APIs', 'Task Queue', 'Microtask Queue' */
  name: string;
  items: string[];
}

export interface StepTable {
  caption: string;
  columns: string[];
  rows: string[][];
  /** Index der hervorgehobenen Zeile */
  current?: number;
}

export interface StepChainItem {
  label: string;
  props?: StepEntry[];
  /** Hervorheben, z. B. weil die Eigenschaft hier gefunden wurde */
  active?: boolean;
}

export interface StepChain {
  caption: string;
  items: StepChainItem[];
  /** Text am Ende der Kette, z. B. 'null' */
  end?: string;
}

export interface Step {
  /** Aktuelle Zeile(n), 1-basiert; fehlt vor dem Start und nach dem Ende */
  line?: number | number[];
  /** Erklärung dieses Schritts. Erlaubt: `code` und **fett** */
  text: string;
  /** Call Stack, unterster Aufruf zuerst */
  stack?: StepFrame[];
  memory?: { bindings: StepBinding[]; objects?: StepObject[] };
  scopes?: StepScope[];
  queues?: StepQueue[];
  table?: StepTable;
  chain?: StepChain;
  /** Neue Konsolenzeilen in diesem Schritt (die Anzeige sammelt sie) */
  log?: string[];
}

export interface StepScript {
  title: string;
  /** Was der Leser beobachten soll, ein Satz */
  task?: string;
  code: string;
  steps: Step[];
  /**
   * Wie scripts/check-js.mjs den Code ausführt: 'script' (Standard), 'module' oder 'none'
   * (nicht ausführbar, z. B. DOM-Code; dann prüft das Skript nur die Syntax).
   */
  run?: 'script' | 'module' | 'none';
  /** Hinweis unter der Visualisierung, z. B. 'Modell: vereinfacht …' */
  note?: string;
}
