'use client';

import { useEffect, useId, useMemo, useState } from 'react';
import { Segmented } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/audio-video.css';

/*
 * WebVTT-Labor für accessibility/audio-video.
 * Ein gezeichnetes Mini-„Video“ (SVG, keine Mediendatei) mit eigener Zeitleiste von 18 Sekunden.
 * Drei Textspuren im WebVTT-Format: captions (deutsch, mit Geräuschen und Sprechern),
 * subtitles (englische Übersetzung, nur Sprache) und descriptions (was man nur sieht).
 * Ein kleiner eigener Parser liest die Spuren. Startet immer pausiert. Szenenwechsel ohne
 * Übergänge, wenn „Bewegung reduzieren“ aktiv ist (siehe CSS).
 */

type Kind = 'captions' | 'subtitles' | 'descriptions';

const DURATION = 18;

const TRACKS: Record<Kind, { srclang: string; label: string; vtt: string }> = {
  captions: {
    srclang: 'de',
    label: 'Deutsch (für Gehörlose)',
    vtt: `WEBVTT

1
00:00.000 --> 00:03.000
[leise Gitarrenmusik]

2
00:03.000 --> 00:05.500
[Es klingelt an der Tür]

3
00:05.500 --> 00:09.000
<v Bote>BOTE (vor der Tür): Ein Paket für Sie!

4
00:09.000 --> 00:12.000
<v Mia>Endlich, mein Paket!

5
00:12.000 --> 00:15.000
[Tür geht auf]

6
00:15.000 --> 00:18.000
[Mia lacht]`,
  },
  subtitles: {
    srclang: 'en',
    label: 'English',
    vtt: `WEBVTT

1
00:05.500 --> 00:09.000
A package for you!

2
00:09.000 --> 00:12.000
Finally, my package!`,
  },
  descriptions: {
    srclang: 'de',
    label: 'Deutsch (Beschreibung)',
    vtt: `WEBVTT

1
00:00.000 --> 00:03.000
Mia sitzt am Tisch vor ihrem Laptop.

2
00:12.000 --> 00:15.000
Die Tür geht auf. Der Bote hält einen offenen Karton hoch. Er ist leer.

3
00:15.000 --> 00:18.000
Mia schüttelt den Kopf und lacht.`,
  },
};

interface Cue {
  id: string;
  start: number;
  end: number;
  timing: string;
  raw: string;
}

/** Zeit wie „00:05.500“ oder „00:00:05.500“ in Sekunden */
function parseTime(s: string): number {
  const parts = s.trim().split(':').map(Number);
  return parts.reduce((sum, p) => sum * 60 + p, 0);
}

/** Sehr kleiner WebVTT-Parser: Kopfzeile, NOTE-Blöcke, Kennung, Zeiten, Text. Keine Cue-Einstellungen. */
function parseVtt(vtt: string): Cue[] {
  const blocks = vtt.replace(/\r/g, '').split(/\n{2,}/);
  const cues: Cue[] = [];
  for (const block of blocks) {
    const lines = block.split('\n');
    if (lines[0].startsWith('WEBVTT') || lines[0].startsWith('NOTE')) continue;
    const timingIndex = lines.findIndex((l) => l.includes('-->'));
    if (timingIndex < 0) continue;
    const timing = lines[timingIndex];
    const [a, b] = timing.split('-->');
    cues.push({
      id: timingIndex > 0 ? lines[0] : '',
      start: parseTime(a),
      end: parseTime(b.trim().split(/\s+/)[0]),
      timing,
      raw: lines.slice(timingIndex + 1).join('\n'),
    });
  }
  return cues;
}

/** Wie der Browser: Tags wie <v Bote> verschwinden, der Name im Tag wird nicht angezeigt */
const visibleText = (raw: string) => raw.replace(/<[^>]+>/g, '');

const isSpeech = (c: Cue) => c.raw.includes('<v ');
const hasExtraInfo = (c: Cue) => /\[|<v |:/.test(c.raw);

const fmt = (t: number) => `${t.toFixed(1).replace('.', ',')} s`;

function Scene({ t }: { t: number }) {
  const music = t < 3;
  const bell = t >= 3 && t < 5.5;
  const open = t >= 12;
  const laughing = t >= 15;
  return (
    <svg viewBox="0 26 320 150" className="a11yav-scene-svg" role="img" aria-label="Gezeichnetes Mini-Video: Mia am Tisch mit Laptop, rechts eine Tür.">
      <rect width="320" height="180" fill="#f4ede4" />
      <rect y="140" width="320" height="40" fill="#d9c7b0" />
      {/* Tisch mit Laptop */}
      <rect x="28" y="106" width="116" height="8" rx="2" fill="#8a5a3b" />
      <rect x="36" y="114" width="6" height="26" fill="#8a5a3b" />
      <rect x="130" y="114" width="6" height="26" fill="#8a5a3b" />
      <rect x="84" y="86" width="36" height="20" rx="2" fill="#3d3d4a" />
      <rect x="80" y="104" width="46" height="3" rx="1" fill="#6b6b7a" />
      {/* Mia */}
      <rect x="44" y="84" width="26" height="34" rx="8" fill="#c21366" />
      <circle cx="57" cy="70" r="13" fill="#e0a77a" />
      <path d="M44 66 Q57 50 70 66 L70 60 Q57 46 44 60 Z" fill="#3b2a20" />
      {laughing ? (
        <path d="M51 74 Q57 82 63 74 Z" fill="#7a2b2b" />
      ) : (
        <path d="M53 76 H61" stroke="#7a2b2b" strokeWidth="2" strokeLinecap="round" />
      )}
      {/* Tür */}
      <rect x="214" y="36" width="78" height="104" fill="#5b4636" />
      <g className="a11yav-fade" style={{ opacity: open ? 1 : 0 }}>
        <rect x="218" y="40" width="70" height="100" fill="#2b2320" />
        <rect x="244" y="78" width="26" height="52" rx="6" fill="#f2b705" />
        <circle cx="257" cy="66" r="12" fill="#b9805a" />
        {/* offener, leerer Karton */}
        <path d="M232 96 H282 L276 124 H238 Z" fill="#c89b62" stroke="#7d5a32" strokeWidth="1.5" />
        <path d="M232 96 L224 86 M282 96 L290 86" stroke="#7d5a32" strokeWidth="3" strokeLinecap="round" />
        <path d="M238 99 H276 L272 110 H242 Z" fill="#4a3520" />
      </g>
      <g className="a11yav-fade" style={{ opacity: open ? 0 : 1 }}>
        <rect x="218" y="40" width="70" height="100" fill="#8c6a4f" />
        <circle cx="278" cy="92" r="3.5" fill="#e9d18a" />
      </g>
      {/* Musik und Klingel als einfache Zeichen */}
      <g className="a11yav-fade" style={{ opacity: music ? 1 : 0 }} fill="#5a3a8c" fontSize="18" fontFamily="system-ui, sans-serif">
        <text x="126" y="76">♪</text>
        <text x="144" y="62">♫</text>
      </g>
      <g className="a11yav-fade" style={{ opacity: bell ? 1 : 0 }} stroke="#c21366" strokeWidth="2.5" fill="none" strokeLinecap="round">
        <path d="M200 52 Q194 60 200 68" />
        <path d="M192 46 Q182 60 192 74" />
      </g>
    </svg>
  );
}

export function WebVttLab() {
  const timeId = useId();
  const [kind, setKind] = useState<Kind>('captions');
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);

  const track = TRACKS[kind];
  const cues = useMemo(() => parseVtt(track.vtt), [track.vtt]);
  const speechCues = useMemo(() => parseVtt(TRACKS.captions.vtt).filter(isSpeech), []);
  const active = cues.find((c) => time >= c.start && time < c.end) ?? null;

  // Zeit läuft nur nach Klick auf „Abspielen“
  useEffect(() => {
    if (!playing) return;
    let last = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      const delta = (now - last) / 1000;
      last = now;
      setTime((t) => Math.min(DURATION, t + delta));
    }, 100);
    return () => window.clearInterval(id);
  }, [playing]);

  // Am Ende anhalten
  useEffect(() => {
    if (playing && time >= DURATION) setPlaying(false);
  }, [playing, time]);

  const togglePlay = () => {
    if (!playing && time >= DURATION) setTime(0);
    setPlaying((p) => !p);
  };

  const reset = () => {
    setPlaying(false);
    setTime(0);
    setKind('captions');
  };

  const overlapCount = kind === 'descriptions' ? cues.filter((d) => speechCues.some((s) => d.start < s.end && s.start < d.end)).length : 0;
  const extra = cues.filter(hasExtraInfo).length;

  // Gezählt mit dem eigenen Parser, nicht vom Browser
  const count =
    kind === 'descriptions'
      ? `${overlapCount} von ${cues.length} Beschreibungen überlappen Sprache.`
      : `${extra} von ${cues.length} Cues mit Geräusch oder Sprecher.`;

  const resultText: Record<Kind, string> = {
    captions: 'Der Bote ist nicht im Bild, also steht sein Name im Text.',
    subtitles: 'Klingel, Tür und Lachen fehlen. Für Gehörlose reicht das nicht.',
    descriptions: 'Nur so erfährt man: Der Karton ist leer.',
  };

  return (
    <div className="a11yav-mini">
      <Playground
        title="WebVTT-Labor"
        task={<p>Wähl eine Spur und spiel ab. Was fehlt wo?</p>}
        onReset={reset}
        previewLabel="Mini-Video (vereinfacht, ohne Ton)"
        controls={
          <>
            <Segmented<Kind>
              label="Spur (kind)"
              value={kind}
              options={[
                { value: 'captions', label: 'captions' },
                { value: 'subtitles', label: 'subtitles' },
                { value: 'descriptions', label: 'descriptions' },
              ]}
              onChange={setKind}
            />
            <div className="a11yav-transport">
              <button type="button" className="a11yav-btn" onClick={togglePlay}>
                {playing ? 'Pause' : 'Abspielen'}
              </button>
              <div className="a11yav-time">
                <label htmlFor={timeId}>Zeit</label>
                <input
                  id={timeId}
                  type="range"
                  className="pg-range"
                  min={0}
                  max={DURATION}
                  step={0.5}
                  value={time}
                  aria-valuetext={fmt(time)}
                  onChange={(e) => setTime(Number(e.target.value))}
                />
                <output htmlFor={timeId} className="pg-value">
                  {fmt(time)}
                </output>
              </div>
            </div>
          </>
        }
        preview={
          <div className="a11yav-stage">
            <div className="a11yav-screen">
              <Scene t={time} />
              {kind !== 'descriptions' && active && (
                <p className="a11yav-caption" lang={track.srclang}>
                  <span>{visibleText(active.raw)}</span>
                </p>
              )}
              {kind === 'descriptions' && active && (
                <p className="a11yav-desc">
                  <span>
                    <strong>Würde vorgelesen:</strong> {visibleText(active.raw)}
                  </span>
                </p>
              )}
            </div>
            <p className="a11yav-cuebox-label">Aktueller Cue in der .vtt-Datei:</p>
            <pre className="a11yav-cuebox">
              <code>{active ? `${active.timing}\n${active.raw}` : 'kein Cue aktiv'}</code>
            </pre>
          </div>
        }
        result={
          <p>
            <strong>{count}</strong> {resultText[kind]}
          </p>
        }
      />
    </div>
  );
}
