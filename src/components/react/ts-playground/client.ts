// Verbindung zum TypeScript-Worker (public/ts-runtime/ts-worker.js). Alle <TsPlayground> einer Seite
// teilen sich einen Worker. Er startet erst beim ersten „Live prüfen“, vorher wird nichts geladen.
import { TS_RUNTIME } from './runtime-info.generated';

export interface TsDiagnostic {
  code: number;
  category: 'error' | 'warning' | 'suggestion' | 'message';
  message: string;
  /** 1-basiert; fehlt bei Fehlern ohne Stelle (z. B. ungültige Compileroption) */
  line?: number;
  col?: number;
  start?: number;
  length?: number;
}

export interface TsQuery {
  /** Zeile mit `// ^?` (1-basiert) */
  line: number;
  /** Zeile mit dem abgefragten Bezeichner (1-basiert) */
  targetLine: number;
  col: number;
  /** Abgefragter Bezeichner, z. B. `rolle` */
  name: string | null;
  /** Anzeige wie im Editor, z. B. `const rolle: "admin"`; null, wenn dort nichts steht */
  text: string | null;
}

export interface TsCheckResult {
  version: string;
  diagnostics: TsDiagnostic[];
  queries: TsQuery[];
  js?: string;
}

export interface TsCheckRequest {
  code: string;
  libs: 'dom' | 'none';
  compilerOptions?: Record<string, unknown>;
  emitJs?: boolean;
}

type Pending = { resolve: (r: TsCheckResult) => void; reject: (e: Error) => void };

let worker: Worker | null = null;
let nextId = 1;
const pending = new Map<number, Pending>();

function failAll(message: string) {
  for (const p of pending.values()) p.reject(new Error(message));
  pending.clear();
  worker?.terminate();
  worker = null; // nächster Versuch startet einen neuen Worker
}

function getWorker(): Worker {
  if (worker) return worker;
  const base = process.env.NEXT_PUBLIC_BASE_PATH ?? '';
  const w = new Worker(`${base}/ts-runtime/ts-worker.js?v=${TS_RUNTIME.cacheKey}`, { name: 'typescript' });
  w.onmessage = (e: MessageEvent<{ id: number; ok: boolean; error?: string } & TsCheckResult>) => {
    const p = pending.get(e.data.id);
    if (!p) return;
    pending.delete(e.data.id);
    if (e.data.ok) p.resolve(e.data);
    else p.reject(new Error(e.data.error ?? 'Unbekannter Fehler'));
  };
  w.onerror = (e) => {
    e.preventDefault();
    failAll(e.message || 'Der Worker konnte nicht starten.');
  };
  worker = w;
  return w;
}

/** Prüft Code im Worker. Der Code wird nur geprüft und übersetzt, nie ausgeführt. */
export function checkTs(req: TsCheckRequest): Promise<TsCheckResult> {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    try {
      getWorker().postMessage({ id, ...req });
    } catch (err) {
      pending.delete(id);
      reject(err instanceof Error ? err : new Error(String(err)));
    }
  });
}

/** Ungefähre Downloadgröße (gzip) als deutscher Text, z. B. „1,4 MB“ */
export function downloadLabel(libs: 'dom' | 'none'): string {
  const { compiler, core, dom } = TS_RUNTIME.gzipBytes;
  const bytes = compiler + core + (libs === 'dom' ? dom : 0);
  return `${(bytes / 1024 / 1024).toLocaleString('de-DE', { maximumFractionDigits: 1, minimumFractionDigits: 1 })} MB`;
}

/** Ist der Compiler auf dieser Seite schon geladen? (Dann entfällt der Hinweis auf die Downloadgröße.) */
export const isRuntimeStarted = () => worker !== null;
