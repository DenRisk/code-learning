'use client';

import { useCallback, useEffect, useRef, useState, type FocusEvent } from 'react';
import { Segmented } from '@/components/playground/controls';
import { KeyButtons } from '@/components/playground/MiniGoodBad';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/audio-video.css';

/*
 * Player-Steuerung schlecht und gut für accessibility/audio-video.
 * Schlecht: drei div-Elemente mit Icon und Klick-Handler (nur Maus). Der Bereich trägt
 * data-a11y-demo="bad" und ist von axe ausgenommen. Er ist nicht fokussierbar, also keine Falle.
 * Gut: drei <button> mit Namen, aria-pressed für Ton aus und Untertitel, sichtbarer Fokus.
 * Gemessen wird im echten DOM der Vorschau: Tab-Stopps (tabIndex), Namen (vereinfacht) und aria-pressed.
 * Es gibt keine echte Mediendatei, die Knöpfe schalten nur Zustände.
 */

type Version = 'bad' | 'good';

function PlayIcon({ playing }: { playing: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      {playing ? <path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor" /> : <path d="M8 5l11 7-11 7z" fill="currentColor" />}
    </svg>
  );
}

function MuteIcon({ muted }: { muted: boolean }) {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <path d="M4 9h4l5-4v14l-5-4H4z" fill="currentColor" />
      {muted ? (
        <path d="M16 9l5 6M21 9l-5 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      ) : (
        <path d="M16 8.5a5 5 0 0 1 0 7" stroke="currentColor" strokeWidth="2" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}

function CcIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
      <rect x="2.5" y="5.5" width="19" height="13" rx="2.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M7.5 9.5h4M7.5 14.5h4M7.5 9.5v5M13 9.5h4M13 14.5h4M13 9.5v5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" fill="none" />
    </svg>
  );
}

/** Vereinfachter Name: aria-label, sonst Text ohne aria-hidden-Teile, sonst title. Nicht die volle Namensberechnung. */
function simpleName(el: Element): string {
  const label = el.getAttribute('aria-label');
  if (label) return label.trim();
  const clone = el.cloneNode(true) as Element;
  clone.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
  return (clone.textContent ?? '').trim() || (el.getAttribute('title') ?? '').trim();
}

/** Vereinfachte Ausgabe, wie ein Screenreader den Knopf ungefähr ansagen könnte */
function simpleAnnouncement(el: Element): string {
  const name = simpleName(el) || '(ohne Namen)';
  const pressed = el.getAttribute('aria-pressed');
  if (el.tagName !== 'BUTTON' && el.getAttribute('role') !== 'button') return `${name}, ohne Rolle`;
  if (pressed === null) return `${name}, Schalter`;
  return `${name}, Umschalter, ${pressed === 'true' ? 'gedrückt' : 'nicht gedrückt'}`;
}

export function PlayerControls() {
  const [version, setVersion] = useState<Version>('bad');
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [cc, setCc] = useState(true);
  const barRef = useRef<HTMLDivElement>(null);
  const [stats, setStats] = useState({ tabStops: 0, named: 0, total: 3, pressed: '–' });
  const [focusText, setFocusText] = useState('');
  const [noStop, setNoStop] = useState(false);

  // Messen im echten DOM der Vorschau
  const measure = useCallback(() => {
    const bar = barRef.current;
    if (!bar) return;
    const ctls = [...bar.querySelectorAll('[data-ctl]')];
    const tabStops = ctls.filter((el) => (el as HTMLElement).tabIndex >= 0).length;
    const named = ctls.filter((el) => simpleName(el) !== '').length;
    const pressedEls = ctls.filter((el) => el.hasAttribute('aria-pressed'));
    const pressed = pressedEls.length ? pressedEls.map((el) => el.getAttribute('aria-pressed')).join(' / ') : 'nicht vorhanden';
    setStats({ tabStops, named, total: ctls.length, pressed });
  }, []);

  useEffect(() => {
    measure();
  }, [measure, version, playing, muted, cc]);

  const onFocus = (e: FocusEvent<HTMLDivElement>) => setFocusText(simpleAnnouncement(e.target));
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocusText('');
  };
  // Nach einem Klick bleibt der Fokus auf dem Knopf: Ansage mit neuem Zustand aktualisieren
  useEffect(() => {
    const el = document.activeElement;
    if (el && barRef.current?.contains(el)) setFocusText(simpleAnnouncement(el));
  }, [playing, muted, cc]);

  const changeVersion = (v: Version) => {
    setVersion(v);
    setNoStop(false);
  };

  const reset = () => {
    changeVersion('bad');
    setPlaying(false);
    setMuted(false);
    setCc(true);
  };

  const controlsBad = (
    <div className="a11yav-bar" data-a11y-demo="bad" ref={barRef}>
      <div className="a11yav-ctl" data-ctl onClick={() => setPlaying((p) => !p)}>
        <PlayIcon playing={playing} />
      </div>
      <div className="a11yav-ctl" data-ctl onClick={() => setMuted((m) => !m)}>
        <MuteIcon muted={muted} />
      </div>
      <div className={`a11yav-ctl${cc ? ' a11yav-on' : ''}`} data-ctl onClick={() => setCc((c) => !c)}>
        <CcIcon />
      </div>
      <span className="a11yav-clock">0:06 / 0:18</span>
    </div>
  );

  const controlsGood = (
    <div className="a11yav-bar" ref={barRef} onFocus={onFocus} onBlur={onBlur}>
      <button type="button" className="a11yav-ctl" data-ctl aria-label={playing ? 'Pause' : 'Abspielen'} onClick={() => setPlaying((p) => !p)}>
        <PlayIcon playing={playing} />
      </button>
      <button type="button" className="a11yav-ctl" data-ctl aria-label="Ton aus" aria-pressed={muted} onClick={() => setMuted((m) => !m)}>
        <MuteIcon muted={muted} />
      </button>
      <button type="button" className={`a11yav-ctl${cc ? ' a11yav-on' : ''}`} data-ctl aria-label="Untertitel" aria-pressed={cc} onClick={() => setCc((c) => !c)}>
        <CcIcon />
      </button>
      <span className="a11yav-clock">0:06 / 0:18</span>
    </div>
  );

  return (
    <div className="a11yav-mini">
      <Playground
        title="Player-Steuerung"
        task={<p>Kommst du per Tab in den Player?</p>}
        onReset={reset}
        previewLabel="Mini-Player"
        controls={
          <Segmented<Version>
            label="Version"
            value={version}
            options={[
              { value: 'bad', label: 'Schlecht: div' },
              { value: 'good', label: 'Gut: button' },
            ]}
            onChange={changeVersion}
          />
        }
        preview={
          <>
          <div className="a11yav-player">
            <div className="a11yav-player-screen" aria-hidden="true">
              <span className="a11yav-player-state">{playing ? 'läuft' : 'pausiert'}{muted ? ' · stumm' : ''}</span>
              {cc && <span className="a11yav-player-cc">[Es klingelt an der Tür]</span>}
            </div>
            {version === 'bad' ? controlsBad : controlsGood}
          </div>
          <KeyButtons key={version} stageRef={barRef} onNoStop={() => setNoStop(true)} />
          </>
        }
        computed={[
          { label: 'Tab-Stopps (tabIndex ≥ 0)', value: `${stats.tabStops} von ${stats.total}` },
          { label: 'Mit Namen (vereinfacht)', value: `${stats.named} von ${stats.total}` },
          { label: 'aria-pressed (Ton aus / CC)', value: stats.pressed },
        ]}
        result={
          <p>
            {version === 'bad'
              ? noStop
                ? 'Tab findet keinen Knopf. Ohne Rolle und Namen gibt es auch nichts anzusagen.'
                : 'Antippen und Maus gehen. Und mit Tab?'
              : focusText
                ? `Vereinfachte Ausgabe: „${focusText}“`
                : 'Drück Tab. Dann steht hier eine vereinfachte Ausgabe.'}
          </p>
        }
      />
    </div>
  );
}
