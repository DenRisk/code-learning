'use client';

import { useEffect, useState } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-fetch-http.css';

/*
 * Demo für javascript/fetch-http: Request-Werkstatt.
 * Fünf vorgegebene Anfragen. Ein Fake-fetch (kein Netzwerk, keine externe URL) liefert echte
 * Response-Objekte (new Response), lehnt bei „Netzwerkfehler“ mit einem TypeError ab und hört auf
 * ein echtes AbortSignal. Darauf läuft der echte fetchJson-Helfer aus der Lektion.
 * Status, ok, Body und das Ergebnis von fetchJson werden aus diesen Objekten gelesen, nicht
 * hart verdrahtet. Besucher geben nichts ein.
 */

type CaseId = 'get-ok' | 'get-404' | 'post' | 'offline' | 'abort';

interface Case {
  value: CaseId;
  label: string;
  method: 'GET' | 'POST';
  url: string;
  body?: unknown;
  /** Kurzer Aufruf, wie er im Code stünde */
  call: string;
}

const CASES: Case[] = [
  { value: 'get-ok', label: 'GET, Produkt da', method: 'GET', url: '/api/products/7', call: "fetchJson('/api/products/7')" },
  { value: 'get-404', label: 'GET, nicht gefunden', method: 'GET', url: '/api/products/99', call: "fetchJson('/api/products/99')" },
  {
    value: 'post',
    label: 'POST mit JSON',
    method: 'POST',
    url: '/api/cart',
    body: { productId: 7, quantity: 2 },
    call: "fetchJson('/api/cart', { method: 'POST', … })",
  },
  { value: 'offline', label: 'Netzwerkfehler', method: 'GET', url: '/api/products/7', call: "fetchJson('/api/products/7')" },
  { value: 'abort', label: 'Abgebrochen', method: 'GET', url: '/api/search?q=key', call: 'fetchJson(url, { signal }); abort()' },
];

const PRODUCT = { id: 7, name: 'Keyboard', price: 4999 };

/** Fake-Server: baut echte Response-Objekte, schickt nichts ins Netz. */
function fakeFetch(caseId: CaseId, init: RequestInit = {}): Promise<Response> {
  return new Promise((resolve, reject) => {
    const signal = init.signal;
    const timer = setTimeout(() => {
      const json = { 'Content-Type': 'application/json' };
      if (caseId === 'offline') return reject(new TypeError('Netzwerkfehler (simuliert)'));
      if (caseId === 'get-404') return resolve(new Response(JSON.stringify({ error: 'Not found' }), { status: 404, headers: json }));
      if (caseId === 'post') {
        const item = JSON.parse(String(init.body));
        return resolve(new Response(JSON.stringify({ id: 55, ...item }), { status: 201, headers: json }));
      }
      resolve(new Response(JSON.stringify(caseId === 'abort' ? [PRODUCT] : PRODUCT), { status: 200, headers: json }));
    }, 30);
    signal?.addEventListener('abort', () => {
      clearTimeout(timer);
      reject(signal.reason);
    });
  });
}

interface Outcome {
  response: { status: number; ok: boolean; body: string } | null;
  result: { ok: true; value: string } | { ok: false; name: string; message: string };
}

async function runCase(c: Case): Promise<Outcome> {
  let seen: Response | null = null;
  const controller = new AbortController();
  const init: RequestInit = { method: c.method, signal: controller.signal };
  if (c.body) {
    init.headers = { 'Content-Type': 'application/json' };
    init.body = JSON.stringify(c.body);
  }
  // Der fetchJson-Helfer aus der Lektion, mit dem Fake statt fetch
  async function fetchJson(url: string, options: RequestInit) {
    const res = await fakeFetch(c.value, options);
    seen = res.clone(); // Kopie nur für die Anzeige
    if (!res.ok) throw new Error(`HTTP ${res.status} bei ${url}`);
    return res.json();
  }
  const pending = fetchJson(c.url, init);
  if (c.value === 'abort') setTimeout(() => controller.abort(), 5);

  let result: Outcome['result'];
  try {
    result = { ok: true, value: JSON.stringify(await pending) };
  } catch (err) {
    const e = err as Error;
    result = { ok: false, name: e.name, message: e.name === 'Error' ? e.message : '' };
  }
  let response: Outcome['response'] = null;
  const res = seen as Response | null;
  if (res) {
    response = { status: res.status, ok: res.ok, body: await res.text() };
  }
  return { response, result };
}

function requestText(c: Case): string {
  const lines = [`${c.method} ${c.url}`];
  if (c.body) {
    lines.push('Content-Type: application/json', '', JSON.stringify(c.body));
  }
  return lines.join('\n');
}

function why(c: Case, o: Outcome): string {
  if (o.result.ok) return 'Status 2xx, also ok ist true. fetchJson liest den Body als JSON und gibt die Daten zurück.';
  if (o.response) return 'fetch wurde erfüllt. Erst die Prüfung von res.ok in fetchJson wirft einen Fehler.';
  if (c.value === 'abort') return 'Abgebrochen, bevor eine Antwort kam: Es gibt keine Response, fetch lehnt ab.';
  return 'Keine Antwort, also keine Response. fetch selbst lehnt mit einem TypeError ab.';
}

export function RequestWerkstatt() {
  const [caseId, setCaseId] = useState<CaseId>('get-404');
  const c = CASES.find((x) => x.value === caseId) ?? CASES[0];
  const [run, setRun] = useState<{ id: CaseId; outcome: Outcome } | null>(null);

  useEffect(() => {
    let cancelled = false;
    runCase(c).then((outcome) => {
      if (!cancelled) setRun({ id: c.value, outcome });
    });
    return () => {
      cancelled = true;
    };
  }, [c]);

  const current = run && run.id === caseId ? run.outcome : null;

  return (
    <div className="jsfw-mini">
      <Playground
        title="Request-Werkstatt"
        task={null}
        onReset={() => setCaseId('get-404')}
        controls={<Select label="Anfrage" value={caseId} options={CASES} onChange={setCaseId} />}
        previewLabel="Request und Response"
        preview={
          <div className="jsfw-stage">
            <p className="jsfw-call">
              <code>{c.call}</code>
            </p>
            <div className="jsfw-box">
              <p className="jsfw-label">Request</p>
              <pre className="jsfw-pre" tabIndex={0} aria-label="Request">
                <code>{requestText(c)}</code>
              </pre>
            </div>
            <div className="jsfw-box">
              <p className="jsfw-label">Response</p>
              {current ? (
                current.response ? (
                  <dl className="jsfw-dl">
                    <dt>status</dt>
                    <dd>
                      <code>{current.response.status}</code>
                    </dd>
                    <dt>ok</dt>
                    <dd>
                      <code>{String(current.response.ok)}</code>
                    </dd>
                    <dt>Body</dt>
                    <dd>
                      <code>{current.response.body}</code>
                    </dd>
                  </dl>
                ) : (
                  <p className="jsfw-none">keine Response</p>
                )
              ) : (
                <p className="jsfw-none">wartet …</p>
              )}
            </div>
          </div>
        }
        result={
          <div role="status" className="jsfw-result">
            {current ? (
              <>
                <p>
                  <strong>{current.result.ok ? 'fetchJson gibt zurück: ' : 'fetchJson wirft: '}</strong>
                  <code>
                    {current.result.ok
                      ? current.result.value
                      : current.result.message
                        ? `${current.result.name}: ${current.result.message}`
                        : current.result.name}
                  </code>
                </p>
                <p>{why(c, current)}</p>
              </>
            ) : (
              <p>Läuft …</p>
            )}
          </div>
        }
      />
    </div>
  );
}
