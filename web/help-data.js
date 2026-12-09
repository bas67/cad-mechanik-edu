/* Localized offline help; no runtime network dependency. */
(function(root) {
  const data = {
    "topics": [{
        "id": "start",
        "category": "basics",
        "title": {
          "pl": "Pierwsze kroki",
          "en": "Getting started",
          "de": "Erste Schritte"
        },
        "body": {
          "pl": "CAD Mechanik EDU to edytor dydaktyczny 2D, 3D i obwodów DC. Wybierz narzędzie z lewego panelu albo wpisz polecenie. Model używa milimetrów. Zapisz projekt JSON przed zmianą zadania. Konto nie jest wymagane do pracy lokalnej.",
          "en": "CAD Mechanik EDU is an educational 2D, 3D and DC circuit editor. Choose a tool from the left panel or type a command. Model units are millimetres. Save a JSON project before switching tasks. Local work needs no account.",
          "de": "CAD Mechanik EDU ist ein Lerneditor für 2D, 3D und Gleichstromkreise. Wähle links ein Werkzeug oder gib einen Befehl ein. Modelleinheit ist Millimeter. Speichere das JSON-Projekt vor einem Aufgabenwechsel. Lokales Arbeiten erfordert kein Konto."
        },
        "example": "LINE 0,0 100,0\nCIRCLE 50,25 10",
        "steps": null,
        "figure": "plate"
      },
      {
        "id": "coordinates",
        "category": "basics",
        "title": {
          "pl": "Współrzędne i precyzja",
          "en": "Coordinates and precision",
          "de": "Koordinaten und Genauigkeit"
        },
        "body": {
          "pl": "X,Y to punkt absolutny; @dX,dY to punkt względem ostatniego poprawnego punktu. @długość<kąt oznacza współrzędne biegunowe względne. Kąty dodatnie biegną przeciwnie do ruchu wskazówek zegara. SNAP przyciąga do siatki, OSNAP do punktów geometrii, ORTHO ogranicza kierunek. POINT podaje dokładny punkt aktywnemu narzędziu. DIST mierzy odległość, a AREA (narzędzie Pole i obwód) – kliknięty zamknięty kontur: pole bez otworów, obwód i środek ciężkości; łuki liczone są dokładnie.",
          "en": "X,Y is an absolute point; @dX,dY is relative to the last valid point. @length<angle specifies a relative polar point. Positive angles are counterclockwise. SNAP uses the grid, OSNAP geometry points, ORTHO constrains direction. POINT supplies an exact point to the active drawing tool. DIST measures a distance, AREA (Area and perimeter tool) a clicked closed outline: area without holes, perimeter and centroid; arcs are calculated exactly.",
          "de": "X,Y ist ein absoluter Punkt; @dX,dY bezieht sich auf den letzten gültigen Punkt. @Länge<Winkel definiert relative Polarkoordinaten. Positive Winkel laufen gegen den Uhrzeigersinn. SNAP fängt Rasterpunkte, OSNAP Objektpunkte; ORTHO beschränkt die Richtung. POINT übergibt einen exakten Punkt an das aktive Werkzeug. DIST misst einen Abstand, AREA (Werkzeug Fläche und Umfang) eine angeklickte geschlossene Kontur: Fläche ohne Löcher, Umfang und Schwerpunkt; Bögen werden exakt berechnet."
        },
        "example": "LINE 10,10 @60,0\nPLINE 0,0 @40<0 @20<90 CLOSE",
        "steps": null,
        "figure": "coordinates"
      },
      {
        "id": "selection",
        "category": "basics",
        "title": {
          "pl": "Zaznaczanie, widok i skróty",
          "en": "Selection, view and shortcuts",
          "de": "Auswahl, Ansicht und Tastenkürzel"
        },
        "body": {
          "pl": "Kliknij obiekt; Shift dodaje do zaznaczenia. Przeciągnij ramkę na pustym miejscu: w prawo (niebieska) zaznacza obiekty leżące w całości w ramce, w lewo (zielona, przerywana) także obiekty przecinane. Właściwości pokazują ID. Kłódka przy warstwie (LAYLOCK / LAYUNLOCK) blokuje ją: obiekty są widoczne i przyciągają kursor, ale nie da się ich zaznaczyć, zmienić ani usunąć. Kółko myszy zmienia powiększenie, środkowy przycisk lub Dłoń przesuwa widok. FIT dopasowuje rysunek. Skróty poza polami tekstowymi: L linia, C okrąg, R prostokąt, V wybór, H dłoń, Ctrl+Z cofnij, Ctrl+Y ponów, Esc anuluj, F1 pomoc.",
          "en": "Click an object; Shift adds to the selection. Drag a box on empty space: to the right (blue) selects objects fully inside, to the left (green, dashed) also crossed objects. Properties show its ID. The padlock next to a layer (LAYLOCK / LAYUNLOCK) locks it: objects stay visible and snappable but cannot be selected, changed or deleted. Mouse wheel zooms; middle button or Pan moves the view. FIT fits the drawing. Outside text fields: L line, C circle, R rectangle, V select, H pan, Ctrl+Z undo, Ctrl+Y redo, Esc cancel, F1 help.",
          "de": "Klicke ein Objekt; Umschalt erweitert die Auswahl. Rahmen auf freier Fläche ziehen: nach rechts (blau) wählt vollständig enthaltene Objekte, nach links (grün, gestrichelt) auch geschnittene. Eigenschaften zeigen die ID. Das Schloss neben einem Layer (LAYLOCK / LAYUNLOCK) sperrt ihn: Objekte bleiben sichtbar und fangbar, lassen sich aber nicht wählen, ändern oder löschen. Mausrad zoomt; mittlere Taste oder Hand verschiebt die Ansicht. FIT passt die Zeichnung ein. Außerhalb von Textfeldern: L Linie, C Kreis, R Rechteck, V Auswahl, H Hand, Strg+Z rückgängig, Strg+Y wiederholen, Esc abbrechen, F1 Hilfe."
        },
        "example": "SELECT ALL\nSELECT NONE\nFIT",
        "steps": null,
        "figure": null
      },
      {
        "id": "drawing",
        "category": "drawing",
        "title": {
          "pl": "Rysowanie konturów 2D",
          "en": "Drawing 2D contours",
          "de": "2D-Konturen zeichnen"
        },
        "body": {
          "pl": "Linia wymaga dwóch punktów, prostokąt dwóch narożników, okrąg środka i promienia, łuk środka, promienia oraz kątów. Polilinia to zestaw odcinków; CLOSE zamyka kontur. Wielokąt foremny podaje się przez środek, promień do wierzchołka i liczbę boków.",
          "en": "A line uses two points, a rectangle two corners, a circle its centre and radius, and an arc its centre, radius and angles. A polyline is a set of segments; CLOSE closes it. A regular polygon uses centre, circumradius and side count.",
          "de": "Eine Linie benötigt zwei Punkte, ein Rechteck zwei Ecken, ein Kreis Mittelpunkt und Radius, ein Bogen Mittelpunkt, Radius und Winkel. Eine Polylinie besteht aus Strecken; CLOSE schließt sie. Ein regelmäßiges Vieleck benötigt Mittelpunkt, Umkreisradius und Seitenzahl."
        },
        "example": "RECT 0,0 100,60\nCIRCLE 15,30 5\nARC 0,0 20 0 90\nPOLYGON 0,0 20 6",
        "steps": null,
        "figure": "plate"
      },
      {
        "id": "editing",
        "category": "drawing",
        "title": {
          "pl": "Edycja geometrii i szyki",
          "en": "Editing geometry and arrays",
          "de": "Geometrie bearbeiten und anordnen"
        },
        "body": {
          "pl": "Zaznacz obiekty przed MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR lub ARRAY. TRIM i EXTEND dotyczą dwóch linii; START/END wybiera zmieniany koniec pierwszej. FILLET i CHAMFER wymagają dwóch odcinków ze wspólnym końcem. Szyk zawiera oryginał. UNDO cofa ostatnią operację. EXPLODE rozbija wyłącznie zaznaczone prostokąty.",
          "en": "Select objects before MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR or ARRAY. TRIM and EXTEND use two lines; START/END chooses the changed end of the first. FILLET and CHAMFER need two segments sharing an endpoint. Arrays include the original. UNDO reverses the last operation. EXPLODE only breaks selected rectangles into segments.",
          "de": "Wähle Objekte vor MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR oder ARRAY. TRIM und EXTEND verwenden zwei Linien; START/END bestimmt das zu ändernde Ende der ersten. FILLET und CHAMFER benötigen zwei Strecken mit gemeinsamem Endpunkt. Anordnungen enthalten das Original. UNDO macht die letzte Aktion rückgängig. EXPLODE zerlegt nur ausgewählte Rechtecke in Strecken."
        },
        "example": "CIRCLE 35,0 4\nSELECT 1\nARRAY POLAR 0,0 6 360",
        "steps": null,
        "figure": "disc"
      },
      {
        "id": "text",
        "category": "drawing",
        "title": {
          "pl": "Teksty i opisy",
          "en": "Texts and labels",
          "de": "Texte und Beschriftungen"
        },
        "body": {
          "pl": "Narzędzie Tekst (T) wstawia jednoliniowy napis: wskaż lewy dolny punkt i wpisz treść. Domyślną wysokość ustawisz w USTAWIENIACH lub poleceniem TEXTH. Dwuklik na tekście otwiera edycję; TEXTEDIT zmienia treść po ID. Teksty można przesuwać, obracać, skalować i odbijać, trafiają do SVG, DXF i arkusza. Projekt z tekstem ma format w wersji 4 (otworzy go wersja 2.8 lub nowsza).",
          "en": "The Text tool (T) places a single-line label: pick the lower-left point and type the content. Set the default height in SETTINGS or with TEXTH. Double-click a text to edit it; TEXTEDIT changes content by ID. Texts can be moved, rotated, scaled and mirrored and are exported to SVG, DXF and the sheet. A project with text uses file format version 4 (opens in 2.8 or newer).",
          "de": "Das Werkzeug Text (T) setzt eine einzeilige Beschriftung: Punkt unten links wählen und Inhalt eingeben. Die Standardhöhe stellst du in EINSTELLUNGEN oder mit TEXTH ein. Doppelklick auf einen Text öffnet die Bearbeitung; TEXTEDIT ändert den Inhalt per ID. Texte lassen sich verschieben, drehen, skalieren und spiegeln und werden nach SVG, DXF und ins Blatt exportiert. Ein Projekt mit Text nutzt Dateiformat 4 (ab Version 2.8)."
        },
        "example": "TEXT 0,65 5 Płytka montażowa\nTEXT 110,0 3.5 <90 Widok z boku\nTEXTEDIT 1 Płytka 100×60",
        "steps": null,
        "figure": "plate"
      },
      {
        "id": "dynamic",
        "category": "drawing",
        "title": {
          "pl": "Wpisywanie wartości w trakcie rysowania",
          "en": "Typing values while drawing",
          "de": "Werte beim Zeichnen eingeben"
        },
        "body": {
          "pl": "Po pierwszym kliknięciu linii, polilinii, okręgu, prostokąta, łuku, wielokąta albo w narzędziach Przesuń, Kopiuj, Obróć i Lustro zacznij pisać cyfry – przy kursorze pojawi się pole. Kierunek wskazuje mysz (z ORTO: poziomo lub pionowo), wartość wpisujesz: długość (np. 50), przyrost dX,dY (np. 20,-10), biegunowo długość<kąt (np. 40<30), dla prostokąta szer.,wys. (np. 100,60), dla okręgu promień, dla obrotu kąt. Enter zatwierdza, Esc anuluje. Przy kursorze widać bieżącą długość i kąt.",
          "en": "After the first click of a line, polyline, circle, rectangle, arc, polygon or in Move, Copy, Rotate and Mirror, start typing digits – a field appears at the cursor. The mouse gives the direction (with ORTHO: horizontal or vertical), you type the value: length (e.g. 50), offset dX,dY (e.g. 20,-10), polar length<angle (e.g. 40<30), width,height for a rectangle (e.g. 100,60), radius for a circle, angle for rotation. Enter confirms, Esc cancels. The current length and angle are shown at the cursor.",
          "de": "Nach dem ersten Klick bei Linie, Polylinie, Kreis, Rechteck, Bogen, Vieleck oder in Verschieben, Kopieren, Drehen und Spiegeln einfach Ziffern tippen – am Cursor erscheint ein Feld. Die Maus gibt die Richtung vor (mit ORTHO waagerecht oder senkrecht), du gibst den Wert ein: Länge (z. B. 50), Versatz dX,dY (z. B. 20,-10), polar Länge<Winkel (z. B. 40<30), Breite,Höhe beim Rechteck (z. B. 100,60), Radius beim Kreis, Winkel beim Drehen. Enter bestätigt, Esc bricht ab. Am Cursor stehen aktuelle Länge und Winkel."
        },
        "example": "L → klik 0,0 → mysz w prawo → 100 Enter\nmysz w górę → 60 Enter",
        "steps": null,
        "figure": "coordinates"
      },
      {
        "id": "grips",
        "category": "drawing",
        "title": {
          "pl": "Edycja myszą: uchwyty, przesuwanie, kopiowanie, obrót",
          "en": "Mouse editing: grips, move, copy, rotate",
          "de": "Bearbeiten mit der Maus: Griffe, Verschieben, Kopieren, Drehen"
        },
        "body": {
          "pl": "Zaznacz obiekt narzędziem Wybierz – pojawią się niebieskie uchwyty. Przeciągnij uchwyt końca, narożnika lub kwadrantu, aby zmienić kształt; uchwyt środka przesuwa cały obiekt. Działa przyciąganie do punktów innych obiektów. W grupie MODYFIKUJ: Przesuń (W) – punkt bazowy i docelowy; Kopiuj (K) – punkt bazowy i dowolnie wiele miejsc kopii, Esc kończy; Obróć (O) – środek, punkt odniesienia i nowy kierunek (z Orto co 15°); Lustro – dwa punkty osi. Każdą zmianę cofniesz Ctrl+Z. Schowek: Ctrl+C kopiuje zaznaczone obiekty, Ctrl+X wycina, Ctrl+V wkleja – kopia wisi przy kursorze, kliknij miejsce wstawienia; Ctrl+Shift+V wkleja w tym samym miejscu. Działa też między rysunkami, kartami przeglądarki i oknami programu. Prawy przycisk myszy na rysunku otwiera menu z tymi poleceniami, a Ctrl+A zaznacza wszystkie obiekty.",
          "en": "Select an object with the Select tool – blue grips appear. Drag an end, corner or quadrant grip to reshape; the centre grip moves the whole object. Object snaps work while dragging. In MODIFY: Move (W) – base and destination point; Copy (K) – base point and any number of copy locations, Esc ends; Rotate (O) – centre, reference point and new direction (15° steps with Ortho); Mirror – two axis points. Undo any change with Ctrl+Z. Clipboard: Ctrl+C copies the selected objects, Ctrl+X cuts, Ctrl+V pastes – the copy follows the cursor, click the insertion point; Ctrl+Shift+V pastes in place. It also works between drawings, browser tabs and program windows. The right mouse button on the drawing opens a menu with these commands, and Ctrl+A selects all objects.",
          "de": "Wähle ein Objekt mit dem Auswahlwerkzeug – blaue Griffe erscheinen. Ziehe einen End-, Eck- oder Quadrantengriff zum Umformen; der Mittelgriff verschiebt das ganze Objekt. Objektfang funktioniert beim Ziehen. In ÄNDERN: Verschieben (W) – Basis- und Zielpunkt; Kopieren (K) – Basispunkt und beliebig viele Kopierorte, Esc beendet; Drehen (O) – Drehpunkt, Bezugspunkt und neue Richtung (mit Ortho in 15°-Schritten); Spiegeln – zwei Achspunkte. Jede Änderung mit Strg+Z rückgängig. Zwischenablage: Strg+C kopiert die gewählten Objekte, Strg+X schneidet aus, Strg+V fügt ein – die Kopie hängt am Cursor, Einfügepunkt anklicken; Strg+Umschalt+V fügt an der Originalposition ein. Funktioniert auch zwischen Zeichnungen, Browser-Tabs und Programmfenstern. Die rechte Maustaste auf der Zeichnung öffnet ein Menü mit diesen Befehlen, Strg+A wählt alle Objekte."
        },
        "example": "RECT 0,0 40,20\nSELECT 1",
        "steps": null,
        "figure": "coordinates"
      },
      {
        "id": "missions",
        "category": "teacher",
        "title": {
          "pl": "Misje nauczyciela – własne zadania z automatycznym sprawdzaniem",
          "en": "Teacher missions – own tasks with automatic checking",
          "de": "Lehrer-Aufgaben – eigene Aufgaben mit automatischer Prüfung"
        },
        "body": {
          "pl": "Narysuj wzorcowe rozwiązanie, otwórz AKADEMIA CAD → Misje nauczyciela… i kliknij „Pobierz kryteria z rysunku”. Odznacz elementy, których nie chcesz sprawdzać, ustaw tolerancję i opcję „Bez zbędnych obiektów”, a potem „Sprawdź na bieżącym rysunku” (wzór musi dać 100%). Zapisz plik .cad-mission.json i przekaż uczniom albo dodaj misję do listy w tym programie. Uczeń wczytuje plik, wybiera misję z gwiazdką i klika „Sprawdź rysunek” – zobaczy, które elementy są poprawne, a przy błędnych podpowiedź, np. najbliższy znaleziony okrąg. Prostokąt narysowany czterema liniami też się liczy. Wyniki misji nauczyciela nie trafiają do dziennika postępów. Portal szkolny: nauczyciel w klasie wybiera „Przydziel misję nauczyciela” i wgrywa plik; uczeń pobiera plik misji przy zadaniu, a oddana praca jest sprawdzana automatycznie na serwerze (wynik i lista błędów widzą uczeń i nauczyciel). Po sprawdzeniu w edytorze brakujące elementy są zaznaczone na rysunku czerwoną przerywaną linią, a zbędne obiekty na pomarańczowo.",
          "en": "Draw the model solution, open CAD ACADEMY → Teacher missions… and click “Take criteria from the drawing”. Untick items you do not want to check, set the tolerance and “No extra objects”, then “Test on the current drawing” (the model must score 100%). Save the .cad-mission.json file for students or add the mission to the list in this program. Students load the file, choose the starred mission and click “Check drawing” – they see which items are correct and, for wrong ones, a hint such as the nearest circle found. A rectangle drawn as four lines also counts. Teacher mission results are not stored in the progress log. School portal: in a class the teacher chooses “Assign a teacher mission” and uploads the file; students download the mission file from the assignment and submitted work is checked automatically on the server (both see the score and errors). After checking in the editor, missing items are drawn as red dashed shapes and extra objects in orange.",
          "de": "Zeichne die Musterlösung, öffne CAD-AKADEMIE → Lehrer-Aufgaben… und klicke „Kriterien aus Zeichnung übernehmen“. Wähle nicht zu prüfende Elemente ab, stelle Toleranz und „Keine überflüssigen Objekte“ ein, dann „An aktueller Zeichnung testen“ (das Muster muss 100 % erreichen). Speichere die Datei .cad-mission.json für Schüler oder füge die Aufgabe der Liste hinzu. Schüler laden die Datei, wählen die Aufgabe mit Stern und klicken „Zeichnung prüfen“ – sie sehen korrekte Elemente und bei Fehlern einen Hinweis, z. B. den nächstgelegenen Kreis. Ein Rechteck aus vier Linien zählt ebenfalls. Ergebnisse von Lehrer-Aufgaben werden nicht im Fortschrittsprotokoll gespeichert. Schulportal: In der Klasse wählt die Lehrkraft „Lehrer-Aufgabe zuweisen“ und lädt die Datei hoch; Schüler laden die Aufgabendatei bei der Aufgabe herunter, Abgaben werden auf dem Server automatisch geprüft. Nach der Prüfung im Editor erscheinen fehlende Elemente rot gestrichelt und überflüssige Objekte orange."
        },
        "example": "RECT 0,0 100,60\nCIRCLE 15,30 5\nTEXT 0,65 5 Płytka",
        "steps": null,
        "figure": "plate"
      },
      {
        "id": "dimensions",
        "category": "drawing",
        "title": {
          "pl": "Wymiarowanie, tolerancje i pasowania",
          "en": "Dimensions, tolerances and fits",
          "de": "Bemaßung, Toleranzen und Passungen"
        },
        "body": {
          "pl": "DIMH i DIMV mierzą odpowiednio poziom i pion; DIMALIGNED rzeczywistą długość. DIMD i DIMR używają ID okręgu lub łuku. DIMANGLE mierzy mniejszy kąt. DIMTOL ustawia odchyłki zaznaczonego wymiaru, DIMFIT symbol pasowania. ROUGH stawia znak chropowatości (PN-EN ISO 1302; M – z usuwaniem materiału, N – bez usuwania, B – podstawowy), GDT ramkę tolerancji geometrycznej z symbolem, wartością i bazami (PROST, PLASK, OKR, WALC, ROWN, PROSTOP, NACH, POZ, WSPOL, SYM, BIC), a DATUM znak bazy. DIMCONT dokłada wymiary łańcuchowo (od końca poprzedniego), DIMBASE – od wspólnej bazy z piętrowymi liniami wymiarowymi. Wymiary są skojarzone: wymiar postawiony w punktach charakterystycznych obiektu (koniec, środek, centrum) podąża za obiektem przy przesuwaniu, edycji uchwytami i zmianie promienia; po usunięciu obiektu wymiar zostaje, ale traci skojarzenie (🔗 we WŁAŚCIWOŚCIACH). Odchyłki normowe wymagają zewnętrznych tabel. DIMHOLE i DIMTHREAD opisują istniejące okręgi lub łuki. DIMSTYLE ustawia precyzję, wysokość tekstu, strzałkę i odstęp; DIMAPPLY stosuje styl do zaznaczonych wymiarów.",
          "en": "DIMH and DIMV measure horizontally and vertically; DIMALIGNED measures actual length. DIMD and DIMR use the ID of a circle or arc. DIMANGLE measures the smaller angle. DIMTOL sets deviations on a selected dimension, DIMFIT its fit designation. ROUGH places a surface roughness symbol (ISO 1302; M – material removal, N – no removal, B – basic), GDT a geometric tolerance frame with symbol, value and datums (STRAIGHTNESS, FLATNESS, CIRCULARITY, CYLINDRICITY, PARALLELISM, PERPENDICULARITY, ANGULARITY, POSITION, CONCENTRICITY, SYMMETRY, RUNOUT), and DATUM a datum symbol. DIMCONT adds chain dimensions (from the end of the previous one), DIMBASE baseline dimensions from a common base with stacked dimension lines. Dimensions are associative: a dimension placed on object points (end, midpoint, centre) follows the object when it is moved, grip-edited or its radius changes; if the object is deleted, the dimension stays but loses the association (🔗 in PROPERTIES). Standard deviations require external tables. DIMHOLE and DIMTHREAD annotate existing circles or arcs. DIMSTYLE sets precision, text height, arrow and gap; DIMAPPLY applies the style to selected dimensions.",
          "de": "DIMH und DIMV messen horizontal bzw. vertikal; DIMALIGNED die tatsächliche Länge. DIMD und DIMR verwenden die ID eines Kreises oder Bogens. DIMANGLE misst den kleineren Winkel. DIMTOL setzt Abmaße der gewählten Bemaßung, DIMFIT das Passungszeichen. ROUGH setzt ein Rauheitszeichen (ISO 1302; M – mit Materialabtrag, N – ohne Abtrag, B – Grundsymbol), GDT einen Toleranzrahmen mit Symbol, Wert und Bezügen (STRAIGHTNESS, FLATNESS, CIRCULARITY, CYLINDRICITY, PARALLELISM, PERPENDICULARITY, ANGULARITY, POSITION, CONCENTRICITY, SYMMETRY, RUNOUT) und DATUM ein Bezugszeichen. DIMCONT ergänzt Kettenmaße (ab dem Ende des vorigen Maßes), DIMBASE Bezugsmaße von einer gemeinsamen Basis mit gestaffelten Maßlinien. Maße sind assoziativ: eine an Objektpunkten (Endpunkt, Mitte, Zentrum) gesetzte Bemaßung folgt dem Objekt beim Verschieben, Bearbeiten mit Griffen und Ändern des Radius; wird das Objekt gelöscht, bleibt die Bemaßung ohne Verknüpfung erhalten (🔗 in EIGENSCHAFTEN). Normabmaße erfordern externe Tabellen. DIMHOLE und DIMTHREAD beschriften vorhandene Kreise oder Bögen. DIMSTYLE setzt Genauigkeit, Texthöhe, Pfeil und Abstand; DIMAPPLY wendet den Stil auf ausgewählte Maße an."
        },
        "example": "DIMH 0,0 100,0 0,-12\nDIMANGLE 0,0 40,0 30,30 20",
        "steps": null,
        "figure": "plate"
      },
      {
        "id": "sections",
        "category": "drawing",
        "title": {
          "pl": "Rzuty, przekroje i kreskowanie",
          "en": "Views, sections and hatching",
          "de": "Ansichten, Schnitte und Schraffur"
        },
        "body": {
          "pl": "Metoda pierwszego kąta: widok z góry poniżej, z prawej po lewej. Metoda trzeciego kąta: odwrotnie. VIEWS generuje rzuty BOX/TUBE. SECTION FULL/HALF generuje przekrój tulei; HATCH tworzy kreskowanie wielokąta. HATCHSEL używa zaznaczonych zamkniętych prostokątów lub okręgów, z otworami według reguły parzystości. HATCHPICK (narzędzie ▨ Kreskuj obszar) kreskuje obszar po kliknięciu wewnątrz konturu z prostokątów, okręgów lub połączonych linii i łuków, omijając wyspy.",
          "en": "First-angle projection puts the top view below and right view on the left. Third-angle is the reverse. VIEWS generates BOX/TUBE views. SECTION FULL/HALF generates a tube section; HATCH fills a polygon. HATCHSEL uses selected closed rectangles or circles, with holes by the even-odd rule. HATCHPICK (▨ Hatch area tool) hatches the area you click inside – rectangles, circles or connected lines and arcs – skipping islands.",
          "de": "Bei der Projektionsmethode 1 liegt die Draufsicht unten und die Rechtsansicht links. Methode 3 ist umgekehrt. VIEWS erzeugt BOX/TUBE-Ansichten. SECTION FULL/HALF erzeugt einen Hülsenschnitt; HATCH schraffiert ein Polygon. HATCHSEL verwendet gewählte geschlossene Rechtecke oder Kreise mit Aussparungen nach der Gerade-Ungerade-Regel. HATCHPICK (Werkzeug ▨ Fläche schraffieren) schraffiert die angeklickte Fläche – Rechtecke, Kreise oder verbundene Linien und Bögen – und spart Inseln aus."
        },
        "example": "VIEWS BOX FIRST 0,0 60 40 30 20\nSECTION FULL 0,0 80 50 30 3",
        "steps": null,
        "figure": "section"
      },
      {
        "id": "parts",
        "category": "drawing",
        "title": {
          "pl": "Biblioteka części mechanicznych",
          "en": "Mechanical parts library",
          "de": "Mechanische Teilebibliothek"
        },
        "body": {
          "pl": "PART otwiera bibliotekę 13 generatorów, PARTS wypisuje parametry. Wymiary są w mm. Wstawione elementy stają się zwykłymi obiektami 2D; nie zachowują parametrów. Modele kół zębatych i gwintów są uproszczone, nie nadają się do produkcji.",
          "en": "PART opens the 13-generator library; PARTS lists parameters. Dimensions are in mm. Inserted components become ordinary 2D entities and do not retain parameters. Gear and thread models are simplified, not suitable for production.",
          "de": "PART öffnet die Bibliothek mit 13 Generatoren, PARTS listet Parameter. Maße in mm. Eingefügte Teile werden normale 2D-Objekte ohne Parameterbindung. Zahnrad- und Gewindemodelle sind vereinfacht und nicht fertigungstauglich."
        },
        "example": "PART DISC 0,0 240 60 100 12 4\nPART GEAR 0,0 2 20 16",
        "steps": null,
        "figure": "disc"
      },
      {
        "id": "sheet",
        "category": "drawing",
        "title": {
          "pl": "Arkusze, skala i wydruk",
          "en": "Sheets, scale and printing",
          "de": "Blätter, Maßstab und Druck"
        },
        "body": {
          "pl": "SHEET otwiera ustawienia A4–A0, orientacji, skali i tabliczki. SHEETSVG eksportuje arkusz SVG. Przy wydruku wybierz właściwy papier, 100% / rzeczywisty rozmiar i wyłącz nagłówki, stopki i dopasowanie do strony. Zapis PDF zależy od systemowego dialogu drukowania. Sprawdź wymiar kontrolny linijką.",
          "en": "SHEET opens A4–A0, orientation, scale and title-block settings. SHEETSVG exports the sheet as SVG. Print on the correct paper at 100% / actual size and disable headers, footers and fit-to-page. PDF saving depends on the system print dialog. Check a reference length with a ruler.",
          "de": "SHEET öffnet A4–A0, Ausrichtung, Maßstab und Schriftfeld. SHEETSVG exportiert das Blatt als SVG. Wähle beim Druck das richtige Papier, 100 % / tatsächliche Größe; Kopf-/Fußzeilen und Seitenanpassung deaktivieren. PDF-Speicherung hängt vom Druckdialog ab. Prüfe ein Kontrollmaß mit dem Lineal."
        },
        "example": "SHEET\nSHEETSVG",
        "steps": null,
        "figure": null
      },
      {
        "id": "dxf",
        "category": "files",
        "title": {
          "pl": "Import i eksport DXF",
          "en": "DXF import and export",
          "de": "DXF-Import und -Export"
        },
        "body": {
          "pl": "DXFIMPORT: wybierz tekstowy plik DXF, jednostkę, skalę i tryb dodania lub zastąpienia. Sprawdź podgląd i raport. Import obsługuje LINE, CIRCLE, ARC oraz polilinie 2D z bulge. Teksty, bloki, wymiary, bryły i DWG nie są importowane. DXF/SVG służą wymianie; JSON zachowuje projekt.",
          "en": "DXFIMPORT: choose a text DXF, units, scale and append/replace mode. Check preview and report. Import supports LINE, CIRCLE, ARC and 2D polylines with bulge. Text, blocks, dimensions, solids and DWG are not imported. DXF/SVG are exchange formats; JSON preserves the project.",
          "de": "DXFIMPORT: wähle Text-DXF, Einheit, Skalierung und Hinzufügen/Ersetzen. Prüfe Vorschau und Bericht. Importiert werden LINE, CIRCLE, ARC und 2D-Polylinien mit Bulge. Texte, Blöcke, Maße, Körper und DWG werden nicht importiert. DXF/SVG dienen dem Austausch; JSON erhält das Projekt."
        },
        "example": "DXFIMPORT",
        "steps": null,
        "figure": null
      },
      {
        "id": "model",
        "category": "labs",
        "title": {
          "pl": "Modelowanie 3D",
          "en": "3D modeling",
          "de": "3D-Modellierung"
        },
        "body": {
          "pl": "MODEL3D otwiera osobną scenę. SOLID generuje bryły; EXTRUDE wyciąga pojedynczy zaznaczony prostokąt, okrąg lub zamknięty kontur odcinkowy. REVOLVE obraca profil R,Z o 360°. Parametry można zmieniać w pracowni. Eksport STL/OBJ opisuje siatkę trójkątów. Brak operacji boolowskich i importu STEP.",
          "en": "MODEL3D opens a separate scene. SOLID generates solids; EXTRUDE extrudes a selected single rectangle, circle or closed segment contour. REVOLVE rotates an R,Z profile through 360°. Parameters are editable in the lab. STL/OBJ export a triangle mesh. Boolean operations and STEP import are not supported.",
          "de": "MODEL3D öffnet eine eigene Szene. SOLID erzeugt Körper; EXTRUDE extrudiert ein einzelnes gewähltes Rechteck, einen Kreis oder geschlossenen Streckenzug. REVOLVE dreht ein R,Z-Profil um 360°. Parameter sind im Labor editierbar. STL/OBJ exportieren Dreiecksnetze. Boolesche Operationen und STEP-Import fehlen."
        },
        "example": "SOLID BOX 60 40 30\nSOLID TUBE 80 50 120\nREVOLVE 0,0 20,0 20,30 0,30",
        "steps": null,
        "figure": "tube"
      },
      {
        "id": "electrical",
        "category": "labs",
        "title": {
          "pl": "Elektrotechnika i diagnostyka 12 V",
          "en": "12 V electrical systems and diagnostics",
          "de": "12-V-Elektrik und Diagnose"
        },
        "body": {
          "pl": "ELEC otwiera laboratorium DC. Elementy o wspólnych etykietach węzłów są połączone; 0 oznacza masę. Ustaw parametry i usterki, odczytaj napięcie oraz prąd. ESYM wstawia symbol graficzny, nie element symulowanego obwodu. Model rezystancyjny jest dydaktyczny, nie służy do projektowania instalacji samochodu.",
          "en": "ELEC opens the DC lab. Components with matching node labels are connected; 0 means ground. Set parameters and faults, read voltage and current. ESYM inserts a drawing symbol, not a simulated component. The resistive model is educational, not for designing vehicle wiring.",
          "de": "ELEC öffnet das Gleichstromlabor. Bauteile mit gleichen Knotenbezeichnungen sind verbunden; 0 bedeutet Masse. Parameter und Fehler einstellen, Spannung und Strom ablesen. ESYM fügt ein Zeichnungssymbol ein, kein simuliertes Bauteil. Das Widerstandsmodell ist didaktisch, nicht für Fahrzeugverkabelung geeignet."
        },
        "example": "ELEC\nESYM BATTERY 0,0 1",
        "steps": null,
        "figure": "circuit"
      },
      {
        "id": "save",
        "category": "files",
        "title": {
          "pl": "Zapisywanie i kopie projektów",
          "en": "Saving and backing up projects",
          "de": "Projekte speichern und sichern"
        },
        "body": {
          "pl": "Rysunki 2D, sceny 3D i obwody mają osobne formaty JSON. Zapisuj każdy w odpowiednim edytorze. Automatyczny zapis lokalny nie zastępuje kopii plikowej. Przed aktualizacją zrób kopię projektów oraz kolejki synchronizacji. Nie usuwaj danych przeglądarki bez eksportu.",
          "en": "2D drawings, 3D scenes and circuits use separate JSON formats. Save each in its editor. Local autosave is not a substitute for file backups. Back up projects and the sync queue before updating. Do not clear browser data before exporting.",
          "de": "2D-Zeichnungen, 3D-Szenen und Schaltungen verwenden getrennte JSON-Formate. Speichere jeweils im passenden Editor. Lokales Autospeichern ersetzt keine Dateisicherung. Sichere Projekte und Sync-Warteschlange vor Updates. Browserdaten erst nach Export löschen."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "cloud",
        "category": "school",
        "title": {
          "pl": "CAD Cloud i synchronizacja",
          "en": "CAD Cloud and synchronization",
          "de": "CAD Cloud und Synchronisierung"
        },
        "body": {
          "pl": "W portalu chmury wygeneruj token urządzenia, następnie połącz konto w CAD Cloud Sync. Utwórz punkt zapisu; kolejka ponawia wysyłkę po odzyskaniu połączenia. Konflikt zachowuje lokalne dane: pobierz aktualną wersję lub zapisz odrębną kopię. Nie udostępniaj tokenu. Token Web wymaga ponownej autoryzacji po restarcie.",
          "en": "Generate a device token in the cloud portal and connect in CAD Cloud Sync. Create a save point; the queue retries when connectivity returns. A conflict preserves local data: download the current version or save a separate copy. Never share tokens. Web tokens require reauthorization after restart.",
          "de": "Erzeuge im Cloud-Portal ein Gerätetoken und verbinde das Konto in CAD Cloud Sync. Erstelle einen Speicherpunkt; die Warteschlange sendet erneut, sobald die Verbindung zurückkehrt. Bei Konflikten bleiben lokale Daten erhalten: aktuelle Version laden oder separate Kopie speichern. Token nie weitergeben. Web-Token nach Neustart erneut autorisieren."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "school",
        "category": "school",
        "title": {
          "pl": "Konta, klasy i Akademia CAD",
          "en": "Accounts, classes and CAD Academy",
          "de": "Konten, Klassen und CAD-Akademie"
        },
        "body": {
          "pl": "Bez konta dostępne są 44 misje i lokalne postępy. Administrator tworzy konta nauczycieli. Nauczyciel tworzy klasę, przekazuje kod i przydziela zadania; uczeń oddaje projekt JSON. Lokalny wynik automatyczny nie zastępuje oceny nauczyciela. Portal szkolny wymaga serwera PHP/SQLite i internetu.",
          "en": "All 44 missions and local progress work without an account. An administrator creates teacher accounts. Teachers create classes, share codes and assign work; students submit JSON projects. Local automatic scores do not replace teacher grades. The school portal needs a PHP/SQLite server and internet.",
          "de": "Alle 44 Missionen und lokale Lernstände funktionieren ohne Konto. Administratoren erstellen Lehrerkonten. Lehrkräfte erstellen Klassen, teilen Codes und Aufgaben zu; Lernende reichen JSON-Projekte ein. Lokale automatische Ergebnisse ersetzen keine Lehrkraftnote. Das Schulportal benötigt PHP/SQLite-Server und Internet."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "exams",
        "category": "school",
        "title": {
          "pl": "Egzaminy i certyfikaty",
          "en": "Exams and certificates",
          "de": "Prüfungen und Zertifikate"
        },
        "body": {
          "pl": "Trening lokalny jest dostępny offline. Egzamin szkolny korzysta z limitu czasu serwera i wymaga oddania odpowiedzi oraz pliku projektu przed terminem. Nauczyciel wystawia certyfikat po zaliczeniu. Certyfikat jest edukacyjny, nie państwowym dokumentem kwalifikacji.",
          "en": "Local practice works offline. School exams use a server time limit and require answers and project files before the deadline. The teacher issues a certificate after passing. It is an educational certificate, not a state qualification document.",
          "de": "Lokales Training funktioniert offline. Schulprüfungen verwenden ein Serverzeitlimit; Antworten und Projektdateien müssen rechtzeitig abgegeben werden. Die Lehrkraft stellt nach Bestehen ein Zertifikat aus. Es ist ein Lernzertifikat, kein staatlicher Qualifikationsnachweis."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "teams",
        "category": "school",
        "title": {
          "pl": "Zespoły i recenzje",
          "en": "Teams and reviews",
          "de": "Teams und Begutachtung"
        },
        "body": {
          "pl": "Nauczyciel tworzy zespół w klasie i nadaje role. Projektant pobiera JSON, edytuje go i wgrywa nową wersję z numerem podstawy. Recenzent komentuje, nauczyciel akceptuje konkretną wersję. Konflikt wymaga ręcznego wprowadzenia zmian. Brak jednoczesnej edycji i automatycznego scalania.",
          "en": "The teacher creates a class team and assigns roles. A designer downloads JSON, edits and uploads a new version with its base number. A reviewer comments; the teacher approves a specific version. Conflicts require manual changes. There is no simultaneous editing or automatic merge.",
          "de": "Die Lehrkraft erstellt ein Klassenteam und weist Rollen zu. Konstrukteure laden JSON herunter, bearbeiten es und laden eine neue Version mit Basisnummer hoch. Prüfer kommentieren; die Lehrkraft genehmigt eine bestimmte Version. Konflikte erfordern manuelle Änderungen. Keine gleichzeitige Bearbeitung oder automatische Zusammenführung."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "updates",
        "category": "files",
        "title": {
          "pl": "Aktualizacje i konfiguracja",
          "en": "Updates and configuration",
          "de": "Updates und Konfiguration"
        },
        "body": {
          "pl": "Electron sprawdza podpisany manifest Stable/Beta i SHA-256 pakietu. Wydawca musi skonfigurować własny klucz publiczny. Wykonaj kopię, zamknij CAD i ręcznie uruchom zweryfikowany instalator. Web aktualizuje administrator serwera. Nie instaluj pakietu z nieznanego źródła.",
          "en": "Electron checks signed Stable/Beta manifests and package SHA-256. The publisher must configure its own public key. Back up, close CAD and manually run the verified installer. The server administrator updates Web. Never install packages from unknown sources.",
          "de": "Electron prüft signierte Stable/Beta-Manifeste und SHA-256 des Pakets. Der Herausgeber muss einen eigenen öffentlichen Schlüssel konfigurieren. Sicherung erstellen, CAD schließen und verifizierten Installer manuell starten. Web aktualisiert die Serveradministration. Keine Pakete unbekannter Herkunft installieren."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "troubleshoot",
        "category": "support",
        "title": {
          "pl": "Rozwiązywanie problemów",
          "en": "Troubleshooting",
          "de": "Fehlerbehebung"
        },
        "body": {
          "pl": "Nie widać rysunku? Użyj FIT i sprawdź widoczność warstw. Polecenie nie działa? Sprawdź składnię, ID i zaznaczenie. Import DXF niepełny? Przeczytaj raport i sprawdź jednostkę. Brak dostępu do portalu? Sprawdź HTTPS, PHP/PDO SQLite oraz konfigurację hostingu. Nie czyść pamięci lokalnej bez kopii projektów.",
          "en": "Drawing invisible? Use FIT and check layer visibility. Command fails? Check syntax, IDs and selection. Partial DXF import? Read the report and check units. Portal inaccessible? Check HTTPS, PHP/PDO SQLite and hosting configuration. Do not clear local storage without project backups.",
          "de": "Zeichnung unsichtbar? FIT nutzen und Ebenensichtbarkeit prüfen. Befehl fehlgeschlagen? Syntax, IDs und Auswahl prüfen. DXF unvollständig? Bericht und Einheiten prüfen. Portal nicht erreichbar? HTTPS, PHP/PDO SQLite und Hosting-Konfiguration prüfen. Lokale Daten nicht ohne Projektsicherung löschen."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "lesson1",
        "category": "tutorial",
        "title": {
          "pl": "Samouczek: płytka montażowa",
          "en": "Tutorial: mounting plate",
          "de": "Tutorial: Montageplatte"
        },
        "body": {
          "pl": "Ćwiczenie na pustym rysunku: utwórz płytkę 100 × 60 mm z dwoma otworami Ø10. Przechodź przez kroki, wykonując polecenia w konsoli. Kroki w pomocy są samodzielną checklistą, nie oceną geometrii.",
          "en": "Exercise on a blank drawing: create a 100 × 60 mm plate with two Ø10 holes. Follow the steps in the command console. Help steps are a self-checklist, not geometry grading.",
          "de": "Übung in einer leeren Zeichnung: erstelle eine Platte 100 × 60 mm mit zwei Bohrungen Ø10. Führe die Schritte in der Konsole aus. Die Hilfeschritte sind eine Selbstkontrolle, keine Geometriebewertung."
        },
        "example": "RECT 0,0 100,60\nCIRCLE 15,30 5\nCIRCLE 85,30 5\nDIMH 0,0 100,0 0,-12",
        "steps": {
          "pl": [
            "Zapisz poprzedni projekt i utwórz pusty rysunek.",
            "Wykonaj RECT 0,0 100,60.",
            "Dodaj otwory: CIRCLE 15,30 5 i CIRCLE 85,30 5.",
            "Dodaj wymiar DIMH 0,0 100,0 0,-12; dopasuj widok FIT.",
            "Zapisz JSON i sprawdź kontur i średnice."
          ],
          "en": [
            "Save previous work and create a blank drawing.",
            "Run RECT 0,0 100,60.",
            "Add holes: CIRCLE 15,30 5 and CIRCLE 85,30 5.",
            "Add DIMH 0,0 100,0 0,-12; use FIT.",
            "Save JSON and check contour and diameters."
          ],
          "de": [
            "Vorheriges Projekt sichern und leere Zeichnung erstellen.",
            "RECT 0,0 100,60 ausführen.",
            "Bohrungen: CIRCLE 15,30 5 und CIRCLE 85,30 5.",
            "DIMH 0,0 100,0 0,-12 hinzufügen; FIT ausführen.",
            "JSON speichern, Kontur und Durchmesser prüfen."
          ]
        },
        "figure": "plate"
      },
      {
        "id": "lesson2",
        "category": "tutorial",
        "title": {
          "pl": "Samouczek: tarcza i szyk otworów",
          "en": "Tutorial: disc and hole array",
          "de": "Tutorial: Scheibe und Bohrungsanordnung"
        },
        "body": {
          "pl": "Na pustym rysunku wykonaj tarczę Ø240, otwór Ø60 i sześć otworów Ø8 na okręgu podziałowym Ø100. Numery ID zakładają pusty projekt z numeracją od 1; sprawdź je we właściwościach.",
          "en": "On a blank drawing, create a Ø240 disc, Ø60 bore and six Ø8 holes on a Ø100 pitch circle. IDs assume a blank project numbered from 1; check properties.",
          "de": "In einer leeren Zeichnung eine Scheibe Ø240, Bohrung Ø60 und sechs Bohrungen Ø8 auf Teilkreis Ø100 erstellen. IDs gelten für ein leeres Projekt ab 1; Eigenschaften prüfen."
        },
        "example": "CIRCLE 0,0 120\nCIRCLE 0,0 30\nCIRCLE 50,0 4\nSELECT 3\nARRAY POLAR 0,0 6 360",
        "steps": {
          "pl": [
            "Utwórz pusty rysunek.",
            "Narysuj dwa okręgi współśrodkowe.",
            "Narysuj jeden otwór montażowy.",
            "Zaznacz otwór i wykonaj ARRAY POLAR.",
            "Sprawdź sześć otworów co 60° i zapisz JSON."
          ],
          "en": [
            "Create a blank drawing.",
            "Draw two concentric circles.",
            "Draw one mounting hole.",
            "Select the hole and run ARRAY POLAR.",
            "Check six holes at 60° intervals and save JSON."
          ],
          "de": [
            "Leere Zeichnung erstellen.",
            "Zwei konzentrische Kreise zeichnen.",
            "Eine Befestigungsbohrung zeichnen.",
            "Bohrung auswählen und ARRAY POLAR ausführen.",
            "Sechs Bohrungen im Abstand 60° prüfen und JSON speichern."
          ]
        },
        "figure": "disc"
      },
      {
        "id": "lesson3",
        "category": "tutorial",
        "title": {
          "pl": "Samouczek: tuleja 3D",
          "en": "Tutorial: 3D tube",
          "de": "Tutorial: 3D-Hülse"
        },
        "body": {
          "pl": "W pracowni 3D utwórz tuleję Ø80/Ø50, długość 120 mm. Grubość ścianki wynosi 15 mm. Objętość idealna około 367,57 cm³; siatka daje wartość przybliżoną. Eksportuj JSON oraz STL.",
          "en": "In the 3D lab create a Ø80/Ø50 tube, length 120 mm. Wall thickness is 15 mm. Ideal volume is about 367.57 cm³; the mesh gives an approximation. Export JSON and STL.",
          "de": "Im 3D-Labor eine Hülse Ø80/Ø50, Länge 120 mm, erstellen. Wandstärke 15 mm. Ideales Volumen etwa 367,57 cm³; das Netz liefert eine Näherung. JSON und STL exportieren."
        },
        "example": "SOLID TUBE 80 50 120",
        "steps": {
          "pl": [
            "Zapisz poprzednią scenę 3D.",
            "W konsoli 2D wykonaj SOLID TUBE 80 50 120.",
            "Obróć bryłę i sprawdź otwór przelotowy.",
            "Odczytaj objętość i zapisz model JSON.",
            "Wyeksportuj STL; nie traktuj modelu jako części produkcyjnej."
          ],
          "en": [
            "Save previous 3D scene.",
            "In the 2D console run SOLID TUBE 80 50 120.",
            "Rotate the solid and inspect the through bore.",
            "Read volume and save model JSON.",
            "Export STL; do not treat it as a production part."
          ],
          "de": [
            "Vorherige 3D-Szene sichern.",
            "In der 2D-Konsole SOLID TUBE 80 50 120 ausführen.",
            "Körper drehen und Durchgangsbohrung prüfen.",
            "Volumen ablesen und Modell-JSON speichern.",
            "STL exportieren; nicht als Fertigungsteil verwenden."
          ]
        },
        "figure": "tube"
      },
      {
        "id": "lesson4",
        "category": "tutorial",
        "title": {
          "pl": "Samouczek: obwód równoległy",
          "en": "Tutorial: parallel circuit",
          "de": "Tutorial: Parallelschaltung"
        },
        "body": {
          "pl": "W laboratorium ELEC połącz źródło 12 V i dwa rezystory 6 Ω równolegle. Idealnie każdy pobiera 2 A, razem 4 A. Model uwzględnia wybrane rezystancje wewnętrzne, więc odczyt może się różnić. Wprowadź przerwę i porównaj wyniki.",
          "en": "In ELEC connect a 12 V source and two 6 Ω resistors in parallel. Ideally each draws 2 A, 4 A total. The model includes selected internal resistances, so readings may differ. Add an open circuit and compare results.",
          "de": "In ELEC eine 12-V-Quelle und zwei 6-Ω-Widerstände parallel verbinden. Ideal fließen je 2 A, insgesamt 4 A. Das Modell berücksichtigt ausgewählte Innenwiderstände; Messwerte können abweichen. Eine Unterbrechung hinzufügen und Werte vergleichen."
        },
        "example": "ELEC",
        "steps": {
          "pl": [
            "Otwórz ELEC i zapisz wcześniejszy schemat.",
            "Dodaj źródło między węzłami +12 i 0.",
            "Dodaj dwa rezystory 6 Ω pomiędzy tymi samymi węzłami.",
            "Odczytaj napięcia i prądy.",
            "Zasymuluj przerwę jednej gałęzi, porównaj i zapisz JSON."
          ],
          "en": [
            "Open ELEC and save previous circuit.",
            "Add a source between nodes +12 and 0.",
            "Add two 6 Ω resistors between the same nodes.",
            "Read voltages and currents.",
            "Simulate an open branch, compare and save JSON."
          ],
          "de": [
            "ELEC öffnen und vorherigen Schaltplan sichern.",
            "Quelle zwischen Knoten +12 und 0 hinzufügen.",
            "Zwei 6-Ω-Widerstände zwischen denselben Knoten hinzufügen.",
            "Spannungen und Ströme ablesen.",
            "Einen Zweig unterbrechen, vergleichen und JSON speichern."
          ]
        },
        "figure": "circuit"
      },
      {
        "id": "teacher",
        "category": "teacher",
        "title": {
          "pl": "Poradnik nauczyciela i scenariusze lekcji",
          "en": "Teacher guide and lesson plans",
          "de": "Leitfaden und Unterrichtspläne"
        },
        "body": {
          "pl": "Lekcja 45 min: 5 min wprowadzenia, 10 min demonstracji, 25 min pracy ucznia, 5 min podsumowania. 1. Płytka 2D: kontur, otwory, wymiary; 2. Tuleja 3D: parametry i objętość; 3. Obwód 12 V: połączenie równoległe i diagnostyka. Ocena przykładowa: geometria 50%, poprawność wymiarów lub pomiarów 30%, zapis i wyjaśnienie 20%. Dostosuj kryteria do klasy. Materiały nie zastępują programu nauczania ani norm.",
          "en": "45-minute lesson: 5 min introduction, 10 min demonstration, 25 min student work, 5 min review. 1. 2D plate: contour, holes, dimensions; 2. 3D tube: parameters and volume; 3. 12 V circuit: parallel connection and diagnostics. Example rubric: geometry 50%, dimensions or measurements 30%, saving and explanation 20%. Adapt to the class. Materials do not replace curricula or standards.",
          "de": "45-Minuten-Stunde: 5 Min. Einstieg, 10 Min. Demonstration, 25 Min. Schülerarbeit, 5 Min. Auswertung. 1. 2D-Platte: Kontur, Bohrungen, Maße; 2. 3D-Hülse: Parameter und Volumen; 3. 12-V-Schaltung: Parallelschaltung und Diagnose. Beispielbewertung: Geometrie 50 %, Maße/Messungen 30 %, Speicherung und Erklärung 20 %. An die Klasse anpassen. Materialien ersetzen keine Lehrpläne oder Normen."
        },
        "example": "",
        "steps": null,
        "figure": null
      },
      {
        "id": "about",
        "category": "support",
        "title": {
          "pl": "Informacje o wersji i ograniczenia",
          "en": "Version information and limitations",
          "de": "Versionshinweise und Grenzen"
        },
        "body": {
          "pl": "2.7: centrum pomocy, wyszukiwanie, kontekst F1 i samouczki. 2.6: zespoły; 2.5: języki; 2.4: egzaminy; 2.3: aktualizacje; 2.2: synchronizacja; 2.1: chmura; 2.0: edukacja; 1.9: 3D. Projekt edukacyjny, bez gwarancji zgodności produkcyjnej. Starsze komunikaty i portal zespołów mogą pozostawać po polsku.",
          "en": "2.7: help centre, search, F1 context and tutorials. 2.6: teams; 2.5: languages; 2.4: exams; 2.3: updates; 2.2: sync; 2.1: cloud; 2.0: education; 1.9: 3D. Educational project, no guarantee of production compliance. Legacy messages and team portal may remain Polish.",
          "de": "2.7: Hilfezentrum, Suche, F1-Kontext und Tutorials. 2.6: Teams; 2.5: Sprachen; 2.4: Prüfungen; 2.3: Updates; 2.2: Sync; 2.1: Cloud; 2.0: Bildung; 1.9: 3D. Lernprojekt ohne Garantie für Fertigungskonformität. Ältere Meldungen und Teamportal können polnisch bleiben."
        },
        "example": "",
        "steps": null,
        "figure": null
      }
    ],
    "commands": [{
        "cmd": "TEXT",
        "title": {
          "pl": "Tekst",
          "en": "Text",
          "de": "Text"
        },
        "example": "TEXT 0,65 5 Płytka montażowa",
        "topic": "text",
        "syntax": "TEXT X,Y wysokość [<kąt] treść"
      },
      {
        "cmd": "TEXTEDIT",
        "title": {
          "pl": "Zmień treść tekstu",
          "en": "Edit text content",
          "de": "Textinhalt ändern"
        },
        "example": "TEXTEDIT 1 Nowa treść",
        "topic": "text",
        "syntax": "TEXTEDIT ID treść"
      },
      {
        "cmd": "TEXTH",
        "title": {
          "pl": "Wysokość tekstu",
          "en": "Text height",
          "de": "Texthöhe"
        },
        "example": "TEXTH 3.5",
        "topic": "text",
        "syntax": "TEXTH wysokość"
      },
      {
        "cmd": "LINE",
        "title": {
          "pl": "Linia",
          "en": "Line",
          "de": "Linie"
        },
        "example": "LINE 0,0 100,0",
        "topic": "drawing",
        "syntax": "LINE X1,Y1 X2,Y2"
      },
      {
        "cmd": "RECT",
        "title": {
          "pl": "Prostokąt",
          "en": "Rectangle",
          "de": "Rechteck"
        },
        "example": "RECT 0,0 100,60",
        "topic": "drawing",
        "syntax": "RECT X1,Y1 X2,Y2"
      },
      {
        "cmd": "CIRCLE",
        "title": {
          "pl": "Okrąg",
          "en": "Circle",
          "de": "Kreis"
        },
        "example": "CIRCLE 50,30 5",
        "topic": "drawing",
        "syntax": "CIRCLE X,Y R"
      },
      {
        "cmd": "ARC",
        "title": {
          "pl": "Łuk",
          "en": "Arc",
          "de": "Bogen"
        },
        "example": "ARC 0,0 20 0 90",
        "topic": "drawing",
        "syntax": "ARC X,Y R A1 A2"
      },
      {
        "cmd": "PLINE",
        "title": {
          "pl": "Polilinia",
          "en": "Polyline",
          "de": "Polylinie"
        },
        "example": "PLINE 0,0 40,0 40,20 CLOSE",
        "topic": "drawing",
        "syntax": "PLINE X1,Y1 X2,Y2 … [CLOSE]"
      },
      {
        "cmd": "POLYGON",
        "title": {
          "pl": "Wielokąt",
          "en": "Polygon",
          "de": "Vieleck"
        },
        "example": "POLYGON 0,0 20 6",
        "topic": "drawing",
        "syntax": "POLYGON X,Y R N [A]"
      },
      {
        "cmd": "DIM",
        "title": {
          "pl": "Wymiar liniowy",
          "en": "Linear dimension",
          "de": "Linearmaß"
        },
        "example": "DIM 0,0 100,0 15",
        "topic": "dimensions",
        "syntax": "DIM X1,Y1 X2,Y2 OFFSET"
      },
      {
        "cmd": "DIMALIGNED",
        "title": {
          "pl": "Wymiar równoległy",
          "en": "Aligned dimension",
          "de": "Ausgerichtetes Maß"
        },
        "example": "DIMALIGNED 0,0 30,40 0,15",
        "topic": "dimensions",
        "syntax": "DIMALIGNED X1,Y1 X2,Y2 X3,Y3"
      },
      {
        "cmd": "DIMH",
        "title": {
          "pl": "Wymiar poziomy",
          "en": "Horizontal dimension",
          "de": "Horizontales Maß"
        },
        "example": "DIMH 0,0 100,0 0,-12",
        "topic": "dimensions",
        "syntax": "DIMH X1,Y1 X2,Y2 X3,Y3"
      },
      {
        "cmd": "DIMV",
        "title": {
          "pl": "Wymiar pionowy",
          "en": "Vertical dimension",
          "de": "Vertikales Maß"
        },
        "example": "DIMV 100,0 100,60 115,0",
        "topic": "dimensions",
        "syntax": "DIMV X1,Y1 X2,Y2 X3,Y3"
      },
      {
        "cmd": "DIMR",
        "title": {
          "pl": "Promień",
          "en": "Radius dimension",
          "de": "Radiusmaß"
        },
        "example": "DIMR 1 45 12",
        "topic": "dimensions",
        "syntax": "DIMR ID A [L]"
      },
      {
        "cmd": "DIMD",
        "title": {
          "pl": "Średnica",
          "en": "Diameter dimension",
          "de": "Durchmessermaß"
        },
        "example": "DIMD 1 30 12",
        "topic": "dimensions",
        "syntax": "DIMD ID A [L]"
      },
      {
        "cmd": "DIMANGLE",
        "title": {
          "pl": "Kąt",
          "en": "Angular dimension",
          "de": "Winkelmaß"
        },
        "example": "DIMANGLE 0,0 40,0 30,30 20",
        "topic": "dimensions",
        "syntax": "DIMANGLE X0,Y0 X1,Y1 X2,Y2 R"
      },
      {
        "cmd": "DIMHOLE",
        "title": {
          "pl": "Oznaczenie otworów",
          "en": "Hole designation",
          "de": "Bohrungsangabe"
        },
        "example": "DIMHOLE 1 45 4 15",
        "topic": "dimensions",
        "syntax": "DIMHOLE ID A N [L]"
      },
      {
        "cmd": "DIMTHREAD",
        "title": {
          "pl": "Gwint",
          "en": "Thread designation",
          "de": "Gewindeangabe"
        },
        "example": "DIMTHREAD 1 45 1.5 15",
        "topic": "dimensions",
        "syntax": "DIMTHREAD ID A PITCH [L]"
      },
      {
        "cmd": "DIMTOL",
        "title": {
          "pl": "Tolerancja",
          "en": "Tolerance",
          "de": "Toleranz"
        },
        "example": "DIMTOL 0.025 0",
        "topic": "dimensions",
        "syntax": "DIMTOL UPPER LOWER | DIMTOL OFF"
      },
      {
        "cmd": "DIMFIT",
        "title": {
          "pl": "Pasowanie",
          "en": "Fit designation",
          "de": "Passungsangabe"
        },
        "example": "DIMFIT H7",
        "topic": "dimensions",
        "syntax": "DIMFIT SYMBOL | DIMFIT OFF"
      },
      {
        "cmd": "DIMSTYLE",
        "title": {
          "pl": "Styl wymiarów",
          "en": "Dimension style",
          "de": "Bemaßungsstil"
        },
        "example": "DIMSTYLE 2 3 2.5 1",
        "topic": "dimensions",
        "syntax": "DIMSTYLE PRECISION HEIGHT ARROW GAP"
      },
      {
        "cmd": "DIMAPPLY",
        "title": {
          "pl": "Zastosuj styl",
          "en": "Apply style",
          "de": "Stil anwenden"
        },
        "example": "DIMAPPLY",
        "topic": "dimensions",
        "syntax": "DIMAPPLY"
      },
      {
        "cmd": "MOVE",
        "title": {
          "pl": "Przesuń",
          "en": "Move",
          "de": "Verschieben"
        },
        "example": "MOVE 20,10",
        "topic": "editing",
        "syntax": "MOVE dX,dY"
      },
      {
        "cmd": "COPY",
        "title": {
          "pl": "Kopiuj",
          "en": "Copy",
          "de": "Kopieren"
        },
        "example": "COPY 20,10",
        "topic": "editing",
        "syntax": "COPY dX,dY"
      },
      {
        "cmd": "ROTATE",
        "title": {
          "pl": "Obróć",
          "en": "Rotate",
          "de": "Drehen"
        },
        "example": "ROTATE 45 0,0",
        "topic": "editing",
        "syntax": "ROTATE A [X,Y]"
      },
      {
        "cmd": "SCALE",
        "title": {
          "pl": "Skaluj",
          "en": "Scale",
          "de": "Skalieren"
        },
        "example": "SCALE 2 0,0",
        "topic": "editing",
        "syntax": "SCALE FACTOR [X,Y]"
      },
      {
        "cmd": "OFFSET",
        "title": {
          "pl": "Odsuń",
          "en": "Offset",
          "de": "Versetzen"
        },
        "example": "OFFSET 5",
        "topic": "editing",
        "syntax": "OFFSET DISTANCE"
      },
      {
        "cmd": "MIRROR",
        "title": {
          "pl": "Odbij",
          "en": "Mirror",
          "de": "Spiegeln"
        },
        "example": "MIRROR 0,0 0,100",
        "topic": "editing",
        "syntax": "MIRROR X1,Y1 X2,Y2"
      },
      {
        "cmd": "FILLET",
        "title": {
          "pl": "Zaokrąglij",
          "en": "Fillet",
          "de": "Abrunden"
        },
        "example": "FILLET 1 2 5",
        "topic": "editing",
        "syntax": "FILLET ID1 ID2 R"
      },
      {
        "cmd": "CHAMFER",
        "title": {
          "pl": "Fazuj",
          "en": "Chamfer",
          "de": "Fasen"
        },
        "example": "CHAMFER 1 2 5",
        "topic": "editing",
        "syntax": "CHAMFER ID1 ID2 DISTANCE"
      },
      {
        "cmd": "EXPLODE",
        "title": {
          "pl": "Rozbij",
          "en": "Explode",
          "de": "Auflösen"
        },
        "example": "EXPLODE",
        "topic": "editing",
        "syntax": "EXPLODE"
      },
      {
        "cmd": "TRIM",
        "title": {
          "pl": "Przytnij",
          "en": "Trim",
          "de": "Stutzen"
        },
        "example": "TRIM 1 2 START",
        "topic": "editing",
        "syntax": "TRIM ID1 ID2 [START|END]"
      },
      {
        "cmd": "EXTEND",
        "title": {
          "pl": "Przedłuż",
          "en": "Extend",
          "de": "Verlängern"
        },
        "example": "EXTEND 1 2 END",
        "topic": "editing",
        "syntax": "EXTEND ID1 ID2 [START|END]"
      },
      {
        "cmd": "ARRAY",
        "title": {
          "pl": "Szyk",
          "en": "Array",
          "de": "Anordnung"
        },
        "example": "ARRAY POLAR 0,0 6 360",
        "topic": "editing",
        "syntax": "ARRAY RECT COLS ROWS dX dY | ARRAY POLAR X,Y N A"
      },
      {
        "cmd": "DIST",
        "title": {
          "pl": "Pomiar",
          "en": "Distance",
          "de": "Abstand"
        },
        "example": "DIST 0,0 30,40",
        "topic": "coordinates",
        "syntax": "DIST X1,Y1 X2,Y2"
      },
      {
        "cmd": "POINT",
        "title": {
          "pl": "Punkt",
          "en": "Point",
          "de": "Punkt"
        },
        "example": "POINT @20<45",
        "topic": "coordinates",
        "syntax": "POINT X,Y"
      },
      {
        "cmd": "SELECT",
        "title": {
          "pl": "Wybierz",
          "en": "Select",
          "de": "Auswählen"
        },
        "example": "SELECT 1 2",
        "topic": "selection",
        "syntax": "SELECT ID [ID …] | SELECT ALL | SELECT NONE"
      },
      {
        "cmd": "DELETE",
        "title": {
          "pl": "Usuń",
          "en": "Delete",
          "de": "Löschen"
        },
        "example": "DELETE",
        "topic": "selection",
        "syntax": "DELETE"
      },
      {
        "cmd": "UNDO",
        "title": {
          "pl": "Cofnij",
          "en": "Undo",
          "de": "Rückgängig"
        },
        "example": "UNDO",
        "topic": "selection",
        "syntax": "UNDO"
      },
      {
        "cmd": "REDO",
        "title": {
          "pl": "Ponów",
          "en": "Redo",
          "de": "Wiederholen"
        },
        "example": "REDO",
        "topic": "selection",
        "syntax": "REDO"
      },
      {
        "cmd": "FIT",
        "title": {
          "pl": "Dopasuj widok",
          "en": "Fit view",
          "de": "Ansicht einpassen"
        },
        "example": "FIT",
        "topic": "selection",
        "syntax": "FIT"
      },
      {
        "cmd": "HELP",
        "title": {
          "pl": "Pomoc",
          "en": "Help",
          "de": "Hilfe"
        },
        "example": "HELP",
        "topic": "start",
        "syntax": "HELP"
      },
      {
        "cmd": "VIEWS",
        "title": {
          "pl": "Rzuty",
          "en": "Views",
          "de": "Ansichten"
        },
        "example": "VIEWS BOX FIRST 0,0 60 40 30 20",
        "topic": "sections",
        "syntax": "VIEWS BOX|TUBE FIRST|THIRD X,Y W H D GAP"
      },
      {
        "cmd": "SECTION",
        "title": {
          "pl": "Przekrój",
          "en": "Section",
          "de": "Schnitt"
        },
        "example": "SECTION FULL 0,0 80 50 30 3",
        "topic": "sections",
        "syntax": "SECTION FULL|HALF X,Y L OD ID GAP"
      },
      {
        "cmd": "HATCH",
        "title": {
          "pl": "Kreskowanie",
          "en": "Hatch",
          "de": "Schraffur"
        },
        "example": "HATCH 3 45 0,0 60,0 60,40 0,40",
        "topic": "sections",
        "syntax": "HATCH GAP A X1,Y1 X2,Y2 X3,Y3 …"
      },
      {
        "cmd": "HATCHSEL",
        "title": {
          "pl": "Kreskowanie wyboru",
          "en": "Hatch selection",
          "de": "Auswahl schraffieren"
        },
        "example": "HATCHSEL 3 45",
        "topic": "sections",
        "syntax": "HATCHSEL GAP A"
      },
      {
        "cmd": "LAYLOCK",
        "title": {
          "pl": "Zablokuj warstwę",
          "en": "Lock layer",
          "de": "Layer sperren"
        },
        "example": "LAYLOCK Kontur",
        "topic": "selection",
        "syntax": "LAYLOCK NAME"
      },
      {
        "cmd": "LAYUNLOCK",
        "title": {
          "pl": "Odblokuj warstwę",
          "en": "Unlock layer",
          "de": "Layer entsperren"
        },
        "example": "LAYUNLOCK Kontur",
        "topic": "selection",
        "syntax": "LAYUNLOCK NAME"
      },
      {
        "cmd": "ROUGH",
        "title": {
          "pl": "Znak chropowatości powierzchni",
          "en": "Surface roughness symbol",
          "de": "Oberflächenrauheitszeichen"
        },
        "example": "ROUGH 30,50 Ra 3.2 0 M",
        "topic": "dimensions",
        "syntax": "ROUGH X,Y VALUE [A] [M|N|B]"
      },
      {
        "cmd": "GDT",
        "title": {
          "pl": "Ramka tolerancji geometrycznej",
          "en": "Geometric tolerance frame",
          "de": "Form- und Lagetoleranzrahmen"
        },
        "example": "GDT 75,58 PROSTOP 0.05 A",
        "topic": "dimensions",
        "syntax": "GDT X,Y SYMBOL VALUE [DATUMS]"
      },
      {
        "cmd": "DATUM",
        "title": {
          "pl": "Znak bazy",
          "en": "Datum symbol",
          "de": "Bezugszeichen"
        },
        "example": "DATUM 50,0 A -90",
        "topic": "dimensions",
        "syntax": "DATUM X,Y LETTER [A]"
      },
      {
        "cmd": "DIMCONT",
        "title": {
          "pl": "Wymiarowanie łańcuchowe",
          "en": "Chain dimensions",
          "de": "Kettenbemaßung"
        },
        "example": "DIMCONT 50,0 90,0",
        "topic": "dimensions",
        "syntax": "DIMCONT X,Y [X,Y …]"
      },
      {
        "cmd": "DIMBASE",
        "title": {
          "pl": "Wymiarowanie od bazy",
          "en": "Baseline dimensions",
          "de": "Bezugsbemaßung"
        },
        "example": "DIMBASE 50,0 90,0",
        "topic": "dimensions",
        "syntax": "DIMBASE X,Y [X,Y …]"
      },
      {
        "cmd": "AREA",
        "title": {
          "pl": "Pole, obwód i środek ciężkości",
          "en": "Area, perimeter and centroid",
          "de": "Fläche, Umfang und Schwerpunkt"
        },
        "example": "AREA 50,30",
        "topic": "coordinates",
        "syntax": "AREA X,Y"
      },
      {
        "cmd": "HATCHPICK",
        "title": {
          "pl": "Kreskowanie obszaru kliknięciem",
          "en": "Hatch area by click",
          "de": "Fläche per Klick schraffieren"
        },
        "example": "HATCHPICK 30,20 3 45",
        "topic": "sections",
        "syntax": "HATCHPICK X,Y [GAP A]"
      },
      {
        "cmd": "CENTERLINE",
        "title": {
          "pl": "Linia osiowa",
          "en": "Centre line",
          "de": "Mittellinie"
        },
        "example": "CENTERLINE 0,0 100,0",
        "topic": "sections",
        "syntax": "CENTERLINE X1,Y1 X2,Y2"
      },
      {
        "cmd": "HIDDENLINE",
        "title": {
          "pl": "Linia niewidoczna",
          "en": "Hidden line",
          "de": "Verdeckte Linie"
        },
        "example": "HIDDENLINE 0,10 100,10",
        "topic": "sections",
        "syntax": "HIDDENLINE X1,Y1 X2,Y2"
      },
      {
        "cmd": "SHEET",
        "title": {
          "pl": "Arkusz",
          "en": "Sheet",
          "de": "Blatt"
        },
        "example": "SHEET",
        "topic": "sheet",
        "syntax": "SHEET"
      },
      {
        "cmd": "SHEETSVG",
        "title": {
          "pl": "Eksport arkusza",
          "en": "Export sheet",
          "de": "Blatt exportieren"
        },
        "example": "SHEETSVG",
        "topic": "sheet",
        "syntax": "SHEETSVG"
      },
      {
        "cmd": "PART",
        "title": {
          "pl": "Biblioteka części",
          "en": "Parts library",
          "de": "Teilebibliothek"
        },
        "example": "PART",
        "topic": "parts",
        "syntax": "PART [TYPE X,Y PARAMETERS…]"
      },
      {
        "cmd": "PARTS",
        "title": {
          "pl": "Lista części",
          "en": "Parts list",
          "de": "Teileliste"
        },
        "example": "PARTS",
        "topic": "parts",
        "syntax": "PARTS"
      },
      {
        "cmd": "DXFIMPORT",
        "title": {
          "pl": "Import DXF",
          "en": "DXF import",
          "de": "DXF-Import"
        },
        "example": "DXFIMPORT",
        "topic": "dxf",
        "syntax": "DXFIMPORT"
      },
      {
        "cmd": "MODEL3D",
        "title": {
          "pl": "Pracownia 3D",
          "en": "3D lab",
          "de": "3D-Labor"
        },
        "example": "MODEL3D",
        "topic": "model",
        "syntax": "MODEL3D"
      },
      {
        "cmd": "SOLID",
        "title": {
          "pl": "Bryła",
          "en": "Solid",
          "de": "Körper"
        },
        "example": "SOLID BOX 60 40 30",
        "topic": "model",
        "syntax": "SOLID BOX|CYLINDER|CONE|SPHERE|TUBE|SHAFT|PISTON PARAMETERS…"
      },
      {
        "cmd": "EXTRUDE",
        "title": {
          "pl": "Wyciągnięcie",
          "en": "Extrude",
          "de": "Extrusion"
        },
        "example": "EXTRUDE 25",
        "topic": "model",
        "syntax": "EXTRUDE HEIGHT"
      },
      {
        "cmd": "REVOLVE",
        "title": {
          "pl": "Bryła obrotowa",
          "en": "Revolve",
          "de": "Rotationskörper"
        },
        "example": "REVOLVE 0,0 20,0 20,30 0,30",
        "topic": "model",
        "syntax": "REVOLVE R1,Z1 R2,Z2 R3,Z3 …"
      },
      {
        "cmd": "ELEC",
        "title": {
          "pl": "Laboratorium elektryczne",
          "en": "Electrical lab",
          "de": "Elektrolabor"
        },
        "example": "ELEC",
        "topic": "electrical",
        "syntax": "ELEC"
      },
      {
        "cmd": "ESYM",
        "title": {
          "pl": "Symbol elektryczny",
          "en": "Electrical symbol",
          "de": "Elektrosymbol"
        },
        "example": "ESYM BATTERY 0,0 1",
        "topic": "electrical",
        "syntax": "ESYM TYPE X,Y [SCALE]"
      },
      {
        "cmd": "ESYMS",
        "title": {
          "pl": "Lista symboli",
          "en": "Symbol list",
          "de": "Symbolliste"
        },
        "example": "ESYMS",
        "topic": "electrical",
        "syntax": "ESYMS"
      }
    ]
  };
  if (typeof module === 'object' && module.exports) module.exports = data;
  else root.CadHelpData = data;
})(globalThis);
