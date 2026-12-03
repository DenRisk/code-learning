'use client';

import { useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import GoodBadStage, { type Variant } from '../../GoodBadStage';
import { Icon } from '../../Icon';
import MotionGate from './MotionGate';
import { useSystemReducedMotion } from './useReducedMotion';
import '../../../../styles/demos/bewegung.css';

const SLIDES = [
  { title: 'Kajak-Tour am Morgen', text: 'Zwei Stunden auf dem See, Boote inklusive.', link: 'Mehr zur Kajak-Tour', art: 'water' },
  { title: 'Kletterkurs für Einsteiger', text: 'Sicher am Fels, mit Ausrüstung zum Ausleihen.', link: 'Mehr zum Kletterkurs', art: 'rock' },
  { title: 'Herbstwanderung mit Picknick', text: '12 Kilometer durch den bunten Wald.', link: 'Mehr zur Wanderung', art: 'forest' },
] as const;

type Art = (typeof SLIDES)[number]['art'];

function SlideArt({ art }: { art: Art }) {
  return (
    <svg className="mo-slide-art" viewBox="0 0 120 80" aria-hidden="true" focusable="false">
      <rect width="120" height="80" rx="10" fill="#fff1f5" />
      {art === 'water' && (
        <>
          <path d="M0 52c15-6 30-6 45 0s30 6 45 0 22-6 30-3v31H0Z" fill="#6b2a8c" />
          <path d="M34 46h44l-8 7H42Z" fill="#ff8a5b" />
          <path d="M56 26v20" stroke="#1e1226" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}
      {art === 'rock' && (
        <>
          <path d="M10 80 48 18l18 24 12-14 32 52Z" fill="#6b2a8c" />
          <circle cx="58" cy="36" r="4" fill="#ff8a5b" />
          <path d="M58 40v10" stroke="#ff8a5b" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {art === 'forest' && (
        <>
          <path d="M0 68h120v12H0Z" fill="#6b2a8c" />
          <path d="M30 20 16 60h28Z" fill="#ff8a5b" />
          <path d="M62 12 46 62h32Z" fill="#d6186f" />
          <path d="M94 24 82 60h24Z" fill="#ff8a5b" />
        </>
      )}
    </svg>
  );
}

const noJump = (e: MouseEvent) => e.preventDefault();

/* ---------------------------------------------------------------- Schlecht */

function BadCarousel({ system }: { system: boolean | null }) {
  const [running, setRunning] = useState(false);
  const [stoppedOnce, setStoppedOnce] = useState(false);
  const [index, setIndex] = useState(0);
  const stopRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!running) return;
    // Der Start-Button verschwindet: Fokus auf den Notausgang setzen
    stopRef.current?.focus();
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 3000);
    return () => window.clearInterval(timer);
  }, [running]);

  return (
    <div data-motion-demo className="mo-carousel-wrap">
      {/* Kein Pause-Button, keine Pause bei Hover oder Fokus, alle Links immer per Tab erreichbar */}
      <div className="mo-carousel mo-carousel--bad">
        <div className="mo-track" style={{ transform: `translateX(-${index * 100}%)` }}>
          {SLIDES.map((s) => (
            <div key={s.title} className="mo-slide-bad">
              <SlideArt art={s.art} />
              <div>
                <p className="mo-slide-title">{s.title}</p>
                <p className="mo-slide-text">{s.text}</p>
                <a href="#" onClick={noJump}>
                  {s.link}
                </a>
              </div>
            </div>
          ))}
        </div>
        <div className="mo-dots" aria-hidden="true">
          {SLIDES.map((s, i) => (
            <span key={s.title} className="mo-dot" data-active={i === index || undefined} />
          ))}
        </div>
      </div>

      {running ? (
        <div className="mo-exit">
          <p>
            <strong>Notausgang dieser Lernseite</strong>, nicht Teil der Demo: Damit die Seite selbst 2.2.2 einhält, kannst du das schlechte
            Karussell hier anhalten.
          </p>
          <button
            ref={stopRef}
            type="button"
            className="btn btn-ghost mo-btn-light"
            onClick={() => {
              setRunning(false);
              setStoppedOnce(true);
            }}
          >
            <Icon name="pause" size={16} /> Schlechtes Karussell anhalten
          </button>
        </div>
      ) : (
        <div className="mo-controls">
          <MotionGate
            systemReduced={system}
            label="Karussell starten"
            warning="Diese Variante schiebt die Folien alle 3 Sekunden seitlich weiter, endlos und ohne Pause-Button."
            onPlay={() => setRunning(true)}
            focusOnMount={stoppedOnce}
            describe="Alle 3 Sekunden rutscht die nächste Folie von rechts herein. Es gibt keinen Pause-Button, und auch Maus oder Fokus halten nichts an. Die Links der unsichtbaren Folien bleiben per Tab erreichbar."
          />
        </div>
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Gut */

function GoodCarousel({ system }: { system: boolean | null }) {
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  // null: Nutzer hat noch nichts entschieden, dann gilt die Systemeinstellung
  const [userStopped, setUserStopped] = useState<boolean | null>(null);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  const stopped = userStopped ?? system !== false;
  const playing = !stopped && !hovered && !focused && onScreen;

  // Nur laufen, solange das Karussell sichtbar ist
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.3 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 6000);
    return () => window.clearInterval(timer);
  }, [playing]);

  const onBlur = (e: FocusEvent<HTMLElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false);
  };

  let status = 'läuft';
  if (stopped) status = userStopped === null && system ? 'gestoppt, weil dein System „Bewegung reduzieren“ meldet' : 'gestoppt';
  else if (focused) status = 'pausiert, solange der Fokus im Karussell ist';
  else if (hovered) status = 'pausiert, solange die Maus darüber ist';
  else if (!onScreen) status = 'pausiert, solange das Karussell nicht sichtbar ist';

  return (
    <div data-motion-demo className="mo-carousel-wrap">
      <section
        ref={rootRef}
        className="mo-carousel mo-carousel--good"
        aria-roledescription="Karussell"
        aria-label="Angebote"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocus={() => setFocused(true)}
        onBlur={onBlur}
      >
        <div className="mo-carousel-bar">
          {/* Erstes Element: Pause/Start. Nur der Inhalt wechselt, der Button bleibt (Fokus bleibt erhalten) */}
          <button type="button" className="btn btn-ghost mo-btn-light" onClick={() => setUserStopped(!stopped)}>
            <Icon name={stopped ? 'play' : 'pause'} size={16} />
            {stopped ? 'Automatischen Wechsel starten' : 'Automatischen Wechsel stoppen'}
          </button>
          <span className="mo-carousel-nav">
            <button type="button" className="mo-iconbtn" aria-label="Vorherige Folie" onClick={() => setIndex((i) => (i - 1 + SLIDES.length) % SLIDES.length)}>
              <Icon name="arrowLeft" size={20} />
            </button>
            <button type="button" className="mo-iconbtn" aria-label="Nächste Folie" onClick={() => setIndex((i) => (i + 1) % SLIDES.length)}>
              <Icon name="arrowRight" size={20} />
            </button>
          </span>
        </div>

        <div className="mo-slides">
          {SLIDES.map((s, i) => (
            <div
              key={s.title}
              id={`${id}-slide-${i}`}
              className={`mo-slide ${i === index ? 'is-active' : ''}`}
              role="group"
              aria-roledescription="Folie"
              aria-label={`${i + 1} von ${SLIDES.length}`}
            >
              <SlideArt art={s.art} />
              <div>
                <p className="mo-slide-title">{s.title}</p>
                <p className="mo-slide-text">{s.text}</p>
                <a href="#" onClick={noJump}>
                  {s.link}
                </a>
              </div>
            </div>
          ))}
        </div>
      </section>
      <p className="mo-log" aria-live="off">
        Folie {index + 1} von {SLIDES.length} · Automatischer Wechsel: {status}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- Prüfliste */

const CHECKS = [
  'Sichtbarer Button zum Stoppen und Starten',
  'Pausiert, solange die Maus darüber ist',
  'Pausiert, solange der Tastaturfokus darin ist',
  'Startet nicht von selbst bei „Bewegung reduzieren“',
  'Nur die sichtbare Folie ist per Tab erreichbar',
  'Wechsel ohne Bewegung: Überblenden statt Schieben',
];

function Checklist({ variant }: { variant: Variant }) {
  const ok = variant === 'good';
  return (
    <div className="mo-checks">
      <p className="mo-checks-title">Prüfliste zu 2.2.2 und zur Bewegung</p>
      <ul>
        {CHECKS.map((c) => (
          <li key={c} data-ok={ok || undefined}>
            <Icon name={ok ? 'check' : 'cross'} size={16} strokeWidth={2.5} />
            <span>
              <span className="sr-only">{ok ? 'Erfüllt: ' : 'Nicht erfüllt: '}</span>
              {c}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/**
 * Lektion „Bewegung“: Karussell mit Autoplay, schlecht (ohne Pause) und gut (Pause-Button, Hover- und Fokus-Pause, kein Autoplay bei reduce).
 */
export default function CarouselDemo() {
  const system = useSystemReducedMotion();
  return (
    <GoodBadStage
      title="Karussell mit Autoplay"
      task={
        <p>
          Versuche, den Link auf der Folie „Kletterkurs“ zu erreichen, am besten per <kbd>Tab</kbd>. Im Screenreader-Fenster siehst du, wo der Fokus
          gerade ist.
        </p>
      }
      inspector="announce"
      bad={<BadCarousel system={system} />}
      good={<GoodCarousel system={system} />}
      badNote={
        <>
          Das Karussell läuft endlos weiter, auch beim Lesen und mit Fokus darin. Es gibt keine Möglichkeit zum Pausieren. Per{' '}
          <kbd>Tab</kbd> landest du auf Links in Folien, die du gar nicht siehst.
        </>
      }
      goodNote={
        <>
          Der Button zum Stoppen steht ganz vorn, und sein Text passt zum Zustand. Bei Maus darüber und bei Fokus darin pausiert das
          Karussell. Bei „Bewegung reduzieren“ startet es gar nicht erst. Die Folien blenden über, statt zu rutschen.
        </>
      }
      footer={(v) => <Checklist variant={v} />}
    />
  );
}
