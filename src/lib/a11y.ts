// Vereinfachte Berechnung von Rolle, Name und Zustand eines Elements,
// so wie ein Screenreader sie aus dem Accessibility Tree liest.
// Bewusst vereinfacht (Lernzweck), angelehnt an HTML-AAM und "Accessible Name and Description Computation".

export interface A11yNode {
  role: string;
  name: string;
  level?: number;
  states: string[];
  description: string;
  children: A11yNode[];
  /** Fehlt ein Name, obwohl das Element einen braucht? */
  missingName: boolean;
}

const INTERACTIVE = new Set(['button', 'link', 'textbox', 'searchbox', 'checkbox', 'radio', 'combobox', 'slider', 'spinbutton', 'switch', 'tab', 'menuitem', 'option', 'listbox']);
const LANDMARKS = new Set(['banner', 'navigation', 'main', 'contentinfo', 'complementary', 'region', 'search', 'form']);

const ROLE_DE: Record<string, string> = {
  button: 'Schalter',
  link: 'Link',
  heading: 'Überschrift',
  textbox: 'Eingabefeld',
  searchbox: 'Suchfeld',
  checkbox: 'Kontrollkästchen',
  radio: 'Optionsfeld',
  radiogroup: 'Optionsgruppe',
  combobox: 'Auswahlfeld',
  listbox: 'Liste zur Auswahl',
  option: 'Option',
  slider: 'Schieberegler',
  spinbutton: 'Zahlenfeld',
  switch: 'Umschalter',
  list: 'Liste',
  listitem: 'Listeneintrag',
  navigation: 'Navigation',
  main: 'Hauptbereich',
  banner: 'Kopfbereich',
  contentinfo: 'Fußbereich',
  complementary: 'Ergänzender Bereich',
  region: 'Bereich',
  search: 'Suche',
  form: 'Formular',
  img: 'Grafik',
  figure: 'Abbildung',
  dialog: 'Dialog',
  alertdialog: 'Warndialog',
  group: 'Gruppe',
  table: 'Tabelle',
  row: 'Zeile',
  columnheader: 'Spaltenüberschrift',
  rowheader: 'Zeilenüberschrift',
  cell: 'Zelle',
  status: 'Status',
  alert: 'Warnung',
  paragraph: 'Absatz',
  tab: 'Registerkarte',
  tablist: 'Registerkarten',
  tabpanel: 'Registerinhalt',
  menu: 'Menü',
  menuitem: 'Menüeintrag',
  separator: 'Trennlinie',
  generic: 'generisch',
  text: 'Text',
};

export const roleLabel = (role: string) => ROLE_DE[role] ?? role;

// nodeType statt instanceof: Knoten aus dem Vorschau-iframe stammen aus einem anderen Fenster (Realm)
const isElement = (n: Node): n is Element => n.nodeType === 1;

function isHidden(el: Element): boolean {
  if (el.getAttribute('aria-hidden') === 'true') return true;
  if ((el as HTMLElement).hidden) return true;
  // getComputedStyle aus dem Fenster des Elements, damit es auch im Vorschau-iframe funktioniert
  const view = el.ownerDocument.defaultView;
  const style = view ? view.getComputedStyle(el) : getComputedStyle(el);
  return style.display === 'none' || style.visibility === 'hidden';
}

// Elemente, die header/footer bzw. aside auf ihren Abschnitt begrenzen (HTML-AAM, MDN)
const SECTIONING = 'article, aside, main, nav, section, [role="article"], [role="complementary"], [role="main"], [role="navigation"], [role="region"]';
const SECTIONING_CONTENT = 'article, aside, nav, section';

/** Hat das Element einen eigenen Namen über aria-label, aria-labelledby (mit gültiger id) oder title? */
function hasOwnLabel(el: Element): boolean {
  if (el.getAttribute('aria-label')?.trim()) return true;
  const root = el.getRootNode() as Document | ShadowRoot;
  if (byIds(root, el.getAttribute('aria-labelledby'))) return true;
  return Boolean(el.getAttribute('title')?.trim());
}

export function getRole(el: Element): string {
  const explicit = el.getAttribute('role')?.trim().split(/\s+/)[0];
  if (explicit) return explicit === 'none' ? 'presentation' : explicit;
  const tag = el.tagName.toLowerCase();
  switch (tag) {
    case 'button':
      return 'button';
    case 'a':
      return el.hasAttribute('href') ? 'link' : 'generic';
    case 'input': {
      const type = (el.getAttribute('type') ?? 'text').toLowerCase();
      if (['button', 'submit', 'reset', 'image'].includes(type)) return 'button';
      if (type === 'checkbox') return 'checkbox';
      if (type === 'radio') return 'radio';
      if (type === 'range') return 'slider';
      if (type === 'number') return 'spinbutton';
      if (type === 'search') return 'searchbox';
      if (type === 'hidden') return 'presentation';
      return 'textbox';
    }
    case 'textarea':
      return 'textbox';
    case 'select':
      // HTML-AAM: Listbox bei multiple oder size > 1, sonst Combobox
      return (el as HTMLSelectElement).multiple || (el as HTMLSelectElement).size > 1 ? 'listbox' : 'combobox';
    case 'h1':
    case 'h2':
    case 'h3':
    case 'h4':
    case 'h5':
    case 'h6':
      return 'heading';
    case 'nav':
      return 'navigation';
    case 'main':
      return 'main';
    case 'header':
      return el.parentElement?.closest(SECTIONING) ? 'generic' : 'banner';
    case 'footer':
      return el.parentElement?.closest(SECTIONING) ? 'generic' : 'contentinfo';
    case 'aside':
      // In body oder main immer complementary, in Sectioning Content nur mit Namen
      return el.parentElement?.closest(SECTIONING_CONTENT) && !hasOwnLabel(el) ? 'generic' : 'complementary';
    case 'section':
      return hasOwnLabel(el) ? 'region' : 'generic';
    case 'search':
      return 'search';
    case 'form':
      return hasOwnLabel(el) ? 'form' : 'generic';
    case 'ul':
    case 'ol':
      return 'list';
    case 'li':
      return 'listitem';
    case 'img':
      return el.getAttribute('alt') === '' ? 'presentation' : 'img';
    case 'svg':
      return 'graphics-document';
    case 'figure':
      return 'figure';
    case 'table':
      return 'table';
    case 'tr':
      return 'row';
    case 'th':
      return el.getAttribute('scope') === 'row' ? 'rowheader' : 'columnheader';
    case 'td':
      return 'cell';
    case 'dialog':
      return 'dialog';
    case 'fieldset':
      return 'group';
    case 'details':
      return 'group';
    case 'summary':
      return 'button';
    case 'p':
      return 'paragraph';
    case 'hr':
      return 'separator';
    case 'output':
      return 'status';
    default:
      return 'generic';
  }
}

function textFrom(el: Element): string {
  let out = '';
  el.childNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) out += node.textContent ?? '';
    else if (isElement(node) && !isHidden(node)) {
      if (node.tagName === 'IMG') out += ` ${node.getAttribute('alt') ?? ''} `;
      else if (node.hasAttribute('aria-label')) out += ` ${node.getAttribute('aria-label')} `;
      else out += ` ${textFrom(node)} `;
    }
  });
  return out.replace(/\s+/g, ' ').trim();
}

function byIds(root: Document | ShadowRoot, ids: string | null): string {
  if (!ids) return '';
  return ids
    .split(/\s+/)
    .map((id) => root.getElementById?.(id))
    .filter((x): x is HTMLElement => Boolean(x))
    .map((x) => textFrom(x))
    .join(' ')
    .trim();
}

const NAME_FROM_CONTENT = new Set(['button', 'link', 'heading', 'listitem', 'option', 'tab', 'menuitem', 'cell', 'columnheader', 'rowheader', 'checkbox', 'radio', 'switch', 'status', 'alert']);

export interface NameResult {
  name: string;
  /** Woher der Name kommt, auf Deutsch */
  source: string;
}

export function getName(el: Element): NameResult {
  const doc = el.ownerDocument;
  const labelledby = byIds(doc, el.getAttribute('aria-labelledby'));
  if (labelledby) return { name: labelledby, source: 'aria-labelledby' };
  const ariaLabel = el.getAttribute('aria-label')?.trim();
  if (ariaLabel) return { name: ariaLabel, source: 'aria-label' };

  const tag = el.tagName.toLowerCase();
  if (['input', 'select', 'textarea'].includes(tag)) {
    const type = el.getAttribute('type');
    if (type === 'submit' || type === 'button' || type === 'reset') {
      const v = (el as HTMLInputElement).value || (type === 'submit' ? 'Senden' : '');
      return { name: v, source: 'value' };
    }
    const labels = (el as HTMLInputElement).labels;
    if (labels && labels.length) {
      const text = [...labels].map((l) => textFrom(l)).join(' ').trim();
      if (text) return { name: text, source: '<label>' };
    }
  }
  if (tag === 'img') {
    const alt = el.getAttribute('alt');
    if (alt !== null) return { name: alt, source: 'alt' };
  }
  if (tag === 'fieldset') {
    const legend = el.querySelector(':scope > legend');
    if (legend) return { name: textFrom(legend), source: '<legend>' };
  }
  if (tag === 'table') {
    const caption = el.querySelector(':scope > caption');
    if (caption) return { name: textFrom(caption), source: '<caption>' };
  }
  if (tag === 'figure') {
    const cap = el.querySelector(':scope > figcaption');
    if (cap) return { name: textFrom(cap), source: '<figcaption>' };
  }
  if (tag === 'svg') {
    const title = el.querySelector(':scope > title');
    if (title) return { name: title.textContent?.trim() ?? '', source: '<title>' };
  }
  const role = getRole(el);
  if (NAME_FROM_CONTENT.has(role)) {
    const text = textFrom(el);
    if (text) return { name: text, source: 'Inhalt' };
  }
  const title = el.getAttribute('title')?.trim();
  if (title) return { name: title, source: 'title' };
  const placeholder = el.getAttribute('placeholder')?.trim();
  if (placeholder) return { name: placeholder, source: 'placeholder (Notlösung)' };
  return { name: '', source: '' };
}

export function getDescription(el: Element): string {
  return byIds(el.ownerDocument, el.getAttribute('aria-describedby'));
}

export function getStates(el: Element): string[] {
  const s: string[] = [];
  const attr = (n: string) => el.getAttribute(n);
  const role = getRole(el);
  if (attr('aria-expanded') === 'true') s.push('ausgeklappt');
  if (attr('aria-expanded') === 'false') s.push('eingeklappt');
  if (attr('aria-pressed') === 'true') s.push('gedrückt');
  if (attr('aria-pressed') === 'false') s.push('nicht gedrückt');
  if (role === 'checkbox' || role === 'radio' || role === 'switch') {
    const checked = el.localName === 'input' ? (el as HTMLInputElement).checked : attr('aria-checked') === 'true';
    s.push(checked ? 'aktiviert' : 'nicht aktiviert');
  }
  if (attr('aria-selected') === 'true') s.push('ausgewählt');
  if (attr('aria-current') && attr('aria-current') !== 'false') s.push(attr('aria-current') === 'page' ? 'aktuelle Seite' : 'aktuell');
  if ((el as HTMLInputElement).required || attr('aria-required') === 'true') s.push('Pflichtfeld');
  if (attr('aria-invalid') === 'true') s.push('ungültige Eingabe');
  if ((el as HTMLButtonElement).disabled || attr('aria-disabled') === 'true') s.push('nicht verfügbar');
  if (attr('aria-haspopup') && attr('aria-haspopup') !== 'false') s.push(attr('aria-haspopup') === 'dialog' ? 'öffnet Dialog' : 'Untermenü');
  if (el.localName === 'input' && ['text', 'email', 'tel', 'search', 'url', 'password', ''].includes((el as HTMLInputElement).type) && role === 'textbox') {
    const input = el as HTMLInputElement;
    s.push(input.value ? `Inhalt: ${input.type === 'password' ? 'verborgen' : input.value}` : 'leer');
  }
  return s;
}

function headingLevel(el: Element): number | undefined {
  const m = /^h([1-6])$/i.exec(el.tagName);
  if (m) return Number(m[1]);
  const lvl = el.getAttribute('aria-level');
  return lvl ? Number(lvl) : undefined;
}

/** Ein Satz, wie ihn ein Screenreader beim Fokussieren ungefähr vorliest. */
export function announce(el: Element): string {
  const role = getRole(el);
  const { name } = getName(el);
  const parts: string[] = [];
  if (name) parts.push(name);
  if (role === 'heading') parts.push(`Überschrift Ebene ${headingLevel(el) ?? 2}`);
  else if (role !== 'generic' && role !== 'presentation' && role !== 'paragraph') parts.push(roleLabel(role));
  parts.push(...getStates(el));
  const desc = getDescription(el);
  if (desc) parts.push(desc);
  if (!name && INTERACTIVE.has(role)) parts.unshift('unbeschriftet');
  if (role === 'generic' && !name) parts.push('(keine Rolle, kein Name)');
  return parts.join(', ');
}

/** Baut einen vereinfachten Accessibility Tree. Generische Container werden „durchgereicht“. */
export function buildTree(root: Element): A11yNode[] {
  const nodes: A11yNode[] = [];
  root.childNodes.forEach((child) => {
    if (child.nodeType === Node.TEXT_NODE) {
      const t = child.textContent?.replace(/\s+/g, ' ').trim();
      if (t) nodes.push({ role: 'text', name: t, states: [], description: '', children: [], missingName: false });
      return;
    }
    if (!isElement(child) || isHidden(child)) return;
    const role = getRole(child);
    if (role === 'generic' || role === 'presentation') {
      // Für einen klickbaren div ohne Rolle zeigen wir den Text trotzdem, damit man sieht: hier fehlt die Rolle.
      nodes.push(...buildTree(child));
      return;
    }
    const { name } = getName(child);
    const leaf = ['button', 'link', 'heading', 'img', 'textbox', 'checkbox', 'radio', 'combobox', 'slider', 'option', 'searchbox', 'spinbutton'].includes(role);
    nodes.push({
      role,
      name,
      level: role === 'heading' ? headingLevel(child) : undefined,
      states: getStates(child),
      description: getDescription(child),
      children: leaf ? [] : buildTree(child),
      missingName: !name && (INTERACTIVE.has(role) || role === 'img'),
    });
  });
  return nodes;
}

export const isLandmark = (role: string) => LANDMARKS.has(role);
