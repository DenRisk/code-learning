'use client';

import { useEffect, useId, useRef, useState, type FocusEvent, type MouseEvent } from 'react';
import { flushSync } from 'react-dom';
import { MiniGoodBad, type Variant } from '@/components/playground/MiniGoodBad';
import { Icon } from '../../Icon';
import MotionGate from './MotionGate';
import { useSystemReducedMotion } from './useReducedMotion';
import '../../../../styles/demos/bewegung.css';

const SLIDES = [
  { title: 'Kajak-Tour', text: 'Zwei Stunden auf dem See', link: 'Mehr zur Kajak-Tour', art: 'water' },
  { title: 'Kletterkurs', text: 'Sicher am Fels', link: 'Mehr zum Kletterkurs', art: 'rock' },
  { title: 'Herbstwanderung', text: '12 Kilometer im Wald', link: 'Mehr zur Wanderung', art: 'forest' },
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

function SlideContent({ slide }: { slide: (typeof SLIDES)[number] }) {
  return (
    <>
      <SlideArt art={slide.art} />
      <div>
        <p className="mo-slide-title">{slide.title}</p>
        <p className="mo-slide-text">{slide.text}</p>
        <a href="#" onClick={noJump}>
          {slide.link}
        </a>
      </div>
    </>
  );
}

/* ---------------------------------------------------------------- Schlecht */

const BAD_DESCRIPTION = 'Alle 3 Sekunden rutscht die nächste Folie von rechts herein, endlos und ohne Pause-Button.';

function BadCarousel({ system, onDecline }: { system: boolean | null; onDecline: (declined: boolean) => void }) {
  const [running, setRunning] = useState(false);
  const [stoppedOnce, setStoppedOnce] = useState(false);
  const [index, setIndex] = useState(0);
  const stopRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!running) return;
    // Der Start-Button verschwindet: Fokus auf den Notausgang setzen
    stopRef.current?.focus({ preventScroll: true });
    const timer = window.setInterval(() => setIndex((i) => (i + 1) % SLIDES.length), 3000);
    return () => window.clearInterval(timer);
  }, [running]);

  return (
    <div data-motion-demo className="mo-wrap">
      {/* Kein Pause-Button, keine Pause bei Hover oder Fokus, alle Links immer per Tab erreichbar */}
      <div className="mo-carousel mo-carousel--bad">
        <div className="mo-track" style={{ transform: `translateX(-${index * 100}%)` }}>
          {SLIDES.map((s) => (
            <div key={s.title} className="mo-slide-bad">
              <SlideContent slide={s} />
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
        <div className="mo-gate mo-gate--exit">
          <p>
            <strong>Notausgang</strong> der Lernseite, gehört nicht zum Karussell.
          </p>
          <button
            ref={stopRef}
            type="button"
            className="btn btn-ghost mo-btn mo-btn-light"
            onClick={() => {
              setRunning(false);
              setStoppedOnce(true);
            }}
          >
            <Icon name="pause" size={16} /> Anhalten
          </button>
        </div>
      ) : (
        <MotionGate
          systemReduced={system}
          label="Starten"
          warning="Es rutscht endlos."
          onPlay={() => {
            onDecline(false);
            setRunning(true);
          }}
          onDecline={() => onDecline(true)}
          focusOnMount={stoppedOnce}
        />
      )}
    </div>
  );
}

/* ---------------------------------------------------------------- Gut */

type Stop = 'system' | 'focus' | 'button' | null;

const STOP_TEXT: Record<Exclude<Stop, null>, string> = {
  system: 'gestoppt, dein System meldet „Bewegung reduzieren“',
  focus: 'gestoppt, der Fokus kam hinein',
  button: 'gestoppt',
};

function GoodCarousel({ system }: { system: boolean | null }) {
  const id = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  // undefined: Noch nichts entschieden, dann gilt die Systemeinstellung
  const [choice, setChoice] = useState<Stop | undefined>(undefined);
  const [hovered, setHovered] = useState(false);
  const [onScreen, setOnScreen] = useState(false);

  const stop: Stop = choice === undefined ? (system === false ? null : 'system') : choice;
  const playing = !stop && !hovered && onScreen;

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

  // Nur Tastaturfokus stoppt. Ein Mausklick auf den Button fokussiert ihn auch und würde sonst sofort wieder starten.
  // flushSync: Der neue Button-Text steht schon da, bevor die Ansage der Demo ihn liest.
  const onFocus = (e: FocusEvent<HTMLElement>) => {
    if (!stop && !e.currentTarget.contains(e.relatedTarget as Node | null) && e.target.matches(':focus-visible, [data-kb-focus]')) flushSync(() => setChoice('focus'));
  };

  const status = stop ? STOP_TEXT[stop] : hovered ? 'pausiert, die Maus ist darüber' : 'läuft';

  return (
    <div data-motion-demo className="mo-wrap">
      <section
        ref={rootRef}
        className="mo-carousel"
        aria-roledescription="Karussell"
        aria-label="Angebote"
        onPointerEnter={(e) => e.pointerType === 'mouse' && setHovered(true)}
        onPointerLeave={() => setHovered(false)}
        onFocusCapture={onFocus}
      >
        <div className="mo-carousel-bar">
          {/* Erstes Element: Pause/Start. Nur der Inhalt wechselt, der Button bleibt (Fokus bleibt erhalten) */}
          <button type="button" className="btn btn-ghost mo-btn mo-btn-light" onClick={() => setChoice(stop ? null : 'button')}>
            <Icon name={stop ? 'play' : 'pause'} size={16} />
            {stop ? 'Wechsel starten' : 'Wechsel stoppen'}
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
              <SlideContent slide={s} />
            </div>
          ))}
        </div>
      </section>
      <p className="mo-log">
        Folie {index + 1} von {SLIDES.length}. Wechsel: {status}
      </p>
    </div>
  );
}

/* ---------------------------------------------------------------- Prüfliste */

const CHECKS = [
  'Sichtbarer Button zum Stoppen und Starten',
  'Pausiert, solange die Maus darüber ist',
  'Stoppt, sobald der Tastaturfokus hineinkommt',
  'Startet nicht von selbst bei „Bewegung reduzieren“',
  'Nur die sichtbare Folie ist per Tab erreichbar',
  'Wechsel ohne Bewegung: Überblenden statt Schieben',
];

function Checklist({ variant }: { variant: Variant }) {
  const ok = variant === 'good';
  return (
    <ul className="mo-checks">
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
  );
}

/**
 * Lektion „Bewegung“: Karussell mit Autoplay, schlecht (ohne Pause) und gut (Pause-Button, Hover-Pause, Stopp bei Tastaturfokus, kein Autoplay bei reduce).
 */
export default function CarouselDemo() {
  const system = useSystemReducedMotion();
  const [variant, setVariant] = useState<Variant>('bad');
  const [declined, setDeclined] = useState(false);
  return (
    <MiniGoodBad
      title="Karussell mit Autoplay"
      task="Läuft es? Dann drück mehrmals Tab."
      enter={false}
      onVariant={(v) => {
        setVariant(v);
        setDeclined(false);
      }}
      onReset={() => setDeclined(false)}
      bad={<BadCarousel system={system} onDecline={setDeclined} />}
      good={<GoodCarousel system={system} />}
      badNote={declined ? `Das würde passieren: ${BAD_DESCRIPTION}` : 'Es läuft auch beim Lesen weiter. Tab landet auf Links, die du nicht siehst.'}
      goodNote="Tab stoppt den Wechsel und erreicht nur die sichtbare Folie."
      details={[{ label: 'Prüfliste', content: <Checklist variant={variant} /> }]}
    />
  );
}
