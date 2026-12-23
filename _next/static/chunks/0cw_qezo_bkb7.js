(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,947856,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(408609),g=a.i(621885);let h=a=>`${(Math.round(10*a)/10).toString().replace(".",",")}px`,i=a=>`${h(Math.abs(a))} ${a<0?"über":"unter"}`,j=(a,b,c=1)=>Math.abs(a-b)<=c,k=a=>a.top+a.height/2,l=a=>a.left+a.width/2;function m(a){let b=a.getBoundingClientRect();return{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}}function n(a,b){let c=m(a),d=b.getComputedStyle(a),e=a=>parseFloat(d.getPropertyValue(a))||0,f=c.left+e("border-left-width")+e("padding-left"),g=c.right-e("border-right-width")-e("padding-right"),h=c.top+e("border-top-width")+e("padding-top"),i=c.bottom-e("border-bottom-width")-e("padding-bottom");return{left:f,right:g,top:h,bottom:i,width:g-f,height:i-h}}function o(a,b){let c=b.createRange();c.selectNodeContents(a);let d=c.getBoundingClientRect();return{left:d.left,right:d.right,top:d.top,bottom:d.bottom,width:d.width,height:d.height}}function p(a){return a.replace(/\[[^\]]*\]/g," ").trim().split(/\s+/).map(a=>parseFloat(a)).filter(a=>!Number.isNaN(a))}function q(a,b){let c=a.documentElement;return Math.max(b.scrollWidth-b.clientWidth,c.scrollWidth-c.clientWidth)}let r=(a,b)=>Array.from(a.querySelectorAll(b)),s=a=>0===a.length?"keine":Math.min(...a)===Math.max(...a)?h(a[0]):`${h(Math.min(...a))} bis ${h(Math.max(...a))}`,t=`*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }`,u={layout:{label:"1. Seitenlayout mit Bereichen",goal:"Bei 900px stehen Kopf und Fuß über die ganze Breite, dazwischen Navigation, Inhalt und Seitenleiste. Bei 320px steht alles untereinander.",html:`<div class="page">
  <header class="head">Kopf</header>
  <nav class="nav" aria-label="Hauptmen\xfc">Navigation</nav>
  <main class="main">Hauptinhalt: Hier steht der Artikel. Er bekommt den meisten Platz.</main>
  <aside class="side">Seitenleiste</aside>
  <footer class="foot">Fu\xdf</footer>
</div>`,base:`.page > * {
  padding: 8px 10px;
  border-radius: 6px;
}
.head,
.foot {
  color: #fff;
  background: #4b3f52;
}
.nav,
.side {
  background: #e6f2fc;
}
.main {
  min-height: 80px;
  background: #f6f1f8;
}`,start:`.page {
  display: grid;
  grid-template-columns:
    200px 1fr 200px;
  grid-template-areas:
    "head head head"
    "nav  main side"
    "foot foot foot";
  gap: 8px;
}
.head { grid-area: head; }
.nav  { grid-area: nav; }
.main { grid-area: main; }
.side { grid-area: side; }
.foot { grid-area: foot; }`,solution:`.page {
  display: grid;
  gap: 8px;
  grid-template-areas:
    "head"
    "nav"
    "main"
    "side"
    "foot";
}
@media (min-width: 40rem) {
  .page {
    grid-template-columns:
      10rem minmax(0, 1fr) 10rem;
    grid-template-areas:
      "head head head"
      "nav  main side"
      "foot foot foot";
  }
}
.head { grid-area: head; }
.nav  { grid-area: nav; }
.main { grid-area: main; }
.side { grid-area: side; }
.foot { grid-area: foot; }`,why:(0,b.jsx)(b.Fragment,{children:"Das Template ist nur für breite Fenster gebaut. Bei 320px sind die beiden 200px-Spalten zusammen schon breiter als die Vorschau. Fang mit dem einspaltigen Template an und bau es in einer Media Query um. Die Namen der Items bleiben."}),lesson:{href:"/css/grid-linien-bereiche/",text:"grid-template-areas und responsiver Umbau"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".page"),e=[".head",".nav",".main",".side",".foot"].map(b=>a.querySelector(b)),f=c(900,()=>({c:n(d,b),r:e.map(m),over:q(a,d)})),g=c(320,()=>({c:n(d,b),r:e.map(m),over:q(a,d)})),[i,k,l,o,p]=f.r,r=a=>j(a.left,f.c.left)&&j(a.right,f.c.right),s=j(k.top,l.top)&&j(l.top,o.top)&&k.right<=l.left+.5&&l.right<=o.left+.5,t=g.r.every(a=>j(a.left,g.c.left)&&j(a.right,g.c.right)),u=g.r.every((a,b)=>0===b||a.top>=g.r[b-1].bottom-.5);return[{label:"900px: Kopf und Fuß ganz breit",ok:r(i)&&r(p)&&p.top>=Math.max(k.bottom,l.bottom,o.bottom)-.5,detail:`Kopf ${h(i.width)}, Fu\xdf ${h(p.width)} von ${h(f.c.width)}`},{label:"900px: drei Bereiche nebeneinander",ok:s,detail:`links ab: Navigation ${h(k.left-f.c.left)}, Inhalt ${h(l.left-f.c.left)}, Seitenleiste ${h(o.left-f.c.left)}`},{label:"900px: Inhalt ist die breiteste Spalte",ok:l.width>k.width&&l.width>o.width,detail:`Breiten: ${h(k.width)}, ${h(l.width)}, ${h(o.width)}`},{label:"320px: alles untereinander",ok:t&&u,detail:t?u?"alle fünf so breit wie die Seite, untereinander":"eine Spalte, aber nicht in HTML-Reihenfolge":`Breiten: ${g.r.map(a=>h(a.width)).join(", ")} von ${h(g.c.width)}`},{label:"Nichts läuft über",ok:f.over<=0&&g.over<=0,detail:`\xdcberlauf: ${h(Math.max(0,g.over))} bei 320px, ${h(Math.max(0,f.over))} bei 900px`}]}},cards:{label:"2. Kartenraster",goal:"Karten sind mindestens 300px breit, so viele nebeneinander wie passen. Bei 320px füllt eine Karte die Breite. Ohne Media Query.",html:`<div class="cards">
  <article class="card"><h3>Start</h3></article>
  <article class="card"><h3>Profi</h3></article>
  <article class="card"><h3>Team</h3></article>
  <article class="card"><h3>Schule</h3></article>
  <article class="card"><h3>Verein</h3></article>
</div>`,base:`.card {
  padding: 12px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0;
  font-size: 16px;
}`,start:`.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}`,solution:`.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Bei 320px ist der Container nur 288px breit, weil die Vorschau links und rechts 16px Rand hat. Die Spalte wird trotzdem nicht schmaler als ihr Minimum von 300px. Ein Minimum von ",(0,b.jsx)("code",{children:"min(100%, 300px)"})," ist nie breiter als der Container."]}),lesson:{href:"/css/auto-fit-auto-fill/",text:"auto-fit, auto-fill und Überlauf auf schmalen Bildschirmen"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".cards"),e=r(a,".card"),f=()=>{let c=n(d,b),f=e.map(m),g=function(a,b){let c=[];for(let d of a){let a=b(d),e=c.find(b=>1>=Math.abs(b.top-a));e?e.list.push(d):c.push({top:a,list:[d]})}return c.sort((a,b)=>a.top-b.top).map(a=>a.list)}(f,a=>a.top);return{c,r:f,cols:g[0]?.length??0,over:q(a,d)}},g=c(900,f),i=c(320,f),k=g.r.map(a=>a.width),l=a.getElementById("pg-css")?.sheet,o=l?Array.from(l.cssRules).filter(a=>/^@(media|container)/i.test(a.cssText)).length:0;return[{label:"900px: Karten ab 300px, mehrere Spalten",ok:g.cols>=2&&Math.min(...k)>=299.5,detail:`${g.cols} ${1===g.cols?"Spalte":"Spalten"}, Karten ${s(k)}`},{label:"900px: alle Karten gleich breit",ok:Math.max(...k)-Math.min(...k)<=1,detail:`Unterschied: ${h(Math.max(...k)-Math.min(...k))}`},{label:"320px: eine Karte über die ganze Breite",ok:1===i.cols&&i.r.every(a=>j(a.width,i.c.width)),detail:`${i.cols} ${1===i.cols?"Spalte":"Spalten"}, Karte ${h(i.r[0].width)}, Container ${h(i.c.width)}`},{label:"Nichts läuft über",ok:g.over<=0&&i.over<=0,detail:`\xdcberlauf: ${h(Math.max(0,i.over))} bei 320px, ${h(Math.max(0,g.over))} bei 900px`},{label:"Ohne @media und @container",ok:0===o,detail:o?`${o} Regel(n) mit @media oder @container gefunden`:"keine gefunden"}]}},blowout:{label:"3. Gesprengte Spalten",goal:"Drei gleich breite Spalten, bei 900px und bei 320px. Die lange URL bricht um, und der Code scrollt in sich.",html:`<div class="cols">
  <section class="col"><h3>Kurz</h3><p>Normaler Text mit kurzen W\xf6rtern.</p></section>
  <section class="col"><h3>Link</h3><p>https://example.com/api/v2/benutzer/12345/einstellungen/benachrichtigungen</p></section>
  <section class="col"><h3>Code</h3><pre tabindex="0"><code>const result = await fetch(endpoint, { method: 'POST', body: JSON.stringify(payload) });</code></pre></section>
</div>`,base:`.col {
  padding: 10px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.col h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.col p {
  margin: 0;
}
.col pre {
  margin: 0;
  padding: 6px;
  overflow-x: auto; /* der Code-Block soll scrollen */
  background: #f6f1f8;
}`,start:`.cols {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 12px;
}`,solution:`.cols {
  display: grid;
  grid-template-columns:
    repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.col {
  overflow-wrap: anywhere;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"1fr"})," heißt ",(0,b.jsx)("code",{children:"minmax(auto, 1fr)"}),". Das Minimum ist damit die ganze URL oder die ganze Code-Zeile."," ",(0,b.jsx)("code",{children:"overflow-x: auto"})," am ",(0,b.jsx)("code",{children:"pre"})," hilft nicht, denn das Grid-Item ist die Spalte ",(0,b.jsx)("code",{children:".col"}),"."]}),lesson:{href:"/css/grid-fr-minmax/",text:"Die 1fr-Falle in fr, minmax() und repeat()"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".cols"),e=r(a,".col"),f=()=>{let b=e.map(m),c=new Set(b.map(a=>Math.round(a.left))),f=e.filter(a=>a.scrollWidth>a.clientWidth).length;return{r:b,lefts:c.size,spill:f,over:q(a,d)}},g=[];for(let a of[900,320]){let b=c(a,f),d=b.r.map(a=>a.width);g.push({label:`${a}px: drei gleich breite Spalten`,ok:3===b.lefts&&Math.max(...d)-Math.min(...d)<=1,detail:`Breiten: ${d.map(h).join(", ")}`}),g.push({label:`${a}px: nichts ragt heraus`,ok:0===b.spill&&b.over<=0,detail:`${b.spill} von 3 Spalten mit \xdcberlauf, Raster l\xe4uft ${h(Math.max(0,b.over))} \xfcber`})}let i=a.querySelector(".col pre"),j=c(900,()=>i.scrollWidth>i.clientWidth);return g.push({label:"Der Code scrollt in sich",ok:j&&"visible"!==b.getComputedStyle(i).overflowX,detail:`scrollWidth > clientWidth: ${j?"ja":"nein"}`}),g}},fullbleed:{label:"4. Full-Bleed mit Banner",goal:"Der Text steht in einer mittigen Spalte: höchstens 480px breit, mindestens 16px vom Rand. Das Banner reicht von Rand zu Rand.",html:`<div class="frame">
  <article class="post">
    <h2>Herbst in den Bergen</h2>
    <p>Die Tage werden k\xfcrzer, die Luft wird klarer. Wer fr\xfch startet, hat die Wege fast f\xfcr sich allein.</p>
    <figure class="full"><div class="banner">Banner \xfcber die ganze Breite</div></figure>
    <p>Danach geht der Text in seiner schmalen Spalte weiter, damit die Zeilen gut lesbar bleiben.</p>
  </article>
</div>`,base:`.frame {
  outline: 2px dashed #8c7799;
}
.post h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.post p {
  margin: 0 0 12px;
}
.full {
  margin: 0 0 12px;
}
.banner {
  padding: 28px 12px;
  text-align: center;
  color: #fff;
  background: linear-gradient(90deg, #1f4f8a, #c21366);
}`,start:`.post {
  max-width: 480px;
  margin-inline: auto;
}
.full {
  width: 100%;
}`,solution:`.post {
  display: grid;
  grid-template-columns:
    [full-start] minmax(16px, 1fr)
    [content-start] min(480px, 100% - 32px)
    [content-end] minmax(16px, 1fr)
    [full-end];
}
.post > * {
  grid-column: content;
}
.post > .full {
  grid-column: full;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"max-width"})," am Artikel begrenzt alles darin, auch das Banner. Mach den Artikel selbst zum Grid und benenne die Linien. Der Text liegt dann im Bereich ",(0,b.jsx)("code",{children:"content"}),", das Banner im Bereich ",(0,b.jsx)("code",{children:"full"}),"."]}),lesson:{href:"/css/grid-linien-bereiche/",text:"Linien benennen in Grid Lines und Grid Areas"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".frame"),e=r(a,".post > p, .post > h2"),f=a.querySelector(".full"),g=()=>({c:n(d,b),t:e.map(m),f:m(f),over:q(a,d)}),i=c(900,g),k=c(320,g),l=a=>Math.min(...a.t.map(b=>b.left-a.c.left)),o=a=>Math.min(...a.t.map(b=>a.c.right-b.right)),p=Math.max(...i.t.map(a=>a.width)),s=a=>j(a.f.left,a.c.left)&&j(a.f.right,a.c.right);return[{label:"900px: Text bis 480px und mittig",ok:p<=480.5&&j(l(i),o(i)),detail:`Textbreite bis ${h(p)}, Abstand links ${h(l(i))}, rechts ${h(o(i))}`},{label:"900px: Banner von Rand zu Rand",ok:s(i),detail:`Banner ${h(i.f.width)} von ${h(i.c.width)}`},{label:"320px: Text mind. 16px vom Rand",ok:l(k)>=15.5&&o(k)>=15.5,detail:`Abstand links ${h(l(k))}, rechts ${h(o(k))}`},{label:"320px: Banner von Rand zu Rand",ok:s(k),detail:`Banner ${h(k.f.width)} von ${h(k.c.width)}`},{label:"Nichts läuft über",ok:i.over<=0&&k.over<=0,detail:`\xdcberlauf: ${h(Math.max(0,k.over))} bei 320px, ${h(Math.max(0,i.over))} bei 900px`}]}},hero:{label:"5. Hero: Text über dem Bild",goal:"Das Bild füllt den ganzen Hero, und der Text liegt unten darauf. Auch bei 320px ragt der Text nicht heraus.",html:`<section class="hero" aria-labelledby="hero-title">
  <div class="hero-img" role="img" aria-label="Farbverlauf als Platzhalter f\xfcr ein Foto"></div>
  <div class="hero-text">
    <h2 id="hero-title">Wandern im Herbst</h2>
    <p>Zehn Touren f\xfcr klare Tage: vom kurzen Rundweg am See bis zur langen Gratwanderung mit H\xfctte, Einkehr und Sonnenuntergang \xfcber dem Tal. Dazu Tipps f\xfcr Kleidung, Proviant und die richtige Startzeit.</p>
  </div>
</section>
<p class="next">Hier beginnt der n\xe4chste Abschnitt.</p>`,base:`.hero-img {
  min-height: 140px;
  background: linear-gradient(160deg, #f0b35a, #c21366 60%, #1f4f8a);
}
.hero-text {
  padding: 12px 16px;
  color: #fff;
  background: rgb(30 18 38 / 0.82);
}
.hero-text h2 {
  margin: 0 0 4px;
  font-size: 20px;
}
.hero-text p {
  margin: 0;
}
.next {
  margin: 12px 0 0;
}`,start:`.hero {
  position: relative;
}
.hero-text {
  position: absolute;
  bottom: 0;
  left: 0;
  right: 0;
}`,solution:`.hero {
  display: grid;
}
.hero-img,
.hero-text {
  grid-area: 1 / 1;
}
.hero-text {
  align-self: end;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"position: absolute"})," nimmt den Text aus dem Fluss. Der Hero ist dann nur so hoch wie das Bild. Bei 320px ist der Text höher und ragt oben heraus. Leg Bild und Text in dieselbe Grid-Zelle, dann bestimmen beide die Höhe."]}),lesson:{href:"/css/grid-linien-bereiche/",text:"Überlappen und z-index in Grid Lines und Grid Areas"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".hero"),e=a.querySelector(".hero-img"),f=a.querySelector(".hero-text"),g=a.querySelector(".next"),n=()=>{let c=m(f),h=a.elementFromPoint(l(c),k(c)),i=m(f.lastElementChild??f).bottom+(parseFloat(b.getComputedStyle(f).paddingBottom)||0);return{h:m(d),i:m(e),t:c,textBottom:i,n:m(g),visible:!!h&&!!h.closest(".hero-text")}},o=[];for(let a of[900,320]){let b=c(a,n);o.push({label:`${a}px: Bild f\xfcllt den Hero`,ok:j(b.i.top,b.h.top)&&j(b.i.bottom,b.h.bottom)&&j(b.i.width,b.h.width),detail:`Bild ${h(b.i.width)} \xd7 ${h(b.i.height)}, Hero ${h(b.h.width)} \xd7 ${h(b.h.height)}`}),o.push({label:`${a}px: Text unten im Bild`,ok:j(b.t.bottom,b.i.bottom)&&j(b.textBottom,b.i.bottom,1.5)&&j(b.t.left,b.i.left)&&j(b.t.right,b.i.right)&&b.t.top>=b.i.top-.5,detail:`Text beginnt ${i(b.t.top-b.i.top)} der Bildoberkante und endet ${i(b.textBottom-b.i.bottom)} der Bildunterkante`}),o.push({label:`${a}px: Text verdeckt nichts`,ok:b.visible&&b.n.top>=b.h.bottom-.5&&b.t.bottom<=b.n.top+.5,detail:`${b.visible?"Text liegt oben":"Text ist verdeckt"}, Abstand Hero → Abschnitt ${h(b.n.top-b.h.bottom)}`})}return o}},form:{label:"6. Formular in zwei Spalten",goal:"Die Label-Spalte ist so breit wie das längste Label. Labels stehen mittig neben den Feldern, der Button schmal unter den Feldern.",html:`<form class="form" action="#" aria-label="Kontakt">
  <label for="gtk-name">Name</label>
  <input id="gtk-name" type="text" autocomplete="name">
  <label for="gtk-mail">E-Mail-Adresse</label>
  <input id="gtk-mail" type="email" autocomplete="email">
  <label for="gtk-tel">Telefon</label>
  <input id="gtk-tel" type="tel" autocomplete="tel">
  <button type="button">Speichern</button>
</form>`,base:`.form input {
  padding: 8px;
  border: 1px solid #8c7799;
  border-radius: 6px;
}
.form button {
  padding: 6px 14px;
  border: 0;
  border-radius: 6px;
  color: #fff;
  background: #1f4f8a;
}`,start:`.form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 8px 12px;
}`,solution:`.form {
  display: grid;
  grid-template-columns:
    max-content minmax(0, 1fr);
  gap: 8px 12px;
  align-items: center;
}
.form button {
  grid-column: 2;
  justify-self: start;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"1fr 1fr"})," teilt den Platz in zwei Hälften. Der Button rutscht in die nächste freie Zelle, und die liegt unter den Labels. Jedes Label ist so hoch wie sein Feld, deshalb steht der Text oben."]}),lesson:{href:"/css/intrinsische-groessen/",text:"max-content in Intrinsische Größen"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".form"),e=r(a,".form label"),f=r(a,".form input"),g=a.querySelector(".form button"),i=()=>({c:n(d,b),col0:p(b.getComputedStyle(d).gridTemplateColumns)[0]??0,lt:e.map(b=>o(b,a)),lr:e.map(m),ir:f.map(m),b:m(g),over:q(a,d)}),l=c(900,i),t=c(320,i),u=a=>Math.max(...a.lt.map(a=>a.width)),v=a=>1.5>=Math.abs(a.col0-u(a)),w=l.ir.map(a=>a.left),x=Math.max(...w)-Math.min(...w)<=.5&&l.ir.every(a=>j(a.right,l.c.right))&&Math.min(...w)>=Math.max(...l.lr.map(a=>a.right))-.5,y=l.lt.map((a,b)=>k(a)-k(l.ir[b]));return[{label:"900px: Label-Spalte genau passend",ok:v(l),detail:`erste Spalte ${h(l.col0)}, l\xe4ngstes Label ${h(u(l))}`},{label:"900px: Felder reichen bis zum Rand",ok:x,detail:`Felder ab ${s(w.map(a=>a-l.c.left))}, Abstand zum rechten Rand ${s(l.ir.map(a=>l.c.right-a.right))}`},{label:"900px: Labels mittig neben dem Feld",ok:y.every(a=>1.5>=Math.abs(a)),detail:`Versatz Textmitte − Feldmitte: ${y.map(h).join(", ")}`},{label:"900px: Button schmal unter den Feldern",ok:j(l.b.left,l.ir[0].left)&&l.b.width<l.ir[0].width-1,detail:`Button ab ${h(l.b.left-l.c.left)} (Felder ab ${h(l.ir[0].left-l.c.left)}), Breite ${h(l.b.width)}`},{label:"320px: passt, nichts läuft über",ok:v(t)&&t.over<=0,detail:`erste Spalte ${h(t.col0)}, \xdcberlauf ${h(Math.max(0,t.over))}`}]}},dashboard:{label:"7. Dashboard mit Kacheln",goal:"Bei 900px vier Spalten: Breite Kacheln belegen zwei Spalten, die hohe zwei Zeilen, ohne Löcher. Bei 320px eine Spalte.",html:`<div class="dash">
  <section class="tile tall">Umsatz</section>
  <section class="tile wide">Besucher pro Tag</section>
  <section class="tile">Fehler</section>
  <section class="tile">Tickets</section>
  <section class="tile">Ladezeit</section>
  <section class="tile">Abos</section>
  <section class="tile wide">Letzte Bestellungen</section>
  <section class="tile wide">Lagerbestand</section>
</div>`,base:`.tile {
  min-height: 44px;
  padding: 8px 10px;
  border-radius: 8px;
  font-weight: 600;
  background: #e6f2fc;
}
.tall {
  background: #fde7c8;
}
.wide {
  background: #d4f0cf;
}`,start:`.dash {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}
.wide { grid-column: span 2; }
.tall { grid-row: span 2; }`,solution:`.dash {
  display: grid;
  gap: 12px;
}
@media (min-width: 40rem) {
  .dash {
    grid-template-columns:
      repeat(4, minmax(0, 1fr));
  }
  .wide { grid-column: span 2; }
  .tall { grid-row: span 2; }
}`,why:(0,b.jsxs)(b.Fragment,{children:["Bei 320px passt nur eine Spalte. ",(0,b.jsx)("code",{children:"span 2"})," verlangt aber zwei, und der Browser fügt eine implizite Spalte an. Die Spans gehören deshalb in die Media Query."]}),lesson:{href:"/css/grid-auto-flow-ausrichtung/",text:"Implizite Spuren in grid-auto-flow und Ausrichtung"},widths:[320,900],measure(a,b,c){let d=a.querySelector(".dash"),e=r(a,".tile"),f=()=>{let c=b.getComputedStyle(d);return{c:n(d,b),cols:p(c.gridTemplateColumns),rowsT:p(c.gridTemplateRows),cg:parseFloat(c.columnGap)||0,rg:parseFloat(c.rowGap)||0,r:e.map(m),wide:r(a,".wide").map(m),tall:m(a.querySelector(".tall")),over:q(a,d)}},g=c(900,f),i=c(320,f),k=g.cols.length?g.cols.reduce((a,b)=>a+b,0)/g.cols.length:0,l=g.wide.every(a=>j(a.width,2*k+g.cg,1.5)),o=g.c.top,t=g.rowsT.map(a=>{let b=o;return o+=a+g.rg,b}).findIndex(a=>j(a,g.tall.top,1.5)),u=t>=0&&t+1<g.rowsT.length&&j(g.tall.height,g.rowsT[t]+g.rg+g.rowsT[t+1],1.5),v=g.cols.reduce((a,b)=>a+b,0)+g.cg*(g.cols.length-1),w=g.rowsT.reduce((a,b)=>a+b,0)+g.rg*(g.rowsT.length-1),x=g.r.reduce((a,b)=>a+(b.width+g.cg)*(b.height+g.rg),0),y=(v+g.cg)*(w+g.rg),z=y>0?1-x/y:1;return[{label:"900px: vier Spalten",ok:4===g.cols.length,detail:`Spuren: ${g.cols.map(h).join(", ")||"keine"}`},{label:"900px: breite und hohe Kacheln stimmen",ok:l&&u,detail:`breite Kacheln ${s(g.wide.map(a=>a.width))} (2 Spalten: ${h(2*k+g.cg)}), hohe ${h(g.tall.height)}`},{label:"900px: keine Löcher",ok:.005>=Math.abs(z),detail:`${g.cols.length} \xd7 ${g.rowsT.length} Zellen, ${Math.round(100*Math.max(0,z))} % der Fl\xe4che leer`},{label:"320px: eine Spalte, volle Breite",ok:1===i.cols.length&&i.r.every(a=>j(a.width,i.c.width)),detail:`Spuren: ${i.cols.map(h).join(", ")||"keine"}, Kacheln ${s(i.r.map(a=>a.width))}`},{label:"Nichts läuft über",ok:g.over<=0&&i.over<=0,detail:`\xdcberlauf: ${h(Math.max(0,i.over))} bei 320px, ${h(Math.max(0,g.over))} bei 900px`}]}},center:{label:"9. Als Gruppe zentrieren",goal:"Ladekreis und Text stehen zusammen in der Mitte, direkt untereinander mit 8px Abstand.",html:`<div class="stage">
  <div class="spinner" aria-hidden="true"></div>
  <p class="msg">L\xe4dt …</p>
</div>`,base:`.stage {
  height: 180px;
  border: 2px dashed #8c7799;
}
.spinner {
  width: 32px;
  height: 32px;
  border: 4px solid #d9cfe0;
  border-top-color: #1f4f8a;
  border-radius: 50%;
}
.msg {
  margin: 0;
}`,start:`.stage {
  display: grid;
  place-items: center;
  gap: 8px;
}`,solution:`.stage {
  display: grid;
  place-content: center;
  justify-items: center;
  gap: 8px;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"place-items: center"})," zentriert jedes Item in seiner eigenen Zeile. Die beiden Zeilen teilen sich die ganze Höhe, und die Gruppe fällt auseinander. Du musst die Spuren in die Mitte schieben, nicht die Items."]}),lesson:{href:"/css/grid-auto-flow-ausrichtung/",text:"Zwei Ebenen der Ausrichtung"},widths:[320],measure(a,b,c){let d=a.querySelector(".stage");return c(320,()=>{let c=n(d,b),e=m(a.querySelector(".spinner")),f=a.querySelector(".msg"),g=m(f),i=o(f,a),k=g.top-e.bottom,p=e.top-c.top,q=c.bottom-g.bottom;return[{label:"Beide waagerecht mittig",ok:j(l(e),l(c))&&j(l(i),l(c)),detail:`Versatz zur Mitte: Ladekreis ${h(l(e)-l(c))}, Text ${h(l(i)-l(c))}`},{label:"8px Abstand dazwischen",ok:j(k,8,1),detail:`Abstand Ladekreis → Text: ${h(k)}`},{label:"Gruppe senkrecht mittig",ok:j(p,q,1),detail:`oben ${h(p)}, unten ${h(q)}`},{label:"Ladekreis bleibt 32 × 32 px",ok:j(e.width,32,.5)&&j(e.height,32,.5),detail:`gemessen: ${h(e.width)} \xd7 ${h(e.height)}`}]})}},sticky:{label:"10. Sticky-Seitenleiste",goal:"Das Inhaltsverzeichnis steht rechts neben dem Text und bleibt beim Scrollen oben stehen.",html:`<div class="scroller" tabindex="0" role="region" aria-label="Artikel, scrollbar">
  <div class="layout">
    <article class="content">
      <h2>Artikel</h2>
      <p>Abschnitt 1: Ein paar S\xe4tze Text, damit der Artikel lang wird.</p>
      <p>Abschnitt 2: Noch mehr Text, damit es etwas zu scrollen gibt.</p>
      <p>Abschnitt 3: Die Seitenleiste soll dabei sichtbar bleiben.</p>
      <p>Abschnitt 4: Genau daf\xfcr gibt es position: sticky.</p>
      <p>Abschnitt 5: Im Grid gibt es dabei eine Falle.</p>
      <p>Abschnitt 6: Sie hat mit der H\xf6he des Items zu tun.</p>
      <p>Abschnitt 7: Grid-Items werden standardm\xe4\xdfig gestreckt.</p>
      <p>Abschnitt 8: Dann ist die Leiste so hoch wie der Artikel.</p>
      <p>Abschnitt 9: Und ein Sticky-Element braucht Platz zum Wandern.</p>
      <p>Abschnitt 10: Den bekommt es mit align-self.</p>
      <p>Abschnitt 11: Fast geschafft.</p>
      <p>Abschnitt 12: Ende des Artikels.</p>
    </article>
    <aside class="toc" aria-label="Inhalt">
      <p class="toc-title">Inhalt</p>
      <p>Abschnitt 1</p>
      <p>Abschnitt 7</p>
      <p>Abschnitt 12</p>
    </aside>
  </div>
</div>`,base:`.scroller {
  height: 200px;
  overflow-y: auto;
  border: 2px dashed #8c7799;
}
.layout {
  padding: 8px;
}
.content h2 {
  margin: 0 0 8px;
  font-size: 20px;
}
.content p {
  margin: 0 0 12px;
}
.toc {
  padding: 8px 10px;
  border-radius: 8px;
  font-size: 14px;
  background: #e6f2fc;
}
.toc p {
  margin: 0 0 4px;
}
.toc .toc-title {
  font-weight: 700;
}`,start:`.layout {
  display: grid;
  grid-template-columns:
    minmax(0, 1fr) 7rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
}`,solution:`.layout {
  display: grid;
  grid-template-columns:
    minmax(0, 1fr) 7rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
  align-self: start;
}`,why:(0,b.jsx)(b.Fragment,{children:"Grid-Items werden auf die Höhe ihrer Zeile gestreckt. Die Leiste ist so hoch wie der ganze Artikel und hat keinen Platz zum Wandern. Mach sie nur so hoch wie ihren Inhalt."}),lesson:{href:"/css/sticky/",text:"position: sticky, Typische Einsätze"},widths:[320],measure(a,b,c){let d=a.querySelector(".scroller"),e=a.querySelector(".toc"),f=a.querySelector(".content");return c(320,()=>{let a=d.scrollTop;d.scrollTop=0;let c=m(e),g=m(f);d.scrollTop=200;let k=d.scrollTop,l=n(d,b),o=m(d).top+(parseFloat(b.getComputedStyle(d).borderTopWidth)||0),p=m(e);d.scrollTop=a;let q=parseFloat(b.getComputedStyle(e).top),r=o+(Number.isNaN(q)?0:q);return[{label:"Verzeichnis rechts neben dem Text",ok:c.left>=g.right-.5&&c.right<=l.right+.5&&c.top<g.bottom,detail:`Abstand Text → Leiste ${h(c.left-g.right)}`},{label:"Leiste nicht so hoch wie der Artikel",ok:c.height<g.height-1,detail:`Leiste ${h(c.height)}, Artikel ${h(g.height)}`},{label:"Klebt beim Scrollen oben",ok:k>100&&j(p.top,r,1),detail:`nach ${h(k)} Scrollen: Leiste ${i(p.top-o)} der Oberkante (Ziel: ${h(r-o)})`}]})}}},v=Object.keys(u),w=()=>Object.fromEntries(v.map(a=>[a,u[a].start]));function x({width:a,children:c}){let e=(0,d.useRef)(null),f=(0,d.useRef)(null),[g,h]=(0,d.useState)({scale:1,height:200,x:0});return(0,d.useEffect)(()=>{if(!e.current||!f.current)return;let b=new ResizeObserver(()=>{let b=e.current?.clientWidth??0,c=f.current?.offsetHeight??0;if(!b||!c)return;let d=Math.min(1,(b-2)/a,(b>420?340:210)/c);h({scale:d,height:Math.ceil(c*d)+2,x:Math.max(0,(b-2-a*d)/2)})});return b.observe(e.current),b.observe(f.current),()=>b.disconnect()},[a]),(0,b.jsx)("div",{ref:e,className:"gtk-stage",style:{height:g.height},children:(0,b.jsx)("div",{ref:f,className:"gtk-page",style:{width:a,transform:`translateX(${g.x}px) scale(${g.scale})`},children:c})})}a.s(["GridTaskDemo",0,function(){let[a,h]=(0,d.useState)("layout"),[i,j]=(0,d.useState)(w),[k,l]=(0,d.useState)("css"),[m,n]=(0,d.useState)(null),o=(0,d.useId)(),p=u[a],q=i[a],{css:r,notes:s}=function(a){let b=[],c=a;c.length>4e3&&(c=c.slice(0,4e3),b.push("Nur die ersten 4000 Zeichen werden verwendet."));let d="";for(;d!==c;)d=c,c=c.replace(/<\/style/gi,"");/<\/style/i.test(a)&&b.push("„</style“ wird entfernt."),c.includes("\\")&&(c=c.replace(/\\/g,""),b.push("Backslashes werden entfernt."));let e=c.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi,"gesperrt(").replace(/@import/gi,"@gesperrt");return e!==c&&b.push("url(), image-set() und @import sind gesperrt. Die Vorschau lädt nichts von außen."),{css:e,notes:b}}(q),y=`${t}
${p.base}
/* dein CSS */
${r}`,z=`${a}|${y}`,A=m?.key===z?m:null,B=(0,d.useCallback)(a=>{let b,c=a.defaultView;if(c&&a.getElementById("pg-css")?.textContent===y){try{b=p.measure(a,c,(b,c)=>{let d=a.defaultView?.frameElement;if(!d)return c();let e=d.style.width,f=d.style.height;d.style.width=`${b}px`,d.style.height="2400px",d.getBoundingClientRect();try{return c()}finally{d.style.width=e,d.style.height=f,d.getBoundingClientRect()}})}catch{return}n(a=>a&&a.key===z&&JSON.stringify(a.checks)===JSON.stringify(b)?a:{key:z,checks:b})}},[y,z,p]),C=b=>j(c=>({...c,[a]:b})),D=a=>{h(a),l("css")},E=A?A.checks.filter(a=>a.ok).length:0,F=A?.checks.find(a=>!a.ok);return(0,b.jsx)(g.k,{title:"Löse die Aufgabe",task:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("strong",{children:"Ziel:"})," ",p.goal]}),onReset:()=>{j(w()),D("layout")},controls:(0,b.jsx)(e.d,{label:"Aufgabe",value:a,options:v.map(a=>({value:a,label:u[a].label})),onChange:D}),result:A?F?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("strong",{children:[E," von ",A.checks.length," erfüllt."]})," ","Noch offen: „",F.label,"“"]}):(0,b.jsxs)("strong",{children:["Geschafft! Alle ",A.checks.length," Bedingungen sind erfüllt."]}):"Wird gemessen …",details:[{label:"Tipp",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Warum der Startcode scheitert:"})," ",p.why]}),(0,b.jsxs)("p",{className:"gtk-lesson",children:["Mehr dazu: ",(0,b.jsx)(c.default,{href:p.lesson.href,children:p.lesson.text})]})]})},{label:"Lösung",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(g.Y,{lang:"css",code:p.solution,label:"Musterlösung"}),(0,b.jsxs)("div",{className:"gtk-actions",children:[(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>C(p.solution),disabled:q===p.solution,children:"Einsetzen"}),(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>C(p.start),disabled:q===p.start,children:"Startcode"})]})]})},{label:"HTML",content:(0,b.jsxs)("div",{className:"gtk-given",children:[(0,b.jsx)(g.Y,{lang:"html",code:p.html,label:"HTML der Aufgabe"}),(0,b.jsx)(g.Y,{lang:"css",code:p.base,label:"Fester Grundstil"})]})}],children:(0,b.jsx)(g.Q,{label:"Ansicht",value:k,onChange:l,views:[{id:"css",label:"Dein CSS",content:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("label",{htmlFor:o,className:"sr-only",children:"Dein CSS für die Aufgabe"}),(0,b.jsx)("textarea",{id:o,className:"gtk-editor",value:q,spellCheck:!1,autoCapitalize:"off",autoComplete:"off",autoCorrect:"off","aria-describedby":s.length?`${o}-notes`:void 0,onChange:a=>C(a.target.value)}),s.length>0&&(0,b.jsx)("p",{id:`${o}-notes`,className:"gtk-notes",children:s.join(" ")})]})},...p.widths.map(a=>({id:`${a}`,label:`${a}px`,content:(0,b.jsx)(x,{width:a,children:(0,b.jsx)(f.f,{title:`Vorschau bei ${a}px: ${p.label}`,html:p.html,css:y,minHeight:100,onRender:320===a?B:void 0})})})),{id:"check",label:"Prüfung",content:(0,b.jsx)("ul",{className:"gtk-list",children:(A?.checks??[]).map(a=>(0,b.jsx)("li",{children:(0,b.jsxs)("details",{name:`${o}-check`,className:a.ok?"gtk-item gtk-ok":"gtk-item gtk-bad",children:[(0,b.jsxs)("summary",{children:[(0,b.jsx)("span",{className:"gtk-mark","aria-hidden":"true",children:a.ok?"✓":"✗"}),(0,b.jsx)("span",{className:"sr-only",children:a.ok?"Erfüllt: ":"Offen: "}),a.label]}),(0,b.jsx)("p",{className:"gtk-detail",children:a.detail})]})},a.label))},a)}]})})}])}]);