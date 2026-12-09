# CAD Mechanik EDU 2.13.0 – wdrożenie w szkole (krok po kroku)

Kolejność: **serwer → klucz wydawcy → (podpis cyfrowy) → wydanie → pracownia**.
Czas: ok. 1–2 godziny za pierwszym razem, potem każde wydanie to jedno polecenie.

---

## 1. Serwer cad.komputerowka.pl (portal szkolny, chmura, egzaminy, aktualizacje)

Przetestowane na PHP 8.3 + PDO SQLite: instalacja administratora, konta, klasy, kody, zadania,
oddawanie i ocenianie prac, raporty CSV, import postępów, egzaminy z praktyką, certyfikaty
i publiczna weryfikacja, CAD Cloud (foldery, wersje, udostępnianie), synchronizacja edytora
tokenem między dwoma urządzeniami, zespoły (role, wersje, konflikt, recenzje, zadania) oraz
publikacja podpisanej aktualizacji i jej weryfikacja przez klienta desktopowego.

1. Hosting: PHP 8.2+, rozszerzenia `pdo_sqlite` i `openssl`, **HTTPS**, upload ≥ 1 MB.
2. Utwórz katalog danych **poza** `public_html`, np. `/home/KONTO/cad-data` (uprawnienia 700).
3. Zmienne środowiskowe PHP (panel hostingu / PHP-FPM / `.user.ini` nie wystarczy – muszą być widoczne przez `getenv`):
   - `CAD_EDU_DATA_DIR=/home/KONTO/cad-data`
   - `CAD_EDU_SETUP_KEY=` losowe 64 znaki (`openssl rand -hex 32`) – tylko na czas instalacji
   - `CAD_UPDATE_PUBLIC_KEY=/home/KONTO/cad-data/update-public.pem` (po kroku 2)
4. Wgraj zawartość pakietu WEB do katalogu subdomeny – **razem z plikami `.htaccess`**
   (przekazują nagłówek Authorization do PHP; bez tego CAD Cloud Sync nie zadziała na Apache/FastCGI).
5. Otwórz `https://cad.komputerowka.pl/edu.php`, utwórz administratora, potem **usuń `CAD_EDU_SETUP_KEY`**.
6. Sprawdź na koncie testowym: logowanie, klasa, oddanie projektu, CAD Cloud → token → edytor → CAD Cloud Sync.

Uwaga – serwer za proxy (np. Cloudflare „Flexible SSL”): PHP musi widzieć `$_SERVER['HTTPS']=on`,
inaczej feed aktualizacji zwraca 403, a portal odrzuca logowanie. Ustaw „Full (strict)” SSL albo
przekazanie HTTPS w konfiguracji serwera (aplikacja celowo nie ufa nagłówkom X-Forwarded-*).

### Hosting z ograniczeniem `open_basedir`

Jeśli portal pokazuje `open_basedir restriction in effect … is not within the allowed path(s)`, hosting pozwala PHP
pracować tylko w katalogu strony. **Docelowo** dopisz katalog danych do `open_basedir` w panelu albo poproś o to pomoc techniczną.

**Tymczasowo** (Apache/LiteSpeed) baza może leżeć w podkatalogu strony:

1. Utwórz katalog o losowej nazwie zaczynającej się od `_` (min. 8 znaków po nim), np. `_dane-k7q2m9xw4tr8hn3p`, uprawnienia 700.
2. W `.htaccess`:
   ```
   SetEnv CAD_EDU_DATA_DIR /home/KONTO/public_html/cad/_dane-TWOJA_NAZWA
   SetEnv CAD_EDU_DATA_IN_WEBROOT 1
   ```
3. Portal sam zakłada w tym katalogu `.htaccess` z `Require all denied` i pusty `index.html` (bez nich nie startuje),
   a administrator widzi ostrzeżenie o trybie tymczasowym.
4. **Sprawdź:** `https://twoj-adres/_dane-TWOJA_NAZWA/cad-education.sqlite` musi zwracać **403**.
5. Po zmianie `open_basedir` przenieś `cad-education.sqlite` (i ewentualne `-wal`, `-shm`) poza `public_html`,
   zmień `CAD_EDU_DATA_DIR` i usuń `CAD_EDU_DATA_IN_WEBROOT`.

Na nginx tego trybu nie używaj (brak `.htaccess`); dodaj `location ~ /_ { deny all; }` albo trzymaj dane poza webroot.

## 2. Klucz wydawcy aktualizacji (jednorazowo, na Twoim komputerze)

```powershell
cd <katalog z package.json>
npm.cmd install
.\tools\wydanie-windows.ps1 -NowyKlucz D:\CAD-Release-Keys
```

- `private.pem` – na zaszyfrowany pendrive / dysk offline + kopia zapasowa. Utrata = trzeba ręcznie
  rozdać nową wersję wszystkim; wyciek = ktoś mógłby podpisać fałszywą aktualizację.
- `public.pem` – skrypt wbudował go w program; wgraj go też na serwer do katalogu danych (krok 1.3).

Pierwsza wersja z kluczem musi zostać zainstalowana ręcznie (aktualizacje działają od następnej).

## 3. Podpis cyfrowy Authenticode (zalecany dla szkół)

Bez podpisu Windows SmartScreen pokazuje „Nieznany wydawca”, a część szkolnych zasad grupy
blokuje niepodpisane instalatory. Polski wystawca Certum (Asseco):

| Produkt | Dla kogo | Uwagi |
|---|---|---|
| Open Source Code Signing | osoba fizyczna, projekt open source | najtańszy; w certyfikacie „Open Source Developer, imię nazwisko” |
| Standard Code Signing (w chmurze SimplySign lub na karcie) | osoba / firma (JDG) | w certyfikacie imię i nazwisko lub nazwa firmy |
| EV Code Signing | firma / organizacja | najszybsza reputacja SmartScreen, najdroższy |

Od 27.02.2026 pojedynczy certyfikat Code Signing jest ważny maks. 459 dni (dłuższe pakiety wymagają
bezpłatnego ponownego wydania). Klucz jest zawsze na karcie lub w chmurze (SimplySign) – nie ma już
plików PFX z kluczem dla nowych certyfikatów.

Po aktywacji (SimplySign Desktop zalogowany) odczytaj odcisk certyfikatu:
```powershell
Get-ChildItem Cert:\CurrentUser\My -CodeSigningCert | Format-List Subject,Thumbprint,NotAfter
```
i przekaż go skryptowi parametrem `-CertOdcisk`. Potrzebny `signtool.exe` z Windows SDK
(`winget install Microsoft.WindowsSDK.10.0.26100`). Znacznik czasu: `http://time.certum.pl`.

## 4. Wydanie (każda nowa wersja)

1. Zmień `version` w `package.json` (np. 2.7.2), opisz zmiany w `zmiany.txt` (UTF-8).
2. Windows:
   ```powershell
   .\tools\wydanie-windows.ps1 -Klucze D:\CAD-Release-Keys -Notatki .\zmiany.txt -CertOdcisk <ODCISK>
   ```
   Wynik w `dist\wydanie\`: instalator użytkownika, instalator pracowni, plik i manifest aktualizacji,
   skrypty pracowni, `SHA256SUMS.txt`. Bez certyfikatu pomiń `-CertOdcisk`.
3. Linux: `tools/wydanie-linux.sh ~/CAD-Release-Keys zmiany.txt` (AppImage, .deb, manifest).
4. Publikacja aktualizacji: wgraj `CAD-Mechanik-EDU-<wersja>-win32-x64.exe` (i AppImage) przez SFTP
   do `releases/`, potem `edu.php` → **Publikowanie podpisanych aktualizacji** → wybierz manifest JSON.
   Serwer sprawdza podpis, rozmiar, SHA-256 i to, czy wersja jest nowsza. Klient odrzuca podmienione pliki.

Jeśli nie masz NSIS: `winget install NSIS.NSIS`.

## 5. Pracownia komputerowa

Instalator `…-Setup-AllUsers-x64.exe`: Program Files, skróty dla wszystkich kont, wymaga administratora.
Projekty i ustawienia każdego ucznia zostają w jego profilu (`%APPDATA%\CAD Mechanik EDU`).

| Sposób | Polecenie |
|---|---|
| Ręcznie na jednym komputerze | uruchom `…-Setup-AllUsers-x64.exe` |
| Cicho | `…-Setup-AllUsers-x64.exe /S` (bez ikony na pulpicie: `/S /NODESKTOP`, inny katalog: `/S /D=C:\Programy\CAD`) |
| Udział sieciowy / skrypt startowy GPO | połóż instalator obok `instaluj-pracownia.cmd` i uruchom skrypt jako administrator (lub jako skrypt startowy komputera). Pomija komputery, które mają już tę wersję; log w `C:\ProgramData\CAD-Mechanik-EDU-instalacja.log` |
| Zdalnie, wiele komputerów (WinRM) | `.\instaluj-zdalnie.ps1 -PlikListy komputery.txt -Instalator .\CAD-Mechanik-EDU-2.13.0-Setup-AllUsers-x64.exe` – raport CSV |
| Deinstalacja | `odinstaluj-pracownia.cmd` lub `"…\Odinstaluj CAD Mechanik EDU.exe" /S` |

Komputery z zamrażaniem dysku (Deep Freeze, Reborn): instaluj w trybie „odmrożonym”,
a projekty uczniów zapisuj na dysku sieciowym lub w CAD Cloud.

Linux w pracowni: `sudo apt install ./CAD-Mechanik-EDU-2.13.0-linux-amd64.deb` (dla wszystkich kont).
