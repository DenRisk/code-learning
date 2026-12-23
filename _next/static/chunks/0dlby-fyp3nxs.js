(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,590442,a=>{var b=a.i(843476),c=a.i(369028);function d(a){let b=[];for(let c of a.matchAll(/(#[0-9a-f]{3,8}\b)|(!important)|(-?\d*\.?\d+(?:[a-z%]+)?)|("[^"]*"|'[^']*')|([\w-]+(?=\())|([^\s\d!"'(),]+)|(\s+|[(),])/gi))c[1]?b.push(["tk-num",c[1]]):c[2]?b.push(["tk-at",c[2]]):c[3]?b.push(["tk-num",c[3]]):c[4]?b.push(["tk-str",c[4]]):c[5]?b.push(["tk-fn",c[5]]):c[6]?b.push(["tk-val",c[6]]):b.push(["tk-punct",c[0]]);return b}function e(a){let b=/^\s*/.exec(a)[0],c=a.slice(b.length),e=[["",b]];if(c.startsWith("/*"))return[...e,["tk-com",c]];if("}"===c||""===c)return[...e,["tk-punct",c]];let f=/^(@[\w-]+)(.*)$/.exec(c);if(f)return[...e,["tk-at",f[1]],...d(f[2])];if(c.endsWith("{")){let a=c.replace(/\s*\{$/,"");return[...e,["tk-sel",a],["tk-punct",c.slice(a.length)]]}let g=/^([\w-]+)(\s*:\s*)(.*?)(;?)(\s*\/\*.*\*\/)?$/.exec(c);return g?[...e,["tk-prop",g[1]],["tk-punct",g[2]],...d(g[3]),["tk-punct",g[4]],["tk-com",g[5]??""]]:[...e,["",c]]}function f(a){let b=[],c=!1;for(let d of a.matchAll(/(<!--.*?(?:-->|$)|<![^>]*>?)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*")|([\w-]+)(?=[\s>/])|(\/?>)|([^<]+|<)/g))d[1]?b.push(["tk-com",d[1]]):d[2]?(b.push(["tk-punct",d[2]],["tk-tag",d[3]]),c=!0):d[4]&&c?b.push(["tk-attr",d[4]],["tk-punct",d[5]],["tk-str",d[6]]):d[7]&&c?b.push(["tk-attr",d[7]]):d[8]?(b.push(["tk-punct",d[8]]),c=!1):b.push(["",d[0]]);return b}a.s(["f",0,function({code:a,lang:d,label:g}){let h=a.replace(/\s+$/,"").split("\n"),i="css"===d?e:"html"===d?f:a=>[["",a]],j=h.map((a,c)=>(0,b.jsxs)("span",{className:"line",children:[i(a).map(([a,c],d)=>a?(0,b.jsx)("span",{className:a,children:c},d):c),c<h.length-1?"\n":""]},c));return(0,b.jsx)(c.CodeFrame,{label:g,children:(0,b.jsx)("pre",{className:"shiki pg-code",tabIndex:0,children:(0,b.jsx)("code",{children:j})})})}])},408609,a=>{var b=a.i(843476),c=a.i(271645);let d=`:root{color-scheme:light;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:16px}`;a.s(["f",0,function({title:a,html:e,css:f,minHeight:g=160,onRender:h}){let i=(0,c.useRef)(null),[j,k]=(0,c.useState)(null),[l,m]=(0,c.useState)(g),n=(0,c.useRef)(h);n.current=h;let o=(0,c.useRef)(!1),[p]=(0,c.useState)(()=>`<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${d}</style><style id="pg-css"></style></head><body></body></html>`);return(0,c.useEffect)(()=>{let a;o.current=!0;let b=i.current,c=()=>{let a=b?.contentDocument;return!!(a?.readyState==="complete"&&a.getElementById("pg-css"))&&(k(b=>b??a),!0)};if(!c()){let b=0;a=window.setInterval(()=>{(c()||++b>100)&&window.clearInterval(a)},100)}return()=>{o.current=!1,window.clearInterval(a)}},[]),(0,c.useEffect)(()=>{if(!j)return;let a=j.getElementById("pg-css");a&&(a.textContent=f),j.body.innerHTML!==e&&(j.body.innerHTML=e);let b=window.setTimeout(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)},0);return()=>window.clearTimeout(b)},[j,e,f,g]),(0,c.useEffect)(()=>{if(!j)return;let a=new ResizeObserver(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)});return a.observe(j.body),i.current&&a.observe(i.current),()=>a.disconnect()},[j,g]),(0,b.jsx)("iframe",{ref:i,title:a,className:"pg-frame",sandbox:"allow-same-origin",srcDoc:p,style:{height:l},onLoad:a=>{o.current&&k(a.currentTarget.contentDocument)}})}])},808709,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767),e=a.i(590442);a.s(["f",0,function({title:a,task:f,controls:g,preview:h,code:i=[],computed:j=[],result:k,note:l,onReset:m,aside:n,previewLabel:o="Vorschau"}){let p=(0,c.useId)();return(0,b.jsxs)("section",{className:"gb pg not-prose","aria-labelledby":`${p}-t`,"data-pagefind-ignore":!0,children:[(0,b.jsxs)("header",{className:"gb-head",children:[(0,b.jsxs)("div",{children:[(0,b.jsxs)("p",{className:"gb-kicker",children:[(0,b.jsx)(d.f,{name:"play",size:14,className:"fill-current"})," Playground"]}),(0,b.jsx)("h3",{id:`${p}-t`,className:"gb-title",children:a})]}),(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost pg-reset",onClick:m,children:[(0,b.jsx)(d.f,{name:"reset",size:16})," Zurücksetzen"]})]}),f?(0,b.jsx)("div",{className:"gb-task",children:f}):null,(0,b.jsxs)("div",{className:"pg-body",children:[(0,b.jsx)("div",{className:"pg-controls",role:"group","aria-label":"Einstellungen",children:g}),(0,b.jsxs)("div",{className:"pg-stage",children:[(0,b.jsx)("p",{className:"pg-stage-label","aria-hidden":"true",children:o}),h,n]})]}),(k||j.length>0)&&(0,b.jsxs)("div",{className:"pg-out",children:[j.length>0&&(0,b.jsxs)("div",{children:[(0,b.jsx)("h4",{className:"pg-sub",children:"Vom Browser berechnet"}),(0,b.jsx)("dl",{className:"pg-computed",children:j.map(a=>(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:a.label}),(0,b.jsxs)("dd",{children:[(0,b.jsx)("span",{className:"pg-num",children:a.value}),a.hint&&(0,b.jsx)("span",{className:"pg-hint",children:a.hint})]})]},a.label))})]}),k&&(0,b.jsxs)("div",{children:[(0,b.jsx)("h4",{className:"pg-sub",children:"Was passiert gerade?"}),(0,b.jsx)("div",{className:"pg-result",children:k})]})]}),i.length>0&&(0,b.jsx)("div",{className:"pg-code-list",children:i.map((a,c)=>(0,b.jsx)(e.f,{code:a.code,lang:a.lang,label:a.label??("css"===a.lang?"Aktuelles CSS":"Aktuelles HTML")},c))}),l&&(0,b.jsx)("p",{className:"pg-note",children:l})]})}])},230130,a=>{var b=a.i(843476),c=a.i(271645);a.s(["K",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("fieldset",{className:"pg-field",children:[(0,b.jsx)("legend",{className:"pg-field-head",children:a}),(0,b.jsx)("div",{className:"pg-seg",children:e.map(a=>(0,b.jsxs)("label",{className:"pg-seg-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.value,checked:d===a.value,onChange:()=>f(a.value)}),(0,b.jsx)("span",{children:a.label})]},a.value))})]})},"d",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:g,className:"pg-field-head",children:a}),(0,b.jsx)("select",{id:g,className:"pg-select",value:d,onChange:a=>f(a.target.value),children:e.map(a=>(0,b.jsx)("option",{value:a.value,children:a.label},a.value))})]})},"k",0,function({label:a,value:d,min:e,max:f,step:g=1,unit:h="",onChange:i}){let j=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsxs)("div",{className:"pg-field-head",children:[(0,b.jsx)("label",{htmlFor:j,children:a}),(0,b.jsxs)("output",{htmlFor:j,className:"pg-value",children:[d,h]})]}),(0,b.jsx)("input",{id:j,type:"range",className:"pg-range",min:e,max:f,step:g,value:d,"aria-valuetext":`${d}${h}`,onChange:a=>i(Number(a.target.value))})]})},"z",0,function({label:a,checked:d,onChange:e,hint:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field pg-toggle",children:[(0,b.jsx)("input",{id:g,type:"checkbox",role:"switch",checked:d,onChange:a=>e(a.target.checked)}),(0,b.jsxs)("label",{htmlFor:g,children:[(0,b.jsx)("span",{className:"pg-switch","aria-hidden":"true"}),(0,b.jsxs)("span",{children:[a,f&&(0,b.jsx)("span",{className:"pg-hint",children:f})]})]})]})}])},255855,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(195219),e=a.i(946767);a.s(["default",0,function({lessonId:a}){let[f,g]=(0,c.useState)(!1);return(0,c.useEffect)(()=>{g((0,d.c)(a));let b=()=>g((0,d.c)(a));return window.addEventListener(d.G,b),()=>window.removeEventListener(d.G,b)},[a]),(0,b.jsxs)("button",{type:"button",onClick:()=>(0,d.F)(a,!f),className:`btn ${f?"btn-done":"btn-primary"}`,children:[(0,b.jsx)(e.f,{name:"check",size:18,strokeWidth:2.5}),f?(0,b.jsxs)(b.Fragment,{children:["Gelesen",(0,b.jsx)("span",{className:"sr-only",children:". Markierung entfernen"})]}):"Als gelesen markieren"]})}])},199955,a=>{var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(369028),f=a.i(946767);let g=(a,b)=>a.length===b.length&&a.every(a=>b.includes(a));a.s(["default",0,function({items:a,initial:h,onResult:i,onStateChange:j}){let k=(0,d.useId)(),[l,m]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.picked??[])),[n,o]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.checked??!1));(0,d.useEffect)(()=>{j?.(l,n)},[l,n,j]);let p=a.filter((a,b)=>n[b]&&g(l[b],a.answers)).length,q=n.filter(Boolean).length;return(0,b.jsxs)("div",{className:"quiz",children:[(0,b.jsx)("ol",{className:"flex flex-col gap-5",children:a.map((a,d)=>{let h=`${k}-q${d}`,j=n[d],p=g(l[d],a.answers);return(0,b.jsx)("li",{className:"card p-5 sm:p-6",children:(0,b.jsxs)("fieldset",{children:[(0,b.jsxs)("legend",{className:"mb-3 w-full text-[17px] leading-snug font-bold",children:[a.kind&&(0,b.jsx)("span",{className:"quiz-kind",children:a.kind}),(0,b.jsxs)("span",{className:"mr-2 text-fg-soft tabular-nums",children:[d+1,"."]}),(0,b.jsx)("span",{className:"quiz-q",dangerouslySetInnerHTML:{__html:a.questionHtml}}),a.multiple&&(0,b.jsx)("span",{className:"mt-1 block text-[14px] font-normal text-fg-soft",children:"Mehrere Antworten können richtig sein."})]}),a.codeHtml&&(0,b.jsx)("div",{className:"mb-4",children:(0,b.jsx)(e.CodeFrame,{children:(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.codeHtml}})})}),(0,b.jsx)("div",{className:"flex flex-col gap-2",children:a.optionsHtml.map((c,e)=>{let g=`${h}-o${e}`,i=l[d].includes(e),k=a.answers.includes(e),n=j?k?"right":i?"wrong":"":"";return(0,b.jsxs)("label",{htmlFor:g,className:"quiz-option","data-state":n||void 0,children:[(0,b.jsx)("input",{id:g,type:a.multiple?"checkbox":"radio",name:h,checked:i,disabled:j,onChange:()=>{let b;return b=a.multiple,m(a=>a.map((a,c)=>c!==d?a:b?a.includes(e)?a.filter(a=>a!==e):[...a,e]:[e]))}}),(0,b.jsx)("span",{className:"quiz-opt flex-1",dangerouslySetInnerHTML:{__html:c}}),"right"===n&&(0,b.jsxs)("span",{className:"verdict verdict-good",children:[(0,b.jsx)(f.f,{name:"check",size:16,strokeWidth:2.5})," ",i?"Richtig":"Wäre richtig"]}),"wrong"===n&&(0,b.jsxs)("span",{className:"verdict verdict-bad",children:[(0,b.jsx)(f.f,{name:"cross",size:16,strokeWidth:2.5})," Deine Wahl"]})]},e)})}),(0,b.jsxs)("div",{className:"mt-4 flex flex-wrap items-center gap-3",children:[!j&&(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",disabled:0===l[d].length,onClick:()=>{o(a=>a.map((a,b)=>b===d||a)),i?.(d,p)},children:"Antwort prüfen"}),(0,b.jsx)("div",{role:"status",className:"w-full",children:j&&(0,b.jsxs)("div",{className:`quiz-feedback rich ${p?"is-right":"is-wrong"}`,children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:p?"Richtig.":"Nicht ganz."})}),(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.explanationHtml}}),a.source&&(0,b.jsxs)("p",{children:["Mehr dazu in der Lektion ",(0,b.jsx)(c.default,{href:a.source.href,children:a.source.title}),"."]})]})})]})]})},d)})}),(0,b.jsxs)("div",{className:"mt-5 flex flex-wrap items-center justify-between gap-3",children:[(0,b.jsx)("p",{className:"text-[15px] text-fg-soft","aria-live":"polite",children:0===q?`${a.length} Fragen. W\xe4hle eine Antwort und pr\xfcfe sie.`:`${p} von ${q} gepr\xfcften Fragen richtig.`}),q>0&&(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost",onClick:()=>{m(a.map(()=>[])),o(a.map(()=>!1))},children:[(0,b.jsx)(f.f,{name:"reset",size:16})," Test zurücksetzen"]})]})]})}])},501603,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(230130),e=a.i(408609),f=a.i(808709);let g=a=>{let b=parseInt(a.slice(1),16);return[b>>16&255,b>>8&255,255&b]},h=a=>{let b=/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(a);return b?[Number(b[1]),Number(b[2]),Number(b[3])]:null},i=(a,b)=>!!a&&a.every((a,c)=>Math.round(a)===b[c]),j=a=>a.map(a=>a/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4).reduce((a,b,c)=>a+b*[.2126,.7152,.0722][c],0),k=a=>void 0===a?"…":""===a.trim()?"(leer)":a.trim(),l={magenta:{label:"Magenta",s600:"#c21366",s300:"#ff8ab8"},blue:{label:"Blau",s600:"#2f5fb3",s300:"#8fb3ff"},green:{label:"Grün",s600:"#0b7558",s300:"#6ee7c5"}},m="#ffffff",n="#1a0f22",o="#1e1226",p="#f6ecf2",q=`.themes{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:10px}
.card{padding:12px 14px;border-radius:10px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.card h3{margin:0 0 4px;font-size:15px}.card p{margin:0 0 10px;font-size:14px;line-height:1.4}
.button{border:0;border-radius:8px;padding:6px 12px;font:600 14px system-ui,sans-serif}`,r=(a,b)=>`<div class="card" data-theme="${a}"><h3>${b}</h3><p>Flie\xdftext und <strong class="accent">Akzent-Text</strong></p><button class="button" type="button">Speichern</button></div>`,s=`<div class="themes">${r("light","Hell")}${r("dark","Dunkel")}</div>`,t=`<div class="themes">
  <div class="card" data-theme="light">
    <h3>Hell</h3>
    <p>Flie\xdftext und <strong class="accent">Akzent-Text</strong></p>
    <button class="button" type="button">Speichern</button>
  </div>
  <div class="card" data-theme="dark">
    <h3>Dunkel</h3>
    …
  </div>
</div>`;function u(a,b){let c=a.defaultView,d=a.querySelector(`.card[data-theme="${b}"]`),e=d?.querySelector(".accent"),f=d?.querySelector(".button");if(!c||!d||!e||!f)return null;let g=c.getComputedStyle(d),i=c.getComputedStyle(f);return{accentToken:g.getPropertyValue("--color-accent"),buttonToken:i.getPropertyValue("--button-bg"),surface:h(g.backgroundColor),text:h(g.color),accent:h(c.getComputedStyle(e).color),buttonBg:h(i.backgroundColor),buttonText:h(i.color)}}let v=[{key:"text",label:"Text auf Fläche",fg:"text",bg:"surface"},{key:"accent",label:"Akzent auf Fläche",fg:"accent",bg:"surface"},{key:"button",label:"Button-Text auf Button",fg:"buttonText",bg:"buttonBg"}],w={media:{label:"Nur Media Query",css:`.page {
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page {
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page {
  background: var(--bg);
  color: var(--text);
}`},attr:{label:"data-theme + Media Query",css:`.page {
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page:not([data-theme="light"]) {
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page[data-theme="dark"] {
  --bg: #1a0f22;
  --text: #f6ecf2;
}
.page {
  background: var(--bg);
  color: var(--text);
}`},attrScheme:{label:"dazu color-scheme",css:`.page {
  color-scheme: light;
  --bg: #ffffff;
  --text: #1e1226;
}
@media (prefers-color-scheme: dark) {
  .page:not([data-theme="light"]) {
    color-scheme: dark;
    --bg: #1a0f22;
    --text: #f6ecf2;
  }
}
.page[data-theme="dark"] {
  color-scheme: dark;
  --bg: #1a0f22;
  --text: #f6ecf2;
}
.page {
  background: var(--bg);
  color: var(--text);
}`},lightDark:{label:"light-dark() + color-scheme",css:`.page {
  color-scheme: light dark;
  --bg: light-dark(#ffffff, #1a0f22);
  --text: light-dark(#1e1226, #f6ecf2);
  background: var(--bg);
  color: var(--text);
}
.page[data-theme="light"] { color-scheme: light; }
.page[data-theme="dark"] { color-scheme: dark; }`}},x=[{value:"system",label:"System"},{value:"light",label:"Hell"},{value:"dark",label:"Dunkel"}],y=`.page{display:grid;gap:8px;padding:12px 14px;border-radius:10px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.page p{margin:0}.page input[type="text"]{font:inherit;padding:4px 6px;max-width:100%;box-sizing:border-box}`,z=a=>{let b=h(a);return!!b&&.2>j(b)},A={root:{label:"Alias nur an :root",darkWorks:!1,css:`:root {
  --surface: #ffffff;
  --text: #1e1226;
  /* Alias, so wie @theme ohne inline */
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
.card {
  background: var(--color-surface);
  color: var(--color-text);
}`},direct:{label:"Komponente liest die Quelle",darkWorks:!0,css:`:root {
  --surface: #ffffff;
  --text: #1e1226;
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
.card {
  /* so wie @theme inline: die Quelle direkt */
  background: var(--surface);
  color: var(--text);
}`},rescope:{label:"Alias an jedem Theme-Container",darkWorks:!0,css:`:root {
  --surface: #ffffff;
  --text: #1e1226;
}
.dark-zone {
  --surface: #1a0f22;
  --text: #f6ecf2;
}
/* Alias dort aufl\xf6sen, wo das Theme wechselt */
:root, .dark-zone {
  --color-surface: var(--surface);
  --color-text: var(--text);
}
.card {
  background: var(--color-surface);
  color: var(--color-text);
}`}},B=`.card{padding:10px 12px;border-radius:8px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.25)}
.dark-zone{margin-top:10px;padding:10px;border-radius:10px;background:#3a2148;color:#f6ecf2;font-size:13px}
.dark-zone p{margin:0 0 6px}`,C=`<div class="card">Karte auf der Seite</div>
<div class="dark-zone">
  <p>.dark-zone</p>
  <div class="card">Karte im dunklen Bereich</div>
</div>`;a.s(["AliasScopePlayground",0,function(){let[a,j]=(0,c.useState)("root"),[l,o]=(0,c.useState)(null),p=A[a].css,q=`${B}
${p}`,r=(0,c.useCallback)(a=>{let b=a.defaultView,c=a.getElementById("c1"),d=a.getElementById("c2");if(!b||!c||!d)return;let e=b.getComputedStyle(c),f=b.getComputedStyle(d);o({css:a.getElementById("pg-css")?.textContent??"",alias1:e.getPropertyValue("--color-surface"),alias2:f.getPropertyValue("--color-surface"),bg1:e.backgroundColor,bg2:f.backgroundColor})},[]),s=l&&l.css===q?l:null,t=!!s&&i(h(s.bg2),g(n)),u=!!s&&i(h(s.bg1),g(m)),v=s&&(t!==A[a].darkWorks||!u),w=s?[{label:"--color-surface (Karte 1)",value:k(s.alias1)},{label:"--color-surface (Karte 2)",value:k(s.alias2),hint:"im dunklen Bereich"},{label:"background-color (Karte 2)",value:s.bg2}]:[];return(0,b.jsx)(f.f,{title:"Wo wird ein Alias aufgelöst?",task:(0,b.jsxs)("p",{children:[(0,b.jsx)("code",{children:".dark-zone"})," setzt ",(0,b.jsx)("code",{children:"--surface"})," dunkel. Die Karte darin liest aber"," ",(0,b.jsx)("code",{children:"--color-surface"}),", einen Alias. Vergleiche, wo der Alias definiert ist."]}),onReset:()=>j("root"),controls:(0,b.jsx)(d.d,{label:"Alias",value:a,options:Object.keys(A).map(a=>({value:a,label:A[a].label})),onChange:j}),preview:(0,b.jsx)(e.f,{title:"Vorschau: Alias und verschachteltes Theme",html:'<div class="card" id="c1">Karte auf der Seite</div><div class="dark-zone"><p>.dark-zone</p><div class="card" id="c2">Karte im dunklen Bereich</div></div>',css:q,minHeight:130,onRender:r}),computed:w,result:s?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsxs)("strong",{children:["Karte im dunklen Bereich: ",t?"dunkel":"hell","."]})," ","root"===a?"Der Alias wird an :root ausgerechnet, mit dem hellen --surface. Vererbt wird dieser fertige Wert, nicht der Verweis. Dass .dark-zone --surface ändert, kommt beim Alias nie an.":"direct"===a?"Die Karte liest --surface selbst. Das erbt sie von .dark-zone, also gilt der dunkle Wert. Der Alias --color-surface ist an Karte 2 trotzdem noch hell, er wird nur nicht mehr gelesen.":".dark-zone rechnet den Alias mit ihrem eigenen --surface neu aus. Kinder erben den dunklen Wert."]}),v&&(0,b.jsxs)("p",{className:"dtt-warn",role:"status",children:["Erwartet laut CSS Variables: Karte 2 ",A[a].darkWorks?"dunkel":"hell",". Dein Browser misst etwas anderes."]})]}):null,code:[{lang:"css",code:p},{lang:"html",code:C}],note:(0,b.jsxs)(b.Fragment,{children:["Gemessen mit ",(0,b.jsx)("code",{children:"getPropertyValue('--color-surface')"})," und ",(0,b.jsx)("code",{children:"background-color"})," in der Vorschau. Der Kommentar zu ",(0,b.jsx)("code",{children:"@theme"})," ist eine vereinfachte Entsprechung: So sieht das Prinzip aus, nicht die genaue Ausgabe von Tailwind."]})})},"ThemeStrategyPlayground",0,function(){let[a,g]=(0,c.useState)("attrScheme"),[h,i]=(0,c.useState)("dark"),[j,k]=(0,c.useState)(null),l=(0,c.useRef)(null),m=w[a].css,n=`${y}
${m}`,o=`<div class="page"${"system"===h?"":` data-theme="${h}"`}><p>Text der Seite</p><input type="text" value="Eingabefeld" aria-label="Beispielfeld"><label><input type="checkbox" checked=""> Checkbox</label></div>`,p=(0,c.useCallback)(a=>{let b=a.defaultView,c=a.querySelector(".page"),d=a.querySelector('input[type="text"]');if(!b||!c||!d)return;let e=b.getComputedStyle(c);k({css:a.getElementById("pg-css")?.textContent??"",html:a.body.innerHTML,mqDark:b.matchMedia("(prefers-color-scheme: dark)").matches,scheme:e.colorScheme,bg:e.backgroundColor,text:e.color,inputBg:b.getComputedStyle(d).backgroundColor})},[]),q=(0,c.useCallback)(a=>{l.current=a,s(a.defaultView),p(a)},[p]),[r,s]=(0,c.useState)(null);(0,c.useEffect)(()=>{let a=[window,r].filter(a=>!!a).map(a=>a.matchMedia("(prefers-color-scheme: dark)")),b=[],c=()=>{for(let a of[60,300])b.push(window.setTimeout(()=>l.current&&p(l.current),a))};return a.forEach(a=>a.addEventListener("change",c)),()=>{a.forEach(a=>a.removeEventListener("change",c)),b.forEach(a=>window.clearTimeout(a))}},[p,r]);let t=j&&j.css===n&&j.html===o?j:null,u=!!t&&("media"===a?t.mqDark:"dark"===h||"system"===h&&t.mqDark),v=("attrScheme"===a||"lightDark"===a)&&u,A=!!t&&z(t.bg),B=!!t&&z(t.inputBg),C=t&&(A!==u||B!==v),D=t?[{label:"prefers-color-scheme",value:t.mqDark?"dark":"light",hint:"matchMedia in der Vorschau"},{label:"color-scheme (.page)",value:t.scheme},{label:"background-color (.page)",value:t.bg},{label:"background-color (Eingabefeld)",value:t.inputBg,hint:"Standardstil des Browsers"}]:[],E="";return t&&(E="media"===a&&"system"!==h?"Die Wahl auf der Seite wirkt nicht: Das CSS fragt nur die Systemeinstellung ab. data-theme ist da, aber keine Regel liest es.":A&&!B?"Die Seite ist dunkel, das Eingabefeld und die Checkbox bleiben hell. Deine Tokens kennt der Browser nicht. Für seine eigenen Teile fragt er color-scheme, und das steht weiter auf light.":"lightDark"===a?"Eine Zeile pro Token. light-dark() wählt nach dem Farbschema des Elements, data-theme schaltet nur noch color-scheme um. Ohne Attribut entscheidet das System.":A?"Seite und Formularelemente sind dunkel: Tokens und color-scheme zeigen auf dasselbe Schema.":"system"===h?"Ohne data-theme gilt die Systemeinstellung, und die meldet gerade hell.":"Hell, wie gewählt."),(0,b.jsx)(f.f,{title:"Wer bestimmt das Theme?",task:(0,b.jsxs)("p",{children:["Vier Wege, dasselbe Theme zu bauen. Wähle einen Weg und die Einstellung auf der Seite (",(0,b.jsx)("code",{children:"data-theme"}),"). Die Demo misst Hintergrund und Formularfeld. Die Systemeinstellung misst sie nur: Stell dein System auf dunkel, um die Fälle mit „System“ zu sehen."]}),onReset:()=>{g("attrScheme"),i("dark")},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.d,{label:"Weg",value:a,options:Object.keys(w).map(a=>({value:a,label:w[a].label})),onChange:g}),(0,b.jsx)(d.K,{label:"Wahl auf der Seite",value:h,options:x,onChange:i})]}),preview:(0,b.jsx)(e.f,{title:"Vorschau: Theme-Strategie",html:o,css:n,minHeight:130,onRender:q}),computed:D,result:t?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsxs)("strong",{children:["Seite ",A?"dunkel":"hell",", Formularfeld ",B?"dunkel":"hell","."]})," ",E]}),C&&(0,b.jsxs)("p",{className:"dtt-warn",role:"status",children:["Erwartet laut CSS Color Adjust und MQ5: Seite ",u?"dunkel":"hell",", Formularfeld"," ",v?"dunkel":"hell",". Dein Browser verhält sich anders."]})]}):null,code:[{lang:"css",code:m},{lang:"html",code:`<!-- .page steht hier f\xfcr <html> -->
<div class="page"${"system"===h?"":` data-theme="${h}"`}>
  <p>Text der Seite</p>
  <input type="text" value="Eingabefeld" aria-label="Beispielfeld">
  <label><input type="checkbox" checked=""> Checkbox</label>
</div>`}],note:(0,b.jsxs)(b.Fragment,{children:["„Dunkel“ heißt hier: relative Leuchtdichte des gemessenen ",(0,b.jsx)("code",{children:"background-color"})," unter 0,2. Das Feld bekommt seine Farbe aus dem Standardstil des Browsers, der Systemfarben wie ",(0,b.jsx)("code",{children:"Field"})," nutzt. Die Vorschau setzt im Grundstil ",(0,b.jsxs)("code",{children:[":root ","{"," color-scheme: light ","}"]}),", wie eine Seite, die sich für hell entschieden hat."]})})},"TokenLayersPlayground",0,function(){let a,[h,r]=(0,c.useState)("magenta"),[w,x]=(0,c.useState)("300"),[y,z]=(0,c.useState)(!1),[A,B]=(0,c.useState)(null),C=(a=l[h],`/* 1. Primitive Tokens: rohe Werte ohne Bedeutung */
:root {
  --white: ${m};
  --night-900: ${n};
  --plum-900: ${o};
  --plum-50: ${p};
  --${h}-600: ${a.s600};
  --${h}-300: ${a.s300};
}

/* 2. Semantische Tokens: Bedeutung, je Theme */
[data-theme="light"] {
  --color-surface: var(--white);
  --color-text: var(--plum-900);
  --color-accent: var(--${h}-600);
  --color-on-accent: var(--white);
}
[data-theme="dark"] {
  --color-surface: var(--night-900);
  --color-text: var(--plum-50);
  --color-accent: var(--${h}-${w});
  --color-on-accent: var(--night-900);
}

/* 3. Komponenten-Tokens */
.button {
${y?`  /* Abk\xfcrzung: direkt auf Primitive */
  --button-bg: var(--${h}-600);
  --button-text: var(--white);`:`  --button-bg: var(--color-accent);
  --button-text: var(--color-on-accent);`}
  background: var(--button-bg);
  color: var(--button-text);
}

/* Verwendung */
.card {
  background: var(--color-surface);
  color: var(--color-text);
}
.accent { color: var(--color-accent); }`),D=`${q}
${C}`,E=(0,c.useCallback)(a=>{let b=u(a,"light"),c=u(a,"dark");b&&c&&B({css:a.getElementById("pg-css")?.textContent??"",light:b,dark:c})},[]),F=A&&A.css===D?A:null,G=l[h],H={light:{surface:m,text:o,accent:G.s600,buttonBg:G.s600,buttonText:m},dark:{surface:n,text:p,accent:"300"===w?G.s300:G.s600,buttonBg:y?G.s600:"300"===w?G.s300:G.s600,buttonText:y?m:n}},I=F&&["light","dark"].some(a=>["surface","text","accent","buttonBg","buttonText"].some(b=>!i(F[a][b],g(H[a][b])))),J=F?v.map(a=>{let b=b=>{let c=F[b][a.fg],d=F[b][a.bg];return c&&d?((a,b)=>{let[c,d]=[j(a),j(b)].sort((a,b)=>b-a);return(c+.05)/(d+.05)})(c,d):null};return{...a,light:b("light"),dark:b("dark")}}):[],K=J.filter(a=>(a.light??0)<4.5||(a.dark??0)<4.5),L=F?[{label:"--color-accent (hell)",value:k(F.light.accentToken),hint:"an .card, var() schon eingesetzt"},{label:"--color-accent (dunkel)",value:k(F.dark.accentToken)},{label:"--button-bg (hell)",value:k(F.light.buttonToken),hint:"am Button"},{label:"--button-bg (dunkel)",value:k(F.dark.buttonToken)}]:[],M=a=>null===a?"…":(0,b.jsxs)("span",{className:a>=4.5?"dtt-pass":"dtt-fail",children:[`${a.toFixed(2).replace(".",",")}:1`," ",a>=4.5?"erfüllt":"zu wenig"]});return(0,b.jsx)(f.f,{title:"Token-Ebenen und Kontrast",task:(0,b.jsx)("p",{children:"Wechsle die Marke, ändere die Zuordnung des Akzents im Dunkelmodus und probier die Abkürzung, bei der der Button Primitive direkt liest. Die Demo misst die aufgelösten Tokens und den Kontrast der Paare in beiden Themes."}),onReset:()=>{r("magenta"),x("300"),z(!1)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.K,{label:"Marke (Primitive)",value:h,options:Object.keys(l).map(a=>({value:a,label:l[a].label})),onChange:r}),(0,b.jsx)(d.K,{label:"--color-accent im Dunkelmodus",value:w,options:[{value:"300",label:"eigene Stufe (300)"},{value:"600",label:"wie hell (600)"}],onChange:x}),(0,b.jsx)(d.z,{label:"Abkürzung: Button liest Primitive",hint:"--button-bg zeigt direkt auf --…-600",checked:y,onChange:z})]}),preview:(0,b.jsx)(e.f,{title:"Vorschau: Token-Ebenen",html:s,css:D,minHeight:150,onRender:E}),computed:L,result:F?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("table",{className:"dtt-table",children:[(0,b.jsx)("caption",{children:"Kontrast, aus den gemessenen Farben berechnet (WCAG AA für Text: 4,5:1)"}),(0,b.jsx)("thead",{children:(0,b.jsxs)("tr",{children:[(0,b.jsx)("th",{scope:"col",children:"Paar"}),(0,b.jsx)("th",{scope:"col",children:"Hell"}),(0,b.jsx)("th",{scope:"col",children:"Dunkel"})]})}),(0,b.jsx)("tbody",{children:J.map(a=>(0,b.jsxs)("tr",{children:[(0,b.jsx)("th",{scope:"row",children:a.label}),(0,b.jsx)("td",{children:M(a.light)}),(0,b.jsx)("td",{children:M(a.dark)})]},a.key))})]}),y?(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Der Button ignoriert das Theme."})," ",(0,b.jsx)("code",{children:"--button-bg"})," ist hell und dunkel gleich, weil er an der semantischen Ebene vorbeigeht. Ändert das Team später die Zuordnung von"," ",(0,b.jsx)("code",{children:"--color-accent"}),", bleibt der Button zurück.","600"===w&&" Der Akzent-Text hat im Dunkelmodus außerdem zu wenig Kontrast."]}):"600"===w?(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Gleiche Stufe in beiden Themes."})," Auf der dunklen Fläche reicht der Kontrast des Akzents nicht. Deshalb bekommt jedes Theme seine eigene Zuordnung in der semantischen Ebene."]}):(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Drei Ebenen, eine Stelle pro Entscheidung."})," Die Marke wechselst du bei den Primitiven, die Bedeutung pro Theme in der semantischen Ebene. Der Button kennt nur seine eigenen Tokens."]}),K.length>0&&!y&&"300"===w&&(0,b.jsxs)("p",{className:"dtt-warn",role:"status",children:["Unerwartet: ",K.map(a=>a.label).join(", ")," unter 4,5:1."]}),I&&(0,b.jsx)("p",{className:"dtt-warn",role:"status",children:"Gemessene Farben weichen von der eigenen Rechnung aus den Token-Zuordnungen ab. Maßgeblich ist, was der Browser misst."})]}):null,code:[{lang:"css",code:C},{lang:"html",code:t}],note:(0,b.jsxs)(b.Fragment,{children:["Gemessen in der Vorschau mit ",(0,b.jsx)("code",{children:"getComputedStyle"}),": die Tokens per ",(0,b.jsx)("code",{children:"getPropertyValue()"}),", die Farben als ",(0,b.jsx)("code",{children:"color"})," und ",(0,b.jsx)("code",{children:"background-color"}),". Den Kontrast rechnet die Demo daraus mit der WCAG-Formel aus ",(0,b.jsx)("a",{href:"#kontrast-pro-theme",children:"Kontrast pro Theme"}),". Transparenz und Schriftgröße berücksichtigt sie nicht."]})})}])},369028,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767);function e({children:a,label:f}){let g=(0,c.useRef)(null),[h,i]=(0,c.useState)(!1);return(0,b.jsxs)("div",{ref:g,className:"code-frame",children:[(0,b.jsxs)("div",{className:"code-frame-bar",children:[f&&(0,b.jsx)("p",{className:"code-frame-label",children:f}),(0,b.jsxs)("button",{type:"button",className:"code-copy",onClick:async()=>{let a=g.current?.querySelector("pre"),b=a?.textContent??"";if(a?.querySelector(".twoslash-meta-line")){let c=a.cloneNode(!0);c.querySelectorAll(".twoslash-meta-line").forEach(a=>a.remove()),b=(c.textContent??"").replace(/\n{3,}/g,"\n\n")}try{await navigator.clipboard.writeText(b),i(!0),window.setTimeout(()=>i(!1),1600)}catch{}},children:[(0,b.jsx)(d.f,{name:h?"check":"copy",size:14,strokeWidth:2.2}),h?"Kopiert":"Kopieren",f&&(0,b.jsxs)("span",{className:"sr-only",children:[" (",f,")"]})]}),(0,b.jsx)("span",{className:"sr-only",role:"status",children:h?"Code in die Zwischenablage kopiert":""})]}),a]})}a.s(["CodeFrame",0,e,"MdxPre",0,function(a){return(0,b.jsx)(e,{children:(0,b.jsx)("pre",{...a})})}])},243097,a=>{var b=a.i(271645),c=a.i(195219);a.s(["RememberLesson",0,function(a){let{id:d,href:e,title:f,topicTitle:g}=a;return(0,b.useEffect)(()=>{(0,c.J)({id:d,href:e,title:f,topicTitle:g})},[d,e,f,g]),null}])},922871,a=>{var b=a.i(843476),c=a.i(271645);a.s(["ScrollTable",0,function(a){let d=(0,c.useRef)(null),[e,f]=(0,c.useState)(!1),[g,h]=(0,c.useState)("Tabelle");return(0,c.useEffect)(()=>{let a=d.current;if(!a)return;let b=a=>[...a.querySelectorAll("thead th")].map(a=>a.textContent?.trim()).filter(Boolean).join(", "),c=b(a);if(c){let d=[...document.querySelectorAll(".table-scroll")].filter(a=>b(a)===c),e=d.indexOf(a)+1;h(`Tabelle: ${c}${d.length>1?` (${e} von ${d.length})`:""}`)}let e=()=>f(a.scrollWidth>a.clientWidth+1);e();let g=new ResizeObserver(e);return g.observe(a),a.firstElementChild&&g.observe(a.firstElementChild),()=>g.disconnect()},[]),(0,b.jsx)("div",{ref:d,className:"table-scroll",...e?{tabIndex:0,role:"region","aria-label":`${g} (waagerecht scrollbar)`}:{},children:(0,b.jsx)("table",{...a})})}])},723438,a=>{var b=a.i(843476),c=a.i(271645);let d={1:{name:"Grundlagen",note:"Pflicht: Das musst du verstanden haben."},2:{name:"Vertiefung",note:"Wie es technisch funktioniert."},3:{name:"In der Praxis",note:"So setzt du es in echten Anwendungen ein."},4:{name:"Fortgeschritten",note:"Optional: Expertenwissen und Spezialfälle."}};a.s(["Toc",0,function({items:a}){let e=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let a=[...e.current?.querySelectorAll("[data-toc]")??[]],b=a.map(a=>document.getElementById(a.dataset.toc??"")).filter(a=>!!a);if(!b.length)return;let c=new Map,d=new IntersectionObserver(d=>{d.forEach(a=>c.set(a.target.id,a.isIntersecting));let e=b.find(a=>c.get(a.id));e&&a.forEach(a=>{a.dataset.toc===e.id?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current")})},{rootMargin:"-80px 0px -65% 0px"});return b.forEach(a=>d.observe(a)),()=>d.disconnect()},[a]),(0,b.jsx)("ul",{ref:e,className:"toc flex flex-col text-[14px]",children:a.map((c,e)=>{let f=c.stufe&&c.stufe!==a[e-1]?.stufe?c.stufe:null;return(0,b.jsxs)("li",{children:[f&&(0,b.jsxs)("span",{className:"toc-stufe","data-stufe":f,children:[f," ",d[f].name]}),(0,b.jsx)("a",{href:`#${c.slug}`,"data-toc":c.slug,children:c.text})]},c.slug)})})}],723438)}]);})()