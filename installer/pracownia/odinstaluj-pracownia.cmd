@echo off
rem CAD Mechanik EDU - cicha deinstalacja (wersja dla wszystkich uzytkownikow). Uruchom jako administrator.
rem Projekty i ustawienia uczniow w %APPDATA% pozostaja na komputerze.
setlocal
for /f "tokens=2,*" %%A in ('reg query "HKLM\Software\komputerowka.pl\CAD Mechanik EDU" /v InstallDir /reg:64 2^>nul ^| find "InstallDir"') do set "DIR=%%B"
if not defined DIR (echo CAD Mechanik EDU nie jest zainstalowany dla wszystkich uzytkownikow. & exit /b 0)
"%DIR%\Odinstaluj CAD Mechanik EDU.exe" /S _?=%DIR%
set RC=%ERRORLEVEL%
rmdir "%DIR%" 2>nul
echo Kod: %RC%
exit /b %RC%
