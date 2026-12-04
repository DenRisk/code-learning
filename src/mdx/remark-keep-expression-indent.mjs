// MDX entfernt in jeder Folgezeile eines {…}-Ausdrucks bis zu zwei führende Leerzeichen
// (micromark-factory-mdx-expression, indentSize = 2). Bei Code in Template-Literalen,
// z.B. <CodeCompare bad={`…`} />, geht dadurch die Einrückung verloren.
//
// Dieses Plugin holt den Originaltext jedes Template-Literals aus der Quelldatei zurück.
// Es ändert nur Stellen, bei denen sich Original und geparster Text ausschließlich
// durch diese entfernten Leerzeichen unterscheiden (also nicht in Listen oder Zitaten).

/** Entfernt in jeder Zeile außer der ersten bis zu zwei führende Leerzeichen/Tabs */
function stripLikeMdx(text) {
  return text
    .split('\n')
    .map((line, i) => (i === 0 ? line : line.replace(/^[ \t]{1,2}/, '')))
    .join('\n');
}

/** Läuft rekursiv durch einen estree-Baum und ruft fn für jedes TemplateElement auf */
function walkEstree(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (Array.isArray(node)) {
    for (const child of node) walkEstree(child, fn);
    return;
  }
  if (node.type === 'TemplateElement') fn(node);
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'range' || key === 'position' || key === 'comments') continue;
    const value = node[key];
    if (value && typeof value === 'object') walkEstree(value, fn);
  }
}

/** Läuft durch den mdast-Baum und sammelt alle estree-Programme aus MDX-Ausdrücken */
function collectEstrees(node, out) {
  if (node.data?.estree) out.push(node.data.estree);
  if (Array.isArray(node.attributes)) {
    for (const attr of node.attributes) {
      if (attr.data?.estree) out.push(attr.data.estree);
      if (attr.value && typeof attr.value === 'object' && attr.value.data?.estree) {
        out.push(attr.value.data.estree);
      }
    }
  }
  if (Array.isArray(node.children)) {
    for (const child of node.children) collectEstrees(child, out);
  }
}

export default function remarkKeepExpressionIndent() {
  return (tree, file) => {
    const source = String(file.value ?? '');
    if (!source) return;
    const programs = [];
    collectEstrees(tree, programs);
    for (const program of programs) {
      walkEstree(program, (el) => {
        if (typeof el.start !== 'number' || typeof el.end !== 'number') return;
        const raw = el.value?.raw;
        if (typeof raw !== 'string' || !raw.includes('\n')) return;
        const original = source.slice(el.start, el.end).replace(/\r\n/g, '\n');
        if (original === raw) return;
        // Nur übernehmen, wenn der Unterschied genau die entfernten Leerzeichen sind
        if (stripLikeMdx(original) !== raw) return;
        el.value.raw = original;
        // cooked passend nachziehen, wenn keine Escapes im Spiel sind
        if (!original.includes('\\')) el.value.cooked = original;
      });
    }
  };
}
