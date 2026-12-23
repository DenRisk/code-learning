'use client';

import { useEffect, useRef, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/html-audio-video.css';
import { AUDIO_VIDEO_CLIP } from './audioVideoClip';

// Zwei kleine Demos für html/audio-video. Echte video-Elemente mit einem eigenen Mini-Clip (data:-URL).
// Der Clip hat keine Tonspur und startet erst nach einem Klick. Keine Eingaben, nichts wird nachgeladen.

const VIDEO_LABEL = 'Beispiel-Video ohne Ton: Eine Kugel rollt nach rechts';
const NO_SUPPORT = 'Dein Browser kann das Beispiel-Video nicht abspielen.';

const POSTER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="320" height="180"><rect width="320" height="180" fill="#fde7c8"/><circle cx="160" cy="118" r="26" fill="#e0287a"/><text x="160" y="64" text-anchor="middle" font-family="system-ui,sans-serif" font-size="30" font-weight="700" fill="#1e1226">Poster</text></svg>',
)}`;

/* ── 1. preload: Was ist vor dem Klick da? ─────────────────────────── */

type Preload = 'none' | 'poster' | 'metadata';

const READY = ['nichts da', 'Dauer und Maße', 'erstes Bild', 'etwas Vorrat', 'genug Vorrat'];

export function PreloadPlayground() {
  const [mode, setMode] = useState<Preload>('none');
  const [round, setRound] = useState(0);
  const [info, setInfo] = useState({ ready: 0, duration: NaN, failed: false });
  const video = useRef<HTMLVideoElement>(null);

  const read = () => {
    const v = video.current;
    if (v) setInfo({ ready: v.readyState, duration: v.duration, failed: v.error !== null });
  };
  // Nach jedem Neustart steht ein neues video-Element da: seinen Zustand lesen
  useEffect(read, [mode, round]);

  return (
    <div className="hav-mini">
      <Playground
        title="Vor dem Klick"
        task="Wechsle den Wert, dann drück Play."
        controls={
          <Segmented
            label="preload"
            value={mode}
            options={[
              { value: 'none', label: 'none' },
              { value: 'poster', label: '+ Poster' },
              { value: 'metadata', label: 'metadata' },
            ]}
            onChange={setMode}
          />
        }
        preview={
          <video
            key={`${mode}-${round}`}
            ref={video}
            className="hav-video"
            src={AUDIO_VIDEO_CLIP}
            width={320}
            height={180}
            preload={mode === 'metadata' ? 'metadata' : 'none'}
            poster={mode === 'poster' ? POSTER : undefined}
            controls
            muted
            playsInline
            aria-label={VIDEO_LABEL}
            onLoadedMetadata={read}
            onLoadedData={read}
            onCanPlayThrough={read}
            onError={read}
          />
        }
        result={
          info.failed ? (
            <p>{NO_SUPPORT}</p>
          ) : (
            <p>
              <code>duration</code>: {Number.isNaN(info.duration) ? 'NaN (unbekannt)' : `${info.duration} Sekunden`}
              <br />
              <code>readyState</code>: {info.ready} ({READY[info.ready]})
            </p>
          )
        }
        onReset={() => {
          setMode('none');
          setRound((r) => r + 1);
        }}
      />
    </div>
  );
}

/* ── 2. Eigener Button: Klick merken oder Events hören ─────────────── */

type Source = 'click' | 'events';

export function PlayButtonPlayground() {
  const [source, setSource] = useState<Source>('click');
  const [round, setRound] = useState(0);
  /** Was sich der Button beim Klicken gemerkt hat */
  const [clicked, setClicked] = useState(false);
  /** Was die Events play und pause melden */
  const [playing, setPlaying] = useState(false);
  const [failed, setFailed] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  const restart = (next: Source) => {
    setSource(next);
    setRound((r) => r + 1);
    setClicked(false);
    setPlaying(false);
    setFailed(false);
  };

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    setClicked((c) => !c);
    // AbortError (sofort wieder pausiert) ist harmlos, ein defektes Video meldet onError
    if (v.paused) v.play().catch(() => {});
    else v.pause();
  };

  const label = (source === 'click' ? clicked : playing) ? 'Pause' : 'Abspielen';
  const wrong = (label === 'Pause') !== playing;

  return (
    <div className="hav-mini">
      <Playground
        title="Play-Button"
        task="Drück den Button, warte 4 Sekunden."
        controls={
          <Segmented
            label="Der Button richtet sich nach"
            value={source}
            options={[
              { value: 'click', label: 'Klicks' },
              { value: 'events', label: 'Events' },
            ]}
            onChange={restart}
          />
        }
        preview={
          <div className="hav-player">
            <video
              key={round}
              ref={video}
              className="hav-video"
              src={AUDIO_VIDEO_CLIP}
              width={320}
              height={180}
              preload="metadata"
              controls
              muted
              playsInline
              aria-label={VIDEO_LABEL}
              onPlay={() => setPlaying(true)}
              onPause={() => setPlaying(false)}
              onError={() => setFailed(true)}
            />
            <button type="button" className="hav-btn" data-a11y-demo={source === 'click' ? 'bad' : undefined} onClick={toggle}>
              {label}
            </button>
          </div>
        }
        result={
          failed ? (
            <p>{NO_SUPPORT}</p>
          ) : (
            <p>
              Button: „{label}“. Video: {playing ? 'läuft' : 'steht'}.
              <br />
              {wrong ? <strong>Das passt nicht zusammen.</strong> : 'Beides passt zusammen.'}
            </p>
          )
        }
        onReset={() => restart('click')}
      />
    </div>
  );
}
