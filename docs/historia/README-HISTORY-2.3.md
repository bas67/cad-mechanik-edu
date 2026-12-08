# CAD Mechanik EDU 2.3.0 – Desktop Update Center

Wersja oparta na pełnym kodzie 2.2.0; zachowuje CAD 2D/3D, elektrotechnikę, 44 misje, portal PHP/SQLite i synchronizację. Instrukcje dotychczasowych funkcji: `README-HISTORY-2.2.md`, `README-HISTORY-2.1.md`, `web/INSTRUKCJA-*.md`.

## 1. Aktualizacja Web i desktop

- Zatrzymaj zapisy i wykonaj spójną kopię bazy SQLite oraz katalogu serwera. Wgraj zawartość Web do `https://cad.komputerowka.pl/`. Zachowaj katalog danych i konfigurację, w tym dotychczasowe pliki instalatorów. Nie nadpisuj katalogu `releases/` pustym katalogiem i nie usuwaj istniejących projektów. Nie ma nowej migracji SQL dla 2.3. Aktywne manifesty są osobnymi plikami w prywatnym katalogu `CAD_EDU_DATA_DIR/updates`.
- Desktop: `npm.cmd install`, `npm.cmd start`. `npm.cmd run dist:win` (NSIS x64), `npm.cmd run dist:portable`, `npm.cmd run dist:linux` (AppImage x64), `npm.cmd run dist:mac` (DMG, architektura zależy od komputera/parametrów budowy). Zachowano `appId`, nazwę aplikacji, protokół `cadapp://local` i klucze lokalnego zapisu. Nie jest to gotowy instalator.
- PWA: nowa wersja cache 2.3.0. Zamknij wszystkie karty i ponownie uruchom aplikację. Nie usuwaj danych strony bez kopii projektów i kolejki.

## 2. Konfiguracja wydawcy (jednorazowa)

**Domyślnie aktualizacje są wyłączone: w archiwum celowo nie ma klucza wydawcy ani przykładowego klucza prywatnego.** Pierwsza wersja 2.3 z własnym przypiętym kluczem musi zostać zbudowana i zainstalowana ręcznie. Właściciel projektu sam generuje klucz na zaufanym komputerze. Nie pobieraj klucza z serwera w czasie działania aplikacji; właśnie jego przypięcie w instalatorze zapewnia niezależną kontrolę podpisu.

PowerShell, w katalogu zawierającym package.json:

```powershell
node tools/release.cjs keygen C:\CAD-Release-Keys
Copy-Item C:\CAD-Release-Keys\public.pem desktop\update-public.pem
npm.cmd install
npm.cmd run dist:win
```

Katalog kluczy musi być nowy i poza repozytorium i webroot. Klucz prywatny `private.pem` jest niezabezpieczony hasłem: przechowuj offline na szyfrowanym nośniku z ograniczonym dostępem, z bezpieczną kopią zapasową. Na Windows ustaw również odpowiednie ACL katalogu. Nigdy nie wgrywaj klucza prywatnego na serwer ani nie dodawaj go do instalatora, repozytorium lub archiwum. Publiczny `public.pem` skopiuj również na serwer do prywatnego katalogu (np. `/home/u/cad-data/update-public.pem`) i ustaw zmienną środowiskową PHP `CAD_UPDATE_PUBLIC_KEY` na tę ścieżkę. Wymagania serwera jak 2.2 oraz PHP OpenSSL. Klient korzysta z `https://cad.komputerowka.pl/`; przy innym wdrożeniu zmień `BASE` w `desktop/update-service.cjs` przed kompilacją.

## 3. Publikacja następnej wersji

Przykład dla przyszłego 2.4.0, Windows x64 (nie jest to wydanie do pobrania w tym archiwum):

1. Zmień wersję aplikacji w `package.json` i metadane interfejsu. Buduj instalator na zaufanym komputerze z tym samym przypiętym kluczem. Sprawdź jego działanie. Opcjonalnie podpisz binarium certyfikatem systemowym (Authenticode / Apple Developer ID); zrób to **przed** podpisaniem manifestu.
2. Zmień nazwę gotowego instalatora na dokładnie `CAD-Mechanik-EDU-2.4.0-win32-x64.exe`. Dla innych platform: `linux-x64.AppImage`, `darwin-x64.dmg`, `darwin-arm64.dmg` w tej samej konwencji. Nie podmieniaj zawartości istniejącego pliku wydania.
3. Przygotuj tekst zmian (UTF-8, max 8000 bajtów), np. `release-notes.txt`. Podpisz manifest offline:

```powershell
node tools/release.cjs sign C:\CAD-Release-Keys\private.pem stable 2.4.0 win32-x64 dist\CAD-Mechanik-EDU-2.4.0-win32-x64.exe release-notes.txt release-2.4.0-win.json
```

4. Przez SFTP wgraj instalator do `webroot/releases/`. Na serwerze wyłącz listowanie katalogu i wykonywanie skryptów w tym katalogu. Pliki instalatorów są publiczne, bez danych uczniów. Sprawdź HTTPS, poprawny MIME i brak przekierowań.
5. Zaloguj się jako administrator w `edu.php`, wejdź w **Publikowanie podpisanych aktualizacji** (`updates-admin.php`). Wybierz manifest JSON i opublikuj. Serwer weryfikuje podpis RSA, rozmiar i SHA-256 instalatora oraz rosnącą wersję kanału/platformy. Manifest jest zapisany atomowo poza webroot. Nie wymaga wgrywania klucza prywatnego przez panel.
6. Klient pobiera `update-feed.php?channel=stable&target=win32-x64`. Brak wydania zwraca HTTP 404. Endpoint jest publiczny, bez tokenów, a komunikacja wymaga HTTPS.

Stable przyjmuje wyłącznie X.Y.Z; Beta przyjmuje także X.Y.Z-beta.N. Każdy kanał ma osobny aktywny manifest na platformę. W obu kanałach numer musi rosnąć. Klient nie pobierze wersji równej lub niższej niż zainstalowana. Nie ma automatycznego kanału zamiany klucza, odwołania podpisu ani ochrony przed odtworzeniem starego manifestu nowszego od zainstalowanej wersji; w razie utraty klucza trzeba dystrybuować nową zaufaną wersję ręcznie. Podpis manifestu nie zastępuje podpisu systemowego instalatora.

## 4. Obsługa użytkownika

- Kliknij **Aktualizacje** (także w menu Pomoc w Electron). Wybierz Stable/Beta, sprawdź dostępność i przeczytaj podpisaną historię zmian. Możesz włączyć sprawdzanie przy uruchamianiu (domyślnie wyłączone). Gdy jest nowa wersja, przycisk otrzymuje oznaczenie.
- Kliknij **Pobierz i zweryfikuj**. Klient akceptuje tylko podpisane metadane przypiętego klucza RSA 3072+ i pakiet z właściwą nazwą, platformą, kanałem, rozmiarem oraz SHA-256. HTTPS, bez przekierowań, limit 512 MiB i sześć lokalnych pakietów. Pliki nie są wykonywane automatycznie. Częściowe pobranie jest usuwane po błędzie; po nagłym przerwaniu procesu mogą pozostać katalogi `.partial-*`, które można usunąć ręcznie po zamknięciu CAD.
- Zrób kopię lokalną, kliknij **Pokaż instalator** przy zweryfikowanej pozycji i zamknij CAD. Uruchom odpowiedni instalator samodzielnie. Linux: nadaj prawo uruchamiania zweryfikowanemu AppImage, macOS: standardowa instalacja DMG. Nie wyłączaj ochrony systemowej. Wersja portable nie ma automatycznej podmiany pliku EXE; wymień ją ręcznie przy zamkniętym CAD.
- Pakiety pozostają w `userData/verified-updates`. Starszy pakiet może służyć do ręcznego powrotu do wcześniejszego wydania, o ile został wcześniej pobrany, jest zgodny z systemem, a instalator dopuszcza downgrade. Nie ma automatycznego rollbacku ani gwarancji zgodności danych ze starszą aplikacją. Nie usuwaj profilu użytkownika. Jeśli poprzedniej wersji nie pobrano, zachowaj własny oryginalny instalator.

## 5. Kopie i odzyskiwanie

Przycisk **Zapisz kopię lokalną** zapisuje w wybranym miejscu JSON z aktualnymi projektami 2D/3D/elektrycznymi, wynikami, znanymi kluczami lokalnego zapisu i kolejkami `account-ID.json` z katalogu `cloud-sync`. Tokeny (`auth.enc`) i hasła nie są włączane. Kopia nie jest szyfrowana i może zawierać dane szkolne. Nie zastępuje kopii całego profilu, osobno zapisanych dokumentów ani kopii bazy na serwerze. Wykonaj ją, gdy nie trwa synchronizacja i przed ręczną instalacją. Dla pełnej kopii profilu zamknij CAD i zabezpiecz katalog `userData` (wrażliwe dane, dostęp tylko uprawnionych osób). Nie kopiuj profilu na cudze konto.

Odzyskiwanie: narzędzie pomocnicze wyodrębnia projekty i kolejki do **nowego** katalogu:

```powershell
node tools/extract-backup.cjs C:\Kopie\CAD-backup.json C:\Kopie\CAD-Odzyskane
```

Otwórz projekty w odpowiednich modułach, wyniki można zaimportować do portalu szkolnego. Przywracanie kolejki jest ręczne: zamknij CAD, zabezpiecz obecne `cloud-sync`, zweryfikuj właściwy identyfikator konta i w razie konieczności przywróć odpowiedni `account-ID.json`. Nie przywracaj ślepo starszej kolejki, ponieważ mogła już zostać wysłana. Nie ma automatycznego scalania kopii.

## 6. Testy i ograniczenia

`npm test` uruchamia 110 testów Node, w tym 13 nowych (jeden integracyjny test PHP OpenSSL). Testy używają kluczy generowanych w pamięci, testowych danych i symulowanego HTTP, nie prawdziwych instalatorów. Testy PHP/SQLite 2.2 są oddzielne; dostępność PDO SQLite zależy od serwera. Nie skompilowano instalatorów, nie testowano realnego aktualizowania aplikacji, działania systemowego GUI Electron, panelu admin przez prawdziwe HTTPS ani wydania podpisanego produkcyjnym kluczem. Przed wdrożeniem szkolnym wykonaj test aktualizacji na kopii profilu i test end-to-end na serwerze. Narzędzia kluczy i publikacji znajdują się tylko w pełnym pakiecie źródłowym; wersja WEB zawiera panel publikacji i endpoint.
