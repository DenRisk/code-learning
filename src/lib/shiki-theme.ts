// Eigenes Shiki-Theme in den Farben des Design Systems.
// Hintergrund: Panel #241431. Alle Token-Farben haben mind. 4,5:1 Kontrast darauf.
export const plumTheme = {
  name: 'plum-night',
  type: 'dark' as const,
  colors: {
    'editor.background': '#241431',
    'editor.foreground': '#F6ECF2',
  },
  tokenColors: [
    { scope: ['comment', 'punctuation.definition.comment'], settings: { foreground: '#B9A5C4', fontStyle: 'italic' } },
    { scope: ['keyword', 'storage', 'storage.type', 'keyword.operator.new'], settings: { foreground: '#FF8AB8' } },
    { scope: ['entity.name.tag', 'support.class.component'], settings: { foreground: '#FF8AB8' } },
    { scope: ['entity.other.attribute-name'], settings: { foreground: '#FFB38A' } },
    { scope: ['string', 'string.quoted', 'punctuation.definition.string'], settings: { foreground: '#9EE6CC' } },
    { scope: ['constant.numeric', 'constant.language', 'support.constant'], settings: { foreground: '#FFC799' } },
    { scope: ['entity.name.function', 'support.function', 'meta.function-call'], settings: { foreground: '#E3C2FF' } },
    { scope: ['variable', 'variable.other', 'meta.definition.variable'], settings: { foreground: '#F6ECF2' } },
    { scope: ['support.type.property-name', 'meta.property-name', 'support.type.property-name.css'], settings: { foreground: '#E3C2FF' } },
    { scope: ['entity.name.type', 'support.type', 'entity.other.inherited-class'], settings: { foreground: '#FFC799' } },
    { scope: ['entity.other.attribute-name.class.css', 'entity.other.attribute-name.pseudo-class.css', 'entity.name.tag.css'], settings: { foreground: '#FF8AB8' } },
    { scope: ['punctuation', 'meta.brace', 'punctuation.definition.tag'], settings: { foreground: '#D9C6E2' } },
    { scope: ['keyword.operator'], settings: { foreground: '#F6ECF2' } },
    { scope: ['markup.inserted'], settings: { foreground: '#9EE6CC' } },
    { scope: ['markup.deleted'], settings: { foreground: '#FFB38A' } },
  ],
};
