'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select, Toggle } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-angular-security.css';

/*
 * Zwei kleine Modelle für angular/angular-security (Profilseite einer Lern-Community).
 * Hier läuft kein Angular und kein Sanitizer. Alle Eingaben und Ergebnisse sind feste,
 * vorher aufgeschriebene Strings. Nichts davon wird als HTML geparst oder ausgeführt:
 * Die „Ansicht“ ist von Hand mit React-Elementen nachgebaut.
 * Nachgebautes Verhalten, geprüft Dezember 2026 (angular.dev/best-practices/security,
 * Quelltext html_sanitizer.ts, url_sanitizer.ts und trusted_types_bypass.ts im Branch 22.3.x,
 * MDN Trusted Types API und Element.innerHTML):
 * - Interpolation setzt Text. [innerHTML] wird bereinigt: script samt Inhalt weg, Attribute
 *   außerhalb der Liste (onerror) weg, javascript:-URLs bekommen „unsafe:“ davor.
 * - bypassSecurityTrustHtml() lässt den Wert unverändert durch.
 * - Per innerHTML eingefügte script-Elemente laufen nicht, onerror-Handler schon.
 * - Mit erzwungenen Trusted Types wirft der Browser bei einem String an innerHTML einen TypeError.
 *   [innerHTML] liefert TrustedHTML aus der Policy „angular“. bypass… nutzt „angular#unsafe-bypass“
 *   und fällt ohne diese Policy auf einen String zurück, den der Browser dann ablehnt.
 */

type Verdict = 'sicher' | 'bereinigt' | 'ungeprüft' | 'gefährlich' | 'blockiert';

const NOTE = <>Modell: vereinfacht nachgebaut, kein echtes Angular. Nichts wird ausgeführt.</>;

function Badge({ v }: { v: Verdict }) {
  return (
    <span className="ngsec-badge" data-v={v}>
      {v}
    </span>
  );
}

/* Kleiner Platzhalter für ein Bild, das nicht lädt */
const ImgBox = () => (
  <span className="ngsec-img" aria-label="Bild, lädt nicht" role="img">
    img
  </span>
);

/* ------------------------------------------------------------------------------------------ */
/* 1. Was bleibt von der Bio?                                                                  */
/* ------------------------------------------------------------------------------------------ */

type Eingabe = 'fett' | 'script' | 'bild' | 'link';
type Bindung = 'text' | 'inner' | 'bypass';

const RAW: Record<Eingabe, string> = {
  fett: 'Ich lerne <b>Angular</b>.',
  script: 'Hallo<script>steal()</script>',
  bild: '<img src="x" onerror="steal()">Hi',
  link: '<a href="javascript:steal()">Blog</a>',
};

const BINDING_CODE: Record<Bindung, string> = {
  text: '<p>{{ bio }}</p>',
  inner: '<p [innerHTML]="bio"></p>',
  bypass: '<p [innerHTML]="trusted"></p>',
};

interface Fall {
  dom: string;
  view: ReactNode;
  v: Verdict;
  msg: string;
  log?: string;
}

function fall(e: Eingabe, b: Bindung): Fall {
  if (b === 'text') {
    return {
      dom: `Textknoten: ${RAW[e]}`,
      view: <span className="ngsec-plain">{RAW[e]}</span>,
      v: 'sicher',
      msg: 'Interpolation setzt Text. Der Browser zeigt die Zeichen und parst kein HTML.',
    };
  }
  const inner = b === 'inner';
  switch (e) {
    case 'fett':
      return {
        dom: RAW.fett,
        view: (
          <>
            Ich lerne <b>Angular</b>.
          </>
        ),
        v: inner ? 'sicher' : 'ungeprüft',
        msg: inner
          ? 'Sicheres HTML bleibt: <b> steht auf der Liste erlaubter Elemente.'
          : 'Unverändert. Harmlos nur, weil dieser Inhalt zufällig harmlos ist.',
      };
    case 'script':
      return inner
        ? {
            dom: 'Hallo',
            view: <>Hallo</>,
            v: 'bereinigt',
            msg: 'Der Sanitizer entfernt <script> samt Inhalt. Im Dev-Modus warnt Angular in der Konsole.',
            log: 'WARNING: sanitizing HTML stripped …',
          }
        : {
            dom: RAW.script,
            view: (
              <>
                Hallo <span className="ngsec-mark">script im DOM</span>
              </>
            ),
            v: 'ungeprüft',
            msg: 'Das <script> landet im DOM. Per innerHTML läuft es nicht, onerror und javascript: aber schon.',
          };
    case 'bild':
      return inner
        ? {
            dom: '<img src="x">Hi',
            view: (
              <>
                <ImgBox /> Hi
              </>
            ),
            v: 'bereinigt',
            msg: 'onerror steht nicht auf der Liste erlaubter Attribute und fliegt raus. Das Bild bleibt.',
            log: 'WARNING: sanitizing HTML stripped …',
          }
        : {
            dom: RAW.bild,
            view: (
              <>
                <ImgBox /> Hi <span className="ngsec-mark">onerror feuert</span>
              </>
            ),
            v: 'gefährlich',
            msg: 'Das Bild lädt nicht, onerror feuert: steal() würde laufen. Das ist XSS.',
          };
    case 'link':
      return inner
        ? {
            dom: '<a href="unsafe:javascript:steal()">Blog</a>',
            view: <span className="ngsec-link">Blog</span>,
            v: 'bereinigt',
            msg: 'Der Link bleibt, die URL bekommt unsafe: davor. Ein Klick führt keinen Code aus.',
            log: 'WARNING: sanitizing unsafe URL …',
          }
        : {
            dom: RAW.link,
            view: (
              <>
                <span className="ngsec-link">Blog</span> <span className="ngsec-mark">Klick = steal()</span>
              </>
            ),
            v: 'gefährlich',
            msg: 'Der javascript:-Link bleibt. Ein Klick würde steal() ausführen.',
          };
  }
}

export function BioSanitizerPlayground() {
  const [eingabe, setEingabe] = useState<Eingabe>('bild');
  const [bindung, setBindung] = useState<Bindung>('inner');
  const f = fall(eingabe, bindung);

  return (
    <div className="ngsec-mini">
      <Playground
        title="Was bleibt von der Bio?"
        task={<p>Wähl eine Bio vom Server und die Bindung im Template.</p>}
        onReset={() => {
          setEingabe('bild');
          setBindung('inner');
        }}
        controls={
          <div className="ngsec-ctl">
            <Select
              label="Bio"
              value={eingabe}
              options={[
                { value: 'fett', label: 'Formatiert' },
                { value: 'script', label: 'script-Tag' },
                { value: 'bild', label: 'onerror' },
                { value: 'link', label: 'JS-Link' },
              ]}
              onChange={setEingabe}
            />
            <Segmented
              label="Bindung"
              value={bindung}
              options={[
                { value: 'text', label: '{{ }}' },
                { value: 'inner', label: '[innerHTML]' },
                { value: 'bypass', label: 'bypass' },
              ]}
              onChange={setBindung}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsec-stack">
            <p className="ngsec-row">
              <span className="ngsec-k">Bio</span>
              <code className="ngsec-c">{RAW[eingabe]}</code>
            </p>
            <p className="ngsec-row">
              <span className="ngsec-k">Template</span>
              <code className="ngsec-c">{BINDING_CODE[bindung]}</code>
            </p>
            <p className="ngsec-row">
              <span className="ngsec-k">DOM</span>
              <code className="ngsec-c">{f.dom}</code>
            </p>
            <div className="ngsec-card" data-v={f.v}>
              <span className="ngsec-k">Ansicht</span>
              <span className="ngsec-view">{f.view}</span>
              <Badge v={f.v} />
            </div>
            {f.log && <p className="ngsec-log">{f.log}</p>}
          </div>
        }
        result={
          <p role="status" className="ngsec-result">
            {f.msg}
          </p>
        }
        note={NOTE}
      />
    </div>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Wo schützt Angular, wo der Browser?                                                      */
/* ------------------------------------------------------------------------------------------ */

type Weg = 'inner' | 'native' | 'bypass';

const WEG_CODE: Record<Weg, string> = {
  inner: '<p [innerHTML]="bio"></p>',
  native: 'el.nativeElement.innerHTML = bio;',
  bypass: 'trusted = s.bypassSecurityTrustHtml(bio);\n<p [innerHTML]="trusted"></p>',
};

const BIO = '<img src="x" onerror="steal()">';

function schutz(w: Weg, tt: boolean): { dom: string; v: Verdict; msg: string } {
  if (w === 'inner') {
    return {
      dom: '<img src="x">',
      v: 'bereinigt',
      msg: tt
        ? 'Angular bereinigt und übergibt TrustedHTML aus der Policy angular. Der Browser nimmt es an.'
        : 'Angular bereinigt den Wert im Binding. onerror ist weg, es läuft nichts.',
    };
  }
  if (w === 'native') {
    return tt
      ? { dom: '(nichts eingefügt)', v: 'blockiert', msg: 'Ein String statt TrustedHTML: Der Browser wirft einen TypeError. Der Angriff scheitert.' }
      : { dom: BIO, v: 'gefährlich', msg: 'Am Binding vorbei prüft Angular nichts. onerror feuert, steal() würde laufen.' };
  }
  return tt
    ? { dom: '(nichts eingefügt)', v: 'blockiert', msg: 'Ohne angular#unsafe-bypass im Header blockiert der Browser. Mit ihr wäre es ungeschützt.' }
    : { dom: BIO, v: 'gefährlich', msg: 'bypass… schaltet die Prüfung ab. onerror bleibt, steal() würde laufen.' };
}

export function SchutzWegePlayground() {
  const [weg, setWeg] = useState<Weg>('native');
  const [tt, setTt] = useState(false);
  const s = schutz(weg, tt);

  return (
    <div className="ngsec-mini">
      <Playground
        title="Wer schützt hier?"
        task={<p>Dieselbe Bio, drei Wege in den DOM. Schalte Trusted Types dazu.</p>}
        onReset={() => {
          setWeg('native');
          setTt(false);
        }}
        controls={
          <div className="ngsec-ctl">
            <Segmented
              label="Weg"
              value={weg}
              options={[
                { value: 'inner', label: '[innerHTML]' },
                { value: 'native', label: 'nativeEl' },
                { value: 'bypass', label: 'bypass' },
              ]}
              onChange={setWeg}
            />
            <Toggle label="TT erzwingen" checked={tt} onChange={setTt} />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngsec-stack">
            <p className="ngsec-row">
              <span className="ngsec-k">Bio</span>
              <code className="ngsec-c">{BIO}</code>
            </p>
            <pre className="ngsec-code">
              <code>{WEG_CODE[weg]}</code>
            </pre>
            <p className="ngsec-row">
              <span className="ngsec-k">Header</span>
              <code className="ngsec-c">{tt ? "require-trusted-types-for 'script'; trusted-types angular" : '(keine Trusted Types)'}</code>
            </p>
            <div className="ngsec-card" data-v={s.v}>
              <span className="ngsec-k">DOM</span>
              <code className="ngsec-c">{s.dom}</code>
              <Badge v={s.v} />
            </div>
          </div>
        }
        result={
          <p role="status" className="ngsec-result">
            {s.msg}
          </p>
        }
        note={NOTE}
      />
    </div>
  );
}
