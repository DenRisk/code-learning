# Didaktik: So ist eine Lektion aufgebaut

Stand: 15.12.2026. Pilot und Muster: `src/content/lessons/angular/dynamische-komponenten.mdx`. Grundlage sind die didaktischen Anforderungen des Nutzers. Sie gelten für jede neue Lektion und jeden Umbau und gehen den älteren Stilregeln (STYLE v3) vor, wo sich beide widersprechen.

**Ziel:** Nach der Lektion kann der Leser das Problem erklären, den Code nachvollziehen, das Verhalten vorhersagen, das Konzept selbst anwenden, typische Fehler erkennen und Interviewfragen fundiert beantworten. Die Lektion ist ein Lernweg, keine Dokumentation und keine Sammlung von Definitionen.

**Leser:** berufstätige Frontend-Entwickler. Verständlich, aber nicht kindlich oder oberflächlich. Technische Korrektheit ist wichtiger als eine besonders einfache Erklärung.

## Was bisher zu komplex war

- Die Lektion startete mit einer Liste von Werkzeugen und Fachbegriffen, bevor das Problem klar war.
- Jeder Abschnitt hatte ein neues, eigenes Beispiel. Der Leser musste ständig neu einsteigen.
- Codeblöcke standen da, ohne dass erklärt wurde, was die wichtigen Zeilen tun und woher die Daten kommen.
- Grundlagen, Praxis und Spezialfälle (SSR, Sicherheit, klassische APIs) liefen gleichrangig nebeneinander. Es war nicht klar, was man wissen **muss**.

## 1. Reihenfolge: erst das mentale Modell, dann die Details

Jede Lektion folgt diesem Weg. Nicht jeder Punkt braucht einen eigenen Abschnitt, aber die Reihenfolge bleibt.

1. **Was ist das Thema?** Ein, zwei Sätze.
2. **Warum gibt es das?** Welches konkrete Problem löst es?
3. **Wie ginge es ohne?** Zeig den naiven Weg und wo er weh tut.
4. **Die Grundidee:** die einfachste funktionierende Lösung.
5. **Was passiert dahinter?** Technisches Verhalten: wann wird etwas erstellt, aktualisiert, zerstört, geladen; was macht das Framework, was der Entwickler.
6. **In einer echten Anwendung:** das Praxisbeispiel wird zu Ende gebaut.
7. **Alternativen:** wann man was nimmt (Tabelle), auch wann es zu viel ist.
8. **Fehler und Fallstricke:** falsch → warum → Folge → richtig → warum es geht.
9. **Fortgeschritten:** Spezialfälle, seltene APIs, Interna.

## 2. Vier Lernstufen, sichtbar markiert

Die Lektion ist in vier Stufen geteilt. Jede beginnt mit dem Trenner `<Stufe nr={1} />` (Import `@/components/site/Stufe`) direkt vor ihrem ersten `##`-Abschnitt:

| Stufe | Inhalt | Status |
|---|---|---|
| 1 Grundlagen | Punkte 1–4 der Reihenfolge | **Pflicht**, muss vollständig sein |
| 2 Vertiefung | Punkt 5: was technisch passiert | wichtig fürs Verständnis und Interviews |
| 3 In der Praxis | Punkte 6–8 | Anwendung, Entscheidungen, Fehler |
| 4 Fortgeschritten | Punkt 9, klassische APIs, SSR-Sonderfälle | **optional**, Expertenwissen |

Optional kann `note="…"` den Standardsatz ersetzen. Das Inhaltsverzeichnis gruppiert die `##`-Abschnitte automatisch nach Stufen. Stufe 1 kommt ohne Spezialfälle aus. Sonderfälle innerhalb der Stufen 1–3 gehören in `<Deeper>`.

## 3. Ein durchgehendes Praxisbeispiel

Eine Lektion hat **ein** realistisches Beispiel, das von Abschnitt zu Abschnitt wächst (Dashboard, Shop, Smart-City-Anwendung, Formular, Suche, Dialog, Tabelle …). Jeder Schritt baut auf dem vorherigen auf und ändert möglichst wenig auf einmal. Beispiel dynamische Komponenten: statisches Wetter-Widget → Auswahl zur Laufzeit → `NgComponentOutlet` → zweite Komponente → Inputs → unterschiedliche Inputs → Dashboard → Registry → Konfiguration vom Backend → Typsicherheit → erst danach Spezial-APIs.

Die Schrittnummern des Beispiels dürfen über die Stufen hinweg weiterlaufen (z. B. Schritt 1–5 in Stufe 1, Schritt 6–10 in Stufe 3). Fremde Beispiele nur, wenn das durchgehende Beispiel einen Punkt wirklich nicht zeigen kann; dann kurz sagen, warum.

## 4. Code erklären

- Klein anfangen (3–12 Zeilen) und schrittweise erweitern. Beim Erweitern zeigen, **was neu ist** (Kommentar `// neu` oder ein Satz davor).
- Nach jedem wichtigen Codeblock eine kurze Erklärung der relevanten Zeilen als Liste „**Zeile 3:** …“. Damit die Nummern sichtbar sind, steht der Block in `<div className="code-num">` (Leerzeile nach dem öffnenden und vor dem schließenden Tag). Beantworte, soweit es passt: Was passiert hier? Woher kommen die Daten? Was passiert zur Laufzeit? Was macht das Framework automatisch, was musst du selbst tun? Was passiert, wenn sich der Wert ändert? Was, wenn man die Zeile weglässt?
- Vereinfachte Beispiele als „vereinfacht“ kennzeichnen; wenn nötig zusätzlich die vollständige Fassung (gern in `<Deeper title="Vollständige Fassung">`).
- Kein überflüssiger Boilerplate, aber keine versteckten Zusammenhänge (Imports zeigen, wenn sie zum Verständnis gehören).

## 5. Bekanntes mit Neuem verbinden

Neues an Bekanntem erklären und **nebeneinander** zeigen, mit `<div className="pair-compare">` und je einer Spalte `<div><p className="pair-label">Bekannt <span>fest im Template</span></p> …Code… </div>` (Muster: angular/dynamische-komponenten). `CodeCompare` bleibt für Schlecht ↔ Gut. Beispiele: normales Input-Binding ↔ dynamisches, statische ↔ dynamische Komponente, Variable ↔ Signal, Promise ↔ Observable. Gemeinsamkeiten, Unterschiede und den **Grund** für das unterschiedliche Verhalten nennen.

## 6. Fachbegriffe

Jeden Begriff beim ersten Auftreten in einfachen Worten erklären. Ähnliche Begriffe ausdrücklich voneinander abgrenzen und zeigen, wie sie zusammenhängen (Komponentenklasse → Instanz → `ComponentRef` → Host View …), am besten als Diagramm oder kleine Tabelle. Merksätze sind erwünscht, dürfen aber nichts falsch vereinfachen. Alltagsvergleiche höchstens einer pro Lektion (`<Analogy>`).

## 7. Diagramme

Diagramme erklären einen konkreten technischen Zusammenhang, sie dekorieren nicht: Datenfluss, Hierarchie, Referenzen, Lebenszyklus, Change Detection, DI-Auflösung, Rendering, Netzwerk, Zustandswechsel, Klasse ↔ Instanz ↔ Referenz. Mit Pfeilen, Beschriftungen, hervorgehobenem Zustand und nachvollziehbaren Schritten; bei Abläufen **vorher / während / nachher**. Lesbar bei 375 px, hell und dunkel, mit Textalternative.

## 8. Interaktive Beispiele

- Funktional, nicht nur eine Illustration: Komponenten hinzufügen/entfernen, Inputs ändern, Implementierungen umschalten, Change Detection auslösen, Lifecycle beobachten, asynchrone Aufgaben starten.
- Möglichst gleichzeitig sichtbar: **relevanter Code**, **aktueller Zustand**, **Ausgabe**, **interner Ablauf**, bei Bedarf ein **Ereignisprotokoll**. Am Handy untereinander, kompakt.
- Simulationen ausdrücklich kennzeichnen („Modell: vereinfacht nachgebaut, kein echtes Angular“).
- Klein halten: eine Kernaussage, 1–3 Bedienelemente, höchstens 640 px hoch bei 375 px Breite. Lieber mehrere kleine als ein großes.
- Am besten nutzen sie dasselbe Praxisbeispiel wie der Text.

## 9. Hintergrund und Korrektheit

- Compile Time und Runtime klar trennen.
- Öffentlich dokumentiertes Verhalten von internen Details trennen, die sich ändern können („Interna, Stand Angular 22.3“).
- Moderne APIs zuerst. Ältere APIs erklären, wenn sie für bestehende Projekte oder Interviews zählen, aber als „klassisch“ kennzeichnen. API-Status nur aus geprüften Quellen.
- Nichts erfinden: keine APIs, Defaults, Fehlercodes, Messwerte oder „Best Practices“. Unsicheres weglassen oder als ungeprüft markieren.

## 10. Alternativen und Entscheidungen

Vergleiche als Tabelle nach Verständlichkeit, Wartbarkeit, Typsicherheit, Performance, Flexibilität, Aufwand und typischen Einsatzfällen. Keine pauschale Empfehlung, wenn es vom Fall abhängt. Ausdrücklich sagen, wann eine einfachere Lösung reicht (kein Overengineering).

## 11. Fehler

Pro Fehler: fehlerhafter Code → warum er falsch ist → welche Folge → korrigierter Code → warum er funktioniert. Auch Fehler, die erfahrenen Entwicklern passieren.

## 12. Umfang

Keine Textwände, keine reinen Begriffslisten, keine Wiederholungen. Kurze Absätze (2–4 Sätze). Ausführlich ist erlaubt, wenn es dem Verständnis dient. Was andere Lektionen schon erklären, wird verlinkt, nicht wiederholt.

## 13. Übungen, Interview, Quiz, Zusammenfassung (Frontmatter)

- **Übungen (`exercises`, 3–4):** steigender Schwierigkeitsgrad, verschiedene Typen: Code vervollständigen, Fehler finden, Ausgabe vorhersagen, Code erklären, vergleichen, kleines Feature bauen, Architektur entscheiden. Die Musterlösung ist eingeklappt (macht die Seite automatisch) und `explanation` erklärt, **warum** sie funktioniert. Auch am Handy ohne IDE lösbar (Vorhersagen, Fehler finden, Entscheidungen).
- **Interviewfragen (`interview`, 5–7):** alle Stufen (`leicht`, `mittel`, `schwer`) und verschiedene `kind`s. `short` ist eine Antwort, die man im Gespräch so sagen kann; `detail` erklärt technisch; `pitfalls` nennt typische Fehlannahmen.
- **Quiz (`quiz`, 6–8):** nicht nur Wissen abfragen, auch Vorhersage und Fehlersuche. `explanation` erklärt, warum die richtige Antwort stimmt **und** welches Missverständnis hinter den falschen steckt.
- **Zusammenfassung:** `cheatsheet` (6–9 Punkte) enthält die wichtigsten Erkenntnisse als Merksätze, die Abgrenzung ähnlicher Konzepte und die Einsatzfälle; Punkte, die besonders interviewrelevant sind, beginnen mit „Interview:“. `terms` erklärt die zentralen Fachbegriffe. Damit lässt sich die Lektion in wenigen Minuten wiederholen.

## 14. Gestaltung

Bestehendes Design-System beibehalten. Klare Hierarchie, gut lesbarer Code, Weißraum. Keine unnötigen Karten und Rahmen, wenig Farbe, keine dekorativen Animationen, nicht zu viel gleichzeitig. Alles muss am Smartphone funktionieren.
