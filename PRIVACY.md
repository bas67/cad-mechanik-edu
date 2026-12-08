# Privacy policy / Polityka prywatności

**This program will not transfer any information to other networked systems unless specifically requested
by the user or the person installing or operating it.**

## Desktop application (Windows, Linux)

- No telemetry, analytics, advertising, crash reporting or automatic background connections.
- Projects and settings are stored only on the computer (`%APPDATA%\CAD Mechanik EDU`, `~/.config/CAD Mechanik EDU`).
- **Update centre** – connects to `https://cad.komputerowka.pl/update-feed.php` only when the user clicks
  *Check for updates*, or at program start if the user has enabled the option *Check at program start*
  (off by default). Sent: application version, platform (e.g. `win32-x64`) and channel (`stable`/`beta`),
  plus the usual technical data of any HTTPS request (IP address). Downloaded installers are verified with
  SHA-256 and an RSA publisher signature before they can be opened.
- **CAD Cloud Sync** – active only after the user pastes their own access token. While connected, the user's
  projects are synchronised with the school portal chosen by the user. *Disconnect* removes the token from the device
  (local copies stay on the device).

## Web version and school portal (self-hosted)

- The editor works without an account; drawings stay in the browser's local storage.
- The optional school portal (`edu.php`) stores the data entered by its users – login, display name,
  class membership, submitted projects, grades, exam answers, cloud projects and team comments – in an SQLite
  database operated by the school or teacher who hosts it. That operator is the data controller.
  Passwords are stored as hashes; sessions use secure, HTTP-only cookies.
- No third-party scripts, fonts, trackers or CDNs are used (strict Content Security Policy `default-src 'self'`).

## Third-party components

The desktop application is built on Electron/Chromium. Chromium network features that could contact Google
services are not used by the application; all pages are loaded from local files.

---

**Program nie przesyła żadnych informacji do innych systemów sieciowych bez wyraźnego polecenia użytkownika.**
Brak telemetrii i automatycznych połączeń. Połączenie z serwerem następuje wyłącznie po kliknięciu
„Sprawdź aktualizacje” (lub przy starcie, jeśli użytkownik sam włączy tę opcję – domyślnie wyłączona), po podłączeniu konta CAD Cloud własnym tokenem albo przy korzystaniu z portalu szkolnego,
którego administratorem danych jest szkoła lub nauczyciel prowadzący serwer.
