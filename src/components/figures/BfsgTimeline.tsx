// Animierter Zeitstrahl: vom European Accessibility Act bis zum Ende der BFSG-Übergangsfristen.
// Die Punkte stehen maßstabsgetreu auf der Zeitachse, die Liste darunter enthält alle Details.
import type { CSSProperties } from 'react';
import '@/styles/figures/bfsg-timeline.css';

type Event = { date: string; label: string; title: string; text: string; state: 'done' | 'key' | 'pending' | 'future' };

const events: Event[] = [
  {
    date: '2019-04-17',
    label: '17.04.2019',
    title: 'European Accessibility Act',
    text: 'Die EU beschließt die Richtlinie (EU) 2019/882 über Barrierefreiheit von Produkten und Dienstleistungen.',
    state: 'done',
  },
  {
    date: '2021-07-22',
    label: '22.07.2021',
    title: 'BFSG veröffentlicht',
    text: 'Deutschland setzt die Richtlinie mit dem Barrierefreiheitsstärkungsgesetz um. Es erscheint im Bundesgesetzblatt.',
    state: 'done',
  },
  {
    date: '2022-06-28',
    label: '28.06.2022',
    title: 'Frist für die Umsetzung',
    text: 'Bis hierhin mussten alle EU-Staaten die Richtlinie in eigenes Recht umsetzen. Im selben Jahr folgt die Verordnung BFSGV mit den Details.',
    state: 'done',
  },
  {
    date: '2025-06-28',
    label: '28.06.2025',
    title: 'Das BFSG gilt',
    text: 'Neue Produkte und Dienstleistungen für Verbraucher müssen barrierefrei sein. Für neue Websites und Shops gibt es keine Übergangsfrist.',
    state: 'key',
  },
  {
    date: '2026-09-02',
    label: '02.09.2026',
    title: 'EN 301 549 V4.1.1 veröffentlicht',
    text: 'Die neue Fassung der Norm verweist auf WCAG 2.2 AA. Rechtliche Wirkung bekommt sie erst mit der Listung im EU-Amtsblatt. Die steht noch aus (Stand Dezember 2026).',
    state: 'pending',
  },
  {
    date: '2030-06-27',
    label: '27.06.2030',
    title: 'Ende der Übergangsfristen',
    text: 'Bis dahin dürfen Dienstleister Produkte weiter nutzen, die sie schon vor dem 28.06.2025 eingesetzt haben. Auch Verträge von davor laufen höchstens bis hierhin.',
    state: 'future',
  },
];

const startYear = 2019;
const endYear = 2031;
const x0 = 24;
const x1 = 696;
const axisY = 62;
const perYear = (x1 - x0) / (endYear - startYear);
const toX = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return x0 + (y - startYear + (m - 1) / 12 + (d - 1) / 365) * perYear;
};
const today = { iso: '2026-12-03', x: toX('2026-12-03') };
const dots = events.map((e, i) => ({ ...e, x: toX(e.date), n: i + 1, delay: 400 + i * 140 }));
const years = Array.from({ length: endYear - startYear + 1 }, (_, i) => startYear + i);
const progressLen = today.x - x0;

export function BfsgTimeline() {
  return (
    <figure className="figure tl">
      <svg viewBox="0 0 720 118" className="tl-axis" role="img" aria-labelledby="tl-title">
        <title id="tl-title">
          Zeitachse von 2019 bis 2031 mit sechs Stationen: 2019 EU-Richtlinie, 2021 BFSG veröffentlicht, 2022 Frist für
          die Umsetzung, Juni 2025 BFSG gilt, September 2026 neue EN 301 549, Juni 2030 Ende der Übergangsfristen. Heute
          ist Dezember 2026.
        </title>
        <line x1={x0} y1={axisY} x2={x1} y2={axisY} className="tl-track"></line>
        <line
          x1={x0}
          y1={axisY}
          x2={today.x}
          y2={axisY}
          className="tl-progress"
          style={{ '--len': progressLen } as CSSProperties}
        ></line>
        {years.map((y) => (
          <g key={y}>
            <line x1={toX(`${y}-01-01`)} y1={axisY - 6} x2={toX(`${y}-01-01`)} y2={axisY + 6} className="tl-tick" />
            {y % 2 === 1 && (
              <text x={toX(`${y}-01-01`)} y="106" textAnchor="middle" className="tl-year">
                {y}
              </text>
            )}
          </g>
        ))}
        <g className="tl-today">
          <line x1={today.x} y1="24" x2={today.x} y2={axisY} className="tl-today-line"></line>
          <text x={today.x} y="16" textAnchor="middle" className="tl-today-label">
            heute
          </text>
        </g>
        {dots.map((d) => (
          <g
            key={d.date}
            className={`tl-dot is-${d.state}`}
            style={{ '--delay': `${d.delay}ms` } as CSSProperties}
          >
            <circle cx={d.x} cy={axisY} r={d.state === 'key' ? 17 : 13} />
            <text x={d.x} y={axisY + 5} textAnchor="middle">
              {d.n}
            </text>
          </g>
        ))}
      </svg>
      <p className="tl-legend">Gefüllte Punkte: bereits geschehen. Helle Punkte: Wirkung steht noch aus.</p>

      <ol className="tl-list">
        {dots.map((d, i) => (
          <li key={d.date} className={`is-${d.state}`} style={{ '--delay': `${300 + i * 120}ms` } as CSSProperties}>
            <span className="tl-num" aria-hidden="true">
              {d.n}
            </span>
            <span>
              <time dateTime={d.date} className="tl-date">
                {d.label}
              </time>
              <span className="tl-title">{d.title}</span>
              <span className="tl-text">{d.text}</span>
            </span>
          </li>
        ))}
      </ol>
      <p className="tl-extra">
        <strong>Sonderfall Selbstbedienungsterminals:</strong> Geräte, die schon vor dem 28.06.2025 im Einsatz waren,
        dürfen bis zum Ende ihrer wirtschaftlichen Nutzungsdauer weiterlaufen, höchstens 15 Jahre nach Inbetriebnahme.
      </p>
      <figcaption>
        Zeitstrahl zu EAA und BFSG. Die Abstände auf der Achse sind maßstabsgetreu. Die Übergangsfristen gelten nur für
        Altes, nicht für den Relaunch deines Shops.
      </figcaption>
    </figure>
  );
}

export default BfsgTimeline;
