(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,296802,a=>{"use strict";var b=a.i(843476),c=a.i(271645),d=a.i(174080),e=a.i(88014),f=a.i(720391);let g=(a,b,...c)=>({slug:a,title:b,priority:c}),h=new Map([{id:"grundlagen",title:"React-Grundlagen",description:"Was React macht, JSX, Komponenten und Props, Bedingungen und Listen",outline:[g("was-ist-react","Was ist React?","interview"),g("jsx","JSX verstehen","interview","praxis"),g("komponenten-props","Komponenten und Props","interview","praxis"),g("bedingungen-listen","Bedingungen und Listen","interview","praxis")]},{id:"state",title:"Events und State",description:"Auf Eingaben reagieren, State speichern, richtig ändern und gut strukturieren",outline:[g("events","Events in React","praxis"),g("use-state","useState","interview","praxis"),g("state-snapshot-batching","State als Snapshot und Batching","interview"),g("objekte-arrays-state","Objekte und Arrays im State","interview","praxis"),g("state-struktur","State gut strukturieren","interview","praxis")]},{id:"rendering",title:"Wie React rendert",description:"Render und Commit, Reconciliation, Keys und reine Komponenten",outline:[g("render-commit","Render und Commit","interview"),g("reconciliation-key","Reconciliation und key","interview"),g("reine-komponenten-strictmode","Reine Komponenten und StrictMode","interview","vertiefung")]},{id:"refs-effects",title:"Refs und Effects",description:"Mit dem DOM und der Welt außerhalb von React arbeiten",outline:[g("refs-dom","Refs und der DOM","interview","praxis"),g("use-effect","useEffect verstehen","interview","praxis"),g("effect-abhaengigkeiten","Effect-Abhängigkeiten im Griff","interview","praxis"),g("kein-effect","Wann du keinen Effect brauchst","interview","praxis"),g("use-layout-effect","useLayoutEffect und Timing","vertiefung")]},{id:"hooks",title:"Hooks und Logik teilen",description:"Eigene Hooks, useReducer, Context und React mit TypeScript",outline:[g("eigene-hooks","Regeln der Hooks und eigene Hooks","interview","praxis"),g("use-reducer","useReducer","interview","praxis"),g("context","Context","interview","praxis"),g("react-typescript","React mit TypeScript","interview","praxis")]},{id:"muster",title:"Komponentenmuster",description:"Komposition, Portale, Error Boundaries und Klassenkomponenten",outline:[g("komposition-muster","Komposition und Muster","interview","praxis"),g("portale-dialoge","Portale und Dialoge","praxis"),g("fehler-abfangen","Fehler abfangen","interview","praxis"),g("klassenkomponenten","Klassenkomponenten lesen","interview","vertiefung")]},{id:"formulare",title:"Formulare",description:"Eingaben kontrollieren, Actions, optimistische Updates und Validierung",outline:[g("formulare","Formulare: kontrolliert und unkontrolliert","interview","praxis"),g("actions","Actions und optimistische Updates","interview","praxis"),g("formulare-praxis","Formulare in der Praxis","praxis")]},{id:"daten",title:"Daten laden",description:"Laden mit Effects, Suspense und use und Server State mit TanStack Query",outline:[g("daten-laden","Daten laden mit Effects","interview","praxis"),g("suspense-use","Suspense und use","interview"),g("tanstack-query","Server State mit TanStack Query","interview","praxis")]},{id:"performance",title:"React-Performance",description:"Memoization, React Compiler, Concurrent Rendering, Messen und animierte Übergänge",outline:[g("memo","memo, useMemo und useCallback","interview","praxis"),g("react-compiler","React Compiler","interview","praxis"),g("concurrent-rendering","Concurrent Rendering","interview","vertiefung"),g("messen-verbessern","Messen und verbessern","praxis"),g("view-transition-activity","ViewTransition und Activity","vertiefung")]},{id:"state-routing",title:"State und Routing",description:"Wohin welcher State gehört, State-Bibliotheken und React Router",outline:[g("state-strategie","State-Strategie","interview","praxis"),g("zustand-redux-toolkit","Zustand und Redux Toolkit","interview","praxis"),g("react-router","React Router","praxis")]},{id:"server",title:"React auf dem Server",description:"SSR und Hydration, Server Components, Server Functions und Next.js",outline:[g("ssr-hydration","SSR und Hydration","interview","praxis"),g("server-components","Server Components","interview"),g("server-functions","Server Functions und Sicherheit","interview","praxis"),g("nextjs","Next.js im Überblick","interview","praxis")]},{id:"qualitaet",title:"Qualität",description:"Komponenten testen, Projekte strukturieren und stylen",outline:[g("react-testen","React testen","interview","praxis"),g("architektur-styling","Architektur und Styling","interview","praxis")]},{id:"interview",title:"Interview",description:"Typische Fehler, Coding Challenges und Abschlusstest",outline:[g("typische-fehler","Typische Fehler und Debugging","interview","praxis"),g("interviewvorbereitung","Interviewvorbereitung und Coding Challenges","interview"),g("abschlusstest","Abschlusstest","interview")]}].flatMap(a=>a.outline??[]).map(a=>[a.slug,a.title])),i={"was-ist-react":"Was ist React?",jsx:"JSX","komponenten-props":"Props","bedingungen-listen":"Listen",events:"Events","use-state":"useState","state-snapshot-batching":"Snapshot und Batching","objekte-arrays-state":"Objekte im State","state-struktur":"State-Struktur","render-commit":"Render und Commit","reconciliation-key":"key","reine-komponenten-strictmode":"Reine Komponenten","refs-dom":"Refs","use-effect":"useEffect","effect-abhaengigkeiten":"Abhängigkeiten","kein-effect":"Ohne Effect","use-layout-effect":"useLayoutEffect","eigene-hooks":"Eigene Hooks","use-reducer":"useReducer",context:"Context","react-typescript":"TypeScript","komposition-muster":"Komposition","portale-dialoge":"Portale","fehler-abfangen":"Error Boundaries",klassenkomponenten:"Klassen",formulare:"Formulare",actions:"Actions","formulare-praxis":"Formular-Praxis","daten-laden":"Daten laden","suspense-use":"Suspense","tanstack-query":"TanStack Query",memo:"memo","react-compiler":"Compiler","concurrent-rendering":"Concurrent Rendering","messen-verbessern":"Messen","view-transition-activity":"Activity","state-strategie":"State-Strategie","zustand-redux-toolkit":"Zustand und Redux","react-router":"React Router","ssr-hydration":"Hydration","server-components":"Server Components","server-functions":"Server Functions",nextjs:"Next.js","react-testen":"Testen","architektur-styling":"Architektur und Styling","typische-fehler":"Debugging"},j=["Richtig","Falsch"],k=a=>new Promise(b=>window.setTimeout(b,a));function l({render:a,play:d}){let[f,g]=(0,c.useState)(null);return(0,c.useEffect)(()=>{let b=!1,c=window.setTimeout(()=>{(async function(a,b){let c=[],d=a=>c.push(a),f=document.createElement("div");f.setAttribute("aria-hidden","true"),f.style.cssText="position:absolute;left:-10000px;top:0;width:300px;visibility:hidden;",document.body.append(f);let g=(0,e.createRoot)(f,{onCaughtError:()=>{}});try{return g.render(a(d)),await k(40),await b?.({host:f,log:d,text:()=>(f.textContent??"").trim(),click:async a=>{let b=[...f.querySelectorAll("button, a")].find(b=>b.dataset.t===a||b.textContent===a);if(!b)throw Error(`Knopf „${a}“ fehlt`);b.click(),await k(40)}}),c.join("\n")}finally{g.unmount(),f.remove()}})(a,d).catch(a=>`Messung nicht m\xf6glich: ${a instanceof Error?a.message:String(a)}`).then(a=>{b||g(a)})},0);return()=>{b=!0,window.clearTimeout(c)}},[a,d]),(0,b.jsxs)("div",{className:"ftest-measure",role:"status",children:[(0,b.jsx)("p",{className:"ftest-measure-label",children:"Gerade in deinem Browser mit React ausgeführt:"}),(0,b.jsx)("pre",{children:f??"läuft …"})]})}function m({log:a}){return(0,b.jsx)("div",{onClick:()=>a("Karte"),children:(0,b.jsx)("a",{href:"/kb",onClick:b=>{b.preventDefault(),a("Link")},children:"Keyboard"})})}function n(){let[a,d]=(0,c.useState)(["A"]);return(0,b.jsx)("button",{"data-t":"los",onClick:function(){d([...a,"B"]),d([...a,"C"]),d(a=>[...a,"D"])},children:a.join(" ")})}function o({log:a}){let[e,f]=(0,c.useState)(0),[g,h]=(0,c.useState)(""),[i,j]=(0,c.useState)("");return a(`Render: ${e} ${g} ${i}`.trim()),(0,b.jsx)("button",{onClick:function(){a("Klick"),(0,d.flushSync)(()=>f(1)),h("ok"),j("Fertig")},children:"Los"})}function p({log:a}){let[d,e]=(0,c.useState)(0);return a("Left"),(0,b.jsx)("button",{"data-t":"links",onClick:()=>e(d+1),children:d})}function q({log:a}){return a("Right"),(0,b.jsx)("p",{children:"Rechts"})}function r({log:a}){return a("App"),(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)(p,{log:a}),(0,b.jsx)(q,{log:a})]})}function s({name:a=""}){let[d,e]=(0,c.useState)(0);return(0,b.jsxs)("button",{"data-t":`plus${a}`,onClick:()=>e(d+1),children:[a,d]})}function t(){let[a,d]=(0,c.useState)(!0);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("button",{"data-t":"um",onClick:()=>d(!a)}),a&&(0,b.jsx)(s,{})]})}function u(){let[a,d]=(0,c.useState)(!1),e=(0,b.jsx)(s,{name:"A"},"a"),f=(0,b.jsx)(s,{name:"B"},"b");return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("button",{"data-t":"um",onClick:()=>d(!a)}),(0,b.jsx)("p",{children:a?[f,e]:[e,f]})]})}let v=0;function w({name:a}){let[d,e]=(0,c.useState)(!1);return(0,b.jsxs)("button",{"data-t":a,onClick:function(){e(!0),clearTimeout(v),v=window.setTimeout(()=>e(!1),200)},children:[a,d&&" ✓"]})}function x({log:a}){let[d,e]=(0,c.useState)(1);return(0,c.useEffect)(()=>(a("A an"),()=>a("A aus")),[a]),(0,c.useEffect)(()=>(a("B an"),()=>a("B aus")),[d,a]),(0,b.jsx)("button",{onClick:()=>{a("Wechsel auf Seite 2"),e(2)},children:"Weiter"})}function y({log:a}){return(0,c.useEffect)(()=>{a("Effect")}),(0,c.useLayoutEffect)(()=>{a("Layout")}),a("Render"),(0,b.jsx)("p",{children:"Box"})}function z(a,b){return"add"===b?a+1:2*a}function A(){let[a,d]=(0,c.useReducer)(z,1);return(0,b.jsx)("button",{"data-t":"los",onClick:function(){d("add"),d("double"),d("add")},children:a})}let B=(0,c.createContext)("system"),C=()=>(0,b.jsxs)("i",{children:[(0,c.useContext)(B)," "]});function D({n:a,render:c}){let d=[];for(let b=0;b<a;b++)d.push(c(b));return(0,b.jsx)("p",{children:d})}c.Component;class E extends c.Component{state={count:1,user:{name:"Mia",city:"Berlin"}};rename=()=>this.setState({user:{name:"Bo"}});render(){return this.props.log(JSON.stringify(this.state,null,1).replace(/\s+/g," ")),(0,b.jsx)("button",{onClick:this.rename,children:"Umbenennen"})}}function F(){let[a,d]=(0,c.useState)("");return(0,b.jsxs)("form",{action:async()=>{},children:[(0,b.jsx)("input",{name:"a","aria-label":"a"}),(0,b.jsx)("input",{name:"b","aria-label":"b",value:a,onChange:a=>d(a.target.value)}),(0,b.jsx)("button",{children:"Senden"})]})}let G=(a,b)=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value")?.set?.call(a,b),a.dispatchEvent(new Event("input",{bubbles:!0}))},H=new Promise(()=>{}),I=()=>(0,b.jsx)("p",{children:(0,c.use)(H)}),J=["S","M"],K=(0,c.memo)(function({name:a,log:c}){return c(a),(0,b.jsx)("li",{children:a})});function L({log:a}){let[d,e]=(0,c.useState)(!1);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("button",{"data-t":"neu",onClick:()=>{a("Shop rendert neu"),e(!d)}}),(0,b.jsx)(K,{name:"A",sizes:J,log:a}),(0,b.jsx)(K,{name:"B",sizes:["S","M"],log:a}),(0,b.jsx)(K,{name:"C",sizes:J,log:a})]})}function M({log:a}){let[d,e]=(0,c.useState)("a");return(0,b.jsx)("button",{"data-t":"tab",onClick:function(){a("1"),(0,c.startTransition)(()=>{a("2"),e("b")}),a("3")},children:d})}function N({log:a}){let[d,e]=(0,c.useState)(0);return(0,c.useEffect)(()=>(a("an"),()=>a("aus")),[a]),(0,b.jsx)("button",{"data-t":"plus",onClick:()=>e(d+1),children:d})}function O({log:a}){let[d,e]=(0,c.useState)(!0);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("button",{"data-t":"um",onClick:()=>e(!d)}),(0,b.jsx)(c.Activity,{mode:d?"visible":"hidden",children:(0,b.jsx)(N,{log:a})})]})}function P({log:a}){let[d,e]=(0,c.useState)(0),f=(0,c.useMemo)(()=>`${d} Artikel`,[]);return a(`State: ${d}, Anzeige: ${f}`),(0,b.jsx)("button",{"data-t":"plus",onClick:()=>e(d+1),children:f})}let Q=[{id:"grundlagen",title:"Grundlagen",questions:[{id:"knopf-weg",lesson:"was-ist-react",kind:"Einfachauswahl",q:"`status` wechselt von `open` auf `sent`. Wer entfernt den Knopf aus dem DOM?",code:`function Order({ status }: Props) {
  if (status === 'sent') {
    return <p>Danke!</p>;
  }
  return <button>Bestellen</button>;
}`,options:["React, denn im neuen Ergebnis kommt kein Knopf mehr vor.","Niemand. Es fehlt ein Aufruf von `button.remove()`.","Du selbst, in einem Effect nach dem Wechsel.","Der Browser, sobald `Order` zu Ende gelaufen ist."],answer:[0],explain:"Du beschreibst nur, wie die Seite für `sent` aussieht. React vergleicht das mit dem vorigen Ergebnis und ändert den DOM. Verlockend ist die Suche nach dem fehlenden Befehl, denn mit reinen DOM-Methoden müsstest du ihn wirklich selbst schreiben."},{id:"jsx-werte",lesson:"jsx",kind:"Vorhersage",q:"Welcher Text steht auf der Seite?",code:`<p>
  {['A', 'B']}
  {false}
  {0}
  {'!'}
</p>`,options:["`AB0!`","`AB!`","`A,B0!`","`ABfalse0!`"],answer:[0],explain:"React zeigt die Einträge eines Arrays nacheinander an, ohne Komma. `false` zeigt nichts, die Zahl `0` dagegen schon. Verlockend ist `AB!`, weil `0` in JavaScript auch als falsch gilt. Leer bleiben aber nur `true`, `false`, `null` und `undefined`.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsxs)("p",{children:[["A","B"],!1,0,"!"]}),play:async({log:a,text:b})=>a(`Text: ${b()}`)})},{id:"style-string",lesson:"jsx",kind:"Fehlersuche",q:"Eine dieser Angaben lässt React beim Rendern abbrechen. Welche?",code:`<label
  for="mail"
  class="field"
  style="color: red"
>
  E-Mail
</label>`,options:['`style="color: red"`','`for="mail"`','`class="field"`',"Keine. So schreibt man es auch in HTML."],answer:[0],explain:"`style` braucht ein Objekt: `style={{ color: 'red' }}`. Bei einem Text wirft React einen Fehler. `class` und `for` sind zwar auch falsch, denn sie heißen `className` und `htmlFor`. Dafür gibt es in der Entwicklung aber nur eine Warnung."},{id:"prop-text",lesson:"komponenten-props",kind:"Vorhersage",q:"Eine JavaScript-Datei ohne Typen. Was zeigt die Seite?",code:`function Cart({ quantity }) {
  return <p>{quantity + 1}</p>;
}

<Cart quantity="2" />`,options:["`21`","`3`","`NaN`","`2`"],answer:[0],explain:"In Anführungszeichen ist eine Prop immer ein Text. `'2' + 1` hängt die 1 deshalb an. Eine Zahl gehört in geschweifte Klammern: `quantity={2}`. Die `3` ist verlockend, weil HTML-Attribute genauso aussehen. Mit `quantity: number` hätte TypeScript den Fehler gemeldet."},{id:"key-innen",lesson:"bedingungen-listen",kind:"Fehlersuche",q:"React warnt, dass jedes Kind einer Liste einen eindeutigen `key` braucht. Warum?",code:`function Row({ name }: Props) {
  return <li key={name}>{name}</li>;
}

const rows = names.map((name) => (
  <Row name={name} />
));`,options:["Der `key` steht am `<li>`, er gehört an `<Row>`.","Ein Name darf kein `key` sein, nur eine Zahl.","`Row` muss den `key` als Prop annehmen und weitergeben.","Um die Liste fehlt ein Fragment."],answer:[0],explain:"React braucht den `key` am Element, das direkt in `map` entsteht: `<Row key={name} name={name} />`. Am `<li>` in der Komponente bewirkt er nichts. Weitergeben geht auch nicht, denn `key` kommt nicht als Prop an. Ein Text ist als `key` in Ordnung, solange er eindeutig ist."}]},{id:"state",title:"Events und State",questions:[{id:"link-in-karte",lesson:"events",kind:"Vorhersage",q:"Der Nutzer klickt auf den Link. Was passiert?",code:`<article
  onClick={() => console.log('Karte')}
>
  <a href="/kb" onClick={(e) => {
    e.preventDefault();
    console.log('Link');
  }}>
    Keyboard
  </a>
</article>`,options:["`Link`, dann `Karte`. Die Seite wechselt nicht.","Nur `Link`. Die Seite wechselt nicht.","`Karte`, dann `Link`. Die Seite wechselt nicht.","`Link`, dann `Karte`. Danach öffnet sich `/kb`."],answer:[0],explain:"`preventDefault()` verhindert nur, dass der Browser dem Link folgt. Das Event steigt trotzdem zur Karte auf. Verlockend ist „Nur `Link`“, aber dafür bräuchtest du `stopPropagation()`. Die beiden Methoden haben nichts miteinander zu tun.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(m,{log:a}),play:async({click:a})=>a("Keyboard")})},{id:"falsche-klammern",lesson:"use-state",kind:"Fehlersuche",q:"In JavaScript fehlt im Knopf die Zahl. Beim Klick kommt der Fehler `setCount is not a function`. Warum?",code:`const { count, setCount } = useState(0);

return (
  <button onClick={() => setCount(1)}>
    Artikel: {count}
  </button>
);`,options:["`useState` gibt ein Array zurück und kein Objekt.","Der Startwert `0` ist falsch, es muss `null` sein.","`setCount` darf nicht direkt im `onClick` stehen.","Der Name muss `updateCount` heißen, `set` ist reserviert."],answer:[0],explain:"Es fehlen die eckigen Klammern: `const [count, setCount] = useState(0)`. Ein Array hat keine Eigenschaft `count` oder `setCount`, beide Variablen sind `undefined`. Der Verdacht fällt leicht auf den Startwert, aber eine `0` würde React anzeigen."},{id:"drei-setter",lesson:"state-snapshot-batching",kind:"Vorhersage",q:"Der Nutzer klickt einmal. Was steht danach in `tags`?",code:`const [tags, setTags] = useState(['A']);

function handleClick() {
  setTags([...tags, 'B']);
  setTags([...tags, 'C']);
  setTags((prev) => [...prev, 'D']);
}`,options:["`A`, `C`, `D`","`A`, `B`, `C`, `D`","`A`, `D`","`A`, `C`"],answer:[0],explain:"`tags` ist im ganzen Handler das Array mit `A`. Die zweite Zeile baut darauf auf und überschreibt damit das Ergebnis der ersten. Der Updater bekommt dagegen den vorgemerkten Stand `A`, `C` und hängt `D` an. Alle vier Buchstaben sind verlockend, dafür müssten aber alle Zeilen Updater sein.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(n,{}),play:async({click:a,log:b,text:c})=>{b(`vorher: ${c()}`),await a("los"),b(`nachher: ${c()}`)}})},{id:"flushsync-render",lesson:"state-snapshot-batching",kind:"Vorhersage",q:"Jeder Setter bekommt einen neuen Wert. Wie oft rendert die Komponente nach einem Klick?",code:`function handleClick() {
  flushSync(() => setCount(1));
  setStatus('ok');
  setHint('Fertig');
}`,options:["Zweimal","Einmal","Dreimal","Viermal"],answer:[0],explain:"`flushSync` rendert sofort, das ist der erste Render. Die beiden anderen Setter fasst React danach zu einem zweiten zusammen. „Einmal“ ist verlockend, weil React sonst alles in einem Handler bündelt. `flushSync` ist die Ausnahme.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(o,{log:a}),play:async({click:a})=>a("Los")})},{id:"with-minus-eins",lesson:"objekte-arrays-state",kind:"Vorhersage",q:"Was steht in `next`?",code:`const cart = ['Mouse', 'Cable'];
const index = cart.indexOf('Monitor');
const next = cart.with(index, 'Stand');`,options:["`['Mouse', 'Stand']`","`['Mouse', 'Cable']`","`['Mouse', 'Cable', 'Stand']`","Nichts, es gibt einen Fehler."],answer:[0],explain:"`indexOf` findet nichts und gibt `-1` zurück. `with` zählt negative Zahlen von hinten und ersetzt darum den letzten Eintrag. Verlockend ist, dass ohne Treffer nichts passiert. Prüfe den Index vorher oder nimm `map`, dann bleibt die Liste ohne Treffer gleich.",measure:(0,b.jsx)(f.I,{run:()=>{let a=["Mouse","Cable"],b=a.indexOf("Monitor");return`index: ${b}
next: ${JSON.stringify(a.with(b,"Stand"))}`}})},{id:"akkordeon",lesson:"state-struktur",kind:"Einfachauswahl",q:"Eine Seite hat drei aufklappbare Bereiche. Höchstens einer darf offen sein. Welcher State passt?",options:["`openId` im gemeinsamen Elternteil: die ID des offenen Bereichs oder `null`","`isOpen` in jedem Bereich","`isOpen` in jedem Bereich, dazu ein Effect, der die anderen schließt","Drei Booleans im gemeinsamen Elternteil"],answer:[0],explain:"Mit einer ID können nie zwei Bereiche zugleich offen sein. Drei Booleans im Elternteil sind verlockend, erlauben aber genau diesen verbotenen Zustand, und jeder Handler muss ihn verhindern. State im Bereich selbst kennt die Nachbarn nicht."}]},{id:"rendern",title:"Wie React rendert",questions:[{id:"nachbar",lesson:"render-commit",kind:"Vorhersage",q:"Was loggt ein Klick?",code:`function Left() {
  const [n, setN] = useState(0);
  console.log('Left');
  return <button onClick={
    () => setN(n + 1)}>{n}</button>;
}
function Right() {
  console.log('Right');
  return <p>Rechts</p>;
}
function App() {
  console.log('App');
  return <><Left /><Right /></>;
}`,options:["`Left`","`Left`, `Right`","`App`, `Left`, `Right`","`App`, `Left`"],answer:[0],explain:"Der State gehört `Left`. Ein Update rendert die Komponente mit dem State und alles darunter, hier also nur `Left`. Elternteil und Nachbarn laufen nicht. Verlockend ist die Vorstellung, React rendere bei jeder Änderung die ganze App. Mit StrictMode stünde `Left` in der Entwicklung zweimal da.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(r,{log:a}),play:async({click:a,log:b})=>{b("Klick"),await a("links")}})},{id:"aus-und-ein",lesson:"reconciliation-key",kind:"Vorhersage",q:"`Counter` zählt in eigenem State und steht auf 3. `show` wechselt auf `false` und wieder auf `true`. Was zeigt `Counter`?",code:`<div>
  {show && <Counter />}
</div>`,options:["`0`, der State beginnt neu","`3`, der Platz im Baum ist derselbe","`4`, weil `Counter` noch einmal rendert","Nichts, bis der Nutzer klickt"],answer:[0],explain:"Bei `false` steht dort kein `Counter` mehr. React entfernt ihn samt State. Danach entsteht ein neuer mit dem Startwert. Gleicher Platz allein reicht nicht, die Komponente muss in jedem Render dort stehen. Soll der Wert bleiben, hebst du ihn nach oben oder nimmst `<Activity>`.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(t,{}),play:async({click:a,log:b,text:c})=>{for(let b=0;b<3;b++)await a("plus");b(`nach drei Klicks: ${c()}`),await a("um"),b(`ausgeblendet: ${c()||"(leer)"}`),await a("um"),b(`wieder da: ${c()}`)}})},{id:"key-tausch",lesson:"reconciliation-key",kind:"Vorhersage",q:"Jeder `Counter` zeigt seinen Namen und einen eigenen Zähler. A steht auf 2, B auf 0. Dann wird `flip` zu `true`. Was steht da?",code:`const a = <Counter key="a" name="A" />;
const b = <Counter key="b" name="B" />;

return <p>{flip ? [b, a] : [a, b]}</p>;`,options:["`B0 A2`","`B2 A0`","`B0 A0`","`A2 B0`"],answer:[0],explain:"Der `key` sagt React, wer wer ist. Beide Zähler wandern mit ihrem State an den neuen Platz. `B2 A0` ist verlockend, denn State hängt sonst an der Position. So käme es ohne `key` heraus: Der State bliebe am Platz, nur die Namen würden wechseln.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(u,{}),play:async({click:a,log:b,host:c})=>{let d=()=>[...c.querySelectorAll("p button")].map(a=>a.textContent).join(" ");await a("plusA"),await a("plusA"),b(`vorher: ${d()}`),await a("um"),b(`nachher: ${d()}`)}})},{id:"als-funktion",lesson:"reine-komponenten-strictmode",kind:"Fehlersuche",q:"Kommt ein Produkt dazu, bricht React ab: `Rendered more hooks than during the previous render.` Warum?",code:`function Row(product: Product) {
  const [on, setOn] = useState(false);
  return <li key={product.id}>…</li>;
}

function List({ products }: Props) {
  return products.map((p) => Row(p));
}`,options:["`Row(p)` ist ein normaler Aufruf. Seine Hooks zählen zu `List`.","In den Zeilen einer Liste ist `useState` verboten.","Der `key` steht an der falschen Stelle.","`List` muss ein einzelnes Element zurückgeben."],answer:[0],explain:"Für React ist `Row` hier nur ein Teil von `List`. Mit jedem Produkt ruft `List` einen Hook mehr auf. Mit `<Row key={p.id} … />` bekommt jede Zeile ihren eigenen State. Das Verbot ist verlockend, gilt aber nur für Hooks direkt in Schleifen. In einer eigenen Komponente ist `useState` erlaubt."}]},{id:"refs-effects",title:"Refs und Effects",questions:[{id:"timer-aussen",lesson:"refs-dom",kind:"Vorhersage",q:"Der Nutzer klickt schnell nacheinander auf Maus und Kabel. Was steht nach 5 Sekunden da?",code:`let timer = 0;
function AddButton({ name }: Props) {
  const [on, setOn] = useState(false);
  const hide = () => setOn(false);
  function handleClick() {
    setOn(true);
    clearTimeout(timer);
    timer = setTimeout(hide, 2000);
  }
  return <button onClick={handleClick}>
    {name}{on && ' ✓'}</button>;
}`,options:["„Maus ✓“ und „Kabel“","„Maus“ und „Kabel“","„Maus ✓“ und „Kabel ✓“","„Maus“ und „Kabel ✓“"],answer:[0],explain:"Eine Variable außerhalb der Komponente gibt es nur einmal. Der Klick auf Kabel löscht deshalb den Timer von Maus, und ihr Haken bleibt. Die Variable nach außen zu ziehen ist verlockend, weil sie dort den Render überlebt. Mit `useRef` hat jeder Knopf seine eigene Timer-ID.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsxs)("p",{children:[(0,b.jsx)(w,{name:"Maus"}),(0,b.jsx)(w,{name:"Kabel"})]}),play:async({click:a,log:b,host:c})=>{let d=()=>[...c.querySelectorAll("button")].map(a=>a.textContent).join(" | ");await a("Maus"),await a("Kabel"),b(`nach den Klicks: ${d()}`),await k(500),b(`sp\xe4ter (Timer hier 0,2 s): ${d()}`)}})},{id:"zwei-effects",lesson:"use-effect",kind:"Vorhersage",q:"`page` wechselt von 1 auf 2. Was kommt in der Konsole dazu?",code:`useEffect(() => {
  console.log('A an');
  return () => console.log('A aus');
}, []);

useEffect(() => {
  console.log('B an');
  return () => console.log('B aus');
}, [page]);`,options:["`B aus`, `B an`","`A aus`, `B aus`, `A an`, `B an`","`B an`","`B an`, `B aus`"],answer:[0],explain:"Jeder Effect schaut nur auf seine eigene Liste. A hat nichts, was sich ändern kann. Bei B räumt React erst den alten Durchgang auf und startet dann den neuen. „Nur `B an`“ ist verlockend, wenn man das Cleanup erst beim Entfernen erwartet. Es läuft aber vor jedem neuen Aufbau.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(x,{log:a}),play:async({click:a})=>a("Weiter")})},{id:"cleanup-sofort",lesson:"use-effect",kind:"Fehlersuche",q:"`tick` läuft nie. Warum?",code:`useEffect(() => {
  const id = setInterval(tick, 1000);
  return clearInterval(id);
}, []);`,options:["Das Intervall wird sofort wieder gelöscht. Vor `clearInterval` fehlt `() =>`.","Mit einer leeren Liste startet der Effect nicht.","`tick` fehlt in der Liste, deshalb kennt der Effect die Funktion nicht.","`setInterval` geht nur in Event-Handlern."],answer:[0],explain:"Ein Cleanup ist eine Funktion, die React später aufruft: `return () => clearInterval(id)`. Hier läuft `clearInterval` direkt beim Aufbau, und der Effect gibt `undefined` zurück. Es gibt keine Fehlermeldung. Der Verdacht fällt leicht auf die Liste, aber die entscheidet nur, wann der Effect noch einmal läuft."},{id:"autosave",lesson:"effect-abhaengigkeiten",kind:"Vorhersage",q:"Der Nutzer ändert die Menge 10 Sekunden lang alle 2 Sekunden. Wie oft läuft `save` in dieser Zeit?",code:`useEffect(() => {
  const id = setInterval(() => {
    save(quantity);
  }, 5000);
  return () => clearInterval(id);
}, [quantity]);`,options:["Gar nicht","Zweimal, nach 5 und nach 10 Sekunden","Fünfmal, bei jeder Änderung","Einmal, nach 5 Sekunden"],answer:[0],explain:"Jede neue Menge räumt das Intervall auf und startet ein neues. Die fünf Sekunden beginnen also alle zwei Sekunden von vorn. „Zweimal“ ist verlockend, weil die Liste ja stimmt. Soll das Intervall durchlaufen und trotzdem die neueste Menge lesen, hilft `useEffectEvent`."},{id:"seite-eins",lesson:"kein-effect",kind:"Einfachauswahl",q:"Eine Liste hat die States `query` und `page`. Ändert der Nutzer die Suche, soll wieder Seite 1 erscheinen. Was ist am besten?",options:["Im `onChange` des Suchfelds beide Setter aufrufen","Ein Effect mit `[query]`, der `setPage(1)` aufruft","`page` in eine Ref legen und beim Rendern auf 1 setzen","Dem Suchfeld `key={query}` geben"],answer:[0],explain:"Der Anlass ist die Eingabe, also gehört beides in den Handler. React rendert dann einmal mit den passenden Werten. Der Effect ist verlockend, rendert aber erst die neue Suche mit der alten Seite und danach noch einmal. `key={query}` baut das Feld nach jedem Zeichen neu, und der Fokus geht verloren."},{id:"layout-reihenfolge",lesson:"use-layout-effect",kind:"Vorhersage",q:"`Box` erscheint zum ersten Mal. In welcher Reihenfolge stehen die Zeilen in der Konsole?",code:`function Box() {
  useEffect(() => {
    console.log('Effect');
  });
  useLayoutEffect(() => {
    console.log('Layout');
  });
  console.log('Render');
  return <p>Box</p>;
}`,options:["`Render`, `Layout`, `Effect`","`Render`, `Effect`, `Layout`","`Effect`, `Layout`, `Render`","`Layout`, `Render`, `Effect`"],answer:[0],explain:"Erst läuft die Komponente, dann ändert React den DOM. Layout Effects laufen noch in diesem Schritt, normale Effects danach. `Render`, `Effect`, `Layout` ist verlockend, weil `useEffect` im Code zuerst steht. Diese Reihenfolge zählt aber nur unter Effects derselben Art.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(y,{log:a})})}]},{id:"hooks",title:"Hooks und Context",questions:[{id:"hook-im-handler",lesson:"eigene-hooks",kind:"Vorhersage",q:"Was passiert beim Klick?",code:`function BuyButton() {
  function handleClick() {
    const [count] = useState(1);
    buy(count);
  }
  return (
    <button onClick={handleClick}>
      Kaufen
    </button>
  );
}`,options:["React wirft einen Fehler, `buy` läuft nicht.","`buy(1)` läuft, der State entsteht beim Klick.","`buy(undefined)` läuft.","Beim ersten Klick läuft `buy(1)`, danach kommt ein Fehler."],answer:[0],explain:"Beim Klick rendert gerade keine Komponente. React weiß nicht, wem der State gehören soll, und meldet in der Entwicklung `Invalid hook call. …`. Dass die Funktion *in* der Komponente steht, hilft nicht. Hooks gehören auf die oberste Ebene, der Handler benutzt dann nur ihren Wert."},{id:"reducer-kette",lesson:"use-reducer",kind:"Vorhersage",q:"Der State ist 1. Der Nutzer klickt einmal. Was zeigt die Seite?",code:`function reducer(n: number, a: string) {
  if (a === 'add') return n + 1;
  if (a === 'double') return n * 2;
  return n;
}

function handleClick() {
  dispatch('add');
  dispatch('double');
  dispatch('add');
}`,options:["`5`","`2`","`4`","`3`"],answer:[0],explain:"React arbeitet die Aktionen der Reihe nach ab: 1 + 1 = 2, mal 2 = 4, plus 1 = 5. Jede rechnet mit dem Ergebnis der vorigen. Die `2` ist verlockend, wenn man an `setN(n + 1)` denkt. Dort liest der Handler den alten Wert, der Reducer bekommt dagegen immer den neuesten.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(A,{}),play:async({click:a,log:b,text:c})=>{b(`vorher: ${c()}`),await a("los"),b(`nachher: ${c()}`)}})},{id:"drei-labels",lesson:"context",kind:"Vorhersage",q:"Welche drei Texte stehen nacheinander auf der Seite?",code:`const Theme = createContext('system');
function Label() {
  return <i>{useContext(Theme)}</i>;
}
// im JSX der Seite:
<Theme value="dark">
  <Label />
  <Theme value="light">
    <Label />
  </Theme>
</Theme>
<Label />`,options:["`dark`, `light`, `system`","`dark`, `dark`, `system`","`light`, `light`, `system`","`dark`, `light`, `dark`"],answer:[0],explain:"Es gilt der nächste Provider *über* der Komponente. Über dem dritten `Label` steht keiner, also gilt der Standardwert. `dark` an dritter Stelle ist verlockend, weil der Provider davor steht. Er wirkt aber nur auf das, was in ihm liegt.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)(B,{value:"dark",children:[(0,b.jsx)(C,{}),(0,b.jsx)(B,{value:"light",children:(0,b.jsx)(C,{})})]}),(0,b.jsx)(C,{})]}),play:async({log:a,text:b})=>a(b())})},{id:"never-liste",lesson:"react-typescript",kind:"Fehlersuche",q:"TypeScript meldet: `Type 'string' is not assignable to type 'never'.` Was hilft?",code:`const [names, setNames] = useState([]);

function handleAdd() {
  setNames([...names, 'Mouse']);
}`,options:["`useState<string[]>([])`","`useState([] as const)`","`setNames(names.concat(String('Mouse')))`","`const names: string[] = useState([])`"],answer:[0],explain:"Aus `[]` allein kann TypeScript nicht ablesen, was später hineinkommt, und nimmt `never[]` an. Das Typargument sagt es. Verlockend ist, an der Zeile mit dem Fehler zu arbeiten, aber `'Mouse'` ist schon ein Text. Die Ursache steht beim Startwert."}]},{id:"muster",title:"Komponentenmuster",questions:[{id:"render-prop",lesson:"komposition-muster",kind:"Vorhersage",q:"Was zeigt die Seite?",code:`function Repeat({ n, render }: Props) {
  const out = [];
  for (let i = 0; i < n; i++) {
    out.push(render(i));
  }
  return <p>{out}</p>;
}

<Repeat n={3} render={(i) => i * 2} />`,options:["`024`","`6`","`246`","Nichts, denn niemand ruft `render` auf."],answer:[0],explain:"`render` ist eine normale Funktion als Prop. `Repeat` ruft sie mit 0, 1 und 2 auf und zeigt die Ergebnisse nebeneinander. `246` ist verlockend, aber die Schleife beginnt bei 0. React ruft die Prop nicht von selbst auf, das tut hier `Repeat`.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(D,{n:3,render:a=>2*a}),play:async({log:a,text:b})=>a(`Text: ${b()}`)})},{id:"dialog-portal",lesson:"portale-dialoge",kind:"Richtig oder falsch",q:"Ein `<dialog>` steckt in einer Karte mit `overflow: hidden`. Du öffnest ihn mit `showModal()`. Damit die Karte ihn nicht abschneidet, brauchst du `createPortal`.",options:j,answer:[1],explain:"Falsch. `showModal()` legt den Dialog in den Top Layer, eine Ebene über der ganzen Seite. `overflow` und `z-index` der Eltern spielen dort keine Rolle. Das Portal ist verlockend, weil eigene Menüs aus `div` in so einer Karte wirklich abgeschnitten werden."},{id:"boundary-innen",lesson:"fehler-abfangen",kind:"Fehlersuche",q:"Das ist die einzige Error Boundary der App. Warum erscheint „Ups“ nicht?",code:`function ReviewPage() {
  const review = getReview(); // wirft
  return (
    <ErrorBoundary fallback={<p>Ups</p>}>
      <h1>{review.title}</h1>
    </ErrorBoundary>
  );
}`,options:["Der Fehler entsteht in `ReviewPage`, also oberhalb der Boundary.","`fallback` muss eine Funktion sein.","Boundaries fangen nur Fehler aus Effects.","`getReview` müsste `async` sein."],answer:[0],explain:"Eine Boundary fängt nur Fehler aus Komponenten, die in ihr stehen. `ReviewPage` wirft, bevor sie die Boundary überhaupt zurückgibt. Verlockend ist der Blick aufs JSX, denn dort steht alles richtig. Setz die Boundary um `<ReviewPage />` oder ruf `getReview` in einem Kind auf."},{id:"boundary-klick",lesson:"fehler-abfangen",kind:"Vorhersage",q:"Der Nutzer klickt auf „Kaufen“. Was sieht er danach?",code:`<ErrorBoundary fallback={<p>Ups</p>}>
  <button onClick={() => {
    throw new Error('Kein Lager');
  }}>
    Kaufen
  </button>
</ErrorBoundary>`,options:["Weiter den Knopf","„Ups“ statt des Knopfs","Eine leere Seite","Den Knopf und darunter „Ups“"],answer:[0],explain:"Der Handler läuft beim Klick und nicht beim Rendern. Die Boundary bekommt davon nichts mit, der Fehler steht nur in der Konsole. „Ups“ ist verlockend, weil der Knopf in der Boundary steckt. Im Handler brauchst du `try`/`catch` und eine Meldung im State."},{id:"setstate-flach",lesson:"klassenkomponenten",kind:"Vorhersage",q:"Was steht nach dem Aufruf von `rename()` im State?",code:`state = {
  count: 1,
  user: { name: 'Mia', city: 'Berlin' },
};

rename = () => {
  this.setState({ user: { name: 'Bo' } });
};`,options:["`count` ist 1, in `user` steht nur noch `name`.","`count` ist 1, `user` hat den neuen Namen und weiter `city`.","Nur noch `user`, denn `count` fehlt im Aufruf.","Alles wie vorher, denn `user` wurde nicht kopiert."],answer:[0],explain:"`setState` mischt nur die oberste Ebene. `count` bleibt deshalb, das Objekt `user` wird ganz ersetzt. Verlockend ist die Annahme, es mische auch tiefer. Willst du `city` behalten, kopierst du das alte `user` mit Spread. Der Setter von `useState` mischt gar nichts.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(E,{log:a}),play:async({click:a})=>a("Umbenennen")})}]},{id:"formulare-daten",title:"Formulare und Daten",questions:[{id:"name-fehlt",lesson:"formulare",kind:"Fehlersuche",q:"Im Feld steht eine Adresse. Beim Absenden erscheint trotzdem `null`. Warum?",code:`<form onSubmit={(e) => {
  e.preventDefault();
  const data =
    new FormData(e.currentTarget);
  console.log(data.get('mail'));
}}>
  <label htmlFor="mail">E-Mail</label>
  <input id="mail" type="email" />
  <button>Senden</button>
</form>`,options:['Dem Feld fehlt `name="mail"`.',"Dem Feld fehlen `value` und `onChange`.","`preventDefault()` leert die Felder.","`e.target` wäre richtig statt `e.currentTarget`."],answer:[0],explain:"`FormData` benutzt das `name` der Felder als Schlüssel. Felder ohne `name` fehlen darin. Die `id` ist verlockend, weil sie genauso heißt. Sie verbindet aber nur Label und Feld. `value` und `onChange` sind nicht nötig, `FormData` liest auch unkontrollierte Felder."},{id:"action-parameter",lesson:"actions",kind:"Fehlersuche",q:"Beim Absenden kommt der Fehler `data.get is not a function`. Warum?",code:`async function save(data: FormData) {
  await send(data.get('text'));
  return 'Gespeichert';
}

// in der Komponente
const [message, action] =
  useActionState(save, '');

<form action={action}>…</form>`,options:["Zuerst kommt der alte State, `FormData` ist der zweite Parameter.","Eine Action darf nicht `async` sein.","Der Startwert muss ein `FormData` sein.","`action` gehört an den Knopf und nicht ans Formular."],answer:[0],explain:"`useActionState` ruft deine Funktion mit altem State und `FormData` auf. In `data` steckt hier also der Startwert, ein leerer Text. Die Schreibweise mit einem Parameter ist verlockend, denn direkt an `<form action={save}>` wäre sie richtig. Hier hilft `save(prev: string, data: FormData)`."},{id:"zwei-felder",lesson:"actions",kind:"Vorhersage",q:"Der Nutzer tippt in beide Felder „X“ und sendet. `save` endet ohne Fehler. Was steht danach in den Feldern?",code:`const [b, setB] = useState('');

<form action={save}>
  <input name="a" />
  <input name="b" value={b}
    onChange={(e) =>
      setB(e.target.value)} />
  <button>Senden</button>
</form>`,options:["`a` ist leer, in `b` steht „X“.","Beide sind leer.","In beiden steht „X“.","In `a` steht „X“, `b` ist leer."],answer:[0],explain:"Nach einer Action ohne geworfenen Fehler setzt React die unkontrollierten Felder zurück, also `a`. Das Feld `b` zeigt, was im State steht, und den hat niemand geändert. „Beide leer“ ist verlockend. Für `b` musst du `setB('')` selbst aufrufen.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsx)(F,{}),play:async({host:a,click:b,log:c})=>{let[d,e]=[...a.querySelectorAll("input")];G(d,"X"),G(e,"X"),await k(40),c(`vorher: a = „${d.value}“, b = „${e.value}“`),await b("Senden"),await k(120),c(`danach: a = „${d.value}“, b = „${e.value}“`)}})},{id:"mail-vergeben",lesson:"formulare-praxis",kind:"Mehrfachauswahl",q:"Der Server antwortet: „Diese E-Mail ist schon vergeben.“ Was gehört zu einer guten Anzeige?",options:["Der Text steht beim E-Mail-Feld.","Alle Felder werden geleert.","Das Feld verweist mit `aria-describedby` auf den Text.","Ein roter Rahmen, der Text ist dann nicht nötig."],answer:[0,2],explain:"Fehler vom Server zeigst du genauso an wie eigene: als Text am Feld, mit `aria-invalid` und `aria-describedby` verbunden. Der rote Rahmen allein ist verlockend, sagt aber nicht, was falsch ist, und ist mit einem Screenreader nicht wahrnehmbar. Geleerte Felder machen nur Arbeit."},{id:"fetch-catch",lesson:"daten-laden",kind:"Mehrfachauswahl",q:"`showProducts` selbst wirft nie einen Fehler. Wann läuft `showError`?",code:`fetch('/api/products')
  .then((res) => res.json())
  .then(showProducts)
  .catch(showError);`,options:["Das Gerät hat keine Verbindung.","Der Server antwortet mit 500 und gültigem JSON.","Der Server antwortet mit 200, aber der Body ist kein JSON.","Der Server antwortet mit 404 und gültigem JSON."],answer:[0,2],explain:"`fetch` lehnt nur ab, wenn gar keine Antwort kommt. `res.json()` lehnt ab, wenn sich der Body nicht als JSON lesen lässt. 404 und 500 sind verlockend, aber für `fetch` normale Antworten. Ihr JSON landet als „Produkte“ auf der Seite. Dagegen hilft die Prüfung von `res.ok`."},{id:"zwei-grenzen",lesson:"suspense-use",kind:"Vorhersage",q:"`Reviews` wartet mit `use` noch auf Daten. Was sieht der Nutzer solange?",code:`<Suspense fallback={<p>Seite …</p>}>
  <h1>Keyboard</h1>
  <Suspense fallback={<p>Texte …</p>}>
    <Reviews />
  </Suspense>
</Suspense>`,options:["„Keyboard“ und „Texte …“","Nur „Seite …“","„Seite …“ und „Texte …“","Nur „Keyboard“"],answer:[0],explain:"Zuständig ist die nächste Grenze über der wartenden Komponente. Nur ihr Inhalt wird ersetzt. Die äußere Grenze sieht einen fertigen Inhalt und zeigt ihn. „Nur Seite …“ ist verlockend und käme heraus, wenn es die innere Grenze nicht gäbe.",measure:(0,b.jsx)(l,{render:()=>(0,b.jsxs)(c.Suspense,{fallback:(0,b.jsx)("p",{children:"Seite …"}),children:[(0,b.jsx)("h1",{children:"Keyboard"}),(0,b.jsx)(c.Suspense,{fallback:(0,b.jsx)("p",{children:"Texte …"}),children:(0,b.jsx)(I,{})})]}),play:async({log:a,host:b})=>{await k(400),a([...b.querySelectorAll("h1, p")].map(a=>a.textContent).join("\n"))}})},{id:"stale-time",lesson:"tanstack-query",kind:"Vorhersage",q:"Die Produkte sind geladen. Der Nutzer wechselt die Seite und kommt nach 30 Sekunden zurück. Was passiert?",code:`useQuery({
  queryKey: ['products'],
  queryFn: loadProducts,
  staleTime: 60_000,
});`,options:["Die Produkte sind sofort da. Es startet kein Request.","Die Produkte sind sofort da. Im Hintergrund startet ein Request.","Die Ladeanzeige erscheint, denn der Cache ist leer.","Die alten Produkte bleiben, bis der Nutzer die Seite neu lädt."],answer:[0],explain:"Mit `staleTime: 60_000` gelten die Daten 60 Sekunden als frisch, und frische Daten lädt TanStack Query beim Erscheinen nicht neu. Der Request im Hintergrund ist verlockend, weil er beim Standardwert 0 stimmt. Nach Ablauf der Minute käme er auch hier."}]},{id:"performance",title:"Performance",questions:[{id:"memo-zeilen",lesson:"memo",kind:"Vorhersage",q:"`Shop` rendert neu, weil sich sein eigener State ändert. Was kommt in der Konsole dazu?",code:`const Row = memo(function Row(p: Props) {
  console.log(p.name);
  return <li>{p.name}</li>;
});
const SIZES = ['S', 'M'];

// im JSX von Shop:
<Row name="A" sizes={SIZES} />
<Row name="B" sizes={['S', 'M']} />
<Row name="C" sizes={SIZES} />`,options:["`B`","Nichts","`A`, `B`, `C`","`A`, `C`"],answer:[0],explain:"`memo` vergleicht jede Prop mit `Object.is`. `SIZES` ist immer dasselbe Array, das Array bei B entsteht bei jedem Render neu. „Nichts“ ist verlockend, weil der Inhalt gleich ist. In Arrays und Objekte sieht der Vergleich aber nicht hinein.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(L,{log:a}),play:async({click:a})=>a("neu")})},{id:"compiler-return",lesson:"react-compiler",kind:"Einfachauswahl",q:"Der React Compiler ist aktiv. Im Review steht: „Pack `cheap` in `useMemo`.“ Was antwortest du?",code:`function Cart({ items }: Props) {
  if (items.length === 0) {
    return <p>Leer</p>;
  }
  const cheap = items.filter(isCheap);
  return <List items={cheap} />;
}`,options:["Nicht nötig. Und ein Hook dürfte hier gar nicht stehen.","Gute Idee, nach einem `return` merkt der Compiler nichts mehr.","Gute Idee, aber mit leerer Liste als Abhängigkeit.","Nur nötig, wenn `List` in `memo` steckt."],answer:[0],explain:"Der Compiler merkt `cheap` von selbst, auch nach dem frühen `return`. Ein `useMemo` an dieser Stelle verletzt die Regeln der Hooks, denn bei leerem Warenkorb würde es nicht aufgerufen. Verlockend ist, die Grenze von `useMemo` auf den Compiler zu übertragen. Er fügt aber keine Hooks an dieser Stelle ein."},{id:"transition-sofort",lesson:"concurrent-rendering",kind:"Vorhersage",q:"Was steht nach einem Klick in der Konsole?",code:`function handleClick() {
  console.log('1');
  startTransition(() => {
    console.log('2');
    setTab('reviews');
  });
  console.log('3');
}`,options:["`1`, `2`, `3`","`1`, `3`, `2`","`1`, `3`","`2`, `1`, `3`"],answer:[0],explain:"React ruft die Funktion in `startTransition` sofort auf. Aufgeschoben ist nur der Render, den `setTab` auslöst. `1`, `3`, `2` ist verlockend, weil es an `setTimeout` erinnert. React wartet hier aber nicht, es merkt sich nur, welche Setter aufgerufen wurden.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(M,{log:a}),play:async({click:a})=>a("tab")})},{id:"deferred-requests",lesson:"concurrent-rendering",kind:"Richtig oder falsch",q:"Die Suche fragt bei jeder Eingabe den Server. Mit `useDeferredValue` statt Debounce gehen beim schnellen Tippen weniger Requests hinaus.",options:j,answer:[1],explain:"Falsch. `useDeferredValue` macht nur den Render weniger dringend, es wartet keine feste Zeit und spart von sich aus keine Requests. Der Tausch ist verlockend, weil beides das Tippen flüssiger machen kann. Für weniger Requests bleibt Debounce richtig."},{id:"profiler-zeile",lesson:"messen-verbessern",kind:"Einfachauswahl",q:"Diese Zeile kommt aus `onRender` von einem `<Profiler>`. Was sagt sie?",code:`// actualDuration: 2 ms
// baseDuration:  40 ms
Shop  update  2  40`,options:["React hat bei diesem Update den größten Teil übersprungen.","Das Update hat zusammen 42 ms gedauert.","Der erste Render dauerte 2 ms, dieses Update 40 ms.","Das Update ist 38 ms langsamer als erwartet."],answer:[0],explain:"`actualDuration` ist die gemessene Zeit dieses Updates. `baseDuration` schätzt, was es kosten würde, wenn alles darin rendern müsste. Ein großer Abstand heißt: `memo` oder State weiter unten wirkt. Verlockend ist, die hohe Zahl für die echte Dauer zu halten."},{id:"activity-zaehler",lesson:"view-transition-activity",kind:"Vorhersage",q:"`Counter` steckt in `<Activity>` und zeigt 3. Der Bereich wird versteckt und wieder gezeigt. Welche Zahl steht da, und was kam in der Konsole dazu?",code:`function Counter() {
  const [n, setN] = useState(0);
  useEffect(() => {
    console.log('an');
    return () => console.log('aus');
  }, []);
  return <PlusButton n={n} setN={setN} />;
}`,options:["`3`, dazu kamen `aus` und `an`","`3`, in der Konsole nichts","`0`, dazu kamen `aus` und `an`","`0`, in der Konsole nichts"],answer:[0],explain:"`<Activity>` behält State und DOM, baut die Effects beim Verstecken aber ab und beim Zeigen neu auf. „Nichts“ in der Konsole ist verlockend und stimmt, wenn du nur mit CSS versteckst. Die 0 käme bei `{open && <Counter />}` heraus.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(O,{log:a}),play:async({click:a,log:b,text:c})=>{for(let b=0;b<3;b++)await a("plus");b(`Anzeige: ${c()}`),b("verstecken und wieder zeigen"),await a("um"),await k(200),await a("um"),await k(100),b(`Anzeige: ${c()}`)}})}]},{id:"state-server",title:"State, Routing und Server",questions:[{id:"farbschema",lesson:"state-strategie",kind:"Einfachauswahl",q:"Das Farbschema wählt der Nutzer selbst. Viele Komponenten an verschiedenen Stellen lesen es, es wechselt selten. Was passt am besten?",options:["Ein Context","Ein eigener `useState` in jeder Komponente","Ein Cache wie TanStack Query","Ein Suchparameter in der URL"],answer:[0],explain:"Viele entfernte Leser und seltene Änderungen sind der typische Fall für Context. In die URL gehört, was eine Ansicht beschreibt, die man teilen will. Wer einen Link öffnet, soll aber nicht das Farbschema des Absenders bekommen. TanStack Query ist für Daten vom Server da."},{id:"ganzer-store",lesson:"zustand-redux-toolkit",kind:"Fehlersuche",q:"Der Store enthält `items` und den Suchtext `query`. Beim Tippen in der Suche rendert `CartBadge` mit. Was hilft?",code:`function CartBadge() {
  const shop = useShop((s) => s);
  return <b>{shop.items.length}</b>;
}`,options:["Nur `(s) => s.items.length` auswählen","`CartBadge` in `memo` packen","Den Selektor in `useCallback` packen","`query` nicht mehr anzeigen"],answer:[0],explain:"Der Selektor holt den ganzen State, und der ist nach jeder Änderung ein neues Objekt. Die Anzahl bleibt beim Tippen gleich, also rendert `CartBadge` nicht. `memo` ist verlockend, vergleicht aber nur Props und wirkt nicht gegen Änderungen aus dem Store."},{id:"param-text",lesson:"react-router",kind:"Fehlersuche",q:"Es gibt ein Produkt mit der ID 2. Trotzdem ist `product` bei `/products/2` immer `undefined`. Warum?",code:`// Route: /products/:id
// p.id ist eine Zahl
const { id } = useParams();
const product = products.find(
  (p) => p.id === id
);`,options:["`id` ist der Text `'2'` und nicht die Zahl 2.","`useParams` liefert beim ersten Render nichts.","`find` gibt ein Array zurück.","Der Name muss `productId` sein."],answer:[0],explain:"Eine Adresse besteht aus Text, und `useParams` wandelt nichts um. `2 === '2'` ist `false`. Verlockend ist ein Problem beim Laden, aber der Wert ist schon im ersten Render da. Wandle ihn mit `Number(id)` um und prüfe das Ergebnis, denn jeder kann die Adresse ändern."},{id:"server-konsole",lesson:"ssr-hydration",kind:"Vorhersage",q:"Ein Server macht aus dieser Komponente HTML. Was steht in der Konsole des *Servers*?",code:`function Cart() {
  console.log('A');
  const [n] = useState(() => {
    console.log('B');
    return 1;
  });
  useEffect(() => {
    console.log('C');
  });
  return <p>{n}</p>;
}`,options:["`A`, `B`","`A`","`A`, `B`, `C`","Nichts, Hooks laufen nur im Browser."],answer:[0],explain:"Der Server ruft die Komponente auf und braucht den Startwert für das HTML. Effects laufen erst im Browser. „Nur `A`“ ist verlockend, wenn man Hooks für Browser-Code hält. Deshalb bricht auch `useState(() => window.innerWidth)` auf dem Server ab."},{id:"use-client-wer",lesson:"server-components",kind:"Mehrfachauswahl",q:"Diese Komponenten stehen direkt in einer Seite, die eine Server Component ist. Welche brauchen `'use client'`?",options:["Ein Mengenwähler mit `useState`","Eine Produktliste, die mit `await` die Datenbank liest","Ein Knopf, dessen `onClick` einen Text kopiert","Eine Karte, die nur Name und Preis zeigt"],answer:[0,2],explain:"State und Event-Handler brauchen Code im Browser. Die Liste muss sogar auf dem Server bleiben, denn dort liegt die Datenbank. Bei der Karte ist `'use client'` verlockend, weil man an „Komponente im Browser“ denkt. Sie braucht aber keinen eigenen Code dort, das fertige Ergebnis reicht."},{id:"fremde-bestellung",lesson:"server-functions",kind:"Fehlersuche",q:"`requireUser` wirft, wenn niemand angemeldet ist. Welche Prüfung fehlt hier?",code:`'use server';
const Id = z.number().int().positive();

export async function deleteOrder(
  input: unknown,
) {
  const user = await requireUser();
  const id = Id.parse(input);
  await db.orders.delete(id);
}`,options:["Ob die Bestellung diesem Nutzer gehört","Ob `input` wirklich eine Zahl ist","Ob der Knopf auf der Seite sichtbar war","Keine. Anmeldung und Eingabe sind geprüft."],answer:[0],explain:"Jeder angemeldete Nutzer könnte hier die Nummer einer fremden Bestellung schicken. `user` wird zwar geladen, aber nie mit der Bestellung verglichen. „Keine“ ist verlockend, weil das Schema vorhanden ist. Es prüft aber nur die Form des Werts und nicht das Recht daran."},{id:"rueckgabetyp",lesson:"server-functions",kind:"Richtig oder falsch",q:"Eine Server Function hat den Rückgabetyp `Promise<{ name: string }>` und gibt den ganzen Nutzer aus der Datenbank zurück. In den Browser gelangt deshalb nur `name`.",options:j,answer:[1],explain:"Falsch. Typen gibt es zur Laufzeit nicht, sie entfernen keine Felder. Das ganze Objekt geht über die Leitung, auch der `passwordHash`. Der Typ ist verlockend, weil TypeScript den Zugriff auf andere Felder im Code verbietet. Bau stattdessen ein neues Objekt: `{ name: user.name }`."},{id:"layout-wirft",lesson:"nextjs",kind:"Vorhersage",q:"Next.js, App Router: `app/shop/layout.tsx` wirft beim Rendern einen Fehler. Welche Datei zeigt die Meldung?",code:`app/layout.tsx
app/error.tsx
app/shop/layout.tsx     wirft
app/shop/error.tsx
app/shop/page.tsx`,options:["`app/error.tsx`","`app/shop/error.tsx`","`app/shop/page.tsx`","Keine, die Seite bleibt immer leer."],answer:[0],explain:"`error.tsx` umschließt die Seite in ihrem Ordner, aber nicht das Layout daneben. Dieses liegt außen herum, also ist erst die nächste `error.tsx` weiter oben zuständig. `app/shop/error.tsx` ist verlockend, weil sie im selben Ordner liegt."},{id:"layout-suche",lesson:"nextjs",kind:"Einfachauswahl",q:"Eine Seite im App Router bekommt `searchParams`, ein Layout nicht. Warum?",options:["Das Layout rendert beim Seitenwechsel nicht neu, die Werte wären veraltet.","Ein Layout ist immer eine Client Component.","Ein Layout darf keine Props bekommen.","Die Suchparameter gibt es nur im Browser."],answer:[0],explain:"Ein Layout bleibt beim Wechsel zwischen seinen Seiten stehen. Es würde also weiter die Werte der alten Adresse zeigen. Verlockend ist „nur im Browser“, aber der Server kennt die Adresse aus der Anfrage. Deshalb kann die Seite sie über `searchParams` lesen."}]},{id:"qualitaet",title:"Tests, Aufbau und Debugging",questions:[{id:"klick-in-waitfor",lesson:"react-testen",kind:"Fehlersuche",q:"Der Server antwortet mal schnell, mal langsam. Manchmal ist der Test rot, weil zwei Artikel im Korb liegen. Warum?",code:`await waitFor(async () => {
  await user.click(addButton);
  expect(
    screen.getByText('1 im Warenkorb')
  ).toBeInTheDocument();
});`,options:["`waitFor` wiederholt die ganze Funktion, auch den Klick.","`user.click` löst immer zwei Klicks aus.","Vor `getByText` fehlt ein `await`.","`waitFor` wartet nur auf Timer und nicht auf den Server."],answer:[0],explain:"Solange die Prüfung scheitert, führt `waitFor` die Funktion noch einmal aus und klickt dabei erneut. Der Klick gehört davor. Danach reicht `await screen.findByText(…)`. Ein `await` vor `getByText` ist verlockend, bewirkt aber nichts, denn `getBy` sucht nur einmal."},{id:"cache-im-test",lesson:"react-testen",kind:"Fehlersuche",q:"Der zweite Test erwartet zuerst „Lädt …“. Allein ist er grün, nach dem ersten Test rot: Die Produkte stehen sofort da. Warum?",code:`const client = new QueryClient();
function renderShop() {
  return render(
    <QueryClientProvider client={client}>
      <Shop />
    </QueryClientProvider>
  );
}`,options:["Beide Tests teilen sich einen Cache.","Vor `render` fehlt `await`.","Der Provider darf im Test nicht vorkommen.","`render` zeigt immer noch die Komponente aus dem ersten Test."],answer:[0],explain:"`client` entsteht einmal für die ganze Datei und behält die Produkte aus dem ersten Test. Leg ihn in `renderShop` an, dann bekommt jeder Test einen neuen Cache. Verlockend ist der Verdacht auf Reste im DOM. Der Cache liegt aber außerhalb der Komponente und überlebt, auch wenn sie entfernt ist."},{id:"zwei-booleans",lesson:"architektur-styling",kind:"Einfachauswahl",q:"Ein Knopf ist entweder normal oder gefährlich. Trotzdem erlaubt TypeScript diese Zeile. Was schlägst du im Review vor?",code:`type Props = {
  isPrimary?: boolean;
  isDanger?: boolean;
};

<Button isPrimary isDanger />`,options:["Eine Prop `variant: 'primary' | 'danger'`","Einen Kommentar, dass nur eine der beiden erlaubt ist","Eine Prop `variant: string`","Eine Prüfung in `Button`, bei der `isDanger` gewinnt"],answer:[0],explain:"Eine Prop hat immer genau einen Wert, die unmögliche Kombination lässt sich nicht mehr schreiben. Die Prüfung in `Button` ist verlockend, versteckt den Fehler des Aufrufers aber nur. Mit `string` geht auch jeder Tippfehler durch."},{id:"devtools-label",lesson:"typische-fehler",kind:"Fehlersuche",q:"Nach drei Klicks zeigen die React DevTools `count` mit dem Wert 3. Im Knopf steht weiter „0 Artikel“. Wo liegt der Fehler?",code:`const [count, setCount] = useState(0);
const label = useMemo(
  () => \`$\{count} Artikel\`, []);
const add = () => setCount(count + 1);

<button onClick={add}>{label}</button>`,options:["Bei `label`: Die leere Liste behält den ersten Text.","Bei `add`: Die Funktion rechnet mit einem alten `count`.","Beim Rendern: Die Komponente rendert nach dem Klick nicht.","In der Elternkomponente: Sie gibt einen alten Wert weiter."],answer:[0],explain:"Der State stimmt, also arbeitet `add` richtig. Der Fehler liegt zwischen State und Anzeige. `label` berechnet React nur beim ersten Mal. `add` ist verlockend, weil der Handler bei alten Werten oft schuld ist, doch dann stünde in den DevTools eine 1. Hier reicht der Text ohne `useMemo`.",measure:(0,b.jsx)(l,{render:a=>(0,b.jsx)(P,{log:a}),play:async({click:a})=>{for(let b=0;b<3;b++)await a("plus")}})},{id:"lint-hooks",lesson:"typische-fehler",kind:"Mehrfachauswahl",q:"Welche Fehler meldet `eslint-plugin-react-hooks` mit dem Preset `recommended` schon beim Schreiben?",options:["Ein `useState` nach einem frühen `return`","Der Index als `key` in einer Liste","Ein fehlender Eintrag in der Liste eines Effects","Ein `fetch` ohne Prüfung von `res.ok`"],answer:[0,2],explain:"Dafür gibt es die Regeln `rules-of-hooks` und `exhaustive-deps`. Der Index als `key` ist verlockend, weil er ein so bekannter Fehler ist. Dieses Plugin hat dafür aber keine Regel, darauf achtest du im Review. Um `fetch` kümmert es sich auch nicht."}]}],R=Q.flatMap(a=>a.questions.map(a=>a.id)),S=Q.map(a=>({id:a.id,title:a.title,questions:a.questions.map(a=>{let c=function(a,b){let c=a.options.length,d=(3*b+1)%c;if(a.options===j||0===d)return a;let e=a=>(a+d)%c,f=Array(c);return a.options.forEach((a,b)=>{f[e(b)]=a}),{...a,options:f,answer:a.answer.map(e).sort((a,b)=>a-b)}}(a,R.indexOf(a.id));return{id:c.id,kind:c.kind,q:(0,f.t)(c.q),code:c.code?[c.code]:void 0,options:c.options.map(a=>(0,f.t)(a)),answer:c.answer,explain:(0,b.jsx)("p",{children:(0,f.t)(c.explain)}),lessons:[{href:`/react/${c.lesson}/`,title:h.get(c.lesson)??c.lesson,short:i[c.lesson]}],measure:c.measure}})}));a.s(["default",0,function(){return(0,b.jsx)(f.Q,{name:"React",areas:S})}],296802)}]);