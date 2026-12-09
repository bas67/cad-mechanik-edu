# CAD Mechanik EDU 2.7.0 — Podręcznik użytkownika

## Pierwsze kroki

CAD Mechanik EDU to edytor dydaktyczny 2D, 3D i obwodów DC. Wybierz narzędzie z lewego panelu albo wpisz polecenie. Model używa milimetrów. Zapisz projekt JSON przed zmianą zadania. Konto nie jest wymagane do pracy lokalnej.

```text
LINE 0,0 100,0
CIRCLE 50,25 10
```

## Współrzędne i precyzja

X,Y to punkt absolutny; @dX,dY to punkt względem ostatniego poprawnego punktu. @długość<kąt oznacza współrzędne biegunowe względne. Kąty dodatnie biegną przeciwnie do ruchu wskazówek zegara. SNAP przyciąga do siatki, OSNAP do punktów geometrii, ORTHO ogranicza kierunek. POINT podaje dokładny punkt aktywnemu narzędziu.

```text
LINE 10,10 @60,0
PLINE 0,0 @40<0 @20<90 CLOSE
```

## Zaznaczanie, widok i skróty

Kliknij obiekt; Shift dodaje do zaznaczenia. Właściwości pokazują ID. Kółko myszy zmienia powiększenie, środkowy przycisk lub Dłoń przesuwa widok. FIT dopasowuje rysunek. Skróty poza polami tekstowymi: L linia, C okrąg, R prostokąt, V wybór, H dłoń, Ctrl+Z cofnij, Ctrl+Y ponów, Esc anuluj, F1 pomoc.

```text
SELECT ALL
SELECT NONE
FIT
```

## Rysowanie konturów 2D

Linia wymaga dwóch punktów, prostokąt dwóch narożników, okrąg środka i promienia, łuk środka, promienia oraz kątów. Polilinia to zestaw odcinków; CLOSE zamyka kontur. Wielokąt foremny podaje się przez środek, promień do wierzchołka i liczbę boków.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
ARC 0,0 20 0 90
POLYGON 0,0 20 6
```

## Edycja geometrii i szyki

Zaznacz obiekty przed MOVE, COPY, ROTATE, SCALE, OFFSET, MIRROR lub ARRAY. TRIM i EXTEND dotyczą dwóch linii; START/END wybiera zmieniany koniec pierwszej. FILLET i CHAMFER wymagają dwóch odcinków ze wspólnym końcem. Szyk zawiera oryginał. UNDO cofa ostatnią operację. EXPLODE rozbija wyłącznie zaznaczone prostokąty.

```text
CIRCLE 35,0 4
SELECT 1
ARRAY POLAR 0,0 6 360
```

## Wymiarowanie, tolerancje i pasowania

DIMH i DIMV mierzą odpowiednio poziom i pion; DIMALIGNED rzeczywistą długość. DIMD i DIMR używają ID okręgu lub łuku. DIMANGLE mierzy mniejszy kąt. DIMTOL ustawia odchyłki zaznaczonego wymiaru, DIMFIT symbol pasowania. Wymiary są skojarzone: wymiar postawiony w punktach charakterystycznych obiektu (koniec, środek, centrum) podąża za obiektem przy przesuwaniu, edycji uchwytami i zmianie promienia; po usunięciu obiektu wymiar zostaje, ale traci skojarzenie (🔗 we WŁAŚCIWOŚCIACH). Odchyłki normowe wymagają zewnętrznych tabel. DIMHOLE i DIMTHREAD opisują istniejące okręgi lub łuki. DIMSTYLE ustawia precyzję, wysokość tekstu, strzałkę i odstęp; DIMAPPLY stosuje styl do zaznaczonych wymiarów.

```text
DIMH 0,0 100,0 0,-12
DIMANGLE 0,0 40,0 30,30 20
```

## Rzuty, przekroje i kreskowanie

Metoda pierwszego kąta: widok z góry poniżej, z prawej po lewej. Metoda trzeciego kąta: odwrotnie. VIEWS generuje rzuty BOX/TUBE. SECTION FULL/HALF generuje przekrój tulei; HATCH tworzy kreskowanie wielokąta. HATCHSEL używa zaznaczonych zamkniętych prostokątów lub okręgów, z otworami według reguły parzystości. HATCHPICK (narzędzie ▨ Kreskuj obszar) kreskuje obszar po kliknięciu wewnątrz konturu z prostokątów, okręgów lub połączonych linii i łuków, omijając wyspy.

```text
VIEWS BOX FIRST 0,0 60 40 30 20
SECTION FULL 0,0 80 50 30 3
```

## Biblioteka części mechanicznych

PART otwiera bibliotekę 13 generatorów, PARTS wypisuje parametry. Wymiary są w mm. Wstawione elementy stają się zwykłymi obiektami 2D; nie zachowują parametrów. Modele kół zębatych i gwintów są uproszczone, nie nadają się do produkcji.

```text
PART DISC 0,0 240 60 100 12 4
PART GEAR 0,0 2 20 16
```

## Arkusze, skala i wydruk

SHEET otwiera ustawienia A4–A0, orientacji, skali i tabliczki. SHEETSVG eksportuje arkusz SVG. Przy wydruku wybierz właściwy papier, 100% / rzeczywisty rozmiar i wyłącz nagłówki, stopki i dopasowanie do strony. Zapis PDF zależy od systemowego dialogu drukowania. Sprawdź wymiar kontrolny linijką.

```text
SHEET
SHEETSVG
```

## Import i eksport DXF

DXFIMPORT: wybierz tekstowy plik DXF, jednostkę, skalę i tryb dodania lub zastąpienia. Sprawdź podgląd i raport. Import obsługuje LINE, CIRCLE, ARC oraz polilinie 2D z bulge. Teksty, bloki, wymiary, bryły i DWG nie są importowane. DXF/SVG służą wymianie; JSON zachowuje projekt.

```text
DXFIMPORT
```

## Modelowanie 3D

MODEL3D otwiera osobną scenę. SOLID generuje bryły; EXTRUDE wyciąga pojedynczy zaznaczony prostokąt, okrąg lub zamknięty kontur odcinkowy. REVOLVE obraca profil R,Z o 360°. Parametry można zmieniać w pracowni. Eksport STL/OBJ opisuje siatkę trójkątów. Brak operacji boolowskich i importu STEP.

```text
SOLID BOX 60 40 30
SOLID TUBE 80 50 120
REVOLVE 0,0 20,0 20,30 0,30
```

## Elektrotechnika i diagnostyka 12 V

ELEC otwiera laboratorium DC. Elementy o wspólnych etykietach węzłów są połączone; 0 oznacza masę. Ustaw parametry i usterki, odczytaj napięcie oraz prąd. ESYM wstawia symbol graficzny, nie element symulowanego obwodu. Model rezystancyjny jest dydaktyczny, nie służy do projektowania instalacji samochodu.

```text
ELEC
ESYM BATTERY 0,0 1
```

## Zapisywanie i kopie projektów

Rysunki 2D, sceny 3D i obwody mają osobne formaty JSON. Zapisuj każdy w odpowiednim edytorze. Automatyczny zapis lokalny nie zastępuje kopii plikowej. Przed aktualizacją zrób kopię projektów oraz kolejki synchronizacji. Nie usuwaj danych przeglądarki bez eksportu.

## CAD Cloud i synchronizacja

W portalu chmury wygeneruj token urządzenia, następnie połącz konto w CAD Cloud Sync. Utwórz punkt zapisu; kolejka ponawia wysyłkę po odzyskaniu połączenia. Konflikt zachowuje lokalne dane: pobierz aktualną wersję lub zapisz odrębną kopię. Nie udostępniaj tokenu. Token Web wymaga ponownej autoryzacji po restarcie.

## Konta, klasy i Akademia CAD

Bez konta dostępne są 44 misje i lokalne postępy. Administrator tworzy konta nauczycieli. Nauczyciel tworzy klasę, przekazuje kod i przydziela zadania; uczeń oddaje projekt JSON. Lokalny wynik automatyczny nie zastępuje oceny nauczyciela. Portal szkolny wymaga serwera PHP/SQLite i internetu.

## Egzaminy i certyfikaty

Trening lokalny jest dostępny offline. Egzamin szkolny korzysta z limitu czasu serwera i wymaga oddania odpowiedzi oraz pliku projektu przed terminem. Nauczyciel wystawia certyfikat po zaliczeniu. Certyfikat jest edukacyjny, nie państwowym dokumentem kwalifikacji.

## Zespoły i recenzje

Nauczyciel tworzy zespół w klasie i nadaje role. Projektant pobiera JSON, edytuje go i wgrywa nową wersję z numerem podstawy. Recenzent komentuje, nauczyciel akceptuje konkretną wersję. Konflikt wymaga ręcznego wprowadzenia zmian. Brak jednoczesnej edycji i automatycznego scalania.

## Aktualizacje i konfiguracja

Electron sprawdza podpisany manifest Stable/Beta i SHA-256 pakietu. Wydawca musi skonfigurować własny klucz publiczny. Wykonaj kopię, zamknij CAD i ręcznie uruchom zweryfikowany instalator. Web aktualizuje administrator serwera. Nie instaluj pakietu z nieznanego źródła.

## Rozwiązywanie problemów

Nie widać rysunku? Użyj FIT i sprawdź widoczność warstw. Polecenie nie działa? Sprawdź składnię, ID i zaznaczenie. Import DXF niepełny? Przeczytaj raport i sprawdź jednostkę. Brak dostępu do portalu? Sprawdź HTTPS, PHP/PDO SQLite oraz konfigurację hostingu. Nie czyść pamięci lokalnej bez kopii projektów.

## Samouczek: płytka montażowa

Ćwiczenie na pustym rysunku: utwórz płytkę 100 × 60 mm z dwoma otworami Ø10. Przechodź przez kroki, wykonując polecenia w konsoli. Kroki w pomocy są samodzielną checklistą, nie oceną geometrii.

1. Zapisz poprzedni projekt i utwórz pusty rysunek.
2. Wykonaj RECT 0,0 100,60.
3. Dodaj otwory: CIRCLE 15,30 5 i CIRCLE 85,30 5.
4. Dodaj wymiar DIMH 0,0 100,0 0,-12; dopasuj widok FIT.
5. Zapisz JSON i sprawdź kontur i średnice.

```text
RECT 0,0 100,60
CIRCLE 15,30 5
CIRCLE 85,30 5
DIMH 0,0 100,0 0,-12
```

## Samouczek: tarcza i szyk otworów

Na pustym rysunku wykonaj tarczę Ø240, otwór Ø60 i sześć otworów Ø8 na okręgu podziałowym Ø100. Numery ID zakładają pusty projekt z numeracją od 1; sprawdź je we właściwościach.

1. Utwórz pusty rysunek.
2. Narysuj dwa okręgi współśrodkowe.
3. Narysuj jeden otwór montażowy.
4. Zaznacz otwór i wykonaj ARRAY POLAR.
5. Sprawdź sześć otworów co 60° i zapisz JSON.

```text
CIRCLE 0,0 120
CIRCLE 0,0 30
CIRCLE 50,0 4
SELECT 3
ARRAY POLAR 0,0 6 360
```

## Samouczek: tuleja 3D

W pracowni 3D utwórz tuleję Ø80/Ø50, długość 120 mm. Grubość ścianki wynosi 15 mm. Objętość idealna około 367,57 cm³; siatka daje wartość przybliżoną. Eksportuj JSON oraz STL.

1. Zapisz poprzednią scenę 3D.
2. W konsoli 2D wykonaj SOLID TUBE 80 50 120.
3. Obróć bryłę i sprawdź otwór przelotowy.
4. Odczytaj objętość i zapisz model JSON.
5. Wyeksportuj STL; nie traktuj modelu jako części produkcyjnej.

```text
SOLID TUBE 80 50 120
```

## Samouczek: obwód równoległy

W laboratorium ELEC połącz źródło 12 V i dwa rezystory 6 Ω równolegle. Idealnie każdy pobiera 2 A, razem 4 A. Model uwzględnia wybrane rezystancje wewnętrzne, więc odczyt może się różnić. Wprowadź przerwę i porównaj wyniki.

1. Otwórz ELEC i zapisz wcześniejszy schemat.
2. Dodaj źródło między węzłami +12 i 0.
3. Dodaj dwa rezystory 6 Ω pomiędzy tymi samymi węzłami.
4. Odczytaj napięcia i prądy.
5. Zasymuluj przerwę jednej gałęzi, porównaj i zapisz JSON.

```text
ELEC
```

## Poradnik nauczyciela i scenariusze lekcji

Lekcja 45 min: 5 min wprowadzenia, 10 min demonstracji, 25 min pracy ucznia, 5 min podsumowania. 1. Płytka 2D: kontur, otwory, wymiary; 2. Tuleja 3D: parametry i objętość; 3. Obwód 12 V: połączenie równoległe i diagnostyka. Ocena przykładowa: geometria 50%, poprawność wymiarów lub pomiarów 30%, zapis i wyjaśnienie 20%. Dostosuj kryteria do klasy. Materiały nie zastępują programu nauczania ani norm.

## Informacje o wersji i ograniczenia

2.7: centrum pomocy, wyszukiwanie, kontekst F1 i samouczki. 2.6: zespoły; 2.5: języki; 2.4: egzaminy; 2.3: aktualizacje; 2.2: synchronizacja; 2.1: chmura; 2.0: edukacja; 1.9: 3D. Projekt edukacyjny, bez gwarancji zgodności produkcyjnej. Starsze komunikaty i portal zespołów mogą pozostawać po polsku.

## CAD commands

### LINE — Linia

`LINE X1,Y1 X2,Y2`

`LINE 0,0 100,0`

### RECT — Prostokąt

`RECT X1,Y1 X2,Y2`

`RECT 0,0 100,60`

### CIRCLE — Okrąg

`CIRCLE X,Y R`

`CIRCLE 50,30 5`

### ARC — Łuk

`ARC X,Y R A1 A2`

`ARC 0,0 20 0 90`

### PLINE — Polilinia

`PLINE X1,Y1 X2,Y2 … [CLOSE]`

`PLINE 0,0 40,0 40,20 CLOSE`

### POLYGON — Wielokąt

`POLYGON X,Y R N [A]`

`POLYGON 0,0 20 6`

### DIM — Wymiar liniowy

`DIM X1,Y1 X2,Y2 OFFSET`

`DIM 0,0 100,0 15`

### DIMALIGNED — Wymiar równoległy

`DIMALIGNED X1,Y1 X2,Y2 X3,Y3`

`DIMALIGNED 0,0 30,40 0,15`

### DIMH — Wymiar poziomy

`DIMH X1,Y1 X2,Y2 X3,Y3`

`DIMH 0,0 100,0 0,-12`

### DIMV — Wymiar pionowy

`DIMV X1,Y1 X2,Y2 X3,Y3`

`DIMV 100,0 100,60 115,0`

### DIMR — Promień

`DIMR ID A [L]`

`DIMR 1 45 12`

### DIMD — Średnica

`DIMD ID A [L]`

`DIMD 1 30 12`

### DIMANGLE — Kąt

`DIMANGLE X0,Y0 X1,Y1 X2,Y2 R`

`DIMANGLE 0,0 40,0 30,30 20`

### ROUGH — Znak chropowatości powierzchni

`ROUGH X,Y VALUE [A] [M|N|B]`

`ROUGH 30,50 Ra 3.2 0 M`

### GDT — Ramka tolerancji geometrycznej

`GDT X,Y SYMBOL VALUE [DATUMS]`

`GDT 75,58 PROSTOP 0.05 A`

### DATUM — Znak bazy

`DATUM X,Y LETTER [A]`

`DATUM 50,0 A -90`

### DIMCONT — Wymiarowanie łańcuchowe

`DIMCONT X,Y [X,Y …]`

`DIMCONT 50,0 90,0`

### DIMBASE — Wymiarowanie od bazy

`DIMBASE X,Y [X,Y …]`

`DIMBASE 50,0 90,0`

### DIMHOLE — Oznaczenie otworów

`DIMHOLE ID A N [L]`

`DIMHOLE 1 45 4 15`

### DIMTHREAD — Gwint

`DIMTHREAD ID A PITCH [L]`

`DIMTHREAD 1 45 1.5 15`

### DIMTOL — Tolerancja

`DIMTOL UPPER LOWER | DIMTOL OFF`

`DIMTOL 0.025 0`

### DIMFIT — Pasowanie

`DIMFIT SYMBOL | DIMFIT OFF`

`DIMFIT H7`

### DIMSTYLE — Styl wymiarów

`DIMSTYLE PRECISION HEIGHT ARROW GAP`

`DIMSTYLE 2 3 2.5 1`

### DIMAPPLY — Zastosuj styl

`DIMAPPLY`

`DIMAPPLY`

### MOVE — Przesuń

`MOVE dX,dY`

`MOVE 20,10`

### COPY — Kopiuj

`COPY dX,dY`

`COPY 20,10`

### ROTATE — Obróć

`ROTATE A [X,Y]`

`ROTATE 45 0,0`

### SCALE — Skaluj

`SCALE FACTOR [X,Y]`

`SCALE 2 0,0`

### OFFSET — Odsuń

`OFFSET DISTANCE`

`OFFSET 5`

### MIRROR — Odbij

`MIRROR X1,Y1 X2,Y2`

`MIRROR 0,0 0,100`

### FILLET — Zaokrąglij

`FILLET ID1 ID2 R`

`FILLET 1 2 5`

### CHAMFER — Fazuj

`CHAMFER ID1 ID2 DISTANCE`

`CHAMFER 1 2 5`

### EXPLODE — Rozbij

`EXPLODE`

`EXPLODE`

### TRIM — Przytnij

`TRIM ID1 ID2 [START|END]`

`TRIM 1 2 START`

### EXTEND — Przedłuż

`EXTEND ID1 ID2 [START|END]`

`EXTEND 1 2 END`

### ARRAY — Szyk

`ARRAY RECT COLS ROWS dX dY | ARRAY POLAR X,Y N A`

`ARRAY POLAR 0,0 6 360`

### DIST — Pomiar

`DIST X1,Y1 X2,Y2`

`DIST 0,0 30,40`

### AREA — Pole, obwód i środek ciężkości

`AREA X,Y`

`AREA 50,30`

### POINT — Punkt

`POINT X,Y`

`POINT @20<45`

### SELECT — Wybierz

`SELECT ID [ID …] | SELECT ALL | SELECT NONE`

`SELECT 1 2`

### LAYLOCK — Zablokuj warstwę

`LAYLOCK NAME`

`LAYLOCK Kontur`

### LAYUNLOCK — Odblokuj warstwę

`LAYUNLOCK NAME`

`LAYUNLOCK Kontur`

### DELETE — Usuń

`DELETE`

`DELETE`

### UNDO — Cofnij

`UNDO`

`UNDO`

### REDO — Ponów

`REDO`

`REDO`

### FIT — Dopasuj widok

`FIT`

`FIT`

### HELP — Pomoc

`HELP`

`HELP`

### VIEWS — Rzuty

`VIEWS BOX|TUBE FIRST|THIRD X,Y W H D GAP`

`VIEWS BOX FIRST 0,0 60 40 30 20`

### SECTION — Przekrój

`SECTION FULL|HALF X,Y L OD ID GAP`

`SECTION FULL 0,0 80 50 30 3`

### HATCH — Kreskowanie

`HATCH GAP A X1,Y1 X2,Y2 X3,Y3 …`

`HATCH 3 45 0,0 60,0 60,40 0,40`

### HATCHSEL — Kreskowanie wyboru

`HATCHSEL GAP A`

`HATCHSEL 3 45`

### HATCHPICK — Kreskowanie obszaru kliknięciem

`HATCHPICK X,Y [GAP A]`

`HATCHPICK 30,20 3 45`

### CENTERLINE — Linia osiowa

`CENTERLINE X1,Y1 X2,Y2`

`CENTERLINE 0,0 100,0`

### HIDDENLINE — Linia niewidoczna

`HIDDENLINE X1,Y1 X2,Y2`

`HIDDENLINE 0,10 100,10`

### SHEET — Arkusz

`SHEET`

`SHEET`

### SHEETSVG — Eksport arkusza

`SHEETSVG`

`SHEETSVG`

### PART — Biblioteka części

`PART [TYPE X,Y PARAMETERS…]`

`PART`

### PARTS — Lista części

`PARTS`

`PARTS`

### DXFIMPORT — Import DXF

`DXFIMPORT`

`DXFIMPORT`

### MODEL3D — Pracownia 3D

`MODEL3D`

`MODEL3D`

### SOLID — Bryła

`SOLID BOX|CYLINDER|CONE|SPHERE|TUBE|SHAFT|PISTON PARAMETERS…`

`SOLID BOX 60 40 30`

### EXTRUDE — Wyciągnięcie

`EXTRUDE HEIGHT`

`EXTRUDE 25`

### REVOLVE — Bryła obrotowa

`REVOLVE R1,Z1 R2,Z2 R3,Z3 …`

`REVOLVE 0,0 20,0 20,30 0,30`

### ELEC — Laboratorium elektryczne

`ELEC`

`ELEC`

### ESYM — Symbol elektryczny

`ESYM TYPE X,Y [SCALE]`

`ESYM BATTERY 0,0 1`

### ESYMS — Lista symboli

`ESYMS`

`ESYMS`

