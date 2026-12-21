'use client';

import { useState, type ReactNode } from 'react';
import { Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/js-scope-lexical-environment.css';

/*
 * Demo für javascript/scope-lexical-environment: „Wo wird diese Variable gefunden?“
 * Fester Beispielcode (keine Eingaben der Besucher, nichts wird ausgeführt). Der Weg der Suche
 * wird live aus dem Scope-Modell unten berechnet: vom Scope des Zugriffs über `parent` nach außen,
 * wie GetIdentifierReference in der Spezifikation. Alle 15 Kombinationen sind mit Node.js 24
 * gegen den echten Code geprüft (Ausgabe bzw. ReferenceError stimmen überein).
 */

type ScopeId = 'block' | 'fn' | 'global';
type Name = 'discount' | 'items' | 'user' | 'shopName' | 'coupon';

interface ScopeModel {
  label: string;
  parent: ScopeId | null;
  /** Name → so, wie console.log den Wert ausgibt */
  vars: Partial<Record<Name, string>>;
}

const SCOPES: Record<ScopeId, ScopeModel> = {
  global: { label: 'global', parent: null, vars: { shopName: 'Keyboard Shop', user: 'Ada' } },
  fn: { label: 'renderCart', parent: 'global', vars: { items: "['Keyboard']", user: 'Grace' } },
  block: { label: 'Block (if)', parent: 'fn', vars: { discount: '10' } },
};

interface Hop {
  scope: ScopeId;
  found: boolean;
}

interface Lookup {
  hops: Hop[];
  /** Ausgabe von console.log, fehlt bei ReferenceError */
  value?: string;
  /** Weiter außen liegende Scopes mit demselben Namen: verdeckt (Shadowing) */
  shadowed: ScopeId[];
  /** Weiter innen liegende Scopes mit dem Namen: von hier aus unsichtbar */
  inner: ScopeId[];
}

const ALL = Object.keys(SCOPES) as ScopeId[];
const has = (s: ScopeId, name: Name) => name in SCOPES[s].vars;

/** Sucht `name` ab `start` nach außen, Scope für Scope über `parent`. */
function resolve(start: ScopeId, name: Name): Lookup {
  const hops: Hop[] = [];
  let current: ScopeId | null = start;
  let value: string | undefined;
  while (current) {
    const found = has(current, name);
    hops.push({ scope: current, found });
    if (found) {
      value = SCOPES[current].vars[name];
      break;
    }
    current = SCOPES[current].parent;
  }
  const shadowed: ScopeId[] = [];
  if (value !== undefined) {
    for (let s = SCOPES[hops[hops.length - 1].scope].parent; s; s = SCOPES[s].parent) if (has(s, name)) shadowed.push(s);
  }
  const visited = new Set(hops.map((h) => h.scope));
  const inner = ALL.filter((s) => !visited.has(s) && !shadowed.includes(s) && has(s, name));
  return { hops, value, shadowed, inner };
}

/** Ein Satz zum Ergebnis (höchstens 120 Zeichen) */
function explain(start: ScopeId, name: Name, r: Lookup): string {
  const last = r.hops[r.hops.length - 1].scope;
  if (r.value === undefined) {
    if (r.inner.length > 0) return `${name} gibt es nur in ${SCOPES[r.inner[0]].label}. Die Suche geht nie nach innen: ReferenceError.`;
    return `${name} ist nirgends deklariert. Nach global ist Schluss: ReferenceError.`;
  }
  const shadow = r.shadowed.length > 0 ? ` Das äußere ${name} (${SCOPES[r.shadowed[0]].label}) ist verdeckt: Shadowing.` : '';
  const innerNote = r.inner.length > 0 ? ` Das innere ${name} (${SCOPES[r.inner[0]].label}) ist von hier aus unsichtbar.` : '';
  if (last === start) return `Gleich im Scope des Zugriffs gefunden.${shadow}${innerNote}`;
  return `${r.hops.length - 1}× nach außen, gefunden in ${SCOPES[last].label}.${shadow || ' Dort endet die Suche.'}`;
}

const NAMES: { value: Name; label: string }[] = [
  { value: 'discount', label: 'discount' },
  { value: 'items', label: 'items' },
  { value: 'user', label: 'user' },
  { value: 'shopName', label: 'shopName' },
  { value: 'coupon', label: 'coupon' },
];

const PLACES: { value: ScopeId; label: string }[] = [
  { value: 'block', label: 'Block' },
  { value: 'fn', label: 'renderCart' },
  { value: 'global', label: 'global' },
];

function Line({ children, access }: { children: ReactNode; access?: boolean }) {
  return (
    <code className="jssc-line" data-access={access ? 'true' : undefined}>
      {children}
    </code>
  );
}

function Box({ id, lookup, children }: { id: ScopeId; lookup: Lookup; children: ReactNode }) {
  const idx = lookup.hops.findIndex((h) => h.scope === id);
  const hop = idx >= 0 ? lookup.hops[idx] : undefined;
  const state = hop ? (hop.found ? 'found' : 'miss') : 'skip';
  return (
    <div className="jssc-box" data-scope={id} data-state={state}>
      <p className="jssc-tag">
        {SCOPES[id].label}
        {hop && (
          <span className="jssc-hop">
            {idx + 1}: {hop.found ? 'gefunden' : 'nicht hier'}
          </span>
        )}
      </p>
      {children}
    </div>
  );
}

export function ScopeLookupPlayground() {
  const [place, setPlace] = useState<ScopeId>('block');
  const [name, setName] = useState<Name>('user');
  const lookup = resolve(place, name);
  const access = <Line access>console.log({name});</Line>;
  const path = lookup.hops.map((h) => `${SCOPES[h.scope].label} ${h.found ? 'ja' : 'nein'}`).join(' → ');
  return (
    <div className="jssc-mini">
      <Playground
        title="Wo wird die Variable gefunden?"
        task={null}
        onReset={() => {
          setPlace('block');
          setName('user');
        }}
        controls={
          <>
            <Select label="Zugriff steht in" value={place} options={PLACES} onChange={setPlace} />
            <Select label="Gesuchter Name" value={name} options={NAMES} onChange={setName} />
          </>
        }
        previewLabel="Code mit Scopes"
        preview={
          <div className="jssc-code" aria-label="Beispielcode, nach Scopes gegliedert" role="group">
            <Box id="global" lookup={lookup}>
              <Line>const shopName = &apos;Keyboard Shop&apos;;</Line>
              <Line>const user = &apos;Ada&apos;;</Line>
              <Line>function renderCart(items) {'{'}</Line>
              <Box id="fn" lookup={lookup}>
                <Line>const user = &apos;Grace&apos;;</Line>
                <Line>if (items.length &gt; 0) {'{'}</Line>
                <Box id="block" lookup={lookup}>
                  <Line>const discount = 10;</Line>
                  {place === 'block' && access}
                </Box>
                <Line>{'}'}</Line>
                {place === 'fn' && access}
              </Box>
              <Line>{'}'}</Line>
              <Line>renderCart([&apos;Keyboard&apos;]);</Line>
              {place === 'global' && access}
            </Box>
          </div>
        }
        result={
          <div className="jssc-result" role="status">
            <p>
              <span className="sr-only">Suchweg: {path}. </span>
              <span className="jssc-out">
                Konsole: {lookup.value !== undefined ? <code>{lookup.value}</code> : <code className="jssc-err">ReferenceError</code>}
              </span>{' '}
              {explain(place, name, lookup)}
            </p>
          </div>
        }
      />
    </div>
  );
}
