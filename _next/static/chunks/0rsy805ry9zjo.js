(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,681999,a=>{"use strict";var b=a.i(843476),c=a.i(522016),d=a.i(271645),e=a.i(230130),f=a.i(808709),g=a.i(971052);let h=[{value:"struktur",label:"Struktur und Sprache"},{value:"bilder",label:"Bilder und Links"},{value:"tastatur",label:"Tastatur und Fokus"},{value:"wahrnehmung",label:"Kontrast und Bewegung"},{value:"formulare",label:"Formular und Meldungen"}],i="4.14.1",j=[{id:1,cat:"struktur",where:"Kopfbereich und Seitenaufbau",title:"Keine Landmarks, kein Skip-Link",sc:"Best Practice (Bezug: 2.4.1 Blöcke umgehen, A)",severity:"gering",why:"Ohne header, nav und main kann niemand per Screenreader zum Inhalt springen. 2.4.1 gilt hier knapp als erfüllt, weil es Überschriften gibt.",fix:`<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header>… <nav aria-label="Hauptnavigation">…</nav></header>
<main id="inhalt" tabindex="-1">…</main>`,lesson:{href:"/accessibility/semantic-html/",title:"Semantisches HTML"},axe:["landmark-one-main","region"]},{id:2,cat:"struktur",where:"Die Zwischenüberschriften",title:"Überschriften springen von h1 auf h4",sc:"Best Practice (Bezug: 1.3.1 Info und Beziehungen, A)",severity:"gering",why:"Wer per Überschriften springt, sucht h2 und h3 vergeblich. WCAG verbietet Sprünge nicht ausdrücklich, die Ebene soll aber zum Inhalt passen.",fix:`<h1>Italienisch f\xfcr den Urlaub (A1)</h1>
<h2>Worum geht es?</h2>  <!-- statt h4 -->`,lesson:{href:"/accessibility/semantic-html/",title:"Semantisches HTML"},axe:["heading-order"]},{id:3,cat:"struktur",where:"Das Motto im Text",title:"Italienisches Zitat ohne lang",sc:"3.1.2 Sprache von Teilen (AA)",severity:"gering",why:"Der Screenreader liest das Italienische mit deutscher Aussprache. Das ist kaum zu verstehen.",fix:'„<span lang="it">Chi va piano, va sano e va lontano.</span>“',lesson:{href:"/accessibility/kognitive-barrierefreiheit/",title:"Kognitive Barrierefreiheit"},axe:[]},{id:4,cat:"struktur",where:"Die Termin-Tabelle",title:"Tabelle ohne Kopfzellen",sc:"1.3.1 Info und Beziehungen (A)",severity:"mittel",why:"Die erste Zeile ist nur fett. Der Screenreader nennt in den Zellen keine Spalte, „19.01.2027“ steht ohne Bezug da.",fix:`<caption>Die ersten drei von acht Abenden</caption>
<tr><th scope="col">Abend</th><th scope="col">Datum</th>…</tr>`,lesson:{href:"/accessibility/tabellen-grids/",title:"Tabellen und Data Grids"},axe:[]},{id:5,cat:"bilder",where:"Das große Kursbild",title:"Bild ohne alt",sc:"1.1.1 Nicht-Text-Inhalte (A)",severity:"mittel",why:"Ohne alt liest mancher Screenreader den Dateinamen oder die Adresse vor, hier eine lange data:-URL.",fix:'<img src="kurs.svg" alt="Aufgeschlagenes Lehrbuch und eine Tasse Kaffee">',lesson:{href:"/accessibility/bilder-alt-texte/",title:"Bilder, Icons und Alt-Texte"},axe:["image-alt"]},{id:6,cat:"bilder",where:"Die Wellenlinie unter dem Text",title:"Deko-Bild mit Dateiname als alt",sc:"1.1.1 Nicht-Text-Inhalte (A)",severity:"gering",why:"Ein Dateiname ist keine Alternative. Und Deko soll gar nicht vorgelesen werden.",fix:'<img class="wave" src="welle.svg" alt="">',lesson:{href:"/accessibility/bilder-alt-texte/",title:"Bilder, Icons und Alt-Texte"},axe:[]},{id:7,cat:"bilder",where:"Der Link unter der Tabelle",title:"Linktext „hier“",sc:"2.4.4 Linkzweck (im Kontext) (A): knapp erfüllt, 2.4.9 (AAA) nicht",severity:"gering",why:"Der Satz drumherum erklärt das Ziel, das reicht für 2.4.4. In der Linkliste des Screenreaders steht aber nur „hier“.",fix:'<p><a href="#agb">Kosten und Rücktritt</a> stehen in den Teilnahmebedingungen.</p>',lesson:{href:"/accessibility/navigation-seitentitel/",title:"Navigation, Seitentitel und SPAs"},axe:[]},{id:8,cat:"bilder",where:"Das Herz neben dem Titel",title:"Icon-Button ohne Namen",sc:"4.1.2 Name, Rolle, Wert (A)",severity:"mittel",why:"Der Screenreader sagt nur „Schalter“. Ob er merkt, teilt oder löscht, bleibt offen.",fix:`<button type="button" aria-label="Auf die Merkliste" aria-pressed="false">
  <svg aria-hidden="true">…</svg>
</button>`,lesson:{href:"/accessibility/bilder-alt-texte/",title:"Bilder, Icons und Alt-Texte"},axe:["button-name"]},{id:9,cat:"tastatur",where:"„Jetzt anmelden“",title:"div statt Button",sc:"2.1.1 Tastatur (A), 4.1.2 Name, Rolle, Wert (A)",severity:"Blocker",why:"Per Tab nicht erreichbar, keine Rolle. Wer nur die Tastatur nutzt, kann sich nicht anmelden.",fix:'<button type="submit" class="blue-btn">Jetzt anmelden</button>',lesson:{href:"/accessibility/native-oder-eigen/",title:"Native Elemente oder eigene Komponente?"},axe:[]},{id:10,cat:"tastatur",where:"Das Kästchen „Ich akzeptiere …“",title:"Eigene Checkbox nur mit der Maus",sc:"2.1.1 Tastatur (A), 4.1.2 Name, Rolle, Wert (A)",severity:"Blocker",why:"Nicht fokussierbar, keine Rolle, kein Zustand. Ohne Haken keine Anmeldung, also wieder ein Blocker.",fix:`<label class="check">
  <input type="checkbox" id="agree"> Ich akzeptiere die Teilnahmebedingungen.
</label>`,lesson:{href:"/accessibility/native-oder-eigen/",title:"Native Elemente oder eigene Komponente?"},axe:[]},{id:11,cat:"tastatur",where:"Links und Buttons beim Tabben",title:"Kein sichtbarer Fokus",sc:"2.4.7 Fokus sichtbar (AA)",severity:"hoch",why:"a:focus und button:focus haben outline: none. Wer tabbt, sieht nicht, wo er ist.",fix:`:focus-visible {
  outline: 3px solid #b3006b;
  outline-offset: 2px;
}`,lesson:{href:"/accessibility/tastatur-fokus/",title:"Tastatur und Fokus"},axe:[]},{id:12,cat:"tastatur",where:"„Kursdetails“",title:"Dialog ohne Fokus-Management",sc:"2.4.3 Fokus-Reihenfolge (A), 4.1.2 Name, Rolle, Wert (A)",severity:"mittel",why:"Der Fokus bleibt hinter der Abdeckung, Tab läuft durch die Seite dahinter. Keine Rolle dialog, kein Name. Nach „Schließen“ ist der Fokus weg.",fix:`<dialog id="dlg" aria-labelledby="dlg-title">…</dialog>
<script>
  details.addEventListener('click', () => dlg.showModal());
  dlg.addEventListener('close', () => details.focus());
</script>`,lesson:{href:"/accessibility/dialoge-popover/",title:"Dialoge, Popover und Tooltips"},axe:[]},{id:13,cat:"tastatur",where:"Herz und Teilen",title:"Klickziele zu klein und zu eng",sc:"2.5.8 Zielgröße (Minimum) (AA)",severity:"mittel",why:"18 × 18 px und nur 4 px Abstand. Wer zittert oder mit dem Daumen tippt, trifft leicht das falsche Ziel.",fix:`.tools { gap: 8px; }
.tools button { width: 32px; height: 32px; } /* mind. 24 \xd7 24 */`,lesson:{href:"/accessibility/touch-gesten/",title:"Touch, Gesten und Zielgrößen"},axe:[],axeNote:"Die Regel target-size ist in axe-core 4.14.1 standardmäßig ausgeschaltet. Mit runOnly und dem Tag wcag22aa meldet axe beide Buttons."},{id:14,cat:"wahrnehmung",where:"Der Hinweis unter dem E-Mail-Feld",title:"Hinweistext zu hell",sc:"1.4.3 Kontrast (Minimum) (AA)",severity:"mittel",why:"#a3a3a3 auf Weiß liegt deutlich unter 4,5:1. Bei Sonne oder schwacher Sicht ist der Text kaum lesbar.",fix:".hint { color: #595959; } /* 7,00:1 auf Weiß */",lesson:{href:"/accessibility/farbe-kontrast/",title:"Farbe und Kontrast"},axe:["color-contrast"]},{id:15,cat:"wahrnehmung",where:"Der gelbe Banner oben",title:"Banner wechselt ohne Pause",sc:"2.2.2 Pausieren, Beenden, Ausblenden (A)",severity:"mittel",why:"Der Text wechselt alle 3 s von selbst, ohne Pause-Button. Wer langsam liest, verpasst ihn, und die Bewegung lenkt ab.",fix:`<section aria-label="Neuigkeiten">
  <span id="slide">…</span>
  <button type="button" id="pause">Pause</button>
</section>`,lesson:{href:"/accessibility/bewegung/",title:"Bewegung und Animation"},axe:[]},{id:16,cat:"formulare",where:"Die zwei Eingabefelder",title:"Placeholder statt Label",sc:"3.3.2 Beschriftungen oder Anweisungen (A), Einordnung dieses Audits",severity:"hoch",why:"Beim Tippen verschwindet die Beschriftung. Einen Namen hat das Feld trotzdem, darum meldet axe nichts.",fix:`<label for="mail">E-Mail</label>
<input type="email" id="mail" autocomplete="email">`,lesson:{href:"/accessibility/formulare/",title:"Barrierefreie Formulare"},axe:[]},{id:17,cat:"formulare",where:"Fehler beim Absenden (leer lassen)",title:"Fehler nur als rote Farbe",sc:"1.4.1 Benutzung von Farbe (A), 3.3.1 Fehlerkennzeichnung (A)",severity:"hoch",why:"Nur der Rahmen wird rot. Kein Text sagt, was falsch ist, der Screenreader erfährt nichts.",fix:`<input id="mail" aria-invalid="true" aria-describedby="mail-err">
<p id="mail-err">Bitte gib eine E-Mail-Adresse wie name@example.com ein.</p>`,lesson:{href:"/accessibility/formulare/",title:"Barrierefreie Formulare"},axe:[]},{id:18,cat:"formulare",where:"Die Meldung nach dem Absenden",title:"Meldung verschwindet ohne Ansage",sc:"4.1.3 Statusmeldungen (AA)",severity:"mittel",why:"Die Meldung erscheint 3 s lang ohne Live-Region. Screenreader sagen nichts, und wer langsam liest, verpasst sie.",fix:`<p role="status" id="status"></p> <!-- von Anfang an im DOM -->
<script>status.textContent = 'Anmeldung gespeichert.';</script>`,lesson:{href:"/accessibility/live-regionen/",title:"Dynamische Inhalte und Live-Regionen"},axe:[]}],k=[{id:"button-name",nodes:1},{id:"color-contrast",nodes:1},{id:"heading-order",nodes:1},{id:"image-alt",nodes:1},{id:"landmark-one-main",nodes:1},{id:"region",nodes:14}],l=a=>`data:image/svg+xml,${encodeURIComponent(a)}`,m=l('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 28"><rect width="28" height="28" rx="6" fill="#ffffff"/><path d="M6 8l8 13 8-13" fill="none" stroke="#1d4f6e" stroke-width="3.5"/><text x="34" y="19" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#ffffff">VHS Musterstadt</text></svg>'),n=l('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140"><rect width="320" height="140" fill="#f3e9dc"/><rect y="96" width="320" height="44" fill="#b98a5e"/><path d="M70 96 L150 84 L150 40 L70 52 Z" fill="#ffffff" stroke="#6b4c2f" stroke-width="2"/><path d="M150 84 L230 96 L230 52 L150 40 Z" fill="#fdfaf5" stroke="#6b4c2f" stroke-width="2"/><g stroke="#9a8a78" stroke-width="2"><line x1="84" y1="60" x2="138" y2="52"/><line x1="84" y1="70" x2="138" y2="62"/><line x1="162" y1="52" x2="216" y2="60"/><line x1="162" y1="62" x2="216" y2="70"/></g><rect x="250" y="72" width="30" height="26" rx="4" fill="#ffffff" stroke="#6b4c2f" stroke-width="2"/><path d="M280 78 q12 2 0 14" fill="none" stroke="#6b4c2f" stroke-width="3"/><ellipse cx="265" cy="99" rx="24" ry="4" fill="#e9e1d6"/></svg>'),o=l('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 12" preserveAspectRatio="none"><path d="M0 6 Q20 0 40 6 T80 6 T120 6 T160 6 T200 6 T240 6 T280 6 T320 6" fill="none" stroke="#e0a33a" stroke-width="2"/></svg>'),p='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',q='<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/></svg>',r=`
*, *::before, *::after { box-sizing: border-box; }
html { background: #ffffff; }
body { margin: 0; font: 15px/1.5 system-ui, sans-serif; color: #1f1f1f; background: #ffffff; }
img { max-width: 100%; }
.top { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 6px 12px; padding: 8px 12px; background: #1d4f6e; }
.top a { color: #ffffff; }
.nav a { margin-left: 12px; }
.news { display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 6px 12px; background: #fff1cc; font-weight: 600; }
.content { padding: 4px 12px 16px; }
h1 { margin: 12px 0 2px; font-size: 21px; line-height: 1.25; }
.photo { display: block; width: 100%; height: auto; border-radius: 8px; }
.wave { display: block; width: 100%; height: 12px; margin: 10px 0; }
table { width: 100%; border-collapse: collapse; font-size: 14px; }
td, th { padding: 4px 6px; border-bottom: 1px solid #c4c4c4; text-align: left; }
input[type=text], input[type=email] { display: block; width: 100%; margin: 4px 0 8px; padding: 8px; border: 1px solid #767676; border-radius: 6px; font: inherit; }
a { color: #1d4f6e; }
.blue-btn { display: inline-block; padding: 10px 18px; border: 0; border-radius: 8px; background: #1d4f6e; color: #ffffff; font: 700 15px system-ui, sans-serif; cursor: pointer; }
.plain-btn { padding: 6px 12px; border: 1px solid #1d4f6e; border-radius: 8px; background: #ffffff; color: #1d4f6e; font: 600 14px system-ui, sans-serif; cursor: pointer; }
.agb { font-size: 14px; }
@media (prefers-reduced-motion: no-preference) {
  .slide.in { animation: slide-in 400ms ease-out; }
  @keyframes slide-in { from { transform: translateX(40px); opacity: 0; } to { transform: none; opacity: 1; } }
}
`,s=`
var slides = ['Neu: Fr\xfchjahrskurse ab 12. Januar', 'Fr\xfchbucher: 10 % Rabatt bis 20. Dezember', 'Jetzt auch online: Spanisch A1'];
var slideIndex = 0;
var timer = null;
var paused = false;
function showSlide() {
  var el = document.getElementById('slide');
  el.textContent = slides[slideIndex];
  el.classList.remove('in');
  void el.offsetWidth;
  el.classList.add('in');
}
window.demo = {
  startBanner: function () {
    if (timer) return;
    timer = setInterval(function () {
      if (paused) return;
      slideIndex = (slideIndex + 1) % slides.length;
      showSlide();
    }, 3000);
  },
  stopBanner: function () { clearInterval(timer); timer = null; }
};
`,t=`<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kursanmeldung – VHS Musterstadt</title>
<style>${r}
/* „Der Rahmen st\xf6rt das Design“ */
a:focus, button:focus { outline: none; }
h4 { margin: 16px 0 4px; font-size: 17px; }
.tools { display: flex; gap: 4px; margin: 4px 0 8px; }
.tools button { display: grid; place-items: center; width: 18px; height: 18px; padding: 0; border: 0; background: none; color: #1d4f6e; cursor: pointer; }
.tools button.on { color: #c0392b; }
.hint { margin: 0 0 8px; color: #a3a3a3; font-size: 13px; }
input.err { border: 2px solid #d40000; }
.check { display: flex; align-items: center; gap: 8px; margin: 8px 0 12px; cursor: pointer; }
.check .box { flex: none; width: 18px; height: 18px; border: 2px solid #555555; border-radius: 4px; }
.check.on .box { background: #1d4f6e; border-color: #1d4f6e; box-shadow: inset 0 0 0 3px #ffffff; }
.check.err .box { border-color: #d40000; }
.toast { margin-top: 10px; padding: 8px 12px; border-radius: 8px; background: #e3f4e8; color: #14532d; font-weight: 600; }
.overlay { position: absolute; inset: 0; background: rgba(0, 0, 0, 0.45); }
.overlay .box { position: absolute; left: 12px; right: 12px; padding: 12px 14px; border-radius: 10px; background: #ffffff; }
.overlay .box b { display: block; font-size: 17px; }
</style>
</head>
<body>
<div class="top">
  <img src="${m}" alt="VHS Musterstadt" width="120" height="28">
  <div class="nav"><a href="#termine">Termine</a><a href="#anmeldung">Anmeldung</a></div>
</div>
<div class="news"><span class="slide" id="slide">Neu: Fr\xfchjahrskurse ab 12. Januar</span></div>
<div class="content">
  <h1>Italienisch f\xfcr den Urlaub (A1)</h1>
  <div class="tools">
    <button type="button" id="fav">${p}</button>
    <button type="button" aria-label="Teilen">${q}</button>
  </div>
  <img class="photo" src="${n}" width="320" height="140">
  <h4>Worum geht es?</h4>
  <p>An acht Abenden lernst du, was du im Urlaub brauchst: bestellen, fragen, plaudern. Unser Motto: „Chi va piano, va sano e va lontano.“ (Wer langsam geht, kommt weit.)</p>
  <img class="wave" src="${o}" alt="welle_deko_v2.png">
  <h4 id="termine">Termine</h4>
  <table>
    <tr><td><b>Abend</b></td><td><b>Datum</b></td><td><b>Uhrzeit</b></td></tr>
    <tr><td>1</td><td>Di, 12.01.2027</td><td>18:30–20:00</td></tr>
    <tr><td>2</td><td>Di, 19.01.2027</td><td>18:30–20:00</td></tr>
    <tr><td>3</td><td>Di, 26.01.2027</td><td>18:30–20:00</td></tr>
  </table>
  <p>Infos zu Kosten und R\xfccktritt findest du <a href="#agb">hier</a>.</p>
  <button type="button" class="plain-btn" id="details">Kursdetails</button>
  <h4 id="anmeldung">Anmeldung</h4>
  <form id="form" novalidate>
    <input type="text" id="name" placeholder="Vor- und Nachname">
    <input type="email" id="mail" placeholder="E-Mail">
    <p class="hint">Die Best\xe4tigung kommt per E-Mail.</p>
    <div class="check" id="agree"><span class="box"></span><span>Ich akzeptiere die Teilnahmebedingungen.</span></div>
    <div class="blue-btn" id="send">Jetzt anmelden</div>
  </form>
  <div class="toast" id="toast" hidden>Anmeldung gespeichert</div>
  <h4 id="agb">Teilnahmebedingungen</h4>
  <p class="agb">Der Kurs kostet 96 €. R\xfccktritt ist bis 7 Tage vor Beginn kostenlos.</p>
</div>
<div class="overlay" id="overlay" hidden>
  <div class="box">
    <b>Kursdetails</b>
    <p>Leitung: Giulia R. Raum 2.14, Hauptgeb\xe4ude. Bring ein Heft mit.</p>
    <button type="button" class="plain-btn" id="close">Schlie\xdfen</button>
  </div>
</div>
<script>
${s}
var $ = function (s) { return document.querySelector(s); };
$('#fav').addEventListener('click', function () { this.classList.toggle('on'); });

// Pseudo-Dialog: keine Rolle, kein Fokus hinein, Hintergrund bleibt bedienbar
$('#details').addEventListener('click', function () {
  $('#overlay .box').style.top = Math.max(8, $('#details').offsetTop - 60) + 'px';
  $('#overlay').hidden = false;
});
function closeOverlay() { $('#overlay').hidden = true; }
$('#close').addEventListener('click', closeOverlay);
document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeOverlay(); });

// Eigene Checkbox: nur Klick
$('#agree').addEventListener('click', function () { this.classList.toggle('on'); this.classList.remove('err'); });

// div als Button: nur Klick. Fehler nur als rote Farbe.
$('#send').addEventListener('click', function () {
  var name = $('#name'), mail = $('#mail'), agree = $('#agree');
  name.classList.toggle('err', !name.value.trim());
  mail.classList.toggle('err', !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(mail.value));
  agree.classList.toggle('err', !agree.classList.contains('on'));
  if (document.querySelector('.err')) return;
  var toast = $('#toast');
  toast.hidden = false;
  setTimeout(function () { toast.hidden = true; }, 3000);
});
</script>
</body>
</html>`,u=`<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kursanmeldung: Italienisch f\xfcr den Urlaub – VHS Musterstadt</title>
<style>${r}
/* data-kb-focus setzt der Tab-Knopf der Demo, denn nach einem Fingertipp gilt :focus-visible nicht */
:focus-visible, [data-kb-focus] { outline: 3px solid #b3006b; outline-offset: 2px; }
.top :focus-visible, .top [data-kb-focus] { outline-color: #ffffff; }
.skip { position: absolute; left: 8px; top: -60px; padding: 8px 12px; border-radius: 6px; background: #ffffff; color: #1d4f6e; font-weight: 700; }
.skip:focus { top: 8px; }
h2 { margin: 16px 0 4px; font-size: 17px; }
.tools { display: flex; gap: 8px; margin: 4px 0 8px; }
.tools button { display: grid; place-items: center; width: 32px; height: 32px; padding: 0; border: 1px solid #1d4f6e; border-radius: 8px; background: #ffffff; color: #1d4f6e; cursor: pointer; }
.tools button[aria-pressed=true] { background: #1d4f6e; color: #ffffff; }
.news button { margin-left: auto; min-height: 32px; }
label { display: block; font-weight: 600; }
.hint { margin: -4px 0 8px; color: #595959; font-size: 13px; }
input[aria-invalid=true] { border: 2px solid #b30000; }
.error { margin: -4px 0 8px; color: #b30000; font-size: 14px; font-weight: 600; }
.error::before { content: "⚠ "; }
.check { display: flex; align-items: center; gap: 8px; margin: 8px 0 4px; font-weight: 400; }
.check input { width: 20px; height: 20px; margin: 0; }
.status { min-height: 1.5em; margin: 10px 0 0; color: #14532d; font-weight: 600; }
caption { padding-bottom: 4px; font-size: 13px; color: #595959; text-align: left; }
dialog:modal { position: absolute; inset: auto 12px auto 12px; max-width: none; margin: 0; padding: 12px 14px; border: 0; border-radius: 10px; }
dialog::backdrop { background: rgba(0, 0, 0, 0.45); }
dialog h2 { margin-top: 0; }
footer { padding: 8px 12px; border-top: 1px solid #c4c4c4; font-size: 13px; }
</style>
</head>
<body>
<a class="skip" href="#inhalt">Zum Inhalt springen</a>
<header>
  <div class="top">
    <img src="${m}" alt="VHS Musterstadt" width="120" height="28">
    <nav aria-label="Hauptnavigation" class="nav"><a href="#termine">Termine</a><a href="#anmeldung">Anmeldung</a></nav>
  </div>
  <section class="news" aria-label="Neuigkeiten">
    <span class="slide" id="slide">Neu: Fr\xfchjahrskurse ab 12. Januar</span>
    <button type="button" class="plain-btn" id="pause">Pause</button>
  </section>
</header>
<main id="inhalt" class="content" tabindex="-1">
  <h1>Italienisch f\xfcr den Urlaub (A1)</h1>
  <div class="tools">
    <button type="button" id="fav" aria-pressed="false" aria-label="Auf die Merkliste">${p.replace("<svg ",'<svg aria-hidden="true" ')}</button>
    <button type="button" aria-label="Teilen">${q.replace("<svg ",'<svg aria-hidden="true" ')}</button>
  </div>
  <img class="photo" src="${n}" width="320" height="140" alt="Aufgeschlagenes Lehrbuch und eine Tasse Kaffee auf einem Holztisch">
  <h2>Worum geht es?</h2>
  <p>An acht Abenden lernst du, was du im Urlaub brauchst: bestellen, fragen, plaudern. Unser Motto: „<span lang="it">Chi va piano, va sano e va lontano.</span>“ (Wer langsam geht, kommt weit.)</p>
  <img class="wave" src="${o}" alt="">
  <h2 id="termine">Termine</h2>
  <table>
    <caption>Die ersten drei von acht Abenden</caption>
    <thead><tr><th scope="col">Abend</th><th scope="col">Datum</th><th scope="col">Uhrzeit</th></tr></thead>
    <tbody>
      <tr><td>1</td><td>Di, 12.01.2027</td><td>18:30–20:00</td></tr>
      <tr><td>2</td><td>Di, 19.01.2027</td><td>18:30–20:00</td></tr>
      <tr><td>3</td><td>Di, 26.01.2027</td><td>18:30–20:00</td></tr>
    </tbody>
  </table>
  <p><a href="#agb">Kosten und R\xfccktritt</a> stehen in den Teilnahmebedingungen.</p>
  <button type="button" class="plain-btn" id="details">Kursdetails</button>
  <h2 id="anmeldung">Anmeldung</h2>
  <form id="form" novalidate>
    <label for="name">Vor- und Nachname</label>
    <input type="text" id="name" autocomplete="name">
    <p class="error" id="name-err" hidden>Bitte gib deinen Namen ein.</p>
    <label for="mail">E-Mail</label>
    <input type="email" id="mail" autocomplete="email" aria-describedby="mail-hint">
    <p class="hint" id="mail-hint">Die Best\xe4tigung kommt per E-Mail.</p>
    <p class="error" id="mail-err" hidden>Bitte gib eine E-Mail-Adresse wie name@example.com ein.</p>
    <label class="check"><input type="checkbox" id="agree"> Ich akzeptiere die Teilnahmebedingungen.</label>
    <p class="error" id="agree-err" hidden>Bitte akzeptiere die Teilnahmebedingungen.</p>
    <button type="submit" class="blue-btn">Jetzt anmelden</button>
  </form>
  <p class="status" role="status" id="status"></p>
  <h2 id="agb">Teilnahmebedingungen</h2>
  <p class="agb">Der Kurs kostet 96 €. R\xfccktritt ist bis 7 Tage vor Beginn kostenlos.</p>
  <dialog id="dlg" aria-labelledby="dlg-title">
    <h2 id="dlg-title">Kursdetails</h2>
    <p>Leitung: Giulia R. Raum 2.14, Hauptgeb\xe4ude. Bring ein Heft mit.</p>
    <button type="button" class="plain-btn" id="close">Schlie\xdfen</button>
  </dialog>
</main>
<footer>VHS Musterstadt (erfundenes Beispiel)</footer>
<script>
${s}
var $ = function (s) { return document.querySelector(s); };

// Banner: sichtbarer Pause-Button
$('#pause').addEventListener('click', function () {
  paused = !paused;
  this.textContent = paused ? 'Weiter' : 'Pause';
});

$('#fav').addEventListener('click', function () {
  this.setAttribute('aria-pressed', String(this.getAttribute('aria-pressed') !== 'true'));
});

// Echter modaler Dialog: Fokus hinein, Escape schlie\xdft, Fokus zur\xfcck
var dlg = $('#dlg');
$('#details').addEventListener('click', function () {
  dlg.style.top = Math.max(8, $('#details').offsetTop - 60) + 'px';
  dlg.showModal();
});
$('#close').addEventListener('click', function () { dlg.close(); });
dlg.addEventListener('close', function () { $('#details').focus(); });

// Fehler als Text, verkn\xfcpft, Fokus auf das erste fehlerhafte Feld
function setError(field, errId, bad) {
  var err = document.getElementById(errId);
  err.hidden = !bad;
  field.setAttribute('aria-invalid', String(bad));
  var ids = (field.getAttribute('aria-describedby') || '').split(' ').filter(function (id) { return id && id !== errId; });
  if (bad) ids.push(errId);
  if (ids.length) field.setAttribute('aria-describedby', ids.join(' ')); else field.removeAttribute('aria-describedby');
  return bad;
}
$('#form').addEventListener('submit', function (e) {
  e.preventDefault();
  var name = $('#name'), mail = $('#mail'), agree = $('#agree');
  var bad = [];
  if (setError(name, 'name-err', !name.value.trim())) bad.push(name);
  if (setError(mail, 'mail-err', !/^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$/.test(mail.value))) bad.push(mail);
  if (setError(agree, 'agree-err', !agree.checked)) bad.push(agree);
  var status = $('#status');
  if (bad.length) { status.textContent = ''; bad[0].focus(); return; }
  status.textContent = 'Anmeldung gespeichert. Die Best\xe4tigung kommt per E-Mail.';
});
</script>
</body>
</html>`;function v({children:a}){return(0,b.jsx)("div",{className:"pxa-mini",children:a})}function w(a){return Array.from((a.querySelector("dialog:modal")??a).querySelectorAll("a[href], button, input, select, textarea, [tabindex]")).filter(a=>a.tabIndex>=0&&!a.disabled&&a.getClientRects().length>0&&!a.closest("dialog:not([open])"))}let x=[{value:"headings",label:"Überschriften"},{value:"landmarks",label:"Landmarks"},{value:"controls",label:"Formularelemente und Buttons"},{value:"links",label:"Links"},{value:"images",label:"Grafiken"}],y=new Set(["banner","navigation","main","contentinfo","complementary","region","search","form"]);function z(a){return!a.closest('[hidden], dialog:not([open]), [aria-hidden="true"]')}function A(a,b){let c=Array.from(a.body.querySelectorAll("*")).filter(z),d=a=>a?`„${a}“`:"(ohne Namen)";return"headings"===b?c.filter(a=>/^H[1-6]$/.test(a.tagName)).map(a=>`Ebene ${a.tagName[1]}: ${(0,g.W)(a).name}`):"landmarks"===b?c.filter(a=>y.has((0,g.s)(a))).map(a=>{let b=(0,g.W)(a).name;return`${(0,g.x)((0,g.s)(a))}${a.getAttribute("aria-label")||a.getAttribute("aria-labelledby")?` ${d(b)}`:""}`}):"controls"===b?c.filter(a=>["button","textbox","checkbox","combobox","radio"].includes((0,g.s)(a))).map(a=>{let{name:b,source:c}=(0,g.W)(a);return`${(0,g.x)((0,g.s)(a))} ${d(b)}${c.startsWith("placeholder")?" (Name aus placeholder)":""}`}):"links"===b?c.filter(a=>"link"===(0,g.s)(a)).map(a=>`Link ${d((0,g.W)(a).name)}`):c.filter(a=>"IMG"===a.tagName).filter(a=>""!==a.getAttribute("alt")).map(a=>{let b=a.getAttribute("alt");return null===b?"Grafik ohne alt (Screenreader rät, oft der Dateiname)":`Grafik ${d(b)}`})}a.s(["AuditPagePlayground",0,function({fixable:a=!1,startFixed:c=!1}){let[h,j]=(0,d.useState)(c),[l,m]=(0,d.useState)(!1),[n,o]=(0,d.useState)("noch nichts"),[p,q]=(0,d.useState)(null),[r,s]=(0,d.useState)(900),x=(0,d.useRef)(null),y=(0,d.useRef)(null),z=(0,d.useRef)(null),A=(0,d.useRef)(l),B=(0,d.useRef)(new WeakSet);(0,d.useEffect)(()=>{A.current=l;let a=x.current?.contentWindow;a?.demo&&(l?a.demo.startBanner():a.demo.stopBanner())},[l]);let C=(0,d.useCallback)(()=>{let a=x.current,b=a?.contentDocument,c=a?.contentWindow;if(!b||!c||!b.querySelector("h1")||B.current.has(b))return;B.current.add(b),z.current=null,o("noch nichts"),q(w(b).length);let d=()=>s(Math.ceil(b.documentElement.getBoundingClientRect().height));d(),new c.ResizeObserver(d).observe(b.documentElement),b.addEventListener("focusin",a=>{z.current=a.target,o((0,g.u)(a.target)||"(ohne Rolle und Namen)"),q(w(b).length)}),b.addEventListener("focusout",()=>{setTimeout(()=>{let a=b.activeElement;(!a||a===b.body)&&z.current&&o("nichts, Fokus liegt auf body")},0)}),A.current&&c.demo?.startBanner()},[]);(0,d.useEffect)(()=>{let a=x.current;a?.addEventListener("load",C),C();let b=0,c=setInterval(()=>{C(),(++b>40||a?.contentDocument&&B.current.has(a.contentDocument))&&clearInterval(c)},250);return()=>{clearInterval(c),a?.removeEventListener("load",C)}},[C,h]),(0,d.useEffect)(()=>{let a=x.current;return()=>a?.contentWindow?.demo?.stopBanner()},[h]);let D=k.reduce((a,b)=>a+b.nodes,0),E=[{label:"Per Tab erreichbar",value:null===p?"…":`${p} Elemente`},{label:`axe ${i}`,value:h?"0 Verstöße":`${k.length} Regeln, ${D} Stellen`}],F=h?"reparierte Version":"fehlerhafte Version",G=(0,b.jsx)("div",{ref:y,className:"pxa-frame",role:"region",tabIndex:0,"aria-label":`Beispielseite Kursanmeldung, ${F}, scrollbar`,children:(0,b.jsx)("iframe",{ref:x,title:`Kursanmeldung VHS Musterstadt (${F})`,srcDoc:h?u:t,sandbox:"allow-scripts allow-same-origin allow-forms",onLoad:C,style:{height:r}},h?"good":"bad")});return(0,b.jsx)(v,{children:(0,b.jsx)(f.f,{title:a?"Vorher und nachher":"Die Seite im Test",task:a?(0,b.jsx)("p",{children:"Geh beide Versionen mit Tab durch."}):(0,b.jsx)("p",{children:"Geh mit Tab durch die Seite. Siehst du immer, wo der Fokus ist?"}),onReset:()=>{j(c),m(!1),x.current?.contentWindow?.location.reload()},previewLabel:"Beispielseite",controls:(0,b.jsxs)("div",{className:"pxa-ctl-row",children:[a&&(0,b.jsx)(e.z,{label:"Reparierte Version",checked:h,onChange:j}),(0,b.jsx)(e.z,{label:"Banner wechselt",checked:l,onChange:m})]}),preview:(0,b.jsxs)(b.Fragment,{children:[h?G:(0,b.jsx)("div",{"data-a11y-demo":"bad",children:G}),(0,b.jsxs)("div",{className:"pxa-tabrow",children:[(0,b.jsx)("div",{className:"mgb-keys",role:"group","aria-label":"Tasten für die Demo",children:(0,b.jsx)("button",{type:"button",className:"mgb-key",onMouseDown:a=>a.preventDefault(),onClick:()=>{let a=x.current?.contentDocument,b=y.current;if(!a||!b)return;let c=w(a),d=a.activeElement,e=z.current?.ownerDocument===a?z.current:null,f=d&&d!==a.body?d:e,h=f?c.find(a=>f!==a&&f.compareDocumentPosition(a)&Node.DOCUMENT_POSITION_FOLLOWING):c[0];if(!h&&a.querySelector("dialog:modal")&&(h=c[0]),!h){z.current=null,d?.blur(),o("Ende: Tab verlässt die Seite");return}let i=h;i!==d&&(i.setAttribute("data-kb-focus",""),i.addEventListener("blur",()=>i.removeAttribute("data-kb-focus"),{once:!0}),i.focus({preventScroll:!0})),z.current=i,o((0,g.u)(i)||"(ohne Rolle und Namen)");let j=i.getBoundingClientRect();(j.top-12<b.scrollTop||j.bottom+12>b.scrollTop+b.clientHeight)&&(b.scrollTop=j.top-(b.clientHeight-j.height)/2)},children:"Tab"})}),(0,b.jsxs)("p",{children:[(0,b.jsx)("span",{children:"Fokus (vereinfacht):"})," ",(0,b.jsx)("strong",{children:n})]})]})]}),computed:E})})},"AutoManualSplit",0,function(){let a=j.filter(a=>a.axe.length>0),c=j.filter(a=>0===a.axe.length),d=j.length,e=k.reduce((a,b)=>a+b.nodes,0);return(0,b.jsxs)("figure",{className:"pxa-split",children:[(0,b.jsxs)("div",{className:"pxa-bar","aria-hidden":"true",children:[(0,b.jsx)("span",{className:"pxa-bar-auto",style:{flexGrow:a.length},children:a.length}),(0,b.jsx)("span",{className:"pxa-bar-manual",style:{flexGrow:c.length},children:c.length})]}),(0,b.jsxs)("div",{className:"pxa-split-cols",children:[(0,b.jsxs)("div",{children:[(0,b.jsxs)("p",{className:"pxa-split-h pxa-split-h--auto",children:["axe meldet: ",a.length," von ",d]}),(0,b.jsx)("ul",{children:a.map(a=>(0,b.jsxs)("li",{children:[a.title," ",(0,b.jsx)("code",{children:a.axe.join(", ")})]},a.id))})]}),(0,b.jsxs)("div",{children:[(0,b.jsxs)("p",{className:"pxa-split-h pxa-split-h--manual",children:["Nur von Hand: ",c.length," von ",d]}),(0,b.jsx)("ul",{children:c.map(a=>(0,b.jsxs)("li",{children:[a.title,a.axeNote?" *":""]},a.id))})]})]}),(0,b.jsxs)("figcaption",{children:["Ergebnis eines axe-Laufs am ","11.12.2026"," mit axe-core ",i,": ",k.length," Regeln, ",e," ","Stellen, gemessen an der fehlerhaften Seite im Startzustand (Dialog zu, Formular nicht abgeschickt), Standardregeln. * Die Regel target-size ist standardmäßig aus. Mit runOnly und den WCAG-Tags meldet axe auch die kleinen Klickziele, dafür fallen die Best-Practice-Regeln weg."]})]})},"FindingTracker",0,function(){let[a,g]=(0,d.useState)("struktur"),[i,k]=(0,d.useState)(()=>new Set),[l,m]=(0,d.useState)(null),n=(0,d.useId)(),o=null===l?j.filter(b=>b.cat===a):j.filter(a=>a.id===l);return(0,b.jsx)(v,{children:(0,b.jsx)(f.f,{title:"Deine Befunde",task:(0,b.jsx)("p",{children:"Hak ab, was du gefunden hast. „Auflösung“ zeigt Kriterium und Lösung."}),onReset:()=>{g("struktur"),k(new Set),m(null)},previewLabel:"Checkliste",controls:(0,b.jsx)(e.d,{label:"Bereich",value:a,options:h,onChange:a=>{g(a),m(null)}}),preview:(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("ul",{className:"pxa-track","aria-label":`Befunde: ${h.find(b=>b.value===a)?.label}`,children:o.map(a=>{let d=`${n}-p${a.id}`,e=l===a.id;return(0,b.jsxs)("li",{children:[(0,b.jsxs)("div",{className:"pxa-track-row",children:[(0,b.jsxs)("label",{className:"pxa-track-check",children:[(0,b.jsx)("input",{type:"checkbox",checked:i.has(a.id),onChange:()=>{let b;return b=a.id,k(a=>{let c=new Set(a);return c.has(b)?c.delete(b):c.add(b),c})}}),(0,b.jsx)("span",{children:a.where})]}),(0,b.jsx)("button",{type:"button",className:"pxa-btn pxa-btn--small","aria-expanded":e,"aria-controls":d,onClick:()=>m(e?null:a.id),children:"Auflösung"})]}),(0,b.jsxs)("div",{id:d,className:"pxa-track-panel",hidden:!e,children:[(0,b.jsxs)("p",{className:"pxa-track-title",children:[(0,b.jsx)("strong",{children:a.title})," ",(0,b.jsx)("span",{className:`pxa-sev pxa-sev--${a.severity.toLowerCase()}`,children:a.severity})]}),(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"Kriterium:"})," ",a.sc,". ",a.why]}),(0,b.jsx)("pre",{className:"pxa-code",children:(0,b.jsx)("code",{children:a.fix})}),(0,b.jsxs)("p",{children:[(0,b.jsx)("strong",{children:"axe:"})," ",a.axe.length?`meldet es (${a.axe.join(", ")})`:a.axeNote?"meldet es im Standardlauf nicht":"meldet es nicht, nur von Hand",".",a.axeNote?` ${a.axeNote}`:""," Mehr dazu:"," ",(0,b.jsx)(c.default,{href:a.lesson.href,children:a.lesson.title})]})]})]},a.id)})}),null===l&&(0,b.jsxs)("p",{className:"pxa-track-count",children:["Abgehakt: ",i.size," von ",j.length," (nur für dich, nichts wird gespeichert)"]})]})})})},"ScreenReaderLists",0,function(){let[a,c]=(0,d.useState)("bad"),[g,h]=(0,d.useState)("controls"),[i,j]=(0,d.useState)(null);(0,d.useEffect)(()=>{let a=new DOMParser;j({bad:a.parseFromString(t,"text/html"),good:a.parseFromString(u,"text/html")})},[]);let k=(0,d.useMemo)(()=>i?{bad:A(i.bad,g),good:A(i.good,g)}:null,[i,g]),l=k?k[a]:[],m=x.find(a=>a.value===g)?.label??"",n=(0,b.jsxs)("div",{className:"pxa-sr",children:[(0,b.jsxs)("p",{className:"pxa-sr-head",children:[m,": vereinfachte Ausgabe, aus dem HTML berechnet"]}),0===l.length?(0,b.jsx)("p",{className:"pxa-sr-empty",children:"Keine Einträge gefunden."}):(0,b.jsx)("ol",{children:l.map((a,c)=>(0,b.jsx)("li",{children:a},c))})]});return(0,b.jsx)(v,{children:(0,b.jsx)(f.f,{title:"Screenreader-Listen",task:(0,b.jsx)("p",{children:"Wähl eine Liste und vergleich beide Versionen."}),onReset:()=>{c("bad"),h("controls")},previewLabel:"Elementliste",controls:(0,b.jsxs)("div",{className:"pxa-ctl-row",children:[(0,b.jsx)(e.z,{label:"Reparierte Version",checked:"good"===a,onChange:a=>c(a?"good":"bad")}),(0,b.jsx)(e.d,{label:"Liste",value:g,options:x,onChange:h})]}),preview:"bad"===a?(0,b.jsx)("div",{"data-a11y-demo":"bad",children:n}):n,computed:k?[{label:"Einträge",value:`fehlerhaft ${k.bad.length}, repariert ${k.good.length}`}]:[]})})}],681999)}]);