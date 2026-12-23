(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,492909,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(573539),e=a.i(621885),f=a.i(971052),g=a.i(409697);let h={bad:`<div class="top">
  <div class="menu">
    <span class="navlink">Start</span>
    <span class="navlink">Rucks\xe4cke</span>
  </div>
</div>
<div class="content">
  <div class="h1">Neue Produkte</div>
  <div class="h2">Rucksack 28 L</div>
  <div class="price">89,00 €</div>
  <div class="btn">In den Warenkorb</div>
</div>
<div class="foot">
  <span class="navlink">Impressum</span>
</div>`,good:`<header class="top">
  <nav aria-label="Hauptmen\xfc">
    <ul class="menu">
      <li><a class="navlink" href="#start">Start</a></li>
      <li><a class="navlink" href="#r">Rucks\xe4cke</a></li>
    </ul>
  </nav>
</header>
<main class="content" id="start">
  <h1 class="h1">Neue Produkte</h1>
  <h2 class="h2" id="r">Rucksack 28 L</h2>
  <p class="price">89,00 €</p>
  <button type="button" class="btn">In den Warenkorb</button>
</main>
<footer class="foot">
  <a class="navlink" href="#start">Impressum</a>
</footer>`};a.s(["default",0,function(){let[a,i]=(0,c.useState)("bad"),[j,k]=(0,c.useState)("page"),[l,m]=(0,c.useState)(0),[n,o]=(0,c.useState)({bad:[],good:[]});(0,c.useEffect)(()=>o({bad:(0,g.E)(h.bad),good:(0,g.E)(h.good)}),[]);let p=(0,c.useRef)(null),[q,r]=(0,c.useState)([]),s=a=>{i(a),r([])},t=(0,g.Z)(n[a]);return(0,b.jsx)(e.k,{title:"Gleiche Optik, anderer Accessibility Tree",task:"Wechsle die Variante: Die Seite sieht gleich aus. Schau dann in den Baum.",controls:(0,b.jsx)(d.f,{value:a,onChange:s,name:"sh-soup"}),onReset:()=>{s("bad"),k("page"),m(a=>a+1)},result:(0,b.jsxs)(b.Fragment,{children:[t.landmarks," Landmarks, ",t.headings," Überschriften, ",t.links," Links, ",t.buttons," Schalter."," ",(0,b.jsx)("strong",{children:"bad"===a?"Nur loser Text.":"Ganz ohne role."})]}),details:[{label:"HTML der Mini-Seite",content:(0,b.jsx)(e.Y,{code:h[a],lang:"html"})}],children:(0,b.jsx)(e.Q,{label:"Ansicht",value:j,onChange:k,views:[{id:"page",label:"Seite",content:(0,b.jsxs)("div",{className:"sh-stack",children:[(0,b.jsx)("div",{"data-a11y-demo":a,children:(0,b.jsx)(g.D,{ref:p,body:h[a],title:`Mini-Seite Bergladen, Variante ${"bad"===a?"Div-Suppe":"semantisch"}`,height:196},`${a}-${l}`)}),(0,b.jsxs)("div",{className:"mgb-inspect",children:[(0,b.jsx)("div",{className:"mgb-keys",role:"group","aria-label":"Taste für die Demo",children:(0,b.jsx)("button",{type:"button",className:"mgb-key",onMouseDown:a=>a.preventDefault(),onClick:()=>{let a=p.current?.contentDocument;if(!a?.body)return;let b=(0,d.U)(a.body),c=a.querySelector("[data-kb-focus]"),e=b[b.indexOf(c)+1]??b[0];(c?.removeAttribute("data-kb-focus"),e)?(e.setAttribute("data-kb-focus",""),e.focus({preventScroll:!0}),r([{id:b.indexOf(e)+1,text:(0,f.u)(e)}])):r([{id:0,text:"Tab erreicht nichts.",plain:!0}])},children:"Tab"})}),(0,b.jsx)(d.a,{lines:q,rows:1,empty:"Drück Tab."})]})]})},{id:"tree",label:"Accessibility Tree, vereinfacht",content:(0,b.jsx)("div",{className:"mgb-box sh-tree",children:(0,b.jsx)(g.h,{nodes:n[a]})})}]})})}])},860395,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(573539),e=a.i(621885),f=a.i(409697);let g={bad:`
<div class="top">
  <div class="menu"><span class="navlink">Rezepte</span><span class="navlink">\xdcber uns</span></div>
</div>
<div class="content">
  <h1 class="h1">Rezepte</h1>
  <h4 class="h2">Pasta mit Tomaten</h4>
  <p><b class="h3">Zutaten</b></p>
  <div class="items"><div>400 g Nudeln</div><div>6 Tomaten</div></div>
  <p><b class="h3">Zubereitung</b></p>
  <div class="steps"><div>1. Nudeln kochen.</div><div>2. Tomaten schmoren.</div></div>
</div>
<div class="foot"><div>\xa9 2026 Kochbuch</div></div>`,good:`
<header class="top">
  <nav aria-label="Hauptmen\xfc">
    <ul class="menu"><li><a class="navlink" href="#rezepte">Rezepte</a></li><li><a class="navlink" href="#ueber">\xdcber uns</a></li></ul>
  </nav>
</header>
<main class="content" id="rezepte">
  <h1 class="h1">Rezepte</h1>
  <h2 class="h2">Pasta mit Tomaten</h2>
  <h3 class="h3">Zutaten</h3>
  <ul class="items"><li>400 g Nudeln</li><li>6 Tomaten</li></ul>
  <h3 class="h3">Zubereitung</h3>
  <ol class="steps"><li>Nudeln kochen.</li><li>Tomaten schmoren.</li></ol>
</main>
<footer class="foot" id="ueber"><p>\xa9 2026 Kochbuch</p></footer>`},h={bad:{headings:"Nach Ebene 1 kommt gleich Ebene 4. „Zutaten“ und „Zubereitung“ fehlen: Sie sind nur fetter Text.",landmarks:"Alles steckt in div-Elementen. Springen nach Bereichen geht nicht."},good:{headings:"Wie ein Inhaltsverzeichnis: Keine Ebene wird übersprungen.",landmarks:"Du springst direkt zum Menü, zum Hauptbereich oder zum Fußbereich."}},i={bad:{headings:[],landmarks:[]},good:{headings:[],landmarks:[]}};a.s(["default",0,function(){let a=(0,c.useRef)(null),[j,k]=(0,c.useState)("bad"),[l,m]=(0,c.useState)("headings"),[n,o]=(0,c.useState)(null),[p,q]=(0,c.useState)(0),[r,s]=(0,c.useState)(null);(0,c.useEffect)(()=>s({bad:(0,f.V)(g.bad),good:(0,f.V)(g.good)}),[]);let t=(b,c)=>{k(b),m(c),o(null),a.current?.contentDocument?.querySelectorAll(".is-jump").forEach(a=>a.classList.remove("is-jump"))},u=c=>{let d=(r??i)[j][c];return(0,b.jsx)("div",{className:"mgb-box sh-list",children:d.length>0?(0,b.jsx)("ul",{children:d.map(c=>(0,b.jsx)("li",{style:c.level?{paddingLeft:(c.level-1)*12}:void 0,children:(0,b.jsxs)("button",{type:"button",className:"sh-list-btn","aria-current":n===c.index?"true":void 0,onClick:()=>(b=>{o(b.index);let c=a.current?.contentDocument,d=c?.body.querySelectorAll("*")[b.index];if(!c||!d)return;c.querySelectorAll(".is-jump").forEach(a=>a.classList.remove("is-jump")),d.classList.add("is-jump");let e=c.scrollingElement??c.documentElement,f=window.matchMedia("(prefers-reduced-motion: reduce)").matches;e.scrollTo({top:Math.max(0,d.getBoundingClientRect().top+e.scrollTop-12),behavior:f?"auto":"smooth"})})(c),children:[(0,b.jsx)("span",{className:"sh-list-tag",children:c.level?`H${c.level}`:(0,f.M)(c.role)}),(0,b.jsx)("span",{children:c.name})]})},c.index))}):(0,b.jsx)("p",{className:"sh-list-empty",children:r?"Keine Einträge gefunden.":"Liste wird erstellt …"})})},v=(a,b)=>`${b} (${(r??i)[j][a].length})`;return(0,b.jsxs)(e.k,{title:"Springen per Überschrift und Landmark",task:"Tippe auf einen Eintrag der Liste: Die Seite springt dorthin. Was fehlt bei „Schlecht“?",controls:(0,b.jsx)(d.f,{value:j,onChange:a=>t(a,l),name:"sh-jump"}),result:h[j][l],onReset:()=>{t("bad","headings"),q(a=>a+1)},children:[(0,b.jsx)("div",{"data-a11y-demo":j,children:(0,b.jsx)(f.D,{ref:a,body:g[j],title:`Mini-Seite Kochbuch, Variante ${"bad"===j?"schlecht":"gut"}`,height:132},`${j}-${p}`)}),(0,b.jsx)(e.Q,{label:"Liste im Screenreader",value:l,onChange:a=>t(j,a),views:[{id:"headings",label:v("headings","Überschriften"),content:u("headings")},{id:"landmarks",label:v("landmarks","Landmarks"),content:u("landmarks")}]})]})}])},409697,a=>{var b=a.i(843476),c=a.i(271645),d=a.i(971052);let e=`
*{box-sizing:border-box;margin:0;padding:0}
html{font:15px/1.4 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#1e1226;background:#fff;color-scheme:light}
body{padding:10px 12px}
ul,ol{list-style:none}
button{font:inherit;border:0;cursor:pointer}
:focus-visible,[data-kb-focus]{outline:2.5px solid #d6186f;outline-offset:2px;border-radius:4px}
.top{padding:5px 10px;border-radius:8px;background:#fff1f5}
.menu{display:flex;gap:4px 16px}
.navlink{color:#b8105c;text-decoration:underline;text-underline-offset:2px;cursor:pointer}
.content{margin-top:6px}
.h1{font-size:19px;font-weight:800;line-height:1.25}
.h2{margin-top:2px;font-size:16px;font-weight:800;line-height:1.3}
.h3{display:block;margin-top:6px;font-size:14px;font-weight:700}
.price{margin-bottom:4px}
.btn{display:inline-flex;align-items:center;min-height:36px;padding:0 14px;border-radius:999px;background:#d6186f;color:#fff;font-weight:700;font-size:14px;line-height:1.4;user-select:none}
.foot{margin-top:7px;padding-top:5px;border-top:1px solid rgba(30,18,38,.12);font-size:13px;color:#5b4a63}
.steps>*,.items>*{font-size:14px}
ol.steps{list-style:decimal inside}
.items>*::before{content:"\xb7 ";font-weight:700}
.is-jump{outline:3px solid #6b2a8c;outline-offset:1px;border-radius:6px;background:#fff1f5}
@media (prefers-reduced-motion:no-preference){.is-jump{transition:background-color .3s ease}}
`;function f(a){return`<!doctype html><html lang="de"><head><meta charset="utf-8"><title>Mini-Seite</title><style>${e}</style></head><body>${a}</body></html>`}function g(a){return new DOMParser().parseFromString(f(a),"text/html").body}let h=(0,c.forwardRef)(function({body:a,title:c,height:d=330},e){return(0,b.jsx)("iframe",{ref:e,className:"sh-frame",title:c,srcDoc:f(a),sandbox:"allow-same-origin",style:{height:d}})});function i({node:a}){let c=1===a.children.length?a.children[0]:void 0;if(c&&("listitem"===a.role||"paragraph"===a.role))return(0,b.jsx)(i,{node:c});let e="text"===a.role,f=(0,d.f)(a.role);return(0,b.jsxs)("li",{children:[(0,b.jsxs)("span",{className:`gb-tree-row ${e?"is-text":""} ${a.missingName?"is-missing":""}`,children:[!e&&(0,b.jsx)("span",{className:`gb-tree-role ${f?"sh-tree-landmark":""}`,children:"heading"===a.role?`\xdcberschrift ${a.level??""}`:(0,d.x)(a.role)}),(0,b.jsx)("span",{className:"gb-tree-name",children:a.name?`„${a.name}“`:a.missingName?"kein Name!":""})]}),a.children.length>0&&(0,b.jsx)("ul",{children:a.children.map((a,c)=>(0,b.jsx)(i,{node:a},c))})]})}a.s(["D",0,h,"E",0,function(a){return(0,d.G)(g(a))},"M",0,a=>(0,d.x)(a),"V",0,function(a){let b=g(a),c=[...b.querySelectorAll("*")],e=[],f=[];return c.forEach((a,c)=>{let g=(0,d.s)(a);if("heading"===g){let b=Number(/^h([1-6])$/i.exec(a.tagName)?.[1]??a.getAttribute("aria-level")??2);e.push({kind:"heading",role:g,level:b,name:a.textContent?.replace(/\s+/g," ").trim()??"",index:c})}else if((0,d.f)(g)){let d=a.getAttribute("aria-label")??(a.getAttribute("aria-labelledby")?b.ownerDocument.getElementById(a.getAttribute("aria-labelledby"))?.textContent:"")??"";f.push({kind:"landmark",role:g,name:d.trim(),index:c})}}),{headings:e,landmarks:f}},"Z",0,function(a){let b={landmarks:0,headings:0,buttons:0,links:0},c=a=>a.forEach(a=>{(0,d.f)(a.role)&&b.landmarks++,"heading"===a.role&&b.headings++,"button"===a.role&&b.buttons++,"link"===a.role&&b.links++,c(a.children)});return c(a),b},"h",0,function({nodes:a}){return(0,b.jsx)("ul",{className:"gb-tree",children:a.map((a,c)=>(0,b.jsx)(i,{node:a},c))})}])}]);})()