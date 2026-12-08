> Dokumentacja historyczna CAD Cloud 2.1. Aktualna instrukcja synchronizacji: INSTRUKCJA-SYNC.md.

# CAD Mechanik EDU 2.1.0 — CAD Cloud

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
