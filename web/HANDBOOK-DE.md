# CAD Mechanik EDU 2.7.0 — Benutzerhandbuch

## Erste Schritte

CAD Mechanik EDU ist ein Lerneditor für 2D, 3D und Gleichstromkreise. Wähle links ein Werkzeug oder gib einen Befehl ein. Modelleinheit ist Millimeter. Speichere das JSON-Projekt vor einem Aufgabenwechsel. Lokales Arbeiten erfordert kein Konto.

```text
LINE 0,0 100,0
CIRCLE 50,25 10
```

## Koordinaten und Genauigkeit

X,Y ist ein absoluter Punkt; @dX,dY bezieht sich auf den letzten gültigen Punkt. @Länge<Winkel definiert relative Polarkoordinaten. Positive Winkel laufen gegen den Uhrzeigersinn. SNAP fängt Rasterpunkte, OSNAP Objektpunkte; ORTHO beschränkt die Richtung. POINT übergibt einen exakten Punkt an das aktive Werkzeug.

```text
LINE 10,10 @60,0
PLINE 0,0 @40<0 @20<90 CLOSE
```

## Auswahl, Ansicht und Tastenkürzel

Klicke ein Objekt; Umschalt erweitert die Auswahl. Eigenschaften zeigen die ID. Mausrad zoomt; mittlere Taste oder Hand verschiebt die Ansicht. FIT passt die Zeichnung ein. Außerhalb von Textfeldern: L Linie, C Kreis, R Rechteck, V Auswahl, H Hand, Strg+Z rückgängig, Strg+Y wiederholen, Esc abbrechen, F1 Hilfe.

```text
SELECT ALL
SELECT NONE
FIT
```

## 2D-Konturen zeichnen

Eine Linie benötigt zwei Punkte, ein Rechteck zwei Ecken, ein Kreis Mittelpunkt und Radius, ein Bogen Mittelpunkt, Radius und Winkel. Eine Polylinie besteht aus Strecken; CLOSE schließt sie. Ein regelmäßiges Vieleck benötigt Mittelpunkt, Umkreisradius und Seitenzahl.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
ARC 0,0 20 0 90
POLYGON 0,0 20 6
```

## Geometrie bearbeiten und anordnen

Wähle Objekte vor MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR oder ARRAY. TRIM und EXTEND verwenden zwei Linien; START/END bestimmt das zu ändernde Ende der ersten. FILLET und CHAMFER benötigen zwei Strecken mit gemeinsamem Endpunkt. Anordnungen enthalten das Original. UNDO macht die letzte Aktion rückgängig. EXPLODE zerlegt nur ausgewählte Rechtecke in Strecken.

```text
CIRCLE 35,0 4
SELECT 1
ARRAY POLAR 0,0 6 360
```

## Bemaßung, Toleranzen und Passungen

DIMH und DIMV messen horizontal bzw. vertikal; DIMALIGNED die tatsächliche Länge. DIMD und DIMR verwenden die ID eines Kreises oder Bogens. DIMANGLE misst den kleineren Winkel. DIMTOL setzt Abmaße der gewählten Bemaßung, DIMFIT das Passungszeichen. Maße sind nicht assoziativ. Normabmaße erfordern externe Tabellen. DIMHOLE und DIMTHREAD beschriften vorhandene Kreise oder Bögen. DIMSTYLE setzt Genauigkeit, Texthöhe, Pfeil und Abstand; DIMAPPLY wendet den Stil auf ausgewählte Maße an.

```text
DIMH 0,0 100,0 0,-12
DIMANGLE 0,0 40,0 30,30 20
```

## Ansichten, Schnitte und Schraffur

Bei der Projektionsmethode 1 liegt die Draufsicht unten und die Rechtsansicht links. Methode 3 ist umgekehrt. VIEWS erzeugt BOX/TUBE-Ansichten. SECTION FULL/HALF erzeugt einen Hülsenschnitt; HATCH schraffiert ein Polygon. HATCHSEL verwendet gewählte geschlossene Rechtecke oder Kreise mit Aussparungen nach der Gerade-Ungerade-Regel.

```text
VIEWS BOX FIRST 0,0 60 40 30 20
SECTION FULL 0,0 80 50 30 3
```

## Mechanische Teilebibliothek

PART öffnet die Bibliothek mit 13 Generatoren, PARTS listet Parameter. Maße in mm. Eingefügte Teile werden normale 2D-Objekte ohne Parameterbindung. Zahnrad- und Gewindemodelle sind vereinfacht und nicht fertigungstauglich.

```text
PART DISC 0,0 240 60 100 12 4
PART GEAR 0,0 2 20 16
```

## Blätter, Maßstab und Druck

SHEET öffnet A4–A0, Ausrichtung, Maßstab und Schriftfeld. SHEETSVG exportiert das Blatt als SVG. Wähle beim Druck das richtige Papier, 100 % / tatsächliche Größe; Kopf-/Fußzeilen und Seitenanpassung deaktivieren. PDF-Speicherung hängt vom Druckdialog ab. Prüfe ein Kontrollmaß mit dem Lineal.

```text
SHEET
SHEETSVG
```

## DXF-Import und -Export

DXFIMPORT: wähle Text-DXF, Einheit, Skalierung und Hinzufügen/Ersetzen. Prüfe Vorschau und Bericht. Importiert werden LINE, CIRCLE, ARC und 2D-Polylinien mit Bulge. Texte, Blöcke, Maße, Körper und DWG werden nicht importiert. DXF/SVG dienen dem Austausch; JSON erhält das Projekt.

```text
DXFIMPORT
```

## 3D-Modellierung

MODEL3D öffnet eine eigene Szene. SOLID erzeugt Körper; EXTRUDE extrudiert ein einzelnes gewähltes Rechteck, einen Kreis oder geschlossenen Streckenzug. REVOLVE dreht ein R,Z-Profil um 360°. Parameter sind im Labor editierbar. STL/OBJ exportieren Dreiecksnetze. Boolesche Operationen und STEP-Import fehlen.

```text
SOLID BOX 60 40 30
SOLID TUBE 80 50 120
REVOLVE 0,0 20,0 20,30 0,30
```

## 12-V-Elektrik und Diagnose

ELEC öffnet das Gleichstromlabor. Bauteile mit gleichen Knotenbezeichnungen sind verbunden; 0 bedeutet Masse. Parameter und Fehler einstellen, Spannung und Strom ablesen. ESYM fügt ein Zeichnungssymbol ein, kein simuliertes Bauteil. Das Widerstandsmodell ist didaktisch, nicht für Fahrzeugverkabelung geeignet.

```text
ELEC
ESYM BATTERY 0,0 1
```

## Projekte speichern und sichern

2D-Zeichnungen, 3D-Szenen und Schaltungen verwenden getrennte JSON-Formate. Speichere jeweils im passenden Editor. Lokales Autospeichern ersetzt keine Dateisicherung. Sichere Projekte und Sync-Warteschlange vor Updates. Browserdaten erst nach Export löschen.

## CAD Cloud und Synchronisierung

Erzeuge im Cloud-Portal ein Gerätetoken und verbinde das Konto in CAD Cloud Sync. Erstelle einen Speicherpunkt; die Warteschlange sendet erneut, sobald die Verbindung zurückkehrt. Bei Konflikten bleiben lokale Daten erhalten: aktuelle Version laden oder separate Kopie speichern. Token nie weitergeben. Web-Token nach Neustart erneut autorisieren.

## Konten, Klassen und CAD-Akademie

Alle 44 Missionen und lokale Lernstände funktionieren ohne Konto. Administratoren erstellen Lehrerkonten. Lehrkräfte erstellen Klassen, teilen Codes und Aufgaben zu; Lernende reichen JSON-Projekte ein. Lokale automatische Ergebnisse ersetzen keine Lehrkraftnote. Das Schulportal benötigt PHP/SQLite-Server und Internet.

## Prüfungen und Zertifikate

Lokales Training funktioniert offline. Schulprüfungen verwenden ein Serverzeitlimit; Antworten und Projektdateien müssen rechtzeitig abgegeben werden. Die Lehrkraft stellt nach Bestehen ein Zertifikat aus. Es ist ein Lernzertifikat, kein staatlicher Qualifikationsnachweis.

## Teams und Begutachtung

Die Lehrkraft erstellt ein Klassenteam und weist Rollen zu. Konstrukteure laden JSON herunter, bearbeiten es und laden eine neue Version mit Basisnummer hoch. Prüfer kommentieren; die Lehrkraft genehmigt eine bestimmte Version. Konflikte erfordern manuelle Änderungen. Keine gleichzeitige Bearbeitung oder automatische Zusammenführung.

## Updates und Konfiguration

Electron prüft signierte Stable/Beta-Manifeste und SHA-256 des Pakets. Der Herausgeber muss einen eigenen öffentlichen Schlüssel konfigurieren. Sicherung erstellen, CAD schließen und verifizierten Installer manuell starten. Web aktualisiert die Serveradministration. Keine Pakete unbekannter Herkunft installieren.

## Fehlerbehebung

Zeichnung unsichtbar? FIT nutzen und Ebenensichtbarkeit prüfen. Befehl fehlgeschlagen? Syntax, IDs und Auswahl prüfen. DXF unvollständig? Bericht und Einheiten prüfen. Portal nicht erreichbar? HTTPS, PHP/PDO SQLite und Hosting-Konfiguration prüfen. Lokale Daten nicht ohne Projektsicherung löschen.

## Tutorial: Montageplatte

Übung in einer leeren Zeichnung: erstelle eine Platte 100 × 60 mm mit zwei Bohrungen Ø10. Führe die Schritte in der Konsole aus. Die Hilfeschritte sind eine Selbstkontrolle, keine Geometriebewertung.

1. Vorheriges Projekt sichern und leere Zeichnung erstellen.
2. RECT 0,0 100,60 ausführen.
3. Bohrungen: CIRCLE 15,30 5 und CIRCLE 85,30 5.
4. DIMH 0,0 100,0 0,-12 hinzufügen; FIT ausführen.
5. JSON speichern, Kontur und Durchmesser prüfen.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
CIRCLE 85,30 5
DIMH 0,0 100,0 0,-12
```

## Tutorial: Scheibe und Bohrungsanordnung

In einer leeren Zeichnung eine Scheibe Ø240, Bohrung Ø60 und sechs Bohrungen Ø8 auf Teilkreis Ø100 erstellen. IDs gelten für ein leeres Projekt ab 1; Eigenschaften prüfen.

1. Leere Zeichnung erstellen.
2. Zwei konzentrische Kreise zeichnen.
3. Eine Befestigungsbohrung zeichnen.
4. Bohrung auswählen und ARRAY POLAR ausführen.
5. Sechs Bohrungen im Abstand 60° prüfen und JSON speichern.

```text
CIRCLE 0,0 120
CIRCLE 0,0 30
CIRCLE 50,0 4
SELECT 3
ARRAY POLAR 0,0 6 360
```

## Tutorial: 3D-Hülse

Im 3D-Labor eine Hülse Ø80/Ø50, Länge 120 mm, erstellen. Wandstärke 15 mm. Ideales Volumen etwa 367,57 cm³; das Netz liefert eine Näherung. JSON und STL exportieren.

1. Vorherige 3D-Szene sichern.
2. In der 2D-Konsole SOLID TUBE 80 50 120 ausführen.
3. Körper drehen und Durchgangsbohrung prüfen.
4. Volumen ablesen und Modell-JSON speichern.
5. STL exportieren; nicht als Fertigungsteil verwenden.

```text
SOLID TUBE 80 50 120
```

## Tutorial: Parallelschaltung

In ELEC eine 12-V-Quelle und zwei 6-Ω-Widerstände parallel verbinden. Ideal fließen je 2 A, insgesamt 4 A. Das Modell berücksichtigt ausgewählte Innenwiderstände; Messwerte können abweichen. Eine Unterbrechung hinzufügen und Werte vergleichen.

1. ELEC öffnen und vorherigen Schaltplan sichern.
2. Quelle zwischen Knoten +12 und 0 hinzufügen.
3. Zwei 6-Ω-Widerstände zwischen denselben Knoten hinzufügen.
4. Spannungen und Ströme ablesen.
5. Einen Zweig unterbrechen, vergleichen und JSON speichern.

```text
ELEC
```

## Leitfaden und Unterrichtspläne

45-Minuten-Stunde: 5 Min. Einstieg, 10 Min. Demonstration, 25 Min. Schülerarbeit, 5 Min. Auswertung. 1. 2D-Platte: Kontur, Bohrungen, Maße; 2. 3D-Hülse: Parameter und Volumen; 3. 12-V-Schaltung: Parallelschaltung und Diagnose. Beispielbewertung: Geometrie 50 %, Maße/Messungen 30 %, Speicherung und Erklärung 20 %. An die Klasse anpassen. Materialien ersetzen keine Lehrpläne oder Normen.

## Versionshinweise und Grenzen

2.7: Hilfezentrum, Suche, F1-Kontext und Tutorials. 2.6: Teams; 2.5: Sprachen; 2.4: Prüfungen; 2.3: Updates; 2.2: Sync; 2.1: Cloud; 2.0: Bildung; 1.9: 3D. Lernprojekt ohne Garantie für Fertigungskonformität. Ältere Meldungen und Teamportal können polnisch bleiben.

## CAD commands

### LINE — Linie

`LINE X1,Y1 X2,Y2`

`LINE 0,0 100,0`

### RECT — Rechteck

`RECT X1,Y1 X2,Y2`

`RECT 0,0 100,60`

### CIRCLE — Kreis

`CIRCLE X,Y R`

`CIRCLE 50,30 5`

### ARC — Bogen

`ARC X,Y R A1 A2`

`ARC 0,0 20 0 90`

### PLINE — Polylinie

`PLINE X1,Y1 X2,Y2 … [CLOSE]`

`PLINE 0,0 40,0 40,20 CLOSE`

### POLYGON — Vieleck

`POLYGON X,Y R N [A]`

`POLYGON 0,0 20 6`

### DIM — Linearmaß

`DIM X1,Y1 X2,Y2 OFFSET`

`DIM 0,0 100,0 15`

### DIMALIGNED — Ausgerichtetes Maß

`DIMALIGNED X1,Y1 X2,Y2 X3,Y3`

`DIMALIGNED 0,0 30,40 0,15`

### DIMH — Horizontales Maß

`DIMH X1,Y1 X2,Y2 X3,Y3`

`DIMH 0,0 100,0 0,-12`

### DIMV — Vertikales Maß

`DIMV X1,Y1 X2,Y2 X3,Y3`

`DIMV 100,0 100,60 115,0`

### DIMR — Radiusmaß

`DIMR ID A [L]`

`DIMR 1 45 12`

### DIMD — Durchmessermaß

`DIMD ID A [L]`

`DIMD 1 30 12`

### DIMANGLE — Winkelmaß

`DIMANGLE X0,Y0 X1,Y1 X2,Y2 R`

`DIMANGLE 0,0 40,0 30,30 20`

### DIMHOLE — Bohrungsangabe

`DIMHOLE ID A N [L]`

`DIMHOLE 1 45 4 15`

### DIMTHREAD — Gewindeangabe

`DIMTHREAD ID A PITCH [L]`

`DIMTHREAD 1 45 1.5 15`

### DIMTOL — Toleranz

`DIMTOL UPPER LOWER | DIMTOL OFF`

`DIMTOL 0.025 0`

### DIMFIT — Passungsangabe

`DIMFIT SYMBOL | DIMFIT OFF`

`DIMFIT H7`

### DIMSTYLE — Bemaßungsstil

`DIMSTYLE PRECISION HEIGHT ARROW GAP`

`DIMSTYLE 2 3 2.5 1`

### DIMAPPLY — Stil anwenden

`DIMAPPLY`

`DIMAPPLY`

### MOVE — Verschieben

`MOVE dX,dY`

`MOVE 20,10`

### COPY — Kopieren

`COPY dX,dY`

`COPY 20,10`

### ROTATE — Drehen

`ROTATE A [X,Y]`

`ROTATE 45 0,0`

### SCALE — Skalieren

`SCALE FACTOR [X,Y]`

`SCALE 2 0,0`

### OFFSET — Versetzen

`OFFSET DISTANCE`

`OFFSET 5`

### MIRROR — Spiegeln

`MIRROR X1,Y1 X2,Y2`

`MIRROR 0,0 0,100`

### FILLET — Abrunden

`FILLET ID1 ID2 R`

`FILLET 1 2 5`

### CHAMFER — Fasen

`CHAMFER ID1 ID2 DISTANCE`

`CHAMFER 1 2 5`

### EXPLODE — Auflösen

`EXPLODE`

`EXPLODE`

### TRIM — Stutzen

`TRIM ID1 ID2 [START|END]`

`TRIM 1 2 START`

### EXTEND — Verlängern

`EXTEND ID1 ID2 [START|END]`

`EXTEND 1 2 END`

### ARRAY — Anordnung

`ARRAY RECT COLS ROWS dX dY | ARRAY POLAR X,Y N A`

`ARRAY POLAR 0,0 6 360`

### DIST — Abstand

`DIST X1,Y1 X2,Y2`

`DIST 0,0 30,40`

### POINT — Punkt

`POINT X,Y`

`POINT @20<45`

### SELECT — Auswählen

`SELECT ID [ID …] | SELECT ALL | SELECT NONE`

`SELECT 1 2`

### DELETE — Löschen

`DELETE`

`DELETE`

### UNDO — Rückgängig

`UNDO`

`UNDO`

### REDO — Wiederholen

`REDO`

`REDO`

### FIT — Ansicht einpassen

`FIT`

`FIT`

### HELP — Hilfe

`HELP`

`HELP`

### VIEWS — Ansichten

`VIEWS BOX|TUBE FIRST|THIRD X,Y W H D GAP`

`VIEWS BOX FIRST 0,0 60 40 30 20`

### SECTION — Schnitt

`SECTION FULL|HALF X,Y L OD ID GAP`

`SECTION FULL 0,0 80 50 30 3`

### HATCH — Schraffur

`HATCH GAP A X1,Y1 X2,Y2 X3,Y3 …`

`HATCH 3 45 0,0 60,0 60,40 0,40`

### HATCHSEL — Auswahl schraffieren

`HATCHSEL GAP A`

`HATCHSEL 3 45`

### CENTERLINE — Mittellinie

`CENTERLINE X1,Y1 X2,Y2`

`CENTERLINE 0,0 100,0`

### HIDDENLINE — Verdeckte Linie

`HIDDENLINE X1,Y1 X2,Y2`

`HIDDENLINE 0,10 100,10`

### SHEET — Blatt

`SHEET`

`SHEET`

### SHEETSVG — Blatt exportieren

`SHEETSVG`

`SHEETSVG`

### PART — Teilebibliothek

`PART [TYPE X,Y PARAMETERS…]`

`PART`

### PARTS — Teileliste

`PARTS`

`PARTS`

### DXFIMPORT — DXF-Import

`DXFIMPORT`

`DXFIMPORT`

### MODEL3D — 3D-Labor

`MODEL3D`

`MODEL3D`

### SOLID — Körper

`SOLID BOX|CYLINDER|CONE|SPHERE|TUBE|SHAFT|PISTON PARAMETERS…`

`SOLID BOX 60 40 30`

### EXTRUDE — Extrusion

`EXTRUDE HEIGHT`

`EXTRUDE 25`

### REVOLVE — Rotationskörper

`REVOLVE R1,Z1 R2,Z2 R3,Z3 …`

`REVOLVE 0,0 20,0 20,30 0,30`

### ELEC — Elektrolabor

`ELEC`

`ELEC`

### ESYM — Elektrosymbol

`ESYM TYPE X,Y [SCALE]`

`ESYM BATTERY 0,0 1`

### ESYMS — Symbolliste

`ESYMS`

`ESYMS`

