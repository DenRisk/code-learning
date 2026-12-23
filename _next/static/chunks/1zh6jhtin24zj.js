(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,278650,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(590442),g=a.i(408609),h=a.i(808709);let i=a=>`${(Math.round(10*a)/10).toString().replace(".",",")}px`,j=(a,b,c=1)=>Math.abs(a-b)<=c,k=a=>a.top+a.height/2,l=a=>a.left+a.width/2;function m(a){let b=a.getBoundingClientRect();return{left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}}function n(a,b){let c=m(a),d=b.getComputedStyle(a),e=a=>parseFloat(d.getPropertyValue(a))||0,f=c.left+e("border-left-width")+e("padding-left"),g=c.right-e("border-right-width")-e("padding-right"),h=c.top+e("border-top-width")+e("padding-top"),i=c.bottom-e("border-bottom-width")-e("padding-bottom");return{left:f,right:g,top:h,bottom:i,width:g-f,height:i-h}}function o(a,b){let c=b.createRange();c.selectNodeContents(a);let d=c.getBoundingClientRect();return{left:d.left,right:d.right,top:d.top,bottom:d.bottom,width:d.width,height:d.height}}function p(a){return a.replace(/\[[^\]]*\]/g," ").trim().split(/\s+/).map(a=>parseFloat(a)).filter(a=>!Number.isNaN(a))}function q(a,b){let c=a.documentElement;return Math.max(b.scrollWidth-b.clientWidth,c.scrollWidth-c.clientWidth)}let r=(a,b)=>Array.from(a.querySelectorAll(b)),s=a=>0===a.length?"keine":Math.min(...a)===Math.max(...a)?i(a[0]):`${i(Math.min(...a))} bis ${i(Math.max(...a))}`,t=`*, *::before, *::after { box-sizing: border-box; }
button, input { font: inherit; }`,u={layout:{label:"1. Seitenlayout mit Bereichen",goal:(0,b.jsx)(b.Fragment,{children:"Bei 900px: Kopf und Fuß über die ganze Breite, dazwischen Navigation links, Inhalt in der Mitte (breiteste Spalte), Seitenleiste rechts. Bei 320px: alles in einer Spalte, in der Reihenfolge des HTML. Nichts läuft waagerecht über."}),html:`<div class="page">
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
  min-height: 120px;
  background: #f6f1f8;
}`,start:`.page {
  display: grid;
  grid-template-columns: 200px 1fr 200px;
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
    grid-template-columns: 10rem minmax(0, 1fr) 10rem;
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
.foot { grid-area: foot; }`,why:(0,b.jsxs)(b.Fragment,{children:["Das Template ist nur für breite Fenster gebaut. Bei 320px bleiben drei Spalten, und die beiden festen 200px-Spalten sind zusammen schon breiter als die Vorschau. Die Mitte hat mit ",(0,b.jsx)("code",{children:"1fr"})," außerdem ein automatisches Minimum. Mobile first heißt: erst das einspaltige Template, die Media Query baut es für breite Fenster um. Die Items behalten ihre Namen."]}),lesson:{href:"/css/grid-linien-bereiche/",text:"grid-template-areas und responsiver Umbau"},minHeight:280,widths:[900,320],measure(a,b,c){let d=a.querySelector(".page"),e=[".head",".nav",".main",".side",".foot"].map(b=>a.querySelector(b)),f=c(900,()=>({c:n(d,b),r:e.map(m),over:q(a,d)})),g=c(320,()=>({c:n(d,b),r:e.map(m),over:q(a,d)})),[h,k,l,o,p]=f.r,r=a=>j(a.left,f.c.left)&&j(a.right,f.c.right),s=j(k.top,l.top)&&j(l.top,o.top)&&k.right<=l.left+.5&&l.right<=o.left+.5,t=g.r.every(a=>j(a.left,g.c.left)&&j(a.right,g.c.right)),u=g.r.every((a,b)=>0===b||a.top>=g.r[b-1].bottom-.5);return[{label:"900px: Kopf und Fuß über die ganze Breite",ok:r(h)&&r(p)&&p.top>=Math.max(k.bottom,l.bottom,o.bottom)-.5,detail:`Kopf ${i(h.width)}, Fu\xdf ${i(p.width)} von ${i(f.c.width)}`},{label:"900px: Navigation | Inhalt | Seitenleiste",ok:s,detail:`links ab: Navigation ${i(k.left-f.c.left)}, Inhalt ${i(l.left-f.c.left)}, Seitenleiste ${i(o.left-f.c.left)}`},{label:"900px: Inhalt ist die breiteste Spalte",ok:l.width>k.width&&l.width>o.width,detail:`Breiten: ${i(k.width)}, ${i(l.width)}, ${i(o.width)}`},{label:"320px: eine Spalte in HTML-Reihenfolge",ok:t&&u,detail:t?u?"alle fünf so breit wie die Seite, untereinander":"eine Spalte, aber nicht in HTML-Reihenfolge":`Breiten: ${g.r.map(a=>i(a.width)).join(", ")} von ${i(g.c.width)}`},{label:"900px: nichts läuft über",ok:f.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,f.over))}`},{label:"320px: nichts läuft über",ok:g.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,g.over))}`}]}},cards:{label:"2. Kartenraster ohne Media Query",goal:(0,b.jsxs)(b.Fragment,{children:["Die Karten sind mindestens 300px breit und alle gleich breit. Es stehen so viele nebeneinander, wie passen. Ist die Vorschau schmaler als 300px plus Rand, füllt eine Karte die Breite, ohne überzulaufen. Ohne ",(0,b.jsx)("code",{children:"@media"})," und"," ",(0,b.jsx)("code",{children:"@container"}),"."]}),html:`<div class="cards">
  <article class="card"><h3>Start</h3><p>F\xfcr den Einstieg.</p></article>
  <article class="card"><h3>Profi</h3><p>Mehr Projekte und mehr Speicher.</p></article>
  <article class="card"><h3>Team</h3><p>F\xfcr Gruppen.</p></article>
  <article class="card"><h3>Schule</h3><p>F\xfcr Klassen und Kurse.</p></article>
  <article class="card"><h3>Verein</h3><p>F\xfcr Ehrenamtliche.</p></article>
</div>`,base:`.card {
  padding: 12px;
  border: 2px solid #d9cfe0;
  border-radius: 8px;
}
.card h3 {
  margin: 0 0 4px;
  font-size: 16px;
}
.card p {
  margin: 0;
  font-size: 14px;
}`,start:`.cards {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 16px;
}`,solution:`.cards {
  display: grid;
  grid-template-columns:
    repeat(auto-fill, minmax(min(100%, 300px), 1fr));
  gap: 16px;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Bei 900px passt alles. Bei 320px ist der Container nur 288px breit (16px Rand der Vorschau auf jeder Seite). Laut Spezifikation gibt es dann trotzdem eine Spur, und die wird nicht schmaler als ihr Minimum von 300px. Die Karte ragt heraus."," ",(0,b.jsx)("code",{children:"min(100%, 300px)"})," im Minimum ist nie breiter als der Container."]}),lesson:{href:"/css/auto-fit-auto-fill/",text:"auto-fit, auto-fill und Überlauf auf schmalen Bildschirmen"},minHeight:200,widths:[900,320],measure(a,b,c){let d=a.querySelector(".cards"),e=r(a,".card"),f=()=>{let c=n(d,b),f=e.map(m),g=function(a,b){let c=[];for(let d of a){let a=b(d),e=c.find(b=>1>=Math.abs(b.top-a));e?e.list.push(d):c.push({top:a,list:[d]})}return c.sort((a,b)=>a.top-b.top).map(a=>a.list)}(f,a=>a.top);return{c,r:f,cols:g[0]?.length??0,over:q(a,d)}},g=c(900,f),h=c(320,f),k=g.r.map(a=>a.width),l=a.getElementById("pg-css")?.sheet,o=l?Array.from(l.cssRules).filter(a=>/^@(media|container)/i.test(a.cssText)).length:0;return[{label:"900px: mehrere Spalten, jede Karte mind. 300px",ok:g.cols>=2&&Math.min(...k)>=299.5,detail:`${g.cols} ${1===g.cols?"Spalte":"Spalten"}, Karten ${s(k)}`},{label:"900px: alle Karten gleich breit",ok:Math.max(...k)-Math.min(...k)<=1,detail:`Unterschied: ${i(Math.max(...k)-Math.min(...k))}`},{label:"320px: eine Spalte, Karte so breit wie der Container",ok:1===h.cols&&h.r.every(a=>j(a.width,h.c.width)),detail:`${h.cols} ${1===h.cols?"Spalte":"Spalten"}, Karte ${i(h.r[0].width)}, Container ${i(h.c.width)}`},{label:"900px: nichts läuft über",ok:g.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,g.over))}`},{label:"320px: nichts läuft über",ok:h.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,h.over))}`},{label:"Ohne @media und @container",ok:0===o,detail:o?`${o} Regel(n) mit @media oder @container gefunden`:"keine gefunden"}]}},blowout:{label:"3. Spalten gesprengt (1fr und langer Inhalt)",goal:(0,b.jsx)(b.Fragment,{children:"Drei gleich breite Spalten, bei 900px und bei 320px. Die lange URL bricht in ihrer Spalte um, der Code-Block scrollt in sich. Nichts ragt aus seiner Spalte oder aus dem Raster."}),html:`<div class="cols">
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
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}
.col {
  overflow-wrap: anywhere;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"1fr"})," heißt ",(0,b.jsx)("code",{children:"minmax(auto, 1fr)"}),". Das ",(0,b.jsx)("code",{children:"auto"}),"-Minimum ist die Mindestbreite des Inhalts: die ganze URL (ein einziges „Wort“) und die ganze Code-Zeile. ",(0,b.jsx)("code",{children:"overflow-x: auto"})," am ",(0,b.jsx)("code",{children:"pre"})," hilft nicht, weil das ",(0,b.jsx)("code",{children:"pre"})," kein Grid-Item ist. Die Spalte ",(0,b.jsx)("code",{children:".col"})," ist das Item, und ihr Inhalt zählt voll mit."]}),lesson:{href:"/css/grid-fr-minmax/",text:"Die 1fr-Falle in fr, minmax() und repeat()"},minHeight:200,widths:[900,320],measure(a,b,c){let d=a.querySelector(".cols"),e=r(a,".col"),f=()=>{let b=e.map(m),c=new Set(b.map(a=>Math.round(a.left))),f=e.filter(a=>a.scrollWidth>a.clientWidth).length;return{r:b,lefts:c.size,spill:f,over:q(a,d)}},g=[];for(let a of[900,320]){let b=c(a,f),d=b.r.map(a=>a.width);g.push({label:`${a}px: drei gleich breite Spalten`,ok:3===b.lefts&&Math.max(...d)-Math.min(...d)<=1,detail:`Breiten: ${d.map(i).join(", ")}`}),g.push({label:`${a}px: Inhalt bleibt in seiner Spalte`,ok:0===b.spill,detail:b.spill?`${b.spill} von 3 Spalten mit \xdcberlauf (scrollWidth > clientWidth)`:"kein Überlauf in den Spalten"}),g.push({label:`${a}px: Raster l\xe4uft nicht \xfcber`,ok:b.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,b.over))}`})}let h=a.querySelector(".col pre"),j=c(900,()=>h.scrollWidth>h.clientWidth);return g.push({label:"Code-Block scrollt in sich (900px)",ok:j&&"visible"!==b.getComputedStyle(h).overflowX,detail:`scrollWidth > clientWidth: ${j?"ja":"nein"}`}),g}},fullbleed:{label:"4. Full-Bleed: Textspalte mit breitem Banner",goal:(0,b.jsx)(b.Fragment,{children:"Der Text steht in einer mittigen Spalte von höchstens 480px. Auf schmalen Bildschirmen hält er mindestens 16px Abstand zum gestrichelten Rahmen. Das Banner reicht bei jeder Breite von Rand zu Rand des Rahmens. Ohne Extra-Wrapper im HTML."}),html:`<div class="frame">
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"max-width"})," am Artikel begrenzt ",(0,b.jsx)("em",{children:"alles"})," darin, auch das Banner. ",(0,b.jsx)("code",{children:"width: 100%"})," bezieht sich auf den schon schmalen Artikel. Außerdem fehlt bei 320px der Abstand zum Rand. Mit benannten Linien wird der Artikel selbst zum Grid: Der Text liegt im Bereich ",(0,b.jsx)("code",{children:"content"}),", das Banner im Bereich ",(0,b.jsx)("code",{children:"full"}),". Beide Bereiche entstehen aus den Linien ",(0,b.jsx)("code",{children:"content-start"}),"/",(0,b.jsx)("code",{children:"content-end"})," und ",(0,b.jsx)("code",{children:"full-start"}),"/",(0,b.jsx)("code",{children:"full-end"}),"."]}),lesson:{href:"/css/grid-linien-bereiche/",text:"Linien benennen in Grid Lines und Grid Areas"},minHeight:280,widths:[900,320],measure(a,b,c){let d=a.querySelector(".frame"),e=r(a,".post > p, .post > h2"),f=a.querySelector(".full"),g=()=>({c:n(d,b),t:e.map(m),f:m(f),over:q(a,d)}),h=c(900,g),k=c(320,g),l=a=>Math.min(...a.t.map(b=>b.left-a.c.left)),o=a=>Math.min(...a.t.map(b=>a.c.right-b.right)),p=Math.max(...h.t.map(a=>a.width)),s=a=>j(a.f.left,a.c.left)&&j(a.f.right,a.c.right);return[{label:"900px: Text höchstens 480px breit und mittig",ok:p<=480.5&&j(l(h),o(h)),detail:`Textbreite bis ${i(p)}, Abstand links ${i(l(h))}, rechts ${i(o(h))}`},{label:"900px: Banner von Rand zu Rand",ok:s(h),detail:`Banner ${i(h.f.width)} von ${i(h.c.width)}`},{label:"320px: Text mind. 16px vom Rand",ok:l(k)>=15.5&&o(k)>=15.5,detail:`Abstand links ${i(l(k))}, rechts ${i(o(k))}`},{label:"320px: Banner von Rand zu Rand",ok:s(k),detail:`Banner ${i(k.f.width)} von ${i(k.c.width)}`},{label:"Nichts läuft über (900px und 320px)",ok:h.over<=0&&k.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,h.over))} und ${i(Math.max(0,k.over))}`}]}},hero:{label:"5. Hero: Text über dem Bild",goal:(0,b.jsx)(b.Fragment,{children:"Das Bild füllt den ganzen Hero. Der Text liegt unten auf dem Bild, über die ganze Breite, und ist sichtbar. Auch bei 320px, wo der Text höher ist als das Bild, ragt er nicht heraus und überdeckt nichts."}),html:`<section class="hero" aria-labelledby="hero-title">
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"position: absolute"})," nimmt den Text aus dem Fluss. Der Hero ist dann nur so hoch wie das Bild (140px). Bei 900px passt das. Bei 320px ist der Text höher und wächst von unten nach oben über den Hero hinaus. Liegen Bild und Text in derselben Grid-Zelle, bestimmen beide die Höhe mit, und das Bild wird auf die ganze Zelle gestreckt."]}),lesson:{href:"/css/grid-linien-bereiche/",text:"Überlappen und z-index in Grid Lines und Grid Areas"},minHeight:300,widths:[900,320],measure(a,b,c){let d=a.querySelector(".hero"),e=a.querySelector(".hero-img"),f=a.querySelector(".hero-text"),g=a.querySelector(".next"),h=()=>{let c=m(f),h=a.elementFromPoint(l(c),k(c)),i=m(f.lastElementChild??f).bottom+(parseFloat(b.getComputedStyle(f).paddingBottom)||0);return{h:m(d),i:m(e),t:c,textBottom:i,n:m(g),visible:!!h&&!!h.closest(".hero-text")}},n=[];for(let a of[900,320]){let b=c(a,h);n.push({label:`${a}px: Bild f\xfcllt den Hero`,ok:j(b.i.top,b.h.top)&&j(b.i.bottom,b.h.bottom)&&j(b.i.width,b.h.width),detail:`Bild ${i(b.i.width)} \xd7 ${i(b.i.height)}, Hero ${i(b.h.width)} \xd7 ${i(b.h.height)}`}),n.push({label:`${a}px: Text unten auf dem Bild, ragt nicht heraus`,ok:j(b.t.bottom,b.i.bottom)&&j(b.textBottom,b.i.bottom,1.5)&&j(b.t.left,b.i.left)&&j(b.t.right,b.i.right)&&b.t.top>=b.i.top-.5,detail:`Oberkante Text − Oberkante Bild: ${i(b.t.top-b.i.top)}, Textende ${i(b.i.bottom-b.textBottom)} \xfcber der Bildunterkante`}),n.push({label:`${a}px: Text sichtbar, n\xe4chster Abschnitt frei`,ok:b.visible&&b.n.top>=b.h.bottom-.5&&b.t.bottom<=b.n.top+.5,detail:`${b.visible?"Text liegt oben":"Text ist verdeckt"}, Abstand Hero → Abschnitt ${i(b.n.top-b.h.bottom)}`})}return n}},form:{label:"6. Formular: Labels und Felder in zwei Spalten",goal:(0,b.jsx)(b.Fragment,{children:"Labels in einer Spalte, die genau so breit ist wie das längste Label. Die Felder füllen den Rest. Jedes Label steht senkrecht mittig neben seinem Feld. Der Button steht unter den Feldern (nicht unter den Labels) und ist nur so breit wie sein Text."}),html:`<form class="form" action="#" aria-label="Kontakt">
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
  grid-template-columns: max-content minmax(0, 1fr);
  gap: 8px 12px;
  align-items: center;
}
.form button {
  grid-column: 2;
  justify-self: start;
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"1fr 1fr"})," teilt den Platz hälftig, die Label-Spalte ist viel breiter als nötig. Der Button wird automatisch in die nächste freie Zelle gesetzt, und die liegt in der Label-Spalte. Und weil Grid-Items standardmäßig gestreckt werden, ist jedes Label so hoch wie sein Feld, der Text steht oben in der Box statt mittig."]}),lesson:{href:"/css/intrinsische-groessen/",text:"max-content in Intrinsische Größen"},minHeight:170,widths:[900,320],measure(a,b,c){let d=a.querySelector(".form"),e=r(a,".form label"),f=r(a,".form input"),g=a.querySelector(".form button"),h=()=>({c:n(d,b),col0:p(b.getComputedStyle(d).gridTemplateColumns)[0]??0,lt:e.map(b=>o(b,a)),lr:e.map(m),ir:f.map(m),b:m(g),over:q(a,d)}),l=c(900,h),t=c(320,h),u=a=>Math.max(...a.lt.map(a=>a.width)),v=a=>1.5>=Math.abs(a.col0-u(a)),w=l.ir.map(a=>a.left),x=Math.max(...w)-Math.min(...w)<=.5&&l.ir.every(a=>j(a.right,l.c.right))&&Math.min(...w)>=Math.max(...l.lr.map(a=>a.right))-.5,y=l.lt.map((a,b)=>k(a)-k(l.ir[b]));return[{label:"900px: Label-Spalte so breit wie das längste Label",ok:v(l),detail:`erste Spalte ${i(l.col0)}, l\xe4ngstes Label ${i(u(l))}`},{label:"900px: Felder in einer Spalte bis zum Rand",ok:x,detail:`Felder ab ${s(w.map(a=>a-l.c.left))}, Abstand zum rechten Rand ${s(l.ir.map(a=>l.c.right-a.right))}`},{label:"900px: Label-Text mittig neben dem Feld",ok:y.every(a=>1.5>=Math.abs(a)),detail:`Versatz Textmitte − Feldmitte: ${y.map(i).join(", ")}`},{label:"900px: Button unter den Feldern, nicht gestreckt",ok:j(l.b.left,l.ir[0].left)&&l.b.width<l.ir[0].width-1,detail:`Button ab ${i(l.b.left-l.c.left)} (Felder ab ${i(l.ir[0].left-l.c.left)}), Breite ${i(l.b.width)}`},{label:"320px: Label-Spalte passt, nichts läuft über",ok:v(t)&&t.over<=0,detail:`erste Spalte ${i(t.col0)}, \xdcberlauf ${i(Math.max(0,t.over))}`}]}},dashboard:{label:"7. Dashboard mit breiten und hohen Kacheln",goal:(0,b.jsx)(b.Fragment,{children:"Bei 900px: vier Spalten. Die breiten Kacheln belegen zwei Spalten, die hohe zwei Zeilen, und es bleiben keine Löcher. Bei 320px: eine einzige Spalte, jede Kachel so breit wie das Dashboard. Nichts läuft über."}),html:`<div class="dash">
  <section class="tile tall">Umsatz</section>
  <section class="tile wide">Besucher pro Tag</section>
  <section class="tile">Fehler</section>
  <section class="tile">Tickets</section>
  <section class="tile">Ladezeit</section>
  <section class="tile">Abos</section>
  <section class="tile wide">Letzte Bestellungen</section>
  <section class="tile wide">Lagerbestand</section>
</div>`,base:`.tile {
  min-height: 64px;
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
  grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
  gap: 12px;
}
.wide { grid-column: span 2; }
.tall { grid-row: span 2; }`,solution:`.dash {
  display: grid;
  gap: 12px;
}
@media (min-width: 40rem) {
  .dash {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
  .wide { grid-column: span 2; }
  .tall { grid-row: span 2; }
}`,why:(0,b.jsxs)(b.Fragment,{children:["Bei 900px passen vier Spalten zu 180px, alles stimmt. Bei 320px passt nur eine Spalte. ",(0,b.jsx)("code",{children:"span 2"})," verlangt aber zwei: Laut Spezifikation fügt der Browser dann eine implizite Spalte an. Das Raster hat zwei ungleiche Spalten, die schmalen Kacheln stehen nur in der ersten. Die Spans gehören deshalb in die Media Query (oder eine Container Query)."]}),lesson:{href:"/css/grid-auto-flow-ausrichtung/",text:"Implizite Spuren in grid-auto-flow und Ausrichtung"},minHeight:260,widths:[900,320],measure(a,b,c){let d=a.querySelector(".dash"),e=r(a,".tile"),f=()=>{let c=b.getComputedStyle(d);return{c:n(d,b),cols:p(c.gridTemplateColumns),rowsT:p(c.gridTemplateRows),cg:parseFloat(c.columnGap)||0,rg:parseFloat(c.rowGap)||0,r:e.map(m),wide:r(a,".wide").map(m),tall:m(a.querySelector(".tall")),over:q(a,d)}},g=c(900,f),h=c(320,f),k=g.cols.length?g.cols.reduce((a,b)=>a+b,0)/g.cols.length:0,l=g.wide.every(a=>j(a.width,2*k+g.cg,1.5)),o=g.c.top,t=g.rowsT.map(a=>{let b=o;return o+=a+g.rg,b}).findIndex(a=>j(a,g.tall.top,1.5)),u=t>=0&&t+1<g.rowsT.length&&j(g.tall.height,g.rowsT[t]+g.rg+g.rowsT[t+1],1.5),v=g.cols.reduce((a,b)=>a+b,0)+g.cg*(g.cols.length-1),w=g.rowsT.reduce((a,b)=>a+b,0)+g.rg*(g.rowsT.length-1),x=g.r.reduce((a,b)=>a+(b.width+g.cg)*(b.height+g.rg),0),y=(v+g.cg)*(w+g.rg),z=y>0?1-x/y:1;return[{label:"900px: vier Spalten",ok:4===g.cols.length,detail:`Spuren: ${g.cols.map(i).join(", ")||"keine"}`},{label:"900px: breit = 2 Spalten, hoch = 2 Zeilen",ok:l&&u,detail:`breite Kacheln ${s(g.wide.map(a=>a.width))} (2 Spalten: ${i(2*k+g.cg)}), hohe ${i(g.tall.height)}`},{label:"900px: keine Löcher",ok:.005>=Math.abs(z),detail:`${g.cols.length} \xd7 ${g.rowsT.length} Zellen, ${Math.round(100*Math.max(0,z))} % der Fl\xe4che leer`},{label:"320px: eine Spalte, jede Kachel volle Breite",ok:1===h.cols.length&&h.r.every(a=>j(a.width,h.c.width)),detail:`Spuren: ${h.cols.map(i).join(", ")||"keine"}, Kacheln ${s(h.r.map(a=>a.width))}`},{label:"Nichts läuft über (900px und 320px)",ok:g.over<=0&&h.over<=0,detail:`\xdcberlauf: ${i(Math.max(0,g.over))} und ${i(Math.max(0,h.over))}`}]}},center:{label:"8. Zwei Elemente gemeinsam zentrieren",goal:(0,b.jsx)(b.Fragment,{children:"Ladekreis und Text stehen als Gruppe in der Mitte der Bühne: waagerecht mittig, direkt untereinander mit 8px Abstand, und die Gruppe senkrecht mittig. Der Ladekreis bleibt 32 × 32 px groß."}),html:`<div class="stage">
  <div class="spinner" aria-hidden="true"></div>
  <p class="msg">L\xe4dt …</p>
</div>`,base:`.stage {
  height: 220px;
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
}`,why:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("code",{children:"place-items: center"})," zentriert jedes Item ",(0,b.jsx)("em",{children:"in seinem eigenen Bereich"}),". Zwei Items ergeben zwei implizite Zeilen mit Höhe ",(0,b.jsx)("code",{children:"auto"}),", und weil ",(0,b.jsx)("code",{children:"align-content"})," auf ",(0,b.jsx)("code",{children:"normal"})," steht, verteilt der Browser die ganze Höhe auf diese Zeilen. Jedes Item sitzt mittig in seiner halben Bühne, die Gruppe fällt auseinander. Gesucht ist die Ausrichtung der ",(0,b.jsx)("em",{children:"Spuren"}),": ",(0,b.jsx)("code",{children:"align-content"}),"."]}),lesson:{href:"/css/grid-auto-flow-ausrichtung/",text:"Zwei Ebenen der Ausrichtung"},minHeight:260,widths:[900],measure(a,b,c){let d=a.querySelector(".stage");return c(900,()=>{let c=n(d,b),e=m(a.querySelector(".spinner")),f=a.querySelector(".msg"),g=m(f),h=o(f,a),k=g.top-e.bottom,p=e.top-c.top,q=c.bottom-g.bottom;return[{label:"Beide waagerecht mittig",ok:j(l(e),l(c))&&j(l(h),l(c)),detail:`Versatz zur Mitte: Ladekreis ${i(l(e)-l(c))}, Text ${i(l(h)-l(c))}`},{label:"Direkt untereinander, 8px Abstand",ok:j(k,8,1),detail:`Abstand Ladekreis → Text: ${i(k)}`},{label:"Gruppe senkrecht mittig",ok:j(p,q,1),detail:`oben ${i(p)}, unten ${i(q)}`},{label:"Ladekreis bleibt 32 × 32 px",ok:j(e.width,32,.5)&&j(e.height,32,.5),detail:`gemessen: ${i(e.width)} \xd7 ${i(e.height)}`}]})}},sticky:{label:"9. Sticky-Seitenleiste im Grid",goal:(0,b.jsx)(b.Fragment,{children:"Das Inhaltsverzeichnis steht rechts neben dem Text. Scrollst du im gestrichelten Bereich, bleibt es oben kleben. Die Seite misst das, indem sie den Bereich kurz um 200px scrollt und wieder zurückstellt."}),html:`<div class="scroller" tabindex="0" role="region" aria-label="Artikel, scrollbar">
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
  height: 240px;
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
  grid-template-columns: minmax(0, 1fr) 10rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
}`,solution:`.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 10rem;
  gap: 16px;
}
.toc {
  position: sticky;
  top: 0;
  align-self: start;
}`,why:(0,b.jsxs)(b.Fragment,{children:["Die Regeln für ",(0,b.jsx)("code",{children:"sticky"})," sind richtig. Aber Grid-Items werden standardmäßig auf die Höhe ihres Bereichs gestreckt. Die Seitenleiste ist so hoch wie der ganze Artikel. Ein Sticky-Element bewegt sich nur innerhalb seines Containing Blocks, und darin ist kein Platz mehr frei: Es gibt nichts zu kleben. ",(0,b.jsx)("code",{children:"align-self: start"})," macht die Leiste so hoch wie ihren Inhalt."]}),lesson:{href:"/css/sticky/",text:"position: sticky, Typische Einsätze"},minHeight:290,widths:[900],measure(a,b,c){let d=a.querySelector(".scroller"),e=a.querySelector(".toc"),f=a.querySelector(".content");return c(900,()=>{let a=d.scrollTop;d.scrollTop=0;let c=m(e),g=m(f);d.scrollTop=200;let h=d.scrollTop,k=n(d,b),l=m(d).top+(parseFloat(b.getComputedStyle(d).borderTopWidth)||0),o=m(e);d.scrollTop=a;let p=parseFloat(b.getComputedStyle(e).top),q=l+(Number.isNaN(p)?0:p);return[{label:"Inhaltsverzeichnis rechts neben dem Text",ok:c.left>=g.right-.5&&c.right<=k.right+.5&&c.top<g.bottom,detail:`Abstand Text → Leiste ${i(c.left-g.right)}`},{label:"Leiste so hoch wie ihr Inhalt",ok:c.height<g.height-1,detail:`Leiste ${i(c.height)}, Artikel ${i(g.height)}`},{label:"Klebt beim Scrollen oben",ok:h>100&&j(o.top,q,1),detail:`nach ${i(h)} Scrollen: Leiste ${i(o.top-l)} unter der Oberkante (Ziel: ${i(q-l)})`}]})}}},v=Object.keys(u),w=()=>Object.fromEntries(v.map(a=>[a,u[a].start])),x=new WeakSet;a.s(["default",0,function(){let[a,i]=(0,d.useState)("layout"),[j,k]=(0,d.useState)(w),[l,m]=(0,d.useState)("900"),[n,o]=(0,d.useState)(null),p=(0,d.useId)(),q=(0,d.useRef)(null),r=u[a],s=j[a],{css:y,notes:z}=function(a){let b=[],c=a;c.length>4e3&&(c=c.slice(0,4e3),b.push("Nur die ersten 4000 Zeichen werden verwendet."));let d="";for(;d!==c;)d=c,c=c.replace(/<\/style/gi,"");/<\/style/i.test(a)&&b.push("„</style“ wird entfernt."),c.includes("\\")&&(c=c.replace(/\\/g,""),b.push("Backslashes werden entfernt."));let e=c.replace(/(?:-webkit-)?(?:url|image-set|src)\s*\(/gi,"gesperrt(").replace(/@import/gi,"@gesperrt");return e!==c&&b.push("url(), image-set() und @import sind hier gesperrt: Die Vorschau lädt nichts von außen."),{css:e,notes:b}}(s),A=`${t}
${r.base}
/* dein CSS */
${y}`,B=`${a}|${A}`,C=n?.key===B?n:null,D=(0,d.useCallback)(a=>{let b;q.current=a,x.has(a)||(x.add(a),a.addEventListener("click",a=>{let b=a.target;b&&1===b.nodeType&&b.closest("a[href]")&&a.preventDefault()}));let c=a.defaultView;if(c&&a.getElementById("pg-css")&&a.getElementById("pg-css").textContent===A){try{b=r.measure(a,c,(b,c)=>{let d=a.defaultView?.frameElement;if(!d)return c();let e=d.style.width,f=d.style.height;d.style.width=`${b}px`,d.style.height="2400px",d.getBoundingClientRect();try{return c()}finally{d.style.width=e,d.style.height=f,d.getBoundingClientRect()}})}catch{return}o(a=>a&&a.key===B&&JSON.stringify(a.checks)===JSON.stringify(b)?a:{key:B,checks:b})}},[A,B,r]);(0,d.useEffect)(()=>{let a=0,b=()=>{window.clearTimeout(a),a=window.setTimeout(()=>q.current&&D(q.current),120)};return b(),window.addEventListener("resize",b),()=>{window.removeEventListener("resize",b),window.clearTimeout(a)}},[D,l]),(0,d.useEffect)(()=>{window.matchMedia("(max-width: 40rem)").matches&&m("320")},[]);let E=b=>k(c=>({...c,[a]:b})),F=C?C.checks.filter(a=>a.ok).length:0,G=!!C&&F===C.checks.length,H=s.trim()===r.solution.trim(),I=s.trim()===r.start.trim(),J=(0,b.jsxs)("div",{className:"gtk-checks",children:[(0,b.jsxs)("h4",{className:"gtk-checks-title",children:["Ziel erreicht? (gemessen in der Vorschau bei ",r.widths.map(a=>`${a}px`).join(" und ")," Breite)"]}),C?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("ul",{className:"gtk-list",children:C.checks.map(a=>(0,b.jsxs)("li",{className:a.ok?"gtk-item gtk-ok":"gtk-item gtk-bad",children:[(0,b.jsx)("span",{className:"gtk-mark","aria-hidden":"true",children:a.ok?"✓":"✗"}),(0,b.jsxs)("span",{children:[(0,b.jsxs)("span",{className:"gtk-label",children:[a.label,(0,b.jsx)("span",{className:"gtk-sr",children:a.ok?": erfüllt":": nicht erfüllt"})]}),(0,b.jsx)("span",{className:"gtk-detail",children:a.detail})]})]},a.label))}),(0,b.jsx)("p",{className:G?"gtk-summary gtk-summary-ok":"gtk-summary",role:"status",children:G?"Alle Bedingungen sind erfüllt.":`Noch offen: ${C.checks.length-F} von ${C.checks.length} Bedingungen.`})]}):(0,b.jsx)("p",{className:"gtk-summary",children:"Wird gemessen …"})]});return(0,b.jsx)(h.f,{title:"Löse die Aufgabe",task:(0,b.jsxs)("p",{children:["Wähle eine Aufgabe und ändere das CSS. Der Startcode ist jeweils ein typischer falscher Versuch. Die Seite misst nach jeder Änderung im Vorschau-iframe nach (",(0,b.jsx)("code",{children:"getBoundingClientRect"}),", ",(0,b.jsx)("code",{children:"getComputedStyle"}),","," ",(0,b.jsx)("code",{children:"scrollWidth"}),"). Bei responsiven Aufgaben stellt sie das iframe dafür kurz auf 900px und auf 320px Breite. Es gibt keine Punkte, und oft führen mehrere Wege zum Ziel."]}),onReset:()=>{i("layout"),m(window.matchMedia("(max-width: 40rem)").matches?"320":"900"),k(w())},controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(e.d,{label:"Aufgabe",value:a,options:v.map(a=>({value:a,label:u[a].label})),onChange:i}),(0,b.jsxs)("div",{className:"gtk-goal",children:[(0,b.jsx)("p",{className:"gtk-goal-title",children:"Ziel"}),(0,b.jsx)("p",{children:r.goal})]}),(0,b.jsx)(e.K,{label:"Vorschau anzeigen mit",value:l,options:[{value:"900",label:"900px"},{value:"320",label:"320px"}],onChange:m}),(0,b.jsxs)("div",{className:"gtk-actions",children:[(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>E(r.start),disabled:I,children:"Startcode"}),(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>E(r.solution),disabled:H,children:"Musterlösung einsetzen"})]}),(0,b.jsxs)("p",{className:"gtk-lesson",children:["Hintergrund: ",(0,b.jsx)(c.default,{href:r.lesson.href,children:r.lesson.text})]}),(0,b.jsxs)("details",{className:"gtk-solution",children:[(0,b.jsx)("summary",{children:"Musterlösung ansehen"}),(0,b.jsx)(f.f,{code:r.solution,lang:"css",label:"Musterlösung"})]})]}),previewLabel:"Editor und Vorschau",preview:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("div",{className:"gtk-field",children:[(0,b.jsx)("label",{htmlFor:p,className:"gtk-editor-label",children:"Dein CSS (nur CSS, wirkt nur in der Vorschau)"}),(0,b.jsx)("textarea",{id:p,className:"gtk-editor",value:s,rows:Math.min(18,Math.max(7,s.split("\n").length+1)),spellCheck:!1,autoCapitalize:"off",autoComplete:"off",autoCorrect:"off","aria-describedby":z.length?`${p}-notes`:void 0,onChange:a=>E(a.target.value)}),z.length>0&&(0,b.jsx)("p",{id:`${p}-notes`,className:"gtk-notes",children:z.join(" ")})]}),(0,b.jsx)("div",{className:"gtk-viewport",tabIndex:0,role:"region","aria-label":`Vorschau, ${l}px breit, bei Bedarf waagerecht scrollbar`,children:(0,b.jsx)("div",{className:"gtk-viewport-inner",style:{width:`${l}px`},children:(0,b.jsx)(g.f,{title:`Vorschau: ${r.label}`,html:r.html,css:A,minHeight:r.minHeight,onRender:D})})})]}),aside:J,result:G?H?(0,b.jsx)("p",{children:"Das ist die Musterlösung. Probier eine Variante: Funktioniert sie auch, misst die Seite das genauso."}):(0,b.jsxs)("p",{children:["Geschafft. Vergleiche deinen Weg mit der Musterlösung: Oft gibt es zwei gleichwertige Lösungen, z.B."," ",(0,b.jsx)("code",{children:"auto"})," statt ",(0,b.jsx)("code",{children:"max-content"})," oder ",(0,b.jsx)("code",{children:"align-content"})," statt ",(0,b.jsx)("code",{children:"place-content"}),"."]}):(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Warum der Startcode scheitert:"})," ",r.why]}),(0,b.jsx)("p",{children:"Ändere das CSS im Editor. Die Liste misst sofort neu."})]}),code:[{lang:"css",code:`${t}

${r.base}`,label:"Grundstil (fest, steht vor deinem CSS)"},{lang:"html",code:r.html}],note:"Die Prüfungen messen echte Werte deines Browsers im Vorschau-iframe. Das iframe ist sein eigener Viewport: Media Queries darin folgen seiner Breite, nicht der deines Fensters. Die Vorschau hat 16px Rand, bei 320px bleiben also 288px Inhalt. Toleranz meist 1px, wegen Rundung bei Subpixeln. Die Vorschau führt kein JavaScript aus und lädt nichts von außen. Dein CSS wirkt nur dort, nicht auf dieser Seite."})}])}]);