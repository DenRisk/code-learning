'use client';

import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Segmented, Select, Slider, Toggle } from '@/components/playground/controls';
import { Playground, type ComputedValue } from '@/components/playground/Playground';
import '../../../../styles/demos/request-weg.css';

/*
 * Drei kleine Playgrounds für performance/request-weg.
 * 1. Rundreisen bis zum ersten Byte: reine Rechnung (Modell), Rundreisen laut RFC 9293, RFC 8446/9846, RFC 9000/9001.
 * 2. Head-of-Line-Blocking: Modell mit neun Paketen in drei Streams, Schritt für Schritt, ohne Animation.
 * 3. Wie kam diese Seite? Echte Navigation- und Resource-Einträge dieses Tabs.
 */

const fmt = (n: number) => (Math.round(n * 10) / 10 || 0).toLocaleString('de-DE', { maximumFractionDigits: 1 });

function Mini({ children }: { children: ReactNode }) {
  return <div className="rqw-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Rundreisen bis zum ersten Byte                                                          */
/* ------------------------------------------------------------------------------------------ */

type Setup = 'tls12' | 'tls13' | 'quic' | 'quic0' | 'reuse';
type StepKind = 'dns' | 'tcp' | 'tls' | 'quic' | 'req';
interface Step {
  kind: StepKind;
  short: string;
}

const SETUPS: Record<Setup, { label: string; steps: Step[]; text: string }> = {
  tls12: {
    label: 'TCP + TLS 1.2 (z.B. HTTP/1.1)',
    steps: [
      { kind: 'tcp', short: 'TCP' },
      { kind: 'tls', short: 'TLS' },
      { kind: 'tls', short: 'TLS' },
      { kind: 'req', short: 'GET' },
    ],
    text: 'TCP 1 Rundreise, TLS 1.2 zwei, dann erst die Anfrage.',
  },
  tls13: {
    label: 'TCP + TLS 1.3 (z.B. HTTP/2)',
    steps: [
      { kind: 'tcp', short: 'TCP' },
      { kind: 'tls', short: 'TLS' },
      { kind: 'req', short: 'GET' },
    ],
    text: 'TLS 1.3 spart eine Rundreise: Der Schlüsselanteil steckt schon im ClientHello.',
  },
  quic: {
    label: 'QUIC, neue Verbindung (HTTP/3)',
    steps: [
      { kind: 'quic', short: 'QUIC' },
      { kind: 'req', short: 'GET' },
    ],
    text: 'QUIC macht Transport- und TLS-Handshake in einer Rundreise.',
  },
  quic0: {
    label: 'QUIC mit 0-RTT (Wiederaufnahme)',
    steps: [{ kind: 'req', short: 'GET' }],
    text: 'Die Anfrage reist im ersten Paket mit. Ein Angreifer kann sie wiederholen (Replay).',
  },
  reuse: {
    label: 'Bestehende Verbindung',
    steps: [{ kind: 'req', short: 'GET' }],
    text: 'Kein Handshake: der Normalfall für fast alle Dateien nach dem HTML.',
  },
};

export function RoundTripPlayground() {
  const [rtt, setRtt] = useState(100);
  const [setup, setSetup] = useState<Setup>('tls13');
  const [dns, setDns] = useState(true);

  const s = SETUPS[setup];
  // DNS entfällt, wenn die Verbindung schon steht
  const withDns = dns && setup !== 'reuse';
  const steps: Step[] = withDns ? [{ kind: 'dns', short: 'DNS' }, ...s.steps] : s.steps;
  const total = steps.length * rtt;

  return (
    <Mini>
      <Playground
        title="Bis zum ersten Byte"
        task={<p>Wähl einen Verbindungsaufbau. Die Werte sind gerechnet, nicht gemessen.</p>}
        onReset={() => {
          setRtt(100);
          setSetup('tls13');
          setDns(true);
        }}
        controls={
          <>
            <Select label="Verbindung" value={setup} options={(Object.keys(SETUPS) as Setup[]).map((k) => ({ value: k, label: SETUPS[k].label }))} onChange={setSetup} />
            <Slider label="RTT" value={rtt} min={10} max={400} step={10} unit=" ms" onChange={setRtt} />
            <Toggle label="DNS nicht im Cache (+1 RTT)" checked={dns} onChange={setDns} />
          </>
        }
        preview={
          <div className="rqw-box">
            <ol className="rqw-rtts" aria-label="Rundreisen bis zum ersten Byte">
              {steps.map((st, i) => (
                <li key={i} className="rqw-rtt" data-kind={st.kind}>
                  <span className="rqw-rtt-n">{i + 1}</span>
                  <span className="rqw-rtt-l">{st.short}</span>
                </li>
              ))}
            </ol>
            <p className="rqw-sum">
              <b>{steps.length}</b> {steps.length === 1 ? 'Rundreise' : 'Rundreisen'} × {rtt} ms = <b>{fmt(total)} ms</b>
              <span className="rqw-soft"> bis zum ersten Byte</span>
            </p>
          </div>
        }
        result={
          <p>
            {s.text}
            {withDns ? ' Davor kommt DNS.' : ''}
          </p>
        }
        note="Modell: kein Verlust, Serverzeit 0, Resolver mit gleicher RTT, ohne Download."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Head-of-Line-Blocking                                                                   */
/* ------------------------------------------------------------------------------------------ */

type Transport = 'tcp' | 'quic';
type Lost = 'none' | '2' | '5';
type CellState = 'flight' | 'lost' | 'wait' | 'done';

const STREAMS = ['CSS', 'JS', 'Bild'] as const;
// Sendereihenfolge: Pakete 1–9 abwechselnd aus drei Streams
const PACKETS = Array.from({ length: 9 }, (_, i) => ({ n: i + 1, stream: i % 3, part: Math.floor(i / 3) }));
const RESEND_STEP = 10;
const STATE_TEXT: Record<CellState, string> = { flight: 'kommt', lost: 'fehlt', wait: 'wartet', done: 'fertig' };

/** Pro Paket: angekommen? an die Seite übergeben? */
function holModel(transport: Transport, lost: Lost, step: number) {
  const lostN = lost === 'none' ? 0 : Number(lost);
  const arrived = PACKETS.map((p) => (p.n === lostN ? step >= RESEND_STEP : p.n <= step));
  const delivered = PACKETS.map(() => false);
  if (transport === 'tcp') {
    // TCP: ein Bytestrom, alles in Reihenfolge. Nach einer Lücke wartet jedes Paket.
    for (let i = 0; i < PACKETS.length && arrived[i]; i++) delivered[i] = true;
  } else {
    // QUIC: Reihenfolge nur innerhalb eines Streams
    for (let s = 0; s < STREAMS.length; s++) {
      for (const p of PACKETS.filter((x) => x.stream === s)) {
        if (!arrived[p.n - 1]) break;
        delivered[p.n - 1] = true;
      }
    }
  }
  const states: CellState[] = PACKETS.map((p, i) =>
    delivered[i] ? 'done' : arrived[i] ? 'wait' : p.n === lostN && step >= p.n ? 'lost' : 'flight',
  );
  const blocked = STREAMS.filter((_, s) => PACKETS.some((p, i) => p.stream === s && states[i] === 'wait')).length;
  // Warten Pakete anderer Streams als des verlorenen? (nur bei TCP möglich)
  const lostStream = lostN ? PACKETS[lostN - 1].stream : -1;
  const others = PACKETS.some((p, i) => states[i] === 'wait' && p.stream !== lostStream);
  return { states, done: delivered.filter(Boolean).length, wait: states.filter((x) => x === 'wait').length, blocked, others };
}

export function HolBlockingPlayground() {
  const [transport, setTransport] = useState<Transport>('tcp');
  const [lost, setLost] = useState<Lost>('2');
  const [step, setStep] = useState(6);

  const m = holModel(transport, lost, step);

  return (
    <Mini>
      <Playground
        title="Ein Paket geht verloren"
        task={<p>Ein Paket fehlt. Welche Dateien warten?</p>}
        onReset={() => {
          setTransport('tcp');
          setLost('2');
          setStep(6);
        }}
        controls={
          <>
            <Segmented
              label="Transport"
              value={transport}
              options={[
                { value: 'tcp', label: 'HTTP/2 (TCP)' },
                { value: 'quic', label: 'HTTP/3 (QUIC)' },
              ]}
              onChange={setTransport}
            />
            <Segmented
              label="Verloren"
              value={lost}
              options={[
                { value: 'none', label: 'keins' },
                { value: '2', label: 'Paket 2' },
                { value: '5', label: 'Paket 5' },
              ]}
              onChange={setLost}
            />
            <Slider label="Schritt" value={step} min={0} max={RESEND_STEP} onChange={setStep} />
          </>
        }
        preview={
          <div className="rqw-box">
            <div className="rqw-hol" role="table" aria-label={`Pakete nach Schritt ${step}`}>
              {STREAMS.map((name, s) => (
                <div className="rqw-hol-row" role="row" key={name}>
                  <span className="rqw-hol-name" role="rowheader">
                    {name}
                  </span>
                  {PACKETS.filter((p) => p.stream === s).map((p) => {
                    const st = m.states[p.n - 1];
                    return (
                      <span className="rqw-pkt" role="cell" data-state={st} key={p.n}>
                        <b>#{p.n}</b> {STATE_TEXT[st]}
                      </span>
                    );
                  })}
                </div>
              ))}
            </div>
            <p className="rqw-sum">
              Übergeben <b>{m.done}</b>/9 · wartend <b>{m.wait}</b> · blockiert <b>{m.blocked}</b>
            </p>
          </div>
        }
        result={
          <p>
            {lost === 'none'
              ? 'Ohne Verlust verhalten sich beide gleich.'
              : m.wait === 0
                ? step >= RESEND_STEP
                  ? 'Die Neusendung (Schritt 10) schließt die Lücke.'
                  : 'Noch wartet nichts. Geh weiter.'
                : transport === 'tcp'
                  ? `TCP übergibt nur in Reihenfolge. Hinter der Lücke ${m.wait === 1 ? 'wartet 1 Paket' : `warten ${m.wait} Pakete`}${m.others ? ', auch von Dateien ohne Verlust' : ''}.`
                  : `QUIC ordnet nur pro Stream. Nur ${STREAMS[(Number(lost) - 1) % 3]} wartet, der Rest läuft weiter.`}
          </p>
        }
        note="Modell: ein Paket pro Schritt, die Neusendung kommt in Schritt 10."
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Wie kam diese Seite?                                                                    */
/* ------------------------------------------------------------------------------------------ */

type Conn = 'cache' | 'opaque' | 'new' | 'reused';
interface Row {
  name: string;
  proto: string;
  conn: Conn;
  dns: boolean;
  tls: boolean;
}
type GroupBy = 'proto' | 'conn';

const CONN_TEXT: Record<Conn, string> = {
  new: 'neue Verbindung',
  reused: 'Verbindung wiederverwendet',
  cache: 'aus dem Cache',
  opaque: 'keine Angaben (fremd)',
};

function classify(e: PerformanceResourceTiming): Row {
  const dns = e.domainLookupEnd - e.domainLookupStart > 0;
  const connect = e.connectEnd - e.connectStart > 0;
  let conn: Conn;
  if (e.transferSize === 0 && e.decodedBodySize > 0) conn = 'cache';
  else if (e.transferSize === 0 && e.decodedBodySize === 0 && e.requestStart === 0) conn = 'opaque';
  else conn = connect || dns ? 'new' : 'reused';
  // Leeres Protokoll: laut Spezifikation bei fremden Dateien ohne Timing-Allow-Origin.
  // Chrome lässt es auch bei Antworten aus dem Cache und bei 304 leer (auf diesem Gerät beobachtet).
  const empty = conn === 'opaque' ? '(leer) fremd' : conn === 'cache' ? '(leer) Cache' : e.transferSize === 300 ? '(leer) 304' : '(leer)';
  return { name: e.name, proto: e.nextHopProtocol || empty, conn, dns, tls: connect && e.secureConnectionStart > 0 };
}

function readRows(): Row[] {
  const nav = performance.getEntriesByType('navigation') as PerformanceResourceTiming[];
  const res = performance.getEntriesByType('resource') as PerformanceResourceTiming[];
  return [...nav, ...res].map(classify);
}

export function PageProtocolPlayground() {
  const [rows, setRows] = useState<Row[] | 'unsupported' | null>(null);
  const [by, setBy] = useState<GroupBy>('proto');
  // Erst nach dem Einhängen lesen, sonst unterscheiden sich Server- und Client-HTML
  const [local, setLocal] = useState(false);

  const read = useCallback(() => {
    if (typeof performance === 'undefined' || typeof performance.getEntriesByType !== 'function') {
      setRows('unsupported');
      return;
    }
    setRows(readRows());
  }, []);

  useEffect(() => {
    setLocal(/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname));
    read();
    // Nachgeladene Dateien kommen noch dazu
    const t = window.setTimeout(read, 2500);
    return () => window.clearTimeout(t);
  }, [read]);

  const list = Array.isArray(rows) ? rows : null;
  const groups = new Map<string, number>();
  if (list) for (const r of list) {
    const k = by === 'proto' ? r.proto : CONN_TEXT[r.conn];
    groups.set(k, (groups.get(k) ?? 0) + 1);
  }
  const sorted = [...groups.entries()].sort((a, b) => b[1] - a[1]);
  const max = Math.max(1, ...sorted.map(([, n]) => n));

  const count = (c: Conn) => (list ? list.filter((r) => r.conn === c).length : 0);
  const newConns = count('new');
  const withDns = list ? list.filter((r) => r.dns).length : 0;
  const withTls = list ? list.filter((r) => r.tls).length : 0;
  const protos = list ? [...new Set(list.map((r) => r.proto))] : [];

  const computed: ComputedValue[] = list
    ? [
        { label: 'Einträge', value: String(list.length) },
        { label: 'Neue Verbindungen', value: String(newConns), hint: `davon mit DNS ${withDns}, mit TLS ${withTls}` },
      ]
    : [];


  return (
    <Mini>
      <Playground
        title="Wie kam diese Seite?"
        task={<p>Echte Einträge dieses Tabs. Wie viele Dateien brauchten eine neue Verbindung?</p>}
        onReset={() => {
          setBy('proto');
          read();
        }}
        controls={
          <Segmented
            label="Gruppieren nach"
            value={by}
            options={[
              { value: 'proto', label: 'Protokoll' },
              { value: 'conn', label: 'Verbindung' },
            ]}
            onChange={(v) => {
              setBy(v);
              read();
            }}
          />
        }
        preview={
          rows === 'unsupported' ? (
            <p className="rqw-warn">Dein Browser liefert keine Timing-Einträge.</p>
          ) : !list ? (
            <p className="rqw-soft">Lese Einträge …</p>
          ) : (
            <div className="rqw-box">
              <div className="rqw-bars" role="table" aria-label={by === 'proto' ? 'Einträge je Protokoll' : 'Einträge je Verbindungsart'}>
                {sorted.map(([k, n]) => (
                  <div className="rqw-bar-row" role="row" key={k}>
                    <span className="rqw-bar-label" role="rowheader">
                      {by === 'proto' ? <code>{k}</code> : k}
                    </span>
                    <span className="rqw-bar-track" role="cell" aria-label={`${n} Einträge`}>
                      <span className="rqw-bar" style={{ width: `${(n / max) * 100}%` }} />
                    </span>
                    <span className="rqw-bar-n" role="cell">
                      {n}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )
        }
        computed={computed}
        result={
          list ? (
            <p>
              {by === 'proto'
                ? `Protokolle laut ALPN: ${protos.filter((p) => !p.startsWith('(')).join(', ') || 'keins gemeldet'}.${protos.some((p) => p.startsWith('(')) ? ' Leer: fremd ohne Timing-Allow-Origin, in Chrome auch bei Cache und 304.' : ''}${local ? ' Der Dev-Server spricht nur http/1.1.' : ''}`
                : newConns <= 1
                  ? 'Fast alles lief über eine offene Verbindung. Dann sind DNS- und Connect-Phase 0.'
                  : `${newConns} neue Verbindungen, ${count('reused')} Einträge über offene. Dort sind DNS- und Connect-Phase 0.`}
            </p>
          ) : null
        }
        note={
          local
            ? 'Auf diesem Gerät gemessen. Auf localhost ist ein Aufbau oft kürzer als die Zeitauflösung.'
            : 'Auf diesem Gerät gemessen.'
        }
      />
    </Mini>
  );
}
