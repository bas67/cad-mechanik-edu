# CAD Mechanik EDU — CHANGELOG

## 2.13.0 — Chropowatość, tolerancje geometryczne, znak bazy, podkład do zadania
- Chropowatość powierzchni: narzędzie „√ Chropowatość” (sekcja WYMIAROWANIE) i polecenie ROUGH X,Y wartość [kąt] [M|N|B]. Znak wg PN-EN ISO 1302: M – z usuwaniem materiału, N – bez usuwania materiału, B – podstawowy. Liczba bez oznaczenia jest traktowana jako Ra (np. 3.2 → Ra 3.2), można też wpisać Rz 6.3. Znak obraca się do krawędzi, a tekst pozostaje czytelny od dołu lub z prawej strony rysunku.
- Tolerancje geometryczne: narzędzie „⌖ Ramka tolerancji” i polecenie GDT X,Y symbol wartość [bazy]. Dostępne symbole: prostoliniowość, płaskość, okrągłość, walcowość, równoległość, prostopadłość, nachylenie, pozycja, współosiowość, symetria i bicie. Nazwy można podać po polsku (PROST, PLASK, OKR…), po angielsku albo znakiem Unicode. Wartość może mieć Ø, a ramka do trzech baz (np. A B C albo A-B).
- Znak bazy: narzędzie „▲ Znak bazy” i polecenie DATUM X,Y litera [kąt]. Trójkąt stoi na powierzchni, ramka z literą jest zawsze pozioma.
- Symbole składają się ze zwykłych linii, okręgów i tekstów. Wstawiony symbol jest zaznaczony w całości i można go przesunąć, a Cofnij usuwa go jednym krokiem. Wyglądają tak samo na ekranie, w PDF, SVG, DXF i w podglądzie w portalu. Parametry narzędzi program zapamiętuje do kolejnego wstawienia.
- Portal: podkład do zadania. Nauczyciel dołącza do zadania projekt z edytora (np. obrys części na zablokowanej warstwie), z podglądem i możliwością zastąpienia lub usunięcia. Uczeń otwiera go przyciskiem „Otwórz w edytorze”: edytor Web pobiera plik w tej samej sesji i pyta przed zastąpieniem bieżącego rysunku, który można przywrócić przyciskiem Cofnij. Dla programu desktop jest „Pobierz plik”. Nowa tabela assignment_templates dodaje się w bazie automatycznie.
- Pomoc F1, podręczniki i tłumaczenia (PL/EN/DE) uzupełnione; nowe testy symboli i otwierania podkładu.

## 2.12.0 — Pole i obwód, wymiarowanie łańcuchowe i od bazy, blokowanie warstw, prace w ZIP
- Pole i obwód: narzędzie „⬚ Pole i obwód” i polecenie AREA X,Y. Po kliknięciu wewnątrz zamkniętego konturu program podaje pole bez otworów, obwód konturu, liczbę i obwód otworów oraz środek ciężkości. Łuki i okręgi są liczone dokładnie (bez przybliżania wielokątem). Mierzony obszar jest podświetlony, a środek ciężkości zaznaczony.
- Wymiarowanie łańcuchowe i od bazy: DIMCONT (DCO) i DIMBASE (DBA) oraz narzędzia „⇥ Wymiar łańcuchowy” i „⇤ Wymiar od bazy” z podglądem przy kursorze. Łańcuch zaczyna się w drugim punkcie poprzedniego wymiaru. Baza to pierwszy punkt poprzedniego wymiaru, a kolejne linie wymiarowe układają się piętrowo. Wymiarem wyjściowym jest ostatni wymiar liniowy albo zaznaczony.
- Blokowanie warstw: kłódka przy warstwie oraz polecenia LAYLOCK i LAYUNLOCK. Obiekty zablokowanej warstwy są widoczne i przyciągają kursor, ale nie da się ich zaznaczyć, przesunąć ani usunąć, a na zablokowanej warstwie nie można rysować. Przydaje się do „podkładu” od nauczyciela. W pliku projektu pojawia się opcjonalne pole locked warstwy; wersja formatu się nie zmienia.
- Portal: przy zadaniu nauczyciel ma link „Pobierz wszystkie prace (ZIP)”. Archiwum zawiera projekty uczniów (prace/*.json), podglądy SVG (podglad/*.svg) i lista.csv z datami oddania, wynikami i ocenami. ZIP powstaje bez rozszerzenia ZipArchive, więc działa także na hostingach, które go nie mają.
- Pomoc F1, podręczniki i tłumaczenia (PL/EN/DE) uzupełnione; poprawione tytuły EN/DE tematu „Zaznaczanie, widok i skróty”. Nowe testy: tests/zip.test.php oraz testy pola, wymiarowania łańcuchowego i blokowania warstw.

## 2.11.0 — Kreskowanie kliknięciem, wymiary skojarzone, podgląd prac w portalu
- Kreskowanie obszaru kliknięciem: narzędzie „▨ Kreskuj obszar” i polecenie HATCHPICK X,Y [odstęp kąt] – wystarczy kliknąć wewnątrz zamkniętego konturu. Kontur może być prostokątem, okręgiem albo dowolnym połączeniem linii i łuków (np. polilinia, rowek); wewnętrzne kontury (otwory) są automatycznie pomijane jako wyspy. Odstęp i kąt kreskowania ustawia się w USTAWIENIACH.
- Wymiary skojarzone: wymiar postawiony w punktach charakterystycznych obiektu (koniec, środek, centrum) zapamiętuje je i podąża za obiektem przy przesuwaniu, obracaniu, edycji uchwytami i zmianie promienia (wymiary liniowe, równoległe, R, Ø, kątowe, otwory i gwinty). Usunięcie obiektu zostawia wymiar, ale bez skojarzenia. We WŁAŚCIWOŚCIACH wymiar pokazuje „🔗 skojarzony z #ID”.
- Plik projektu: opcjonalne pole assoc w wymiarach (sprawdzane przy wczytywaniu); bez zmiany wersji formatu – starsze wersje programu odczytają rysunek.
- Usuwanie obiektów przechodzi przez ten sam mechanizm zatwierdzania zmian co inne operacje (cofanie działa jak dotąd).
- Portal: nauczyciel widzi przy każdej oddanej pracy miniaturę rysunku (podgląd SVG generowany na serwerze z kolorami i widocznością warstw), uczeń – przy swoim zadaniu; kliknięcie otwiera podgląd w pełnym rozmiarze. Podgląd ma tę samą kontrolę dostępu co pobranie projektu i nie zawiera aktywnej treści.
- Pomoc F1, podręczniki i tłumaczenia (PL/EN/DE) uzupełnione; nowe testy tests/preview.test.php.

## 2.10.0 — Schowek i menu pod prawym przyciskiem
- Schowek: Ctrl+C kopiuje zaznaczone obiekty, Ctrl+X wycina, Ctrl+V wkleja z podglądem przy kursorze (kliknięcie = miejsce wstawienia, punkt bazowy to lewy dolny róg kopii), Ctrl+Shift+V wkleja w tym samym miejscu.
- Kopiowanie działa między rysunkami, kartami przeglądarki i oknami programu (format JSON w schowku systemowym); brakujące warstwy są odtwarzane z kolorem i nazwą.
- Ctrl+A zaznacza wszystkie widoczne obiekty; nowe narzędzie „Wklej” w sekcji MODYFIKUJ.
- Menu pod prawym przyciskiem myszy na rysunku: kopiuj, wytnij, wklej, wklej w miejscu, przesuń, kopiuj przez punkty, obróć, lustro, usuń, edytuj tekst, zaznacz wszystko, odznacz, dopasuj widok; przy polilinii – zakończ i zamknij kontur; obsługa klawiaturą (strzałki, Enter, Esc).
- Desktop: menu Edycja – Wytnij / Kopiuj / Wklej działają na obiektach rysunku, nowe pozycje „Wklej w tym samym miejscu” i „Zaznacz wszystkie obiekty”.

## 2.9.2 — Konta w portalu: blokada logowania, usuwanie kont, import uczniów
- Blokada logowania liczona dla loginu (8 nieudanych prób / 15 min), a nie dla całej sieci szkoły; osobny wysoki limit dla adresu IP (300 nieudanych prób / 15 min) chroni przed masowym zgadywaniem. Udane logowanie zeruje licznik loginu.
- Rejestracja z kodem klasy ma własny limit nieudanych prób z jednej sieci.
- Nauczyciel: „Dodaj uczniów z listy” – wklejona lista „Imię Nazwisko” (opcjonalnie „;login”) tworzy konta w klasie z unikalnymi loginami i jednorazowymi hasłami; kartki z danymi logowania do wydruku pokazują się tylko raz (hasła nie są zapisywane jawnie).
- Nauczyciel: przycisk „Nowe hasło” przy uczniu swojej klasy – nowe jednorazowe hasło na kartce i odblokowanie loginu.
- Administrator: „Usuń konto i dane (RODO)” z potwierdzeniem loginem – usuwa konto ucznia lub nauczyciela bez klas wraz z pracami, wynikami, egzaminami, chmurą, tokenami i aktywnością w zespołach; autor wersji w projektach zespołowych jest anonimizowany, aby zachować spójność historii.
- Nowe testy tests/accounts.test.php.

## 2.9.1 — Automatyczne połączenie edytora z kontem portalu
- Edytor Web otwarty na tym samym serwerze co portal sam łączy się z CAD Cloud kontem zalogowanym w portalu – bez kopiowania tokenu; połączenie wraca po odświeżeniu strony, dopóki trwa sesja portalu.
- Serwer wydaje edytorowi krótki token (12 h, jeden na sesję, opis „Edytor – sesja portalu”) tylko na żądanie POST z nagłówkiem X-CAD-Session z tej samej domeny; wylogowanie z portalu unieważnia ten token.
- Znaczek Cloud w edytorze pokazuje imię i nazwisko połączonego konta.
- Portal: tymczasowy tryb dla hostingu z open_basedir ograniczonym do katalogu strony – katalog danych w webroot tylko po jawnym CAD_EDU_DATA_IN_WEBROOT=1, z nazwą zaczynającą się od „_” (min. 8 znaków); portal sam zakłada w nim .htaccess blokujący dostęp i pokazuje administratorowi ostrzeżenie.
- .htaccess blokuje także pliki SQLite -wal, -shm i -journal.

## 2.9.0 — Zaznaczanie ramką, wpisywanie wartości, misje nauczyciela w portalu
- Zaznaczanie ramką w narzędziu Wybierz: przeciągnięcie w prawo (niebieska ramka) zaznacza obiekty leżące w całości w ramce, w lewo (zielona, przerywana) także obiekty przecinane; Shift dodaje do zaznaczenia, kliknięcie w puste miejsce czyści zaznaczenie.
- Wpisywanie wartości w trakcie rysowania: po pierwszym punkcie wystarczy pisać – przy kursorze pojawia się pole; długość w kierunku myszy (z ORTO poziomo/pionowo), dX,dY, długość<kąt, szer.,wys. prostokąta, promień okręgu/wielokąta/łuku, kąt łuku i obrotu; działa też w Przesuń, Kopiuj i Lustro.
- Przy kursorze widać na żywo długość i kąt (lub wymiary prostokąta, promień).
- Misje nauczyciela w portalu szkolnym: „Przydziel misję nauczyciela” wgrywa plik .cad-mission.json do klasy; uczeń pobiera plik misji przy zadaniu; każda oddana praca jest sprawdzana automatycznie na serwerze (wynik % i lista błędów u ucznia i nauczyciela; deklarowany wynik ucznia nie jest używany).
- Serwerowe sprawdzanie (web/missions-lib.php) daje identyczne wyniki jak edytor – test porównawczy na losowych rysunkach.
- Nakładka błędów w edytorze: po sprawdzeniu misji nauczyciela brakujące elementy wzoru są rysowane czerwoną przerywaną linią z opisem, zbędne obiekty na pomarańczowo; przycisk ukrywa/pokazuje podpowiedzi.
- Baza SQLite: dwie nowe tabele (assignment_missions, submission_checks) tworzone automatycznie; istniejące dane bez zmian.
- Pomoc F1: nowy temat „Wpisywanie wartości w trakcie rysowania”, opis zaznaczania ramką i misji w portalu; tłumaczenia EN/DE.

## 2.8.0 — Teksty, edycja myszą i misje nauczyciela
- Tekst na rysunku: narzędzie Tekst (T), polecenia TEXT X,Y wysokość [<kąt] treść, TEXTEDIT ID treść, TEXTH wysokość; dwuklik na tekście otwiera edycję; domyślna wysokość w USTAWIENIACH.
- Teksty działają z MOVE, COPY, ROTATE, SCALE, MIRROR i szykami, trafiają do SVG, DXF (polskie znaki jako \U+XXXX, Ø/°/± jako %%c/%%d/%%p) i do arkusza.
- Import DXF czyta TEXT i MTEXT (formatowanie MTEXT usuwane, znaki specjalne zamieniane), podgląd importu pokazuje napisy.
- Edycja uchwytami: zaznaczony obiekt ma niebieskie uchwyty; przeciąganie zmienia końce linii, narożniki prostokąta, promień okręgu, końce łuku, położenie wymiaru i tekstu; uchwyt środka przesuwa obiekt; działa przyciąganie do innych obiektów.
- Nowe narzędzia w sekcji MODYFIKUJ: Przesuń (W), Kopiuj (K, wiele kopii do Esc), Obróć (O, środek + odniesienie + kierunek, z Orto co 15°), Lustro – wszystkie z podglądem na żywo.
- Misje nauczyciela (AKADEMIA CAD → Misje nauczyciela…): kryteria tworzone z rysunku wzorcowego (linie, prostokąty, okręgi, łuki, teksty, wymiary), tolerancja, tryb „bez zbędnych obiektów”, test na wzorze, zapis pliku .cad-mission.json, wczytywanie plików, do 20 misji w programie.
- Sprawdzanie misji nauczyciela podaje szczegóły błędów (np. „najbliżej: Ø20 w (15, 30)”, brakujące wymiary, zbędne obiekty) i uznaje prostokąt narysowany czterema liniami.
- Format projektu w wersji 4 tylko dla rysunków z tekstem (starsze projekty bez zmian); portal, CAD Cloud, zespoły i aplikacja desktopowa przyjmują wersję 4.
- Pomoc F1: nowe tematy „Teksty i opisy”, „Edycja myszą”, „Misje nauczyciela” i polecenia TEXT/TEXTEDIT/TEXTH; tłumaczenia EN/DE.
- Klucze localStorage i baza SQLite bez zmian; nowy klucz cad-mechanik-edu-missions-v1 na misje nauczyciela.

## 2.7.1 — Odświeżony interfejs Web i Desktop
- Pasek górny w jednym rzędzie: menu Plik / Pracownie / Szkoła i chmura / Widok, szybkie przyciski Otwórz, Zapisz, Cofnij, Ponów.
- Panel narzędzi: zwijane sekcje (stan zapamiętywany), ikony wektorowe narzędzi, widoczne skróty klawiszowe, nazwy sekcji bez numerów wersji; narzędzia wymiarowe przeniesione do sekcji WYMIAROWANIE.
- Widok: chowanie panelu narzędzi, panelu właściwości i konsoli; przycisk i skrót F „Dopasuj widok”.
- Telefon / wąskie okno: menu pod przyciskiem ☰, narzędzia w przewijanym pasku, większe płótno.
- „Nowy rysunek”: okno z przyciskami (Najpierw zapisz / Wyczyść i utwórz nowy / Anuluj) zamiast wpisywania TAK, działa także w EN/DE.
- Konsola potwierdza polecenia SELECT, MOVE, COPY, ROTATE, SCALE, TRIM, EXTEND, DIMTOL, DIMFIT, DIMAPPLY.
- Poprawna odmiana liczebników (1 obiekt, 3 obiekty, 5 obiektów); pasek stanu po angielsku i niemiecku.
- Panel Właściwości przy dużym zaznaczeniu pokazuje podsumowanie i 6 pierwszych obiektów.
- Web: Ctrl+S zapisuje projekt, Ctrl+O otwiera; komunikat o nowej wersji PWA z przyciskiem Odśwież.
- Desktop: nowe menu (Pracownie, Szkoła, Widok), skróty Ctrl+P (arkusz), Ctrl+Z/Ctrl+Y opisane w menu, powiększanie interfejsu, zapamiętywanie rozmiaru i położenia okna.
- Portal: egzamin zapamiętuje zaznaczone odpowiedzi do oddania (odświeżenie strony nie kasuje pracy) i ostrzega przed zamknięciem karty.
- Portal: role i statusy po polsku/angielsku/niemiecku (zamiast student/running/submitted), jednolity numer wersji na wszystkich stronach, aktualny opis tokenu CAD Cloud.
- Serwer: pliki .htaccess (przekazanie nagłówka Authorization dla CAD Cloud Sync na Apache/FastCGI, brak listowania katalogów, blokada skryptów w releases/), odczyt tokenu także z REDIRECT_HTTP_AUTHORIZATION.
- Instalatory Windows: wariant dla bieżącego użytkownika i dla całej pracowni (Program Files, /S, /NODESKTOP, /D=), skrypty instaluj-pracownia.cmd, odinstaluj-pracownia.cmd, instaluj-zdalnie.ps1.
- Wydanie jednym poleceniem: tools/wydanie-windows.ps1 (klucz wydawcy, budowa, podpis Authenticode, instalatory, manifest aktualizacji) i tools/wydanie-linux.sh. Instrukcja: docs/WDROZENIE-SZKOLA.md.
- Test zgodności PHP jest pomijany, gdy PHP nie jest zainstalowane (budowa na Windows).
- Open source: licencja GNU AGPL-3.0-or-later, README dla GitHuba, CODE_SIGNING_POLICY.md, PRIVACY.md, SECURITY.md, CONTRIBUTING.md; link „Kod źródłowy” w edytorze, portalu i oknie „O programie”.
- Czytelny kod źródłowy JavaScript/CSS (sformatowany, bez zmian działania).
- GitHub Actions: testy (Node + PHP), budowa Windows i Linux, podpis SignPath (program, potem instalatory), szkic wydania z SHA256SUMS. Instrukcja: docs/SIGNPATH.md.
- Metadane: nazwa „CAD Mechanik EDU” i wersja 2.7.1.0 jednakowe w programie i instalatorach; skrypty z polskimi znakami zapisane w UTF-8 z BOM (poprawne znaki w instalatorze i w Windows PowerShell 5.1).
- Tytuły okien bez starych numerów wersji (Centrum edukacyjne, CAD Cloud Sync, Centrum aktualizacji, Centrum egzaminów); polskie nazwy sekcji portalu („Portal szkolny”, „Zespoły CAD”).
- Bez zmiany formatu projektu, kluczy localStorage i bazy SQLite.

## 2.7.0 — Professional Help Center
- Pomoc kontekstowa F1, wyszukiwanie i kategorie.
- 25 tematów, 57 poleceń, 4 samouczki, 6 ilustracji oraz podręczniki PL/EN/DE.
- Pomoc offline w PWA i Electron; zachowana starsza dokumentacja.
- Bez migracji SQLite i bez zmiany formatu projektu.

# 2.6.0 — Team Collaboration Center

- Zespoły klasowe z rolami, folderami i własną biblioteką projektów.
- Wersjonowanie z kontrolą konfliktów, komentarze, recenzje i zadania.
- Raport CSV, rejestr aktywności, portal teams.php i wejście z Web/Electron.
- Dziewięć nowych tabel SQLite; zachowano poprzednie moduły.
- 120 testów Node, 29 testów SQLite i 53 sprawdzenia PHP; brak testu integracji PDO SQLite i instalatora.

# 2.5.0 — International Language Center

- PL/EN/DE: ustawienie języka z zapamiętywaniem i fallbackiem.
- 44 tłumaczenia misji, 36 pytań szkolnych i 12 treningowych, trzy zadania praktyczne.
- Skrócona pomoc F1 EN/DE, słownik CAD, lokalizacja głównych etykiet portalu i certyfikatów.
- Zachowane formaty, baza i silnik 2.4.0; brak nowej migracji.
- Lokalizacja częściowa: starsze komunikaty oraz natywne menu Electron nadal PL.

# CAD Mechanik EDU — historia zmian

## 2.4.0 — Examination & Certification Center
- 36 pytań szkolnych, 12 pytań treningowych, trzy zadania praktyczne i losowanie odpowiedzi.
- Kreator egzaminów, serwerowy limit czasu, pojedyncze podejście, ocena teorii i praktyki, raport CSV.
- Certyfikaty edukacyjne do wydruku/PDF, losowy numer i unieważnianie, publiczna weryfikacja bez danych ucznia.
- Trening offline Web/Electron, lokalna historia i jej kopia zapasowa; trzy nowe tabele SQLite.

## 2.3.0 — Desktop Update Center
- Weryfikacja manifestów RSA 3072+ / SHA-256, podpisy PKCS#1 v1.5, przypięty klucz publiczny.
- Kanały Stable i Beta, oddzielne wydania na platformy i architektury.
- Pobieranie HTTPS bez przekierowań, kontrola rozmiaru i sumy SHA-256, atomowe przeniesienie zweryfikowanego pakietu.
- Lista pobranych pakietów, ponowna weryfikacja i ręczna instalacja; automatyczny downgrade zablokowany.
- Kopia lokalnych projektów i kolejek bez tokenów; narzędzie wyodrębniania kopii.
- Panel publikowania podpisanych manifestów dla administratora.
- Opcjonalne sprawdzanie wydań przy uruchomieniu. Aktualizacja PWA przez wdrożenie plików.

## 2.2.0 — Universal Cloud Sync
Kolejka offline, synchronizacja, wykrywanie konfliktów, tokeny Electron, synchronizacja postępów.

## 2.1.0 — CAD Cloud
Prywatne projekty, foldery, wersjonowanie, udostępnianie nauczycielowi.

## 2.0.0 — Education Management Center
Role administratora, nauczyciela i ucznia, 44 misje, klasy i oceny.
