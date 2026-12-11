'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/gefuehlte-performance.css';

/*
 * Drei kleine Playgrounds für performance/gefuehlte-performance.
 * Alle Wartezeiten sind ein Modell mit setTimeout, es geht kein Request raus.
 * 1. Gleiche Ladezeit, vier Arten zu warten (nichts, Spinner, Skeleton, Inhalt zuerst).
 * 2. Merken-Button: pessimistisch gegen optimistisch, Server-Fehler per Schalter.
 * 3. Flackern: Spinner sofort gegen „nach 300 ms, mindestens 500 ms“. Zeiten mit performance.now() gemessen.
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="gfp-mini">{children}</div>;
}

const fmtS = (ms: number) => `${(ms / 1000).toLocaleString('de-DE', { maximumFractionDigits: 1 })}\u00A0s`;

/** Merkt sich alle Timer und räumt sie beim Verlassen der Seite ab */
function useTimers() {
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const set = timers.current;
    return () => {
      set.forEach((t) => window.clearTimeout(t));
      set.clear();
    };
  }, []);
  const later = (fn: () => void, ms: number) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      fn();
    }, ms);
    timers.current.add(id);
    return id;
  };
  const cancel = (id: number) => {
    window.clearTimeout(id);
    timers.current.delete(id);
  };
  const cancelAll = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current.clear();
  };
  return { later, cancel, cancelAll };
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Gleiche Ladezeit, vier Arten zu warten                                                  */
/* ------------------------------------------------------------------------------------------ */

type Dur = '300' | '2000' | '6000';
type Kind = 'blank' | 'spinner' | 'skeleton' | 'partial';
type Phase = 'idle' | 'loading' | 'done';

const KINDS: { id: Kind; label: string }[] = [
  { id: 'blank', label: 'Nichts' },
  { id: 'spinner', label: 'Spinner' },
  { id: 'skeleton', label: 'Skeleton' },
  { id: 'partial', label: 'Inhalt zuerst' },
];

const ADVICE: Record<Dur, { fits: Kind[]; text: string }> = {
  '300': {
    fits: ['blank'],
    text: 'Unter 1 s: lieber nichts zeigen. Spinner und Skeleton blitzen nur kurz auf und lenken ab.',
  },
  '2000': {
    fits: ['spinner', 'skeleton'],
    text: '2 bis 10 s: Spinner für einen Bereich, Skeleton für eine ganze Seite. „Nichts“ wirkt kaputt.',
  },
  '6000': {
    fits: ['spinner', 'skeleton'],
    text: 'Wie bei 2 s. Erst ab etwa 10 s gehört ein Fortschrittsbalken mit Zeitangabe hin.',
  },
};

function CardBody({ kind, phase }: { kind: Kind; phase: Phase }) {
  if (phase !== 'loading') {
    return (
      <>
        <div className="gfp-img" />
        <p className="gfp-name">Wanderschuh Alpin</p>
        <p className="gfp-price">89,90 € · auf Lager</p>
      </>
    );
  }
  if (kind === 'blank') return null;
  if (kind === 'spinner') {
    return (
      <div className="gfp-spin-wrap">
        <span className="gfp-spinner" />
        <span className="gfp-spin-text">Lädt …</span>
      </div>
    );
  }
  return (
    <>
      <div className="gfp-img gfp-bone" />
      {kind === 'partial' ? <p className="gfp-name">Wanderschuh Alpin</p> : <div className="gfp-line gfp-bone" />}
      <div className="gfp-line gfp-line-short gfp-bone" />
    </>
  );
}

export function LoadFeedbackPlayground() {
  const [dur, setDur] = useState<Dur>('2000');
  const [phase, setPhase] = useState<Phase>('idle');
  const [ran, setRan] = useState<Dur | null>(null);
  const { later, cancelAll } = useTimers();

  const start = () => {
    cancelAll();
    setPhase('loading');
    setRan(dur);
    later(() => setPhase('done'), Number(dur));
  };

  const advice = ADVICE[dur];

  return (
    <Mini>
      <Playground
        title="Vier Arten zu warten"
        task={<p>Dauer wählen, „Laden“ klicken. Welche Karte wirkt am besten?</p>}
        onReset={() => {
          cancelAll();
          setDur('2000');
          setPhase('idle');
          setRan(null);
        }}
        controls={
          <div className="gfp-ctl-row">
            <Segmented
              label="Ladezeit (simuliert)"
              value={dur}
              options={[
                { value: '300', label: '0,3 s' },
                { value: '2000', label: '2 s' },
                { value: '6000', label: '6 s' },
              ]}
              onChange={(v) => {
                setDur(v);
              }}
            />
            <button type="button" className="btn btn-primary gfp-run" onClick={start}>
              Laden
            </button>
          </div>
        }
        preview={
          <div className="gfp-grid" aria-busy={phase === 'loading'}>
            {KINDS.map((k) => (
              <div key={k.id} className="gfp-cell">
                <p className="gfp-cell-head">
                  <span>{k.label}</span>
                  {advice.fits.includes(k.id) && <span className="gfp-fit">passt</span>}
                </p>
                <div className="gfp-card" data-kind={k.id} data-phase={phase}>
                  <CardBody kind={k.id} phase={phase} />
                </div>
              </div>
            ))}
          </div>
        }
        result={
          <>
            <p>
              {advice.text}{' '}
              <span className="gfp-small">
                {phase === 'loading' && ran && `(Lädt … ${fmtS(Number(ran))})`}
                {phase === 'done' && ran && `(Fertig nach ${fmtS(Number(ran))})`}
              </span>
            </p>
            <p className="gfp-sr" role="status">
              {phase === 'loading' ? 'Karten laden' : phase === 'done' ? 'Karten geladen' : ''}
            </p>
          </>
        }
        note={<>Simuliert. „passt“ nach der Faustregel der NN/g.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Merken: pessimistisch gegen optimistisch                                                */
/* ------------------------------------------------------------------------------------------ */

const SERVER_MS = 1500;

export function OptimisticPlayground() {
  const [fail, setFail] = useState(false);
  const failRef = useRef(false);
  const changeFail = (v: boolean) => {
    failRef.current = v;
    setFail(v);
  };
  const { later, cancelAll } = useTimers();

  // Pessimistisch: erst nach der Antwort umschalten
  const [pSaved, setPSaved] = useState(false);
  const [pPending, setPPending] = useState(false);
  const [pMsg, setPMsg] = useState('');

  // Optimistisch: sofort umschalten, bei Fehler zurück
  const [oShown, setOShown] = useState(false);
  const [oMsg, setOMsg] = useState('');
  const [rollbacks, setRollbacks] = useState(0);
  const confirmed = useRef(false);
  const seq = useRef(0);

  const clickPessimistic = () => {
    if (pPending) return;
    const next = !pSaved;
    setPPending(true);
    setPMsg('Speichert …');
    const willFail = failRef.current;
    later(() => {
      setPPending(false);
      if (willFail) {
        setPMsg('Fehler: nicht gespeichert.');
      } else {
        setPSaved(next);
        setPMsg(next ? 'Gespeichert.' : 'Entfernt.');
      }
    }, SERVER_MS);
  };

  const clickOptimistic = () => {
    const next = !oShown;
    setOShown(next);
    setOMsg('Wird gespeichert …');
    const id = ++seq.current;
    const willFail = failRef.current;
    later(() => {
      if (!willFail) confirmed.current = next;
      if (id !== seq.current) return; // ein neuerer Klick ist unterwegs
      if (willFail) {
        setOShown(confirmed.current);
        setOMsg('Fehler: Speichern ging nicht. Zurückgesetzt.');
        setRollbacks((n) => n + 1);
      } else {
        setOMsg(next ? 'Gespeichert.' : 'Entfernt.');
      }
    }, SERVER_MS);
  };

  const reset = () => {
    cancelAll();
    changeFail(false);
    setPSaved(false);
    setPPending(false);
    setPMsg('');
    setOShown(false);
    setOMsg('');
    setRollbacks(0);
    confirmed.current = false;
    seq.current += 1;
  };

  return (
    <Mini>
      <Playground
        title="Merken: warten oder sofort?"
        task={<p>Klick beide Buttons. Dann den Fehler einschalten und nochmal.</p>}
        onReset={reset}
        controls={<Toggle label="Server antwortet mit Fehler" checked={fail} onChange={changeFail} />}
        preview={
          <div className="gfp-opt">
            <div className="gfp-opt-col">
              <p className="gfp-cell-head">Pessimistisch</p>
              <button
                type="button"
                className="gfp-like"
                aria-pressed={pSaved}
                aria-disabled={pPending || undefined}
                data-pending={pPending || undefined}
                onClick={clickPessimistic}
              >
                <span aria-hidden="true">{pSaved ? '★' : '☆'}</span> {pSaved ? 'Gemerkt' : 'Merken'}
              </button>
              <p className="gfp-msg" role="status" data-error={pMsg.startsWith('Fehler') || undefined}>
                {pMsg}
              </p>
            </div>
            <div className="gfp-opt-col">
              <p className="gfp-cell-head">Optimistisch</p>
              <button type="button" className="gfp-like" aria-pressed={oShown} onClick={clickOptimistic}>
                <span aria-hidden="true">{oShown ? '★' : '☆'}</span> {oShown ? 'Gemerkt' : 'Merken'}
              </button>
              <p className="gfp-msg" role="status" data-error={oMsg.startsWith('Fehler') || undefined}>
                {oMsg}
              </p>
            </div>
          </div>
        }
        result={
          <>
            <p>
              Rückmeldung nach dem Klick: pessimistisch nach <strong>{fmtS(SERVER_MS)}</strong>, optimistisch <strong>sofort</strong>.
            </p>
            <p>
              {fail
                ? 'Mit Fehler: Optimistisch springt der Stern zurück, und eine Meldung sagt, warum.'
                : 'Ohne Fehler merkst du bei optimistisch gar nicht, dass der Server noch arbeitet.'}{' '}
              Zurückgesetzt: {rollbacks}×.
            </p>
          </>
        }
        note={<>Modell: Der „Server“ ist ein Timer mit {fmtS(SERVER_MS)} Antwortzeit.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Flackern vermeiden                                                                      */
/* ------------------------------------------------------------------------------------------ */

type Req = '150' | '400' | '1500';
const AFTER = 300;
const MINIMUM = 500;
const SCALE = 2000; // Zeitachse 0 bis 2 s

interface Lane {
  spinner: boolean;
  shownAt: number | null;
  hiddenAt: number | null;
  contentAt: number | null;
}

const EMPTY: Lane = { spinner: false, shownAt: null, hiddenAt: null, contentAt: null };

function Timeline({ lane, req }: { lane: Lane; req: number }) {
  const pct = (ms: number) => `${Math.min(100, (ms / SCALE) * 100)}%`;
  const hasSpin = lane.shownAt !== null && lane.hiddenAt !== null;
  return (
    <div className="gfp-track" aria-hidden="true">
      <span className="gfp-track-req" style={{ width: pct(req) }} />
      {hasSpin && (
        <span
          className="gfp-track-spin"
          style={{ left: pct(lane.shownAt!), width: pct(Math.max(8, lane.hiddenAt! - lane.shownAt!)) }}
        />
      )}
      {lane.contentAt !== null && <span className="gfp-track-done" style={{ left: pct(lane.contentAt) }} />}
    </div>
  );
}

function laneText(lane: Lane) {
  const spin =
    lane.shownAt === null
      ? 'kein Spinner'
      : lane.hiddenAt === null
        ? 'Spinner läuft'
        : `Spinner ${Math.round((lane.hiddenAt - lane.shownAt) / 10) * 10} ms`;
  const content = lane.contentAt === null ? '' : ` · Inhalt ${Math.round(lane.contentAt / 10) * 10} ms`;
  return spin + content;
}

export function FlickerPlayground() {
  const [req, setReq] = useState<Req>('150');
  const [ranReq, setRanReq] = useState(150);
  const [a, setA] = useState<Lane>(EMPTY);
  const [b, setB] = useState<Lane>(EMPTY);
  const [running, setRunning] = useState(false);
  const { later, cancel, cancelAll } = useTimers();

  const start = () => {
    cancelAll();
    const r = Number(req);
    setRanReq(r);
    setRunning(true);
    const t0 = performance.now();
    const now = () => performance.now() - t0;

    // A: Spinner sofort, bis die Antwort da ist
    setA({ spinner: true, shownAt: 0, hiddenAt: null, contentAt: null });
    // B: erst nach 300 ms, dann mindestens 500 ms
    setB(EMPTY);
    let bShown: number | null = null;
    const showTimer = later(() => {
      bShown = now();
      const at = bShown;
      setB({ spinner: true, shownAt: at, hiddenAt: null, contentAt: null });
    }, AFTER);

    later(() => {
      const end = now();
      setA({ spinner: false, shownAt: 0, hiddenAt: end, contentAt: end });
      if (bShown === null) {
        cancel(showTimer);
        setB({ spinner: false, shownAt: null, hiddenAt: null, contentAt: end });
        setRunning(false);
        return;
      }
      const shown = bShown;
      const rest = MINIMUM - (end - shown);
      const hide = () => {
        const h = now();
        setB({ spinner: false, shownAt: shown, hiddenAt: h, contentAt: h });
        setRunning(false);
      };
      if (rest > 0) later(hide, rest);
      else hide();
    }, r);
  };

  const reset = () => {
    cancelAll();
    setReq('150');
    setRanReq(150);
    setA(EMPTY);
    setB(EMPTY);
    setRunning(false);
  };

  const lanes: { key: string; title: string; lane: Lane }[] = [
    { key: 'a', title: 'Sofort', lane: a },
    { key: 'b', title: 'Verzögert', lane: b },
  ];
  const done = !running && a.contentAt !== null && b.contentAt !== null;

  return (
    <Mini>
      <Playground
        title="Spinner ohne Flackern"
        task={<p>Antwortzeit wählen, „Starten“ klicken. Wo blitzt etwas auf?</p>}
        onReset={reset}
        controls={
          <div className="gfp-ctl-row">
            <Segmented
              label="Antwortzeit (simuliert)"
              value={req}
              options={[
                { value: '150', label: '0,15 s' },
                { value: '400', label: '0,4 s' },
                { value: '1500', label: '1,5 s' },
              ]}
              onChange={setReq}
            />
            <button type="button" className="btn btn-primary gfp-run" onClick={start} disabled={running}>
              Starten
            </button>
          </div>
        }
        preview={
          <div className="gfp-lanes">
            {lanes.map(({ key, title, lane }) => (
              <div key={key} className="gfp-lane">
                <div className="gfp-lane-box">
                  <span className="gfp-lane-title">{title}</span>
                  {lane.spinner ? (
                    <span className="gfp-spin-wrap gfp-spin-row">
                      <span className="gfp-spinner gfp-spinner-sm" />
                      <span className="gfp-spin-text">Lädt …</span>
                    </span>
                  ) : lane.contentAt !== null ? (
                    <span className="gfp-lane-done">3 Treffer</span>
                  ) : null}
                </div>
                <Timeline lane={lane} req={ranReq} />
              </div>
            ))}
            <div className="gfp-axis" aria-hidden="true">
              <span>0</span>
              <span>1 s</span>
              <span>2 s</span>
            </div>
            <p className="gfp-legend">
              <span className="gfp-key gfp-key-req" /> Anfrage <span className="gfp-key gfp-key-spin" /> Spinner{' '}
              <span className="gfp-key gfp-key-done" /> Inhalt da
            </p>
          </div>
        }
        result={
          <>
            {done ? (
              <ul className="gfp-res">
                <li>
                  <strong>Sofort:</strong> {laneText(a)}
                </li>
                <li>
                  <strong>Verzögert:</strong> {laneText(b)}
                </li>
              </ul>
            ) : (
              <p>{running ? 'Läuft …' : 'Noch nicht gestartet.'}</p>
            )}
            {done && ranReq === 150 && <p>Sofort blitzt der Spinner nur auf. Verzögert erscheint keiner.</p>}
            {done && ranReq === 400 && <p>Mindestzeit: Der Inhalt kommt später als die Antwort.</p>}
            {done && ranReq === 1500 && <p>Lange Anfrage: Beide sehen fast gleich aus.</p>}
            <p className="gfp-sr" role="status">
              {done ? `Sofort: ${laneText(a)}. Verzögert: ${laneText(b)}.` : ''}
            </p>
          </>
        }
        note={<>Verzögert: nach 300 ms, mind. 500 ms. Simuliert, auf diesem Gerät gemessen.</>}
      />
    </Mini>
  );
}
