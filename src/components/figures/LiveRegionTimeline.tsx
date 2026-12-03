// Animierte Grafik: Zeitleiste einer Live-Region.
// Oben der richtige Ablauf (Region zuerst, Text später), unten der häufige Fehler (Region kommt samt Text).
import type { CSSProperties } from 'react';
import '@/styles/figures/live-region-timeline.css';

// Statische, eigene SVG-Pfade (keine Nutzereingaben)
const icons = {
  page: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M8 7 3 12l5 5M16 7l5 5-5 5"/>',
  speaker: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>',
  plus: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  question: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.6v.6M12 17v.5"/>',
  mute: '<path d="M4 9v6h4l5 4V5L8 9H4Z"/><path d="m17 9 5 6M22 9l-5 6"/>',
} as const;

type Step = { icon: keyof typeof icons; title: string; code?: string; text: string };

const ok: Step[] = [
  { icon: 'page', title: 'Seite lädt', code: '<p role="status"></p>', text: 'Die leere Region steht von Anfang an im HTML.' },
  { icon: 'eye', title: 'Browser beobachtet', text: 'Die Region ist bekannt. Ab jetzt zählt jede Änderung darin.' },
  { icon: 'edit', title: 'Text ändert sich', code: '„3 Artikel im Warenkorb“', text: 'JavaScript tauscht nur den Inhalt aus.' },
  { icon: 'speaker', title: 'Ansage', text: 'Der Screenreader liest vor, sobald er frei ist. Der Fokus bleibt, wo er war.' },
];

const bad: Step[] = [
  { icon: 'page', title: 'Seite lädt', text: 'Noch gibt es keine Region.' },
  { icon: 'plus', title: 'Element kommt dazu', code: '<p role="status">3 Artikel …</p>', text: 'JavaScript fügt die Region samt Text ein.' },
  { icon: 'question', title: 'Kein Update', text: 'Für den Screenreader ist das ein neues Element, keine Änderung.' },
  { icon: 'mute', title: 'Oft Stille', text: 'Viele Screenreader sagen nichts.' },
];

const tracks = [
  { key: 'ok', label: 'Klappt', title: 'Region zuerst, Text später', steps: ok, base: 150 },
  { key: 'bad', label: 'Klappt oft nicht', title: 'Region kommt samt Text', steps: bad, base: 900 },
];

export function LiveRegionTimeline() {
  return (
    <figure className="figure lrt">
      {tracks.map((t) => (
        <div key={t.key} className={`lrt-track lrt-track--${t.key}`}>
          <p className="lrt-head">
            <span className={`lrt-badge lrt-badge--${t.key}`}>{t.label}</span>
            <span className="lrt-title">{t.title}</span>
          </p>
          <ol className="lrt-steps" style={{ '--base': `${t.base}ms` } as CSSProperties}>
            {t.steps.map((s, i) => (
              <li key={s.title} className="lrt-step" style={{ '--i': i } as CSSProperties}>
                <span className="lrt-icon" aria-hidden="true">
                  <svg
                    width="22"
                    height="22"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    dangerouslySetInnerHTML={{ __html: icons[s.icon] }}
                  />
                </span>
                <span className="lrt-step-title">
                  <span className="sr-only">Schritt {i + 1}: </span>
                  {s.title}
                </span>
                {s.code && <code className="lrt-code">{s.code}</code>}
                <span className="lrt-step-text">{s.text}</span>
              </li>
            ))}
          </ol>
        </div>
      ))}
      <figcaption>
        Screenreader melden Änderungen in Regionen, die sie schon kennen. Deshalb gehört die leere Region gleich ins
        Markup. Später tauschst du nur den Text aus.
      </figcaption>
    </figure>
  );
}

export default LiveRegionTimeline;
