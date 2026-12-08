# CAD Mechanik EDU 2.7.1 — Professional Help Center (odświeżony interfejs)

Pełna aktualizacja 2.6.0: CAD 2D/3D, elektrotechnika, 44 misje, egzaminy, chmura, synchronizacja, zespoły oraz aktualizacje Electron pozostają w projekcie. Nowe centrum pomocy w stylistyce Windows 11 działa lokalnie i offline. 25 tematów PL/EN/DE, 57 poleceń, 6 ilustracji, 4 samouczki (5 kroków każdy) i 3 scenariusze lekcji. Szczegóły: `web/INSTRUKCJA-HELP.md`. Podręczniki w `web/HANDBOOK-PL.md`, `HANDBOOK-EN.md`, `HANDBOOK-DE.md`. Starsza pomoc polska pozostaje dostępna.

## Instalacja i aktualizacja WEB
Zrób kopię bazy SQLite, projektów, konfiguracji i katalogu releases. Wgraj pełną zawartość `web/` do cad.komputerowka.pl; pakiet WEB zawiera już tę zawartość w katalogu głównym archiwum. Bez migracji bazy. Portal wymaga PHP 8.2+, PDO SQLite, HTTPS, prywatnego katalogu danych. Zachowaj istniejące ustawienia i klucze aktualizacji. Instrukcje poprzednich modułów w `web/INSTRUKCJA-*.md`, pełna historia w README-HISTORY-*.md. Zamknij stare karty/PWA i ponownie uruchom, sprawdź wersję 2.7.1. Nie usuwaj danych przeglądarki bez kopii projektów.

## Electron
W katalogu `package.json`: `npm.cmd install`, `npm.cmd start`. Budowa: `npm.cmd run dist:win` albo `npm.cmd run dist:portable`. Linux/macOS wg package.json. Zachowano dotychczasowe zależności i konfigurację aktualizacji; produkcyjny klucz publiczny wydawcy skonfiguruj zgodnie z INSTRUKCJA-UPDATE.md. Brak gotowych instalatorów. Statyczny test Web: `npm run web`.

## Testy i ograniczenia
`npm test`: 128/128 testów Node (120 poprzednich, 8 nowych). Nowe testy sprawdzają katalog tematów i poleceń, tłumaczenia, wyszukiwanie, kontekst, aliasy i zgodność zasobów. Pełny test graficzny Chromium został zablokowany (ERR_BLOCKED_BY_ADMINISTRATOR). Nie testowano zainstalowanego Electrona ani kompilacji EXE. Brak PDO SQLite w PHP uniemożliwia pełny test portalu. Samouczki nie wykonują poleceń, nie weryfikują geometrii i nie zapisują postępów po restarcie. Nowe centrum w trzech językach nie oznacza pełnego przetłumaczenia starszych paneli i komunikatów. Instrukcje są dydaktyczne, nie dokumentacją zgodności z normami produkcyjnymi.

## Następny etap
2.8.0 — Professional SEO & Promotion: indeksowalna strona informacyjna, metadane, dane strukturalne, mapa witryny, Open Graph, dostępność i materiały promocyjne, bez indeksowania prywatnych paneli.
