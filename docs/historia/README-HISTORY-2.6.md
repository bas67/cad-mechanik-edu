# CAD Mechanik EDU 2.6.0 — Team Collaboration Center

Aktualizacja pełnego projektu 2.5.0 (Web + Electron). Zachowano CAD 2D/3D, elektrotechnikę, 44 misje, egzaminy, prywatną chmurę, kolejkę synchronizacji, centrum aktualizacji i dotychczasową lokalizację PL/EN/DE.

## Zespoły
Portal `teams.php` jest dostępny z centrum edukacyjnego, również przyciskiem Zespoły CAD w aplikacji Electron (otwiera przeglądarkę domyślną). Logowanie odbywa się w istniejącym portalu szkolnym. Nauczyciel tworzy zespół w swojej klasie, następnie dodaje uczniów tej klasy i nadaje im role. Administrator zarządza kontami, ale nie otrzymuje automatycznego dostępu do dokumentacji zespołu.

- Nauczyciel: skład i role zespołu, foldery, projekty, zadania, recenzje i eksport CSV.
- Projektant: odczyt, komentarze, tworzenie folderów/projektów i kolejnych wersji, przenoszenie projektów, zmiana statusu własnych zadań.
- Recenzent (uczeń): odczyt i komentarze, zmiana statusu własnych zadań, bez zapisu geometrii.
- Usunięcie członka lub blokada konta powoduje utratę dostępu na serwerze. Wcześniej pobranych plików nie można zdalnie usunąć.

## Przepływ pracy
1. Projektant tworzy rysunek CAD 2D, model 3D lub schemat elektryczny i eksportuje projekt JSON z odpowiedniego edytora. W portalu zespołu dodaje plik z nazwą i folderem.
2. Kolejny członek pobiera konkretną wersję (numer znajduje się w nazwie pliku), otwiera plik w odpowiednim edytorze, zapisuje swoją pracę jako JSON.
3. W portalu wybiera Wgraj nową wersję, podaje numer wersji **pobranego** pliku (nie numer najnowszej wersji, jeżeli pracował na starszej). Serwer odrzuca konflikt. Lokalny plik pozostaje bez zmian; należy pobrać nową wersję i ręcznie wprowadzić zmiany.
4. Komentarze odnoszą się do konkretnej wersji. Nauczyciel może zatwierdzić bieżącą wersję lub skierować ją do poprawy. Recenzja jest jednorazowa dla wersji; następna wersja wymaga nowej recenzji. Zatwierdzenie nie blokuje kolejnych wersji i nie jest oficjalną oceną egzaminacyjną.
5. Nauczyciel przydziela zadania z terminem. Uczeń zmienia status własnego zadania (do wykonania / w trakcie / ukończone). Raport CSV zadań i historia ostatnich 100 zdarzeń dostępne w portalu (raport tylko nauczycielowi).

Przestrzeń zespołowa jest oddzielona od prywatnej chmury. Wymiana projektów odbywa się przez pliki JSON, bez automatycznej synchronizacji zespołowej i bez jednoczesnej edycji. Nie ma scalania geometrii ani blokad pliku. Zespoły są dostępne online; edytor pozostaje offline. Nowy portal jest po polsku, przycisk wejścia w edytorze jest PL/EN/DE. Poprzednie ograniczenia lokalizacji pozostają.

## Limity i ochrona
30 zespołów na klasę; 50 folderów, 100 projektów, 500 zadań i 50 MB historii plików na zespół; do 30 wersji na projekt; 1 MB na plik; 500 komentarzy na projekt (pokazywane ostatnie 100). Brak funkcji usuwania projektów i wersji zespołowych w tej wersji, dlatego przy osiągnięciu limitu należy zwrócić się do administratora. Historia aktywności jest rejestrem operacji, nie rejestrem audytowym odpornym na modyfikację przez administratora bazy. Użyto kontroli uprawnień po stronie serwera, CSRF, zapytań parametryzowanych, transakcji BEGIN IMMEDIATE, weryfikacji SHA-256 przy pobieraniu i walidacji struktury projektów z CAD Cloud. Walidacja plików nie jest pełną kontrolą geometrii. Raport CSV zabezpiecza przed typową interpretacją formuł. Dane nie są szyfrowane w bazie; zapewnij odpowiednią ochronę serwera i kopii. Należy ustalić szkolne zasady retencji oraz dostęp do danych przed wdrożeniem dla uczniów.

## Wdrożenie
Zrób kopię istniejącej bazy SQLite (przy zatrzymanym zapisie lub za pomocą mechanizmu backup SQLite), konfiguracji oraz katalogu releases i kluczy publicznych. Wgraj cały pakiet WEB do subdomeny `cad.komputerowka.pl`. PHP 8.2+, PDO SQLite, HTTPS, katalog danych poza webroot (`CAD_EDU_DATA_DIR`). Migracja dodaje dziewięć tabel `team_*` w `edu-schema.sql`, bez usuwania starych danych. Szczegóły instalacji poprzednich modułów w INSTRUKCJA-*.md. Zamknij poprzednie karty/PWA i ponownie uruchom aplikację. Przetestuj na kontach testowych: własna i obca klasa, projektant i recenzent, konflikt wersji, cofnięcie dostępu, komentarz i recenzja, zadania, raport.

Electron: w katalogu package.json `npm.cmd install`, `npm.cmd start`. Budowanie `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Linux/macOS analogicznie wg package.json. Zachowano dotychczasowe zależności i konfigurację aktualizacji podpisanych. Klucz publiczny wydawcy trzeba skonfigurować przed budowaniem wersji produkcyjnej. Nie dołączono instalatora.

## Weryfikacja
- `npm test`: 120/120 testów Node (regresja).
- Każdy `tests/*schema.test.py` oddzielnie: 29/29 testów SQLite, w tym 8 nowych.
- `php tests/team-validation.test.php`: 14 nowych sprawdzeń funkcji uprawnień i wersji, razem z wcześniejszymi 39 sprawdzeniami PHP: 53. `php -l` wszystkich plików PHP; kontrola składni zmienionych JS/CJS.
- W tym środowisku brak PDO SQLite, zatem nie przeprowadzono pełnego testu HTTP logowania i operacji zespołowych. Testy SQLite i funkcji PHP są niezależne, nie zastępują integracji. Nie uruchomiono Electron ani nie zbudowano EXE. Nie wykonano testu graficznego.

## Następny etap
2.7 — Professional Help Center: uporządkowana pomoc F1, wyszukiwanie, kontekstowe instrukcje narzędzi, podręcznik i materiały dla nauczycieli, samouczki oraz uzupełnianie lokalizacji.
