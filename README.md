# CAD Mechanik EDU

Educational 2D/3D CAD editor for vocational schools (automotive and mechanical technicians) –
browser (PWA), Windows and Linux desktop, with an optional self-hosted school portal.
**Polski opis poniżej.**

[![Build](https://github.com/bas67/cad-mechanik-edu/actions/workflows/build.yml/badge.svg)](https://github.com/bas67/cad-mechanik-edu/actions/workflows/build.yml)
License: [AGPL-3.0-or-later](LICENSE) · [Code signing policy](CODE_SIGNING_POLICY.md) · [Privacy policy](PRIVACY.md) · [Security](SECURITY.md)

## Features

- 2D drafting: lines, polylines, rectangles, circles, arcs, polygons, precise coordinates (`@dx,dy`, `@L<angle`),
  object snaps, layers, text labels, window/crossing selection, typed lengths while drawing, mouse editing with grips and pick-point Move / Copy / Rotate / Mirror,
  command console with 100+ commands (LINE, RECT, TEXT, OFFSET, TRIM, FILLET, ARRAY …).
- Technical drawing: dimensions, tolerances and fit designations (e.g. H7), sections, hatching, orthographic views,
  title block / sheet printing, SVG and DXF export, DXF import.
- Parts library (bolts, nuts, shafts, bearings, gears, flanges, pistons, brake discs …), 3D modelling
  (extrude, revolve, primitives), 12 V automotive circuit lab.
- CAD Academy: 44 guided missions with automatic checking, plus teacher missions: draw a model solution,
  turn it into a `.cad-mission.json` file and let students check their drawings against it – locally or
  assigned through the school portal with automatic server-side checking; built-in help centre (PL/EN/DE).
- Optional school portal (PHP + SQLite): classes and join codes, assignments and grading, exams with
  certificates, CAD Cloud with versions and sharing, team projects, signed desktop updates.
- Works offline. Projects are stored locally (browser storage or the user's files).

## Download

Releases: **https://github.com/bas67/cad-mechanik-edu/releases**

| Platform | File |
|---|---|
| Windows 10/11 x64 – current user, no admin rights | `CAD-Mechanik-EDU-<version>-Setup-x64.exe` |
| Windows – all users / school computer lab (admin, silent `/S`) | `CAD-Mechanik-EDU-<version>-Setup-AllUsers-x64.exe` |
| Linux x64 | `…-linux-x86_64.AppImage`, `…-linux-amd64.deb` |
| Browser | https://cad.komputerowka.pl |

Uninstall: Windows *Settings → Apps → CAD Mechanik EDU → Uninstall* (or `"Odinstaluj CAD Mechanik EDU.exe" /S`),
Debian/Ubuntu `sudo apt remove cad-mechanik-edu`, AppImage – delete the file.
User projects in `%APPDATA%\CAD Mechanik EDU` / `~/.config/CAD Mechanik EDU` are kept.

## Code signing policy

Windows binaries are signed. Free code signing provided by [SignPath.io](https://about.signpath.io/),
certificate by [SignPath Foundation](https://signpath.org/).
Details, team roles and verification: [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md).

## Privacy

This program will not transfer any information to other networked systems unless specifically requested
by the user. See [PRIVACY.md](PRIVACY.md).

## Building from source

Requirements: Node.js 20+, npm. Windows installers additionally need NSIS (`winget install NSIS.NSIS`).

```bash
npm ci
npm test
npm start                                   # run the desktop app
npx electron-builder --win dir --x64        # Windows app folder (dist/win-unpacked)
npm run dist:linux                          # AppImage + .deb
```

Windows installers: `makensis -DVERSION=<version> -DSRC=..\dist\win-unpacked installer\cad-mechanik-edu.nsi`
(add `-DALLUSERS` for the computer-lab variant). Official release builds run in
[GitHub Actions](.github/workflows/build.yml). School deployment guide (Polish): [docs/WDROZENIE-SZKOLA.md](docs/WDROZENIE-SZKOLA.md).

The web version is the `web/` folder – static files plus optional PHP 8.2+ portal (`edu.php`).

## License

Copyright © 2026 Arnold Basiński (komputerowka.pl).
Licensed under the GNU Affero General Public License v3.0 or later – see [LICENSE](LICENSE).
Electron and Chromium are distributed under their own licenses (MIT/BSD, included with every build).

---

## Po polsku

**CAD Mechanik EDU** to bezpłatny, otwarty (AGPL-3.0) edukacyjny program CAD 2D/3D dla technikum
mechanicznego i samochodowego: rysunek techniczny, wymiarowanie, tolerancje i pasowania, biblioteka części,
modelowanie 3D, pracownia elektrotechniki 12 V i Akademia CAD z 44 misjami sprawdzanymi automatycznie
oraz własnymi misjami nauczyciela tworzonymi z rysunku wzorcowego. Teksty na rysunku, zaznaczanie ramką, wpisywanie długości w trakcie rysowania, edycja myszą uchwytami,
przesuwanie, kopiowanie, obrót i lustro przez wskazanie punktów.
Działa w przeglądarce, na Windows i Linuksie, także bez internetu.

- Pobieranie: [Releases](https://github.com/bas67/cad-mechanik-edu/releases) – instalator dla ucznia
  (bez uprawnień administratora) lub dla całej pracowni (`/S`, skrypty w `installer/pracownia`).
- Wdrożenie w szkole: [docs/WDROZENIE-SZKOLA.md](docs/WDROZENIE-SZKOLA.md).
- Podpis cyfrowy: [Zasady podpisywania kodu](CODE_SIGNING_POLICY.md) – darmowy podpis SignPath.io, certyfikat SignPath Foundation.
- Prywatność: program nie wysyła żadnych danych bez wyraźnego polecenia użytkownika – [PRIVACY.md](PRIVACY.md).
- Zgłoszenia błędów: [Issues](https://github.com/bas67/cad-mechanik-edu/issues).
