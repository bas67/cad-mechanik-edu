# CAD Mechanik EDU 2.1.0 – CAD Cloud


## Aktualizacja z 2.0

1. Zatrzymaj zapisy na czas aktualizacji i wykonaj spójną kopię bazy `cad-education.sqlite` (SQLite backup API lub polecenie `.backup` programu sqlite3; nie kopiuj samego pliku przy aktywnym WAL). Zabezpiecz kopię i dotychczasowe pliki aplikacji.
2. Wgraj całą zawartość katalogu `web/` (lub rozpakuj pakiet WEB do document root). Zachowaj istniejący `CAD_EDU_DATA_DIR`, zmienne konfiguracji i prywatną bazę. Wymagania: PHP 8.2+, PDO SQLite, HTTPS, `upload_max_filesize` co najmniej 1M i `post_max_size` co najmniej 2M. Nie włączaj trybu deweloperskiego w produkcji.
3. Otwórz `edu.php` i zaloguj się dotychczasowym kontem. Pięć nowych tabel utworzy się automatycznie przy pierwszym żądaniu. Nie trzeba ponownie tworzyć administratora. Nowy adres: `https://cad.komputerowka.pl/cloud.php`. Przy świeżej instalacji użyj instrukcji EDU i utwórz konto administratora.
4. W edytorze wybierz Centrum edukacyjne → CAD Cloud. Jeżeli nadal widzisz starszą wersję, zamknij wszystkie karty aplikacji i ponownie uruchom PWA. Nie czyść całej pamięci lokalnej bez wcześniejszego zapisania projektów i postępów.

## Praca z projektami

- Zapisz plik projektu JSON w odpowiednim edytorze (2D, 3D lub elektrycznym), otwórz CAD Cloud i dodaj go pod wybraną nazwą. Foldery są jednopoziomowe. Usunięcie folderu przenosi projekty do katalogu głównego, nie usuwa ich.
- Nowa wersja: w bibliotece rozwiń „Nowa wersja”, wybierz nowy plik tego samego rodzaju. Numer wersji musi odpowiadać aktualnemu numerowi w bazie; konflikt nie nadpisuje danych. Limit: 100 projektów, 50 folderów, 20 zachowanych wersji na projekt, 1 MB na zapis oraz 25 MB łącznie na konto (liczona zawartość wszystkich wersji, nie narzut SQLite). Starsze wersje można usunąć ręcznie.
- Pobierz wybraną wersję i otwórz ją we właściwym edytorze. Przywracanie zapisuje kopię historycznego projektu jako nową wersję; nie usuwa poprzedniej. SHA-256 kontroluje spójność zapisanej treści przy pobraniu.
- Uczeń może udostępnić aktualną wersję nauczycielowi swojej klasy. Nauczyciel może ją pobrać, ale nie może edytować projektu w cudzej chmurze ani pobierać jego historii. Udostępnienie jest dynamiczne: nauczyciel widzi najnowszą wersję aż do cofnięcia uprawnienia. Pobranego wcześniej pliku nie można zdalnie odebrać. Udostępnienie nie jest oddaniem zadania ani oceną. Administrator nie ma automatycznego dostępu do prywatnych projektów przez UI/API; administrator serwera mający dostęp do SQLite może odczytać dane.
- Kopia JSON: przycisk eksportuje wszystkie własne projekty, foldery i zachowane wersje do jednego pliku. Jest to eksport danych (bez kont, ocen, udostępnień i tokenów), nie pełny backup SQLite. Nie ma jeszcze automatycznego importu całego archiwum. Można wyodrębnić dowolną wersję z `projects[].versions[].project` do osobnego JSON i wgrać ponownie. Regularne, szyfrowane kopie bazy poza serwerem pozostają zadaniem administratora hostingu.
- Usuwanie projektu jest trwałe w aktywnej bazie, razem z wersjami i udostępnieniami; wcześniejsze backupy mogą nadal zawierać dane. Przed usunięciem pobierz kopię.

## Desktop

`npm.cmd install`, `npm.cmd start`. Wersja Electron otwiera CAD Cloud w domyślnej przeglądarce przyciskiem w Centrum edukacyjnym. Nie wymaga PHP lokalnie. Projekty offline pozostają lokalne; nie ma automatycznej synchronizacji ani magazynu tokenów w aplikacji 2.1. Dla innego hosta zmień stałe URL w `desktop/main.cjs` przed budową. `npm.cmd run dist:win` albo `npm.cmd run dist:portable` przygotowuje instalator lub wersję przenośną.

## API v1 — fundament wersji 2.2

Utwórz token w CAD Cloud po potwierdzeniu hasła. Token jest losowy (256 bitów), wyświetlany jednorazowo, w bazie przechowywany jest jego SHA-256; wygasa po 30 dniach, maksymalnie 5 tokenów na konto. Zmiana hasła lub blokada konta powoduje odmowę dostępu (ponowna aktywacja bez zmiany hasła może przywrócić ważność niewygasłego tokenu). Unieważnienie usuwa token. Token umożliwia odczyt i zapis własnych projektów, nie ma uprawnień do projektów udostępnionych, administracji i danych klas. Nie zapisuj tokenu w logach, adresach URL ani kodzie JS. Wymagany nagłówek `Authorization: Bearer <token>` przez HTTPS. Upewnij się, że serwer przekazuje Authorization do PHP (`HTTP_AUTHORIZATION`). Brak CORS; API przeznaczone dla przyszłego klienta desktopowego lub narzędzi serwerowych.

| Metoda | Endpoint | Dane |
| --- | --- | --- |
| GET | `cloud.php?api=list` | projekty, foldery, wykorzystane bajty |
| GET | `cloud.php?api=versions&id=1` | metadane zachowanych wersji |
| GET | `cloud.php?api=get&id=1&revision=2` | projekt, numer wersji, checksum (revision opcjonalna) |
| POST | `cloud.php?api=save` | JSON: title, folder_id (opcjonalnie), project — nowy projekt |
| POST | `cloud.php?api=save` | JSON: id, expected_revision, project — nowa wersja |

Przykład PowerShell (token pobierz z bezpiecznego magazynu lub zmiennej środowiskowej CAD_TOKEN, nie wpisuj go w skrypcie):

```powershell
$headers = @{ Authorization = "Bearer $env:CAD_TOKEN" }
$base = 'https://cad.komputerowka.pl/cloud.php'
Invoke-RestMethod -Uri "${base}?api=list" -Headers $headers
$project = Get-Content -Raw -Encoding UTF8 .\projekt.cad-edu.json | ConvertFrom-Json
$body = @{title='Płytka';project=$project} | ConvertTo-Json -Depth 100
Invoke-RestMethod -Uri "${base}?api=save" -Method Post -Headers $headers -ContentType 'application/json; charset=utf-8' -Body ([System.Text.Encoding]::UTF8.GetBytes($body))
```

HTTP 201 zapisano, 400 błędne dane, 401 nieprawidłowy token, 404 niedostępny projekt, 409 konflikt wersji/limit historii, 413 limit rozmiaru/przestrzeni, 415 zły typ treści. Po 409 klient powinien pobrać listę wersji i umożliwić wybór użytkownikowi. Nie ponawiaj automatycznie zapisu w razie nieznanego wyniku połączenia — najpierw sprawdź wersję i checksum. API nie jest jeszcze pełnym protokołem synchronizacji.

## Bezpieczeństwo i testy

Sesja szkolna, CSRF formularzy, kontrole właściciela, przygotowane zapytania SQL, transakcje BEGIN IMMEDIATE przy zapisie wersji, limity, brak publicznych linków, tokeny ograniczone do własnych projektów. Pliki są sprawdzane strukturalnie, nie pod kątem pełnej poprawności geometrii. Nie ma szyfrowania end-to-end ani audytu penetracyjnego. Chmura nie jest cache'owana przez PWA. Rysunki i dane lokalne na współdzielonym komputerze pozostają dostępne w tym samym profilu. Przed udostępnieniem uczniom przetestuj politykę dostępu, prywatność, retencję, backup oraz zasady RODO.

Wyniki wykonane w środowisku: 86 testów JS, 4 istniejące testy SQLite, 8 nowych testów SQLite (zapytania i ograniczenia), 10 sprawdzeń PHP walidacji danych. Składnia plików PHP i Electron poprawna. Brak PDO SQLite w PHP testowym — pełne działanie logowania, zapisu, konfliktów, udostępniania i API przez HTTP nie zostało zweryfikowane. Testy SQLite korzystały z Pythona, testy PHP walidowały funkcje niezależne od bazy. Nie uruchomiono pełnego GUI Chromium/Electron ani nie skompilowano EXE. Przeprowadź poniższy test wdrożeniowy na oddzielnej bazie, bez danych rzeczywistych uczniów:

1. Zaloguj się jako dwa konta uczniów i nauczyciel. Zapisz trzy typy projektów, sprawdź wersje, przywracanie, eksport i pobieranie.
2. Otwórz dwa formularze nowej wersji tego samego projektu. Zapisz pierwszy, potem drugi — drugi musi zgłosić konflikt bez utraty danych.
3. Spróbuj pobrać cudzy projekt i historyczną wersję przez podmianę ID; bez uprawnień ma nastąpić odmowa. Udostępnij nauczycielowi swojej klasy, sprawdź dostęp i cofnij go.
4. Wygeneruj token, sprawdź list/get/save, próbę dostępu do cudzych projektów i konflikt. Unieważnij token i sprawdź HTTP 401. Zmień hasło i ponów test starego tokenu.
5. Uruchom edytor offline, sprawdź otwieranie i zapisywanie plików lokalnie. Testuj z osobnym profilem; chmura wymaga internetu.

---

## Dokumentacja wcześniejszych modułów (2.0 i niżej)

# CAD Mechanik EDU 2.0.0 – Education Management Center

Aktualizacja istniejącej wersji 1.9.0. Zachowano wszystkie 44 misje oraz CAD 2D, DXF, modelowanie 3D i laboratorium elektryczne. Nowy moduł edukacyjny ma dwa tryby: bez konta (lokalny, również offline) oraz szkolny (PHP 8.2+ / PDO SQLite, HTTPS). Format projektów CAD bez zmian.

## Uruchomienie WEB

1. Zrób kopię starej instalacji i projektów. Wgraj całą zawartość `web/` do subdomeny `cad.komputerowka.pl` lub innej. Wersja bez kont działa statycznie, bez PHP. Portal szkolny jest pod `edu.php`.
2. Włącz PHP 8.2+ z PDO SQLite (`pdo_sqlite`), HTTPS oraz upload plików (co najmniej 1 MB, `post_max_size` powyżej limitu). Utwórz katalog danych **poza publicznym document root** z prawami zapisu dla PHP, np. `/home/twojekonto/cad-edu-private`. Nie umieszczaj go w `public_html`. Nie udostępniaj go przez alias serwera. Zalecane uprawnienia 0700, odpowiedni właściciel procesu PHP.
3. W konfiguracji hostingu / PHP-FPM / Apache ustaw zmienne środowiskowe `CAD_EDU_DATA_DIR` (pełna ścieżka do prywatnego katalogu) i `CAD_EDU_SETUP_KEY` (wygenerowany losowy sekret min. 24 znaki, np. `openssl rand -hex 32`). Nie umieszczaj sekretu w publicznym pliku. PHP musi widzieć te zmienne przez `getenv`. Za reverse proxy skonfiguruj poprawnie `HTTPS` w PHP; aplikacja nie ufa automatycznie nagłówkom klienta.
4. Otwórz `https://cad.komputerowka.pl/edu.php`. Wprowadź klucz instalacyjny, login, nazwę oraz własne hasło administratora (12–72 bajty). Baza i tabele utworzą się automatycznie. Po utworzeniu konta usuń zmienną `CAD_EDU_SETUP_KEY`. Nie ma domyślnego hasła. Pierwsze konto administratora jest jedyne; kolejne konta administratora nie są tworzone przez UI.
5. Zaloguj się jako administrator i utwórz nauczyciela. Nauczyciel tworzy klasę, przekazuje uczniom losowy kod i przydziela misje. Uczeń rejestruje się z kodem lub loguje na konto utworzone przez administratora i dołącza do klasy. Kod można zmienić; dotychczasowe członkostwa pozostają.

### Lokalny test portalu (tylko na własnym komputerze)

W katalogu głównym projektu (Linux/macOS, przy PHP z PDO SQLite):

```sh
mkdir -m 700 /tmp/cad-edu-private
export CAD_EDU_SETUP_KEY=$(openssl rand -hex 32)
printf '%s\n' "$CAD_EDU_SETUP_KEY"
CAD_EDU_DEV=1 CAD_EDU_DATA_DIR=/tmp/cad-edu-private php -S 127.0.0.1:8080 -t web
```

Otwórz http://127.0.0.1:8080/edu.php. Tryb CAD_EDU_DEV pozwala na HTTP wyłącznie z loopback; **nie włączaj na hostingu produkcyjnym**. Node `npm run web` uruchamia tylko statyczny edytor, nie portal PHP.

## Obsługa

- Administrator: statystyki, tworzenie nauczycieli/uczniów, blokowanie/aktywacja kont, reset hasła; zmiana własnego hasła.
- Nauczyciel: własne klasy, kody dołączenia, członkowie, deklarowane postępy, przydzielanie zadań całej klasie (misje 1–44, instrukcja, termin, maks. punkty), pobieranie projektów, oceny i komentarze, raport CSV z ocenami i oddaniem prac. Termin informacyjny; spóźniona praca nadal może zostać oddana. Oceny są punktowe, bez automatycznej skali 1–6.
- Uczeń: rejestracja i dołączanie do klas, lista zadań, oddanie projektu jako JSON, opcjonalny deklarowany wynik 0–100%, zastępowanie pracy do czasu ocenienia, wyniki i komentarze. Pliki projektu do 1 MB; wstępna walidacja struktury odpowiedniej dla misji. Ostateczne sprawdzenie geometrii przez nauczyciela w edytorze.
- Postępy: każdorazowe sprawdzenie misji zapisuje najlepszy wynik i liczbę prób lokalnie (44 misje). `Centrum edukacyjne` pokazuje postęp, eksportuje plik JSON i umożliwia wyczyszczenie wyników. Uczeń ręcznie importuje JSON postępów do portalu, gdzie najlepszy deklarowany wynik zostaje zachowany. Wyniki są dostępne nauczycielom klas ucznia. Nie są wiarygodnym egzaminem ani oceną — można zmienić plik lokalny. Portal nie wykonuje weryfikacji geometrii na serwerze.
- Do oddania pracy: w odpowiednim edytorze zapisz projekt JSON (2D, elektryka, 3D), wejdź do portalu i wybierz go w formularzu zadania. Nie wysyłaj pliku postępów jako projektu.

## Desktop / Electron

`npm.cmd install`, `npm.cmd start`. `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. CAD i postępy działają offline. W `Centrum edukacyjne` przycisk portalu otwiera domyślną przeglądarkę pod stałym adresem `https://cad.komputerowka.pl/edu.php`; nie uruchamia lokalnego PHP i nie przechowuje hasła w Electronie. Przy innej domenie zmień stały adres w `desktop/main.cjs` przed budową. Wersja Web otwiera portal na bieżącym serwerze. Import/eksport ręczny; automatyczna synchronizacja i chmura planowane w 2.1/2.2.

## Bezpieczeństwo i ograniczenia

Hasła z `password_hash`, sesje HttpOnly/SameSite Strict/Secure na HTTPS, kontrola ról i własności po stronie serwera, CSRF, przygotowane zapytania SQL, ograniczenie prób logowania na IP, pliki tylko jako JSON do bazy poza webroot. Zmiana hasła unieważnia poprzednie sesje przy kolejnym żądaniu. Nie ma 2FA, odzyskiwania hasła e-mailem, pełnego dziennika audytu, usuwania danych z UI, testu penetracyjnego ani automatycznej synchronizacji. Przed wykorzystaniem z realnymi uczniami przeprowadź testy wdrożeniowe, ustal zasady ochrony danych i retencji, wykonuj bezpieczne kopie SQLite (przy zatrzymanym zapisie lub za pomocą mechanizmu backupu SQLite). Na komputerze współdzielonym lokalne rysunki i wyniki nie są izolowane kontami portalu. Używaj osobnych profili systemu/przeglądarki. Nie używaj rzeczywistych danych osobowych podczas testów.

## Testy tej wersji

`npm test` — 86 zaliczonych (80 wcześniejszych, 6 nowych; moduł postępów, eksport, integracja misji). `python tests/edu-schema.test.py` — 4 testy SQL: relacje i ograniczenia, izolacja zapytań, blokada nadpisania ocenionej pracy, najlepszy wynik. `php -l web/edu.php` — poprawna składnia. W środowisku testowym PHP nie ma PDO SQLite, dlatego nie zweryfikowano pełnej sesji logowania, rejestracji, uploadu, oceniania ani raportu przez przeglądarkę. Testy SQL wykonano niezależnie w SQLite Pythona. Nie skompilowano instalatora EXE i nie uruchomiono Electrona. Przed wdrożeniem szkolnym sprawdź pełny przebieg na testowej bazie i odrębnych kontach.

---

## Dokumentacja wcześniejszych modułów

# CAD Mechanik EDU 1.9.0 – 3D Mechanical Modeling

Aktualizacja istniejącej wersji 1.8.0. Wszystkie moduły 2D i elektryczne pozostają w projekcie. Web/PWA i Electron mają ten sam silnik. Łącznie 44 misje: 32 rysunkowe, 6 elektrycznych, 6 przestrzennych.

## Pracownia 3D

Przycisk **Modelowanie 3D**, menu Plik w Electronie lub polecenie `MODEL3D`. Wybierz bryłę, wpisz parametry w mm (kropka dziesiętna, liczby oddzielone spacjami), pozycję X,Y,Z i liczbę segmentów obrotu (12–96). Kliknij Dodaj bryłę. Wybór pozycji na liście pozwala edytować jej parametry i położenie, zapisać zmiany lub usunąć. Cofnij i Ponów obsługują 30 operacji. Przed wyczyszczeniem lub zastąpieniem sceny zaznacz potwierdzenie. Scena zapisywana lokalnie niezależnie od dokumentu 2D. Projekt `model.cad3d.json` przenosi parametry między Web a Desktop; eksporty STL (ASCII) i OBJ przenoszą siatkę w mm. STL nie zapisuje jednostek – w programie docelowym wybierz mm.

| Typ | Parametry | Przykład konsoli 2D |
|---|---|---|
| BOX | szerokość, głębokość, wysokość | SOLID BOX 60 40 30 |
| CYLINDER | promień, wysokość | SOLID CYLINDER 20 60 |
| CONE | promień, wysokość | SOLID CONE 25 50 |
| SPHERE | promień | SOLID SPHERE 25 |
| TUBE | średnica zewn., wewn., długość | SOLID TUBE 80 50 120 |
| SHAFT | średnica 1, długość 1, średnica 2, długość 2 | SOLID SHAFT 20 40 40 60 |
| PISTON | średnica, wysokość, głębokość rowka | SOLID PISTON 80 65 3 |
| EXTRUDE | wysokość i zamknięty profil XY | EXTRUDE 30 (po zaznaczeniu konturu 2D) |
| REVOLVE | zamknięty profil R,Z, obrót 360° | REVOLVE 0,0 20,0 20,30 0,30 |

Profil ręczny: pary współrzędnych oddzielone spacjami. EXTRUDE akceptuje prosty (także wklęsły) wielokąt bez otworów, prostokąt, okrąg (64 segmenty) albo pojedynczy zamknięty łańcuch odcinków zaznaczony w edytorze 2D. Rysunek źródłowy pozostaje bez zmian. REVOLVE: nieujemne promienie, zamknięty profil w płaszczyźnie R,Z; obrót wokół lokalnej osi Z. Polecenia konsoli otwierają pracownię i dodają bryłę na początku układu. Kolejne polecenia wpisuj po zamknięciu pracowni; w pracowni można dodawać bryły formularzem. Pozycja XYZ to przesunięcie modelu (dla BOX punkt narożny, dla kuli środek, dla pozostałych brył osiowych punkt na osi przy podstawie). Widoki izometryczny, z przodu, z boku i z góry; obrót przez przeciąganie lub strzałki, zoom kółkiem/przyciskami; powierzchnie lub siatka trójkątów. W podglądzie SVG stosowane jest sortowanie ścian wg głębokości, więc przy przecinających się lub złożonych bryłach widoczność może być uproszczona.

## Akademia 3D

39 – prostopadłościan 60×40×30; 40 – walec R20 H60; 41 – tuleja Ø80/Ø50 L120; 42 – wyciągnięcie wklęsłego profilu L na 20 mm; 43 – bryła obrotowa; 44 – wałek stopniowany. Zadania wymagają jednej odpowiedniej bryły. Wybierz misję w pracowni i wykonaj instrukcję, następnie Sprawdź misję.

## Ograniczenia i testy

Siatki trójkątów zamiast dokładnych brył B-rep; brak operacji boolowskich, automatycznego wykrywania kolizji, importu STL/OBJ i STEP, edycji pojedynczych wierzchołków oraz automatycznego generowania rzutów z dowolnej sceny. Objętość i powierzchnia są sumami wartości obliczonych dla poszczególnych siatek (bez odejmowania nakładających się części); powierzchnie krzywoliniowe są aproksymowane. Modele tłoka i pozostałych części są dydaktyczne. Maks. 40 brył i 12 000 trójkątów w scenie. Przy dużych scenach obrót SVG może działać wolniej. Nie zweryfikowano produkcyjnej przydatności ani druku 3D.

`npm.cmd test`: 80 testów (66 wcześniejszych + 14 nowych), w tym domknięcie i orientacja siatek, objętość, triangulacja, konwersja konturów 2D, zapis JSON, STL/OBJ, limity, 6 misji i integracja z symulowanym DOM. Nie zbudowano instalatora EXE. Wersja Electron i praca offline wymagają testu na docelowym komputerze.

## Instalacja

WEB: skopiuj całą zawartość `web/` do subdomeny HTTPS, w tym `model3d.js`, `app.js`, `index.html`, `style.css` i nowy `sw.js`. Po aktualizacji odśwież aplikację. Desktop: w katalogu `package.json` wykonaj `npm.cmd install`, `npm.cmd start`. Instalator `npm.cmd run dist:win`, portable `npm.cmd run dist:portable`. Konfiguracja zależności odziedziczona z poprzedniej wersji. Przed aktualizacją zachowaj kopie projektów JSON.

---

## Dokumentacja wcześniejszych modułów (1.8 i niższe)

# CAD Mechanik EDU 1.8.0 – CAD Exchange & DXF Import

Aktualizacja z 1.7.0. Wspólny silnik Web/PWA i Electron. 32 misje mechaniczne/CAD (01–28, 35–38) oraz 6 elektrycznych (29–34), łącznie 38. Zachowano projekty JSON v1–3, zapis lokalny i moduł elektryczny.

## Import DXF – instrukcja

1. Otwórz przycisk **Import DXF**, polecenie `DXFIMPORT` lub menu Plik → Import DXF w Electronie. Wybierz plik z dysku lub przykład szkoleniowy (cztery przykłady dostępne również w `web/examples/`).
2. Wybierz Auto (jednostka `$INSUNITS`) lub jednostkę ręczną: mm, cm, m, cal, stopa. Jeżeli jednostka nie jest określona, przyjmowane są mm i wyświetlane jest ostrzeżenie. Dodatkowa skala mnoży przelicznik jednostek. Wszystkie współrzędne wynikowe są w mm.
3. Podgląd nie zmienia projektu. Raport pokazuje wersję DXF, przelicznik, liczbę obiektów wynikowych, typy odczytane i pominięte, warstwy oraz przybliżony zakres geometrii (dla łuków obwiednia pełnego okręgu). Podgląd pokazuje także warstwy ukryte i najwyżej 5000 obiektów. Zapis raportu TXT jest dostępny w obu wersjach.
4. Domyślnie **Dodaj do projektu**: nowe warstwy mają odrębne identyfikatory, dotychczasowe nie są zmieniane. Tryb **Zastąp projekt** wymaga potwierdzenia, jeśli istnieją obiekty. Import jest pojedynczą operacją UNDO/REDO; po zatwierdzeniu geometria jest edytowalna. Zapisuj projekty w JSON, aby zachować pełny stan CAD.

### Zakres zgodności

Tekstowy DXF (ASCII/UTF-8; starsze kodowania mogą zniekształcać nazwy warstw), do 8 MB, przestrzeń modelu XY bez niestandardowego OCS. Obsługa LINE, CIRCLE, ARC, LWPOLYLINE i klasycznej POLYLINE/VERTEX 2D; kontury otwarte/zamknięte, bulge dodatni i ujemny zamieniany na łuk. Kolory warstw i nadpisania kolorów obiektów (True Color i ACI; paleta ACI przybliżona dla części indeksów). Nadpisania kolorów tworzą osobne warstwy. Ukryte/zamrożone warstwy pozostają niewidoczne po imporcie. Maks. 100 warstw i 10 000 obiektów w całym projekcie.

Nieobsługiwane typy są raportowane, nie są odtwarzane: TEXT/MTEXT, INSERT/BLOCK, DIMENSION, HATCH, SPLINE, ELLIPSE, bryły, układy papieru i geometria poza XY. Nie jest obsługiwany binarny DXF ani DWG. Szerokości polilinii i niestandardowe typy linii są upraszczane; nie przenosi się metadanych i powiązań parametrycznych. Eksport DXF używa AC1018 i RGB warstw oraz bezpiecznie normalizowanych nazw warstw; jak poprzednio eksportuje tylko widoczne obiekty. Wymiary CAD eksportowane jako linie i tekst nie są w pełni odtwarzalne przez import. Nie testowano jeszcze wymiany plików z rzeczywistymi instalacjami IntelliCAD/AutoCAD/LibreCAD.

### Akademia CAD – nowe misje

| Nr | Zadanie | Przykład |
|---|---|---|
| 35 | Płytka 100 × 60 mm, dwa otwory Ø10 | plytka-mm.dxf |
| 36 | Konwersja cali na mm | cale-auto.dxf |
| 37 | Polilinia z półokręgiem R10 | luk-poly.dxf |
| 38 | Kolory i warstwy | warstwy.dxf |

### Instalacja i testy 1.8

WEB: wgraj całą zawartość `web/` na HTTPS; koniecznie `dxf-import.js` oraz `sw.js`. Desktop: `npm.cmd install`, `npm.cmd start`, `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Konfiguracja zależności Electron odziedziczona z 1.7, instalator nie jest skompilowany. Przed aktualizacją zachowaj kopie JSON. `npm.cmd test`: 66 testów (56 poprzednich + 10 nowych). Sprawdzono parser, import w symulowanym DOM, eksport i ponowny import, misje, cofanie oraz raport. Nie potwierdzono rzeczywistego GUI, PWA offline ani działania Electrona.

---

## Historia: CAD Mechanik EDU 1.7.0 – Automotive Electrical Systems

Aktualizacja z 1.6.0. Wersja Web/PWA i Electron, 28 dotychczasowych misji CAD oraz 6 nowych misji elektrycznych (29–34). Wszystkie dotychczasowe narzędzia CAD pozostają dostępne. Moduł otwiera przycisk Elektrotechnika 12 V, menu Plik w Electron lub polecenie `ELEC`.

## Laboratorium DC

1. Wybierz przykład (oświetlenie, rozruch, ładowanie albo pusty schemat) lub misję i kliknij Wczytaj przykład. Wczytanie zastępuje aktualny schemat; wcześniej zapisz jego JSON.
2. Dodaj/edytuj element. Identyfikator i nazwy węzłów: 1–16 znaków A–Z, 0–9, podkreślenie. Identyczne etykiety są elektrycznie połączone; `0` to masa. Zacisk A źródła jest dodatni. Połączenie z masą ma B=0. Styk RELAY wymaga identyfikatora cewki COIL. Maksymalnie 80 elementów i 80 węzłów poza masą.
3. Podaj wartość w jednostce wskazanej w formularzu. Zapisz element. Schemat z etykietami i tabela wyników odświeżą się. Prąd jest dodatni w kierunku A → B; w akumulatorze dodatni oznacza ładowanie, ujemny rozładowanie. Moc w tabeli to I²R (dla źródeł wyłącznie strata wewnętrzna, nie moc oddawana).
4. W multimetrze podaj dwa węzły; wynik to V(A) − V(B). Węzły bez odniesienia do masy mają nieokreślony potencjał. Prądy przez odłączony element są zerowe.
5. Usterki: OPEN (przerwa) lub HIGH_R (dodatkowy opór 5 Ω). Bezpiecznik sygnalizuje przekroczenie wartości znamionowej, a przycisk Zadziałaj bezpieczniki otwiera przeciążone elementy i przelicza układ. To jawny krok symulacji, nie zabezpieczenie działające w czasie rzeczywistym. Przywróć stan zamknięty lub usuń usterkę w formularzu.
6. Zapisz osobny plik `schemat.electrical.json` lub eksportuj schemat SVG. Automatyczny zapis lokalny jest niezależny od pliku mechanicznego. Otwieranie schematów elektrycznych odbywa się w laboratorium, a nie poprzez główny przycisk Otwórz CAD. Wczytanie pliku przechodzi do trybu swobodnego.

### Biblioteka 13 symboli

BATTERY, ALTERNATOR, FUSE, SWITCH, LAMP, RESISTOR, MOTOR, STARTER, WIRE, COIL, RELAY, SENSOR, GROUND. Rysunki są uproszczone, nie stanowią pełnej biblioteki symboli normatywnych. W edytorze CAD `ESYM LAMP 0,0 1` wstawia geometrię symbolu (opcjonalna skala); `ESYMS` pokazuje listę. Symbole w CAD pozostają liniami i okręgami, są eksportowalne do DXF/SVG i nie są połączone z obliczeniami elektrycznymi. Laboratorium generuje własny schemat w postaci gałęzi z etykietami sieci, a nie swobodnie prowadzonych graficznych przewodów.

### Misje 29–34 (w laboratorium)

| Nr | Zadanie |
|---|---|
| 29 | Dwie żarówki połączone równolegle; zamknij przełącznik |
| 30 | Przepalony bezpiecznik; przywróć ciągłość |
| 31 | Duży spadek napięcia na masie; usuń dodatkowy opór |
| 32 | Rozruch; zasil cewkę i uruchom model rozrusznika |
| 33 | Ładowanie; przywróć działanie źródła alternatora |
| 34 | Zwarcie; uruchom wirtualne zabezpieczenie |

### Model i ograniczenia

Obliczenia liniowego obwodu prądu stałego metodą potencjałów węzłowych. Źródła mają rezystancję wewnętrzną: 0,05 Ω akumulator, 0,1 Ω alternator; zamknięte styki, bezpieczniki i połączenie masy 0,01 Ω, przewód zgodnie z wartością użytkownika. Cewka włącza styk NO przy |U| ≥ 8 V i przepływie prądu; wykrywane są niestabilne sprzężenia. Model nie uwzględnia dynamiki, indukcyjności, pojemności, prądu rozruchowego żarówki, siły elektromotorycznej silnika, regulatora alternatora, stanu naładowania akumulatora ani charakterystyki cieplno-czasowej bezpieczników. Wszystkie wartości są dydaktyczne, nie do projektowania rzeczywistych instalacji pojazdów. Nie ma połączenia z ECU ani CAN. Schematy elektryczne w formacie `cad-electrical-1`; wcześniejsze projekty CAD 1–3 bez zmian.

## Instalacja i testy

WEB: wgraj zawartość `web/` do publicznego katalogu HTTPS (np. cad.komputerowka.pl). Wgraj wszystkie pliki, w tym electrical.js i nowy sw.js. Desktop: `npm.cmd install`, `npm.cmd start`, `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Konfiguracja Electron odziedziczona z 1.6, nie zmieniano wersji zależności. `npm.cmd test` – 56/56 (43 dotychczasowe + 13 nowych). Sprawdzono dostępność HTTP nowych zasobów. Próba uruchomienia Chromium w trybie headless zakończyła się przekroczeniem limitu czasu; nie potwierdzono działania rzeczywistego GUI, PWA offline ani kompilacji Electron. Pakiet źródłowy, nie instalator EXE. Przed aktualizacją wykonaj kopię JSON.

---
## Dokumentacja odziedziczona z 1.6

# CAD Mechanik EDU 1.6.0 – Automotive Parts Library

Aktualizacja z 1.5.0. Wspólny silnik Web/PWA i Electron, 13 parametrycznych generatorów rysunków edukacyjnych 2D i 28 misji Akademii CAD. Dotychczasowe narzędzia pozostają dostępne. Bibliotekę otwiera przycisk na górnym pasku, menu Plik w Electron lub polecenie `PART`.

## Biblioteka części – przykładowe polecenia

Wszystkie wymiary w mm, liczba elementów całkowita. Kropka jako separator dziesiętny. `PARTS` wyświetla nazwy i kolejność parametrów. Można wprowadzać parametry formularzem, podgląd aktualizuje się na bieżąco; po wstawieniu geometria pozostaje edytowalna. Punkt bazowy jest środkiem widoku czołowego, lewym końcem wałka, początkiem trzpienia śruby, środkiem dolnej krawędzi tłoka albo środkiem główki korbowodu. W formularzu podaj absolutne X,Y. W konsoli działają również dotychczasowe sposoby podawania współrzędnych.

| Polecenie | Znaczenie parametrów |
|---|---|
| `PART BOLT 0,0 12 60 19 8 30` | Średnica trzpienia, długość trzpienia, szerokość główki, wysokość główki, długość umownego gwintu |
| `PART NUT 0,0 19 12` | Rozstaw płaskich boków, średnica otworu |
| `PART WASHER 0,0 24 13` | Średnica zewn., średnica otworu |
| `PART SHAFT 0,0 80 25` | Długość, średnica |
| `PART STEPSHAFT 0,0 40 20 60 40` | Długość 1, średnica 1, długość 2, średnica 2 |
| `PART BUSH 0,0 80 50` | Średnica zewn., średnica otworu |
| `PART BEARING 0,0 62 30 8 8` | Średnica zewn., średnica otworu, średnica kulki, liczba kulek |
| `PART PISTON 0,0 80 65 20 3` | Średnica, wysokość, średnica sworznia, liczba rowków |
| `PART CONROD 0,0 140 46 26 70 48 18` | Rozstaw osi, średnice główki zewn./wewn., średnice stopy zewn./wewn., szerokość trzonu |
| `PART DISC 0,0 240 60 100 12 4` | Średnica zewn., otwór centralny, średnica podziałowa PCD, średnica otworów, liczba otworów |
| `PART RIM 0,0 400 60 112 14 5 5` | Jak DISC, dodatkowo liczba ramion |
| `PART GEAR 0,0 2 20 16` | Moduł umowny, liczba zębów, średnica otworu |
| `PART FLANGE 0,0 100 30 70 8 6` | Jak DISC |

## Akademia CAD

Misje 23–28: śruba i podkładka, łożysko kulkowe, tłok, korbowód, felga 5-otworowa, koło zębate. Kontrola sprawdza wskazane cechy geometrii, nie pełną zgodność rysunku z normą. Można używać biblioteki lub rysować ręcznie.

## Zgodność i ograniczenia

Części wstawiane są jako zwykłe linie, prostokąty i okręgi na warstwach konturu, osi i (dla śruby) linii niewidocznych. Jedno wstawienie = jedno Cofnij. Wstawione obiekty są zaznaczone; parametry nie są zachowywane w postaci osobnych obiektów parametrycznych i nie można ich później zmienić jako jednego modelu. Zapis JSON 1–3 zgodny z 1.5.0; brak nowego formatu pliku. Limity projektu i widoczność warstw nadal obowiązują. Podgląd jest uproszczonym widokiem części. Modele nie są certyfikowane, nie są gotowymi częściami zamiennymi ani dokumentacją produkcyjną. Zęby są schematyczne (bez ewolwenty), gwint umowny, geometria tłoka/korbowodu i felgi uproszczona. Brak automatycznego wymiarowania części; użyj dotychczasowych narzędzi DIM.

## Instalacja i testy

WEB: wgraj zawartość `web/` do publicznego katalogu HTTPS (np. cad.komputerowka.pl). Wgraj także nowy `parts.js` i `sw.js`. Desktop: `npm.cmd install`, `npm.cmd start`, `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Zachowano dotychczasową konfigurację Electron. Testy: `npm.cmd test` – 43/43 (geometria, logika aplikacji z symulowanym DOM, pliki). Serwer deweloperski sprawdzony dla nowych zasobów. Pełny test w Chromium zablokowany (ERR_BLOCKED_BY_ADMINISTRATOR), nie zweryfikowano rzeczywistej pracy offline ani Electrona i kompilacji instalatora. Pakiet źródłowy, nie gotowy EXE. Przed aktualizacją zapisz kopię projektu JSON.

---
## Dokumentacja odziedziczona z 1.5

# CAD Mechanik EDU 1.5.0 – Technical Drawing & Sections

Aktualizacja Web/PWA + Electron z 1.4.0; wszystkie dotychczasowe narzędzia pozostają dostępne. Wspólny silnik rysunkowy `web/drawing.js`.

## Polecenia i ćwiczenia 1.5

| Polecenie | Znaczenie |
|---|---|
| `VIEWS BOX FIRST 0,0 60 40 30 20` | Prostopadłościan: szerokość, wysokość, głębokość i odstęp widoków; metoda I |
| `VIEWS BOX THIRD 0,0 60 40 30 20` | Metoda III |
| `VIEWS TUBE FIRST 0,0 50 80 30 20` | Tuleja: średnica zewn., wysokość, średnica wewn., odstęp |
| `SECTION FULL 0,0 80 50 30 3` | Przekrój wzdłużny tulei: punkt osi z lewej, długość, Øzew., Øwew., odstęp kreskowania |
| `SECTION HALF 0,0 80 50 30 3` | Półwidok–półprzekrój tulei |
| `HATCH 3 45 0,0 60,0 60,40 0,40` | Kreskowanie prostego wielokąta: odstęp mm, kąt °, kolejne wierzchołki |
| `HATCHSEL 3 45` | Kreskowanie zaznaczonych zamkniętych prostokątów/okręgów, reguła parzystości |
| `CENTERLINE 0,0 100,0` | Linia osiowa |
| `HIDDENLINE 0,10 100,10` | Linia niewidoczna |
| `SHEET` | Ustawienia i podgląd arkusza |
| `SHEETSVG` | Eksport arkusza z zapisanymi ustawieniami (lub domyślnymi) |

Misje 18–22: rzuty europejskie, amerykańskie, kreskowanie płytki z otworem, pełny przekrój tulei, arkusz dokumentacji. Łącznie 22 misje.

## Dokumentacja i druk

Arkusze A4–A0, orientacja, skale 1:1, 1:2, 1:5, 1:10, 1:20, 1:50, 2:1, 5:1, 10:1. Model jest centrowany w polu rysunku, bez automatycznego skalowania. Tabliczka: nazwa, autor, numer, format, skala i metoda rzutowania (oznaczenie tekstowe). Podgląd ostrzega o przekroczeniu obszaru i blokuje eksport/druk takiego arkusza. Zapis ustawień jest osobną operacją, podlega Undo. Eksport arkusza SVG ma rzeczywiste wymiary w mm. Druk/PDF przez dialog systemowy: wybierz właściwy papier, skalę 100%, wyłącz dopasowanie i nagłówki/stopki. Wydruk PDF zależy od systemu; nie ma własnego generatora PDF. Wersja desktopowa ma pozycję Arkusz / druk w menu Plik.

## Zgodność i ograniczenia

Odczyt projektów JSON 1 i 2 zachowany. Arkusz i nowe warstwy wymagają JSON 3 (starsze aplikacje nie odczytają). Rzuty i przekroje generują edytowalne obiekty 2D; nie są asocjacyjne i nie stanowią dowolnego modelowania/sekcji 3D. Kreskowanie to odcinki, bez powiązania z konturem; dla okręgu używana jest aproksymacja 128 punktów. HATCHSEL wypełnia obszar regułą parzystości: stosuj rozłączne lub zagnieżdżone, nie przecinające się kontury. HATCH zakłada prosty wielokąt. Limit 5000 odcinków kreskowania na operację i 10000 obiektów na projekt. SVG zachowuje style linii, DXF eksportuje typy linii EDU_CENTER i EDU_HIDDEN, kreskowanie jako odcinki. Arkusz nie jest eksportowany jako układ DXF. Style i tabliczka są dydaktyczne, bez deklaracji zgodności z pełnymi normami. Nie stosować przykładowych wymiarów do produkcji.

## Instalacja i testy

WEB: wgraj zawartość `web/` do publicznego katalogu HTTPS (np. cad.komputerowka.pl). Desktop: rozpakuj pakiet, `npm.cmd install`, `npm.cmd start`, `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Testy: `npm.cmd test` – 35/35. Serwer deweloperski podaje wszystkie pliki JS/CSS/HTML/SW z HTTP 200. Pełny test graficzny Chromium, rzeczywisty wydruk/PDF, Electron i instalatory nie zostały zweryfikowane. Zachowano konfigurację zależności 1.4. Przed aktualizacją zrób kopię JSON.

---
## Dokumentacja odziedziczona z 1.4

# CAD Mechanik EDU 1.4.0 – Professional Technical Dimensioning

Wspólny silnik WEB/PWA oraz Electron. Aktualizacja z 1.3.0. Wszystkie dotychczasowe narzędzia pozostają dostępne. Wymiary techniczne są samodzielnymi obiektami, nie powiązanymi automatycznie z geometrią źródłową. Zalecana warstwa: Wymiary.

## Polecenia 1.4

| Polecenie | Znaczenie |
|---|---|
| `DIMH 0,0 100,0 0,-12` | Wymiar poziomy |
| `DIMV 100,0 100,60 115,0` | Wymiar pionowy |
| `DIMALIGNED 0,0 30,40 0,15` | Wymiar równoległy |
| `DIMR 1 45 12` | Promień obiektu ID 1, kąt 45°, odnośnik 12 mm |
| `DIMD 1 30 12` | Średnica obiektu ID 1 |
| `DIMANGLE 0,0 40,0 30,30 20` | Mniejszy kąt 45°, promień 20 mm |
| `DIMHOLE 1 45 4 15` | Oznaczenie 4 otworów przelotowych |
| `DIMTHREAD 2 45 1.5 15` | Gwint metryczny nominalny, skok 1.5 mm |
| `SELECT 3` | Zaznacz wymiar przed zmianą opisu |
| `DIMTOL 0.025 0` | Odchyłka górna/dolna w mm |
| `DIMTOL OFF` | Usuń tolerancję |
| `DIMFIT H7/h6` | Wpisany symbol pasowania |
| `DIMFIT OFF` | Usuń symbol |
| `DIMSTYLE 2 3 2.5 1` | Precyzja 0–4; tekst, strzałka, odstęp w mm |
| `DIMAPPLY` | Zastosuj bieżący styl do zaznaczonych nowych wymiarów |

## Nowe misje
14 Wymiary płytki; 15 Tuleja z pasowaniem; 16 Wspornik kątowy; 17 Otwory i gwint. Automatyczna ocena wymaganych elementów, nie pełna kontrola norm. H7/h6 wpisywane ręcznie, bez tabel ISO i automatycznych obliczeń pasowań. Otwory/gwinty – oznaczenia, nie modelowanie zwoju ani automatyczne rozmieszczanie otworów. Wymiary liniowe można tworzyć myszą (3 punkty) i w konsoli. Kąt, promień, średnica i opisy przez konsolę i okna parametrów.

## Format i eksport
Odczyt version:1 zachowany. Nowe wymiary i style wymagają version:2; nie otwierają się w 1.3 i starszych. Dotychczasowy DIM jest nadal dostępny. DXF/SVG eksportują nowe wymiary jako linie i tekst; łuk wymiaru kątowego jest aproksymowany odcinkami. Brak natywnych wymiarów DXF, DWG i certyfikowanej zgodności norm. Nie należy wykorzystywać przykładów jako dokumentacji produkcyjnej. Przed aktualizacją zachowaj kopię projektów. Skala zmienia geometrię, ale nie odchyłki, skok gwintu i styl tekstu. Pasowania/tolerancje po skalowaniu należy sprawdzić ręcznie.

## Instalacja
WEB: wgraj całą zawartość `web/` na serwer HTTPS. Desktop: `npm.cmd install`, `npm.cmd start`, `npm.cmd run dist:win` lub `npm.cmd run dist:portable`. Testy: `npm.cmd test` (Node.js). Instalatory nie są dołączone.

---
## Dokumentacja odziedziczona z 1.3

# CAD Mechanik EDU 1.3.0 — Web & Desktop
komputerowka.pl | niezależny edukacyjny edytor CAD 2D

## 1. WWW / PWA
Wgraj **zawartość katalogu `web/`** (nie cały pakiet deweloperski) do katalogu publicznego `cad.komputerowka.pl`. Włącz HTTPS. Nie potrzeba PHP, SQL ani Node.js na hostingu. Pierwsze otwarcie wymaga internetu; po instalacji cache i aktywacji service workera aplikacja może działać offline. Dane automatycznego zapisu są przypisane do przeglądarki i adresu strony. Eksportuj ważne projekty do JSON. Aktualizacja z 1.0 zachowuje dotychczasowy klucz localStorage na tym samym originie.

Lokalny podgląd: z katalogu głównego `node tests/web-server.cjs` i otwórz `http://127.0.0.1:8080/`. Serwer jest wyłącznie deweloperski, nie wystawiaj go do internetu. Możesz również otworzyć web/index.html bezpośrednio, ale wtedy PWA nie będzie działać.

## 2. Desktop (Windows 10/11 x64)
Zainstaluj Node.js 22 lub nowsze wspierane LTS (https://nodejs.org/). Rozpakuj pakiet do np. `C:\CAD-Mechanik-EDU`. W PowerShell przejdź do katalogu zawierającego package.json:

```powershell
node -v
npm.cmd -v
npm.cmd install
npm.cmd start
```

Instalacja zależności po raz pierwszy wymaga internetu. Gotowy program używa wyłącznie lokalnych zasobów, bez PHP, lokalnego serwera HTTP i dostępu do internetu. Nie wpisuj poleceń w katalogu `web/`. Zamiast `npm` można używać `npm.cmd`, aby uniknąć blokad skryptów PowerShell.

Budowanie instalatora Windows:

```powershell
npm.cmd run dist:win
```

Wersja przenośna: `npm.cmd run dist:portable`. Wyniki będą w `dist/`. Pierwszy build pobiera narzędzia. Pakiet nie zawiera podpisu cyfrowego; Windows może pokazać ostrzeżenie SmartScreen. Nie wyłączaj zabezpieczeń systemowych. Dla Linux x64: `npm run dist:linux`; na macOS: `npm run dist:mac` (dystrybucja publiczna wymaga odpowiedniego podpisu/notaryzacji). Nie zbudowano ani nie przetestowano binariów tych platform.

## 3. Jeden silnik, dwa środowiska
- `web/`: wspólne HTML, CSS, JS, geometria, 13 misji, walidacja, DXF/SVG, PWA.
- `desktop/`: Electron, izolowany preload, natywne menu i okna plików. Protokół `cadapp://local/index.html` ładuje wyłącznie zasoby z listy dozwolonych. Renderer nie ma dostępu do Node.js. IPC ograniczone do otwierania/zapisu plików przez okna systemowe.
- `tests/`: testy plików i pomocniczy lokalny serwer.
- Projekty `*.cad-edu.json` pozostają w formacie version:1 (zgodnym z 1.0 i 1.1). Zapisz plik w jednej wersji, otwórz w drugiej. Desktop ma osobny autozapis w danych aplikacji Electron; nie jest to synchronizacja. W tej wersji nie ma serwera kont, bazy danych, automatycznych aktualizacji ani pracy wieloosobowej.

## 4. Pierwszy test po uruchomieniu
Wybierz misję 02, w konsoli wpisz kolejno:
```
RECT 0,0 100,60
CIRCLE 15,30 5
CIRCLE 85,30 5
```
Kliknij Sprawdź rysunek — powinno być 3/3. Zapisz projekt JSON, otwórz w drugim środowisku, sprawdź wynik ponownie. Wyeksportuj DXF i SVG. Zamknij i uruchom aplikację, sprawdź autozapis. W Desktop sprawdź pracę bez internetu; w WEB odłącz sieć po pełnym załadowaniu PWA. Skróty desktop: Ctrl+N, Ctrl+O, Ctrl+S, F1. Dotychczasowe skróty CAD pozostają dostępne.

## 5. Zakres i weryfikacja
Wykonano kontrolę składni JS oraz 22 testy Node (`npm test`: pliki, geometria i integracja poleceń z symulowanym DOM), wszystkie zaliczone. Środowisko testowe blokuje lokalne strony w Chromium (ERR_BLOCKED_BY_ADMINISTRATOR). Nie wykonano pełnego testu GUI, PWA ani rzeczywistego uruchomienia Electrona i budowy EXE. Pakiet to źródła, bez node_modules i pliku blokady wersji. Electron 45.6.1 jest przypięty, electron-builder ma zakres 26.x; npm install utworzy package-lock.json. Zachowaj go po udanej instalacji i używaj npm ci w następnych buildach.

DXF jest uproszczonym eksportem geometrii 2D; brak importu DWG/DXF, modelowania 3D i certyfikowanej zgodności z normami. Misje mają wymiary wyłącznie edukacyjne, nie produkcyjne.

## 6. Nowości 1.2 – silnik geometryczny
- Polilinia otwarta/zamknięta i wielokąty foremne (3–128 boków). Są zapisywane jako odcinki, a nie pojedyncze encje LWPOLYLINE, aby zachować format 1.
- OSNAP: END, MID, CEN, QUAD, INT. Przecięcia odcinków, prostokątów, okręgów i łuków, z ograniczeniem do rzeczywistej geometrii. Nie dotyczy linii wymiarowych ani pokrywających się odcinków.
- OFFSET kopiuje linię, okrąg lub łuk; MIRROR kopiuje obiekty względem dowolnej prostej; EXPLODE rozbija prostokąt na 4 odcinki.
- FILLET i CHAMFER działają na dwóch liniach o wspólnym końcu. Promień lub faza muszą mieścić się na odcinkach. Operacje zbiorcze są cofane jednym krokiem.
- DIST: długość, ΔX, ΔY i kąt w stopniach.
- Trzy nowe misje: nakrętka, zaokrąglenie narożnika, odsunięcie pierścienia.
- Parametry w oknach HTML (także w Electronie).

Próba konsoli na pustym rysunku: `LINE 0,0 40,0`, `LINE 40,0 40,40`, `FILLET 1 2 10`. Misja 08 powinna dać 3/3. `UNDO` przywraca oba odcinki. Numery obiektów zależą od projektu; sprawdź je we właściwościach. Przykład misji 07: `POLYGON 0,0 20 6` i `CIRCLE 0,0 8`.

Nie wdrożono jeszcze chmury, importu DXF, pełnego standardu poleceń IntelliCAD ani modelowania 3D.

## 7. Nowości 1.3 — Professional Command Center

- Punkty absolutne `X,Y`, względne `@dX,dY`, biegunowe `długość<kąt` od zera oraz względne biegunowe `@długość<kąt`. Stopnie CCW, oś Y w górę. Punkt odniesienia to ostatni poprawny punkt konsoli lub kliknięcia, początkowo 0,0. Nowy projekt/import resetuje punkt. UNDO/REDO nie resetuje punktu konsoli. MOVE/COPY używają wektora `dX,dY`.
- Historia 100 ostatnich poleceń (także błędnych), lokalna dla danego środowiska; strzałki góra/dół, Tab i klikalne podpowiedzi. Aliasy m.in. L, C, PL, CO, SC, TR, EX, AR, SEL.
- `SELECT 1 2`, `SELECT ALL`, `SELECT NONE`. `POINT` podaje dokładny punkt do aktywnego narzędzia rysowania, z pominięciem siatki i OSNAP.
- `SCALE 2 0,0`, `ROTATE 45 0,0`: opcjonalny środek, domyślnie 0,0. Skala dodatnia; obrót prostokąta poza wielokrotnościami 90° zamienia go na odcinki dla zachowania formatu JSON v1.
- `ARRAY RECT 3 2 25 20`: 3 kolumny, 2 wiersze, kroki X=25, Y=20. `ARRAY POLAR 0,0 6 360`: sześć pozycji łącznie z oryginałem, bez duplikatu przy pełnym obrocie; przy niepełnym kącie uwzględnia oba krańce. Kopie obracają się wraz z położeniem. Limit 500 pozycji, 10000 obiektów na projekt.
- `TRIM 1 2 START` / `EXTEND 1 2 END`: pierwsza linia jest modyfikowana na przecięciu z odcinkiem granicy, drugi obiekt nie zmienia się. Domyślnie END. Obsługa wyłącznie odcinków, bez łuków i okręgów.
- Okna parametrów dla nowych operacji i cztery misje: współrzędne względne, szyk prostokątny otworów, szyk biegunowy kołnierza, skalowanie i przedłużanie. Kontrola sprawdza geometrię, nie sposób jej wykonania.

### Przykład misji 12 — na pustym rysunku
```
CIRCLE 0,0 50
CIRCLE 35,0 4
SELECT 2
ARRAY POLAR 0,0 6 360
```
Misja 12 powinna pokazać 7/7. Jeśli projekt nie był pusty, ID otworu może być inne. Sprawdź ID we właściwościach. `UNDO` cofa cały szyk. Testy: `npm.cmd test`.

Nie jest to pełna implementacja składni komercyjnych CAD. Nie dodano jeszcze chmury ani importu DXF. Ponowna próba GUI 1.3 w Chromium została zablokowana przez ERR_BLOCKED_BY_ADMINISTRATOR; Electron i instalatory nie zostały uruchomione/zbudowane w tym środowisku.

Test HTTP: zasoby główne dostępne. Próba uruchomienia Chromium headless zakończona przekroczeniem limitu czasu; GUI niezweryfikowane.
