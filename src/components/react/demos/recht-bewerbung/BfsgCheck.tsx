'use client';

import { useId, useState, type ReactNode } from 'react';
import { Icon } from '../../Icon';
import type { IconName } from '../../../../lib/icons';
import '../../../../styles/demos/recht-bewerbung.css';

type QId = 'who' | 'audience' | 'offer' | 'micro';
type Answers = Partial<Record<QId, string>>;
type Kind = 'likely' | 'exempt' | 'unlikely' | 'other';

interface Option {
  value: string;
  label: string;
  hint?: string;
}

interface Question {
  id: QId;
  legend: string;
  help?: string;
  options: Option[];
}

interface Result {
  kind: Kind;
  title: string;
  body: ReactNode;
}

const ORDER: QId[] = ['who', 'audience', 'offer', 'micro'];

const QUESTIONS: Record<QId, Question> = {
  who: {
    id: 'who',
    legend: 'Wer bietet das Angebot an?',
    options: [
      { value: 'company', label: 'Ein Unternehmen', hint: 'z.B. Shop, Bank, Agentur, Hersteller' },
      { value: 'public', label: 'Eine Behörde oder andere öffentliche Stelle', hint: 'z.B. Bundesbehörde, Land, Kommune' },
    ],
  },
  audience: {
    id: 'audience',
    legend: 'Richtet sich das Angebot an Verbraucherinnen und Verbraucher?',
    options: [
      { value: 'b2c', label: 'Ja, auch an Privatpersonen' },
      { value: 'b2b', label: 'Nein, nur an Unternehmen (B2B)' },
    ],
  },
  offer: {
    id: 'offer',
    legend: 'Was bietest du an?',
    options: [
      {
        value: 'service',
        label: 'Eine Dienstleistung aus dem Katalog des BFSG',
        hint: 'Online-Shop oder Online-Buchung mit Vertragsschluss, Bankdienste für Verbraucher, Telekommunikation, E-Books, Websites und Apps im Personenverkehr',
      },
      {
        value: 'product',
        label: 'Ein Produkt aus dem Katalog des BFSG',
        hint: 'Computer, Notebook, Tablet, Smartphone, Selbstbedienungsterminal, Router, E-Book-Lesegerät',
      },
      { value: 'other', label: 'Etwas anderes', hint: 'z.B. eine reine Info- oder Imageseite ohne Vertragsschluss' },
    ],
  },
  micro: {
    id: 'micro',
    legend: 'Ist dein Unternehmen ein Kleinstunternehmen?',
    help: 'Kleinstunternehmen heißt: weniger als 10 Beschäftigte und entweder höchstens 2 Mio. € Jahresumsatz oder höchstens 2 Mio. € Jahresbilanzsumme (§ 2 Nr. 17 BFSG).',
    options: [
      { value: 'yes', label: 'Ja' },
      { value: 'no', label: 'Nein' },
    ],
  },
};

const LIKELY_FACTS = (
  <ul>
    <li>Das BFSG gilt seit dem 28. Juni 2025. Für neue Websites oder Shops gibt es keine Übergangsfrist.</li>
    <li>
      Technische Orientierung ist die Norm EN 301 549. Für das BFSG ist im EU-Amtsblatt bisher keine Fassung gelistet
      (Stand Dezember 2026). Praktisch gilt V3.2.1 mit WCAG 2.1 AA als Maßstab, die neue V4.1.1 verweist auf WCAG 2.2 AA.
      Wer neu baut, orientiert sich am besten direkt an WCAG 2.2 AA.
    </li>
    <li>
      WCAG AA allein reicht nicht. Dazu kommen zum Beispiel die Barrierefreiheitsinformation und barrierefreie
      Zahlungs- und Anmeldefunktionen.
    </li>
    <li>Ausnahmen gibt es nur in engen Grenzen, etwa bei unverhältnismäßiger Belastung. Wer sich darauf beruft, muss das begründen.</li>
  </ul>
);

const RESULTS: Record<'public' | 'b2b' | 'other' | 'product' | 'micro' | 'service', Result> = {
  public: {
    kind: 'other',
    title: 'Eher BGG und BITV 2.0 als BFSG',
    body: (
      <>
        <p>
          Das BFSG richtet sich an die Wirtschaft. Für öffentliche Stellen des Bundes gelten das
          Behindertengleichstellungsgesetz (BGG) und die BITV 2.0. Länder und Kommunen haben eigene Regeln.
        </p>
        <p>
          Für Behörden ist die EN 301 549 V3.2.1 im EU-Amtsblatt gelistet, ihr Teil für Websites entspricht WCAG 2.1 AA.
          Dazu kommen eine Erklärung zur Barrierefreiheit und beim Bund Erläuterungen in Gebärdensprache und Leichter
          Sprache auf der Startseite.
        </p>
      </>
    ),
  },
  b2b: {
    kind: 'unlikely',
    title: 'In der Regel nicht betroffen',
    body: (
      <>
        <p>Reine B2B-Angebote sind laut Bundesfachstelle Barrierefreiheit in der Regel nicht vom BFSG erfasst.</p>
        <p>Aber: Öffentliche Auftraggeber verlangen Barrierefreiheit oft trotzdem. Und prüfe genau, ob wirklich keine Privatpersonen bestellen können.</p>
      </>
    ),
  },
  other: {
    kind: 'unlikely',
    title: 'Wahrscheinlich nicht erfasst',
    body: (
      <>
        <p>
          Das BFSG gilt nur für bestimmte Produkte und Dienstleistungen. Eine reine Info- oder Imageseite fällt laut
          Bundesfachstelle wahrscheinlich nicht darunter.
        </p>
        <p>
          Sobald Verbraucher über die Seite einen Vertrag abschließen können, also bestellen oder buchen, zählt sie als
          Dienstleistung im elektronischen Geschäftsverkehr.
        </p>
      </>
    ),
  },
  product: {
    kind: 'likely',
    title: 'Das BFSG gilt wahrscheinlich',
    body: (
      <>
        <p>
          Erfasst sind Hersteller, Importeure und Händler der genannten Produkte. Die Ausnahme für Kleinstunternehmen gilt
          nur für Dienstleistungen, <strong>nicht für Produkte</strong>.
        </p>
        {LIKELY_FACTS}
      </>
    ),
  },
  micro: {
    kind: 'exempt',
    title: 'Wahrscheinlich ausgenommen',
    body: (
      <>
        <p>Kleinstunternehmen, die Dienstleistungen anbieten, sind nach § 3 Abs. 3 BFSG ausgenommen.</p>
        <p>Barrierefrei bauen lohnt sich trotzdem. Wer wächst, kann die Grenze überschreiten. Und Kundschaft mit Behinderung gibt es so oder so.</p>
      </>
    ),
  },
  service: {
    kind: 'likely',
    title: 'Das BFSG gilt wahrscheinlich',
    body: (
      <>
        <p>
          Dein Angebot ist eine Dienstleistung aus dem Katalog des BFSG, und die Ausnahme für Kleinstunternehmen greift nicht.
          Du musst außerdem öffentlich erklären, wie dein Angebot die Anforderungen erfüllt (§ 14 BFSG mit Anlage 3).
        </p>
        {LIKELY_FACTS}
      </>
    ),
  },
};

const KIND_META: Record<Kind, { label: string; icon: IconName }> = {
  likely: { label: 'Orientierung: wahrscheinlich betroffen', icon: 'alert' },
  exempt: { label: 'Orientierung: wahrscheinlich ausgenommen', icon: 'check' },
  unlikely: { label: 'Orientierung: eher nicht betroffen', icon: 'check' },
  other: { label: 'Orientierung: andere Regeln', icon: 'info' },
};

function evaluate(a: Answers): { steps: QId[]; result: Result | null } {
  const steps: QId[] = ['who'];
  if (!a.who) return { steps, result: null };
  if (a.who === 'public') return { steps, result: RESULTS.public };

  steps.push('audience');
  if (!a.audience) return { steps, result: null };
  if (a.audience === 'b2b') return { steps, result: RESULTS.b2b };

  steps.push('offer');
  if (!a.offer) return { steps, result: null };
  if (a.offer === 'other') return { steps, result: RESULTS.other };
  if (a.offer === 'product') return { steps, result: RESULTS.product };

  steps.push('micro');
  if (!a.micro) return { steps, result: null };
  return { steps, result: a.micro === 'yes' ? RESULTS.micro : RESULTS.service };
}

/**
 * Lektion „Recht & Bewerbung“: Ein kleiner Entscheidungs-Assistent zum BFSG.
 * Ergebnis ist eine grobe Orientierung, keine Rechtsberatung.
 */
export default function BfsgCheck() {
  const id = useId();
  const [answers, setAnswers] = useState<Answers>({});
  const { steps, result } = evaluate(answers);

  const answer = (q: QId, value: string) =>
    setAnswers((prev) => {
      // Spätere Antworten verwerfen, weil sich der Weg durch die Fragen ändern kann
      const next: Answers = {};
      for (const key of ORDER) {
        if (key === q) {
          next[key] = value;
          break;
        }
        next[key] = prev[key];
      }
      return next;
    });

  const meta = result ? KIND_META[result.kind] : null;

  return (
    <section className="gb not-prose" aria-labelledby={`${id}-title`} data-pagefind-ignore>
      <header className="gb-head">
        <div className="min-w-0">
          <p className="gb-kicker">
            <Icon name="scale" size={14} /> Ausprobieren
          </p>
          <h3 id={`${id}-title`} className="gb-title">
            Gilt das BFSG für mein Projekt?
          </h3>
        </div>
      </header>
      <p className="gb-task">
        Beantworte bis zu vier Fragen. Neue Fragen erscheinen jeweils darunter. Denk an ein Projekt, an dem du arbeitest
        oder dich bewirbst.
      </p>

      <div className="rbw-panel">
        <div className="rbw-steps">
          {steps.map((qid, index) => {
            const q = QUESTIONS[qid];
            const helpId = `${id}-${qid}-help`;
            return (
              <fieldset key={qid} className="rbw-q" aria-describedby={q.help ? helpId : undefined}>
                <legend>
                  <span className="rbw-q-num" aria-hidden="true">
                    {index + 1}
                  </span>
                  <span>
                    <span className="sr-only">Frage {index + 1}: </span>
                    {q.legend}
                  </span>
                </legend>
                {q.help && (
                  <p id={helpId} className="rbw-q-help">
                    {q.help}
                  </p>
                )}
                <div className="rbw-options">
                  {q.options.map((o) => (
                    <label key={o.value} className="rbw-option">
                      <input
                        type="radio"
                        name={`${id}-${qid}`}
                        value={o.value}
                        checked={answers[qid] === o.value}
                        onChange={() => answer(qid, o.value)}
                      />
                      <span className="rbw-option-text">
                        <strong>{o.label}</strong>
                        {o.hint && <span>{o.hint}</span>}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            );
          })}

          {result && meta && (
            <div className="rbw-result" data-kind={result.kind} aria-labelledby={`${id}-result`} role="region">
              <p className="rbw-result-kicker">
                <Icon name={meta.icon} size={15} strokeWidth={2.5} />
                {meta.label}
              </p>
              <h4 id={`${id}-result`}>{result.title}</h4>
              <div className="rbw-result-body">{result.body}</div>
              <p className="rbw-disclaimer">
                <Icon name="info" size={16} />
                <span>
                  <strong>Keine Rechtsberatung.</strong> Der Check vereinfacht stark. Ob ein Gesetz für ein konkretes Angebot
                  gilt, klären Juristinnen und Juristen.
                </span>
              </p>
            </div>
          )}
        </div>

        <p role="status" className="sr-only">
          {result ? `Ergebnis: ${result.title}` : ''}
        </p>

        <div className="rbw-actions">
          <button type="button" className="rbw-btn rbw-btn--ghost" onClick={() => setAnswers({})}>
            <Icon name="reset" size={16} />
            Neu starten
          </button>
        </div>
      </div>
    </section>
  );
}
