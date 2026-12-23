(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,145286,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(408609),g=a.i(808709),h=a.i(971052);let i=[{id:"formular",label:"Kontaktformular zugänglich machen",goal:"Jedes Feld bekommt ein sichtbares, verknüpftes Label. „Senden“ wird ein echter Button, „Abbrechen“ darf das Formular nicht abschicken. Die Seite braucht eine Sprache und eine echte Überschrift.",start:`<!DOCTYPE html>
<html>
<head>
  <title>Kontakt</title>
</head>
<body>
  <main>
    <div class="title">Kontakt</div>
    <form action="/kontakt" method="post">
      <input name="name" placeholder="Name">
      <input name="email" type="email" placeholder="E-Mail">
      <textarea name="nachricht" placeholder="Deine Nachricht"></textarea>
      <label><input type="checkbox" name="kopie"> Kopie an mich</label>
      <button>Abbrechen</button>
      <div class="btn" onclick="senden()">Senden</div>
    </form>
  </main>
</body>
</html>`,solution:`<!DOCTYPE html>
<html lang="de">
<head>
  <title>Kontakt</title>
</head>
<body>
  <main>
    <h1>Kontakt</h1>
    <form action="/kontakt" method="post">
      <label for="name">Name</label>
      <input id="name" name="name" autocomplete="name">
      <label for="email">E-Mail</label>
      <input id="email" name="email" type="email" autocomplete="email">
      <label for="nachricht">Nachricht</label>
      <textarea id="nachricht" name="nachricht"></textarea>
      <label><input type="checkbox" name="kopie"> Kopie an mich</label>
      <button type="submit">Senden</button>
      <button type="button">Abbrechen</button>
    </form>
  </main>
</body>
</html>`},{id:"navigation",label:"div-Navigation semantisch machen",goal:"Aus der div-Navigation wird ein Seitenkopf mit benannter Navigation aus echten Links. „Suche“ ist eine Aktion. Der Inhalt steht in main, die Überschriften springen nicht.",start:`<!DOCTYPE html>
<html lang="de">
<head>
  <title>Frontend-Notizen</title>
</head>
<body>
  <div class="header">
    <div class="logo" onclick="go('/')">Frontend-Notizen</div>
    <div class="nav">
      <div class="nav-item" onclick="go('/html')">HTML</div>
      <div class="nav-item" onclick="go('/css')">CSS</div>
      <a class="nav-item">Accessibility</a>
      <a class="nav-item" href="#" onclick="openSearch()">Suche</a>
    </div>
  </div>
  <div class="content">
    <h1>Willkommen</h1>
    <h3>Neue Artikel</h3>
    <p>Container Queries in der Praxis.</p>
  </div>
</body>
</html>`,solution:`<!DOCTYPE html>
<html lang="de">
<head>
  <title>Frontend-Notizen</title>
</head>
<body>
  <header>
    <a class="logo" href="/">Frontend-Notizen</a>
    <nav aria-label="Hauptmen\xfc">
      <ul class="nav">
        <li><a class="nav-item" href="/html">HTML</a></li>
        <li><a class="nav-item" href="/css">CSS</a></li>
        <li><a class="nav-item" href="/accessibility">Accessibility</a></li>
      </ul>
    </nav>
    <button type="button">Suche</button>
  </header>
  <main>
    <h1>Willkommen</h1>
    <h2>Neue Artikel</h2>
    <p>Container Queries in der Praxis.</p>
  </main>
</body>
</html>`},{id:"produkt",label:"Produktseite: Bilder, Überschriften, Aktionen",goal:"Bilder bekommen passende Alt-Texte, die Überschriften eine lückenlose Gliederung. „In den Warenkorb“ und „Merken“ sind Aktionen, „Alle Tassen“ führt woandershin.",start:`<!DOCTYPE html>
<html lang="de">
<head>
  <title>Tasse Morgengrau</title>
</head>
<body>
  <main>
    <h1>Tasse „Morgengrau“</h1>
    <img src="tasse.svg" width="160" height="120">
    <h4>Details</h4>
    <p>350 ml, sp\xfclmaschinenfest.</p>
    <p><b>Lieferung</b></p>
    <p>In 2 bis 3 Werktagen.</p>
    <a class="btn" onclick="addToCart()">In den Warenkorb</a>
    <button onclick="location.href='/tassen'">Alle Tassen</button>
    <button><img src="herz.svg" width="24" height="24"></button>
  </main>
</body>
</html>`,solution:`<!DOCTYPE html>
<html lang="de">
<head>
  <title>Tasse Morgengrau</title>
</head>
<body>
  <main>
    <h1>Tasse „Morgengrau“</h1>
    <img src="tasse.svg" width="160" height="120"
         alt="Graue Tasse mit breitem Henkel">
    <h2>Details</h2>
    <p>350 ml, sp\xfclmaschinenfest.</p>
    <h2>Lieferung</h2>
    <p>In 2 bis 3 Werktagen.</p>
    <button type="button" class="btn">In den Warenkorb</button>
    <a href="/tassen">Alle Tassen</a>
    <button type="button">
      <img src="herz.svg" width="24" height="24" alt="Merken">
    </button>
  </main>
</body>
</html>`}],j=i.map(a=>({value:a.id,label:a.label})),k=a=>`data:image/svg+xml,${encodeURIComponent(a)}`,l={"tasse.svg":k('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="#f3eef5"/><path d="M45 30h60v52a14 14 0 0 1-14 14H59a14 14 0 0 1-14-14z" fill="#8a8f98"/><path d="M105 44h10a14 14 0 0 1 0 28h-10" fill="none" stroke="#8a8f98" stroke-width="8"/><ellipse cx="75" cy="30" rx="30" ry="6" fill="#6b7079"/></svg>'),"herz.svg":k('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path d="M12 21s-7.5-4.6-9.6-9.2C.8 8.2 3 4.5 6.6 4.5c2.1 0 3.6 1.2 5.4 3.1 1.8-1.9 3.3-3.1 5.4-3.1 3.6 0 5.8 3.7 4.2 7.3C19.5 16.4 12 21 12 21z" fill="none" stroke="#a3135a" stroke-width="2"/></svg>')},m=k('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 60"><rect width="80" height="60" fill="#e9e3ec"/><path d="M10 50l18-22 14 16 10-10 18 16z" fill="#b9aec0"/></svg>'),n=`body { font-size: 15px; }
h1, h2, h3, h4, h5, h6, p { margin: 6px 0; }
h1 { font-size: 22px; } h2 { font-size: 18px; } h3 { font-size: 16px; } h4 { font-size: 15px; }
.title { font-size: 22px; font-weight: 700; margin: 6px 0; }
form { display: grid; gap: 6px; max-width: 340px; }
input, textarea, button, select { font: inherit; }
input:not([type=checkbox]):not([type=radio]), textarea { padding: 6px 8px; border: 1px solid #8a7895; border-radius: 6px; }
button, .btn { display: inline-block; padding: 6px 14px; border: 0; border-radius: 6px; background: #b8105c; color: #fff; font-weight: 600; cursor: pointer; }
button[type=button], form button:not([type]) { background: #fff; color: #1e1226; box-shadow: inset 0 0 0 1px #8a7895; }
.header, header { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 18px; padding: 8px 0 10px; border-bottom: 1px solid #ddd; }
.logo { font-weight: 700; color: #1e1226; text-decoration: none; cursor: pointer; }
.nav { display: flex; flex-wrap: wrap; gap: 4px 14px; margin: 0; padding: 0; list-style: none; }
.nav-item { color: #a3135a; text-decoration: underline; cursor: pointer; }
a { color: #a3135a; }
img { display: block; margin: 6px 0; }
button img { display: inline; margin: 0; vertical-align: middle; }`,o={href:"/html/dokumentaufbau/",label:"Aufbau eines Dokuments"},p={href:"/html/seitenstruktur/",label:"Seitenstruktur und Landmarks"},q={href:"/accessibility/semantic-html/",label:"Semantisches HTML (Barrierefreiheit)"},r={href:"/html/semantik/",label:"Was Semantik bedeutet"},s={href:"/html/labels-gruppen/",label:"Labels, fieldset und legend"},t={href:"/accessibility/formulare/",label:"Barrierefreie Formulare"},u={href:"/html/formdata-buttons/",label:"FormData und Button-Typen"},v={href:"/html/links-buttons/",label:"Links und Buttons"},w={href:"/html/native-statt-js/",label:"Native Elemente statt JavaScript"},x={href:"/accessibility/aria/",label:"ARIA richtig einsetzen"},y={href:"/accessibility/bilder-alt-texte/",label:"Bilder, Icons und Alt-Texte"},z=new Set(["banner","navigation","main","contentinfo","complementary","region","search","form"]),A=(a,b=40)=>{let c=a.replace(/\s+/g," ").trim();return c.length>b?`${c.slice(0,b-1)}…`:c};function B(a){let b=A(a.textContent??""),c=a.getAttribute("name");return b?`${a.localName} „${b}“`:c?`${a.localName} name="${c}"`:("img"===a.localName?a.getAttribute("src")??"":"").startsWith("data:")?"img (Bild)":a.localName}let C=a=>a.getClientRects().length>0&&!a.closest('[hidden], [aria-hidden="true"]');function D(a,b,c){let d=a.defaultView,e=a.body,f=[],g=(0,h.G)(e),i=[],j=[];!function a(b,c,d){for(let e of b)"heading"===e.role&&c.push({level:e.level??2,name:e.name}),z.has(e.role)&&d.push({role:e.role,name:e.name}),a(e.children,c,d)}(g,i,j),f.push({id:"doctype",group:"Dokument",status:"CSS1Compat"===b.compatMode?"ok":"offen",title:"DOCTYPE und Standards-Modus",detail:"CSS1Compat"===b.compatMode?"document.compatMode ist CSS1Compat: kein Quirks-Modus.":`document.compatMode ist ${b.compatMode}: ${b.doctype?"Der DOCTYPE löst den Quirks-Modus aus.":"Ohne DOCTYPE parst der Browser im Quirks-Modus."}`,links:[o]}),f.push({id:"lang",group:"Dokument",status:b.lang?"ok":"offen",title:"Sprache am html-Element",detail:b.lang?`lang="${b.lang}" ist gesetzt. Ob der Wert zur Sprache des Textes passt, pr\xfcft diese Liste nicht.`:"Kein lang am html-Element. Screenreader wissen dann nicht sicher, wie sie aussprechen sollen (WCAG 3.1.1).",links:[o]}),f.push({id:"title",group:"Dokument",status:b.title?"ok":"offen",title:"Seitentitel",detail:b.title?`title ist „${A(b.title)}“.`:"Kein oder ein leerer title.",links:[o]});let k=j.filter(a=>"main"===a.role).length;f.push({id:"main",group:"Struktur",status:1===k?"ok":"offen",title:"Genau ein main-Landmark",detail:1===k?"Es gibt genau ein main. Screenreader können direkt zum Hauptinhalt springen.":0===k?"Kein main-Landmark. Der Hauptinhalt ist für Screenreader kein Sprungziel.":`${k} main-Landmarks. Sichtbar soll es nur eins geben.`,links:[p,q]});let l=i.filter(a=>1===a.level).length;f.push({id:"h1",group:"Struktur",status:1===l?"ok":0===l?"offen":"hinweis",title:"Eine h1 als Titel der Seite",detail:1===l?"Eine h1 vorhanden.":0===l?"Keine h1. Wer sich die Überschriften auflisten lässt, findet keinen Seitentitel.":`${l} h1. Erlaubt, aber \xfcblich ist eine h1 als Titel der Seite.`,links:[q]});let m=[],n=0;i.forEach(a=>{n>0&&a.level>n+1&&m.push(`h${n} → h${a.level} „${A(a.name,30)}“`),n=a.level}),f.push({id:"order",group:"Struktur",status:0===i.length?"na":m.length?"offen":"ok",title:"Überschriften ohne Sprünge",detail:0===i.length?"Keine Überschriften im Accessibility Tree.":m.length?"Hier wird eine Ebene übersprungen. Der HTML-Standard verlangt: höchstens eine Ebene tiefer als die vorige Überschrift. Zurückspringen ist erlaubt.":`Gliederung: ${i.map(a=>`h${a.level}`).join(" → ")}.`,items:m,links:[q,r]});let D=[];e.querySelectorAll("p, div, span").forEach(a=>{if(!C(a)||a.closest('h1, h2, h3, h4, h5, h6, [role="heading"], button, a, label'))return;let b=a.getAttribute("class")??"",c=(a.textContent??"").trim();if(!c||c.length>60)return;if(/title|heading|headline|ueberschrift/i.test(b)&&!a.querySelector("*"))return void D.push(`${a.localName}.${b.split(/\s+/)[0]} „${A(c,30)}“`);let e=1===a.children.length?a.children[0]:null;if("p"===a.localName&&e&&["b","strong"].includes(e.localName)&&(e.textContent??"").trim()===c){let a=Number(d?.getComputedStyle(e).fontWeight??400);a>=600&&D.push(`p > ${e.localName} „${A(c,30)}“ (font-weight ${a})`)}}),f.push({id:"fake",group:"Struktur",status:D.length?"hinweis":"ok",title:"Kein Text, der nur wie eine Überschrift aussieht",detail:D.length?"Heuristik: Diese Elemente sehen nach Überschrift aus, sind aber keine. Wenn sie einen Abschnitt einleiten, nimm h1 bis h6.":"Heuristik: Keine fett gesetzten Absätze und keine Klassen wie „title“ ohne Überschrift gefunden.",items:D,links:[q]});let E=Array.from(e.querySelectorAll("input:not([type=hidden i]):not([type=submit i]):not([type=button i]):not([type=reset i]):not([type=image i]), select, textarea")).filter(C),F=[],G=0,H=0;E.forEach(a=>{let{name:b,source:c}=(0,h.W)(a),d=c.startsWith("placeholder")||"title"===c,e=a.getAttribute("name")?`${a.localName} name="${a.getAttribute("name")}"`:a.localName;b?d?(H++,F.push(`${e}: „${A(b,30)}“ nur aus ${c}`)):(G++,F.push(`${e}: „${A(b,30)}“ aus ${c}`)):F.push(`${e}: kein Name`)});let I=E.length-G;f.push({id:"fields",group:"Formular",status:0===E.length?"na":0===I?"ok":"offen",title:"Jedes Feld hat einen zugänglichen Namen",detail:0===E.length?"Keine Formularfelder im Markup.":0===I?"Alle Felder haben einen Namen aus Label, aria-label oder aria-labelledby.":`${I} von ${E.length} Feldern ohne echtes Label.${H?" placeholder und title sind nur Notlösungen am Ende der Namensberechnung.":""}`,items:F,links:[s,t]});let J=Array.from(e.querySelectorAll("form")),K=[],L=[],M=!1,N=!1;J.forEach(a=>{let b=Array.from(a.querySelectorAll("button, input[type=submit i], input[type=button i], input[type=reset i]")).filter(C);b.filter(a=>"submit"===a.type).length>1&&(N=!0),b.forEach(a=>{let b=a.type,c=(0,h.W)(a).name;L.push(`${A(c,20)||a.localName}: ${b}`),/abbrech|cancel|zurück|schließen/i.test(c)&&"submit"===b&&(M=!0,K.push(`„${A(c,20)}“ hat type ${b}${a.hasAttribute("type")?"":" (kein type-Attribut)"}: Ein Klick schickt das Formular ab.`))})}),f.push({id:"submit",group:"Formular",status:0===J.length?"na":M?"offen":N?"hinweis":"ok",title:"Nur der richtige Button schickt ab",detail:0===J.length?"Kein form im Markup.":M?"Ein Button ohne type ist im Formular ein Submit-Button.":N?"Mehrere Submit-Buttons. Bei Enter im Feld klickt der Browser den ersten. Ist das gewollt?":"Kein Abbrechen- oder Zurück-Button schickt das Formular ab.",items:K,links:[u]});let O=[],P=!1;e.querySelectorAll("[onclick]").forEach(a=>{if(!C(a)||["button","input","select","textarea","summary"].includes(a.localName)||"a"===a.localName&&a.hasAttribute("href"))return;let b=(0,h.s)(a);"button"===b||"link"===b?(P=!0,O.push(`${B(a)}: role="${b}", Enter und Leertaste brauchen eigenes Skript`)):O.push(`${B(a)}: Rolle ${b}, nicht per Tab erreichbar`)}),f.push({id:"clickable",group:"Buttons und Links",status:0===O.length?"ok":P&&O.every(a=>a.includes("role="))?"hinweis":"offen",title:"Klickbares ist ein button oder ein a mit href",detail:O.length?"Diese Elemente haben einen Klick-Handler, sind aber kein natives Bedienelement.":"Kein onclick auf div, span oder a ohne href.",items:O,links:[v,w]});let Q=Array.from(e.querySelectorAll("a:not([href])")).filter(C).map(a=>`${B(a)}: kein Link, nicht fokussierbar`),R=Array.from(e.querySelectorAll("a[href]")).filter(a=>C(a)&&/^\s*(#\s*$|javascript:)/i.test(a.getAttribute("href")??"")).map(a=>`${B(a)}: href="${a.getAttribute("href")}" f\xfchrt nirgendwohin`),S=Array.from(e.querySelectorAll("button[onclick]")).filter(a=>C(a)&&/location|navigate|router|window\.open/i.test(a.getAttribute("onclick")??"")).map(a=>`${B(a)}: navigiert im Klick-Handler`),T=[...Q,...R,...S];f.push({id:"roles",group:"Buttons und Links",status:Q.length?"offen":T.length?"hinweis":"ok",title:"Links führen woandershin, Buttons lösen Aktionen aus",detail:T.length?"Prüfe bei jedem Fund: Navigation oder Aktion? Navigation ist a mit echtem href, eine Aktion ein button.":"Keine Links ohne Ziel und keine Buttons, die navigieren.",items:T,links:[v]});let U=Array.from(e.querySelectorAll('button, a[href], [role="button"], [role="link"], input[type=submit i], input[type=button i]')).filter(C),V=U.filter(a=>!(0,h.W)(a).name).map(a=>`${a.localName}${a.querySelector("img, svg")?" mit Bild":""}: kein Name`);f.push({id:"names",group:"Buttons und Links",status:0===U.length?"na":V.length?"offen":"ok",title:"Jeder Button und Link hat einen Namen",detail:0===U.length?"Keine Buttons oder Links.":V.length?"Ohne Namen sagt der Screenreader nur „Schalter“ oder „Link“. Bei Icon-Buttons kommt der Name aus alt, aria-label oder verstecktem Text.":`Alle ${U.length} Buttons und Links haben einen Namen.`,items:V,links:[x,y]});let W=Array.from(e.querySelectorAll("img")).filter(C),X=W.map(a=>{let b=a.getAttribute("alt"),c=a.closest("button, a[href]")?` (in ${a.closest("button")?"button":"Link"})`:"";return null===b?`img${c}: kein alt`:""===b.trim()?`img${c}: alt="" (Deko, wird \xfcbersprungen)`:`img${c}: alt="${A(b,40)}"`}),Y=W.filter(a=>!a.hasAttribute("alt")).length;f.push({id:"alt",group:"Bilder",status:0===W.length?"na":Y?"offen":"ok",title:"Jedes Bild hat ein alt-Attribut",detail:0===W.length?"Keine Bilder.":Y?"Ohne alt weiß der Screenreader nicht, ob das Bild wichtig ist, und liest eventuell den Dateinamen vor. Ob ein Alt-Text passt, kann keine Prüfung entscheiden.":"Alle Bilder haben alt. Ob der Text passt, entscheidest du: Was würdest du hinschreiben, wenn das Bild fehlt?",items:X,links:[y]});let Z=a=>U.concat(Array.from(e.querySelectorAll("[onclick]"))).filter(b=>a.test((0,h.W)(b).name||b.textContent||"")),$=a=>"button"===(0,h.s)(a)&&["button","input"].includes(a.localName);if("formular"===c){let a=Z(/senden/i);f.push({id:"t-fields",group:"Aufgabe",status:E.length>=4?"ok":"offen",title:"Alle vier Felder sind noch da",detail:`${E.length} sichtbare Formularfelder gefunden.`,links:[s]}),f.push({id:"t-send",group:"Aufgabe",status:a.some($)?"ok":"offen",title:"„Senden“ ist ein echter Button",detail:a.some($)?"Ein button oder input mit dem Namen „Senden“ ist da.":"Kein natives Bedienelement mit dem Namen „Senden“.",links:[u,v]})}else if("navigation"===c){let a=j.filter(a=>"navigation"===a.role),b=Array.from(e.querySelectorAll('nav a[href], [role="navigation"] a[href]')).filter(a=>C(a)&&!/^\s*(#\s*$|javascript:)/i.test(a.getAttribute("href")??""));f.push({id:"t-nav",group:"Aufgabe",status:a.length?a.every(a=>a.name)?"ok":"hinweis":"offen",title:"Ein navigation-Landmark mit Namen",detail:a.length?a.map(a=>`navigation${a.name?` „${a.name}“`:" ohne Namen"}`).join(", "):"Kein nav-Element und keine Rolle navigation.",links:[p]}),f.push({id:"t-links",group:"Aufgabe",status:b.length>=3?"ok":"offen",title:"HTML, CSS und Accessibility sind echte Links in der Navigation",detail:`${b.length} Links mit echtem href in der Navigation.`,links:[v]}),f.push({id:"t-banner",group:"Aufgabe",status:j.some(a=>"banner"===a.role)?"ok":"offen",title:"Der Seitenkopf ist ein banner",detail:j.some(a=>"banner"===a.role)?"Ein header auf Seitenebene ist da.":"Kein header auf Seitenebene.",links:[p]}),f.push({id:"t-search",group:"Aufgabe",status:Z(/^suche$/i).some($)?"ok":"offen",title:"„Suche“ ist ein Button",detail:Z(/^suche$/i).some($)?"Die Suche öffnet sich über einen echten Button.":"„Suche“ ist noch kein button.",links:[v]})}else{let a=Z(/warenkorb/i),b=Z(/alle tassen/i);f.push({id:"t-cart",group:"Aufgabe",status:a.some($)?"ok":"offen",title:"„In den Warenkorb“ ist ein Button",detail:a.some($)?"Eine Aktion, ein button.":"Noch kein natives Bedienelement mit diesem Namen.",links:[v]}),f.push({id:"t-all",group:"Aufgabe",status:b.some(a=>"a"===a.localName&&a.hasAttribute("href"))?"ok":"offen",title:"„Alle Tassen“ ist ein Link mit href",detail:b.some(a=>"a"===a.localName&&a.hasAttribute("href"))?"Navigation, also a mit href.":"Noch kein a mit href.",links:[v]}),f.push({id:"t-img",group:"Aufgabe",status:W.length>=2?"ok":"offen",title:"Produktbild und Herz-Icon sind noch da",detail:`${W.length} sichtbare Bilder gefunden.`,links:[y]})}return{checks:f,headings:i,landmarks:j,fields:E.length,fieldsNamed:G,submitTypes:L}}let E={ok:"Erfüllt",offen:"Offen",hinweis:"Hinweis",na:"Nicht zutreffend"},F=["Aufgabe","Dokument","Struktur","Formular","Buttons und Links","Bilder"];function G({checks:a}){return(0,b.jsxs)("div",{className:"hiq-check",children:[(0,b.jsx)("h4",{className:"pg-sub",children:"Checkliste"}),F.map(d=>{let e=a.filter(a=>a.group===d);return e.length?(0,b.jsxs)("div",{className:"hiq-group",children:[(0,b.jsx)("h5",{className:"hiq-group-title",children:d}),(0,b.jsx)("ul",{className:"hiq-items",children:e.map(a=>(0,b.jsxs)("li",{className:`hiq-item is-${a.status}`,children:[(0,b.jsx)("span",{className:"hiq-flag",children:E[a.status]}),(0,b.jsxs)("div",{className:"hiq-text",children:[(0,b.jsx)("p",{className:"hiq-title",children:a.title}),(0,b.jsx)("p",{className:"hiq-detail",children:a.detail}),a.items&&a.items.length>0&&(0,b.jsx)("ul",{className:"hiq-finds",children:a.items.map((a,c)=>(0,b.jsx)("li",{children:(0,b.jsx)("code",{children:a})},c))}),(0,b.jsxs)("p",{className:"hiq-links",children:["Lektion:"," ",a.links.map((a,d)=>(0,b.jsxs)("span",{children:[d>0&&", ",(0,b.jsx)(c.default,{href:a.href,children:a.label})]},a.href))]})]})]},a.id))})]},d):null})]})}a.s(["default",0,function(){let a=(0,d.useId)(),h=(0,d.useId)(),[k,o]=(0,d.useState)("formular"),p=i.find(a=>a.id===k)??i[0],[q,r]=(0,d.useState)(p.start),[s,t]=(0,d.useState)(p.start),[u,v]=(0,d.useState)(null),w=(0,d.useRef)(null);(0,d.useEffect)(()=>{let a=window.setTimeout(()=>t(q),300);return()=>window.clearTimeout(a)},[q]);let x=(0,d.useMemo)(()=>(function(a){if("u"<typeof DOMParser)return{body:"",doctype:!1,compatMode:"",lang:"",title:""};let b=new DOMParser().parseFromString(a,"text/html");return b.querySelectorAll("img").forEach(a=>{let b=(a.getAttribute("src")??"").trim();a.setAttribute("src",l[b]??m),a.removeAttribute("srcset")}),b.querySelectorAll("iframe[src], object, embed").forEach(a=>a.removeAttribute("object"===a.localName?"data":"src")),{body:b.body.innerHTML,doctype:null!==b.doctype,compatMode:b.compatMode,lang:(b.documentElement.getAttribute("lang")??"").trim(),title:b.title.trim()}})(s),[s]),y=(0,d.useCallback)(a=>{a.__hiqNoNav||(a.__hiqNoNav=!0,a.addEventListener("click",a=>{let b=a.target;b&&1===b.nodeType&&b.closest("a[href]")&&a.preventDefault()},!0)),w.current=a,v(D(a,x,k))},[x,k]);(0,d.useEffect)(()=>{w.current&&v(D(w.current,x,k))},[x,k]);let z=a=>{r(a),t(a)},B=u?.checks.filter(a=>"offen"===a.status)??[],C=u?.checks.filter(a=>"hinweis"===a.status)??[],E=u?[{label:"document.compatMode",value:x.compatMode,hint:"aus DOMParser"},{label:"lang am html",value:x.lang?`"${x.lang}"`:"fehlt",hint:'getAttribute("lang")'},{label:"Landmarks",value:u.landmarks.length?u.landmarks.map(a=>a.role+(a.name?` „${A(a.name,20)}“`:"")).join(", "):"keine",hint:"vereinfacht berechnet (a11y.ts)"},{label:"Überschriften",value:u.headings.length?u.headings.map(a=>`h${a.level}`).join(" → "):"keine",hint:"vereinfacht berechnet (a11y.ts)"},{label:"Felder mit Label",value:u.fields?`${u.fieldsNamed} von ${u.fields}`:"–",hint:"input.labels, aria-label, aria-labelledby"},{label:"button.type im form",value:u.submitTypes.length?u.submitTypes.join(", "):"–",hint:"Property, im iframe gelesen"}]:[],F=u?0===B.length?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{children:["Keine offenen Punkte.",C.length?` ${1===C.length?"Ein Hinweis bleibt":`${C.length} Hinweise bleiben`}: ${C.map(a=>a.title).join("; ")}.`:""]}),(0,b.jsxs)("p",{children:["Die Liste prüft nur, was eine Maschine sehen kann. Ob ein Label verständlich und ein Alt-Text passend ist, entscheidest du. Mehr dazu in ",(0,b.jsx)(c.default,{href:"/accessibility/testen/",children:"Barrierefreiheit testen"}),"."]})]}):(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("p",{children:"Offen sind noch:"}),(0,b.jsx)("ul",{className:"hiq-open",children:B.map(a=>(0,b.jsx)("li",{children:a.title},a.id))})]}):null;return(0,b.jsx)(g.f,{title:"Markup-Check: eine Interviewaufgabe",task:(0,b.jsx)("p",{children:"Wähle eine Aufgabe und bearbeite das HTML im Editor. Die Vorschau zeigt dein Markup ohne Skripte. Die Checkliste liest den echten DOM der Vorschau und zeigt, was erfüllt ist und was fehlt. Es gibt keine Punkte, nur die Liste."}),onReset:()=>z(p.start),previewLabel:"Editor und Vorschau",controls:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(e.d,{label:"Aufgabe",value:k,options:j,onChange:a=>{let b=i.find(b=>b.id===a)??i[0];o(a),z(b.start)}}),(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("p",{className:"pg-field-head",children:"Ziel"}),(0,b.jsx)("p",{id:h,className:"hiq-goal",children:p.goal})]}),(0,b.jsxs)("div",{className:"hiq-actions",children:[(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>z(p.start),children:"Startcode laden"}),(0,b.jsx)("button",{type:"button",className:"btn btn-ghost",onClick:()=>z(p.solution),children:"Musterlösung laden"})]})]}),preview:(0,b.jsxs)("div",{className:"hiq-stage",children:[(0,b.jsxs)("div",{className:"pg-field",children:[(0,b.jsx)("label",{htmlFor:a,className:"pg-field-head",children:"Dein HTML (ganzes Dokument)"}),(0,b.jsx)("textarea",{id:a,className:"hiq-editor",value:q,rows:16,spellCheck:!1,autoCapitalize:"off",autoCorrect:"off","aria-describedby":h,onChange:a=>r(a.target.value)})]}),(0,b.jsx)(f.f,{title:"Vorschau: dein Markup",html:x.body,css:n,minHeight:200,onRender:y})]}),aside:u?(0,b.jsx)(G,{checks:u.checks}):null,computed:E,result:F,note:(0,b.jsxs)(b.Fragment,{children:["DOCTYPE, ",(0,b.jsx)("code",{children:"lang"})," und ",(0,b.jsx)("code",{children:"title"})," liest die Seite aus einem mit ",(0,b.jsx)("code",{children:"DOMParser"})," geparsten Dokument. Alles andere stammt aus dem DOM der Vorschau: ",(0,b.jsx)("code",{children:"input.labels"}),", ",(0,b.jsx)("code",{children:"button.type"}),","," ",(0,b.jsx)("code",{children:"getClientRects()"})," und ",(0,b.jsx)("code",{children:"getComputedStyle"})," des iframes. Rollen, Namen, Landmarks und Überschriften sind vereinfacht berechnet (eigene Bibliothek nach HTML-AAM und accname), kein Ergebnis eines Screenreaders."," ",(0,b.jsx)("code",{children:"onclick"})," läuft in der Vorschau nicht, die Liste wertet nur aus, dass es da ist. Die Bilder"," ",(0,b.jsx)("code",{children:"tasse.svg"})," und ",(0,b.jsx)("code",{children:"herz.svg"})," sind feste Grafiken dieser Seite, andere Bildquellen ersetzt die Vorschau durch einen Platzhalter."]})})}])}]);