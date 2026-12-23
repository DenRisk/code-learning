(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,590442,a=>{var b=a.i(843476),c=a.i(369028);function d(a){let b=[];for(let c of a.matchAll(/(#[0-9a-f]{3,8}\b)|(!important)|(-?\d*\.?\d+(?:[a-z%]+)?)|("[^"]*"|'[^']*')|([\w-]+(?=\())|([^\s\d!"'(),]+)|(\s+|[(),])/gi))c[1]?b.push(["tk-num",c[1]]):c[2]?b.push(["tk-at",c[2]]):c[3]?b.push(["tk-num",c[3]]):c[4]?b.push(["tk-str",c[4]]):c[5]?b.push(["tk-fn",c[5]]):c[6]?b.push(["tk-val",c[6]]):b.push(["tk-punct",c[0]]);return b}function e(a){let b=/^\s*/.exec(a)[0],c=a.slice(b.length),e=[["",b]];if(c.startsWith("/*"))return[...e,["tk-com",c]];if("}"===c||""===c)return[...e,["tk-punct",c]];let f=/^(@[\w-]+)(.*)$/.exec(c);if(f)return[...e,["tk-at",f[1]],...d(f[2])];if(c.endsWith("{")){let a=c.replace(/\s*\{$/,"");return[...e,["tk-sel",a],["tk-punct",c.slice(a.length)]]}let g=/^([\w-]+)(\s*:\s*)(.*?)(;?)(\s*\/\*.*\*\/)?$/.exec(c);return g?[...e,["tk-prop",g[1]],["tk-punct",g[2]],...d(g[3]),["tk-punct",g[4]],["tk-com",g[5]??""]]:[...e,["",c]]}function f(a){let b=[],c=!1;for(let d of a.matchAll(/(<!--.*?(?:-->|$)|<![^>]*>?)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*")|([\w-]+)(?=[\s>/])|(\/?>)|([^<]+|<)/g))d[1]?b.push(["tk-com",d[1]]):d[2]?(b.push(["tk-punct",d[2]],["tk-tag",d[3]]),c=!0):d[4]&&c?b.push(["tk-attr",d[4]],["tk-punct",d[5]],["tk-str",d[6]]):d[7]&&c?b.push(["tk-attr",d[7]]):d[8]?(b.push(["tk-punct",d[8]]),c=!1):b.push(["",d[0]]);return b}a.s(["f",0,function({code:a,lang:d,label:g}){let h=a.replace(/\s+$/,"").split("\n"),i="css"===d?e:"html"===d?f:a=>[["",a]],j=h.map((a,c)=>(0,b.jsxs)("span",{className:"line",children:[i(a).map(([a,c],d)=>a?(0,b.jsx)("span",{className:a,children:c},d):c),c<h.length-1?"\n":""]},c));return(0,b.jsx)(c.CodeFrame,{label:g,children:(0,b.jsx)("pre",{className:"shiki pg-code",tabIndex:0,children:(0,b.jsx)("code",{children:j})})})}])},408609,a=>{var b=a.i(843476),c=a.i(271645);let d=`:root{color-scheme:light;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:16px}`;a.s(["f",0,function({title:a,html:e,css:f,minHeight:g=160,onRender:h}){let i=(0,c.useRef)(null),[j,k]=(0,c.useState)(null),[l,m]=(0,c.useState)(g),n=(0,c.useRef)(h);n.current=h;let o=(0,c.useRef)(!1),[p]=(0,c.useState)(()=>`<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${d}</style><style id="pg-css"></style></head><body></body></html>`);return(0,c.useEffect)(()=>{let a;o.current=!0;let b=i.current,c=()=>{let a=b?.contentDocument;return!!(a?.readyState==="complete"&&a.getElementById("pg-css"))&&(k(b=>b??a),!0)};if(!c()){let b=0;a=window.setInterval(()=>{(c()||++b>100)&&window.clearInterval(a)},100)}return()=>{o.current=!1,window.clearInterval(a)}},[]),(0,c.useEffect)(()=>{if(!j)return;let a=j.getElementById("pg-css");a&&(a.textContent=f),j.body.innerHTML!==e&&(j.body.innerHTML=e);let b=window.setTimeout(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)},0);return()=>window.clearTimeout(b)},[j,e,f,g]),(0,c.useEffect)(()=>{if(!j)return;let a=new ResizeObserver(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)});return a.observe(j.body),i.current&&a.observe(i.current),()=>a.disconnect()},[j,g]),(0,b.jsx)("iframe",{ref:i,title:a,className:"pg-frame",sandbox:"allow-same-origin",srcDoc:p,style:{height:l},onLoad:a=>{o.current&&k(a.currentTarget.contentDocument)}})}])},621885,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767),e=a.i(590442);a.s(["Q",0,function({label:a,views:d,value:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"mp-views",children:[(0,b.jsxs)("fieldset",{className:"mp-view-switch",children:[(0,b.jsx)("legend",{className:"sr-only",children:a}),d.map(a=>(0,b.jsxs)("label",{className:"mp-view-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.id,checked:e===a.id,onChange:()=>f(a.id)}),(0,b.jsx)("span",{children:a.label})]},a.id))]}),d.map(a=>(0,b.jsx)("div",{className:"mp-view","data-active":e===a.id,inert:e!==a.id,children:a.content},a.id))]})},"X",0,function({items:a}){return(0,b.jsx)("dl",{className:"mp-facts",children:a.map((a,c)=>(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:a.label}),(0,b.jsx)("dd",{"data-tone":a.tone,children:a.value})]},c))})},"Y",0,function({code:a,lang:c,label:d}){return(0,b.jsx)(e.f,{code:a,lang:c,label:d??("css"===c?"Aktuelles CSS":"html"===c?"Aktuelles HTML":void 0)})},"k",0,function({title:a,task:e,controls:f,children:g,result:h,details:i=[],onReset:j}){let k=(0,c.useId)(),[l,m]=(0,c.useState)(null);return(0,b.jsxs)("section",{className:"gb pg mp not-prose","aria-labelledby":`${k}-t`,"data-pagefind-ignore":!0,children:[(0,b.jsxs)("header",{className:"mp-head",children:[(0,b.jsx)("h3",{id:`${k}-t`,className:"mp-title",children:a}),j&&(0,b.jsx)("button",{type:"button",className:"mp-reset",onClick:j,"aria-label":`Zur\xfccksetzen: ${a}`,title:"Zurücksetzen",children:(0,b.jsx)(d.f,{name:"reset",size:18})})]}),e&&(0,b.jsx)("div",{className:"mp-task",children:e}),(0,b.jsxs)("div",{className:"mp-body",children:[f&&(0,b.jsx)("div",{className:"mp-controls",role:"group","aria-label":"Einstellungen",children:f}),(0,b.jsxs)("div",{className:"mp-main",children:[(0,b.jsx)("div",{className:"mp-stage",children:g}),h&&(0,b.jsx)("div",{className:"mp-result",role:"status",children:h})]})]}),i.length>0&&(0,b.jsxs)("div",{className:"mp-more",children:[(0,b.jsx)("div",{className:"mp-more-row",children:i.map((a,c)=>(0,b.jsx)("button",{type:"button",className:"mp-more-btn","aria-expanded":l===c,"aria-controls":l===c?`${k}-p`:void 0,onClick:()=>m(l===c?null:c),children:a.label},a.label))}),null!==l&&i[l]&&(0,b.jsx)("div",{id:`${k}-p`,className:"mp-panel",role:"region","aria-label":i[l].label,children:i[l].content})]})]})}])},230130,a=>{var b=a.i(843476),c=a.i(271645);a.s(["K",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("fieldset",{className:"pg-field",children:[(0,b.jsx)("legend",{className:"pg-field-head",children:a}),(0,b.jsx)("div",{className:"pg-seg",children:e.map(a=>(0,b.jsxs)("label",{className:"pg-seg-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.value,checked:d===a.value,onChange:()=>f(a.value)}),(0,b.jsx)("span",{children:a.label})]},a.value))})]})},"d",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:g,className:"pg-field-head",children:a}),(0,b.jsx)("select",{id:g,className:"pg-select",value:d,onChange:a=>f(a.target.value),children:e.map(a=>(0,b.jsx)("option",{value:a.value,children:a.label},a.value))})]})},"k",0,function({label:a,value:d,min:e,max:f,step:g=1,unit:h="",onChange:i}){let j=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsxs)("div",{className:"pg-field-head",children:[(0,b.jsx)("label",{htmlFor:j,children:a}),(0,b.jsxs)("output",{htmlFor:j,className:"pg-value",children:[d,h]})]}),(0,b.jsx)("input",{id:j,type:"range",className:"pg-range",min:e,max:f,step:g,value:d,"aria-valuetext":`${d}${h}`,onChange:a=>i(Number(a.target.value))})]})},"z",0,function({label:a,checked:d,onChange:e,hint:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field pg-toggle",children:[(0,b.jsx)("input",{id:g,type:"checkbox",role:"switch",checked:d,onChange:a=>e(a.target.checked)}),(0,b.jsxs)("label",{htmlFor:g,children:[(0,b.jsx)("span",{className:"pg-switch","aria-hidden":"true"}),(0,b.jsxs)("span",{children:[a,f&&(0,b.jsx)("span",{className:"pg-hint",children:f})]})]})]})}])},255855,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(195219),e=a.i(946767);a.s(["default",0,function({lessonId:a}){let[f,g]=(0,c.useState)(!1);return(0,c.useEffect)(()=>{g((0,d.c)(a));let b=()=>g((0,d.c)(a));return window.addEventListener(d.G,b),()=>window.removeEventListener(d.G,b)},[a]),(0,b.jsxs)("button",{type:"button",onClick:()=>(0,d.F)(a,!f),className:`btn ${f?"btn-done":"btn-primary"}`,children:[(0,b.jsx)(e.f,{name:"check",size:18,strokeWidth:2.5}),f?(0,b.jsxs)(b.Fragment,{children:["Gelesen",(0,b.jsx)("span",{className:"sr-only",children:". Markierung entfernen"})]}):"Als gelesen markieren"]})}])},199955,a=>{var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(369028),f=a.i(946767);let g=(a,b)=>a.length===b.length&&a.every(a=>b.includes(a));a.s(["default",0,function({items:a,initial:h,onResult:i,onStateChange:j}){let k=(0,d.useId)(),[l,m]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.picked??[])),[n,o]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.checked??!1));(0,d.useEffect)(()=>{j?.(l,n)},[l,n,j]);let p=a.filter((a,b)=>n[b]&&g(l[b],a.answers)).length,q=n.filter(Boolean).length;return(0,b.jsxs)("div",{className:"quiz",children:[(0,b.jsx)("ol",{className:"flex flex-col gap-5",children:a.map((a,d)=>{let h=`${k}-q${d}`,j=n[d],p=g(l[d],a.answers);return(0,b.jsx)("li",{className:"card p-5 sm:p-6",children:(0,b.jsxs)("fieldset",{children:[(0,b.jsxs)("legend",{className:"mb-3 w-full text-[17px] leading-snug font-bold",children:[a.kind&&(0,b.jsx)("span",{className:"quiz-kind",children:a.kind}),(0,b.jsxs)("span",{className:"mr-2 text-fg-soft tabular-nums",children:[d+1,"."]}),(0,b.jsx)("span",{className:"quiz-q",dangerouslySetInnerHTML:{__html:a.questionHtml}}),a.multiple&&(0,b.jsx)("span",{className:"mt-1 block text-[14px] font-normal text-fg-soft",children:"Mehrere Antworten können richtig sein."})]}),a.codeHtml&&(0,b.jsx)("div",{className:"mb-4",children:(0,b.jsx)(e.CodeFrame,{children:(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.codeHtml}})})}),(0,b.jsx)("div",{className:"flex flex-col gap-2",children:a.optionsHtml.map((c,e)=>{let g=`${h}-o${e}`,i=l[d].includes(e),k=a.answers.includes(e),n=j?k?"right":i?"wrong":"":"";return(0,b.jsxs)("label",{htmlFor:g,className:"quiz-option","data-state":n||void 0,children:[(0,b.jsx)("input",{id:g,type:a.multiple?"checkbox":"radio",name:h,checked:i,disabled:j,onChange:()=>{let b;return b=a.multiple,m(a=>a.map((a,c)=>c!==d?a:b?a.includes(e)?a.filter(a=>a!==e):[...a,e]:[e]))}}),(0,b.jsx)("span",{className:"quiz-opt flex-1",dangerouslySetInnerHTML:{__html:c}}),"right"===n&&(0,b.jsxs)("span",{className:"verdict verdict-good",children:[(0,b.jsx)(f.f,{name:"check",size:16,strokeWidth:2.5})," ",i?"Richtig":"Wäre richtig"]}),"wrong"===n&&(0,b.jsxs)("span",{className:"verdict verdict-bad",children:[(0,b.jsx)(f.f,{name:"cross",size:16,strokeWidth:2.5})," Deine Wahl"]})]},e)})}),(0,b.jsxs)("div",{className:"mt-4 flex flex-wrap items-center gap-3",children:[!j&&(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",disabled:0===l[d].length,onClick:()=>{o(a=>a.map((a,b)=>b===d||a)),i?.(d,p)},children:"Antwort prüfen"}),(0,b.jsx)("div",{role:"status",className:"w-full",children:j&&(0,b.jsxs)("div",{className:`quiz-feedback rich ${p?"is-right":"is-wrong"}`,children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:p?"Richtig.":"Nicht ganz."})}),(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.explanationHtml}}),a.source&&(0,b.jsxs)("p",{children:["Mehr dazu in der Lektion ",(0,b.jsx)(c.default,{href:a.source.href,children:a.source.title}),"."]})]})})]})]})},d)})}),(0,b.jsxs)("div",{className:"mt-5 flex flex-wrap items-center justify-between gap-3",children:[(0,b.jsx)("p",{className:"text-[15px] text-fg-soft","aria-live":"polite",children:0===q?`${a.length} Fragen. W\xe4hle eine Antwort und pr\xfcfe sie.`:`${p} von ${q} gepr\xfcften Fragen richtig.`}),q>0&&(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost",onClick:()=>{m(a.map(()=>[])),o(a.map(()=>!1))},children:[(0,b.jsx)(f.f,{name:"reset",size:16})," Test zurücksetzen"]})]})]})}])},354138,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(230130),e=a.i(408609),f=a.i(621885);let g=a=>{let b=/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/.exec(a);return b?[Number(b[1]),Number(b[2]),Number(b[3])]:null},h=a=>a.map(a=>a/255).map(a=>a<=.04045?a/12.92:((a+.055)/1.055)**2.4).reduce((a,b,c)=>a+b*[.2126,.7152,.0722][c],0),i=(a,b)=>{let[c,d]=[h(a),h(b)].sort((a,b)=>b-a);return(c+.05)/(d+.05)},j=a=>void 0===a?"…":""===a.trim()?"(leer)":a.trim(),k={root:{label:"Alias nur an :root",css:`:root {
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
}`},direct:{label:"Komponente liest die Quelle",css:`:root {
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
}`},rescope:{label:"Alias an jedem Theme-Container",css:`:root {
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
}`}},l={root:(0,b.jsxs)(b.Fragment,{children:["Karte 2 bleibt hell. Der Alias ist an ",(0,b.jsx)("code",{children:":root"})," schon fertig ausgerechnet, die Karte erbt nur das Ergebnis."]}),direct:(0,b.jsxs)(b.Fragment,{children:["Karte 2 wird dunkel. Sie liest ",(0,b.jsx)("code",{children:"--surface"})," selbst und erbt den Wert von ",(0,b.jsx)("code",{children:".dark-zone"}),". Der Alias bleibt hell, aber niemand liest ihn mehr."]}),rescope:(0,b.jsxs)(b.Fragment,{children:["Karte 2 wird dunkel. ",(0,b.jsx)("code",{children:".dark-zone"})," rechnet den Alias mit dem eigenen ",(0,b.jsx)("code",{children:"--surface"})," neu aus."]})},m=`body{padding:12px;font-size:14px}
.card{padding:8px 12px;border-radius:8px;box-shadow:0 0 0 1px rgba(30,18,38,.25)}
.dark-zone{margin-top:10px;padding:6px 10px 10px;border-radius:10px;background:#3a2148;color:#f6ecf2}
.dark-zone p{margin:0 0 4px;font-size:13px}`,n=`<div class="card">Karte 1</div>
<div class="dark-zone">
  <p>.dark-zone</p>
  <div class="card">Karte 2</div>
</div>`,o=`body{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:8px;font-size:14px}
.card{padding:8px 12px;border-radius:10px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.card p{margin:0 0 6px;line-height:1.4}
.button{display:inline-block;padding:4px 10px;border-radius:8px;font-weight:600}`,p=(a,b)=>`<div class="card" data-theme="${a}">
  <p>${b}<br><strong class="accent">Akzent</strong></p>
  <span class="button">Button</span>
</div>`,q=`${p("light","Hell")}
${p("dark","Dunkel")}`;function r(a,b){let c=a.defaultView,d=a.querySelector(`.card[data-theme="${b}"]`),e=d?.querySelector(".accent"),f=d?.querySelector(".button");if(!c||!d||!e||!f)return null;let h=c.getComputedStyle(d),j=c.getComputedStyle(f),k=g(h.backgroundColor),l=g(h.color),m=g(c.getComputedStyle(e).color),n=g(j.backgroundColor),o=g(j.color);return k&&l&&m&&n&&o?{buttonToken:j.getPropertyValue("--button-bg"),text:i(l,k),accent:i(m,k),button:i(o,n)}:null}let s=(a,b)=>void 0===b?{label:a,value:"…"}:{label:a,value:`${b.toFixed(2).replace(".",",")}:1 ${b>=4.5?"reicht":"zu wenig"}`,tone:b>=4.5?"good":"bad"},t={media:{label:"Nur Media Query",css:`.page {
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
.page[data-theme="dark"] { color-scheme: dark; }`}},u=`body{padding:8px}
.page{display:grid;gap:4px;padding:8px 14px;border-radius:10px;font-size:14px;box-shadow:0 0 0 1px rgba(30,18,38,.18)}
.page p{margin:0}
.page input[type="text"]{box-sizing:border-box;width:100%;max-width:220px;padding:4px 6px;font:inherit}`,v=a=>{let b=g(a);return!!b&&.2>h(b)};a.s(["AliasScopeDemo",0,function(){let[a,g]=(0,c.useState)("root"),[h,i]=(0,c.useState)(null),o=k[a].css,p=(0,c.useCallback)(a=>{let b=a.defaultView,[c,d]=Array.from(a.querySelectorAll(".card"));b&&c&&d&&i({alias1:b.getComputedStyle(c).getPropertyValue("--color-surface"),alias2:b.getComputedStyle(d).getPropertyValue("--color-surface")})},[]);return(0,b.jsxs)(f.k,{title:"Wo wird ein Alias aufgelöst?",task:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:".dark-zone"})," setzt ",(0,b.jsx)("code",{children:"--surface"})," dunkel. Bei welcher Lösung wird auch Karte 2 dunkel?"]}),onReset:()=>g("root"),controls:(0,b.jsx)(d.d,{label:"Lösung",value:a,options:Object.keys(k).map(a=>({value:a,label:k[a].label})),onChange:g}),result:l[a],details:[{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:o})}],children:[(0,b.jsx)(e.f,{title:"Vorschau: Karte auf der Seite und Karte im dunklen Bereich",html:n,css:`${m}
${o}`,minHeight:150,onRender:p}),(0,b.jsx)(f.X,{items:[{label:"Alias an Karte 1",value:j(h?.alias1)},{label:"Alias an Karte 2",value:j(h?.alias2)}]})]})},"ThemeStrategyDemo",0,function(){let[a,g]=(0,c.useState)("attr"),[h,i]=(0,c.useState)("dark"),[j,k]=(0,c.useState)(null),[l,m]=(0,c.useState)(null),n=(0,c.useRef)(null),o=t[a].css,p=`<div class="page"${"system"===h?"":` data-theme="${h}"`}>
  <p>Text der Seite</p>
  <input type="text" value="Eingabefeld" aria-label="Beispielfeld">
  <label><input type="checkbox" checked=""> Checkbox</label>
</div>`,q=(0,c.useCallback)(a=>{let b=a.defaultView,c=a.querySelector(".page"),d=a.querySelector('input[type="text"]');if(!b||!c||!d)return;let e=b.getComputedStyle(c);k({systemDark:b.matchMedia("(prefers-color-scheme: dark)").matches,scheme:e.colorScheme,pageDark:v(e.backgroundColor),inputDark:v(b.getComputedStyle(d).backgroundColor)})},[]),r=(0,c.useCallback)(a=>{n.current=a,m(a.defaultView),q(a)},[q]);return(0,c.useEffect)(()=>{let a=[window,l].filter(a=>!!a).map(a=>a.matchMedia("(prefers-color-scheme: dark)")),b=[],c=()=>{for(let a of[60,300])b.push(window.setTimeout(()=>n.current&&q(n.current),a))};return a.forEach(a=>a.addEventListener("change",c)),()=>{a.forEach(a=>a.removeEventListener("change",c)),b.forEach(a=>window.clearTimeout(a))}},[q,l]),(0,b.jsxs)(f.k,{title:"Wer bestimmt das Theme?",task:"Gewählt ist „Dunkel“. Bei welchem Weg wird auch das Eingabefeld dunkel?",onReset:()=>{g("attr"),i("dark")},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.d,{label:"Weg",value:a,options:Object.keys(t).map(a=>({value:a,label:t[a].label})),onChange:g}),(0,b.jsx)(d.K,{label:"Wahl auf der Seite",value:h,options:[{value:"system",label:"System"},{value:"light",label:"Hell"},{value:"dark",label:"Dunkel"}],onChange:i})]}),result:j?"media"===a&&"system"!==h?(0,b.jsxs)(b.Fragment,{children:["Die Wahl wirkt nicht. Das CSS fragt nur das System, keine Regel liest ",(0,b.jsx)("code",{children:"data-theme"}),"."]}):j.pageDark&&!j.inputDark?(0,b.jsxs)(b.Fragment,{children:["Die Seite ist dunkel, das Feld bleibt hell. Der Browser kennt deine Tokens nicht, er schaut auf ",(0,b.jsx)("code",{children:"color-scheme"}),"."]}):"system"===h?`Ohne Wahl entscheidet das System. Es meldet gerade ${j.systemDark?"dunkel":"hell"}.`:"lightDark"===a?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"data-theme"})," schaltet nur ",(0,b.jsx)("code",{children:"color-scheme"})," um. ",(0,b.jsx)("code",{children:"light-dark()"})," wählt dazu die passende Farbe."]}):j.pageDark?"Seite und Feld sind dunkel. Tokens und color-scheme passen zusammen.":"Seite und Feld sind hell, wie gewählt.":"Wird gemessen, sobald die Vorschau geladen ist.",details:[{label:"Code",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(f.Y,{lang:"css",code:o}),(0,b.jsxs)("p",{children:["In der Vorschau steht ",(0,b.jsx)("code",{children:".page"})," für ",(0,b.jsx)("code",{children:"<html>"}),". Die Vorschau selbst ist auf ",(0,b.jsx)("code",{children:"color-scheme: light"})," ","gestellt."]})]})}],children:[(0,b.jsx)(e.f,{title:"Vorschau: Seite mit Eingabefeld und Checkbox",html:p,css:`${u}
${o}`,minHeight:110,onRender:r}),(0,b.jsx)(f.X,{items:[{label:"Das System meldet",value:j?j.systemDark?"dunkel":"hell":"…"},{label:"color-scheme von .page",value:j?.scheme??"…"}]})]})},"TokenLayersDemo",0,function(){let a,[g,h]=(0,c.useState)("600"),[i,k]=(0,c.useState)(!1),[l,m]=(0,c.useState)(null),n=`/* 1. Primitive */
:root {
  --white: #ffffff;
  --night-900: #1a0f22;
  --plum-900: #1e1226;
  --plum-50: #f6ecf2;
  --magenta-600: #c21366;
  --magenta-300: #ff8ab8;
}

/* 2. Semantisch, je Theme */
[data-theme="light"] {
  --color-surface: var(--white);
  --color-text: var(--plum-900);
  --color-accent: var(--magenta-600);
  --color-on-accent: var(--white);
}
[data-theme="dark"] {
  --color-surface: var(--night-900);
  --color-text: var(--plum-50);
  --color-accent: var(--magenta-${g});
  --color-on-accent: var(--night-900);
}

/* 3. Komponente */
.button {
  --button-bg: var(${i?"--magenta-600":"--color-accent"});
  --button-text: var(${i?"--white":"--color-on-accent"});
  background: var(--button-bg);
  color: var(--button-text);
}

.card {
  background: var(--color-surface);
  color: var(--color-text);
}
.accent {
  color: var(--color-accent);
}`,p=(0,c.useCallback)(a=>{let b=r(a,"light"),c=r(a,"dark");b&&c&&m({light:b,dark:c})},[]);return a=i?(0,b.jsxs)(b.Fragment,{children:["Der Button ignoriert das Theme. Ändert sich ",(0,b.jsx)("code",{children:"--color-accent"}),", merkt er nichts davon."]}):"600"===g?"Dieselbe Farbe in beiden Themes: Auf dunklem Grund reicht der Kontrast nicht.":"Dunkel hat eine eigene, hellere Stufe. Text und Button sind gut lesbar.",(0,b.jsxs)(f.k,{title:"Token-Ebenen und Kontrast",task:"Finde die passende Akzentfarbe für dunkel. Verbinde danach den Button direkt.",onReset:()=>{h("600"),k(!1)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.K,{label:"--color-accent im dunklen Theme",value:g,options:[{value:"600",label:"magenta-600"},{value:"300",label:"magenta-300"}],onChange:h}),(0,b.jsx)(d.z,{label:"Button direkt an --magenta-600",checked:i,onChange:k})]}),result:a,details:[{label:"Messwerte",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(f.X,{items:[{label:"--button-bg, hell",value:j(l?.light.buttonToken)},{label:"--button-bg, dunkel",value:j(l?.dark.buttonToken)},s("Text auf Fläche, hell",l?.light.text),s("Text auf Fläche, dunkel",l?.dark.text),s("Button-Text, hell",l?.light.button)]}),(0,b.jsx)("p",{children:"Der Kontrast ist aus den gemessenen Farben berechnet. Für Text gilt mindestens 4,5:1."})]})},{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:n})}],children:[(0,b.jsx)(e.f,{title:"Vorschau: Karte im hellen und im dunklen Theme",html:q,css:`${o}
${n}`,minHeight:100,onRender:p}),(0,b.jsx)(f.X,{items:[s("Akzent-Text, hell",l?.light.accent),s("Akzent-Text, dunkel",l?.dark.accent),s("Button-Text, dunkel",l?.dark.button)]})]})}])},369028,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767);function e({children:a,label:f}){let g=(0,c.useRef)(null),[h,i]=(0,c.useState)(!1);return(0,b.jsxs)("div",{ref:g,className:"code-frame",children:[(0,b.jsxs)("div",{className:"code-frame-bar",children:[f&&(0,b.jsx)("p",{className:"code-frame-label",children:f}),(0,b.jsxs)("button",{type:"button",className:"code-copy",onClick:async()=>{let a=g.current?.querySelector("pre"),b=a?.textContent??"";if(a?.querySelector(".twoslash-meta-line")){let c=a.cloneNode(!0);c.querySelectorAll(".twoslash-meta-line").forEach(a=>a.remove()),b=(c.textContent??"").replace(/\n{3,}/g,"\n\n")}try{await navigator.clipboard.writeText(b),i(!0),window.setTimeout(()=>i(!1),1600)}catch{}},children:[(0,b.jsx)(d.f,{name:h?"check":"copy",size:14,strokeWidth:2.2}),h?"Kopiert":"Kopieren",f&&(0,b.jsxs)("span",{className:"sr-only",children:[" (",f,")"]})]}),(0,b.jsx)("span",{className:"sr-only",role:"status",children:h?"Code in die Zwischenablage kopiert":""})]}),a]})}a.s(["CodeFrame",0,e,"MdxPre",0,function(a){return(0,b.jsx)(e,{children:(0,b.jsx)("pre",{...a})})}])},243097,a=>{var b=a.i(271645),c=a.i(195219);a.s(["RememberLesson",0,function(a){let{id:d,href:e,title:f,topicTitle:g}=a;return(0,b.useEffect)(()=>{(0,c.J)({id:d,href:e,title:f,topicTitle:g})},[d,e,f,g]),null}])},922871,a=>{var b=a.i(843476),c=a.i(271645);a.s(["ScrollTable",0,function(a){let d=(0,c.useRef)(null),[e,f]=(0,c.useState)(!1),[g,h]=(0,c.useState)("Tabelle");return(0,c.useEffect)(()=>{let a=d.current;if(!a)return;let b=a=>[...a.querySelectorAll("thead th")].map(a=>a.textContent?.trim()).filter(Boolean).join(", "),c=b(a);if(c){let d=[...document.querySelectorAll(".table-scroll")].filter(a=>b(a)===c),e=d.indexOf(a)+1;h(`Tabelle: ${c}${d.length>1?` (${e} von ${d.length})`:""}`)}let e=()=>f(a.scrollWidth>a.clientWidth+1);e();let g=new ResizeObserver(e);return g.observe(a),a.firstElementChild&&g.observe(a.firstElementChild),()=>g.disconnect()},[]),(0,b.jsx)("div",{ref:d,className:"table-scroll",...e?{tabIndex:0,role:"region","aria-label":`${g} (waagerecht scrollbar)`}:{},children:(0,b.jsx)("table",{...a})})}])},723438,a=>{var b=a.i(843476),c=a.i(271645);let d={1:{name:"Grundlagen",note:"Pflicht: Das musst du verstanden haben."},2:{name:"Vertiefung",note:"Wie es technisch funktioniert."},3:{name:"In der Praxis",note:"So setzt du es in echten Anwendungen ein."},4:{name:"Fortgeschritten",note:"Optional: Expertenwissen und Spezialfälle."}};a.s(["Toc",0,function({items:a}){let e=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let a=[...e.current?.querySelectorAll("[data-toc]")??[]],b=a.map(a=>document.getElementById(a.dataset.toc??"")).filter(a=>!!a);if(!b.length)return;let c=new Map,d=new IntersectionObserver(d=>{d.forEach(a=>c.set(a.target.id,a.isIntersecting));let e=b.find(a=>c.get(a.id));e&&a.forEach(a=>{a.dataset.toc===e.id?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current")})},{rootMargin:"-80px 0px -65% 0px"});return b.forEach(a=>d.observe(a)),()=>d.disconnect()},[a]),(0,b.jsx)("ul",{ref:e,className:"toc flex flex-col text-[14px]",children:a.map((c,e)=>{let f=c.stufe&&c.stufe!==a[e-1]?.stufe?c.stufe:null;return(0,b.jsxs)("li",{children:[f&&(0,b.jsxs)("span",{className:"toc-stufe","data-stufe":f,children:[f," ",d[f].name]}),(0,b.jsx)("a",{href:`#${c.slug}`,"data-toc":c.slug,children:c.text})]},c.slug)})})}],723438)}]);})()