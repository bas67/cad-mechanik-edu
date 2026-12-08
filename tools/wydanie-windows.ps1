<#
 CAD Mechanik EDU – pełne wydanie Windows jednym poleceniem.

 Co robi:
   1. (opcjonalnie) tworzy klucz wydawcy aktualizacji i wbudowuje klucz publiczny w program,
   2. buduje aplikację Electron (dist\win-unpacked),
   3. (opcjonalnie) podpisuje program certyfikatem Authenticode (Certum SimplySign / karta / plik PFX),
   4. buduje dwa instalatory: dla bieżącego użytkownika i dla całej pracowni,
   5. podpisuje instalatory,
   6. przygotowuje plik i podpisany manifest dla Centrum aktualizacji.

 Przykłady (PowerShell w katalogu z package.json):
   # pierwszy raz – utworzenie klucza wydawcy (na zaufanym komputerze, klucz trzymaj offline!)
   .\tools\wydanie-windows.ps1 -NowyKlucz D:\CAD-Release-Keys

   # zwykłe wydanie z kluczem i podpisem Certum SimplySign (odcisk certyfikatu z SimplySign Desktop)
   .\tools\wydanie-windows.ps1 -Klucze D:\CAD-Release-Keys -Notatki .\zmiany.txt -CertOdcisk 90986e3ac5febff4cf998f174e82cb4c9e6ffc19

   # wydanie bez podpisu Authenticode i bez aktualizacji (np. test)
   .\tools\wydanie-windows.ps1 -BezAktualizacji
#>
[CmdletBinding()]
param(
  [string]$NowyKlucz,
  [string]$Klucze,
  [string]$Notatki,
  [ValidateSet('stable','beta')][string]$Kanal = 'stable',
  [string]$CertOdcisk,
  [string]$CertPfx,
  [securestring]$CertPfxHaslo,
  [string]$Znacznik = 'http://time.certum.pl',
  [switch]$BezAktualizacji
)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot -Parent)
function Krok($t) { Write-Host "`n=== $t ===" -ForegroundColor Cyan }
function Wykonaj($exe, [string[]]$argumenty) {
  & $exe @argumenty
  if ($LASTEXITCODE -ne 0) { throw "Polecenie zakończone błędem ($LASTEXITCODE): $exe $($argumenty -join ' ')" }
}

$pkg = Get-Content package.json -Raw -Encoding UTF8 | ConvertFrom-Json
$v = $pkg.version
Write-Host "CAD Mechanik EDU $v – wydanie Windows" -ForegroundColor Green

# --- 1. Klucz wydawcy -------------------------------------------------------------
if ($NowyKlucz) {
  Krok 'Tworzenie klucza wydawcy'
  if (Test-Path $NowyKlucz) { throw "Katalog $NowyKlucz już istnieje. Podaj nowy, pusty katalog poza projektem." }
  Wykonaj node @('tools/release.cjs','keygen',$NowyKlucz)
  Copy-Item (Join-Path $NowyKlucz 'public.pem') 'desktop\update-public.pem' -Force
  try {
    $acl = Get-Acl $NowyKlucz; $acl.SetAccessRuleProtection($true,$false)
    $acl.AddAccessRule((New-Object Security.AccessControl.FileSystemAccessRule($env:USERNAME,'FullControl','ContainerInherit,ObjectInherit','None','Allow')))
    Set-Acl $NowyKlucz $acl
  } catch { Write-Warning "Nie ustawiono uprawnień katalogu kluczy: $($_.Exception.Message)" }
  Write-Host @"
Klucz utworzony w $NowyKlucz.
 - private.pem: przenieś na zaszyfrowany nośnik offline i zrób kopię. NIGDY na serwer ani do repozytorium.
 - public.pem:  wbudowany w program (desktop\update-public.pem) – skopiuj go też na serwer poza webroot
                i ustaw zmienną PHP CAD_UPDATE_PUBLIC_KEY na jego ścieżkę.
Uruchom skrypt ponownie z -Klucze $NowyKlucz, aby zbudować wydanie.
"@ -ForegroundColor Yellow
  return
}

if (-not $BezAktualizacji) {
  if (-not $Klucze) { throw 'Podaj -Klucze <katalog z private.pem> albo -BezAktualizacji. Pierwszy raz: -NowyKlucz <katalog>.' }
  $priv = Join-Path $Klucze 'private.pem'; $pub = Join-Path $Klucze 'public.pem'
  if (-not (Test-Path $priv)) { throw "Brak $priv" }
  if (Test-Path $pub) {
    if (-not (Test-Path 'desktop\update-public.pem') -or ((Get-FileHash $pub).Hash -ne (Get-FileHash 'desktop\update-public.pem').Hash)) {
      Copy-Item $pub 'desktop\update-public.pem' -Force; Write-Host 'Wbudowano klucz publiczny w program.'
    }
  }
  if (-not (Test-Path 'desktop\update-public.pem')) { throw 'Brak desktop\update-public.pem.' }
  if (-not $Notatki) { throw 'Podaj -Notatki <plik .txt z listą zmian> (UTF-8, do 8000 bajtów).' }
} elseif (Test-Path 'desktop\update-public.pem') {
  Write-Warning 'Budujesz z kluczem wydawcy, ale bez manifestu aktualizacji.'
} else {
  Write-Warning 'Brak klucza wydawcy – Centrum aktualizacji w tej wersji będzie wyłączone.'
}

# --- Narzędzia ---------------------------------------------------------------------
$podpis = [bool]($CertOdcisk -or $CertPfx)
if ($podpis) {
  $signtool = Get-ChildItem "${env:ProgramFiles(x86)}\Windows Kits\10\bin\*\x64\signtool.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
  if (-not $signtool) { throw 'Nie znaleziono signtool.exe. Zainstaluj Windows SDK (składnik "Signing Tools"): winget install Microsoft.WindowsSDK.10.0.26100' }
  $signtool = $signtool.FullName
}
function Podpisz([string]$plik) {
  if (-not $podpis) { return }
  $a = @('sign','/fd','sha256','/tr',$Znacznik,'/td','sha256','/d','CAD Mechanik EDU','/du','https://cad.komputerowka.pl')
  if ($CertOdcisk) { $a += @('/sha1',$CertOdcisk) }
  else {
    $a += @('/f',$CertPfx)
    if ($CertPfxHaslo) { $a += @('/p',[Runtime.InteropServices.Marshal]::PtrToStringBSTR([Runtime.InteropServices.Marshal]::SecureStringToBSTR($CertPfxHaslo))) }
  }
  Wykonaj $signtool ($a + @($plik))
  Wykonaj $signtool @('verify','/pa','/q',$plik)
  Write-Host "Podpisano: $plik"
}
$makensis = (Get-Command makensis -ErrorAction SilentlyContinue).Source
if (-not $makensis) {
  $makensis = @("${env:ProgramFiles(x86)}\NSIS\makensis.exe","$env:ProgramFiles\NSIS\makensis.exe") + @(Get-ChildItem "$env:LOCALAPPDATA\electron-builder\Cache\nsis" -Recurse -Filter makensis.exe -ErrorAction SilentlyContinue | ForEach-Object FullName) |
    Where-Object { $_ -and (Test-Path $_) } | Select-Object -First 1
}
if (-not $makensis) { throw 'Nie znaleziono makensis.exe. Zainstaluj NSIS: winget install NSIS.NSIS' }

# --- 2. Budowa aplikacji -----------------------------------------------------------
Krok 'Budowa aplikacji'
if (-not (Test-Path node_modules)) { Wykonaj npm.cmd @('install') }
Wykonaj npm.cmd @('test')
Remove-Item dist\win-unpacked -Recurse -Force -ErrorAction SilentlyContinue
Wykonaj npx.cmd @('electron-builder','--win','dir','--x64')
$app = 'dist\win-unpacked\CAD Mechanik EDU.exe'
if (-not (Test-Path $app)) { throw "Brak $app" }

# --- 3. Podpis programu ------------------------------------------------------------
if ($podpis) { Krok 'Podpis Authenticode programu'; Podpisz $app }

# --- 4–5. Instalatory --------------------------------------------------------------
Krok 'Instalatory NSIS'
$src = (Resolve-Path 'dist\win-unpacked').Path
$out = (New-Item -ItemType Directory -Force 'dist\wydanie').FullName
$user = Join-Path $out "CAD-Mechanik-EDU-$v-Setup-x64.exe"
$all  = Join-Path $out "CAD-Mechanik-EDU-$v-Setup-AllUsers-x64.exe"
Push-Location installer
try {
  Wykonaj $makensis @('/V2',"/DVERSION=$v","/DSRC=$src","/DOUT=$user",'cad-mechanik-edu.nsi')
  Wykonaj $makensis @('/V2','/DALLUSERS',"/DVERSION=$v","/DSRC=$src","/DOUT=$all",'cad-mechanik-edu.nsi')
} finally { Pop-Location }
Podpisz $user; Podpisz $all
Copy-Item installer\pracownia\* $out -Force

# --- 6. Aktualizacje ---------------------------------------------------------------
if (-not $BezAktualizacji) {
  Krok 'Manifest aktualizacji'
  $upd = Join-Path $out "CAD-Mechanik-EDU-$v-win32-x64.exe"
  Copy-Item $user $upd -Force
  $man = Join-Path $out "release-$v-$Kanal-win32-x64.json"
  Remove-Item $man -ErrorAction SilentlyContinue
  Wykonaj node @('tools/release.cjs','sign',$priv,$Kanal,$v,'win32-x64',$upd,$Notatki,$man)
}

Get-ChildItem $out | ForEach-Object { '{0,-55} {1,10:N1} MB' -f $_.Name, ($_.Length/1MB) } | Write-Host
(Get-ChildItem $out -File | Get-FileHash -Algorithm SHA256 | ForEach-Object { "$($_.Hash.ToLower())  $(Split-Path $_.Path -Leaf)" }) | Set-Content (Join-Path $out 'SHA256SUMS.txt') -Encoding ascii

Write-Host @"

Gotowe: $out
Następne kroki:
 1. Przetestuj oba instalatory na czystym Windows (np. Windows Sandbox).
 2. Aktualizacje: wgraj CAD-Mechanik-EDU-$v-win32-x64.exe przez SFTP do webroot/releases/,
    zaloguj się w edu.php jako administrator → Publikowanie podpisanych aktualizacji → wybierz release-$v-$Kanal-win32-x64.json.
 3. Pracownia: skopiuj Setup-AllUsers i instaluj-pracownia.cmd na udział sieciowy (lub użyj instaluj-zdalnie.ps1).
"@ -ForegroundColor Green
