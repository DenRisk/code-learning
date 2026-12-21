(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,113348,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(590442),g=a.i(408609),h=a.i(808709);let i=a=>`${(Math.round(10*a)/10).toString().replace(".",",")}px`,j=(a,b,c=1)=>Math.abs(a-b)<=c;function k(a){let b=a.getBoundingClientRect();return{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}}function l(a,b){let c=k(a),d=b.getComputedStyle(a),e=a=>parseFloat(d.getPropertyValue(a))||0,f=c.left+e("border-left-width")+e("padding-left"),g=c.right-e("border-right-width")-e("padding-right"),h=c.top+e("border-top-width")+e("padding-top"),i=c.bottom-e("border-bottom-width")-e("padding-bottom");return{left:f,right:g,top:h,bottom:i,width:g-f,height:i-h}}function m(a,b){let c=b.createRange();c.selectNodeContents(a);let d=c.getBoundingClientRect();return{left:d.left,right:d.right,top:d.top,bottom:d.bottom,width:d.width,height:d.height}}function n(a,b){let c=b.createRange();c.selectNodeContents(a);let d=new Set;for(let a of Array.from(c.getClientRects()))a.width>0&&d.add(Math.round(a.top));return d.size}function o(a,b){let c=[];for(let d of a){let a=b(d),e=c.find(b=>1>=Math.abs(b.top-a));e?e.list.push(d):c.push({top:a,list:[d]})}return c.sort((a,b)=>a.top-b.top).map(a=>a.list)}let p=(a,b)=>Array.from(a.querySelectorAll(b)),q=`*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }`,r={nav:{label:"1. Navigation: Logo links, Rest rechts",goal:(0,b.jsx)(b.Fragment,{children:"Das Logo steht ganz links. Die Links und der Login-Button stehen ganz rechts, direkt beieinander. Alle Texte sind senkrecht mittig zueinander."}),html:`<header class="bar">
  <a class="logo" href="#">Acme</a>
  <nav class="links" aria-label="Hauptmen\xfc">
    <a href="#">Preise</a>
    <a href="#">Blog</a>
  </nav>
  <a class="login" href="#">Login</a>
</header>`,base:`.bar {
  padding: 8px 10px;
  border: 2px solid #8c7799;
  border-radius: 8px;
  background: #f6f1f8;
}
.logo {
  font-size: 22px;
  font-weight: 700;
  color: #1e1226;
  text-decoration: none;
}
.links a {
  padding: 4px;
  font-size: 14px;
  color: #1f4f8a;
}
.login {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 14px;
  color: #fff;
  background: #1f4f8a;
  text-decoration: none;
}`,start:`.bar {
  display: flex;
  justify-content: space-between;
}`,solution:`.bar {
  display: flex;
  align-items: center;
  gap: 12px;
}
.links {
  margin-inline-start: auto;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"space-between"})," verteilt den Platz gleichmäßig auf ",(0,b.jsx)("strong",{children:"alle"})," Lücken. Bei drei Items landet die Navigation in der Mitte. Außerdem streckt der Standardwert ",(0,b.jsx)("code",{children:"align-items: normal"})," (wirkt wie"," ",(0,b.jsx)("code",{children:"stretch"}),") alle Boxen auf die Zeilenhöhe. Die Texte stehen dann oben in ihren Boxen, und das größere Logo sitzt tiefer als die Links."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"auto-Margins in Flexbox: Achsen, Richtung und Ausrichtung"},minHeight:120,measure(a,b){let c=a.querySelector(".bar"),d=a.querySelector(".logo"),e=a.querySelector(".links"),f=a.querySelector(".login"),g=l(c,b),h=k(d),n=k(e),o=k(f),p=m(d,a),q=m(a.querySelector(".links a"),a),r=m(f,a),s=a=>a.top+a.height/2,t=s(q)-s(p),u=s(r)-s(p),v=o.left-n.right,w=c.scrollWidth-c.clientWidth;return[{label:"Logo am linken Rand",ok:j(h.left,g.left),detail:`Abstand zum Innenrand: ${i(h.left-g.left)}`},{label:"Login am rechten Rand",ok:j(o.right,g.right),detail:`Abstand zum Innenrand: ${i(g.right-o.right)}`},{label:"Links direkt vor dem Login",ok:v>=-.5&&v<=24,detail:`L\xfccke Links → Login: ${i(v)} (Ziel: h\xf6chstens 24px)`},{label:"Texte senkrecht mittig",ok:1.5>=Math.abs(t)&&1.5>=Math.abs(u),detail:`Textmitte gegen\xfcber Logo: Link ${i(t)}, Login ${i(u)}`},{label:"Nichts läuft über",ok:w<=0,detail:`scrollWidth − clientWidth der Leiste: ${i(w)}`}]}},footer:{label:"2. Sticky Footer",goal:(0,b.jsxs)(b.Fragment,{children:["Der Fuß steht bei wenig Inhalt am unteren Rand der Seite. Bei viel Inhalt steht er unter dem Inhalt, ohne ihn zu verdecken, und die Seite wächst mit. Die gestrichelten Rahmen stehen für das Browserfenster (",(0,b.jsx)("code",{children:"min-height: 220px"})," statt"," ",(0,b.jsx)("code",{children:"100dvh"}),")."]}),html:`<div class="page">
  <header class="head">Kopf</header>
  <div class="main"><p>Wenig Inhalt.</p></div>
  <footer class="foot">Fu\xdf</footer>
</div>
<div class="page">
  <header class="head">Kopf</header>
  <div class="main">
    <p>Abschnitt 1</p><p>Abschnitt 2</p><p>Abschnitt 3</p><p>Abschnitt 4</p>
    <p>Abschnitt 5</p><p>Abschnitt 6</p><p>Abschnitt 7</p><p>Abschnitt 8</p>
  </div>
  <footer class="foot">Fu\xdf</footer>
</div>`,base:`.page {
  min-height: 220px; /* steht f\xfcr 100dvh */
  margin-bottom: 16px;
  border: 2px dashed #8c7799;
}
.head,
.foot {
  padding: 6px 10px;
  color: #fff;
  background: #4b3f52;
}
.main {
  padding: 6px 10px;
}
.main p {
  margin: 0 0 4px;
}`,start:`.page {
  position: relative;
}
.foot {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}`,solution:`.page {
  display: flex;
  flex-direction: column;
}
.main {
  flex: 1;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"position: absolute"})," nimmt den Fuß aus dem Fluss. Bei wenig Inhalt sieht das richtig aus. Bei viel Inhalt reserviert niemand Platz für ihn, und er liegt über den letzten Abschnitten. Ein ",(0,b.jsx)("code",{children:"height: 100%"})," auf dem Inhalt hilft auch nicht: Die Seite hat nur eine ",(0,b.jsx)("code",{children:"min-height"}),", keine feste Höhe, also gibt es keine Basis für Prozent."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"Hauptachse und Querachse"},minHeight:560,measure(a,b){let c=p(a,".page"),[d,e]=c.map(a=>l(a,b)),f=k(c[0].querySelector(".head")),g=k(c[0].querySelector(".foot")),h=k(c[1].querySelector(".foot")),m=Array.from(c[1].querySelectorAll(".main p")),n=k(m[m.length-1]);return[{label:"Wenig Inhalt: Kopf oben",ok:j(f.top,d.top),detail:`Abstand zum oberen Innenrand: ${i(f.top-d.top)}`},{label:"Wenig Inhalt: Fuß am unteren Rand",ok:j(g.bottom,d.bottom),detail:`Abstand zum unteren Innenrand: ${i(d.bottom-g.bottom)}`},{label:"Viel Inhalt: Fuß verdeckt nichts",ok:h.top>=n.bottom-.5,detail:`Oberkante Fu\xdf − Unterkante letzter Abschnitt: ${i(h.top-n.bottom)}`},{label:"Viel Inhalt: Fuß unten in der Seite",ok:j(h.bottom,e.bottom),detail:`Abstand zum unteren Innenrand: ${i(e.bottom-h.bottom)} (negativ: Fu\xdf ragt heraus)`}]}},center:{label:"3. Inhalt zentrieren",goal:(0,b.jsx)(b.Fragment,{children:"Die Meldung steht waagerecht und senkrecht in der Mitte der Bühne. Sie behält ihre eigene Größe."}),html:`<div class="stage">
  <div class="toast">Gespeichert</div>
</div>`,base:`.stage {
  height: 200px;
  border: 2px dashed #8c7799;
}
.toast {
  padding: 10px 16px;
  border-radius: 8px;
  color: #fff;
  background: #1f4f8a;
}`,start:`.stage {
  display: flex;
  justify-content: center;
}
.toast {
  vertical-align: middle;
}`,solution:`.stage {
  display: flex;
  justify-content: center;
  align-items: center;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"justify-content"})," wirkt nur auf der Hauptachse, hier waagerecht. In der Querachse gilt der Standardwert: Die Meldung wird auf die ganze Höhe der Bühne gestreckt, der Text steht oben. ",(0,b.jsx)("code",{children:"vertical-align"})," hat an Flex-Items keine Wirkung. Und ",(0,b.jsx)("code",{children:"place-items: center"})," wäre auch nur halb richtig: In Flexbox wird der zweite Teil (",(0,b.jsx)("code",{children:"justify-items"}),") ignoriert, es zentriert also nur senkrecht."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"justify-content und align-items"},minHeight:250,measure(a,b){let c=l(a.querySelector(".stage"),b),d=k(a.querySelector(".stage")),e=k(a.querySelector(".toast")),f=e.left-c.left,g=c.right-e.right,h=e.top-c.top,m=c.bottom-e.bottom,n=e.width<c.width-1,o=e.height<c.height-1;return[{label:"Waagerecht mittig, nicht gestreckt",ok:n&&j(f,g),detail:`links ${i(f)}, rechts ${i(g)}, Breite ${i(e.width)} von ${i(c.width)}`},{label:"Senkrecht mittig, nicht gestreckt",ok:o&&j(h,m),detail:`oben ${i(h)}, unten ${i(m)}, H\xf6he ${i(e.height)} von ${i(c.height)}`},{label:"Bühne ist noch 200px hoch",ok:j(d.height,200),detail:`gemessen: ${i(d.height)}`}]}},media:{label:"4. Media Object: Bild und Text",goal:(0,b.jsx)(b.Fragment,{children:"Der runde Avatar bleibt in beiden Kommentaren 56 × 56 px groß und steht oben. Der Text nimmt den ganzen Rest der Zeile ein und bricht um."}),html:`<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Lea:</strong> Kurz und knapp.</div>
</div>
<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Ben:</strong> Ein l\xe4ngerer Kommentar mit genug Text, damit er nicht mehr in eine Zeile passt. Der Browser muss also Platz wegnehmen, und die Frage ist, bei wem.</div>
</div>`,base:`.media {
  margin-bottom: 12px;
  padding: 8px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.avatar {
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: #c21366;
}
.body {
  padding: 4px 8px;
  background: #f6f1f8;
}`,start:`.media {
  display: flex;
  gap: 12px;
}`,solution:`.media {
  display: flex;
  align-items: flex-start;
  gap: 12px;
}
.avatar {
  flex-shrink: 0;
}
.body {
  flex: 1;
  min-width: 0;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Der Avatar hat ",(0,b.jsx)("code",{children:"width: 56px"}),", aber auch den Initialwert ",(0,b.jsx)("code",{children:"flex-shrink: 1"}),". Der lange Text startet mit"," ",(0,b.jsx)("code",{children:"flex-basis: auto"})," bei seiner Breite in einer Zeile, es fehlt Platz, und beide schrumpfen. Ein leeres"," ",(0,b.jsx)("code",{children:"div"})," hat keine inhaltsbasierte Mindestgröße, der Avatar wird zum Ei. Beim kurzen Kommentar fehlt dagegen"," ",(0,b.jsx)("code",{children:"flex-grow"}),": Der Text bleibt so schmal wie sein Inhalt."]}),lesson:{href:"/css/flex-groessen/",text:"flex-grow, flex-shrink und flex-basis"},minHeight:260,measure(a,b){let c=p(a,".media"),d=[];return c.forEach((a,c)=>{let e=0===c?"Kurz":"Lang",f=l(a,b),g=k(a.querySelector(".avatar")),h=k(a.querySelector(".body"));d.push({label:`${e}: Avatar 56 \xd7 56 px`,ok:j(g.width,56,.5)&&j(g.height,56,.5),detail:`gemessen: ${i(g.width)} \xd7 ${i(g.height)}`}),d.push({label:`${e}: Text f\xfcllt den Rest`,ok:j(h.right,f.right)&&a.scrollWidth<=a.clientWidth,detail:`Abstand Text → rechter Innenrand: ${i(f.right-h.right)}`}),1===c&&d.push({label:"Lang: Avatar steht oben",ok:j(g.top,f.top),detail:`Abstand zum oberen Innenrand: ${i(g.top-f.top)}`})}),d}},input:{label:"5. Suchfeld mit Button",goal:(0,b.jsx)(b.Fragment,{children:"Der Button steht rechts, das Feld füllt den ganzen Rest. Das gilt auch im schmalen Rahmen (220px): Nichts ragt heraus. Feld und Button sind gleich hoch."}),html:`<div class="search" role="search" aria-label="Suche breit">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>
<div class="search narrow" role="search" aria-label="Suche schmal">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>`,base:`.search {
  margin-bottom: 12px;
  padding: 6px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.narrow {
  width: 220px;
}
.field,
.go {
  padding: 6px 8px;
  border: 1px solid #8c7799;
  border-radius: 6px;
}
.go {
  color: #fff;
  background: #1f4f8a;
}`,start:`.search {
  display: flex;
  gap: 8px;
}
.field {
  flex: 1;
}`,solution:`.search {
  display: flex;
  gap: 8px;
}
.field {
  flex: 1;
  min-width: 0;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"flex: 1"})," lässt das Feld wachsen, im breiten Rahmen passt alles. Ein ",(0,b.jsx)("code",{children:"<input>"})," hat aber eine eigene Standardbreite, und als Flex-Item gilt ",(0,b.jsx)("code",{children:"min-width: auto"}),": Es schrumpft nicht darunter. Im schmalen Rahmen schiebt es den Button deshalb hinaus."]}),lesson:{href:"/css/flex-min-width/",text:"Automatische Mindestgröße und min-width: 0"},minHeight:150,measure(a,b){let c=[];return p(a,".search").forEach((a,d)=>{let e=0===d?"Breit":"Schmal",f=l(a,b),g=k(a.querySelector(".field")),h=k(a.querySelector(".go")),m=h.left-g.right;c.push({label:`${e}: Feld f\xfcllt die Zeile`,ok:j(g.left,f.left)&&j(h.right,f.right)&&m>=-.5&&m<=8.5,detail:`Feld ab ${i(g.left-f.left)}, L\xfccke ${i(m)}, Button bis ${i(f.right-h.right)} vor dem Rand`}),1===d&&c.push({label:"Schmal: nichts ragt heraus",ok:h.right<=f.right+.5&&a.scrollWidth<=a.clientWidth,detail:`Button-Ende − Innenrand: ${i(h.right-f.right)}`}),c.push({label:`${e}: Feld und Button gleich hoch`,ok:j(g.height,h.height,.5)&&j(g.top,h.top,.5),detail:`Feld ${i(g.height)}, Button ${i(h.height)}`})}),c}},cards:{label:"6. Karten mit Button unten",goal:(0,b.jsx)(b.Fragment,{children:"Die Karten einer Reihe sind gleich hoch. Alle Buttons stehen am unteren Rand ihrer Karte, also auf einer Linie. Die Buttons sind nur so breit wie ihr Text. Auf schmalen Bildschirmen dürfen die Karten umbrechen."}),html:`<div class="cards">
  <article class="card">
    <h3>Start</h3>
    <p>F\xfcr den Einstieg.</p>
    <a class="more" href="#">Mehr</a>
  </article>
  <article class="card">
    <h3>Profi</h3>
    <p>Mehr Platz, mehr Projekte, mehr Speicher und ein paar Extras f\xfcr den Alltag im Team.</p>
    <a class="more" href="#">Mehr</a>
  </article>
  <article class="card">
    <h3>Team</h3>
    <p>F\xfcr Gruppen.</p>
    <a class="more" href="#">Mehr</a>
  </article>
</div>`,base:`.card {
  flex: 1 1 160px; /* Breite: wirkt, sobald .cards ein Flex-Container ist */
  padding: 12px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.card p {
  margin: 0 0 8px;
  font-size: 14px;
}
.more {
  padding: 4px 10px;
  border-radius: 6px;
  font-size: 14px;
  color: #fff;
  background: #1f4f8a;
  text-decoration: none;
}`,start:`.cards {
  display: flex;
  gap: 12px;
}`,solution:`.cards {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}
.card {
  display: flex;
  flex-direction: column;
}
.more {
  margin-top: auto;
  align-self: flex-start;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Die Karten sind dank ",(0,b.jsx)("code",{children:"stretch"})," schon gleich hoch. Ihr Inhalt fließt aber normal von oben nach unten, der Button folgt direkt dem Text. Der freie Platz liegt unter dem Button. Erst wenn die Karte selbst ein Flex-Container in Spaltenrichtung ist, kann eine auto-Margin diesen Platz ",(0,b.jsx)("em",{children:"über"})," den Button schieben."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"auto-Margins in der Lektion Flexbox-Grundlagen"},minHeight:200,measure(a,b){let c=p(a,".card").map(a=>({c:k(a),i:l(a,b),b:k(a.querySelector(".more"))})),d=o(c,a=>a.c.top),e=Math.max(...d.map(a=>Math.max(...a.map(a=>a.c.height))-Math.min(...a.map(a=>a.c.height)))),f=Math.max(...d.map(a=>Math.max(...a.map(a=>a.b.bottom))-Math.min(...a.map(a=>a.b.bottom)))),g=Math.max(...c.map(a=>Math.abs(a.i.bottom-a.b.bottom))),h=c.filter(a=>a.b.width>=a.i.width-1).length,j=a.querySelector(".cards");return[{label:"Karten einer Reihe gleich hoch",ok:e<=1,detail:`${d.length} ${1===d.length?"Reihe":"Reihen"}, gr\xf6\xdfter H\xf6henunterschied: ${i(e)}`},{label:"Buttons auf einer Linie",ok:f<=1,detail:`Unterkanten weichen bis ${i(f)} ab`},{label:"Buttons am unteren Kartenrand",ok:g<=1,detail:`gr\xf6\xdfter Abstand zum unteren Innenrand: ${i(g)}`},{label:"Buttons nicht auf Kartenbreite gestreckt",ok:0===h,detail:h?`${h} von ${c.length} Buttons sind so breit wie die Karte`:"alle schmaler als die Karte"},{label:"Nichts läuft über",ok:j.scrollWidth<=j.clientWidth,detail:`scrollWidth ${j.scrollWidth}, clientWidth ${j.clientWidth}`}]}},ellipsis:{label:"7. Langen Dateinamen kürzen",goal:(0,b.jsx)(b.Fragment,{children:"Der Dateiname bleibt in einer Zeile und endet mit „…“. Icon (24px) und Größe bleiben vollständig, die Größe steht am rechten Rand. Nichts ragt aus der Zeile."}),html:`<ul class="files">
  <li class="file">
    <span class="icon" aria-hidden="true"></span>
    <div class="info">
      <span class="name">Quartalsbericht_2026_Q4_endgueltig_wirklich_final_v3.pdf</span>
      <span class="meta">ge\xe4ndert am 3. Dezember</span>
    </div>
    <span class="size">2,4 MB</span>
  </li>
</ul>`,base:`.files {
  max-width: 360px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.file {
  padding: 8px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.icon {
  width: 24px;
  height: 30px;
  border-radius: 3px;
  background: #c21366;
}
.name {
  display: block;
  font-weight: 600;
}
.meta {
  display: block;
  font-size: 13px;
  color: #5b4a63;
}
.size {
  font-size: 14px;
  white-space: nowrap;
  color: #5b4a63;
}`,start:`.file {
  display: flex;
  align-items: center;
  gap: 8px;
}
.name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`,solution:`.file {
  display: flex;
  align-items: center;
  gap: 8px;
}
.info {
  flex: 1;
  min-width: 0;
}
.name {
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Die drei Zeilen an ",(0,b.jsx)("code",{children:".name"})," sind richtig. Aber ",(0,b.jsx)("code",{children:".name"})," ist kein Flex-Item, sondern steckt in"," ",(0,b.jsx)("code",{children:".info"}),". Und ",(0,b.jsx)("code",{children:".info"})," hat ",(0,b.jsx)("code",{children:"min-width: auto"}),": Es ist mindestens so breit wie der Name in einer Zeile. Der Name ist also nie schmaler als sein Text, es gibt nichts zu kürzen. Ein ",(0,b.jsx)("code",{children:"min-width: 0"})," an"," ",(0,b.jsx)("code",{children:".name"})," hilft nicht, es muss an das Flex-Item."]}),lesson:{href:"/css/flex-min-width/",text:"Ellipse in verschachtelten Flex-Layouts"},minHeight:110,measure(a,b){let c=a.querySelector(".file"),d=a.querySelector(".name"),e=k(a.querySelector(".size")),f=k(a.querySelector(".icon")),g=l(c,b),h=b.getComputedStyle(d),m=n(d,a);return[{label:"Name mit Ellipse gekürzt",ok:d.scrollWidth>d.clientWidth&&"ellipsis"===h.textOverflow&&"visible"!==h.overflowX,detail:`scrollWidth ${d.scrollWidth}, clientWidth ${d.clientWidth}, text-overflow: ${h.textOverflow}, overflow-x: ${h.overflowX}`},{label:"Name in einer Zeile",ok:1===m,detail:`${m} ${1===m?"Zeile":"Zeilen"}`},{label:"Zeile läuft nicht über",ok:c.scrollWidth<=c.clientWidth&&e.right<=g.right+.5,detail:`scrollWidth ${c.scrollWidth}, clientWidth ${c.clientWidth}`},{label:"Größe am rechten Rand",ok:j(e.right,g.right),detail:`Abstand zum Innenrand: ${i(g.right-e.right)}`},{label:"Icon bleibt 24px breit",ok:j(f.width,24,.5),detail:`gemessen: ${i(f.width)}`}]}},tags:{label:"8. Tag-Liste mit Umbruch",goal:(0,b.jsx)(b.Fragment,{children:"Die Tags brechen in mehrere Zeilen um und bleiben im Rahmen. Zwischen den Tags und zwischen den Zeilen sind genau 8px Abstand, am Rand des Rahmens keiner. Jeder Tag bleibt einzeilig."}),html:`<ul class="tags" aria-label="Themen">
  <li class="tag">HTML</li>
  <li class="tag">CSS</li>
  <li class="tag">Flexbox</li>
  <li class="tag">Grid</li>
  <li class="tag">Formulare</li>
  <li class="tag">Animation</li>
  <li class="tag">Kaskade</li>
  <li class="tag">Selektoren</li>
  <li class="tag">Performance</li>
  <li class="tag">Container Queries</li>
  <li class="tag">Farben</li>
  <li class="tag">Einheiten</li>
</ul>`,base:`.tags {
  max-width: 420px;
  margin: 0;
  padding: 8px;
  list-style: none;
  border: 2px dashed #8c7799;
}
.tag {
  padding: 2px 10px;
  border-radius: 999px;
  font-size: 14px;
  color: #1f4f8a;
  background: #e6f2fc;
}`,start:`.tags {
  display: flex;
}
.tag {
  margin-right: 8px;
  margin-bottom: 8px;
}`,solution:`.tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Ohne ",(0,b.jsx)("code",{children:"flex-wrap"})," ist der Container einzeilig. Die Tags schrumpfen bis auf ihr längstes Wort, „Container Queries“ bricht in zwei Zeilen, und der Rest ragt hinaus. Mit Umbruch bleiben die Margins ein Problem: Sie stehen auch hinter dem letzten Tag jeder Zeile und unter der letzten Zeile. ",(0,b.jsx)("code",{children:"gap"})," wirkt nur ",(0,b.jsx)("em",{children:"zwischen"})," Items."]}),lesson:{href:"/css/flex-wrap/",text:"flex-wrap und align-content"},minHeight:170,measure(a,b){let c=a.querySelector(".tags"),d=l(c,b),e=p(a,".tag").map(a=>k(a)),f=o(e,a=>a.top),g=[];for(let a of f){let b=[...a].sort((a,b)=>a.left-b.left);for(let a=1;a<b.length;a++)g.push(b[a].left-b[a-1].right)}let h=[];for(let a=1;a<f.length;a++)h.push(Math.min(...f[a].map(a=>a.top))-Math.max(...f[a-1].map(a=>a.bottom)));let m=a=>0===a.length?"keine":Math.min(...a)===Math.max(...a)?i(a[0]):`${i(Math.min(...a))} bis ${i(Math.max(...a))}`,q=Math.max(...f.map(a=>Math.abs(Math.min(...a.map(a=>a.left))-d.left))),r=d.bottom-Math.max(...e.map(a=>a.bottom)),s=Math.min(...f.map(a=>d.right-Math.max(...a.map(a=>a.right)))),t=p(a,".tag").filter(b=>n(b,a)>1).map(a=>(a.textContent??"").trim()),u=c.scrollWidth>c.clientWidth||s<-.5;return[{label:"Tags brechen um",ok:f.length>=2,detail:`${f.length} ${1===f.length?"Zeile":"Zeilen"}`},{label:"Alles im Rahmen",ok:!u,detail:`scrollWidth ${c.scrollWidth}, clientWidth ${c.clientWidth}`},{label:"8px zwischen Tags",ok:g.length>0&&g.every(a=>j(a,8,.5)),detail:`gemessen: ${m(g)}`},{label:"8px zwischen Zeilen",ok:h.length>0&&h.every(a=>j(a,8,.5)),detail:`gemessen: ${m(h)}`},{label:"Kein Abstand am Rand",ok:q<=.5&&j(r,0,.5),detail:`links bis ${i(q)}, unter der letzten Zeile ${i(r)}`},{label:"Jeder Tag einzeilig",ok:0===t.length,detail:t.length?`mehrzeilig: ${t.join(", ")}`:"alle Tags in einer Textzeile"}]}},order:{label:"9. Rechtsbündig ohne Reihenfolge-Bruch",goal:(0,b.jsx)(b.Fragment,{children:"Die drei Buttons stehen rechts. Sichtbar stehen sie von links nach rechts in derselben Reihenfolge wie im HTML, damit die Tab-Reihenfolge zur Anzeige passt. Zwischen ihnen sind 8px."}),html:`<div class="actions">
  <button type="button">Entwurf</button>
  <button type="button">Abbrechen</button>
  <button type="button" class="primary">Speichern</button>
</div>`,base:`.actions {
  padding: 8px;
  border: 2px dashed #8c7799;
}
.actions button {
  padding: 6px 8px;
  font-size: 14px;
  border: 1px solid #8c7799;
  border-radius: 6px;
  background: #fff;
}
.actions .primary {
  color: #fff;
  background: #1f4f8a;
}`,start:`.actions {
  display: flex;
  flex-direction: row-reverse;
  gap: 8px;
}`,solution:`.actions {
  display: flex;
  justify-content: flex-end;
  gap: 8px;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"row-reverse"})," schiebt die Gruppe zwar nach rechts, dreht aber auch die Reihenfolge um. „Speichern“ steht sichtbar links, ist aber im HTML und damit beim Tabben der letzte. Der Fokus springt sichtbar von rechts nach links. Gesucht ist eine Ausrichtung, keine Umkehrung."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"order und Barrierefreiheit"},minHeight:110,measure(a,b){let c=a.querySelector(".actions"),d=l(c,b),e=p(a,".actions button"),f=e.map(a=>k(a)),g=e.map(a=>(a.textContent??"").trim()),h=e.map((a,b)=>({name:g[b],left:f[b].left})).sort((a,b)=>a.left-b.left).map(a=>a.name),m=h.every((a,b)=>a===g[b]),n=Math.max(...f.map(a=>a.right)),o=[...f].sort((a,b)=>a.left-b.left),q=o.slice(1).map((a,b)=>a.left-o[b].right),r=b.getComputedStyle(c),s=e.map(a=>b.getComputedStyle(a).order),t=!r.flexDirection.includes("reverse")&&s.every(a=>"0"===a);return[{label:"Gruppe am rechten Rand",ok:j(n,d.right),detail:`Abstand zum Innenrand: ${i(d.right-n)}`},{label:"Nichts ragt links heraus",ok:Math.min(...f.map(a=>a.left))>=d.left-.5,detail:`erster Button ab ${i(Math.min(...f.map(a=>a.left))-d.left)} vom linken Innenrand`},{label:"Sichtbar wie im HTML (Tab-Reihenfolge)",ok:m,detail:`sichtbar: ${h.join(", ")} \xb7 Tab: ${g.join(" → ")}`},{label:"8px zwischen den Buttons",ok:q.every(a=>j(a,8,.5)),detail:`gemessen: ${q.map(i).join(", ")}`},{label:"Ohne -reverse und order",ok:t,detail:`flex-direction: ${r.flexDirection}, order: ${s.join(", ")}`}]}},split:{label:"10. Split-Button",goal:(0,b.jsx)(b.Fragment,{children:"Die beiden Buttons kleben ohne Spalt aneinander und sind gleich hoch. Die Gruppe ist nur so breit wie die Buttons. Außen sind die Ecken rund, an der Nahtstelle eckig."}),html:`<div class="split">
  <button type="button" class="main">Speichern</button>
  <button type="button" class="more" aria-label="Weitere Speicheroptionen">▾</button>
</div>`,base:`.split button {
  padding: 6px 12px;
  border: 1px solid #1f4f8a;
  border-radius: 6px;
  color: #fff;
  background: #1f4f8a;
}
.split .more {
  padding: 6px 8px;
  border-left-color: #8fb3dd;
}`,start:`.split .main {
  margin-right: 0;
}`,solution:`.split {
  display: inline-flex;
}
.split .main {
  border-start-end-radius: 0;
  border-end-end-radius: 0;
}
.split .more {
  border-start-start-radius: 0;
  border-end-start-radius: 0;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Buttons sind Inline-Level. Der Zeilenumbruch zwischen den beiden Tags ist Leerraum und wird wie ein Leerzeichen dargestellt. Diesen Spalt entfernt keine Margin. In einem Flex-Container wird Leerraum zwischen Items dagegen gar nicht dargestellt."," ",(0,b.jsx)("code",{children:"inline-flex"})," hält die Gruppe außerdem so breit wie ihren Inhalt."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"inline-flex und anonyme Flex-Items"},minHeight:90,measure(a,b){let c=k(a.querySelector(".split")),d=a.querySelector(".split .main"),e=a.querySelector(".split .more"),f=k(d),g=k(e),h=g.left-f.right,l=b.getComputedStyle(d),m=b.getComputedStyle(e),n=(a,b)=>parseFloat(a.getPropertyValue(b))||0,o=[n(l,"border-top-right-radius"),n(l,"border-bottom-right-radius"),n(m,"border-top-left-radius"),n(m,"border-bottom-left-radius")],p=[n(l,"border-top-left-radius"),n(l,"border-bottom-left-radius"),n(m,"border-top-right-radius"),n(m,"border-bottom-right-radius")],q=c.width-(Math.max(f.right,g.right)-Math.min(f.left,g.left));return[{label:"Kein Spalt zwischen den Buttons",ok:h>=-1.5&&h<=.5,detail:`L\xfccke: ${i(h)}`},{label:"Gleich hoch",ok:j(f.height,g.height,.5)&&j(f.top,g.top,.5),detail:`Hauptbutton ${i(f.height)}, Pfeil ${i(g.height)}`},{label:"Gruppe nur so breit wie die Buttons",ok:q<=1,detail:`Gruppe ${i(c.width)}, davon ungenutzt ${i(q)}`},{label:"Innere Ecken eckig",ok:o.every(a=>0===a),detail:`Radien an der Naht: ${o.map(i).join(", ")}`},{label:"Äußere Ecken rund",ok:p.every(a=>a>0),detail:`Radien au\xdfen: ${p.map(i).join(", ")}`}]}}},s=Object.keys(r),t=()=>Object.fromEntries(s.map(a=>[a,r[a].start])),u=new WeakSet;a.s(["default",0,function(){let[a,i]=(0,d.useState)("nav"),[j,k]=(0,d.useState)(t),[l,m]=(0,d.useState)(null),n=(0,d.useId)(),o=(0,d.useRef)(null),p=r[a],v=j[a],{css:w,notes:x}=function(a){let b=[],c=a;c.length>4e3&&(c=c.slice(0,4e3),b.push("Nur die ersten 4000 Zeichen werden verwendet."));let d="";for(;d!==c;)d=c,c=c.replace(/<\/style/gi,"");/<\/style/i.test(a)&&b.push("„</style“ wird entfernt."),c.includes("\\")&&(c=c.replace(/\\/g,""),b.push("Backslashes werden entfernt."));let e=c.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi,"gesperrt(").replace(/@import/gi,"@gesperrt");return e!==c&&b.push("url(), image-set() und @import sind hier gesperrt: Die Vorschau lädt nichts von außen."),{css:e,notes:b}}(v),y=`${q}
${p.base}
/* dein CSS */
${w}`,z=`${a}|${y}`,A=l?.key===z?l:null,B=(0,d.useCallback)(a=>{let b;o.current=a,u.has(a)||(u.add(a),a.addEventListener("click",a=>{let b=a.target;b&&1===b.nodeType&&b.closest("a[href]")&&a.preventDefault()}));let c=a.defaultView;if(c&&a.getElementById("pg-css")&&a.getElementById("pg-css").textContent===y){try{b=p.measure(a,c)}catch{return}m(a=>a&&a.key===z&&JSON.stringify(a.checks)===JSON.stringify(b)?a:{key:z,checks:b})}},[y,z,p]);(0,d.useEffect)(()=>{let a=0,b=()=>{window.clearTimeout(a),a=window.setTimeout(()=>o.current&&B(o.current),120)};return window.addEventListener("resize",b),()=>{window.removeEventListener("resize",b),window.clearTimeout(a)}},[B]);let C=b=>k(c=>({...c,[a]:b})),D=A?A.checks.filter(a=>a.ok).length:0,E=!!A&&D===A.checks.length,F=v.trim()===p.solution.trim(),G=v.trim()===p.start.trim(),H=(0,b.jsxs)("div",{className:"fxa-checks",children:[(0,b.jsx)("h4",{className:"fxa-checks-title",children:"Ziel erreicht? (gemessen in der Vorschau)"}),A?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("ul",{className:"fxa-list",children:A.checks.map(a=>(0,b.jsxs)("li",{className:a.ok?"fxa-item fxa-ok":"fxa-item fxa-bad",children:[(0,b.jsx)("span",{className:"fxa-mark","aria-hidden":"true",children:a.ok?"✓":"✗"}),(0,b.jsxs)("span",{children:[(0,b.jsxs)("span",{className:"fxa-label",children:[a.label,(0,b.jsx)("span",{className:"fxa-sr",children:a.ok?": erfüllt":": nicht erfüllt"})]}),(0,b.jsx)("span",{className:"fxa-detail",children:a.detail})]})]},a.label))}),(0,b.jsx)("p",{className:E?"fxa-summary fxa-summary-ok":"fxa-summary",role:"status",children:E?"Alle Bedingungen sind erfüllt.":`Noch offen: ${A.checks.length-D} von ${A.checks.length} Bedingungen.`})]}):(0,b.jsx)("p",{className:"fxa-summary",children:"Wird gemessen …"})]});return(0,b.jsx)(h.f,{title:"Löse die Aufgabe",task:(0,b.jsxs)("p",{children:["Wähle eine Aufgabe und ändere das CSS. Der Startcode ist jeweils ein typischer falscher Versuch. Die Seite misst nach jeder Änderung im Vorschau-iframe nach (",(0,b.jsx)("code",{children:"getBoundingClientRect"}),", ",(0,b.jsx)("code",{children:"getComputedStyle"}),","," ",(0,b.jsx)("code",{children:"scrollWidth"}),") und zeigt, welche Bedingungen erfüllt sind. Es gibt keine Punkte, und oft führen mehrere Wege zum Ziel."]}),onReset:()=>{i("nav"),k(t())},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(e.d,{label:"Aufgabe",value:a,options:s.map(a=>({value:a,label:r[a].label})),onChange:i}),(0,b.jsxs)("div",{className:"fxa-goal",children:[(0,b.jsx)("p",{className:"fxa-goal-title",children:"Ziel"}),(0,b.jsx)("p",{children:p.goal})]}),(0,b.jsxs)("div",{className:"fxa-actions",children:[(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>C(p.start),disabled:G,children:"Startcode"}),(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>C(p.solution),disabled:F,children:"Musterlösung einsetzen"})]}),(0,b.jsxs)("p",{className:"fxa-lesson",children:["Hintergrund: ",(0,b.jsx)(c.default,{href:p.lesson.href,children:p.lesson.text})]}),(0,b.jsxs)("details",{className:"fxa-solution",children:[(0,b.jsx)("summary",{children:"Musterlösung ansehen"}),(0,b.jsx)(f.f,{code:p.solution,lang:"css",label:"Musterlösung"})]})]}),previewLabel:"Editor und Vorschau",preview:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("div",{className:"fxa-field",children:[(0,b.jsx)("label",{htmlFor:n,className:"fxa-editor-label",children:"Dein CSS (nur CSS, wirkt nur in der Vorschau)"}),(0,b.jsx)("textarea",{id:n,className:"fxa-editor",value:v,rows:Math.min(16,Math.max(7,v.split("\n").length+1)),spellCheck:!1,autoCapitalize:"off",autoComplete:"off",autoCorrect:"off","aria-describedby":x.length?`${n}-notes`:void 0,onChange:a=>C(a.target.value)}),x.length>0&&(0,b.jsx)("p",{id:`${n}-notes`,className:"fxa-notes",children:x.join(" ")})]}),(0,b.jsx)(g.f,{title:`Vorschau: ${p.label}`,html:p.html,css:y,minHeight:p.minHeight,onRender:B})]}),aside:H,result:E?F?(0,b.jsx)("p",{children:"Das ist die Musterlösung. Probier eine Variante: Funktioniert sie auch, misst die Seite das genauso."}):(0,b.jsxs)("p",{children:["Geschafft. Vergleiche deinen Weg mit der Musterlösung: Oft gibt es zwei gleichwertige Lösungen, z.B. eine auto-Margin statt"," ",(0,b.jsx)("code",{children:"flex: 1"}),"."]}):(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Warum der Startcode scheitert:"})," ",p.why]}),(0,b.jsx)("p",{children:"Ändere das CSS im Editor. Die Liste misst sofort neu."})]}),code:[{lang:"css",code:`${q}

${p.base}`,label:"Grundstil (fest, steht vor deinem CSS)"},{lang:"html",code:p.html}],note:"Die Prüfungen messen echte Werte deines Browsers im Vorschau-iframe. Toleranz meist 1px, wegen Rundung bei Subpixeln. Die Vorschau führt kein JavaScript aus und lädt nichts von außen. Dein CSS wirkt nur dort, nicht auf dieser Seite."})}])}]);