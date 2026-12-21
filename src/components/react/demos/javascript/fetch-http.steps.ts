import type { StepScript, StepTable } from '@/components/react/code-stepper/types';

// Geprüft mit scripts/check-js.mjs: Die Konsolenzeilen der Schritte entsprechen der echten Ausgabe.
// Fachlich: Das Promise von fetch() wird bei HTTP-Fehlerstatus (404, 500 …) erfüllt, nicht
// abgelehnt; abgelehnt wird es nur bei Netzwerkfehlern, Abbruch u. Ä. (MDN: Window.fetch()).
// response.ok ist true für Status 200–299 (MDN: Response.ok).
// Statt eines Servers liefert ein Fake eine echte Response (läuft in Node.js ohne Netzwerk).

const code = `const fetch = async (url) =>
  new Response('{"error":"Not found"}', { status: 404 });

async function loadProduct(id) {
  const res = await fetch(\`/api/products/\${id}\`);
  console.log('fetch erfüllt:', res.status, res.ok);
  if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
  return res.json();
}
loadProduct(99)
  .then((product) => console.log(product.name))
  .catch((err) => console.log('catch:', err.message));`;

type Row = [string, string];

const table = (fetchState: string, status: string, ok: string, load: string, current?: number): StepTable => ({
  caption: 'Zustand',
  columns: ['Was', 'Wert'],
  rows: [
    ['fetch-Promise', fetchState],
    ['res.status', status],
    ['res.ok', ok],
    ['loadProduct(99)', load],
  ] as Row[],
  current,
});

export const fetch404: StepScript = {
  title: 'fetch bei Status 404',
  code,
  note: 'Modell: Statt des Netzwerks liefert ein Fake eine echte Response mit Status 404. Ein echter Server ändert am Verhalten von fetch nichts.',
  steps: [
    {
      text: 'Der Server kennt Produkt 99 nicht. Achte darauf, **welches** Promise abgelehnt wird.',
      table: table('–', '–', '–', '–'),
    },
    {
      line: 10,
      text: '`loadProduct(99)` startet und gibt sofort ein Promise zurück, noch pending.',
      table: table('–', '–', '–', 'pending', 3),
    },
    {
      line: 5,
      text: '`fetch` schickt die Anfrage und gibt ein Promise zurück. `await` pausiert die Funktion.',
      table: table('pending', '–', '–', 'pending', 0),
    },
    {
      line: 5,
      text: 'Die Antwort ist da: Status 404. Das fetch-Promise wird **erfüllt**, nicht abgelehnt.',
      table: table('fulfilled', '404', '–', 'pending', 0),
    },
    {
      line: 6,
      text: '`res.ok` ist nur bei Status 200 bis 299 `true`. Hier ist es `false`.',
      table: table('fulfilled', '404', 'false', 'pending', 2),
      log: ['fetch erfüllt: 404 false'],
    },
    {
      line: 7,
      text: 'Erst **unser** `throw` macht daraus einen Fehler. Das Promise von `loadProduct` wird abgelehnt.',
      table: table('fulfilled', '404', 'false', 'rejected', 3),
    },
    {
      line: 11,
      text: 'Der then-Callback ist nur für Erfolg da und wird übersprungen.',
      table: table('fulfilled', '404', 'false', 'rejected'),
    },
    {
      line: 12,
      text: '`catch` bekommt den Fehler aus Zeile 7.',
      table: table('fulfilled', '404', 'false', 'rejected'),
      log: ['catch: HTTP 404'],
    },
    {
      text: 'fetch lehnt nur ab, wenn **keine** Antwort kommt. HTTP-Fehler prüfst du selbst mit `res.ok`.',
      table: table('fulfilled', '404', 'false', 'rejected'),
    },
  ],
};
