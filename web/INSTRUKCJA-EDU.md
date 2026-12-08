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

