(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,349126,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(590442),f=a.i(230130),g=a.i(408609),h=a.i(808709);let i=a=>Math.round(10*a)/10,j=a=>`${i(a)}px`,k={"rgb(198, 40, 40)":"rot","rgb(29, 95, 184)":"blau","rgb(23, 112, 63)":"grün","rgb(194, 19, 102)":"magenta","rgb(0, 0, 0)":"schwarz","rgb(30, 18, 38)":"Textfarbe der Vorschau"},l=a=>k[a]??a;function m(a,b){return c=>{let d=c.querySelector(a);if(!d)return null;let e=c.defaultView.getComputedStyle(d).color,f=k[e];return{result:"rot"===f||"blau"===f||"grün"===f?f:"andere",values:[{label:`color von ${b}`,value:e,hint:`getComputedStyle: ${l(e)}`}]}}}let n=[{value:"rot",label:"Rot"},{value:"blau",label:"Blau"},{value:"andere",label:"Keine der beiden Farben"}],o=[{id:"is",title:"Spezifität mit :is()",step:"2 Kaskade",html:`<nav class="menu">
  <a class="link">Start</a>
</nav>`,css:`:is(#nav, .menu) a {
  color: #c62828; /* rot */
}
.menu a.link {
  color: #1d5fb8; /* blau */
}`,question:"Welche Farbe hat der Link? Ein Element mit der id „nav“ gibt es nicht.",kind:"choice",options:n,answer:"rot",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:":is()"})," zählt wie sein spezifischstes Argument, auch wenn dieses Argument nichts trifft. ",(0,b.jsx)("code",{children:":is(#nav, .menu) a"})," hat deshalb (1, 0, 1), obwohl es kein ",(0,b.jsx)("code",{children:"#nav"})," gibt. ",(0,b.jsx)("code",{children:".menu a.link"})," hat nur (0, 2, 1). Die ID-Spalte entscheidet, die spätere Regel verliert."]}),lesson:{href:"/css/is-where-not/",title:":is(), :where() und :not()"},measure:m(".link",".link")},{id:"where",title:"Spezifität mit :where()",step:"2 Kaskade",html:`<article class="card">
  <h2 class="title">Titel</h2>
</article>`,css:`h2:first-child {
  color: #1d5fb8; /* blau */
}
.card :where(h2.title) {
  color: #c62828; /* rot */
}`,question:"Welche Farbe hat die Überschrift?",kind:"choice",options:n,answer:"blau",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:":where()"})," zählt nie. Von ",(0,b.jsx)("code",{children:".card :where(h2.title)"})," bleibt nur ",(0,b.jsx)("code",{children:".card"}),": (0, 1, 0)."," ",(0,b.jsx)("code",{children:"h2:first-child"})," hat (0, 1, 1), denn eine Pseudoklasse zählt wie eine Klasse. Die Spezifität entscheidet, bevor die Reihenfolge gefragt wird. Dass die rote Regel später steht, hilft ihr nicht."]}),lesson:{href:"/css/is-where-not/",title:":is(), :where() und :not()"},measure:m(".title","h2")},{id:"customprop",title:"Custom Property in einer Custom Property",step:"4 Computed Value",html:`<div class="card">
  <p>Text</p>
</div>`,css:`:root {
  --brand: #c62828; /* rot */
  --text: var(--brand);
}
.card {
  --brand: #1d5fb8; /* blau */
}
.card p {
  color: var(--text);
}`,question:"Welche Farbe hat der Text?",kind:"choice",options:n,answer:"rot",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"var()"})," in einer Custom Property wird dort eingesetzt, wo sie deklariert ist. ",(0,b.jsx)("code",{children:"--text"})," ist an"," ",(0,b.jsx)("code",{children:":root"})," schon ",(0,b.jsx)("code",{children:"#c62828"}),". Vererbt wird dieses Ergebnis, nicht der Ausdruck ",(0,b.jsx)("code",{children:"var(--brand)"}),". Dass"," ",(0,b.jsx)("code",{children:".card"})," ",(0,b.jsx)("code",{children:"--brand"})," neu setzt, ändert ",(0,b.jsx)("code",{children:"--text"})," nicht. Für Blau müsste ",(0,b.jsx)("code",{children:".card"})," auch"," ",(0,b.jsx)("code",{children:"--text: var(--brand)"})," neu deklarieren."]}),lesson:{href:"/css/custom-properties/",title:"Custom Properties"},measure:m(".card p","p")},{id:"keywords",title:"inherit, initial und unset",step:"3 Vererbung",html:`<p class="note">
  <span class="a">inherit</span>
  <span class="b">initial</span>
  <span class="c">unset</span>
</p>`,css:`.note {
  color: #c21366; /* magenta */
}
.a { color: inherit; }
.b { color: initial; }
.c { color: unset; }`,question:"Welche der drei Wörter sind magenta?",kind:"choice",options:[{value:"a",label:"Nur inherit"},{value:"ac",label:"inherit und unset"},{value:"abc",label:"Alle drei"},{value:"none",label:"Keins"}],answer:"ac",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"inherit"})," holt den computed value der Eltern. ",(0,b.jsx)("code",{children:"unset"})," wirkt bei vererbten Eigenschaften wie"," ",(0,b.jsx)("code",{children:"inherit"}),", und ",(0,b.jsx)("code",{children:"color"})," wird vererbt. ",(0,b.jsx)("code",{children:"initial"})," setzt den Anfangswert aus der Spezifikation. Für"," ",(0,b.jsx)("code",{children:"color"})," ist das laut MDN ",(0,b.jsx)("code",{children:"canvastext"}),", bei hellem Farbschema meist Schwarz, und nicht die Farbe der Eltern."]}),lesson:{href:"/css/vererbung/",title:"Vererbung, inherit, initial, unset und revert"},measure:a=>{let b=[".a",".b",".c"].map(b=>a.querySelector(b));if(b.some(a=>!a))return null;let c=b.map(b=>a.defaultView.getComputedStyle(b).color),d=c.map(a=>"rgb(194, 19, 102)"===a),e=["a","b","c"].filter((a,b)=>d[b]).join("")||"none";return{result:["a","ac","abc","none"].includes(e)?e:null,values:["inherit","initial","unset"].map((a,b)=>({label:`color: ${a}`,value:c[b],hint:l(c[b])}))}}},{id:"em",title:"em in verschachtelten Karten",step:"4 Computed Value",html:`<div class="card">
  <div class="card inner">Innen</div>
</div>`,css:`/* Schriftgr\xf6\xdfe von html und body: 16px */
.card {
  font-size: 1.25em;
  padding: 1em;
}`,question:"Wie groß ist padding-left der inneren Karte (in px)?",kind:"number",answer:25,why:(0,b.jsxs)(b.Fragment,{children:["In ",(0,b.jsx)("code",{children:"font-size"})," bezieht sich ",(0,b.jsx)("code",{children:"em"})," auf die Schrift der Eltern, in allen anderen Eigenschaften auf die eigene. Äußere Karte: 1,25 × 16 = 20px Schrift. Innere Karte: 1,25 × 20 = 25px Schrift, und ",(0,b.jsx)("code",{children:"padding: 1em"})," sind damit 25px. Das Aufschaukeln über die Ebenen heißt Compounding."]}),lesson:{href:"/css/einheiten/",title:"CSS-Einheiten"},measure:a=>{let b=a.querySelector(".card"),c=a.querySelector(".inner");if(!b||!c)return null;let d=a.defaultView.getComputedStyle(b),e=a.defaultView.getComputedStyle(c);return{result:i(parseFloat(e.paddingLeft)),values:[{label:"font-size außen",value:d.fontSize,hint:"getComputedStyle"},{label:"font-size innen",value:e.fontSize,hint:"getComputedStyle"},{label:"padding-left innen",value:e.paddingLeft,hint:"getComputedStyle"}]}}},{id:"box",title:"Breite mit Padding und Border",step:"5 Box Model",html:`<div class="outer">
  <div class="box">Box</div>
</div>`,css:`/* kein box-sizing-Reset */
.outer {
  width: 240px;
}
.box {
  width: 50%;
  padding: 0 20px;
  border: 5px solid #5b4a63;
}`,question:"Wie breit ist .box auf dem Bildschirm, mit Border (in px)?",kind:"number",answer:170,why:(0,b.jsxs)(b.Fragment,{children:["Ohne Reset gilt ",(0,b.jsx)("code",{children:"box-sizing: content-box"}),". ",(0,b.jsx)("code",{children:"width: 50%"})," bezieht sich auf die Breite des Containing Blocks: 50 % von 240px sind 120px für den Inhalt. Dazu kommen 2 × 20px Padding und 2 × 5px Border, zusammen 170px. Mit ",(0,b.jsx)("code",{children:"border-box"})," ","wären es 120px."]}),lesson:{href:"/css/box-model/",title:"Box Model und box-sizing"},measure:a=>{let b=a.querySelector(".box");if(!b)return null;let c=b.getBoundingClientRect(),d=a.defaultView.getComputedStyle(b);return{result:i(c.width),values:[{label:"Breite mit Border",value:j(c.width),hint:"getBoundingClientRect().width"},{label:"width",value:d.width,hint:"getComputedStyle, nur der Inhalt"},{label:"box-sizing",value:d.boxSizing,hint:"getComputedStyle"}]}}},{id:"margin",title:"Margins über zwei Ebenen",step:"6 Formatting Context",html:`<div class="a">A</div>
<div class="wrap">
  <div class="b">B</div>
</div>`,css:`.a {
  margin-bottom: 20px;
  background: #f3e5f5;
}
.wrap {
  margin-top: 10px;
}
.b {
  margin-top: 30px;
  background: #f3e5f5;
}`,question:"Wie groß ist der Abstand zwischen der Unterkante von A und der Oberkante von B (in px)?",kind:"number",answer:30,why:(0,b.jsxs)(b.Fragment,{children:["Drei Margins grenzen aneinander: die untere von A, die obere von ",(0,b.jsx)("code",{children:".wrap"})," und die obere ihres ersten Kindes B. Zwischen"," ",(0,b.jsx)("code",{children:".wrap"})," und B liegt kein Padding, keine Border und keine Textzeile. Bei nur positiven Margins gewinnt die größte: max(20, 10, 30) = 30px, nicht 60px."]}),lesson:{href:"/css/margin-collapsing/",title:"Margin Collapsing"},measure:a=>{let b=a.querySelector(".a"),c=a.querySelector(".b"),d=a.querySelector(".wrap");if(!b||!c||!d)return null;let e=c.getBoundingClientRect().top-b.getBoundingClientRect().bottom,f=d.getBoundingClientRect().top-b.getBoundingClientRect().bottom;return{result:i(e),values:[{label:"Abstand A bis B",value:j(e),hint:"getBoundingClientRect: B.top − A.bottom"},{label:"Abstand A bis .wrap",value:j(f),hint:".wrap beginnt erst dort, wo B beginnt"}]}}},{id:"percent",title:"Prozenthöhe unter min-height",step:"6 Formatting Context",html:`<div class="panel">
  <div class="fill"></div>
</div>`,css:`.panel {
  min-height: 120px;
  background: #f3e5f5;
}
.fill {
  height: 100%;
  background: #c21366;
}`,question:"Wie hoch ist .fill (in px)?",kind:"number",answer:0,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"min-height"})," legt die Höhe von ",(0,b.jsx)("code",{children:".panel"})," nicht fest, sie bleibt ",(0,b.jsx)("code",{children:"auto"}),". Ist die Höhe des Containing Blocks nicht definit, wird ",(0,b.jsx)("code",{children:"height: 100%"})," wie ",(0,b.jsx)("code",{children:"auto"})," behandelt. ",(0,b.jsx)("code",{children:".fill"})," ist leer, also 0px hoch, obwohl ",(0,b.jsx)("code",{children:".panel"})," 120px hoch ist."]}),lesson:{href:"/css/intrinsische-groessen/",title:"Intrinsische Größen"},measure:a=>{let b=a.querySelector(".fill"),c=a.querySelector(".panel");if(!b||!c)return null;let d=b.getBoundingClientRect().height;return{result:i(d),values:[{label:"Höhe .fill",value:j(d),hint:"getBoundingClientRect().height"},{label:"Höhe .panel",value:j(c.getBoundingClientRect().height),hint:"getBoundingClientRect().height"}]}}},{id:"flex",title:"flex: 1 und breiter Inhalt",step:"6 Formatting Context",html:`<div class="row">
  <aside class="side">Men\xfc</aside>
  <main class="main">
    <div class="wide"></div>
  </main>
</div>`,css:`.row {
  display: flex;
  width: 240px;
  outline: 2px dashed #5b4a63;
}
.side {
  flex: 0 0 80px;
}
.main {
  flex: 1;
  background: #f3e5f5;
}
/* steht f\xfcr eine lange URL, Tabelle oder ein Bild */
.wide {
  width: 200px;
  height: 24px;
  background: #c21366;
}`,question:"Wie breit ist .main (in px)?",kind:"number",answer:200,why:(0,b.jsxs)(b.Fragment,{children:["Rein rechnerisch bekäme ",(0,b.jsx)("code",{children:".main"})," 240 − 80 = 160px. Flex-Items haben aber ",(0,b.jsx)("code",{children:"min-width: auto"}),", also eine automatische Mindestgröße aus dem Inhalt. Der 200px breite Block hebt sie auf 200px, und ",(0,b.jsx)("code",{children:"flex-shrink"})," drückt das Item nicht darunter. Die Zeile läuft 40px über. Abhilfe: ",(0,b.jsx)("code",{children:"min-width: 0"})," an ",(0,b.jsx)("code",{children:".main"}),"."]}),lesson:{href:"/css/flex-min-width/",title:"Automatische Mindestgröße und min-width: 0"},measure:a=>{let b=a.querySelector(".main"),c=a.querySelector(".row");if(!b||!c)return null;let d=b.getBoundingClientRect().width;return{result:i(d),values:[{label:"Breite .main",value:j(d),hint:"getBoundingClientRect().width"},{label:"min-width",value:a.defaultView.getComputedStyle(b).minWidth,hint:"getComputedStyle zeigt auto, nicht die benutzte Mindestgröße"},{label:"Überlauf der Zeile",value:j(c.scrollWidth-c.clientWidth),hint:"scrollWidth − clientWidth"}]}}},{id:"grid",title:"1fr und breiter Inhalt",step:"6 Formatting Context",html:`<div class="grid">
  <div>A</div>
  <div><div class="wide"></div></div>
  <div>C</div>
</div>`,css:`.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  width: 240px;
}
.grid > * {
  background: #f3e5f5;
  outline: 1px solid #5b4a63;
}
.wide {
  width: 120px;
  height: 24px;
  background: #c21366;
}`,question:"Wie breit ist die erste Spalte (in px)?",kind:"number",answer:60,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"1fr"})," heißt ",(0,b.jsx)("code",{children:"minmax(auto, 1fr)"}),". Das ",(0,b.jsx)("code",{children:"auto"}),"-Minimum der mittleren Spalte ist der 120px breite Block. 240 ÷ 3 = 80px wäre zu wenig, die Spalte behält 120px. Der Rest von 120px verteilt sich auf die beiden anderen Spalten: je 60px. Gleich breite Spalten gibt es mit ",(0,b.jsx)("code",{children:"repeat(3, minmax(0, 1fr))"}),"."]}),lesson:{href:"/css/grid-fr-minmax/",title:"fr, minmax() und repeat()"},measure:a=>{let b=a.querySelector(".grid"),c=b?.firstElementChild;if(!b||!c)return null;let d=c.getBoundingClientRect().width;return{result:i(d),values:[{label:"Breite 1. Spalte",value:j(d),hint:"getBoundingClientRect().width"},{label:"grid-template-columns",value:a.defaultView.getComputedStyle(b).gridTemplateColumns,hint:"getComputedStyle: aufgelöste Spuren"}]}}},{id:"sticky",title:"sticky unter overflow-x: hidden",step:"7 Positionierung",html:`<div class="scroller">
  <div class="layout">
    <h3 class="head">\xdcberschrift</h3>
    <p class="body">Langer Inhalt …</p>
  </div>
</div>`,css:`.scroller {
  height: 120px;
  overflow-y: auto;
  outline: 2px dashed #5b4a63;
}
.layout {
  overflow-x: hidden;
}
.head {
  position: sticky;
  top: 0;
  margin: 0;
  background: #c21366;
  color: #fff;
}
.body {
  height: 400px;
  margin: 0;
}`,question:"Der Playground scrollt .scroller um 80px nach unten. Wo steht die Überschrift danach?",kind:"choice",options:[{value:"sticks",label:"Sie klebt oben an .scroller."},{value:"gone",label:"Sie ist 80px nach oben weggescrollt."}],answer:"gone",why:(0,b.jsxs)(b.Fragment,{children:["Sobald eine Achse nicht ",(0,b.jsx)("code",{children:"visible"})," oder ",(0,b.jsx)("code",{children:"clip"})," ist, wird ",(0,b.jsx)("code",{children:"visible"})," auf der anderen Achse zu"," ",(0,b.jsx)("code",{children:"auto"}),". ",(0,b.jsx)("code",{children:".layout"})," ist damit ein Scroll-Container. Ein Sticky-Element bezieht sich auf den nächsten Scroll-Container, auch wenn der nie scrollt. ",(0,b.jsx)("code",{children:".layout"})," scrollt nicht, also wandert die Überschrift mit dem Inhalt aus dem Bild. Mit ",(0,b.jsx)("code",{children:"overflow-x: clip"})," würde sie kleben."]}),lesson:{href:"/css/sticky/",title:"position: sticky"},minHeight:150,measure:a=>{let b=a.querySelector(".scroller"),c=a.querySelector(".head"),d=a.querySelector(".layout");if(!b||!c||!d)return null;b.scrollTop=80;let e=c.getBoundingClientRect().top-b.getBoundingClientRect().top;return{result:1.5>Math.abs(e)?"sticks":e<-40?"gone":null,values:[{label:"Überschrift relativ zu .scroller",value:j(e),hint:"getBoundingClientRect, nach scrollTop = 80"},{label:"scrollTop von .scroller",value:j(b.scrollTop),hint:"tatsächlich gescrollt"},{label:"overflow-y von .layout",value:a.defaultView.getComputedStyle(d).overflowY,hint:"getComputedStyle: visible wurde zu auto"}]}}},{id:"fixed",title:"position: fixed in einem transform",step:"7 Positionierung",html:`<div class="card">
  Karte
  <div class="badge">Neu</div>
</div>`,css:`.card {
  margin-top: 40px;
  height: 80px;
  transform: translateX(0);
  background: #f3e5f5;
}
.badge {
  position: fixed;
  top: 0;
  right: 0;
  background: #c21366;
  color: #fff;
}`,question:"Wo sitzt das Badge?",kind:"choice",options:[{value:"viewport",label:"Oben rechts im Viewport (hier: im iframe)"},{value:"card",label:"Oben rechts in .card"}],answer:"card",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"fixed"})," richtet sich normalerweise am Viewport aus. Hat ein Vorfahre ",(0,b.jsx)("code",{children:"transform"}),", ",(0,b.jsx)("code",{children:"filter"})," und einige andere Eigenschaften ungleich ",(0,b.jsx)("code",{children:"none"}),", wird seine Padding Box zum Containing Block. ",(0,b.jsx)("code",{children:"translateX(0)"})," ","verschiebt nichts, zählt aber trotzdem. Das Badge sitzt oben rechts in der Karte und scrollt mit ihr."]}),lesson:{href:"/css/position/",title:"position und der Containing Block"},measure:a=>{let b=a.querySelector(".card"),c=a.querySelector(".badge");if(!b||!c)return null;let d=b.getBoundingClientRect(),e=c.getBoundingClientRect();return{result:1>Math.abs(e.top-d.top)&&1>Math.abs(e.right-d.right)?"card":1>Math.abs(e.top)?"viewport":null,values:[{label:"Oberkante Badge",value:j(e.top),hint:"getBoundingClientRect, vom iframe-Viewport aus"},{label:"Oberkante .card",value:j(d.top),hint:"getBoundingClientRect"},{label:"transform von .card",value:a.defaultView.getComputedStyle(b).transform,hint:"getComputedStyle: nicht none"}]}}},{id:"zindex",title:"z-index: 9999 im Sticky-Header",step:"8 Stacking",html:`<header class="header">
  <div class="dropdown">Men\xfc</div>
</header>
<div class="card">Karte</div>`,css:`.header {
  position: sticky;
  top: 0;
  height: 40px;
  background: #f3e5f5;
}
.dropdown {
  position: absolute;
  top: 30px;
  left: 20px;
  width: 140px;
  height: 80px;
  z-index: 9999;
  background: #c21366;
  color: #fff;
}
.card {
  position: relative;
  z-index: 1;
  height: 80px;
  background: #1d5fb8;
  color: #fff;
}`,question:"Dropdown und Karte überlappen sich. Was liegt im überlappenden Bereich oben?",kind:"choice",options:[{value:"dropdown",label:"Das Dropdown (z-index: 9999)"},{value:"card",label:"Die Karte (z-index: 1)"}],answer:"card",why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"position: sticky"})," erzeugt immer einen Stacking Context. ",(0,b.jsx)("code",{children:"z-index: 9999"})," zählt nur innerhalb von"," ",(0,b.jsx)("code",{children:".header"}),". Im Wurzel-Kontext stehen sich ",(0,b.jsx)("code",{children:".header"})," (Level 0, kein ",(0,b.jsx)("code",{children:"z-index"}),") und ",(0,b.jsx)("code",{children:".card"})," ","(",(0,b.jsx)("code",{children:"z-index: 1"}),") gegenüber. Die Karte liegt über dem ganzen Header, also auch über seinem Dropdown."]}),lesson:{href:"/css/stacking-context/",title:"z-index und Stacking Contexts"},minHeight:150,measure:a=>{let b=a.querySelector(".dropdown"),c=a.querySelector(".card");if(!b||!c)return null;let d=b.getBoundingClientRect(),e=c.getBoundingClientRect(),f=Math.max(d.left,e.left),g=Math.min(d.right,e.right),h=Math.max(d.top,e.top),i=Math.min(d.bottom,e.bottom);if(g<=f||i<=h)return{result:null,values:[{label:"Überlappung",value:"keine",hint:"getBoundingClientRect"}]};let j=(f+g)/2,k=(h+i)/2,l=a.elementFromPoint(j,k);return{result:l?.closest(".card")?"card":l?.closest(".dropdown")?"dropdown":null,values:[{label:"Testpunkt",value:`${Math.round(j)}, ${Math.round(k)}`,hint:"Mitte der Überlappung, im iframe"},{label:"Oberstes Element dort",value:l?`${l.localName}${l.className?"."+String(l.className).split(" ").join("."):""}`:"keins",hint:"document.elementFromPoint"},{label:"z-index des Dropdowns",value:a.defaultView.getComputedStyle(b).zIndex,hint:"getComputedStyle"}]}}},{id:"layer",title:"@layer und !important",step:"2 Kaskade",html:`<div id="app">
  <button class="btn">Speichern</button>
</div>`,css:`@layer base, theme;

@layer theme {
  .btn { color: #1d5fb8 !important; } /* blau */
}
@layer base {
  .btn { color: #17703f !important; } /* gr\xfcn */
}
#app .btn { color: #c62828 !important; } /* rot, ohne Layer */`,question:"Welche Farbe hat die Schrift des Buttons?",kind:"choice",options:[{value:"rot",label:"Rot (ohne Layer, mit ID)"},{value:"blau",label:"Blau (Layer theme)"},{value:"grün",label:"Grün (Layer base)"}],answer:"grün",why:(0,b.jsxs)(b.Fragment,{children:["Alle drei Deklarationen sind wichtig. Bei ",(0,b.jsx)("code",{children:"!important"})," dreht sich die Layer-Reihenfolge um: Der zuerst deklarierte Layer gewinnt, CSS ohne Layer verliert gegen alle Layer. ",(0,b.jsx)("code",{children:"@layer base, theme;"})," macht ",(0,b.jsx)("code",{children:"base"})," zum ersten Layer, auch wenn sein Block weiter unten steht. Die ID in ",(0,b.jsx)("code",{children:"#app .btn"})," zählt nicht, denn die Spezifität kommt erst nach den Layern."]}),lesson:{href:"/css/cascade-layers/",title:"Cascade Layers"},measure:m(".btn","button")}],p=["is","where","layer","keywords","customprop","em","box","margin","percent","flex","grid","sticky","fixed","zindex"].map(a=>o.find(b=>b.id===a));function q(a,b){return null===b?"nicht zuzuordnen":"number"===a.kind?`${String(b).replace(".",",")}px`:a.options?.find(a=>a.value===b)?.label.replace(/\.$/,"")??String(b)}let r={taskId:p[0].id,choice:"",numText:"",measured:!1};a.s(["PredictionTaskList",0,function(){return(0,b.jsx)("ol",{className:"vh-list",children:p.map((a,d)=>(0,b.jsxs)("li",{className:"vh-task card",children:[(0,b.jsxs)("h3",{className:"vh-task-title",children:[(0,b.jsxs)("span",{className:"vh-num",children:[d+1,"."]})," ",a.title]}),(0,b.jsxs)("p",{className:"vh-step",children:["Schritt ",a.step]}),(0,b.jsx)(e.f,{code:a.css,lang:"css",label:"CSS"}),(0,b.jsx)(e.f,{code:a.html,lang:"html",label:"HTML"}),(0,b.jsxs)("p",{className:"vh-question",children:[(0,b.jsx)("strong",{children:"Frage:"})," ",a.question]}),(0,b.jsxs)("details",{className:"reveal",children:[(0,b.jsxs)("summary",{children:[(0,b.jsx)("span",{className:"reveal-open",children:"Antwort aufdecken"}),(0,b.jsx)("span",{className:"reveal-close",children:"Antwort verbergen"})]}),(0,b.jsxs)("div",{className:"reveal-body",children:[(0,b.jsx)("p",{children:(0,b.jsxs)("strong",{children:["Antwort: ",q(a,a.answer),"."]})}),(0,b.jsx)("p",{children:a.why}),(0,b.jsxs)("p",{children:["Mehr dazu: ",(0,b.jsx)(c.default,{href:a.lesson.href,children:a.lesson.title}),". Im Playground unten kannst du diese Aufgabe messen."]})]})]})]},a.id))})},"default",0,function(){let a,[i,j]=(0,d.useState)(r),[k,l]=(0,d.useState)(null),m=(0,d.useId)(),n=(0,d.useId)(),o=(0,d.useId)(),s=p.find(a=>a.id===i.taskId)??p[0],t=k?.key===s.id&&i.measured?k.data:null,u=(0,d.useCallback)(a=>{let b=s.measure(a);b&&l({key:s.id,data:b})},[s]),v="number"===s.kind?(a=i.numText.trim().replace(/\s*px$/i,"").replace(",","."),/^-?\d+(\.\d+)?$/.test(a)?Number(a):null):i.choice||null,w="number"===s.kind&&""!==i.numText.trim()&&null===v,x=(a,b)=>null!==a&&null!==b&&("number"==typeof a&&"number"==typeof b?.5>Math.abs(a-b):a===b),y=t?.result??null,z=t?w?"Deine Eingabe ist keine Zahl. Das Ergebnis siehst du trotzdem.":null===v?"Du hast nichts vorhergesagt. Das Ergebnis siehst du trotzdem.":x(v,y)?"Deine Vorhersage stimmt mit der Messung überein.":"Deine Vorhersage weicht von der Messung ab. Lies die Erklärung und such den Schritt, der dich getäuscht hat.":null,A=null!==t&&!x(s.answer,y),B=t?[{label:"Deine Vorhersage",value:null===v?"keine":q(s,v),hint:"nur verglichen, nicht ausgeführt"},{label:"Gemessen",value:q(s,y),hint:"im Vorschau-iframe"},...t.values]:[],C=i.measured?t?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("p",{children:(0,b.jsx)("strong",{children:z})}),A&&(0,b.jsxs)("p",{className:"vh-warn",children:["Achtung: Die Erklärung dieser Seite sagt „",q(s,s.answer),"“, dein Browser misst „",q(s,y),"“. Die Messung zählt."]}),(0,b.jsx)("p",{children:s.why}),(0,b.jsxs)("p",{children:["Mehr dazu: ",(0,b.jsx)(c.default,{href:s.lesson.href,children:s.lesson.title}),"."]})]}):(0,b.jsx)("p",{children:"Die Vorschau wird gemessen …"}):(0,b.jsx)("p",{children:"Gib zuerst eine Vorhersage ab und drück dann „Messen“. Erst dann rendert die Vorschau den Code."});return(0,b.jsx)(h.f,{title:"Erst tippen, dann messen",task:(0,b.jsx)("p",{children:"Wähle eine Aufgabe, lies den Code unter „Code und Vorschau“ und gib deine Vorhersage ab. Nach „Messen“ rendert die Vorschau genau diesen Code, und dein Browser misst das echte Ergebnis. Es gibt keine Punkte, und nichts wird gespeichert."}),onReset:()=>{j(r),l(null)},previewLabel:"Code und Vorschau",controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(f.d,{label:"Aufgabe",value:i.taskId,options:p.map((a,b)=>({value:a.id,label:`${b+1}. ${a.title}`})),onChange:a=>j({...r,taskId:a})}),(0,b.jsxs)("p",{className:"vh-q",children:[(0,b.jsx)("strong",{children:"Frage:"})," ",s.question]}),"choice"===s.kind?(0,b.jsxs)("fieldset",{className:"pg-field vh-choices",children:[(0,b.jsx)("legend",{className:"pg-field-head",children:"Deine Vorhersage"}),s.options.map(a=>(0,b.jsxs)("label",{className:"vh-choice",children:[(0,b.jsx)("input",{type:"radio",name:m,value:a.value,checked:i.choice===a.value,onChange:()=>j(b=>({...b,choice:a.value}))}),(0,b.jsx)("span",{children:a.label})]},a.value))]}):(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:n,className:"pg-field-head",children:"Deine Vorhersage in px"}),(0,b.jsx)("input",{id:n,type:"text",inputMode:"decimal",autoComplete:"off",spellCheck:!1,className:"pg-select vh-num-input",value:i.numText,placeholder:"z.B. 120","aria-invalid":w||void 0,"aria-describedby":w?`${n}-err`:void 0,onChange:a=>j(b=>({...b,numText:a.target.value.slice(0,12)})),onKeyDown:a=>{"Enter"===a.key&&j(a=>({...a,measured:!0}))}}),w&&(0,b.jsx)("p",{id:`${n}-err`,className:"vh-err",children:"Bitte nur eine Zahl, z.B. 30 oder 30,5."})]}),(0,b.jsx)("button",{type:"button",className:"btn btn-primary vh-measure",onClick:()=>j(a=>({...a,measured:!0})),children:"Messen"}),(0,b.jsx)("p",{id:o,className:"vh-status",role:"status",children:t?`Gemessen: ${q(s,y)}. ${z}`:""})]}),preview:(0,b.jsxs)("div",{className:"vh-stage",children:[(0,b.jsx)(e.f,{code:s.css,lang:"css",label:"CSS (fest)"}),(0,b.jsx)(e.f,{code:s.html,lang:"html",label:"HTML (fest)"}),i.measured?(0,b.jsx)(g.f,{title:`Vorschau: ${s.title}`,html:s.html,css:s.css,minHeight:s.minHeight??120,onRender:u},s.id):(0,b.jsx)("div",{className:"vh-placeholder",children:"Die Vorschau erscheint nach „Messen“."})]}),computed:B,result:C,note:"Gemessen wird live in deinem Browser: Farben, Abstände und Breiten mit getComputedStyle und getBoundingClientRect im Vorschau-iframe, die Stapelung mit document.elementFromPoint in der Mitte der Überlappung. Bei der Sticky-Aufgabe scrollt die Seite den inneren Container fest um 80px. Deine Eingabe wird nur als Zahl gelesen oder mit den Optionen verglichen, nie ausgeführt. Die Vorschau setzt eine Grundschrift von 16px und 16px Innenabstand am body."})}])}]);