'use client';

import { useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-state-grundlagen.css';

/*
 * Zwei kleine Modelle für angular/state-grundlagen (Support-Tool mit Tickets).
 * Hier läuft kein Angular. Nachgebaut ist nur das dokumentierte Grundverhalten von Signals
 * (angular.dev/guide/signals, geprüft Dezember 2026, Angular 22.3):
 * - Wer ein Signal liest, sieht immer dessen aktuellen Wert. Eine Kopie in einem zweiten Signal
 *   ändert sich nicht mit.
 * - computed() leitet seinen Wert aus den gelesenen Signals ab und ist damit nie veraltet.
 */

type Status = 'offen' | 'erledigt';

interface Ticket {
  id: number;
  title: string;
  status: Status;
}

/* Erfundene Tickets, nur für die Anzeige */
const START: Ticket[] = [
  { id: 101, title: 'Login geht nicht', status: 'offen' },
  { id: 102, title: 'Rechnung fehlt', status: 'offen' },
  { id: 103, title: 'Passwort ändern', status: 'erledigt' },
  { id: 104, title: 'Export langsam', status: 'offen' },
];

const openOf = (list: Ticket[]) => list.filter((t) => t.status === 'offen').length;

function closeFirst(list: Ticket[]): { next: Ticket[]; id: number | null } {
  const hit = list.find((t) => t.status === 'offen');
  if (!hit) return { next: list, id: null };
  return { next: list.map((t) => (t.id === hit.id ? { ...t, status: 'erledigt' } : t)), id: hit.id };
}

function TicketRows({ tickets, label }: { tickets: Ticket[]; label: string }) {
  return (
    <ul className="ngsm-list" aria-label={label}>
      {tickets.map((t) => (
        <li key={t.id} data-status={t.status}>
          <span className="ngsm-id">#{t.id}</span>
          <span className="ngsm-title">{t.title}</span>
          <span className="ngsm-chip">{t.status}</span>
        </li>
      ))}
    </ul>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Kopien oder eine Quelle                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Aufbau = 'kopie' | 'quelle';

const Q_START = 'Schließ in der Liste ein Ticket und sieh dann auf den Header.';

export function KopieOderQuellePlayground() {
  const [mode, setMode] = useState<Aufbau>('kopie');
  const [list, setList] = useState<Ticket[]>(START);
  const [headerCopy, setHeaderCopy] = useState<Ticket[]>(START);
  const [msg, setMsg] = useState(Q_START);

  const reset = (m: Aufbau = mode) => {
    setMode(m);
    setList(START);
    setHeaderCopy(START);
    setMsg(Q_START);
  };

  const close = () => {
    const r = closeFirst(list);
    if (r.id === null) {
      setMsg('Alle Tickets sind erledigt. Setz das Modell zurück.');
      return;
    }
    setList(r.next);
    if (mode === 'quelle') {
      setHeaderCopy(r.next);
      setMsg(`#${r.id} erledigt. Header und Liste lesen dasselbe Signal im Store: beide zeigen ${openOf(r.next)} offen.`);
    } else {
      setMsg(`#${r.id} erledigt, aber nur in der Kopie der Liste. Der Header hat seine eigene Kopie und zeigt weiter ${openOf(headerCopy)}.`);
    }
  };

  const headerCount = mode === 'quelle' ? openOf(list) : openOf(headerCopy);
  const stale = headerCount !== openOf(list);

  return (
    <div className="ngsm-mini">
      <Playground
        title="Zwei Kopien oder eine Quelle?"
        task={<p>Header und Liste zeigen dieselben Tickets.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngsm-ctl">
            <Segmented
              label="Aufbau"
              value={mode}
              options={[
                { value: 'kopie', label: 'Zwei Kopien' },
                { value: 'quelle', label: 'Eine Quelle' },
              ]}
              onChange={(v) => reset(v)}
            />
            <button type="button" className="btn btn-ghost ngsm-btn" onClick={close}>
              Schließen
            </button>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsm-stack">
            <div className="ngsm-card" data-stale={stale || undefined}>
              <p className="ngsm-head">
                <strong>Header</strong>
                <span className="ngsm-badge">{headerCount} offen</span>
                {stale && <span className="ngsm-warn">veraltet</span>}
              </p>
              <code className="ngsm-c">{mode === 'quelle' ? 'store.openCount()' : 'eigene Kopie: signal(tickets)'}</code>
            </div>
            <div className="ngsm-card">
              <p className="ngsm-head">
                <strong>Liste</strong>
                <span className="ngsm-badge">{openOf(list)} offen</span>
              </p>
              <code className="ngsm-c">{mode === 'quelle' ? 'store.tickets()' : 'eigene Kopie: signal(tickets)'}</code>
              <TicketRows tickets={list} label="Tickets in der Liste" />
            </div>
          </div>
        }
        result={
          <p role="status" className="ngsm-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Gespeichert oder berechnet                                                               */
/* ------------------------------------------------------------------------------------------ */

type Zaehler = 'signal' | 'computed';

const CODE: Record<Zaehler, string> = {
  signal: `openCount = signal(3);
close():  openCount.update((n) => n - 1)
remove(): Zähler vergessen`,
  computed: `openCount = computed(() =>
  tickets().filter(isOpen).length);`,
};

const Z_START = 'Schließ ein Ticket, dann lösch eins.';

export function GespeichertOderBerechnetPlayground() {
  const [mode, setMode] = useState<Zaehler>('signal');
  const [tickets, setTickets] = useState<Ticket[]>(START);
  const [stored, setStored] = useState(openOf(START));
  const [msg, setMsg] = useState(Z_START);

  const reset = (m: Zaehler = mode) => {
    setMode(m);
    setTickets(START);
    setStored(openOf(START));
    setMsg(Z_START);
  };

  const close = () => {
    const r = closeFirst(tickets);
    if (r.id === null) {
      setMsg('Kein offenes Ticket mehr. Setz das Modell zurück.');
      return;
    }
    setTickets(r.next);
    if (mode === 'signal') {
      setStored((n) => n - 1);
      setMsg(`#${r.id} erledigt. close() hat den Zähler von Hand verringert: Er stimmt noch.`);
    } else {
      setMsg(`#${r.id} erledigt. computed() zählt neu: ${openOf(r.next)} offen.`);
    }
  };

  const remove = () => {
    const first = tickets[0];
    if (!first) {
      setMsg('Keine Tickets mehr. Setz das Modell zurück.');
      return;
    }
    const next = tickets.slice(1);
    setTickets(next);
    if (mode === 'signal') {
      setMsg(`#${first.id} gelöscht. remove() vergisst den Zähler: openCount() zeigt ${stored}, offen sind ${openOf(next)}.`);
    } else {
      setMsg(`#${first.id} gelöscht. computed() zählt neu: ${openOf(next)} offen. Vergessen kann man nichts.`);
    }
  };

  const shown = mode === 'signal' ? stored : openOf(tickets);
  const wrong = shown !== openOf(tickets);

  return (
    <div className="ngsm-mini">
      <Playground
        title="Zähler speichern oder berechnen?"
        task={<p>Der Store zählt die offenen Tickets.</p>}
        onReset={() => reset()}
        controls={
          <div className="ngsm-ctl">
            <Segmented
              label="openCount"
              value={mode}
              options={[
                { value: 'signal', label: 'signal()' },
                { value: 'computed', label: 'computed()' },
              ]}
              onChange={(v) => reset(v)}
            />
            <div className="ngsm-row">
              <button type="button" className="btn btn-ghost ngsm-btn" onClick={close}>
                Schließen
              </button>
              <button type="button" className="btn btn-ghost ngsm-btn" onClick={remove}>
                Löschen
              </button>
            </div>
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsm-stack">
            <pre className="ngsm-code">
              <code>{CODE[mode]}</code>
            </pre>
            <div className="ngsm-card" data-stale={wrong || undefined}>
              <p className="ngsm-head">
                <code>openCount()</code>
                <span className="ngsm-badge">{shown}</span>
                <span>wirklich offen: {openOf(tickets)}</span>
                {wrong && <span className="ngsm-warn">falsch</span>}
              </p>
              <TicketRows tickets={tickets} label="Tickets im Store" />
            </div>
          </div>
        }
        result={
          <p role="status" className="ngsm-result">
            {msg}
          </p>
        }
        note={<>Modell: vereinfacht nachgebaut, kein echtes Angular.</>}
      />
    </div>
  );
}
