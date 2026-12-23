// Rechner für Spezifität. Benutzt von mehreren Demos (Spezifität, BEM, Nesting, :is()/:where(), Scoping).

// Spezifität nach Selectors Level 4, Abschnitt 15 (https://www.w3.org/TR/selectors-4/#specificity-rules):
// A = IDs, B = Klassen, Attribute, Pseudoklassen, C = Typen und Pseudo-Elemente. * und Kombinatoren zählen nicht.
// :is(), :not(), :has() = spezifischstes Argument. :where() = 0. :nth-child(An+B of S) = 1 Pseudoklasse + spezifischstes S.

export type Spec = [a: number, b: number, c: number];

export class SpecError extends Error {}

/** Ein komplexer Selektor aus einer Selektorliste: Text und Spezifität */
export interface SpecItem {
  text: string;
  spec: Spec;
}

const ZERO: Spec = [0, 0, 0];
const LEGACY_PSEUDO_ELEMENTS = new Set(['before', 'after', 'first-line', 'first-letter']);
// Selektor-Argumente mit eigenen Regeln (Shadow DOM, Zeitleiste). Die berechnet dieser kleine Rechner bewusst nicht.
const UNSUPPORTED = new Set(['host', 'host-context', 'slotted', 'current', 'past', 'future', 'cue', 'cue-region']);

export function compareSpec(x: Spec, y: Spec): number {
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2];
}
const maxSpec = (list: Spec[]): Spec => list.reduce<Spec>((m, s) => (compareSpec(s, m) > 0 ? s : m), ZERO);
const add = (x: Spec, y: Spec): Spec => [x[0] + y[0], x[1] + y[1], x[2] + y[2]];

/** Prüft optional, ob ein Argument in :is()/:where() gültig ist. Ungültige fallen dort weg (forgiving selector list). */
type Validator = (selector: string) => boolean;

class Parser {
  i = 0;
  constructor(
    private s: string,
    private valid?: Validator,
  ) {}

  private peek(o = 0) {
    return this.s[this.i + o] ?? '';
  }

  private isIdentChar(ch: string) {
    return /[A-Za-z0-9_-]/.test(ch) || ch.charCodeAt(0) >= 0x80 || ch === '\\';
  }

  private readIdent(): string {
    let out = '';
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === '\\') {
        // Escape: bis zu 6 Hexziffern plus ein Leerzeichen, sonst genau ein Zeichen
        const hex = /^[0-9a-fA-F]{1,6}\s?/.exec(this.s.slice(this.i + 1));
        if (hex) {
          out += String.fromCodePoint(parseInt(hex[0], 16) || 0xfffd);
          this.i += 1 + hex[0].length;
        } else if (this.i + 1 < this.s.length) {
          out += this.s[this.i + 1];
          this.i += 2;
        } else throw new SpecError('Der Selektor endet mit einem einzelnen Backslash.');
      } else if (this.isIdentChar(ch)) {
        out += ch;
        this.i++;
      } else break;
    }
    return out;
  }

  /** Überspringt einen String in Anführungszeichen */
  private skipString() {
    const q = this.peek();
    this.i++;
    while (this.i < this.s.length && this.peek() !== q) this.i += this.peek() === '\\' ? 2 : 1;
    if (this.peek() !== q) throw new SpecError('Ein Anführungszeichen wird nicht geschlossen.');
    this.i++;
  }

  /** Liest bis zur passenden Klammer (öffnende ist schon gelesen) und gibt den Inhalt zurück */
  private readBalanced(open: string, close: string): string {
    const start = this.i;
    let depth = 1;
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === '"' || ch === "'") {
        this.skipString();
        continue;
      }
      if (ch === '\\') {
        this.i += 2;
        continue;
      }
      if (ch === open) depth++;
      else if (ch === close && --depth === 0) {
        const inner = this.s.slice(start, this.i);
        this.i++;
        return inner;
      }
      this.i++;
    }
    throw new SpecError(`Eine Klammer „${open}“ wird nicht geschlossen.`);
  }

  /** Selektorliste bis zum Ende oder (inParen) bis zur schließenden Klammer */
  parseList(inParen: boolean): SpecItem[] {
    const items: SpecItem[] = [];
    for (;;) {
      const start = this.i;
      const spec = this.parseComplex();
      const text = this.s.slice(start, this.i).trim();
      if (text) items.push({ text, spec });
      else if (!inParen) throw new SpecError('Leerer Selektor (zum Beispiel ein Komma zu viel).');
      const ch = this.peek();
      if (ch === ',') {
        this.i++;
        continue;
      }
      if (inParen) {
        if (ch !== ')') throw new SpecError('Eine Klammer „(“ wird nicht geschlossen.');
        this.i++;
      } else if (ch === ')') throw new SpecError('Eine Klammer „)“ ist zu viel.');
      return items;
    }
  }

  /** Ein komplexer Selektor: Folge aus einfachen Selektoren und Kombinatoren */
  private parseComplex(): Spec {
    let spec: Spec = [0, 0, 0];
    while (this.i < this.s.length) {
      const ch = this.peek();
      if (ch === ',' || ch === ')') break;
      if (/\s/.test(ch) || ch === '>' || ch === '+' || ch === '~') {
        // Kombinatoren zählen nicht
        this.i++;
      } else if (ch === '|' && this.peek(1) === '|') {
        this.i += 2; // Spaltenkombinator
      } else if (ch === '*' || ch === '|' || (this.isIdentChar(ch) && !/[0-9]/.test(ch))) {
        // Typselektor oder *, optional mit Namensraum (ns|E, *|E, |E)
        let isType = false;
        if (ch === '*') this.i++;
        else if (ch !== '|') {
          this.readIdent();
          isType = true;
        }
        if (this.peek() === '|' && this.peek(1) !== '|' && this.peek(1) !== '=') {
          this.i++;
          if (this.peek() === '*') {
            this.i++;
            isType = false;
          } else {
            if (!this.readIdent()) throw new SpecError('Nach „|“ fehlt ein Elementname.');
            isType = true;
          }
        }
        if (isType) spec = add(spec, [0, 0, 1]);
      } else if (ch === '#') {
        this.i++;
        if (!this.readIdent()) throw new SpecError('Nach „#“ fehlt der Name der ID.');
        spec = add(spec, [1, 0, 0]);
      } else if (ch === '.') {
        this.i++;
        if (!this.readIdent()) throw new SpecError('Nach „.“ fehlt der Klassenname.');
        spec = add(spec, [0, 1, 0]);
      } else if (ch === '[') {
        this.i++;
        if (!this.readBalanced('[', ']').trim()) throw new SpecError('Leerer Attributselektor „[]“.');
        spec = add(spec, [0, 1, 0]);
      } else if (ch === ':') {
        spec = add(spec, this.parsePseudo());
      } else if (ch === '&') {
        throw new SpecError('Der Nesting-Selektor „&“ wird hier nicht berechnet.');
      } else {
        throw new SpecError(`Unerwartetes Zeichen „${ch}“.`);
      }
    }
    return spec;
  }

  private parsePseudo(): Spec {
    this.i++;
    const isElement = this.peek() === ':';
    if (isElement) this.i++;
    const name = this.readIdent().toLowerCase();
    if (!name) throw new SpecError('Nach „:“ fehlt der Name der Pseudoklasse.');
    if (UNSUPPORTED.has(name)) throw new SpecError(`„${isElement ? '::' : ':'}${name}“ wird in diesem Rechner nicht berechnet.`);
    const hasArgs = this.peek() === '(';
    if (hasArgs) this.i++;

    if (isElement || LEGACY_PSEUDO_ELEMENTS.has(name)) {
      if (hasArgs) this.readBalanced('(', ')');
      return [0, 0, 1];
    }
    if (!hasArgs) return [0, 1, 0];

    if (name === 'where') {
      this.parseArgs(true);
      return [0, 0, 0];
    }
    if (name === 'is' || name === 'not' || name === 'has') {
      return maxSpec(this.parseArgs(name === 'is').map((x) => x.spec));
    }
    if (name === 'nth-child' || name === 'nth-last-child') {
      const inner = this.readBalanced('(', ')');
      const of = /\sof\s/i.exec(inner);
      if (!of) return [0, 1, 0];
      const sub = new Parser(inner.slice(of.index + of[0].length), this.valid);
      return add([0, 1, 0], maxSpec(sub.parseList(false).map((x) => x.spec)));
    }
    // Alle anderen funktionalen Pseudoklassen (:lang(), :dir(), :nth-of-type() …) zählen als eine Pseudoklasse
    this.readBalanced('(', ')');
    return [0, 1, 0];
  }

  /** Argumente von :is()/:where()/:not()/:has(). Bei :is() und :where() fallen ungültige Argumente weg. */
  private parseArgs(forgiving: boolean): SpecItem[] {
    const items = this.parseList(true);
    return forgiving && this.valid ? items.filter((x) => this.valid!(x.text)) : items;
  }
}

/**
 * Spezifität jedes komplexen Selektors in einer Selektorliste.
 * Wirft SpecError mit einer deutschen Meldung, wenn der Text nicht als Selektor lesbar ist.
 */
export function specificityList(selector: string, valid?: Validator): SpecItem[] {
  if (!selector.trim()) throw new SpecError('Der Selektor ist leer.');
  return new Parser(selector, valid).parseList(false);
}

/** Spezifität eines Selektors. Bei einer Liste: die höchste (welche greift, hängt vom Element ab). */
export function specificity(selector: string, valid?: Validator): Spec {
  return maxSpec(specificityList(selector, valid).map((x) => x.spec));
}

export const formatSpec = (s: Spec) => `(${s[0]}, ${s[1]}, ${s[2]})`;
