import type { StepScript } from '@/components/react/code-stepper/types';

// Zwei Schrittfolgen für javascript/mutability.
// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Höhe: höchstens drei Objekte mit je einer Eigenschaft, eine Konsolenzeile, Texte ≤ 80 Zeichen.

/* ------------------------------------------------------------------------------------------ */
/* 1. Spread: flache Kopie, das verschachtelte Objekt wird geteilt                              */
/* ------------------------------------------------------------------------------------------ */

const shallowCode = `const order = { address: { city: 'Berlin' } };
const draft = { ...order };
draft.address.city = 'Hamburg';
console.log(order.address.city);`;

const shallowAfterCopy = (city: string, changed?: boolean) => ({
  bindings: [
    { name: 'order', value: '@#1' },
    { name: 'draft', value: '@#3' },
  ],
  objects: [
    { id: '#1', label: 'Object', props: [['address', '@#2']] as [string, string][] },
    { id: '#2', label: 'Object', props: [['city', `'${city}'`]] as [string, string][], mark: changed ? ('changed' as const) : undefined },
    { id: '#3', label: 'Object', props: [['address', '@#2']] as [string, string][] },
  ],
});

export const flacheKopie: StepScript = {
  title: 'Spread: eine flache Kopie',
  task: 'Achte darauf, wie viele Adress-Objekte es gibt.',
  code: shallowCode,
  steps: [
    {
      text: 'Wir kopieren eine Bestellung mit Spread und ändern die Adresse der Kopie.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Zwei Objekte: die Bestellung (#1) und ihre Adresse (#2).',
      memory: {
        bindings: [{ name: 'order', value: '@#1', mark: 'new' }],
        objects: [
          { id: '#1', label: 'Object', props: [['address', '@#2']], mark: 'new' },
          { id: '#2', label: 'Object', props: [['city', "'Berlin'"]], mark: 'new' },
        ],
      },
    },
    {
      line: 2,
      text: 'Spread baut ein **neues** Objekt (#3). Bei `address` kopiert es nur die Referenz.',
      memory: {
        bindings: [
          { name: 'order', value: '@#1' },
          { name: 'draft', value: '@#3', mark: 'new' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['address', '@#2']] },
          { id: '#2', label: 'Object', props: [['city', "'Berlin'"]] },
          { id: '#3', label: 'Object', props: [['address', '@#2']], mark: 'new' },
        ],
      },
    },
    {
      line: 3,
      text: '`draft.address` führt zu #2, der **gemeinsamen** Adresse. Dort ändert sich `city`.',
      memory: shallowAfterCopy('Hamburg', true),
    },
    {
      line: 4,
      text: '`order.address` zeigt auch auf #2, also sieht das Original `Hamburg`.',
      memory: shallowAfterCopy('Hamburg'),
      log: ['Hamburg'],
    },
    {
      text: 'Flache Kopie: Die oberste Ebene ist neu, verschachtelte Objekte sind geteilt.',
      memory: shallowAfterCopy('Hamburg'),
    },
  ],
  note: 'Modell: vereinfacht. Die Nummern #1 bis #3 stehen für Referenzen; echte Speicheradressen sieht JavaScript nicht. Wo eine Engine Objekte ablegt, ist ihre Sache.',
};

/* ------------------------------------------------------------------------------------------ */
/* 2. structuredClone: tiefe Kopie, jede Ebene neu                                              */
/* ------------------------------------------------------------------------------------------ */

const deepCode = `const order = { address: { city: 'Berlin' } };
const draft = structuredClone(order);
draft.address.city = 'Hamburg';
console.log(order.address.city);`;

export const tiefeKopie: StepScript = {
  title: 'structuredClone: tief kopiert',
  task: 'Wohin zeigen order.address und draft.address?',
  code: deepCode,
  steps: [
    {
      text: 'Dieselbe Änderung mit `structuredClone`. Gezeigt sind nur die Adressen.',
      memory: { bindings: [] },
    },
    {
      line: 1,
      text: 'Die Bestellung entsteht, `order.address` zeigt auf die Adresse #1.',
      memory: {
        bindings: [{ name: 'order.address', value: '@#1', mark: 'new' }],
        objects: [{ id: '#1', label: 'Object', props: [['city', "'Berlin'"]], mark: 'new' }],
      },
    },
    {
      line: 2,
      text: '`structuredClone` baut **jede** Ebene neu, auch eine eigene Adresse #2.',
      memory: {
        bindings: [
          { name: 'order.address', value: '@#1' },
          { name: 'draft.address', value: '@#2', mark: 'new' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['city', "'Berlin'"]] },
          { id: '#2', label: 'Object', props: [['city', "'Berlin'"]], mark: 'new' },
        ],
      },
    },
    {
      line: 3,
      text: '`draft.address` führt zu #2. Nur die Kopie ändert sich.',
      memory: {
        bindings: [
          { name: 'order.address', value: '@#1' },
          { name: 'draft.address', value: '@#2' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['city', "'Berlin'"]] },
          { id: '#2', label: 'Object', props: [['city', "'Hamburg'"]], mark: 'changed' },
        ],
      },
    },
    {
      line: 4,
      text: 'Das Original zeigt weiter `Berlin`.',
      memory: {
        bindings: [
          { name: 'order.address', value: '@#1' },
          { name: 'draft.address', value: '@#2' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['city', "'Berlin'"]] },
          { id: '#2', label: 'Object', props: [['city', "'Hamburg'"]] },
        ],
      },
      log: ['Berlin'],
    },
    {
      text: 'Tiefe Kopie: Original und Kopie teilen **kein** Objekt.',
      memory: {
        bindings: [
          { name: 'order.address', value: '@#1' },
          { name: 'draft.address', value: '@#2' },
        ],
        objects: [
          { id: '#1', label: 'Object', props: [['city', "'Berlin'"]] },
          { id: '#2', label: 'Object', props: [['city', "'Hamburg'"]] },
        ],
      },
    },
  ],
  note: 'Modell: vereinfacht. order und draft sind ebenfalls zwei verschiedene Objekte; gezeigt sind nur die Adressen, auf die ihre Eigenschaft address zeigt. structuredClone gehört zum HTML-Standard und zu Node.js, nicht zu ECMAScript.',
};
