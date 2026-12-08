# Instalatory CAD Mechanik EDU 2.12.0

Pełna procedura (serwer, klucz, podpis, pracownia): **docs/WDROZENIE-SZKOLA.md**. Wydanie jednym poleceniem: `tools/wydanie-windows.ps1`, `tools/wydanie-linux.sh`.

## Linux (AppImage + .deb) – na Linuksie x64
    npm install
    npm run dist:linux
Wynik w `dist/`:
- `CAD-Mechanik-EDU-2.12.0-linux-x86_64.AppImage` – bez instalacji: `chmod +x` i uruchom.
  Na Ubuntu 22.04+ bez FUSE 2: `sudo apt install libfuse2` albo uruchom z `--appimage-extract-and-run`.
- `CAD-Mechanik-EDU-2.12.0-linux-amd64.deb` – `sudo apt install ./CAD-Mechanik-EDU-2.12.0-linux-amd64.deb`
  (menu: Edukacja → CAD Mechanik EDU, odinstalowanie: `sudo apt remove cad-mechanik-edu`).

## Windows – najprościej na Windows 10/11
    npm.cmd install
    npm.cmd run dist:win        (instalator NSIS electron-builder)
    npm.cmd run dist:portable   (jeden plik .exe przenośny)

## Windows – budowanie na Linuksie bez Wine
electron-builder do NSIS potrzebuje Wine. Alternatywa użyta w wydaniu 2.12.0:
1. `npx electron-builder --win dir --x64` → `dist/win-unpacked` (exe dostaje ikonę i metadane natywnie).
2. `makensis -DVERSION=2.12.0 -DSRC=../dist/win-unpacked -DOUT=CAD-Mechanik-EDU-2.12.0-Setup-x64.exe installer/cad-mechanik-edu.nsi`
   (makensis z pakietu `nsis` lub z cache electron-builder; uruchamiać w katalogu `installer/`).
Instalator: tylko bieżący użytkownik, bez administratora, katalog `%LOCALAPPDATA%\Programs\CAD Mechanik EDU`,
skróty w Menu Start i na pulpicie, wpis w „Aplikacje i funkcje”. Deinstalator usuwa tylko pliki programu;
projekty i ustawienia w `%APPDATA%\CAD Mechanik EDU` pozostają.

## Uwagi
- Pliki nie są podpisane cyfrowo – Windows SmartScreen pokaże „Nieznany wydawca” (Więcej informacji → Uruchom mimo to).
  Do szkolnej dystrybucji warto kupić certyfikat Code Signing (OV/EV) i podpisać `signtool`.
- Centrum aktualizacji wymaga własnego klucza `desktop/update-public.pem` przed budową (`npm run release:keygen`).
  Bez niego aplikacja działa normalnie, tylko automatyczna weryfikacja aktualizacji jest wyłączona.
