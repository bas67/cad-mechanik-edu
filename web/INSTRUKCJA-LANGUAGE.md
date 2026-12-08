# CAD Mechanik EDU 2.5.0 — International Language Center

Aktualizacja pełnego projektu 2.4.0 (Web + Electron). Silnik CAD, schematy, 3D, DXF, chmura, synchronizacja, egzaminy, konta i baza danych pozostają bez zmian funkcjonalnych.

## Język
W głównym edytorze wybierz Polski, English lub Deutsch. Zmiana języka wymaga potwierdzonego przeładowania aplikacji. Najpierw zapisz pracę; przeładowanie resetuje niezapisaną historię cofania i może wymagać ponownego połączenia z chmurą w Web. Zmiana jest blokowana podczas aktywnego treningu. W portalu szkolnym wybierz język w górnym pasku. Preferencja przeglądarkowa jest zapamiętana w localStorage oraz w ciasteczku `cad_lang` (nie jest to ciasteczko autoryzacyjne). Electron zachowuje lokalną preferencję; portal w zewnętrznej przeglądarce ma odrębną preferencję. Domyślny język to polski.

## Zakres
- Główne przyciski i narzędzia CAD 2D, podstawowe etykiety okien i dialogów; nazwy generatorów części, symboli elektrycznych i brył 3D.
- 44 misje: nazwy i pełna treść instrukcji PL/EN/DE; identyfikatory oraz kryteria pozostają identyczne.
- 36 pytań szkolnych i 12 treningowych wraz z odpowiedziami w trzech językach. Klucze egzaminów szkolnych są po stronie PHP. Nowo rozpoczęty egzamin zapisuje pytania w wybranym języku; starsze podejście zachowuje zapisane pytania. Nie zmieniaj języka podczas egzaminu.
- Instrukcje trzech zadań praktycznych, podstawowy interfejs portalu edukacyjnego, chmury, panelu aktualizacji, egzaminów oraz drukowanych certyfikatów. Nazwy nadane przez użytkownika nie są tłumaczone.
- F1: 9 sekcji angielskiego i niemieckiego przewodnika oraz słownik 12 poleceń, z zachowaniem pełnej polskiej dokumentacji. Polecenia CAD i ich aliasy pozostają wspólne we wszystkich językach (np. LINE, CIRCLE, DIMH, EXTRUDE). Separator dziesiętny w konsoli jest zgodny z dotychczasową składnią: kropka.
- Część starszych dynamicznych komunikatów, opisów, walidacji, raportów, kryteriów kontroli misji, menu natywnego Electron oraz pełna referencja F1 pozostają po polsku. Jest to rozszerzenie wielojęzyczne, nie zakończona lokalizacja wszystkich ekranów.

## Architektura tłumaczeń
`web/locale-data.js`: słownik klienta, dane misji i skrócona pomoc. `web/locale.js`: wybór języka, fallback PL, prezentacja. `web/locale-server.php` i `web/locale-server-data.php`: słownik serwera i wybór języka z walidowanego ciasteczka. Tłumaczenia szkolnego banku pozostają poza paczką zasobów desktopowych i cache PWA. Edycja słownika nie wymaga zmian geometrii ani schematu SQLite. Klucze słownika stanowią oryginalne ciągi polskie, wartości `en` i `de`. Dla nowego języka trzeba rozszerzyć listę dozwolonych języków w JS/PHP, selektory oraz dane; nie zmieniać identyfikatorów misji, poleceń ani wartości formularzy.

## Wdrożenie Web
1. Zabezpiecz istniejącą bazę SQLite, pliki projektów i konfigurację, w tym katalog releases/ oraz publiczny klucz aktualizacji. Nie kasuj prywatnego katalogu danych ani pamięci przeglądarki.
2. Rozpakuj WEB do katalogu subdomeny `cad.komputerowka.pl`, aktualizując wszystkie pliki (również locale*.js, locale*.php i sw.js). Nie udostępniaj plików PHP jako tekstu; wymagane PHP 8.2+, PDO SQLite oraz HTTPS dla portalu. Szczegóły konfiguracji w INSTRUKCJA-EDU.md, INSTRUKCJA-CLOUD.md, INSTRUKCJA-SYNC.md, INSTRUKCJA-UPDATE.md i INSTRUKCJA-EXAM.md. Nie ma nowej migracji SQLite.
3. Zamknij poprzednie karty i ponownie uruchom PWA. Sprawdź wersję 2.5.0. Przełącz język, uruchom każdą pracownię i sprawdź zapis projektu. Przetestuj egzamin na koncie testowym.

## Electron
Z katalogu głównego projektu: `npm.cmd install`, `npm.cmd start`. Budowa Windows: `npm.cmd run dist:win`; portable: `npm.cmd run dist:portable`. Linux: `npm run dist:linux`; macOS: `npm run dist:mac` w odpowiednim środowisku. Zachowano konfigurację zależności z 2.4.0 oraz mechanizm podpisanych aktualizacji. Do produkcji skonfiguruj własny klucz wydawcy według instrukcji. Nie dołączamy gotowych instalatorów.

## Testy
`npm test` — 120 testów Node, w tym 6 nowych. `python tests/*schema.test.py` (uruchom każdy skrypt oddzielnie) — 21 testów SQLite. `php tests/locale-validation.test.php` — 11 nowych sprawdzeń, łącznie z 28 wcześniejszymi sprawdzeniami PHP: 39. Kontrola składni PHP i JavaScript oraz HTTP zasobów lokalizacji. Brak PDO SQLite uniemożliwia pełny test portalu. Nie wykonano testów instalatora ani rzeczywistej aktualizacji Electron. Testy automatyczne nie zastępują testów wdrożeniowych i korekty językowej przez specjalistę.

## Następny etap
2.6.0 — Team Collaboration: zespoły projektowe, udostępnianie z rolami, komentarze i recenzje, kontrola wersji oraz bezpieczna współpraca asynchroniczna. Edycja jednoczesna wymaga dodatkowego mechanizmu konfliktów.
