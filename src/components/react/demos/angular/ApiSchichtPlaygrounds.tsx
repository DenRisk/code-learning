'use client';

import { useMemo, useState } from 'react';
import { Observable, catchError, map, of, throwError } from 'rxjs';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-api-schicht.css';

/*
 * Zwei kleine Modelle für angular/api-schicht (Ladestationen einer Smart-City-App).
 * Es läuft kein Angular. Demo 1 rechnet nur nach, welche Datei ein umbenanntes Feld liest.
 * Demo 2 nutzt echtes RxJS 7.8 (map, catchError, throwError); Server und HttpClient sind simuliert.
 */

/* ------------------------------------------------------------------------------------------ */
/* 1. Das Backend benennt ein Feld um                                                          */
/* ------------------------------------------------------------------------------------------ */

type Mode = 'ohne' | 'mit';

const MODE_OPTIONS: { value: Mode; label: string }[] = [
  { value: 'ohne', label: 'ohne Mapper' },
  { value: 'mit', label: 'mit Mapper' },
];

/** Antwort des Servers im Modell */
const DTO_V1 = { title: 'Marktplatz', free_points: 3, total_points: 8 } as Record<string, string | number>;
const DTO_V2 = { title: 'Marktplatz', available_points: 3, total_points: 8 } as Record<string, string | number>;

type RowState = 'ok' | 'fix' | 'folge';
interface Row {
  file: string;
  code: string;
  out: string;
  state: RowState;
}

function rows(mode: Mode, v2: boolean): Row[] {
  const dto = v2 ? DTO_V2 : DTO_V1;
  // Was der Code zur Laufzeit liest: im Modell einfach der Feldzugriff auf das JSON
  const free = dto.free_points as number | undefined;
  const total = dto.total_points as number;
  const txt = (v: number | undefined) => (v === undefined ? '' : String(v));
  const marker = (v: number | undefined) => ((v as number) > 0 ? 'grün' : 'rot');
  const broken = free === undefined;

  if (mode === 'ohne') {
    const st: RowState = broken ? 'fix' : 'ok';
    return [
      { file: 'station-api.ts', code: 'get<StationDto[]>(url)', out: 'reicht JSON durch', state: 'ok' },
      { file: 'station-list.ts', code: '{{ s.free_points }} frei', out: `„${txt(free)} frei“`, state: st },
      { file: 'station-card.ts', code: '{{ s.free_points }} von {{ s.total_points }}', out: `„${txt(free)} von ${total}“`, state: st },
      { file: 'map-marker.ts', code: "s.free_points > 0 ? 'grün' : 'rot'", out: marker(free), state: st },
    ];
  }
  const st: RowState = broken ? 'folge' : 'ok';
  return [
    { file: 'station-api.ts', code: 'free: dto.free_points', out: broken ? 'free = undefined' : 'free = 3', state: broken ? 'fix' : 'ok' },
    { file: 'station-list.ts', code: '{{ s.free }} frei', out: `„${txt(free)} frei“`, state: st },
    { file: 'station-card.ts', code: '{{ s.free }} von {{ s.total }}', out: `„${txt(free)} von ${total}“`, state: st },
    { file: 'map-marker.ts', code: "s.free > 0 ? 'grün' : 'rot'", out: marker(free), state: st },
  ];
}

const BADGE: Record<RowState, string> = { ok: 'ok', fix: 'anpassen', folge: 'Code bleibt' };

export function MapperPlayground() {
  const [mode, setMode] = useState<Mode>('ohne');
  const [v2, setV2] = useState(false);
  const list = rows(mode, v2);
  const toFix = list.filter((r) => r.state === 'fix').length;
  const dto = v2 ? DTO_V2 : DTO_V1;

  let text: string;
  if (!v2) text = 'Alles stimmt: 3 von 8 frei, Marker grün. Schalte die API v2 ein.';
  else if (mode === 'ohne') text = `Leere Zahl und roter Marker. Du änderst ${toFix} Komponenten. TypeScript meldet nichts.`;
  else text = 'Dieselben Symptome, aber du änderst nur den Mapper. Die Komponenten bleiben, wie sie sind.';

  return (
    <div className="ngapi-mini">
      <Playground
        title="Das Backend benennt ein Feld um"
        task={<p>Schalte die API v2 ein: Aus <code>free_points</code> wird <code>available_points</code>.</p>}
        onReset={() => {
          setMode('ohne');
          setV2(false);
        }}
        controls={
          <>
            <Segmented label="Dein Code" value={mode} options={MODE_OPTIONS} onChange={setMode} />
            <Toggle label="Server sendet API v2" checked={v2} onChange={setV2} />
          </>
        }
        previewLabel="Modell"
        preview={
          <div className="ngapi-stack">
            <pre className="ngapi-json" aria-label="Antwort des Servers">
              {JSON.stringify(dto)}
            </pre>
            <ul className="ngapi-rows" aria-label="Dateien">
              {list.map((r) => (
                <li key={r.file} className="ngapi-row" data-state={r.state}>
                  <span className="ngapi-file">{r.file}</span>
                  <span className="ngapi-badge">{BADGE[r.state]}</span>
                  <span className="ngapi-line">
                    <code className="ngapi-code">{r.code}</code> <span className="ngapi-out">→ {r.out}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        }
        result={
          <p role="status" className="ngapi-result">
            {text}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Ein Request durch die Schichten                                                          */
/* ------------------------------------------------------------------------------------------ */

type Answer = '200' | '404' | '0';

const ANSWER_OPTIONS: { value: Answer; label: string }[] = [
  { value: '200', label: '200 OK' },
  { value: '404', label: '404' },
  { value: '0', label: 'Netz weg' },
];

/** Steht im Modell für HttpErrorResponse */
class FakeHttpError {
  constructor(
    readonly status: number,
    readonly statusText: string,
  ) {}
}

interface StationDto {
  station_id: string;
  title: string;
  free_points: number;
  total_points: number;
}
interface Station {
  id: string;
  name: string;
  free: number;
  total: number;
}

const toStation = (dto: StationDto): Station => ({ id: dto.station_id, name: dto.title, free: dto.free_points, total: dto.total_points });

/** Simulierter HttpClient: liefert sofort eine Antwort oder einen Fehler */
function fakeGet(answer: Answer): Observable<StationDto> {
  if (answer === '200') return of({ station_id: 's-12', title: 'Marktplatz', free_points: 3, total_points: 8 });
  if (answer === '404') return throwError(() => new FakeHttpError(404, 'Not Found'));
  return throwError(() => new FakeHttpError(0, 'Unknown Error'));
}

interface Trace {
  server: string;
  http: string;
  api: string;
  ui: string;
  wrong: boolean;
}

/** Baut die echte RxJS-Kette des Service und abonniert sie (läuft synchron). */
function runChain(answer: Answer, swallow: boolean): Trace {
  let api = '';
  const chain = fakeGet(answer).pipe(
    map((dto) => {
      api = 'map(toStation) → Station';
      return toStation(dto) as Station | null;
    }),
    catchError((err: FakeHttpError) => {
      if (swallow) {
        api = 'catchError: alles → null';
        return of(null);
      }
      if (err.status === 404) {
        api = 'catchError: 404 → null';
        return of(null);
      }
      api = `catchError: reicht Status ${err.status} weiter`;
      return throwError(() => err);
    }),
  );

  let ui = '';
  chain.subscribe({
    next: (s) => (ui = s ? `${s.name}: ${s.free} von ${s.total} frei` : 'Diese Station gibt es nicht mehr.'),
    error: () => (ui = 'Keine Verbindung. [Erneut versuchen]'),
  });

  const server = answer === '200' ? '200, JSON mit free_points' : answer === '404' ? '404 Not Found' : 'nicht erreicht';
  const http =
    answer === '200' ? 'next(StationDto), complete' : `error(HttpErrorResponse), status ${answer === '404' ? 404 : 0}`;
  return { server, http, api, ui, wrong: swallow && answer === '0' };
}

export function SchichtenPlayground() {
  const [answer, setAnswer] = useState<Answer>('200');
  const [swallow, setSwallow] = useState(false);
  const t = useMemo(() => runChain(answer, swallow), [answer, swallow]);

  let text: string;
  if (t.wrong) text = 'Falsch: Das Netz ist weg, die Seite sagt aber „gibt es nicht“. Wiederholen bietet sie nicht an.';
  else if (answer === '200') text = 'Die Komponente bekommt eine Station und sieht das DTO nie.';
  else if (answer === '404') text = 'Der Service übersetzt 404 in null. Die Komponente zeigt eine fachliche Meldung.';
  else text = 'Status 0 heißt Netz oder Timeout. Der Service reicht den Fehler weiter, die Komponente bietet Wiederholen an.';

  const layers: { name: string; value: string }[] = [
    { name: 'Komponente', value: t.ui },
    { name: 'StationApi', value: t.api },
    { name: 'HttpClient', value: t.http },
    { name: 'Server', value: t.server },
  ];

  return (
    <div className="ngapi-mini">
      <Playground
        title="Ein Request durch die Schichten"
        task={<p>Wähle die Antwort des Servers für <code>getById(&apos;s-12&apos;)</code>.</p>}
        onReset={() => {
          setAnswer('200');
          setSwallow(false);
        }}
        controls={
          <>
            <Segmented label="Antwort" value={answer} options={ANSWER_OPTIONS} onChange={setAnswer} />
            <Toggle label="Service verschluckt Fehler" checked={swallow} onChange={setSwallow} />
          </>
        }
        previewLabel="Modell"
        preview={
          <ol className="ngapi-layers" aria-label="Schichten, oben die Komponente, unten der Server">
            {layers.map((l) => (
              <li key={l.name} className="ngapi-layer" data-wrong={l.name === 'Komponente' && t.wrong ? 'true' : undefined}>
                <span className="ngapi-lname">{l.name}</span>
                <span className="ngapi-lval">{l.value}</span>
              </li>
            ))}
          </ol>
        }
        result={
          <p role="status" className="ngapi-result">
            {text}
          </p>
        }
        note={<>Modell: echtes RxJS (map, catchError), Server und HttpClient simuliert, kein echtes Angular.</>}
      />
    </div>
  );
}
