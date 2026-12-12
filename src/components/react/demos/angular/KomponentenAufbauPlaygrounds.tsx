'use client';

import { useState, type ReactNode } from 'react';
import { Segmented, Select } from '@/components/playground/controls';
import { Playground } from '@/components/playground/Playground';
import '../../../../styles/demos/ng-komponenten-aufbau.css';

/*
 * Drei kleine Modelle für angular/komponenten-aufbau. Hier läuft kein Angular:
 * Die Demos bilden das dokumentierte Verhalten von Angular 22 nach (geprüft Dezember 2026, Angular 22.3).
 * 1. Selector-Check: Welche Selectors erlaubt Angular, welche rät der Style Guide ab?
 * 2. Komponenten-Baukasten: Selector-Art, Template-Ort und Kapselung → @Component-Code und DOM.
 *    Attributnamen wie im Renderer: _nghost-<APP_ID>-c<Hash>, _ngcontent-<APP_ID>-c<Hash>, APP_ID ist standardmäßig "ng".
 * 3. Komponentenbaum: Wer rendert wen, wo wird importiert, wie viele Instanzen?
 */

function Mini({ children }: { children: ReactNode }) {
  return <div className="ngka-mini">{children}</div>;
}

/* ------------------------------------------------------------------------------------------ */
/* 1. Selector-Check                                                                           */
/* ------------------------------------------------------------------------------------------ */

type Verdict = 'gut' | 'abgeraten' | 'verboten';

interface SelectorCase {
  value: string;
  verdict: Verdict;
  /** Akzeptiert der Compiler den Selector? */
  compiles: boolean;
  /** Passt er zum Style Guide (Präfix, Bindestrich, Element oder Attribut)? */
  guide: boolean;
  usage: string;
  text: string;
}

const SELECTORS: SelectorCase[] = [
  {
    value: 'app-user-card',
    verdict: 'gut',
    compiles: true,
    guide: true,
    usage: '<app-user-card />',
    text: 'Element-Selector mit Präfix und Bindestrich. So legt es die CLI an.',
  },
  {
    value: 'user-card',
    verdict: 'abgeraten',
    compiles: true,
    guide: false,
    usage: '<user-card />',
    text: 'Geht, aber ohne Projekt-Präfix. Eine Bibliothek kann denselben Namen nutzen.',
  },
  {
    value: 'ng-user-card',
    verdict: 'abgeraten',
    compiles: true,
    guide: false,
    usage: '<ng-user-card />',
    text: 'Das Präfix ng ist für Angular selbst reserviert. Nie für eigene Komponenten.',
  },
  {
    value: 'usercard',
    verdict: 'abgeraten',
    compiles: true,
    guide: false,
    usage: '<usercard />',
    text: 'Kein Bindestrich. Eigene Elementnamen brauchen laut HTML einen. Mit ShadowDom meldet der Compiler NG2009.',
  },
  {
    value: 'button[app-icon-button]',
    verdict: 'gut',
    compiles: true,
    guide: true,
    usage: '<button app-icon-button>',
    text: 'Attribut-Selector auf einem nativen Element. Das Host-Element bleibt ein echter button.',
  },
  {
    value: '.app-badge',
    verdict: 'abgeraten',
    compiles: true,
    guide: false,
    usage: '<span class="app-badge">',
    text: 'Klassen-Selector: erlaubt, aber selten sinnvoll. Jedes Element mit dieser Klasse wird zur Komponente.',
  },
  {
    value: 'app-list app-item',
    verdict: 'verboten',
    compiles: false,
    guide: false,
    usage: '–',
    text: 'Kombinatoren (Leerzeichen, >, +, ~) unterstützt Angular in Component-Selectors nicht.',
  },
  {
    value: 'button:hover',
    verdict: 'verboten',
    compiles: false,
    guide: false,
    usage: '–',
    text: 'Pseudoklassen und Pseudoelemente gehen nicht. Einzige Ausnahme: :not().',
  },
];

const VERDICT_LABEL: Record<Verdict, string> = {
  gut: 'empfohlen',
  abgeraten: 'geht, aber abgeraten',
  verboten: 'nicht unterstützt',
};

export function SelectorCheckPlayground() {
  const [value, setValue] = useState(SELECTORS[0].value);
  const c = SELECTORS.find((s) => s.value === value) ?? SELECTORS[0];

  return (
    <Mini>
      <Playground
        title="Selector-Check"
        task={<p>Wähl einen Selector. Mag ihn Angular, mag ihn der Style Guide?</p>}
        onReset={() => setValue(SELECTORS[0].value)}
        controls={
          <Select
            label="selector"
            value={value}
            options={SELECTORS.map((s) => ({ value: s.value, label: `'${s.value}'` }))}
            onChange={setValue}
          />
        }
        previewLabel="Modell"
        preview={
          <div className="ngka-sel" data-verdict={c.verdict}>
            <p className="ngka-sel-code">
              <code>selector: &apos;{c.value}&apos;</code>
            </p>
            <p className="ngka-sel-verdict">
              <span className="ngka-mark" aria-hidden="true">
                {c.verdict === 'gut' ? '✓' : c.verdict === 'abgeraten' ? '!' : '✕'}
              </span>
              {VERDICT_LABEL[c.verdict]}
            </p>
            <dl className="ngka-sel-facts">
              <div>
                <dt>Compiler</dt>
                <dd>{c.compiles ? 'nimmt ihn an' : 'nicht unterstützt'}</dd>
              </div>
              <div>
                <dt>Style Guide</dt>
                <dd>{c.guide ? 'passt' : 'passt nicht'}</dd>
              </div>
              <div>
                <dt>Im Template</dt>
                <dd>
                  <code>{c.usage}</code>
                </dd>
              </div>
            </dl>
          </div>
        }
        result={<p role="status">{c.text}</p>}
        note={<>Modell nach angular.dev (Component selectors, Style Guide), geprüft Dezember 2026.</>}
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 2. Komponenten-Baukasten                                                                    */
/* ------------------------------------------------------------------------------------------ */

type SelKind = 'element' | 'attribut' | 'klasse';
type Where = 'inline' | 'dateien';
type Enc = 'Emulated' | 'ShadowDom' | 'None';

/** Beispiel-ID wie im Renderer: APP_ID "ng" + "-c" + Hash aus der Komponenten-Definition */
const COMP_ID = 'ng-c2847196530';

const SEL: Record<SelKind, { selector: string; usage: string; open: string; close: string }> = {
  element: {
    selector: 'app-price',
    usage: '<app-price />',
    open: '<app-price',
    close: '</app-price>',
  },
  attribut: {
    selector: 'span[app-price]',
    usage: '<span app-price></span>',
    open: '<span app-price',
    close: '</span>',
  },
  klasse: {
    selector: '.app-price',
    usage: '<span class="app-price"></span>',
    open: '<span class="app-price"',
    close: '</span>',
  },
};

function buildCode(sel: SelKind, where: Where, enc: Enc) {
  const lines = ['@Component({', `  selector: '${SEL[sel].selector}',`];
  if (where === 'inline') {
    lines.push('  template: `<b class="amount">{{ amount() }}</b> €`,');
    lines.push('  styles: `.amount { color: green; }`,');
  } else {
    lines.push("  templateUrl: './price.html',");
    lines.push("  styleUrl: './price.css',");
  }
  if (enc !== 'Emulated') lines.push(`  encapsulation: ViewEncapsulation.${enc},`);
  lines.push('})');
  return lines.join('\n');
}

function buildDom(sel: SelKind, enc: Enc) {
  const s = SEL[sel];
  if (enc === 'Emulated') {
    return [
      `${s.open}`,
      `    _nghost-${COMP_ID}>`,
      `  <b class="amount"`,
      `     _ngcontent-${COMP_ID}>`,
      '    12,90</b> €',
      s.close,
      `<head>: .amount[_ngcontent-${COMP_ID}]`,
    ].join('\n');
  }
  if (enc === 'ShadowDom') {
    return [
      `${s.open}>`,
      '  #shadow-root (open)',
      '    <style>.amount {…}</style>',
      '    <b class="amount">12,90</b> €',
      s.close,
    ].join('\n');
  }
  return [`${s.open}>`, '  <b class="amount">12,90</b> €', s.close, '<head>: .amount {…}  (ganze Seite)'].join('\n');
}

const ENC_EFFECT: Record<Enc, string> = {
  Emulated: 'Emulated: Attribute im DOM und in jedem Selector. Styles treffen nur das eigene Template.',
  ShadowDom: 'ShadowDom: alles im Shadow Root. Seiten-Styles kommen nicht hinein.',
  None: 'None: keine Attribute. .amount gilt auf der ganzen Seite.',
};

export function KomponentenBaukastenPlayground() {
  const [sel, setSel] = useState<SelKind>('element');
  const [where, setWhere] = useState<Where>('dateien');
  const [enc, setEnc] = useState<Enc>('Emulated');

  const code = buildCode(sel, where, enc);
  const dom = buildDom(sel, enc);
  const files = where === 'inline' ? ['price.ts'] : ['price.ts', 'price.html', 'price.css'];

  return (
    <Mini>
      <Playground
        title="Baukasten"
        task={<p>Modell: Was ändert sich im DOM?</p>}
        onReset={() => {
          setSel('element');
          setWhere('dateien');
          setEnc('Emulated');
        }}
        controls={
          <div className="ngka-ctl-grid">
            <Select
              label="Selector"
              value={sel}
              options={[
                { value: 'element', label: 'Element' },
                { value: 'attribut', label: 'Attribut' },
                { value: 'klasse', label: 'Klasse' },
              ]}
              onChange={setSel}
            />
            <Select
              label="Kapselung"
              value={enc}
              options={[
                { value: 'Emulated', label: 'Emulated' },
                { value: 'ShadowDom', label: 'ShadowDom' },
                { value: 'None', label: 'None' },
              ]}
              onChange={setEnc}
            />
            <Select
              label="Template"
              value={where}
              options={[
                { value: 'dateien', label: 'Dateien' },
                { value: 'inline', label: 'inline' },
              ]}
              onChange={setWhere}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngka-kit">
            <div className="ngka-file">
              <p className="ngka-file-name">
                {files.map((f, i) => (
                  <span key={f} className="ngka-chip" data-main={i === 0 || undefined}>
                    {f}
                  </span>
                ))}
              </p>
              <pre className="ngka-code" tabIndex={0} aria-label="Metadaten der Komponente">
                {code}
              </pre>
            </div>
            <div className="ngka-file" data-dom>
              <p className="ngka-file-name">
                <span>
                  Aus <code>{SEL[sel].usage}</code> wird im DOM:
                </span>
              </p>
              <pre className="ngka-code" tabIndex={0} aria-label="Gerenderter DOM">
                {dom}
              </pre>
            </div>
          </div>
        }
        result={
          <p role="status">
            {ENC_EFFECT[enc]}
            {where === 'inline' && ' Inline ändert am DOM nichts.'}
          </p>
        }
      />
    </Mini>
  );
}

/* ------------------------------------------------------------------------------------------ */
/* 3. Komponentenbaum                                                                          */
/* ------------------------------------------------------------------------------------------ */

interface TreeNode {
  id: string;
  depth: number;
  selector: string;
  file: string;
  parent: string | null;
  usage: string;
  imports: string[];
  inputs: string[];
  role: string;
  /** Hängt an der Zahl der Produkte (steht im @for) */
  perProduct?: boolean;
}

const TREE: TreeNode[] = [
  {
    id: 'App',
    depth: 0,
    selector: 'app-root',
    file: 'app.ts',
    parent: null,
    usage: '<app-root></app-root>  (index.html)',
    imports: ['Header', 'ProductList'],
    inputs: [],
    role: 'Wurzel. Startet über bootstrapApplication().',
  },
  {
    id: 'Header',
    depth: 1,
    selector: 'app-header',
    file: 'layout/header.ts',
    parent: 'App',
    usage: '<app-header />',
    imports: [],
    inputs: [],
    role: 'Layout: Logo, Navigation, Warenkorb-Symbol.',
  },
  {
    id: 'ProductList',
    depth: 1,
    selector: 'app-product-list',
    file: 'products/product-list.ts',
    parent: 'App',
    usage: '<app-product-list />',
    imports: ['ProductCard'],
    inputs: [],
    role: 'Container: holt die Produkte über inject(ProductApi).',
  },
  {
    id: 'ProductCard',
    depth: 2,
    selector: 'app-product-card',
    file: 'products/product-card.ts',
    parent: 'ProductList',
    usage: '<app-product-card [product]="p" />  (in @for)',
    imports: ['Price', 'AddButton'],
    inputs: ['product'],
    role: 'Präsentation: eine Karte pro Produkt.',
    perProduct: true,
  },
  {
    id: 'Price',
    depth: 3,
    selector: 'app-price',
    file: 'shared/price.ts',
    parent: 'ProductCard',
    usage: '<app-price [amount]="product().price" />',
    imports: [],
    inputs: ['amount'],
    role: 'Präsentation: formatiert einen Preis.',
    perProduct: true,
  },
  {
    id: 'AddButton',
    depth: 3,
    selector: 'button[app-add-button]',
    file: 'shared/add-button.ts',
    parent: 'ProductCard',
    usage: '<button app-add-button (click)="add.emit()">',
    imports: [],
    inputs: [],
    role: 'Attribut-Selector: Host ist ein echter button.',
    perProduct: true,
  },
];

type Count = '0' | '1' | '3';

export function KomponentenbaumPlayground() {
  const [selected, setSelected] = useState('ProductCard');
  const [count, setCount] = useState<Count>('3');

  const n = Number(count);
  const instances = (node: TreeNode) => (node.perProduct ? n : 1);
  const total = TREE.reduce((sum, node) => sum + instances(node), 0);
  const node = TREE.find((t) => t.id === selected) ?? TREE[0];
  const inst = instances(node);

  return (
    <Mini>
      <Playground
        title="Komponentenbaum"
        task={<p>Modell einer Shop-App: Klick eine Komponente an.</p>}
        onReset={() => {
          setSelected('ProductCard');
          setCount('3');
        }}
        controls={
          <div className="ngka-count">
            <Segmented
              label="Produkte"
              value={count}
              options={[
                { value: '0', label: '0' },
                { value: '1', label: '1' },
                { value: '3', label: '3' },
              ]}
              onChange={setCount}
            />
          </div>
        }
        previewLabel="Modell"
        preview={
          <div className="ngka-tree-wrap">
            <ul className="ngka-tree" aria-label="Komponentenbaum">
              {TREE.map((t) => {
                const k = instances(t);
                return (
                  <li key={t.id} style={{ paddingLeft: `${t.depth * 16}px` }}>
                    <button
                      type="button"
                      className="ngka-node"
                      aria-pressed={selected === t.id}
                      data-none={k === 0 || undefined}
                      onClick={() => setSelected(t.id)}
                    >
                      <span className="ngka-node-name">{t.id}</span>
                      <span className="ngka-node-count">
                        {k === 1 ? '' : `×${k}`}
                        <span className="ngka-visually-hidden">{k === 1 ? '' : ' Instanzen'}</span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <div className="ngka-detail">
              <p className="ngka-detail-head">
                <strong>{node.id}</strong> <code>{node.file}</code>
              </p>
              <p className="ngka-detail-role">{node.role}</p>
              <p className="ngka-facts">
                selector <code>{node.selector}</code> · Inputs{' '}
                {node.inputs.length ? <code>{node.inputs.join(', ')}</code> : 'keine'} · imports{' '}
                <code>[{node.imports.join(', ')}]</code>
              </p>
              <p className="ngka-detail-sub">{node.parent ? `Benutzt in ${node.parent}:` : 'Im Dokument:'}</p>
              <pre className="ngka-code" tabIndex={0} aria-label={`Wo ${node.id} benutzt wird`}>
                {node.usage}
              </pre>
            </div>
          </div>
        }
        result={
          <p role="status">
            <strong>
              {inst} {inst === 1 ? 'Instanz' : 'Instanzen'} von {node.id}, {total} in der App.
            </strong>
            {inst === 0 && ' Kein passendes Element im Template, also keine Instanz.'}
            {inst > 1 && ' Eine pro passendem Element.'}
          </p>
        }
      />
    </Mini>
  );
}
