(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,590442,a=>{var b=a.i(843476),c=a.i(369028);function d(a){let b=[];for(let c of a.matchAll(/(#[0-9a-f]{3,8}\b)|(!important)|(-?\d*\.?\d+(?:[a-z%]+)?)|("[^"]*"|'[^']*')|([\w-]+(?=\())|([^\s\d!"'(),]+)|(\s+|[(),])/gi))c[1]?b.push(["tk-num",c[1]]):c[2]?b.push(["tk-at",c[2]]):c[3]?b.push(["tk-num",c[3]]):c[4]?b.push(["tk-str",c[4]]):c[5]?b.push(["tk-fn",c[5]]):c[6]?b.push(["tk-val",c[6]]):b.push(["tk-punct",c[0]]);return b}function e(a){let b=/^\s*/.exec(a)[0],c=a.slice(b.length),e=[["",b]];if(c.startsWith("/*"))return[...e,["tk-com",c]];if("}"===c||""===c)return[...e,["tk-punct",c]];let f=/^(@[\w-]+)(.*)$/.exec(c);if(f)return[...e,["tk-at",f[1]],...d(f[2])];if(c.endsWith("{")){let a=c.replace(/\s*\{$/,"");return[...e,["tk-sel",a],["tk-punct",c.slice(a.length)]]}let g=/^([\w-]+)(\s*:\s*)(.*?)(;?)(\s*\/\*.*\*\/)?$/.exec(c);return g?[...e,["tk-prop",g[1]],["tk-punct",g[2]],...d(g[3]),["tk-punct",g[4]],["tk-com",g[5]??""]]:[...e,["",c]]}function f(a){let b=[],c=!1;for(let d of a.matchAll(/(<!--.*?(?:-->|$)|<![^>]*>?)|(<\/?)([\w-]+)|([\w-:@]+)(=)("[^"]*")|([\w-]+)(?=[\s>/])|(\/?>)|([^<]+|<)/g))d[1]?b.push(["tk-com",d[1]]):d[2]?(b.push(["tk-punct",d[2]],["tk-tag",d[3]]),c=!0):d[4]&&c?b.push(["tk-attr",d[4]],["tk-punct",d[5]],["tk-str",d[6]]):d[7]&&c?b.push(["tk-attr",d[7]]):d[8]?(b.push(["tk-punct",d[8]]),c=!1):b.push(["",d[0]]);return b}a.s(["f",0,function({code:a,lang:d,label:g}){let h=a.replace(/\s+$/,"").split("\n"),i="css"===d?e:"html"===d?f:a=>[["",a]],j=h.map((a,c)=>(0,b.jsxs)("span",{className:"line",children:[i(a).map(([a,c],d)=>a?(0,b.jsx)("span",{className:a,children:c},d):c),c<h.length-1?"\n":""]},c));return(0,b.jsx)(c.CodeFrame,{label:g,children:(0,b.jsx)("pre",{className:"shiki pg-code",tabIndex:0,children:(0,b.jsx)("code",{children:j})})})}])},408609,a=>{var b=a.i(843476),c=a.i(271645);let d=`:root{color-scheme:light;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1e1226;background:#fff}
body{margin:0;padding:16px}`;a.s(["f",0,function({title:a,html:e,css:f,minHeight:g=160,onRender:h}){let i=(0,c.useRef)(null),[j,k]=(0,c.useState)(null),[l,m]=(0,c.useState)(g),n=(0,c.useRef)(h);n.current=h;let o=(0,c.useRef)(!1),[p]=(0,c.useState)(()=>`<!doctype html><html lang="de"><head><meta charset="utf-8"><style>${d}</style><style id="pg-css"></style></head><body></body></html>`);return(0,c.useEffect)(()=>{let a;o.current=!0;let b=i.current,c=()=>{let a=b?.contentDocument;return!!(a?.readyState==="complete"&&a.getElementById("pg-css"))&&(k(b=>b??a),!0)};if(!c()){let b=0;a=window.setInterval(()=>{(c()||++b>100)&&window.clearInterval(a)},100)}return()=>{o.current=!1,window.clearInterval(a)}},[]),(0,c.useEffect)(()=>{if(!j)return;let a=j.getElementById("pg-css");a&&(a.textContent=f),j.body.innerHTML!==e&&(j.body.innerHTML=e);let b=window.setTimeout(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)},0);return()=>window.clearTimeout(b)},[j,e,f,g]),(0,c.useEffect)(()=>{if(!j)return;let a=new ResizeObserver(()=>{m(Math.max(g,Math.ceil(j.documentElement.offsetHeight))),n.current?.(j)});return a.observe(j.body),i.current&&a.observe(i.current),()=>a.disconnect()},[j,g]),(0,b.jsx)("iframe",{ref:i,title:a,className:"pg-frame",sandbox:"allow-same-origin",srcDoc:p,style:{height:l},onLoad:a=>{o.current&&k(a.currentTarget.contentDocument)}})}])},621885,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767),e=a.i(590442);a.s(["Q",0,function({label:a,views:d,value:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"mp-views",children:[(0,b.jsxs)("fieldset",{className:"mp-view-switch",children:[(0,b.jsx)("legend",{className:"sr-only",children:a}),d.map(a=>(0,b.jsxs)("label",{className:"mp-view-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.id,checked:e===a.id,onChange:()=>f(a.id)}),(0,b.jsx)("span",{children:a.label})]},a.id))]}),d.map(a=>(0,b.jsx)("div",{className:"mp-view","data-active":e===a.id,inert:e!==a.id,children:a.content},a.id))]})},"X",0,function({items:a}){return(0,b.jsx)("dl",{className:"mp-facts",children:a.map((a,c)=>(0,b.jsxs)("div",{children:[(0,b.jsx)("dt",{children:a.label}),(0,b.jsx)("dd",{"data-tone":a.tone,children:a.value})]},c))})},"Y",0,function({code:a,lang:c,label:d}){return(0,b.jsx)(e.f,{code:a,lang:c,label:d??("css"===c?"Aktuelles CSS":"html"===c?"Aktuelles HTML":void 0)})},"k",0,function({title:a,task:e,controls:f,children:g,result:h,details:i=[],onReset:j}){let k=(0,c.useId)(),[l,m]=(0,c.useState)(null);return(0,b.jsxs)("section",{className:"gb pg mp not-prose","aria-labelledby":`${k}-t`,"data-pagefind-ignore":!0,children:[(0,b.jsxs)("header",{className:"mp-head",children:[(0,b.jsx)("h3",{id:`${k}-t`,className:"mp-title",children:a}),j&&(0,b.jsx)("button",{type:"button",className:"mp-reset",onClick:j,"aria-label":`Zur\xfccksetzen: ${a}`,title:"Zurücksetzen",children:(0,b.jsx)(d.f,{name:"reset",size:18})})]}),e&&(0,b.jsx)("div",{className:"mp-task",children:e}),(0,b.jsxs)("div",{className:"mp-body",children:[f&&(0,b.jsx)("div",{className:"mp-controls",role:"group","aria-label":"Einstellungen",children:f}),(0,b.jsxs)("div",{className:"mp-main",children:[(0,b.jsx)("div",{className:"mp-stage",children:g}),h&&(0,b.jsx)("div",{className:"mp-result",role:"status",children:h})]})]}),i.length>0&&(0,b.jsxs)("div",{className:"mp-more",children:[(0,b.jsx)("div",{className:"mp-more-row",children:i.map((a,c)=>(0,b.jsx)("button",{type:"button",className:"mp-more-btn","aria-expanded":l===c,"aria-controls":l===c?`${k}-p`:void 0,onClick:()=>m(l===c?null:c),children:a.label},a.label))}),null!==l&&i[l]&&(0,b.jsx)("div",{id:`${k}-p`,className:"mp-panel",role:"region","aria-label":i[l].label,children:i[l].content})]})]})}])},230130,a=>{var b=a.i(843476),c=a.i(271645);a.s(["K",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("fieldset",{className:"pg-field",children:[(0,b.jsx)("legend",{className:"pg-field-head",children:a}),(0,b.jsx)("div",{className:"pg-seg",children:e.map(a=>(0,b.jsxs)("label",{className:"pg-seg-opt",children:[(0,b.jsx)("input",{type:"radio",name:g,value:a.value,checked:d===a.value,onChange:()=>f(a.value)}),(0,b.jsx)("span",{children:a.label})]},a.value))})]})},"d",0,function({label:a,value:d,options:e,onChange:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:g,className:"pg-field-head",children:a}),(0,b.jsx)("select",{id:g,className:"pg-select",value:d,onChange:a=>f(a.target.value),children:e.map(a=>(0,b.jsx)("option",{value:a.value,children:a.label},a.value))})]})},"k",0,function({label:a,value:d,min:e,max:f,step:g=1,unit:h="",onChange:i}){let j=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsxs)("div",{className:"pg-field-head",children:[(0,b.jsx)("label",{htmlFor:j,children:a}),(0,b.jsxs)("output",{htmlFor:j,className:"pg-value",children:[d,h]})]}),(0,b.jsx)("input",{id:j,type:"range",className:"pg-range",min:e,max:f,step:g,value:d,"aria-valuetext":`${d}${h}`,onChange:a=>i(Number(a.target.value))})]})},"z",0,function({label:a,checked:d,onChange:e,hint:f}){let g=(0,c.useId)();return(0,b.jsxs)("div",{className:"pg-field pg-toggle",children:[(0,b.jsx)("input",{id:g,type:"checkbox",role:"switch",checked:d,onChange:a=>e(a.target.checked)}),(0,b.jsxs)("label",{htmlFor:g,children:[(0,b.jsx)("span",{className:"pg-switch","aria-hidden":"true"}),(0,b.jsxs)("span",{children:[a,f&&(0,b.jsx)("span",{className:"pg-hint",children:f})]})]})]})}])},255855,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(195219),e=a.i(946767);a.s(["default",0,function({lessonId:a}){let[f,g]=(0,c.useState)(!1);return(0,c.useEffect)(()=>{g((0,d.c)(a));let b=()=>g((0,d.c)(a));return window.addEventListener(d.G,b),()=>window.removeEventListener(d.G,b)},[a]),(0,b.jsxs)("button",{type:"button",onClick:()=>(0,d.F)(a,!f),className:`btn ${f?"btn-done":"btn-primary"}`,children:[(0,b.jsx)(e.f,{name:"check",size:18,strokeWidth:2.5}),f?(0,b.jsxs)(b.Fragment,{children:["Gelesen",(0,b.jsx)("span",{className:"sr-only",children:". Markierung entfernen"})]}):"Als gelesen markieren"]})}])},199955,a=>{var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(369028),f=a.i(946767);let g=(a,b)=>a.length===b.length&&a.every(a=>b.includes(a));a.s(["default",0,function({items:a,initial:h,onResult:i,onStateChange:j}){let k=(0,d.useId)(),[l,m]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.picked??[])),[n,o]=(0,d.useState)(()=>a.map((a,b)=>h?.[b]?.checked??!1));(0,d.useEffect)(()=>{j?.(l,n)},[l,n,j]);let p=a.filter((a,b)=>n[b]&&g(l[b],a.answers)).length,q=n.filter(Boolean).length;return(0,b.jsxs)("div",{className:"quiz",children:[(0,b.jsx)("ol",{className:"flex flex-col gap-5",children:a.map((a,d)=>{let h=`${k}-q${d}`,j=n[d],p=g(l[d],a.answers);return(0,b.jsx)("li",{className:"card p-5 sm:p-6",children:(0,b.jsxs)("fieldset",{children:[(0,b.jsxs)("legend",{className:"mb-3 w-full text-[17px] leading-snug font-bold",children:[a.kind&&(0,b.jsx)("span",{className:"quiz-kind",children:a.kind}),(0,b.jsxs)("span",{className:"mr-2 text-fg-soft tabular-nums",children:[d+1,"."]}),(0,b.jsx)("span",{className:"quiz-q",dangerouslySetInnerHTML:{__html:a.questionHtml}}),a.multiple&&(0,b.jsx)("span",{className:"mt-1 block text-[14px] font-normal text-fg-soft",children:"Mehrere Antworten können richtig sein."})]}),a.codeHtml&&(0,b.jsx)("div",{className:"mb-4",children:(0,b.jsx)(e.CodeFrame,{children:(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.codeHtml}})})}),(0,b.jsx)("div",{className:"flex flex-col gap-2",children:a.optionsHtml.map((c,e)=>{let g=`${h}-o${e}`,i=l[d].includes(e),k=a.answers.includes(e),n=j?k?"right":i?"wrong":"":"";return(0,b.jsxs)("label",{htmlFor:g,className:"quiz-option","data-state":n||void 0,children:[(0,b.jsx)("input",{id:g,type:a.multiple?"checkbox":"radio",name:h,checked:i,disabled:j,onChange:()=>{let b;return b=a.multiple,m(a=>a.map((a,c)=>c!==d?a:b?a.includes(e)?a.filter(a=>a!==e):[...a,e]:[e]))}}),(0,b.jsx)("span",{className:"quiz-opt flex-1",dangerouslySetInnerHTML:{__html:c}}),"right"===n&&(0,b.jsxs)("span",{className:"verdict verdict-good",children:[(0,b.jsx)(f.f,{name:"check",size:16,strokeWidth:2.5})," ",i?"Richtig":"Wäre richtig"]}),"wrong"===n&&(0,b.jsxs)("span",{className:"verdict verdict-bad",children:[(0,b.jsx)(f.f,{name:"cross",size:16,strokeWidth:2.5})," Deine Wahl"]})]},e)})}),(0,b.jsxs)("div",{className:"mt-4 flex flex-wrap items-center gap-3",children:[!j&&(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",disabled:0===l[d].length,onClick:()=>{o(a=>a.map((a,b)=>b===d||a)),i?.(d,p)},children:"Antwort prüfen"}),(0,b.jsx)("div",{role:"status",className:"w-full",children:j&&(0,b.jsxs)("div",{className:`quiz-feedback rich ${p?"is-right":"is-wrong"}`,children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:p?"Richtig.":"Nicht ganz."})}),(0,b.jsx)("div",{dangerouslySetInnerHTML:{__html:a.explanationHtml}}),a.source&&(0,b.jsxs)("p",{children:["Mehr dazu in der Lektion ",(0,b.jsx)(c.default,{href:a.source.href,children:a.source.title}),"."]})]})})]})]})},d)})}),(0,b.jsxs)("div",{className:"mt-5 flex flex-wrap items-center justify-between gap-3",children:[(0,b.jsx)("p",{className:"text-[15px] text-fg-soft","aria-live":"polite",children:0===q?`${a.length} Fragen. W\xe4hle eine Antwort und pr\xfcfe sie.`:`${p} von ${q} gepr\xfcften Fragen richtig.`}),q>0&&(0,b.jsxs)("button",{type:"button",className:"btn btn-ghost",onClick:()=>{m(a.map(()=>[])),o(a.map(()=>!1))},children:[(0,b.jsx)(f.f,{name:"reset",size:16})," Test zurücksetzen"]})]})]})}])},332401,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(230130),e=a.i(408609),f=a.i(621885),g=a.i(443523);let h=(a,b=1)=>a.toLocaleString("de-DE",{maximumFractionDigits:b,useGrouping:!1}),i=(a,b,c=.02)=>Math.abs(a-b)<=c,j="Wird gemessen, sobald die Vorschau geladen ist.";function k(a){let[b,d]=(0,c.useState)(null);return[b,(0,c.useCallback)(b=>{let c=b.defaultView,e=c&&a(b,c);e&&d(a=>JSON.stringify(a)===JSON.stringify(e)?a:e)},[a])]}function l(a){let b=a.querySelector(".card__media").getBoundingClientRect(),c=a.querySelector(".card__body").getBoundingClientRect();return c.left>=b.right-1&&c.top<b.bottom-1}let m=["Seitenleiste","Mitte","Hauptbereich"],n=`<div class="page">
${m.map(()=>`  <div class="slot">
    <article class="card">
      <div class="card__media"></div>
      <div class="card__body">
        <h3 class="card__title">Sitzsack</h3>
        <p class="card__text">Weich und waschbar.</p>
      </div>
    </article>
  </div>`).join("\n")}
</div>`,o=`/* Seite: Hier passt die Media Query */
.page {
  display: grid;
  gap: 12px;
}
@media (width >= 760px) {
  .page {
    grid-template-columns:
      200px minmax(0, 2fr) minmax(0, 3fr);
  }
}`,p={media:`/* Karte: fragt das Fenster */
.card {
  display: flex;
  flex-direction: column;
  gap: 12px;
}
.card__media {
  flex: 0 0 80px;
}
@media (width >= 760px) {
  .card {
    flex-direction: row;
  }
  .card__media {
    flex-basis: 120px;
  }
}`,container:`/* Karte: fragt ihren Platz */
.slot {
  container: slot / inline-size;
}
.card {
  --card-dir: column;
  --card-media: 80px;
  display: flex;
  flex-direction: var(--card-dir);
  gap: 12px;
}
.card__media {
  flex: 0 0 var(--card-media);
}
@container slot (width >= 420px) {
  .card {
    --card-dir: row;
    --card-media: 120px;
  }
}`,intrinsic:`/* Karte: bricht von selbst um */
.card {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.card__media {
  flex: 1 1 120px;
  min-height: 80px;
}
.card__body {
  flex: 999 1 260px;
}`},q=`:root{overflow:hidden}
.slot{min-width:0;outline:3px dashed #a58bb3;outline-offset:3px}
.card{padding:12px;border:1px solid #5b4a63;border-radius:10px;background:#f6f1f8}
.card__media{border-radius:6px;background:#8fc7f7}
.card__body{min-width:0;overflow-wrap:anywhere}
.card__title{margin:0;font-size:34px;line-height:1.15}
.card__text{margin:4px 0 0;font-size:26px;line-height:1.25}`;function r(a,b){return Array.from(a.querySelectorAll(".slot")).map(a=>({slot:parseFloat(b.getComputedStyle(a).width),text:a.querySelector(".card__body").getBoundingClientRect().width,beside:l(a.querySelector(".card"))}))}let s=`<div class="slot">
  <article class="card">
    <div class="card__media"></div>
    <div class="card__body">Sitzsack, weich und waschbar</div>
  </article>
</div>
<p class="next">N\xe4chster Absatz</p>`,t=`:root{overflow:hidden}
body{padding:12px}
.slot{max-width:100%;outline:2px dashed #a58bb3;outline-offset:2px}
.card{box-sizing:border-box;border:1px solid #5b4a63;border-radius:8px;background:#f6f1f8;font-size:15px;line-height:1.35}
.card__media{border-radius:5px;background:#8fc7f7}
.card__body{min-width:0}
.next{margin:12px 0 0;font-size:15px;font-weight:700;color:#a30c45}`;function u(a){let b=a.querySelector(".slot"),c=a.querySelector(".card");if(!b||!c)return null;let d=b.getBoundingClientRect();return{width:d.width,height:d.height,beside:l(c)}}function v(a,b){let c=a.querySelector(".slot"),d=a.querySelector(".titel"),e=a.querySelector(".probe");if(!c||!d||!e)return null;let f=b.getComputedStyle(e),g=c.getBoundingClientRect();return{w:g.width/100,h:g.height/100,cqi:parseFloat(f.columnGap)/100,cqb:parseFloat(f.rowGap)/100,svw:parseFloat(f.textIndent)/100,font:parseFloat(b.getComputedStyle(d).fontSize)}}let w=`<div class="nav-slot">
  <nav class="nav" aria-label="Beispiel">
    <strong class="nav__brand">Shop</strong>
    <span class="nav__toggle">☰ Men\xfc</span>
    <ul class="nav__links"><li>Start</li><li>Kurse</li><li>\xdcber uns</li><li>Kontakt</li></ul>
  </nav>
</div>`,x={query:`.nav-slot {
  container: nav-slot / inline-size;
}
.nav {
  --nav-links: none;
  --nav-toggle: inline-block;
}
.nav__links {
  display: var(--nav-links);
}
.nav__toggle {
  display: var(--nav-toggle);
}
@container nav-slot (width >= 420px) {
  .nav {
    --nav-links: flex;
    --nav-toggle: none;
  }
}`,wrap:`.nav__links {
  display: flex;
  flex-wrap: wrap;
}
.nav__toggle {
  display: none;
}`},y=`:root{overflow:hidden}
body{padding:14px}
.nav-slot{outline:3px dashed #a58bb3;outline-offset:3px}
.nav{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;padding:12px;border-radius:8px;background:#efe6f4;font-size:21px;line-height:1.4}
.nav__brand{margin-right:auto}
.nav__links{gap:4px 14px;margin:0;padding:0;list-style:none}
.nav__links li{white-space:nowrap;text-decoration:underline;text-underline-offset:3px}
.nav__toggle{padding:0 10px;border:2px solid #1e1226;border-radius:8px}`;function z(a,b){let c=a.querySelector(".nav__links");if(!c)return null;let d="none"!==b.getComputedStyle(c).display;return{shown:d,rows:d?new Set(Array.from(c.children,a=>Math.round(a.getBoundingClientRect().top))).size:0}}a.s(["CardSlotsDemo",0,function(){let[a,e]=(0,c.useState)("media"),[i,l]=(0,c.useState)("1000"),[s,t]=k(r),u=`${o}

${p[a]}`,v=j;if(s?.length===3){let c=m.filter((a,b)=>s[b].beside),d=3===c.length?"überall":0===c.length?"nirgends":c.join(", ");v="media"===a?s[0].beside?(0,b.jsxs)(b.Fragment,{children:["Das Fenster ist breit, also steht der Text überall neben dem Bild. In der Seitenleiste bleiben ihm ",h(s[0].text)," px."]}):(0,b.jsxs)(b.Fragment,{children:["Das Fenster ist schmal, also stapelt jede Karte. Dabei ist jeder Platz ",h(s[0].slot)," px breit."]}):"container"===a?(0,b.jsxs)(b.Fragment,{children:["Jede Karte fragt ihren Platz. Ab 420 px steht der Text neben dem Bild. Gerade: ",d,"."]}):(0,b.jsxs)(b.Fragment,{children:["Jede Karte bricht um, wenn innen keine 392 px frei sind. Gerade nebeneinander: ",d,"."]})}return(0,b.jsx)(f.k,{title:"Eine Karte, drei Plätze",task:"Wo ist die Karte gequetscht, wo verschenkt sie Platz? Schalte dann um.",onReset:()=>{e("media"),l("1000")},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.K,{label:"Die Karte reagiert mit",value:a,options:[{value:"media",label:"@media"},{value:"container",label:"@container"},{value:"intrinsic",label:"Umbruch"}],onChange:e}),(0,b.jsx)(d.K,{label:"Breite des Fensters",value:i,options:[{value:"700",label:"700px"},{value:"1000",label:"1000px"},{value:"1440",label:"1440px"}],onChange:l})]}),result:v,details:[{label:"Messwerte",content:s?.length===3&&(0,b.jsx)(f.X,{items:m.map((a,b)=>({label:`${a}, ${h(s[b].slot)} px`,value:`${s[b].beside?"nebeneinander":"gestapelt"}, Text ${h(s[b].text)} px`}))})},{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:u})}],children:(0,b.jsx)(g.f,{title:"Vorschau: dieselbe Karte in Seitenleiste, Mitte und Hauptbereich",html:n,css:`${q}
${u}`,width:Number(i),maxHeight:170,label:"Gestrichelt: der Platz jeder Karte",onRender:t})})},"ContainerPlaceDemo",0,function(){let a,[g,i]=(0,c.useState)("inline"),[l,m]=(0,c.useState)(240),[n,o]=k(u),p=(a="self"===g,`.slot {
  width: ${l}px;${a?"":`
  container: slot / ${"size"===g?"size":"inline-size"};`}
}
.card {${a?"\n  container: card / inline-size;":""}
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
}
.card__media {
  flex: 0 0 44px;
}
@container ${a?"card":"slot"} (width >= 200px) {
  .card {
    flex-direction: row;
  }
}`),q=j;return n&&(q="self"===g?"Die Abfrage greift nie. Ein Element sucht seinen Container nur unter seinen Vorfahren.":"size"===g?`Der Container ist ${h(n.height)} px hoch, denn die H\xf6he z\xe4hlt ohne Inhalt. Die Karte ragt in den n\xe4chsten Absatz.`:`Der Platz ist ${h(n.width)} px breit. Die Abfrage ${n.beside?"greift: Text neben dem Bild.":"greift nicht: Text unter dem Bild."}`),(0,b.jsx)(f.k,{title:"Zwei Fallen beim Container",task:"Ab 200px soll der Text neben dem Bild stehen. Welche Einstellung geht schief?",onReset:()=>{i("inline"),m(240)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.K,{label:"Der Container ist",value:g,options:[{value:"inline",label:"Platz"},{value:"size",label:"Platz, size"},{value:"self",label:"die Karte"}],onChange:i}),(0,b.jsx)(d.k,{label:"Breite des Platzes",value:l,min:140,max:260,step:10,unit:"px",onChange:m})]}),result:q,details:[{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:p})}],children:(0,b.jsx)(e.f,{title:"Vorschau: Karte in einem gestrichelten Platz, darunter ein Absatz",html:s,css:`${t}
${p}`,minHeight:184,onRender:o})})},"ContainerUnitsDemo",0,function(){let[a,g]=(0,c.useState)("inline-size"),[l,m]=(0,c.useState)(200),[n,o]=k(v),p=`.slot {
  width: ${l}px;
  height: 90px;
  container-type: ${a};
}
.titel {
  font-size: 20cqi;
}`,q=`:root{overflow:hidden}
body{padding:14px}
.slot{display:grid;place-items:center;max-width:100%;outline:2px dashed #a58bb3;outline-offset:2px;background:#f6f1f8}
.titel{margin:0;line-height:1.1;font-weight:700}
.probe{position:absolute;width:0;height:0;overflow:hidden;visibility:hidden;column-gap:100cqi;row-gap:100cqb;text-indent:100svw}`,r=n&&i(n.cqi,n.w)&&!i(n.cqi,n.svw),s=n&&i(n.cqb,n.h);return(0,b.jsxs)(f.k,{title:"Worauf beziehen sich cqi und cqb?",task:"Ändere die Breite. Nimm dann den Container weg (normal) und ändere sie noch einmal.",onReset:()=>{g("inline-size"),m(200)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.K,{label:"container-type",value:a,options:[{value:"normal",label:"normal"},{value:"inline-size",label:"inline-size"},{value:"size",label:"size"}],onChange:g}),(0,b.jsx)(d.k,{label:"Breite des Platzes",value:l,min:120,max:240,step:10,unit:"px",onChange:m})]}),result:n?r?`Der Titel ist ${h(n.font)} px gro\xdf und folgt dem Platz. ${s?"Mit size kennt cqb auch die Höhe.":"Für die Höhe gibt es keinen Container, also nimmt cqb das Fenster."}`:`Kein Container: Der Titel bleibt bei ${h(n.font)} px, egal wie breit der Platz ist.`:j,details:[{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:p})}],children:[(0,b.jsx)(e.f,{title:"Vorschau: Titel in einem gestrichelten Platz",html:'<div class="slot">\n  <p class="titel">Titel</p>\n  <i class="probe"></i>\n</div>',css:`${q}
${p}`,minHeight:118,onRender:o}),(0,b.jsx)(f.X,{items:[{label:"1cqi, 1 % der Breite",value:n?`${h(n.cqi,2)} px (${r?"Platz":"Fenster"})`:"…"},{label:"1cqb, 1 % der Höhe",value:n?`${h(n.cqb,2)} px (${s?"Platz":"Fenster"})`:"…"}]})]})},"NavSlotDemo",0,function(){let[a,e]=(0,c.useState)("wrap"),[h,i]=(0,c.useState)(520),[l,m]=k(z),n=x[a],o=j;return l&&(o=l.shown?"query"===a?"Ab 420 px passen die Links. Der Menü-Button ist aus.":`Die Links stehen in ${1===l.rows?"einer Zeile":`${l.rows} Zeilen`}. Einen Men\xfc-Button kann ein Umbruch nicht einblenden.`:"Unter 420 px weichen die Links dem Menü-Button. Das Umschalten braucht eine Abfrage."),(0,b.jsx)(f.k,{title:"Umbrechen oder umschalten?",task:"Mach den Platz schmal. Wechsle dann zur Container Query.",onReset:()=>{e("wrap"),i(520)},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(d.k,{label:"Breite des Platzes",value:h,min:200,max:560,step:20,unit:"px",onChange:i}),(0,b.jsx)(d.K,{label:"Die Navigation reagiert mit",value:a,options:[{value:"wrap",label:"flex-wrap"},{value:"query",label:"@container"}],onChange:e})]}),result:o,details:[{label:"Code",content:(0,b.jsx)(f.Y,{lang:"css",code:n})}],children:(0,b.jsx)(g.f,{title:"Vorschau: Navigation in einem gestrichelten Platz",html:w,css:`${y}
.nav-slot{width:${h}px}
${n}`,width:590,minHeight:160,label:"Verkleinert gezeigt",onRender:m})})}])},443523,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(408609);a.s(["f",0,function({title:a,html:e,css:f,width:g,base:h=g,maxHeight:i,crop:j,label:k,minHeight:l=60,onRender:m}){let n=(0,c.useRef)(null),o=(0,c.useRef)(null),p=(0,c.useRef)(null),q=(0,c.useRef)(m);q.current=m;let r=(0,c.useRef)(g);r.current=g;let[s,t]=(0,c.useState)({stage:300,frame:l}),[u,v]=(0,c.useState)(!1),w=Number.isInteger(g)||u?1:2,x=(0,c.useRef)(w);x.current=w;let y=(0,c.useCallback)(()=>{if(!n.current||!o.current)return;let a={stage:n.current.clientWidth,frame:o.current.offsetHeight};t(b=>b.stage===a.stage&&b.frame===a.frame?b:a)},[]);(0,c.useEffect)(()=>{if(!n.current||!o.current)return;let a=new ResizeObserver(y);return a.observe(n.current),a.observe(o.current),()=>a.disconnect()},[y]);let z=(0,c.useCallback)(a=>{p.current=a;let b=a.defaultView;(b?.frameElement?.getBoundingClientRect(),b&&x.current>1&&b.innerWidth>1.5*r.current)?v(!0):q.current?.(a)},[]);(0,c.useEffect)(()=>{let a=window.setTimeout(()=>{y(),p.current&&z(p.current)},60);return()=>window.clearTimeout(a)},[g,w,e,f,y,z]);let A=j?.scale??Math.min(1,s.stage/h);return!j&&i&&(A=Math.min(A,i/Math.max(1,s.frame))),(0,b.jsxs)("div",{ref:n,className:"vpp-stage",children:[k&&(0,b.jsx)("p",{className:"vpp-label",children:k}),(0,b.jsx)("div",{className:"vpp-window",style:j?{height:j.height}:{width:g*A,height:s.frame*A},children:(0,b.jsx)("div",{ref:o,className:"vpp-inner",style:{width:g,zoom:w,transform:A/w==1?void 0:`scale(${A/w})`},children:(0,b.jsx)(d.f,{title:a,html:e,css:f,minHeight:l,onRender:z})})})]})}])},369028,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(946767);function e({children:a,label:f}){let g=(0,c.useRef)(null),[h,i]=(0,c.useState)(!1);return(0,b.jsxs)("div",{ref:g,className:"code-frame",children:[(0,b.jsxs)("div",{className:"code-frame-bar",children:[f&&(0,b.jsx)("p",{className:"code-frame-label",children:f}),(0,b.jsxs)("button",{type:"button",className:"code-copy",onClick:async()=>{let a=g.current?.querySelector("pre"),b=a?.textContent??"";if(a?.querySelector(".twoslash-meta-line")){let c=a.cloneNode(!0);c.querySelectorAll(".twoslash-meta-line").forEach(a=>a.remove()),b=(c.textContent??"").replace(/\n{3,}/g,"\n\n")}try{await navigator.clipboard.writeText(b),i(!0),window.setTimeout(()=>i(!1),1600)}catch{}},children:[(0,b.jsx)(d.f,{name:h?"check":"copy",size:14,strokeWidth:2.2}),h?"Kopiert":"Kopieren",f&&(0,b.jsxs)("span",{className:"sr-only",children:[" (",f,")"]})]}),(0,b.jsx)("span",{className:"sr-only",role:"status",children:h?"Code in die Zwischenablage kopiert":""})]}),a]})}a.s(["CodeFrame",0,e,"MdxPre",0,function(a){return(0,b.jsx)(e,{children:(0,b.jsx)("pre",{...a})})}])},243097,a=>{var b=a.i(271645),c=a.i(195219);a.s(["RememberLesson",0,function(a){let{id:d,href:e,title:f,topicTitle:g}=a;return(0,b.useEffect)(()=>{(0,c.J)({id:d,href:e,title:f,topicTitle:g})},[d,e,f,g]),null}])},922871,a=>{var b=a.i(843476),c=a.i(271645);a.s(["ScrollTable",0,function(a){let d=(0,c.useRef)(null),[e,f]=(0,c.useState)(!1),[g,h]=(0,c.useState)("Tabelle");return(0,c.useEffect)(()=>{let a=d.current;if(!a)return;let b=a=>[...a.querySelectorAll("thead th")].map(a=>a.textContent?.trim()).filter(Boolean).join(", "),c=b(a);if(c){let d=[...document.querySelectorAll(".table-scroll")].filter(a=>b(a)===c),e=d.indexOf(a)+1;h(`Tabelle: ${c}${d.length>1?` (${e} von ${d.length})`:""}`)}let e=()=>f(a.scrollWidth>a.clientWidth+1);e();let g=new ResizeObserver(e);return g.observe(a),a.firstElementChild&&g.observe(a.firstElementChild),()=>g.disconnect()},[]),(0,b.jsx)("div",{ref:d,className:"table-scroll",...e?{tabIndex:0,role:"region","aria-label":`${g} (waagerecht scrollbar)`}:{},children:(0,b.jsx)("table",{...a})})}])},723438,a=>{var b=a.i(843476),c=a.i(271645);let d={1:{name:"Grundlagen",note:"Pflicht: Das musst du verstanden haben."},2:{name:"Vertiefung",note:"Wie es technisch funktioniert."},3:{name:"In der Praxis",note:"So setzt du es in echten Anwendungen ein."},4:{name:"Fortgeschritten",note:"Optional: Expertenwissen und Spezialfälle."}};a.s(["Toc",0,function({items:a}){let e=(0,c.useRef)(null);return(0,c.useEffect)(()=>{let a=[...e.current?.querySelectorAll("[data-toc]")??[]],b=a.map(a=>document.getElementById(a.dataset.toc??"")).filter(a=>!!a);if(!b.length)return;let c=new Map,d=new IntersectionObserver(d=>{d.forEach(a=>c.set(a.target.id,a.isIntersecting));let e=b.find(a=>c.get(a.id));e&&a.forEach(a=>{a.dataset.toc===e.id?a.setAttribute("aria-current","location"):a.removeAttribute("aria-current")})},{rootMargin:"-80px 0px -65% 0px"});return b.forEach(a=>d.observe(a)),()=>d.disconnect()},[a]),(0,b.jsx)("ul",{ref:e,className:"toc flex flex-col text-[14px]",children:a.map((c,e)=>{let f=c.stufe&&c.stufe!==a[e-1]?.stufe?c.stufe:null;return(0,b.jsxs)("li",{children:[f&&(0,b.jsxs)("span",{className:"toc-stufe","data-stufe":f,children:[f," ",d[f].name]}),(0,b.jsx)("a",{href:`#${c.slug}`,"data-toc":c.slug,children:c.text})]},c.slug)})})}],723438)}]);})()