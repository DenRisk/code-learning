(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,276106,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(408609),g=a.i(621885);let h=a=>`${(Math.round(10*a)/10).toString().replace(".",",")}px`,i=(a,b,c=1)=>Math.abs(a-b)<=c;function j(a){let b=a.getBoundingClientRect();return{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}}function k(a,b){let c=j(a),d=b.getComputedStyle(a),e=a=>parseFloat(d.getPropertyValue(a))||0,f=c.left+e("border-left-width")+e("padding-left"),g=c.right-e("border-right-width")-e("padding-right"),h=c.top+e("border-top-width")+e("padding-top"),i=c.bottom-e("border-bottom-width")-e("padding-bottom");return{left:f,right:g,top:h,bottom:i,width:g-f,height:i-h}}function l(a,b){let c=b.createRange();c.selectNodeContents(a);let d=c.getBoundingClientRect();return{left:d.left,right:d.right,top:d.top,bottom:d.bottom,width:d.width,height:d.height}}function m(a,b){let c=b.createRange();c.selectNodeContents(a);let d=new Set;for(let a of Array.from(c.getClientRects()))a.width>0&&d.add(Math.round(a.top));return d.size}function n(a,b){let c=[];for(let d of a){let a=b(d),e=c.find(b=>1>=Math.abs(b.top-a));e?e.list.push(d):c.push({top:a,list:[d]})}return c.sort((a,b)=>a.top-b.top).map(a=>a.list)}let o=(a,b)=>Array.from(a.querySelectorAll(b)),p=`*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }
body { padding: 8px; font-size: 14px; line-height: 1.4; }`,q={nav:{label:"1. Navigation: Logo links, Rest rechts",goal:"Das Logo steht links. Links und Login stehen zusammen ganz rechts. Alle Texte sind senkrecht mittig.",html:`<header class="bar">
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
  padding: 4px 2px;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"space-between"})," verteilt den Platz auf ",(0,b.jsx)("strong",{children:"alle"})," Lücken. Bei drei Items landen die Links in der Mitte. Ohne ",(0,b.jsx)("code",{children:"align-items"})," streckt der Browser alle Boxen, und die Texte stehen oben."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"Flexbox: auto-Margins"},measure(a,b){let c=a.querySelector(".bar"),d=a.querySelector(".logo"),e=a.querySelector(".links"),f=a.querySelector(".login"),g=k(c,b),m=j(d),n=j(e),o=j(f),p=l(d,a),q=l(a.querySelector(".links a"),a),r=l(f,a),s=a=>a.top+a.height/2,t=s(q)-s(p),u=s(r)-s(p),v=o.left-n.right,w=c.scrollWidth-c.clientWidth;return[{label:"Logo am linken Rand",ok:i(m.left,g.left),detail:`Abstand zum Innenrand: ${h(m.left-g.left)}`},{label:"Login am rechten Rand",ok:i(o.right,g.right),detail:`Abstand zum Innenrand: ${h(g.right-o.right)}`},{label:"Links direkt vor dem Login",ok:v>=-.5&&v<=20,detail:`L\xfccke Links → Login: ${h(v)} (Ziel: h\xf6chstens 20px)`},{label:"Texte senkrecht mittig",ok:1.5>=Math.abs(t)&&1.5>=Math.abs(u),detail:`Textmitte gegen\xfcber Logo: Link ${h(t)}, Login ${h(u)}`},{label:"Nichts läuft über",ok:w<=0,detail:`scrollWidth − clientWidth der Leiste: ${h(w)}`}]}},footer:{label:"2. Sticky Footer",goal:"Der Fuß steht unten, links bei wenig und rechts bei viel Inhalt. Er verdeckt nichts, die Seite wächst mit.",html:`<div class="page">
  <header class="head">Kopf</header>
  <div class="main"><p>Wenig Inhalt.</p></div>
  <footer class="foot">Fu\xdf</footer>
</div>
<div class="page">
  <header class="head">Kopf</header>
  <div class="main">
    <p>Abschnitt 1</p>
    <p>Abschnitt 2</p>
    <p>Abschnitt 3</p>
  </div>
  <footer class="foot">Fu\xdf</footer>
</div>`,base:`body { /* nur f\xfcr die Demo: zwei Seiten nebeneinander */
  display: grid;
  grid-template-columns: 1fr 1fr;
  align-items: start;
  gap: 8px;
}
.page {
  min-height: 110px; /* steht f\xfcr 100dvh */
  border: 2px dashed #8c7799;
}
.head,
.foot {
  padding: 3px 8px;
  color: #fff;
  background: #4b3f52;
}
.main {
  padding: 4px 8px;
}
.main p {
  margin: 0;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"position: absolute"})," nimmt den Fuß aus dem Fluss. Bei viel Inhalt hält niemand Platz für ihn frei, und er liegt über dem Text."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"Hauptachse und Querachse"},measure(a,b){let c=o(a,".page"),[d,e]=c.map(a=>k(a,b)),f=j(c[0].querySelector(".head")),g=j(c[0].querySelector(".foot")),l=j(c[1].querySelector(".foot")),m=Array.from(c[1].querySelectorAll(".main p")),n=j(m[m.length-1]);return[{label:"Wenig Inhalt: Kopf oben",ok:i(f.top,d.top),detail:`Abstand zum oberen Innenrand: ${h(f.top-d.top)}`},{label:"Wenig Inhalt: Fuß am unteren Rand",ok:i(g.bottom,d.bottom),detail:`Abstand zum unteren Innenrand: ${h(d.bottom-g.bottom)}`},{label:"Viel Inhalt: Fuß verdeckt nichts",ok:l.top>=n.bottom-.5,detail:`Oberkante Fu\xdf − Unterkante letzter Abschnitt: ${h(l.top-n.bottom)}`},{label:"Viel Inhalt: Fuß unten in der Seite",ok:i(l.bottom,e.bottom),detail:`Abstand zum unteren Innenrand: ${h(e.bottom-l.bottom)} (negativ: Fu\xdf ragt heraus)`}]}},center:{label:"3. Inhalt zentrieren",goal:"Die Meldung steht genau in der Mitte der Bühne und behält ihre eigene Größe.",html:`<div class="stage">
  <div class="toast">Gespeichert</div>
</div>`,base:`.stage {
  height: 120px;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"justify-content"})," wirkt nur waagerecht. Senkrecht streckt der Browser die Meldung auf die ganze Höhe. ",(0,b.jsx)("code",{children:"vertical-align"})," hat an Flex-Items keine Wirkung."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"justify-content und align-items"},measure(a,b){let c=k(a.querySelector(".stage"),b),d=j(a.querySelector(".stage")),e=j(a.querySelector(".toast")),f=e.left-c.left,g=c.right-e.right,l=e.top-c.top,m=c.bottom-e.bottom,n=e.width<c.width-1,o=e.height<c.height-1;return[{label:"Waagerecht mittig, nicht gestreckt",ok:n&&i(f,g),detail:`links ${h(f)}, rechts ${h(g)}, Breite ${h(e.width)} von ${h(c.width)}`},{label:"Senkrecht mittig, nicht gestreckt",ok:o&&i(l,m),detail:`oben ${h(l)}, unten ${h(m)}, H\xf6he ${h(e.height)} von ${h(c.height)}`},{label:"Bühne ist noch 120px hoch",ok:i(d.height,120),detail:`gemessen: ${h(d.height)}`}]}},media:{label:"4. Media Object: Bild und Text",goal:"Der runde Avatar bleibt 40 × 40 px groß und steht oben. Der Text füllt den Rest der Zeile.",html:`<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Lea:</strong> Kurz und knapp.</div>
</div>
<div class="media">
  <div class="avatar" aria-hidden="true"></div>
  <div class="body"><strong>Ben:</strong> Dieser Kommentar passt nicht mehr in eine Zeile.</div>
</div>`,base:`.media {
  max-width: 400px;
  margin-bottom: 6px;
  padding: 4px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.avatar {
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: #c21366;
}
.body {
  padding: 2px 8px;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:["Der Avatar schrumpft mit und wird zum Ei. Dem kurzen Text fehlt ",(0,b.jsx)("code",{children:"flex-grow"}),"."]}),lesson:{href:"/css/flex-groessen/",text:"flex-grow, flex-shrink und flex-basis"},measure(a,b){let c=o(a,".media"),d=[];return c.forEach((a,c)=>{let e=0===c?"Kurz":"Lang",f=k(a,b),g=j(a.querySelector(".avatar")),l=j(a.querySelector(".body"));d.push({label:`${e}: Avatar 40 \xd7 40 px`,ok:i(g.width,40,.5)&&i(g.height,40,.5),detail:`gemessen: ${h(g.width)} \xd7 ${h(g.height)}`}),d.push({label:`${e}: Text f\xfcllt den Rest`,ok:i(l.right,f.right)&&a.scrollWidth<=a.clientWidth,detail:`Abstand Text → rechter Innenrand: ${h(f.right-l.right)}`}),1===c&&d.push({label:"Lang: Avatar steht oben",ok:i(g.top,f.top),detail:`Abstand zum oberen Innenrand: ${h(g.top-f.top)}`})}),d}},input:{label:"5. Suchfeld mit Button",goal:"Der Button steht rechts, das Feld füllt den Rest. Auch im schmalen Rahmen (180 px) ragt nichts heraus.",html:`<div class="search" role="search" aria-label="Suche breit">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>
<div class="search narrow" role="search" aria-label="Suche schmal">
  <input class="field" type="search" aria-label="Suchbegriff" placeholder="Suchen …">
  <button class="go" type="button">Suchen</button>
</div>`,base:`.search {
  margin-bottom: 8px;
  padding: 6px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.narrow {
  width: 180px;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:["Ein ",(0,b.jsx)("code",{children:"<input>"})," hat eine Standardbreite. Wegen ",(0,b.jsx)("code",{children:"min-width: auto"})," schrumpft es nicht darunter und schiebt den Button hinaus."]}),lesson:{href:"/css/flex-min-width/",text:"Automatische Mindestgröße"},measure(a,b){let c=[];return o(a,".search").forEach((a,d)=>{let e=0===d?"Breit":"Schmal",f=k(a,b),g=j(a.querySelector(".field")),l=j(a.querySelector(".go")),m=l.left-g.right;c.push({label:`${e}: Feld f\xfcllt die Zeile`,ok:i(g.left,f.left)&&i(l.right,f.right)&&m>=-.5&&m<=8.5,detail:`Feld ab ${h(g.left-f.left)}, L\xfccke ${h(m)}, Button bis ${h(f.right-l.right)} vor dem Rand`}),1===d&&c.push({label:"Schmal: nichts ragt heraus",ok:l.right<=f.right+.5&&a.scrollWidth<=a.clientWidth,detail:`Button-Ende − Innenrand: ${h(l.right-f.right)}`}),c.push({label:`${e}: Feld und Button gleich hoch`,ok:i(g.height,l.height,.5)&&i(g.top,l.top,.5),detail:`Feld ${h(g.height)}, Button ${h(l.height)}`})}),c}},cards:{label:"6. Karten mit Button unten",goal:"Beide Karten sind gleich hoch. Die Buttons stehen unten auf einer Linie und sind nur so breit wie ihr Text.",html:`<div class="cards">
  <article class="card">
    <h3>Start</h3>
    <p>F\xfcr den Einstieg.</p>
    <a class="more" href="#">Mehr</a>
  </article>
  <article class="card">
    <h3>Profi</h3>
    <p>Mehr Platz und Extras f\xfcr den Alltag im Team.</p>
    <a class="more" href="#">Mehr</a>
  </article>
</div>`,base:`.card {
  flex: 1 1 110px; /* wirkt, sobald .cards ein Flex-Container ist */
  padding: 8px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0;
  font-size: 15px;
}
.card p {
  margin: 0 0 6px;
  font-size: 14px;
}
.more {
  padding: 2px 10px;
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
}`,why:(0,b.jsx)(b.Fragment,{children:"Der freie Platz liegt unter dem Button. In einer Flex-Spalte schiebt eine auto-Margin ihn darüber."}),lesson:{href:"/css/flexbox-grundlagen/",text:"Flexbox: auto-Margins"},measure(a,b){let c=o(a,".card").map(a=>({c:j(a),i:k(a,b),b:j(a.querySelector(".more"))})),d=n(c,a=>a.c.top),e=Math.max(...d.map(a=>Math.max(...a.map(a=>a.c.height))-Math.min(...a.map(a=>a.c.height)))),f=Math.max(...d.map(a=>Math.max(...a.map(a=>a.b.bottom))-Math.min(...a.map(a=>a.b.bottom)))),g=Math.max(...c.map(a=>Math.abs(a.i.bottom-a.b.bottom))),i=c.filter(a=>a.b.width>=a.i.width-1).length,l=a.querySelector(".cards");return[{label:"Karten einer Reihe gleich hoch",ok:e<=1,detail:`${d.length} ${1===d.length?"Reihe":"Reihen"}, gr\xf6\xdfter H\xf6henunterschied: ${h(e)}`},{label:"Buttons auf einer Linie",ok:f<=1,detail:`Unterkanten weichen bis ${h(f)} ab`},{label:"Buttons am unteren Kartenrand",ok:g<=1,detail:`gr\xf6\xdfter Abstand zum unteren Innenrand: ${h(g)}`},{label:"Buttons nicht auf Kartenbreite gestreckt",ok:0===i,detail:i?`${i} von ${c.length} Buttons sind so breit wie die Karte`:"alle schmaler als die Karte"},{label:"Nichts läuft über",ok:l.scrollWidth<=l.clientWidth,detail:`scrollWidth ${l.scrollWidth}, clientWidth ${l.clientWidth}`}]}},ellipsis:{label:"7. Langen Dateinamen kürzen",goal:"Der Dateiname bleibt einzeilig und endet mit „…“. Das Icon bleibt 24 px breit, die Größe steht rechts.",html:`<ul class="files">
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
}`,why:(0,b.jsxs)(b.Fragment,{children:["Das Flex-Item ist ",(0,b.jsx)("code",{children:".info"}),". Mit ",(0,b.jsx)("code",{children:"min-width: auto"})," bleibt es so breit wie der ganze Name. Also gibt es nichts zu kürzen."]}),lesson:{href:"/css/flex-min-width/",text:"Ellipse in verschachtelten Flex-Layouts"},measure(a,b){let c=a.querySelector(".file"),d=a.querySelector(".name"),e=j(a.querySelector(".size")),f=j(a.querySelector(".icon")),g=k(c,b),l=b.getComputedStyle(d),n=m(d,a);return[{label:"Name mit Ellipse gekürzt",ok:d.scrollWidth>d.clientWidth&&"ellipsis"===l.textOverflow&&"visible"!==l.overflowX,detail:`scrollWidth ${d.scrollWidth}, clientWidth ${d.clientWidth}, text-overflow: ${l.textOverflow}, overflow-x: ${l.overflowX}`},{label:"Name in einer Zeile",ok:1===n,detail:`${n} ${1===n?"Zeile":"Zeilen"}`},{label:"Zeile läuft nicht über",ok:c.scrollWidth<=c.clientWidth&&e.right<=g.right+.5,detail:`scrollWidth ${c.scrollWidth}, clientWidth ${c.clientWidth}`},{label:"Größe am rechten Rand",ok:i(e.right,g.right),detail:`Abstand zum Innenrand: ${h(g.right-e.right)}`},{label:"Icon bleibt 24px breit",ok:i(f.width,24,.5),detail:`gemessen: ${h(f.width)}`}]}},tags:{label:"8. Tag-Liste mit Umbruch",goal:"Die Tags brechen um und bleiben im Rahmen. Dazwischen sind überall 8 px, am Rand keine.",html:`<ul class="tags" aria-label="Themen">
  <li class="tag">HTML</li>
  <li class="tag">CSS</li>
  <li class="tag">Flexbox</li>
  <li class="tag">Grid</li>
  <li class="tag">Formulare</li>
  <li class="tag">Animation</li>
  <li class="tag">Container Queries</li>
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
}`,why:(0,b.jsxs)(b.Fragment,{children:["Ohne ",(0,b.jsx)("code",{children:"flex-wrap"})," bleibt alles in einer Zeile. Mit Umbruch stören die Margins: Sie stehen auch hinter dem letzten Tag und unter der letzten Zeile. ",(0,b.jsx)("code",{children:"gap"})," wirkt nur zwischen Items."]}),lesson:{href:"/css/flex-wrap/",text:"flex-wrap und align-content"},measure(a,b){let c=a.querySelector(".tags"),d=k(c,b),e=o(a,".tag").map(a=>j(a)),f=n(e,a=>a.top),g=[];for(let a of f){let b=[...a].sort((a,b)=>a.left-b.left);for(let a=1;a<b.length;a++)g.push(b[a].left-b[a-1].right)}let l=[];for(let a=1;a<f.length;a++)l.push(Math.min(...f[a].map(a=>a.top))-Math.max(...f[a-1].map(a=>a.bottom)));let p=a=>0===a.length?"keine":Math.min(...a)===Math.max(...a)?h(a[0]):`${h(Math.min(...a))} bis ${h(Math.max(...a))}`,q=Math.max(...f.map(a=>Math.abs(Math.min(...a.map(a=>a.left))-d.left))),r=d.bottom-Math.max(...e.map(a=>a.bottom)),s=Math.min(...f.map(a=>d.right-Math.max(...a.map(a=>a.right)))),t=o(a,".tag").filter(b=>m(b,a)>1).map(a=>(a.textContent??"").trim()),u=c.scrollWidth>c.clientWidth||s<-.5;return[{label:"Tags brechen um",ok:f.length>=2,detail:`${f.length} ${1===f.length?"Zeile":"Zeilen"}`},{label:"Alles im Rahmen",ok:!u,detail:`scrollWidth ${c.scrollWidth}, clientWidth ${c.clientWidth}`},{label:"8px zwischen Tags",ok:g.length>0&&g.every(a=>i(a,8,.5)),detail:`gemessen: ${p(g)}`},{label:"8px zwischen Zeilen",ok:l.length>0&&l.every(a=>i(a,8,.5)),detail:`gemessen: ${p(l)}`},{label:"Kein Abstand am Rand",ok:q<=.5&&i(r,0,.5),detail:`links bis ${h(q)}, unter der letzten Zeile ${h(r)}`},{label:"Jeder Tag einzeilig",ok:0===t.length,detail:t.length?`mehrzeilig: ${t.join(", ")}`:"alle Tags in einer Textzeile"}]}},order:{label:"9. Rechtsbündig ohne Reihenfolge-Bruch",goal:"Die Buttons stehen rechts, mit 8 px Abstand. Man sieht sie in derselben Reihenfolge wie im HTML.",html:`<div class="actions">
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"row-reverse"})," dreht auch die sichtbare Reihenfolge um. Beim Tabben springt der Fokus dann von rechts nach links."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"order und Barrierefreiheit"},measure(a,b){let c=a.querySelector(".actions"),d=k(c,b),e=o(a,".actions button"),f=e.map(a=>j(a)),g=e.map(a=>(a.textContent??"").trim()),l=e.map((a,b)=>({name:g[b],left:f[b].left})).sort((a,b)=>a.left-b.left).map(a=>a.name),m=l.every((a,b)=>a===g[b]),n=Math.max(...f.map(a=>a.right)),p=[...f].sort((a,b)=>a.left-b.left),q=p.slice(1).map((a,b)=>a.left-p[b].right),r=b.getComputedStyle(c),s=e.map(a=>b.getComputedStyle(a).order),t=!r.flexDirection.includes("reverse")&&s.every(a=>"0"===a);return[{label:"Gruppe am rechten Rand",ok:i(n,d.right),detail:`Abstand zum Innenrand: ${h(d.right-n)}`},{label:"Nichts ragt links heraus",ok:Math.min(...f.map(a=>a.left))>=d.left-.5,detail:`erster Button ab ${h(Math.min(...f.map(a=>a.left))-d.left)} vom linken Innenrand`},{label:"Sichtbar wie im HTML (Tab-Reihenfolge)",ok:m,detail:`sichtbar: ${l.join(", ")} \xb7 Tab: ${g.join(" → ")}`},{label:"8px zwischen den Buttons",ok:q.every(a=>i(a,8,.5)),detail:`gemessen: ${q.map(h).join(", ")}`},{label:"Ohne -reverse und order",ok:t,detail:`flex-direction: ${r.flexDirection}, order: ${s.join(", ")}`}]}},split:{label:"10. Split-Button",goal:"Die Buttons kleben aneinander. Außen sind die Ecken rund, an der Naht eckig. Die Gruppe ist nicht breiter als nötig.",html:`<div class="split">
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
}`,why:(0,b.jsxs)(b.Fragment,{children:["Der Spalt ist Leerraum aus dem HTML, keine Margin. In einem Flex-Container verschwindet er. ",(0,b.jsx)("code",{children:"inline-flex"})," hält die Gruppe so breit wie ihren Inhalt."]}),lesson:{href:"/css/flexbox-grundlagen/",text:"inline-flex und anonyme Flex-Items"},measure(a,b){let c=j(a.querySelector(".split")),d=a.querySelector(".split .main"),e=a.querySelector(".split .more"),f=j(d),g=j(e),k=g.left-f.right,l=b.getComputedStyle(d),m=b.getComputedStyle(e),n=(a,b)=>parseFloat(a.getPropertyValue(b))||0,o=[n(l,"border-top-right-radius"),n(l,"border-bottom-right-radius"),n(m,"border-top-left-radius"),n(m,"border-bottom-left-radius")],p=[n(l,"border-top-left-radius"),n(l,"border-bottom-left-radius"),n(m,"border-top-right-radius"),n(m,"border-bottom-right-radius")],q=c.width-(Math.max(f.right,g.right)-Math.min(f.left,g.left));return[{label:"Kein Spalt zwischen den Buttons",ok:k>=-1.5&&k<=.5,detail:`L\xfccke: ${h(k)}`},{label:"Gleich hoch",ok:i(f.height,g.height,.5)&&i(f.top,g.top,.5),detail:`Hauptbutton ${h(f.height)}, Pfeil ${h(g.height)}`},{label:"Gruppe nur so breit wie die Buttons",ok:q<=1,detail:`Gruppe ${h(c.width)}, davon ungenutzt ${h(q)}`},{label:"Innere Ecken eckig",ok:o.every(a=>0===a),detail:`Radien an der Naht: ${o.map(h).join(", ")}`},{label:"Äußere Ecken rund",ok:p.every(a=>a>0),detail:`Radien au\xdfen: ${p.map(h).join(", ")}`}]}}},r=Object.keys(q),s=()=>Object.fromEntries(r.map(a=>[a,q[a].start])),t=new WeakSet;a.s(["FlexTaskDemo",0,function(){let[a,h]=(0,d.useState)("nav"),[i,j]=(0,d.useState)(s),[k,l]=(0,d.useState)("html"),[m,n]=(0,d.useState)(null),o=(0,d.useId)(),u=(0,d.useRef)(null),v=q[a],w=i[a],{css:x,notes:y}=function(a){let b=[],c=a;c.length>4e3&&(c=c.slice(0,4e3),b.push("Nur die ersten 4000 Zeichen werden verwendet."));let d="";for(;d!==c;)d=c,c=c.replace(/<\/style/gi,"");/<\/style/i.test(a)&&b.push("„</style“ wird entfernt."),c.includes("\\")&&(c=c.replace(/\\/g,""),b.push("Backslashes werden entfernt."));let e=c.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi,"gesperrt(").replace(/@import/gi,"@gesperrt");return e!==c&&b.push("url(), image-set() und @import sind hier gesperrt: Die Vorschau lädt nichts von außen."),{css:e,notes:b}}(w),z=`${p}
${v.base}
/* dein CSS */
${x}`,A=`${a}|${z}`,B=m?.key===A?m:null,C=(0,d.useCallback)(a=>{let b;u.current=a,t.has(a)||(t.add(a),a.addEventListener("click",a=>{let b=a.target;b&&1===b.nodeType&&b.closest("a[href]")&&a.preventDefault()}));let c=a.defaultView;if(c&&a.getElementById("pg-css")&&a.getElementById("pg-css").textContent===z){try{b=v.measure(a,c)}catch{return}n(a=>a&&a.key===A&&JSON.stringify(a.checks)===JSON.stringify(b)?a:{key:A,checks:b})}},[z,A,v]);(0,d.useEffect)(()=>{let a=0,b=()=>{window.clearTimeout(a),a=window.setTimeout(()=>u.current&&C(u.current),120)};return window.addEventListener("resize",b),()=>{window.removeEventListener("resize",b),window.clearTimeout(a)}},[C]);let D=b=>j(c=>({...c,[a]:b})),E=B?B.checks.filter(a=>!a.ok):[],F=w.trim()===v.solution.trim();return(0,b.jsxs)(g.k,{title:"Löse die Aufgabe",onReset:()=>D(v.start),controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(e.d,{label:"Aufgabe",value:a,options:r.map(a=>({value:a,label:q[a].label})),onChange:h}),(0,b.jsxs)("p",{className:"fxa-goal",children:[(0,b.jsx)("strong",{children:"Ziel:"})," ",v.goal]})]}),result:B?E.length>0?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("strong",{children:[B.checks.length-E.length," von ",B.checks.length," erfüllt."]})," ","Offen ist „",E[0].label,"“."]}):(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("strong",{className:"fxa-done",children:"✓ Alles erfüllt."})," ",F?"Findest du einen zweiten Weg?":"Vergleiche mit der Lösung."]}):"Wird gemessen …",details:[{label:"Prüfung",content:B?(0,b.jsx)("ul",{className:"fxa-list",children:B.checks.map(a=>(0,b.jsxs)("li",{className:a.ok?"fxa-item fxa-ok":"fxa-item fxa-bad",children:[(0,b.jsx)("span",{className:"fxa-mark","aria-hidden":"true",children:a.ok?"✓":"✗"}),(0,b.jsxs)("span",{children:[(0,b.jsxs)("span",{className:"fxa-label",children:[a.label,(0,b.jsx)("span",{className:"sr-only",children:a.ok?": erfüllt":": nicht erfüllt"})]}),(0,b.jsx)("span",{className:"fxa-detail",children:a.detail})]})]},a.label))}):null},{label:"HTML",content:(0,b.jsx)(g.Q,{label:"Code der Aufgabe",value:k,onChange:l,views:[{id:"html",label:"HTML",content:(0,b.jsx)(g.Y,{lang:"html",label:"HTML",code:v.html})},{id:"base",label:"Festes CSS",content:(0,b.jsx)(g.Y,{lang:"css",label:"Steht vor deinem CSS",code:`${p}
${v.base}`})}]})},{label:"Lösung",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Startcode:"})," ",v.why]}),(0,b.jsx)(g.Y,{lang:"css",label:"Musterlösung",code:v.solution}),(0,b.jsxs)("div",{className:"fxa-actions",children:[(0,b.jsx)("button",{type:"button",className:"mp-more-btn fxa-insert",onClick:()=>D(v.solution),disabled:F,children:"Lösung einsetzen"}),(0,b.jsx)(c.default,{href:v.lesson.href,children:v.lesson.text})]})]})}],children:[(0,b.jsx)(f.f,{title:`Vorschau: ${v.label}`,html:v.html,css:z,minHeight:64,onRender:C}),(0,b.jsxs)("div",{className:"fxa-field",children:[(0,b.jsx)("label",{htmlFor:o,className:"fxa-editor-label",children:"Dein CSS (der Startcode ist ein Fehlversuch)"}),(0,b.jsx)("textarea",{id:o,className:"fxa-editor",value:w,spellCheck:!1,autoCapitalize:"off",autoComplete:"off",autoCorrect:"off","aria-describedby":y.length?`${o}-notes`:void 0,onChange:a=>D(a.target.value)}),y.length>0&&(0,b.jsx)("p",{id:`${o}-notes`,className:"fxa-notes",children:y.join(" ")})]})]})}])}]);