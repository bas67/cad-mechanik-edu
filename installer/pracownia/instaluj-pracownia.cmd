@echo off
rem CAD Mechanik EDU - instalacja / aktualizacja w pracowni szkolnej
rem Uruchom jako administrator albo jako skrypt startowy komputera (GPO). Plik Setup-AllUsers musi lezec obok tego skryptu.
rem Parametry dodatkowe przekazywane do instalatora, np.:  instaluj-pracownia.cmd /NODESKTOP
setlocal EnableExtensions
set "VER=2.11.0"
set "SETUP=%~dp0CAD-Mechanik-EDU-%VER%-Setup-AllUsers-x64.exe"
set "LOG=%ProgramData%\CAD-Mechanik-EDU-instalacja.log"

if not exist "%SETUP%" (
  echo Brak pliku: %SETUP%
  echo %date% %time% %COMPUTERNAME% BRAK INSTALATORA>>"%LOG%"
  exit /b 2
)

reg query "HKLM\Software\komputerowka.pl\CAD Mechanik EDU" /v Version /reg:64 2>nul | find "%VER%" >nul
if not errorlevel 1 (
  echo CAD Mechanik EDU %VER% jest juz zainstalowany na %COMPUTERNAME%.
  exit /b 0
)

net session >nul 2>&1
if errorlevel 1 (
  echo Uruchom ten skrypt jako administrator.
  exit /b 5
)

echo Instalacja CAD Mechanik EDU %VER% na %COMPUTERNAME%...
"%SETUP%" /S %*
set "RC=%ERRORLEVEL%"
echo %date% %time% %COMPUTERNAME% wersja %VER% kod %RC%>>"%LOG%"
if "%RC%"=="0" (echo Gotowe.) else (echo Blad instalacji, kod %RC%. Szczegoly: %LOG%)
exit /b %RC%
