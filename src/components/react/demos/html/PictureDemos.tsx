'use client';

import { useCallback, useMemo, useState } from 'react';
import { Segmented, Toggle } from '@/components/playground/controls';
import { LivePreview } from '@/components/playground/LivePreview';
import { MiniCode, MiniPlayground } from '@/components/playground/MiniPlayground';
import '../../../../styles/demos/html-picture-formate.css';

/*
 * Zwei kleine Demos für html/picture-formate. Beide zeigen ein echtes <picture> im iframe
 * und lesen danach img.currentSrc: Gewählt hat immer der Browser, hier wird nichts nachgerechnet.
 * 1. ArtDirectionDemo: Das iframe ist wirklich 360, 700 oder 1000px breit und wird nur verkleinert gezeigt.
 * 2. ImageFormatDemo: echte AVIF-, WebP- und JPEG-Dateien (je rund 1 KB) als data:-URLs.
 */

interface Candidate {
  /** Kurzform der Zeile, z.B. „source (min-width: 900px)“ */
  label: string;
  file: string;
  url: string;
}

/** Welcher Kandidat ist es geworden? broken = gewählt, aber nicht darstellbar */
interface Pick {
  url: string;
  broken: boolean;
}

/** Liest die Wahl des Browsers aus dem Bild in der Vorschau, auch nach jedem Nachladen */
function usePick() {
  const [pick, setPick] = useState<Pick | null>(null);
  const onRender = useCallback((doc: Document) => {
    const img = doc.querySelector('img');
    if (!img) return;
    const read = () => {
      if (!img.isConnected || !img.complete) return;
      const next = { url: img.currentSrc, broken: img.naturalWidth === 0 };
      setPick((cur) => (cur && cur.url === next.url && cur.broken === next.broken ? cur : next));
    };
    // on… statt addEventListener: onRender läuft mehrmals für dasselbe Bild
    img.onload = read;
    img.onerror = read;
    read();
  }, []);
  return { pick, onRender };
}

/** Die Kandidaten in Reihenfolge des Markups, mit dem Ergebnis je Zeile */
function CandidateList({ items, chosen, broken, skipped }: { items: Candidate[]; chosen: number; broken: boolean; skipped: string }) {
  return (
    <ol className="picf-list" aria-label="Angebote in der Reihenfolge im HTML">
      {items.map((c, i) => {
        const state = chosen < 0 ? '…' : i < chosen ? skipped : i > chosen ? 'nicht gelesen' : broken ? 'gewählt, defekt' : 'gewählt';
        return (
          <li key={c.label} data-state={chosen >= 0 && i === chosen ? (broken ? 'broken' : 'chosen') : undefined}>
            <code>{c.label}</code>
            <span>{state}</span>
          </li>
        );
      })}
    </ol>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Art Direction                                                                           */
/* ------------------------------------------------------------------------------------------ */

/** Dieselbe Zeichnung, drei Ausschnitte: Nur viewBox und Dateigröße unterscheiden sich. */
const scene = (viewBox: string, w: number, h: number) =>
  'data:image/svg+xml,' +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${viewBox}">
<rect width="1200" height="400" fill="#fbd9a8"/><circle cx="560" cy="235" r="58" fill="#f28c5b"/>
<rect y="260" width="1200" height="140" fill="#2f6f9f"/><path d="M0 300H1200M0 345H1200" stroke="#8fc0e0" stroke-width="5" stroke-dasharray="70 45"/>
<path d="M200 285h110l-22 28h-66zM252 278v-70l44 62z" fill="#fff" stroke="#2b1d36" stroke-width="4"/>
<path d="M690 400Q740 305 850 300T1010 400z" fill="#4c7a4f"/>
<path d="M826 150h48l14 160h-76z" fill="#fff" stroke="#2b1d36" stroke-width="4"/><path d="M822 195h56l4 40h-64zM815 270h70l3 40h-76z" fill="#c62840"/>
<rect x="828" y="118" width="44" height="32" fill="#ffe066" stroke="#2b1d36" stroke-width="4"/><path d="M820 118L850 90L880 118z" fill="#2b1d36"/>
</svg>`,
  );

const WIDE: Candidate = { label: 'source (min-width: 900px)', file: 'breit.svg', url: scene('0 0 1200 400', 1200, 400) };
const MID: Candidate = { label: 'source (min-width: 600px)', file: 'mittel.svg', url: scene('400 0 800 400', 800, 400) };
const SMALL: Candidate = { label: 'img', file: 'klein.svg', url: scene('715 80 270 270', 540, 540) };

type Width = '360' | '700' | '1000';
/** Verkleinerung der Vorschau. Das iframe selbst behält seine echte Breite. */
const SCALE: Record<Width, number> = { '360': 0.33, '700': 0.34, '1000': 0.26 };

const ART_CSS = 'html { overflow: hidden; }\nbody { padding: 0; }\nimg { display: block; width: 100%; height: auto; }';

export function ArtDirectionDemo() {
  const [width, setWidth] = useState<Width>('360');
  const [swapped, setSwapped] = useState(false);
  const { pick, onRender } = usePick();

  const items = useMemo(() => (swapped ? [MID, WIDE, SMALL] : [WIDE, MID, SMALL]), [swapped]);
  const html = useMemo(
    () =>
      `<picture>${items
        .slice(0, 2)
        .map((c) => `<source media="${c.label.replace('source ', '')}" srcset="${c.url}">`)
        .join('')}<img src="${SMALL.url}" alt="Leuchtturm auf einer Insel im Abendlicht"></picture>`,
    [items],
  );
  const chosen = pick ? items.findIndex((c) => c.url === pick.url) : -1;
  const artCode = `<picture>
${items
  .slice(0, 2)
  .map((c) => `  <source media="${c.label.replace('source ', '')}"\n          srcset="${c.file}">`)
  .join('\n')}
  <img src="klein.svg"
       alt="Leuchtturm auf einer Insel im Abendlicht">
</picture>`;
  const trap = swapped && width === '1000' && items[chosen] === MID;

  return (
    <MiniPlayground
      title="Welcher Ausschnitt kommt?"
      task="Wechsle die Breite der Seite. Vertausche danach die Reihenfolge."
      onReset={() => {
        setWidth('360');
        setSwapped(false);
      }}
      controls={
        <>
          <Segmented
            label="Breite der Seite"
            value={width}
            onChange={setWidth}
            options={[
              { value: '360', label: '360px' },
              { value: '700', label: '700px' },
              { value: '1000', label: '1000px' },
            ]}
          />
          <Toggle label="Reihenfolge vertauscht" checked={swapped} onChange={setSwapped} />
        </>
      }
      result={
        chosen < 0
          ? 'Der Browser wählt …'
          : trap
            ? 'Die Falle: 600px passt zuerst. breit.svg kommt nie an die Reihe.'
            : `Der erste Treffer gewinnt. Der Browser zeigt ${items[chosen].file}.`
      }
      details={[{ label: 'Code', content: <MiniCode lang="html" code={artCode} /> }]}
    >
      <div>
        <div className="picf-stage">
          <div style={{ width: Number(width), transform: `scale(${SCALE[width]})` }}>
            <LivePreview title="Vorschau: picture mit drei Ausschnitten" html={html} css={ART_CSS} minHeight={10} onRender={onRender} />
          </div>
        </div>
        <p className="picf-note">Seite {width}px breit, verkleinert gezeigt</p>
      </div>
      <CandidateList items={items} chosen={chosen} broken={false} skipped="passt nicht" />
    </MiniPlayground>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Format-Fallback                                                                         */
/* ------------------------------------------------------------------------------------------ */

const AVIF_URL =
  'data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAAW4AAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAPAAAABgAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAF2bWRhdBIACgk4HbvvtICGg0gy3gJGCgJjBOVVEUNDqMAA2pe/LHv3HQO32hVuUVY/o0euafwcWSITfNNCrjSQWtyTxS2uC0lWbcNDFEJk/svj8rXDVhYSE9hxahRhc8x5VD49b41BnSPPSBZLCIlr0H4M8cqCNx/SbY+BPuN1r3O6npakb0eC6NqithndUWiSg55GplJFovfT1U2q4sRIHFN5QPmWhQ7SZTcQeF9/L0XJzOHqZlragyejnKZSe/RRrGAwnQg8ZGZTcXLQA9tkFCjcu5+mI1haeaYavtfkqGhPa6oKfJBxjpEa5P1EXrV/jHuHXPIRhNp31otS8s/JRQfcQG2lBtUFG+yMEpALbuyHMRZxPDWZHANxwrpuOZ3Civ8ZL/sXOn70dMOY5bKa0AhwQdjmzsnoBMyTzfqt8ptyQWUUzCNptL06u63n3xsuwSGp5LO0uObrSyY840Qpy8pXfHeDUW+QCPmp71j3B7wCZA==';
const WEBP_URL =
  'data:image/webp;base64,UklGRvQDAABXRUJQVlA4IOgDAAAwFwCdASrwAGAAPrVap08nJSOiJLO4OOAWiWNu4XVL3bGJyGK92CA8cJ7bAeKr5M3vD3mj0M+mEv0DUkRF6Pt8GVJwg0teZB5tmiUlyqaTuxDqTk7oh1Jyd0Q6fwclcXqutRKcpC5ve0cM9z+8By8r/ubye2AspBiqbpG+I9m4Aaa76f7eFhsD0bqd1WuspDckmkb5C0GRAxjUl6extxLUrQlUPnfF2FIocNgOeBQ7J7g6k5+Sh2pe2mGwPmurDYHygAD+/xrfsXKi1lwkIAKmNtk0cL7lhm1HYEO5Pg37fbT3OtjBudFSPtOWpas9nGi3iAA9yZaoWFTYC+WEo6+JUuY3/JJUhQn+6ainns7XttIk3JjzPcQ3XhvZtpxk4G3g0K2odTYSvEtvl7XlgN1MIzPXBmn6StNzbR7CxnD1y/GCcaS6vCQyKxMnmm7YryBWA4TN4V8C0EQFH0uZLvTjs2p+p1D7lsY0BQxl+rZgRxlGOooE6eUlYPLgC4b1cOGlB5Mv1ShrweYLS5TDzwlMevBBa5+RW0/evXw+M4JlDMb3OyBXP7HR2OB1lPV+ogJVKZA6xh3q4a2wz/3Qb4IVQiAFF2L5BuBHk5OxGTBIB5sfK8++kEAoACZbv12ho1bpoROpMyHG13+IMFebSVnDuPTObQX+4ZsJOrgqaRreCKVI6OSp1eV+nUzAnayRM5yKHCIf1X6cV7cuQEWtHabrVKbBSupBp8+yoAOxM1tIxXfmX3tpOwwk/dM/9BUrkoXlX7RN8D8J+24UyU3C4ktSb3/mUYMzT1sqgg5pQH7IGfmL/1DgiH7tTgAYRJDZNMdSqMrnTrJYQqLiI1fjcYzTCOSAxUKL+YDaeOHdJpLWevPhxbJ0Vz2xh4/qZKx1jwaQbkd79y2IZHG3e6jRZ5JZnC5uDHgogN7igAWXSD+xHhZ2BCGD9iXXVRmWWHWlQ/TTGa7UsT5bfQipEMlVAAHSotzN8NDzEdw9jI2YirKURySbtKkAvM1ccmrv3fnphTaeu7FrKi7l6rf9Xq/7QPF5XyHDzotygJRNEZIgyf3bZCgCR2F+S7u2ssO3d+1uDAOhr5rzT2btZuPLlLxToH6htRKu+i79RDTerFP1AJzp9/4iwbv+2ZQxQEnxYlpnKKs8YNk0HN1pWcYPjIJPO36BcEDfOQ/Zz6wMsd+Xt24VMdvExxPyjQpv0RrqKf9ddaui/+XDtcVpCj2AfU0QBdv1vykgV72kLsstYENLtYkXEFoY9PXrcVcv5vbOk9jlks/bkfn4ZpJFsx4k2EfbagQbDm1V8HpAQu2NU42bO1Wow6kAAAAAAAAA';
const JPEG_URL =
  'data:image/jpeg;base64,/9j/2wBDABALDA4MChAODQ4SERATGCgaGBYWGDEjJR0oOjM9PDkzODdASFxOQERXRTc4UG1RV19iZ2hnPk1xeXBkeFxlZ2P/2wBDARESEhgVGC8aGi9jQjhCY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2NjY2P/wAARCABgAPADASIAAhEBAxEB/8QAGQABAAMBAQAAAAAAAAAAAAAAAAQFBgED/8QANhAAAQMDAgIGCAUFAAAAAAAAAAECAwQFEQYSITETIkFRcZEUFTI1YXKhsTNUk8HRFlJzkvD/xAAYAQEBAQEBAAAAAAAAAAAAAAAAAgEDBP/EAB4RAQEAAwADAAMAAAAAAAAAAAABAhEhEiIxAxMy/9oADAMBAAIRAxEAPwDagA8zuAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHHeyvgdOO9lfADJaduNZUXZkc1TJIxWu6rlynIl6rrKmlkpkp5nxo5HZ2rjPIqtLe+o/ld9idrP8Sk8HfscpfV6LJ+yIsCahnhbNE+d0bkyi704/U4y9XW3VSMq1c7HtRyJzT4KXFou9BT2qnilqWte1uFTC8OJS6kuMFwqo1psubG3G9UxuMvJuUnbqxprhV7rHLVU71bujRzXJzQy9HU3quVyU088is9rD8Y8y9lhfBpBY5EVHJDlUXsyuShsV1jtb5nSROk6RERNq8sZNyvZtmE5dJXQak76j9RP5LqwMuLI5vWKyK5VTZvci9+SH/V1P+Vl80Le2V7LjS9OxjmJuVuF+BWOt8qcvLXYr79ffV6+j06I6oVMqq8mJ/JTRRagr29MySo2u4ovSbEXwTKEelaly1E3pus2SZXKi9qJlcfTBuZJI4YlkkcjGNTiq8kMnt1t9NSTrGMut2tVSkdUsj0TmyVc5T4KbCkqY6yljqIl6j0ynw+BXVs9kr9npVRC/YuU6+PsTretH6NtoVYsLVVOouURTceX6nOyz4kgAtzAAAAAAAAAAAAAAAAAABW3S8wWt7GSxyPc9MptRMfcmRVDJqJtQ3gx8e/j2cMkC/WlbnTsWJUbNHlW55Ki80M82gv0cK0rWTJEvDaj02+eSLbK6THGz65pVFW8sXuY5foTdZ/iUng79iw0/ZXW5HzVCos7024TijUPLU1tq699OtLF0iMR27rImM471J1fFXlL+TaLbdN0tZQQ1Ek0yOkblUaqY+xZ0enaCklSRGvle3inSLlEXwQlWmCSmtlPDM3bIxuHJnOCYXMYjLO7+oF99zVXyGe0rSU9XJUpUQtkRqNxuTlzNLdoZKi2VEMLd0j24amcZMpT2e+UyuWnjfErueyZqZ+pOX3asP5s21Hqe3fk4v8AUk09PDTR9HBG2Nmc4ahlfQ9S/wB8/wCu3+S2sEF0hfN6yWRUVE2b5Ed355KbL34zLHn1nGL6q1DmRFRsUy5+Ve3yU2lVCyvonxI/qSt9pvHgQb3ZGXNEkjckdQ1MI5eTk7lKJlBf6FFjg6VGdmx6KnkZ3HirrPV30vdjhtlIyVk7nuc9G7XIicMKW2kPdUn+Zfs0qY7Bda6XfVuVmeb5X7l8jUWy3x22kSCNznZXc5y9q/8AIMZ3ejPL11vaWADo4gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/Z';
/** Absichtlich keine gültige AVIF-Datei */
const BROKEN_URL = 'data:image/avif;base64,AAAA';

type First = 'avif' | 'neu' | 'defekt';

const FIRST: Record<First, Candidate & { type: string }> = {
  avif: { label: 'source image/avif', file: 'bild.avif', url: AVIF_URL, type: 'image/avif' },
  neu: { label: 'source image/neu', file: 'bild.neu', url: AVIF_URL, type: 'image/neu' },
  defekt: { label: 'source image/avif', file: 'bild.avif', url: BROKEN_URL, type: 'image/avif' },
};

const FORMAT_CSS = 'body { padding: 8px; }\nimg { display: block; min-height: 80px; }';

export function ImageFormatDemo() {
  const [first, setFirst] = useState<First>('avif');
  const { pick, onRender } = usePick();

  const items: Candidate[] = [
    FIRST[first],
    { label: 'source image/webp', file: 'bild.webp', url: WEBP_URL },
    { label: 'img', file: 'bild.jpg', url: JPEG_URL },
  ];
  const html = `<picture><source type="${FIRST[first].type}" srcset="${FIRST[first].url}"><source type="image/webp" srcset="${WEBP_URL}"><img src="${JPEG_URL}" width="200" height="80" alt="Testbild mit dem Namen seines Formats"></picture>`;
  const chosen = pick ? items.findIndex((c) => c.url === pick.url) : -1;
  const broken = pick?.broken ?? false;

  const formatCode = `<picture>
  <source type="${FIRST[first].type}"
          srcset="${FIRST[first].file}">
  <source type="image/webp"
          srcset="bild.webp">
  <img src="bild.jpg" width="200" height="80"
       alt="Testbild mit dem Namen seines Formats">
</picture>`;

  let status = 'Der Browser wählt …';
  if (chosen === 0) {
    status = broken
      ? 'Der Typ passt, aber die Datei ist kaputt. Der Browser springt nicht weiter, das Bild fehlt.'
      : 'Dein Browser kennt den Typ und nimmt die erste Zeile. Weiter liest er nicht.';
  } else if (chosen > 0) {
    status = `Den Typ ${FIRST[first].type} kennt dein Browser nicht. Er überspringt die Zeile und nimmt ${items[chosen].file}.`;
  }

  return (
    <MiniPlayground
      title="Welches Format kommt?"
      task="Ändere die erste source. Sag vorher, was der Browser zeigt."
      onReset={() => setFirst('avif')}
      controls={
        <Segmented
          label="Erste source"
          value={first}
          onChange={setFirst}
          options={[
            { value: 'avif', label: 'AVIF' },
            { value: 'neu', label: 'unbekannt' },
            { value: 'defekt', label: 'defekt' },
          ]}
        />
      }
      result={status}
      details={[{ label: 'Code', content: <MiniCode lang="html" code={formatCode} /> }]}
    >
      <LivePreview title="Vorschau: picture mit mehreren Formaten" html={html} css={FORMAT_CSS} minHeight={96} onRender={onRender} />
      <CandidateList items={items} chosen={chosen} broken={broken} skipped="übersprungen" />
    </MiniPlayground>
  );
}
