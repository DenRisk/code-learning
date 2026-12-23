/*
 * Die zwei Beispielseiten für accessibility/praxis-audit: eine Kursanmeldung bei einer erfundenen
 * Volkshochschule. BAD_PAGE enthält absichtlich 18 Fehler (siehe findings.ts), GOOD_PAGE ist die
 * reparierte Fassung. Beide sind vollständige HTML-Dokumente mit normalem JavaScript, sie laufen
 * im iframe (srcdoc). Keine externen Dateien: Bilder sind Inline-SVG als data:-URL.
 *
 * Sicherheitsnetz im fehlerhaften Teil: Der Pseudo-Dialog schließt mit Escape und mit einem
 * sichtbaren Button, es gibt keine Tastaturfalle. Der Banner wechselt nur, wenn der Playground
 * es ausdrücklich startet (window.demo.startBanner), Bewegung nur bei prefers-reduced-motion: no-preference.
 */

const svg = (s: string) => `data:image/svg+xml,${encodeURIComponent(s)}`;

const LOGO = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 28"><rect width="28" height="28" rx="6" fill="#ffffff"/><path d="M6 8l8 13 8-13" fill="none" stroke="#1d4f6e" stroke-width="3.5"/><text x="34" y="19" font-family="system-ui,sans-serif" font-size="13" font-weight="700" fill="#ffffff">VHS Musterstadt</text></svg>`,
);

const PHOTO = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140"><rect width="320" height="140" fill="#f3e9dc"/><rect y="96" width="320" height="44" fill="#b98a5e"/><path d="M70 96 L150 84 L150 40 L70 52 Z" fill="#ffffff" stroke="#6b4c2f" stroke-width="2"/><path d="M150 84 L230 96 L230 52 L150 40 Z" fill="#fdfaf5" stroke="#6b4c2f" stroke-width="2"/><g stroke="#9a8a78" stroke-width="2"><line x1="84" y1="60" x2="138" y2="52"/><line x1="84" y1="70" x2="138" y2="62"/><line x1="162" y1="52" x2="216" y2="60"/><line x1="162" y1="62" x2="216" y2="70"/></g><rect x="250" y="72" width="30" height="26" rx="4" fill="#ffffff" stroke="#6b4c2f" stroke-width="2"/><path d="M280 78 q12 2 0 14" fill="none" stroke="#6b4c2f" stroke-width="3"/><ellipse cx="265" cy="99" rx="24" ry="4" fill="#e9e1d6"/></svg>`,
);

const WAVE = svg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 12" preserveAspectRatio="none"><path d="M0 6 Q20 0 40 6 T80 6 T120 6 T160 6 T200 6 T240 6 T280 6 T320 6" fill="none" stroke="#e0a33a" stroke-width="2"/></svg>`,
);

const HEART = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>`;
const SHARE = `<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.2 11l7.6-4M8.2 13l7.6 4"/></svg>`;

const SLIDES = `['Neu: Frühjahrskurse ab 12. Januar', 'Frühbucher: 10 % Rabatt bis 20. Dezember', 'Jetzt auch online: Spanisch A1']`;

const BASE_CSS = `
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
`;

/* Gemeinsamer Banner-Code: wechselt nur nach startBanner(). */
const BANNER_JS = `
var slides = ${SLIDES};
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
`;

export const BAD_PAGE = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kursanmeldung – VHS Musterstadt</title>
<style>${BASE_CSS}
/* „Der Rahmen stört das Design“ */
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
  <img src="${LOGO}" alt="VHS Musterstadt" width="120" height="28">
  <div class="nav"><a href="#termine">Termine</a><a href="#anmeldung">Anmeldung</a></div>
</div>
<div class="news"><span class="slide" id="slide">Neu: Frühjahrskurse ab 12. Januar</span></div>
<div class="content">
  <h1>Italienisch für den Urlaub (A1)</h1>
  <div class="tools">
    <button type="button" id="fav">${HEART}</button>
    <button type="button" aria-label="Teilen">${SHARE}</button>
  </div>
  <img class="photo" src="${PHOTO}" width="320" height="140">
  <h4>Worum geht es?</h4>
  <p>An acht Abenden lernst du, was du im Urlaub brauchst: bestellen, fragen, plaudern. Unser Motto: „Chi va piano, va sano e va lontano.“ (Wer langsam geht, kommt weit.)</p>
  <img class="wave" src="${WAVE}" alt="welle_deko_v2.png">
  <h4 id="termine">Termine</h4>
  <table>
    <tr><td><b>Abend</b></td><td><b>Datum</b></td><td><b>Uhrzeit</b></td></tr>
    <tr><td>1</td><td>Di, 12.01.2027</td><td>18:30–20:00</td></tr>
    <tr><td>2</td><td>Di, 19.01.2027</td><td>18:30–20:00</td></tr>
    <tr><td>3</td><td>Di, 26.01.2027</td><td>18:30–20:00</td></tr>
  </table>
  <p>Infos zu Kosten und Rücktritt findest du <a href="#agb">hier</a>.</p>
  <button type="button" class="plain-btn" id="details">Kursdetails</button>
  <h4 id="anmeldung">Anmeldung</h4>
  <form id="form" novalidate>
    <input type="text" id="name" placeholder="Vor- und Nachname">
    <input type="email" id="mail" placeholder="E-Mail">
    <p class="hint">Die Bestätigung kommt per E-Mail.</p>
    <div class="check" id="agree"><span class="box"></span><span>Ich akzeptiere die Teilnahmebedingungen.</span></div>
    <div class="blue-btn" id="send">Jetzt anmelden</div>
  </form>
  <div class="toast" id="toast" hidden>Anmeldung gespeichert</div>
  <h4 id="agb">Teilnahmebedingungen</h4>
  <p class="agb">Der Kurs kostet 96 €. Rücktritt ist bis 7 Tage vor Beginn kostenlos.</p>
</div>
<div class="overlay" id="overlay" hidden>
  <div class="box">
    <b>Kursdetails</b>
    <p>Leitung: Giulia R. Raum 2.14, Hauptgebäude. Bring ein Heft mit.</p>
    <button type="button" class="plain-btn" id="close">Schließen</button>
  </div>
</div>
<script>
${BANNER_JS}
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
</html>`;

export const GOOD_PAGE = `<!doctype html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Kursanmeldung: Italienisch für den Urlaub – VHS Musterstadt</title>
<style>${BASE_CSS}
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
    <img src="${LOGO}" alt="VHS Musterstadt" width="120" height="28">
    <nav aria-label="Hauptnavigation" class="nav"><a href="#termine">Termine</a><a href="#anmeldung">Anmeldung</a></nav>
  </div>
  <section class="news" aria-label="Neuigkeiten">
    <span class="slide" id="slide">Neu: Frühjahrskurse ab 12. Januar</span>
    <button type="button" class="plain-btn" id="pause">Pause</button>
  </section>
</header>
<main id="inhalt" class="content" tabindex="-1">
  <h1>Italienisch für den Urlaub (A1)</h1>
  <div class="tools">
    <button type="button" id="fav" aria-pressed="false" aria-label="Auf die Merkliste">${HEART.replace('<svg ', '<svg aria-hidden="true" ')}</button>
    <button type="button" aria-label="Teilen">${SHARE.replace('<svg ', '<svg aria-hidden="true" ')}</button>
  </div>
  <img class="photo" src="${PHOTO}" width="320" height="140" alt="Aufgeschlagenes Lehrbuch und eine Tasse Kaffee auf einem Holztisch">
  <h2>Worum geht es?</h2>
  <p>An acht Abenden lernst du, was du im Urlaub brauchst: bestellen, fragen, plaudern. Unser Motto: „<span lang="it">Chi va piano, va sano e va lontano.</span>“ (Wer langsam geht, kommt weit.)</p>
  <img class="wave" src="${WAVE}" alt="">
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
  <p><a href="#agb">Kosten und Rücktritt</a> stehen in den Teilnahmebedingungen.</p>
  <button type="button" class="plain-btn" id="details">Kursdetails</button>
  <h2 id="anmeldung">Anmeldung</h2>
  <form id="form" novalidate>
    <label for="name">Vor- und Nachname</label>
    <input type="text" id="name" autocomplete="name">
    <p class="error" id="name-err" hidden>Bitte gib deinen Namen ein.</p>
    <label for="mail">E-Mail</label>
    <input type="email" id="mail" autocomplete="email" aria-describedby="mail-hint">
    <p class="hint" id="mail-hint">Die Bestätigung kommt per E-Mail.</p>
    <p class="error" id="mail-err" hidden>Bitte gib eine E-Mail-Adresse wie name@example.com ein.</p>
    <label class="check"><input type="checkbox" id="agree"> Ich akzeptiere die Teilnahmebedingungen.</label>
    <p class="error" id="agree-err" hidden>Bitte akzeptiere die Teilnahmebedingungen.</p>
    <button type="submit" class="blue-btn">Jetzt anmelden</button>
  </form>
  <p class="status" role="status" id="status"></p>
  <h2 id="agb">Teilnahmebedingungen</h2>
  <p class="agb">Der Kurs kostet 96 €. Rücktritt ist bis 7 Tage vor Beginn kostenlos.</p>
  <dialog id="dlg" aria-labelledby="dlg-title">
    <h2 id="dlg-title">Kursdetails</h2>
    <p>Leitung: Giulia R. Raum 2.14, Hauptgebäude. Bring ein Heft mit.</p>
    <button type="button" class="plain-btn" id="close">Schließen</button>
  </dialog>
</main>
<footer>VHS Musterstadt (erfundenes Beispiel)</footer>
<script>
${BANNER_JS}
var $ = function (s) { return document.querySelector(s); };

// Banner: sichtbarer Pause-Button
$('#pause').addEventListener('click', function () {
  paused = !paused;
  this.textContent = paused ? 'Weiter' : 'Pause';
});

$('#fav').addEventListener('click', function () {
  this.setAttribute('aria-pressed', String(this.getAttribute('aria-pressed') !== 'true'));
});

// Echter modaler Dialog: Fokus hinein, Escape schließt, Fokus zurück
var dlg = $('#dlg');
$('#details').addEventListener('click', function () {
  dlg.style.top = Math.max(8, $('#details').offsetTop - 60) + 'px';
  dlg.showModal();
});
$('#close').addEventListener('click', function () { dlg.close(); });
dlg.addEventListener('close', function () { $('#details').focus(); });

// Fehler als Text, verknüpft, Fokus auf das erste fehlerhafte Feld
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
  status.textContent = 'Anmeldung gespeichert. Die Bestätigung kommt per E-Mail.';
});
</script>
</body>
</html>`;
