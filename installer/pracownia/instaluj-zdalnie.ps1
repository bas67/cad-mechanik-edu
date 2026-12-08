<#
 CAD Mechanik EDU - instalacja zdalna na liscie komputerow pracowni.
 Wymaga: WinRM wlaczony na komputerach (Enable-PSRemoting), konto administratora, dostep do udzialu C$.
 Przyklady:
   .\instaluj-zdalnie.ps1 -Komputery PC01,PC02,PC03 -Instalator .\CAD-Mechanik-EDU-2.11.0-Setup-AllUsers-x64.exe
   .\instaluj-zdalnie.ps1 -PlikListy .\komputery.txt -Instalator .\CAD-Mechanik-EDU-2.11.0-Setup-AllUsers-x64.exe -BezPulpitu
 komputery.txt: jedna nazwa komputera w linii, linie z # sa pomijane.
#>
param(
  [string[]]$Komputery,
  [string]$PlikListy,
  [Parameter(Mandatory)][string]$Instalator,
  [string]$Wersja = '2.11.0',
  [switch]$BezPulpitu,
  [pscredential]$Poswiadczenia = (Get-Credential -Message 'Konto administratora pracowni')
)
if ($PlikListy) { $Komputery += Get-Content $PlikListy | Where-Object { $_ -and -not $_.Trim().StartsWith('#') } | ForEach-Object { $_.Trim() } }
if (-not $Komputery) { throw 'Podaj -Komputery albo -PlikListy.' }
$Instalator = (Resolve-Path $Instalator).Path
$nazwa = Split-Path $Instalator -Leaf
$bez = $BezPulpitu.IsPresent
$wyniki = foreach ($pc in $Komputery) {
  try {
    $sesja = New-PSSession -ComputerName $pc -Credential $Poswiadczenia -ErrorAction Stop
    try {
      $obecna = Invoke-Command -Session $sesja -ScriptBlock { (Get-ItemProperty 'HKLM:\Software\komputerowka.pl\CAD Mechanik EDU' -ErrorAction SilentlyContinue).Version }
      if ($obecna -eq $Wersja) { [pscustomobject]@{Komputer=$pc;Wynik='juz zainstalowana';Kod=0}; continue }
      # kopiowanie przez sesje PowerShell (bez problemu "double hop" z udzialem sieciowym)
      Copy-Item -Path $Instalator -Destination 'C:\Windows\Temp\' -ToSession $sesja -Force
      $kod = Invoke-Command -Session $sesja -ArgumentList $nazwa,$bez -ScriptBlock {
        param($nazwa,$bez)
        $lok = Join-Path 'C:\Windows\Temp' $nazwa
        $arg = @('/S'); if ($bez) { $arg += '/NODESKTOP' }
        $p = Start-Process -FilePath $lok -ArgumentList $arg -Wait -PassThru
        Remove-Item $lok -Force -ErrorAction SilentlyContinue
        $p.ExitCode
      }
      [pscustomobject]@{Komputer=$pc;Wynik=$(if ($kod -eq 0) {'zainstalowano'} else {'blad'});Kod=$kod}
    } finally { Remove-PSSession $sesja }
  } catch { [pscustomobject]@{Komputer=$pc;Wynik='brak polaczenia: '+$_.Exception.Message;Kod=-1} }
}
$wyniki | Format-Table Komputer,Wynik,Kod -AutoSize
$raport = 'instalacja-CAD-{0:yyyyMMdd-HHmm}.csv' -f (Get-Date)
$wyniki | Export-Csv -NoTypeInformation -Encoding UTF8 $raport
Write-Host "Raport: $raport"
