'use client';

import { startTransition, useActionState, useEffect, useOptimistic, useRef, useState } from 'react';
import { useFormStatus } from 'react-dom';
import { Segmented, Toggle } from '@/components/playground/controls';
import { Facts, MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/react-actions.css';

// Drei kleine Demos zur Lektion „Actions und optimistische Updates“. Formulare und Hooks sind echtes React.
// Nur der Server ist nachgestellt: Er antwortet nach einer kurzen Pause, gesendet wird nichts.

const DELAY = 1200;
const SAMPLE = 'Tolle Tastatur';
const pretendServer = () => new Promise<void>((resolve) => setTimeout(resolve, DELAY));

function SendButton({ pending, label = 'Senden' }: { pending: boolean; label?: string }) {
  return (
    <button type="submit" className="ract-btn" disabled={pending}>
      {pending ? 'Sendet …' : label}
    </button>
  );
}

/** Feld ohne value. Der Beispieltext steht nur im DOM, deshalb leert das Zurücksetzen von React ihn wirklich. */
function useSampleText() {
  const input = useRef<HTMLInputElement>(null);
  const fill = () => {
    if (input.current) input.current.value = SAMPLE;
  };
  useEffect(() => {
    if (input.current) input.current.value = SAMPLE;
  }, []);
  return { input, fill };
}

interface FieldProps {
  input: React.RefObject<HTMLInputElement | null>;
  fill: () => void;
  defaultValue: string;
  pending: boolean;
}

function CommentField({ input, fill, defaultValue, pending }: FieldProps) {
  return (
    <>
      <label className="ract-field">
        <span>Dein Kommentar</span>
        <input ref={input} className="ract-input" name="text" defaultValue={defaultValue} maxLength={40} autoComplete="off" required />
      </label>
      <div className="ract-row">
        <SendButton pending={pending} />
        <button type="button" className="ract-btn ract-btn--quiet" onClick={fill}>
          Beispieltext
        </button>
      </div>
    </>
  );
}

/* ---------- 1. useActionState: Fehler zurückgeben, Eingabe behalten ---------- */

type Answer = 'error' | 'ok';
const ANSWER_OPTIONS = [
  { value: 'error' as const, label: 'lehnt ab' },
  { value: 'ok' as const, label: 'speichert' },
];

interface FormState {
  outcome: 'idle' | 'ok' | 'lost' | 'kept';
  text: string;
}
const FORM_START: FormState = { outcome: 'idle', text: '' };

const FORM_RESULT: Record<FormState['outcome'], string> = {
  idle: 'Noch nichts gesendet.',
  ok: 'Gespeichert. React hat das Feld geleert.',
  lost: 'Die Meldung ist da, der Text ist weg. Auch nach einem zurückgegebenen Fehler leert React das Feld.',
  kept: 'Der Text steht im State und ist der neue defaultValue. Darauf setzt React das Feld zurück.',
};

const formCode = (keep: boolean) => `const [state, sendAction, isPending] =
  useActionState(sendComment, { error: ''${keep ? ", text: ''" : ''} });

<form action={sendAction}>
  <input name="text"${keep ? ' defaultValue={state.text}' : ''} />
  <button disabled={isPending}>Senden</button>
  {state.error && <p role="alert">{state.error}</p>}
</form>

// in sendComment, wenn der Server ablehnt:
return { error: 'Nicht gespeichert.'${keep ? ', text' : ''} };`;

export function FehlerZurueckgebenDemo() {
  const [answer, setAnswer] = useState<Answer>('error');
  const [keep, setKeep] = useState(false);
  const { input, fill } = useSampleText();

  const [state, dispatch, isPending] = useActionState(async (_prev: FormState, data: FormData | null): Promise<FormState> => {
    if (!data) return FORM_START;
    await pretendServer();
    if (answer === 'ok') return { outcome: 'ok', text: '' };
    return keep ? { outcome: 'kept', text: String(data.get('text')) } : { outcome: 'lost', text: '' };
  }, FORM_START);

  const restart = () => {
    fill();
    startTransition(() => dispatch(null));
  };
  const failed = state.outcome === 'lost' || state.outcome === 'kept';

  return (
    <MiniPlayground
      title="Fehler zurückgeben"
      task="Sende den Kommentar und achte auf das Feld. Schalte dann „Eingabe behalten“ ein."
      onReset={() => {
        setAnswer('error');
        setKeep(false);
        restart();
      }}
      controls={
        <>
          <Segmented
            label="Der Server (nachgestellt)"
            value={answer}
            options={ANSWER_OPTIONS}
            onChange={(next) => {
              setAnswer(next);
              restart();
            }}
          />
          <Toggle
            label="Eingabe behalten"
            checked={keep}
            onChange={(next) => {
              setKeep(next);
              restart();
            }}
          />
        </>
      }
      result={isPending ? 'Die Action läuft. Der Knopf ist gesperrt.' : FORM_RESULT[state.outcome]}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={formCode(keep)} /> }]}
    >
      <form action={dispatch} className="ract-form">
        <CommentField input={input} fill={fill} defaultValue={state.text} pending={isPending} />
        <div className="ract-message">
          {failed && !isPending && (
            <p className="ract-error" role="alert">
              Nicht gespeichert. Versuch es noch einmal.
            </p>
          )}
        </div>
      </form>
      <Facts items={[{ label: <code>isPending</code>, value: String(isPending) }]} />
    </MiniPlayground>
  );
}

/* ---------- 2. useFormStatus: richtig und falsch platziert ---------- */

type Place = 'outside' | 'inside';
const PLACE_OPTIONS = [
  { value: 'outside' as const, label: 'beim Formular' },
  { value: 'inside' as const, label: 'im Knopf' },
];

interface StatusFormProps {
  sendAction: () => Promise<void>;
  onSubmit: () => void;
}

/** Bewusst falsch: Der Hook steht in der Komponente, die das Formular selbst rendert */
function OutsideForm({ sendAction, onSubmit }: StatusFormProps) {
  const { pending } = useFormStatus();
  return (
    <form action={sendAction} onSubmit={onSubmit}>
      <SendButton pending={pending} label="Kommentar senden" />
    </form>
  );
}

function StatusButton() {
  const { pending } = useFormStatus();
  return <SendButton pending={pending} label="Kommentar senden" />;
}

function InsideForm({ sendAction, onSubmit }: StatusFormProps) {
  return (
    <form action={sendAction} onSubmit={onSubmit}>
      <StatusButton />
    </form>
  );
}

const PLACE_CODE: Record<Place, string> = {
  outside: `function CommentForm() {
  // falsch: Über dieser Komponente gibt es kein Formular
  const { pending } = useFormStatus();
  return (
    <form action={sendAction}>
      <button disabled={pending}>Senden</button>
    </form>
  );
}`,
  inside: `function SubmitButton() {
  // richtig: Das Formular umschließt diese Komponente
  const { pending } = useFormStatus();
  return <button disabled={pending}>Senden</button>;
}

function CommentForm() {
  return (
    <form action={sendAction}>
      <SubmitButton />
    </form>
  );
}`,
};

export function FormStatusDemo() {
  const [place, setPlace] = useState<Place>('outside');
  const [round, setRound] = useState(0);
  const [sent, setSent] = useState(0);
  const [done, setDone] = useState(0);
  const current = useRef(0);

  const restart = (next: Place) => {
    current.current += 1;
    setPlace(next);
    setRound((n) => n + 1);
    setSent(0);
    setDone(0);
  };

  async function sendAction() {
    const mine = current.current;
    await pretendServer();
    // Antworten aus einer Runde vor dem Zurücksetzen zählen nicht mehr
    if (mine === current.current) setDone((n) => n + 1);
  }

  const running = sent - done;
  const Form = place === 'inside' ? InsideForm : OutsideForm;
  const inside = place === 'inside';

  return (
    <MiniPlayground
      title="Wo steht useFormStatus?"
      task="Tippe schnell mehrmals auf den Knopf, erst so, dann mit dem Hook im Knopf."
      onReset={() => restart('outside')}
      controls={<Segmented label="Der Hook steht" value={place} options={PLACE_OPTIONS} onChange={restart} />}
      result={
        inside
          ? 'Der Hook findet das Formular über sich. Der Knopf sperrt sich, solange gesendet wird.'
          : 'Der Hook findet kein Formular über sich. pending bleibt false, und jeder Tipp sendet noch einmal.'
      }
      details={[{ label: 'Code', content: <MiniCode lang="text" code={PLACE_CODE[place]} /> }]}
    >
      <Form key={round} sendAction={sendAction} onSubmit={() => setSent((n) => n + 1)} />
      <Facts
        items={[
          { label: 'Gerade unterwegs', value: running, tone: running > 1 ? 'bad' : undefined },
          { label: 'Insgesamt gesendet', value: sent },
        ]}
      />
    </MiniPlayground>
  );
}

/* ---------- 3. useOptimistic: sofort zeigen, bei Fehler zurück ---------- */

interface Comment {
  id: number;
  text: string;
  sending?: boolean;
}
interface ListState {
  comments: Comment[];
  outcome: 'idle' | 'ok' | 'error';
  text: string;
}
const LIST_START: ListState = { comments: [{ id: 1, text: 'Leise und schnell' }], outcome: 'idle', text: '' };

type Show = 'now' | 'later';
const SHOW_OPTIONS = [
  { value: 'now' as const, label: 'sofort' },
  { value: 'later' as const, label: 'nach der Antwort' },
];

const listCode = (show: Show) =>
  show === 'now'
    ? `const [state, dispatch, isPending] =
  useActionState(sendComment, initialState);
const [shown, addOptimistic] = useOptimistic(
  state.comments,
  (list, text) => [...list, { id: 0, text, sending: true }],
);

function sendAction(formData) {
  addOptimistic(String(formData.get('text')));
  dispatch(formData);
}

<form action={sendAction}>…</form>
{shown.map(…)}`
    : `const [state, dispatch, isPending] =
  useActionState(sendComment, initialState);

<form action={dispatch}>…</form>
{state.comments.map(…)}`;

export function OptimistischDemo() {
  const [show, setShow] = useState<Show>('now');
  const [reject, setReject] = useState(false);
  const { input, fill } = useSampleText();

  const [state, dispatch, isPending] = useActionState(async (prev: ListState, data: FormData | null): Promise<ListState> => {
    if (!data) return LIST_START;
    const text = String(data.get('text'));
    await pretendServer();
    if (reject) return { ...prev, outcome: 'error', text };
    return { comments: [...prev.comments, { id: prev.comments.length + 1, text }], outcome: 'ok', text: '' };
  }, LIST_START);
  const [shown, addOptimistic] = useOptimistic(state.comments, (list: Comment[], text: string) => [...list, { id: 0, text, sending: true }]);

  function sendAction(data: FormData) {
    if (show === 'now') addOptimistic(String(data.get('text')));
    dispatch(data);
  }
  const restart = () => {
    fill();
    startTransition(() => dispatch(null));
  };

  let result = 'Noch nichts gesendet.';
  if (isPending) {
    result = shown.length > state.comments.length ? 'Die Anzeige ist dem State voraus.' : 'Die Liste ändert sich erst nach der Antwort.';
  } else if (state.outcome === 'ok') {
    result = 'Der echte State hat den Kommentar jetzt auch.';
  } else if (state.outcome === 'error') {
    result = 'Es gilt wieder der echte State. Dein Text steht noch im Feld.';
  }

  return (
    <MiniPlayground
      title="Kommentar senden"
      task="Sende einen Kommentar. Lass dann den Server ablehnen."
      onReset={() => {
        setShow('now');
        setReject(false);
        restart();
      }}
      controls={
        <>
          <Segmented label="Kommentar erscheint" value={show} options={SHOW_OPTIONS} onChange={setShow} />
          <Toggle label="Server (nachgestellt) lehnt ab" checked={reject} onChange={setReject} />
        </>
      }
      result={result}
      details={[{ label: 'Code', content: <MiniCode lang="text" code={listCode(show)} /> }]}
    >
      <form action={sendAction} className="ract-form">
        <CommentField input={input} fill={fill} defaultValue={state.text} pending={isPending} />
      </form>
      <div className="ract-message">
        {state.outcome === 'error' && !isPending ? (
          <p className="ract-error" role="alert">
            Nicht gesendet. Versuch es noch einmal.
          </p>
        ) : (
          <p className="ract-count">
            Kommentare in der Anzeige: <strong>{shown.length}</strong>, im State: <strong>{state.comments.length}</strong>
          </p>
        )}
      </div>
      <ul className="ract-list" aria-label="Neueste Kommentare">
        {shown.slice(-2).map((c) => (
          <li key={c.id} data-sending={c.sending}>
            <span>{c.text}</span>
            {c.sending && <em>wird gesendet …</em>}
          </li>
        ))}
      </ul>
    </MiniPlayground>
  );
}
