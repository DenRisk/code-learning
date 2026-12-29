'use client';

import { useId, useState, type ReactNode } from 'react';
import { Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-content-projection.css';

/*
 * Drei kleine Modelle für angular/content-projection. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026).
 * 1. Slot-Zuordnung: Regeln aus angular.dev „Content projection“ und aus projection.ts
 *    (matchingProjectionSlotIndex): Die erste passende Stelle mit select gewinnt, sonst die
 *    (letzte) Stelle ohne select, sonst wird der Knoten nicht angezeigt. Dynamische Bindungen
 *    sieht select nicht. ngProjectAs ersetzt die Identität des Elements. Fallback-Inhalt
 *    erscheint, wenn in den Slot nichts projiziert wird.
 * 2. Wann wird erstellt? Projizierter Inhalt gehört zur Eltern-View: Angular erstellt ihn immer,
 *    auch wenn <ng-content> in einem geschlossenen @if steht. Ein ng-template entsteht erst,
 *    wenn ein Outlet es rendert, und wird mit ihm zerstört.
 * 3. Template-Kontext: let-x ohne Wert liest $implicit, let-x="key" liest context.key.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngcp-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Slot-Zuordnung                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Marker = 'none' | 'attr' | 'cls' | 'dyn' | 'both' | 'as';
type Slot = 'header' | 'body' | 'footer' | 'none';
type ChildId = 'h2' | 'p' | 'button';

const MARKERS: { value: Marker; label: string }[] = [
  { value: 'none', label: '(kein Marker)' },
  { value: 'attr', label: 'card-header' },
  { value: 'cls', label: 'class="card-footer"' },
  { value: 'dyn', label: '[class.card-footer]="true"' },
  { value: 'both', label: 'card-header class="card-footer"' },
  { value: 'as', label: 'ngProjectAs="[card-header]"' },
];

const CHILDREN: { id: ChildId; tag: string; text: string }[] = [
  { id: 'h2', tag: 'h2', text: 'Bestellung' },
  { id: 'p', tag: 'p', text: '3 Artikel' },
  { id: 'button', tag: 'button', text: 'Bezahlen' },
];

const START_MARKERS: Record<ChildId, Marker> = { h2: 'attr', p: 'none', button: 'cls' };

/** Passt der Marker statisch auf [card-header] bzw. .card-footer? */
function matches(m: Marker) {
  // ngProjectAs: Angular vergleicht nur noch mit diesem Wert, nicht mit dem Element selbst.
  if (m === 'as') return { header: true, footer: false };
  // [class.x]="…" ist eine Bindung. select sieht nur statische Attribute und Klassen.
  return { header: m === 'attr' || m === 'both', footer: m === 'cls' || m === 'both' };
}

/** Slots im Card-Template in dieser Reihenfolge: header (select), body (ohne select), footer (select) */
function slotOf(m: Marker, hasDefault: boolean): Slot {
  const hit = matches(m);
  if (hit.header) return 'header'; // erste passende Stelle gewinnt
  if (hit.footer) return 'footer';
  return hasDefault ? 'body' : 'none';
}

function whyText(m: Marker, slot: Slot) {
  if (m === 'dyn') return `Bindung, unsichtbar für select. ${slot === 'none' ? 'Kein Slot.' : 'Default-Slot.'}`;
  if (m === 'both') return 'passt auf beide, der Header gewinnt.';
  if (m === 'as') return 'nur der ngProjectAs-Wert zählt.';
  if (slot === 'none') return 'kein passender Slot.';
  return null;
}

const SLOT_LABEL: Record<Slot, string> = { header: 'Header', body: 'Body', footer: 'Footer', none: 'nicht im DOM' };

export function SlotZuordnungPlayground() {
  const [markers, setMarkers] = useState<Record<ChildId, Marker>>(START_MARKERS);
  const [hasDefault, setHasDefault] = useState(true);

  const placed = CHILDREN.map((c) => ({ ...c, marker: markers[c.id], slot: slotOf(markers[c.id], hasDefault) }));
  const inSlot = (s: Slot) => placed.filter((p) => p.slot === s);
  const footerEmpty = inSlot('footer').length === 0;
  // Gleicher Grund bei mehreren Kindern: ein gemeinsamer Satz
  const reasons = new Map<string, string[]>();
  for (const p of placed) {
    const why = whyText(p.marker, p.slot);
    if (why) reasons.set(why, [...(reasons.get(why) ?? []), `<${p.tag}>`]);
  }
  const notes = [...reasons].map(([why, tags]) => `${tags.join(', ')}: ${why}`);

  const summary = (['header', 'body', 'footer'] as Slot[])
    .map((s) => `${SLOT_LABEL[s]}: ${inSlot(s).map((p) => p.tag).join(', ') || (s === 'footer' ? 'Fallback' : 'leer')}`)
    .join(' · ');
  const dropped = inSlot('none');

  const chip = (p: (typeof placed)[number]) => (
    <li key={p.id} className="ngcp-chip">
      <code>&lt;{p.tag}&gt;</code> {p.text}
    </li>
  );

  return (
    <Mini>
      <Playground
        title="Slot-Zuordnung"
        task={<p>Gib den Kindern Marker. Wo landen sie?</p>}
        onReset={() => {
          setMarkers(START_MARKERS);
          setHasDefault(true);
        }}
        controls={
          <div className="ngcp-ctl-slot">
            <div className="ngcp-tpl" role="group" aria-label="Eltern-Template mit Markern">
              <code>&lt;app-card&gt;</code>
              {CHILDREN.map((c) => (
                <div key={c.id} className="ngcp-tline">
                  <code>&lt;{c.tag}</code>
                  <select
                    className="pg-select ngcp-tsel"
                    aria-label={`Marker am ${c.tag}-Element`}
                    value={markers[c.id]}
                    onChange={(e) => setMarkers((prev) => ({ ...prev, [c.id]: e.target.value as Marker }))}
                  >
                    {MARKERS.map((m) => (
                      <option key={m.value} value={m.value}>
                        {m.label}
                      </option>
                    ))}
                  </select>
                  <code>&gt;</code>
                </div>
              ))}
              <code>&lt;/app-card&gt;</code>
            </div>
            <Toggle label="Default-Slot <ng-content />" checked={hasDefault} onChange={setHasDefault} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcp-slots">
            <div className="ngcp-card" aria-label="Gerenderte Card" role="group">
              <section className="ngcp-zone" data-slot="header" aria-label="Header">
                <p className="ngcp-zone-head">
                  Header <code>[card-header]</code>
                </p>
                <ul>{inSlot('header').map(chip)}</ul>
              </section>
              <section className="ngcp-zone" data-slot="body" data-off={!hasDefault || undefined} aria-label="Body">
                <p className="ngcp-zone-head">{hasDefault ? 'Body (Default-Slot)' : 'Body: kein Slot'}</p>
                <ul>{inSlot('body').map(chip)}</ul>
              </section>
              <section className="ngcp-zone" data-slot="footer" aria-label="Footer">
                <p className="ngcp-zone-head">
                  Footer <code>.card-footer</code>
                </p>
                <ul>
                  {inSlot('footer').map(chip)}
                  {footerEmpty && (
                    <li className="ngcp-chip ngcp-chip-fb">
                      Schließen <span className="ngcp-soft">(Fallback)</span>
                    </li>
                  )}
                </ul>
              </section>
            </div>
            {dropped.length > 0 && (
              <div className="ngcp-dropped">
                <p className="ngcp-zone-head">Nicht im DOM (aber erstellt)</p>
                <ul>{dropped.map(chip)}</ul>
              </div>
            )}
          </div>
        }
        result={
          <div role="status" className="ngcp-result">
            <p className={notes.length ? 'sr-only' : undefined}>
              <strong>{summary}.</strong>
            </p>
            {notes.map((n) => (
              <p key={n}>{n}</p>
            ))}
          </div>
        }
        note={<>Modell nach dem Angular-Quelltext (v22).</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wann wird erstellt?                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Variant = 'proj' | 'tpl';

interface Entry {
  id: number;
  text: string;
  kind: 'hook' | 'dom' | 'http';
}

interface VarState {
  alive: number | null; // Nummer der lebenden Instanz
  created: number;
  requests: number;
  log: Entry[];
}

interface World {
  pageOpen: boolean;
  panelOpen: boolean;
  seq: number;
  proj: VarState;
  tpl: VarState;
}

const EMPTY: VarState = { alive: null, created: 0, requests: 0, log: [] };
const START_WORLD: World = { pageOpen: false, panelOpen: false, seq: 0, proj: EMPTY, tpl: EMPTY };

function step(w: World, action: 'page' | 'panel'): World {
  let seq = w.seq;
  const add = (v: VarState, ...items: Omit<Entry, 'id'>[]): VarState => ({
    ...v,
    log: [...v.log, ...items.map((it) => ({ ...it, id: ++seq }))],
  });
  const create = (v: VarState, extra?: string): VarState => {
    const n = v.created + 1;
    const next = add(
      v,
      { text: `Chart #${n}: constructor`, kind: 'hook' },
      { text: `Chart #${n}: ngOnInit → lädt Daten`, kind: 'http' },
      ...(extra ? [{ text: extra, kind: 'dom' as const }] : []),
    );
    return { ...next, alive: n, created: n, requests: v.requests + 1 };
  };
  const destroy = (v: VarState): VarState => (v.alive === null ? v : { ...add(v, { text: `Chart #${v.alive}: ngOnDestroy`, kind: 'hook' }), alive: null });

  let { proj, tpl, pageOpen, panelOpen } = w;
  if (action === 'page') {
    if (!pageOpen) {
      pageOpen = true;
      panelOpen = false;
      // Projiziert: die Eltern-View erstellt den Inhalt sofort, auch wenn das Panel zu ist.
      proj = create(proj, 'Panel zu: nicht im DOM');
      tpl = add(tpl, { text: 'Vorlage wartet, nichts erstellt', kind: 'dom' });
    } else {
      pageOpen = false;
      panelOpen = false;
      proj = destroy(proj);
      tpl = tpl.alive === null ? add(tpl, { text: 'nichts zu zerstören', kind: 'dom' }) : destroy(tpl);
    }
  } else if (pageOpen) {
    panelOpen = !panelOpen;
    if (panelOpen) {
      proj = add(proj, { text: 'eingehängt, kein Hook', kind: 'dom' });
      tpl = create(tpl);
    } else {
      proj = add(proj, { text: 'ausgehängt, Instanz lebt weiter', kind: 'dom' });
      tpl = destroy(tpl);
    }
  }
  return { pageOpen, panelOpen, seq, proj, tpl };
}

const VARIANTS: { id: Variant; title: string }[] = [
  { id: 'proj', title: 'A: ng-content im @if' },
  { id: 'tpl', title: 'B: ng-template' },
];

export function ErstellZeitpunktPlayground() {
  const [w, setW] = useState<World>(START_WORLD);
  const [last, setLast] = useState('Öffne die Seite.');
  const headId = useId();

  const act = (a: 'page' | 'panel') => {
    const next = step(w, a);
    setW(next);
    const desc =
      a === 'page'
        ? next.pageOpen
          ? `Panel zu. A hat Chart #${next.proj.created} schon erstellt, B nichts.`
          : `Seite weg. Erst jetzt zerstört A seinen Chart.`
        : next.panelOpen
          ? `Panel offen. A hängt nur ein, B erstellt Chart #${next.tpl.created}.`
          : 'Panel zu. A hängt nur aus, B zerstört seinen Chart.';
    setLast(desc);
  };

  return (
    <Mini>
      <Playground
        title="Wann wird erstellt?"
        task={<p>Öffne die Seite, dann klapp das Panel auf und zu.</p>}
        onReset={() => {
          setW(START_WORLD);
          setLast('Öffne die Seite.');
        }}
        controls={
          <div className="ngcp-btns">
            <button type="button" className="btn btn-ghost ngcp-btn" onClick={() => act('page')}>
              {w.pageOpen ? 'Seite verlassen' : 'Seite öffnen'}
            </button>
            <button type="button" className="btn btn-ghost ngcp-btn" onClick={() => act('panel')} disabled={!w.pageOpen} aria-pressed={w.panelOpen}>
              Panel offen
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcp-cols" role="group" aria-labelledby={headId}>
            <p id={headId} className="ngcp-sr">
              Protokoll der Lifecycle-Hooks für beide Varianten
            </p>
            {VARIANTS.map((v) => {
              const s = w[v.id];
              const shown = s.log.slice(-3);
              return (
                <section key={v.id} className="ngcp-col" aria-label={v.title}>
                  <p className="ngcp-col-head">
                    <strong>{v.title}</strong>{' '}
                    {s.alive !== null ? (
                      <span className="ngcp-pill" data-on>
                        #{s.alive} lebt{v.id === 'proj' && !w.panelOpen ? ', unsichtbar' : ''}
                      </span>
                    ) : (
                      <span className="ngcp-pill">keine Instanz</span>
                    )}
                  </p>
                  <ol className="ngcp-log" aria-label={`Protokoll ${v.title}`}>
                    {shown.length === 0 && <li className="ngcp-log-empty">noch nichts</li>}
                    {shown.map((e) => (
                      <li key={e.id} data-kind={e.kind}>
                        {e.text}
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        }
        computed={[{ label: 'Instanzen und Requests', value: `A: ${w.proj.created} · B: ${w.tpl.created}` }]}
        result={
          <p role="status" className="ngcp-result">
            {last}
          </p>
        }
        note={<>Modell nach angular.dev (v22), letzte drei Einträge.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Template-Kontext                                                                         */
/* ------------------------------------------------------------------------------------------ */

type UserDecl = 'implicit' | 'implicitExplicit' | 'wrong';
type IndexDecl = 'index' | 'dollar';

const USER_DECLS: { value: UserDecl; label: string }[] = [
  { value: 'implicit', label: 'let-user' },
  { value: 'implicitExplicit', label: 'let-user="$implicit"' },
  { value: 'wrong', label: 'let-user="user"' },
];
const INDEX_DECLS: { value: IndexDecl; label: string }[] = [
  { value: 'index', label: 'let-i="index"' },
  { value: 'dollar', label: 'let-i="$index"' },
];

const USERS = ['Ada', 'Linus', 'Grace'];

export function TemplateKontextPlayground() {
  const [userDecl, setUserDecl] = useState<UserDecl>('implicit');
  const [indexDecl, setIndexDecl] = useState<IndexDecl>('index');

  const userOk = userDecl !== 'wrong';
  const indexOk = indexDecl === 'index';
  const userLabel = USER_DECLS.find((d) => d.value === userDecl)!.label;
  const indexLabel = INDEX_DECLS.find((d) => d.value === indexDecl)!.label;

  const rows = USERS.map((name, i) => `${indexOk ? i + 1 : 'NaN'}. ${name}`);

  return (
    <Mini>
      <Playground
        title="Template-Kontext"
        task={<p>Wie holt das Template seine Variablen?</p>}
        onReset={() => {
          setUserDecl('implicit');
          setIndexDecl('index');
        }}
        controls={
          <div className="ngcp-ctl ngcp-ctl-2">
            <Select label="Variable user" value={userDecl} options={USER_DECLS} onChange={setUserDecl} />
            <Select label="Variable i" value={indexDecl} options={INDEX_DECLS} onChange={setIndexDecl} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngcp-ctx">
            <pre className="ngcp-code" aria-label="Kontext und Template">
              <code>
                {'// Kontext: { $implicit: u, index: i }\n'}
                {`<ng-template #row ${userLabel} ${indexLabel}>\n`}
                {'  {{ i + 1 }}. {{ user.name }}\n'}
                {'</ng-template>'}
              </code>
            </pre>
            {userOk ? (
              <p className="ngcp-rows" aria-label="Gerenderte Zeilen">
                {rows.join(' · ')}
              </p>
            ) : (
              <p className="ngcp-error">TypeError: Cannot read properties of undefined (reading &apos;name&apos;)</p>
            )}
          </div>
        }
        computed={[
          {
            label: 'Gelesen',
            value: `user = ${userOk ? '$implicit' : 'undefined'} · i = ${indexOk ? 'index' : 'undefined'}`,
          },
        ]}
        result={
          <p role="status" className="ngcp-result">
            {!userOk
              ? 'Der Kontext hat keinen Schlüssel „user“. user ist undefined, user.name wirft einen Fehler.'
              : !indexOk
                ? '$index gibt es nur in @for. Im Kontext heißt der Schlüssel index. i ist undefined, i + 1 ergibt NaN.'
                : userDecl === 'implicit'
                  ? 'let-user ohne Wert liest $implicit. let-i="index" liest context.index.'
                  : 'let-user="$implicit" ist dasselbe wie let-user, nur ausgeschrieben.'}
          </p>
        }
        note={<>Modell nach angular.dev (NgTemplateOutlet, v22). Fehlertext wie in Chrome.</>}
      />
    </Mini>
  );
}
