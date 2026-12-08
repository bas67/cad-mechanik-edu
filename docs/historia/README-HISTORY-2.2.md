# CAD Mechanik EDU 2.2.0 – Universal Cloud Sync

## Aktualizacja z 2.1

1. Zatrzymaj zapisy i wykonaj spójną kopię bazy `cad-education.sqlite` (SQLite backup API lub `.backup`, nie sam plik przy aktywnym WAL). Zachowaj pliki i ustawienia dotychczasowego serwera.
2. Wgraj całą zawartość pakietu WEB, nie tylko JS. Wymagania: PHP 8.2+, PDO SQLite, HTTPS, `CAD_EDU_DATA_DIR` poza webroot. Zachowaj dotychczasowy katalog danych. `edu-schema.sql` dodaje jedną tabelę `cloud_sync_receipts` automatycznie; konta, klasy i projekty zostają. Instrukcje pierwszej instalacji zawiera `web/INSTRUKCJA-EDU.md`.
3. Włącz przekazywanie nagłówka Authorization do PHP (`HTTP_AUTHORIZATION`), np. zgodnie z konfiguracją Apache/FastCGI u dostawcy hostingu. Nie loguj nagłówków autoryzacji. Nie włączaj trybu deweloperskiego w produkcji.
4. Zaloguj się do `https://cad.komputerowka.pl/cloud.php`. Wygeneruj token z opisem urządzenia i potwierdź hasłem. Token jest wyświetlany jednorazowo, wygasa po 30 dniach; możesz go unieważnić w portalu.
5. W edytorze 2.2 kliknij **CAD Cloud Sync**, wklej token i połącz konto. Pierwsze połączenie wymaga internetu. W razie starego cache PWA zamknij wszystkie karty i otwórz ponownie. Nie usuwaj danych przeglądarki bez eksportu lokalnych projektów i kolejki.

## Desktop (Electron)

W katalogu z `package.json`: `npm.cmd install`, `npm.cmd start`. `npm.cmd run dist:win` buduje instalator Windows, `npm.cmd run dist:portable` wersję przenośną. PHP nie jest potrzebne lokalnie. Domyślna chmura jest ustalona na `https://cad.komputerowka.pl/cloud.php`; przy innym wdrożeniu zmień `ENDPOINT` w `desktop/sync.cjs` oraz adresy portalu w `desktop/main.cjs` przed budową. Kod klienta nie pobiera tokenu z plików projektu.

Token Electron może być zapisany przez `safeStorage` systemu operacyjnego, jeśli dostępne jest bezpieczne szyfrowanie; backend Linux `basic_text` jest odrzucany. Można nie zapamiętywać tokenu, ale wtedy po restarcie trzeba połączyć się ponownie online. Token nie jest zwracany do renderera po połączeniu. Dane kolejki pozostają w katalogu `userData/cloud-sync/account-ID.json` i są rozdzielone według ID konta. **Same pliki projektów nie są szyfrowane** — używaj indywidualnych kont systemowych i szyfrowania dysku. Rozłączenie usuwa zapamiętany token, nie usuwa kolejki. Token na serwerze unieważnia się w portalu. Uruchomiona może być jedna instancja aplikacji.

## Web / PWA

Klient działa na tym samym serwerze HTTPS, token przechowuje wyłącznie w pamięci, kolejkę w IndexedDB. Po odświeżeniu trzeba ponownie podać token online, aby odzyskać dostęp do kolejki konta. Web Locks blokuje równoczesną edycję kolejki tego samego konta w dwóch kartach. Praca edytora bez konta pozostaje dostępna, również w PWA po zainstalowaniu zasobów. Pliki kolejki w przeglądarce mogą zniknąć po usunięciu danych strony lub przy czyszczeniu przez przeglądarkę.

## Zapis i synchronizacja

- Otwórz lub narysuj projekt 2D, model 3D albo schemat elektryczny. W centrum synchronizacji wybierz typ, nazwę i **Dodaj bieżący projekt do kolejki**. Na tym etapie użytkownik jawnie wykonuje punkty zapisu; zwykłe zmiany w edytorze nadal zapisują się lokalnie, ale nie są automatycznie publikowane w chmurze.
- Przy kolejnym zapisie wybierz właściwy projekt lokalny i kliknij **Zapisz kolejną wersję bieżącego edytora**. Potwierdź, że aktualna zawartość jest właściwym projektem. Nie ma jeszcze automatycznego powiązania edytora z ID projektu. Można kontynuować bez internetu po wcześniej nawiązanej sesji (Electron z zapamiętanym tokenem również po restarcie).
- Kolejka automatycznie wysyła zapisy co 30 sekund, przy zdarzeniu online lub po naciśnięciu **Synchronizuj teraz**. Działa tylko przy uruchomionej aplikacji. Niewysłane punkty bez rozpoczętej próby wysłania są łączone w ostatni punkt, a rozpoczęte żądania są niezmienne; identyfikator zapisu pozostaje ten sam przy ponowieniu. W przypadku utraty odpowiedzi serwer zwraca wcześniej zapisane potwierdzenie bez tworzenia duplikatu.
- Pobierz listę serwera i wybierz **Pobierz do biblioteki lokalnej**. Następnie osobno otwórz pobraną kopię w odpowiednim edytorze. Nie nadpisuje to kolejki innego projektu. Przed otwarciem nowego rysunku zachowaj bieżący rysunek w pliku lub kolejce.
- Gdy serwer zmienił wersję, zapis jest blokowany (409). Porównaj numery wersji i zachowaj kopie. Możesz **Rozwiązać blokadę: zapisz jako kopię** (nowy projekt w chmurze, oryginał zachowany), a następnie pobrać oryginał. Nie ma automatycznego scalania geometrii. Zablokowany zapis można też ponowić po usunięciu przyczyny, np. limitu historii. Inne projekty w kolejce są obsługiwane niezależnie od konfliktu.
- Lokalne kopie: ostatni punkt i do trzech poprzednich. Eksport pojedynczej kopii lub całego archiwum kolejki JSON. Archiwum nie zawiera tokenu; automatyczny import całego archiwum nie jest jeszcze dostępny. Kopie można wyodrębnić z `state.projects[].latest` / `backups` do zwykłego pliku projektu. Usunięcie lokalnej kopii jest możliwe tylko bez oczekujących operacji i nie usuwa projektu serwerowego.
- Limity lokalne: 100 projektów, 100 oczekujących operacji, 20 MB całej kolejki (w tym kopie i żądania); serwer: 1 MB na projekt, 100 projektów, 25 MB na konto, 20 zachowanych wersji na projekt. W razie limitu wyeksportuj kopie, usuń niepotrzebne zsynchronizowane kopie lub zwolnij miejsce w portalu. Potwierdzenia idempotencji są zachowywane z limitem 100 000 na konto.

## Akademia CAD

Wszystkie 44 misje pozostają dostępne. Uczeń może jawnie dodać swoje lokalne najlepsze wyniki do kolejki; serwer scala je funkcją MAX i nie obniża już zapisanego wyniku. Można pobrać i wyświetlić wyniki konta z serwera. Liczba prób oraz historia lokalnych ćwiczeń pozostają lokalne; nie są scalane. Wyniki są deklarowane, ostateczne oceny przyznaje nauczyciel w portalu. Na wspólnym komputerze nie wysyłaj wyników innych osób.

## API 2.2

Autoryzacja `Authorization: Bearer TOKEN` wyłącznie HTTPS. Poprzednie API pozostaje dostępne. Klient 2.2 używa:

| Metoda | Endpoint | Dane |
| --- | --- | --- |
| GET | `cloud.php?api=identity` | ID, nazwa, rola, sync=2 |
| GET | `cloud.php?api=list` | projekty i foldery |
| GET | `cloud.php?api=get&id=1` | aktualna wersja i JSON |
| POST | `cloud.php?api=sync-save` | request_id (UUID), title, project; przy istniejącym projekcie również id i expected_revision |
| GET | `cloud.php?api=progress` | najlepsze wyniki zalogowanego ucznia |
| POST | `cloud.php?api=progress` | missions: obiekt numer misji → najlepszy wynik 0–100 |

`sync-save` zapisuje wersję i potwierdzenie w jednej transakcji SQLite. Powtórzenie identycznego żądania zwraca to samo potwierdzenie; inna treść z tym samym identyfikatorem powoduje 409. Nie zmieniaj identyfikatora przy ponawianiu po błędzie sieci. Starsze API `save` nie posiada tej gwarancji. Tokeny wygasają, mają ograniczone uprawnienia; nie przekazuj ich osobom trzecim. Dostęp do projektu sprawdzany jest po stronie serwera. Klient nie podąża za przekierowaniami HTTP.

## Testy i ograniczenia

`npm test` — 97 testów (86 poprzednich, 11 nowych). `python tests/edu-schema.test.py`, `python tests/cloud-schema.test.py`, `python tests/sync-schema.test.py` — 16 testów SQLite. `php tests/cloud-validation.test.php` — 10 testów walidacji PHP. Wszystkie zakończyły się poprawnie. Test klienta używa symulowanego API; test magazynu tokenów używa atrap `safeStorage`, nie rzeczywistego magazynu systemowego. Brak PDO SQLite w środowisku testowym uniemożliwia pełny test PHP przez HTTP. Nie zbudowano instalatora, nie zweryfikowano rzeczywistego połączenia z serwerem, magazynu systemowego ani pełnej pracy Electron/PWA offline. Przed wdrożeniem na prawdziwych kontach uczniów sprawdź dwoma kontami izolację danych, utratę sieci po zapisie, restart, konflikt wersji, wygaśnięcie tokenu i przywracanie kopii. Projekty mają zastosowanie edukacyjne.

Dalszy etap 2.3: centrum aktualizacji aplikacji desktopowej, podpisy i kontrola integralności paczek, kanał aktualizacji, bezpieczne zachowanie lokalnych danych.
