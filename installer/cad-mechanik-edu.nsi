; CAD Mechanik EDU – instalator Windows x64
;
; Dwa warianty z jednego skryptu:
;   bieżący użytkownik (domyślnie):  makensis -DVERSION=2.11.0 -DSRC=..\dist\win-unpacked -DOUT=...Setup-x64.exe cad-mechanik-edu.nsi
;   cała pracownia (administrator):  makensis -DALLUSERS -DVERSION=2.11.0 -DSRC=... -DOUT=...Setup-AllUsers-x64.exe cad-mechanik-edu.nsi
;
; Cicha instalacja:   Setup.exe /S            (opcjonalnie /D=C:\Sciezka – musi być ostatnim parametrem, bez cudzysłowów)
; Cicha deinstalacja: "Odinstaluj CAD Mechanik EDU.exe" /S
; Bez skrótu na pulpicie: /NODESKTOP
Unicode true
SetCompressor /SOLID lzma
SetCompressorDictSize 64
ManifestDPIAware true

!ifndef VERSION
  !define VERSION "2.11.0"
!endif
!ifndef SRC
  !define SRC "..\dist\win-unpacked"
!endif
!define APPNAME "CAD Mechanik EDU"
!define EXE "CAD Mechanik EDU.exe"
!define UNEXE "Odinstaluj CAD Mechanik EDU.exe"
!define COMPANY "komputerowka.pl"
!define AUTHOR "Arnold Basiński"
!define UNINSTKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\pl.komputerowka.cadmechanikedu"

!ifdef ALLUSERS
  !define REGROOT HKLM
  !define MODE_TEXT "dla wszystkich użytkowników tego komputera (wymaga uprawnień administratora)"
  !ifndef OUT
    !define OUT "CAD-Mechanik-EDU-${VERSION}-Setup-AllUsers-x64.exe"
  !endif
  RequestExecutionLevel admin
  InstallDir "$PROGRAMFILES64\${APPNAME}"
!else
  !define REGROOT HKCU
  !define MODE_TEXT "tylko dla bieżącego użytkownika – uprawnienia administratora nie są potrzebne"
  !ifndef OUT
    !define OUT "CAD-Mechanik-EDU-${VERSION}-Setup-x64.exe"
  !endif
  RequestExecutionLevel user
  InstallDir "$LOCALAPPDATA\Programs\${APPNAME}"
!endif

Name "${APPNAME} ${VERSION}"
OutFile "${OUT}"
InstallDirRegKey ${REGROOT} "Software\${COMPANY}\${APPNAME}" "InstallDir"
BrandingText "${APPNAME} ${VERSION} · ${COMPANY}"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=0 "ProductName" "${APPNAME}"
VIAddVersionKey /LANG=0 "CompanyName" "${COMPANY}"
VIAddVersionKey /LANG=0 "FileDescription" "Instalator ${APPNAME}"
VIAddVersionKey /LANG=0 "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=0 "ProductVersion" "${VERSION}.0"
VIAddVersionKey /LANG=0 "LegalCopyright" "© 2026 ${AUTHOR} · AGPL-3.0-or-later"

!include "MUI2.nsh"
!include "x64.nsh"
!include "LogicLib.nsh"
!include "FileFunc.nsh"

!define MUI_ICON "..\desktop\icon.ico"
!define MUI_UNICON "..\desktop\icon.ico"
!define MUI_ABORTWARNING
!define MUI_WELCOMEPAGE_TITLE "Instalacja ${APPNAME} ${VERSION}"
!define MUI_WELCOMEPAGE_TEXT "Edukacyjny edytor CAD 2D/3D dla technikum mechanicznego i samochodowego.$\r$\n$\r$\nProgram zostanie zainstalowany ${MODE_TEXT}.$\r$\n$\r$\nPrzed aktualizacją zamknij CAD Mechanik EDU i zapisz projekty."
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Uruchom ${APPNAME}"
!ifdef ALLUSERS
  ; po instalacji z uprawnieniami administratora nie uruchamiamy programu z podniesionymi uprawnieniami
  !define MUI_FINISHPAGE_RUN_NOTCHECKED
!endif
!define MUI_FINISHPAGE_LINK "cad.komputerowka.pl"
!define MUI_FINISHPAGE_LINK_LOCATION "https://cad.komputerowka.pl"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "Polish"
!insertmacro MUI_LANGUAGE "English"

Var NoDesktop

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "${APPNAME} wymaga 64-bitowego systemu Windows 10 lub nowszego." /SD IDOK
    Abort
  ${EndIf}
  SetRegView 64
!ifdef ALLUSERS
  SetShellVarContext all
!endif
  ${GetParameters} $R0
  ClearErrors
  ${GetOptions} $R0 "/NODESKTOP" $R1
  ${IfNot} ${Errors}
    StrCpy $NoDesktop 1
  ${EndIf}
FunctionEnd

; Zamknięcie działającej aplikacji. W trybie cichym bez pytania.
!macro CLOSE_APP UN
Function ${UN}CloseRunningApp
  nsExec::Exec 'cmd /c tasklist /FI "IMAGENAME eq ${EXE}" | find /I "${EXE}"'
  Pop $0
  ${If} $0 == 0
    IfSilent +3
    MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "${APPNAME} jest uruchomiony. Zapisz projekty i kliknij OK, aby zamknąć program i kontynuować." IDOK +2
    Abort
    nsExec::Exec 'taskkill /IM "${EXE}" /T'
    Sleep 1500
    nsExec::Exec 'taskkill /F /IM "${EXE}" /T'
    Sleep 500
  ${EndIf}
FunctionEnd
!macroend
!insertmacro CLOSE_APP ""
!insertmacro CLOSE_APP "un."

Section "Install"
  SetRegView 64
  Call CloseRunningApp
  SetOutPath "$INSTDIR"
  ; czysta podmiana plików programu (projekty i ustawienia użytkowników są w %APPDATA% i zostają)
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  File /r "${SRC}\*.*"
  WriteUninstaller "$INSTDIR\${UNEXE}"

  CreateShortCut "$SMPROGRAMS\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${If} $NoDesktop != 1
    CreateShortCut "$DESKTOP\${APPNAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ${EndIf}

  WriteRegStr ${REGROOT} "Software\${COMPANY}\${APPNAME}" "InstallDir" "$INSTDIR"
  WriteRegStr ${REGROOT} "Software\${COMPANY}\${APPNAME}" "Version" "${VERSION}"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "DisplayName" "${APPNAME}"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "Publisher" "${COMPANY}"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "URLInfoAbout" "https://cad.komputerowka.pl"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "DisplayIcon" "$INSTDIR\${EXE},0"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "UninstallString" '"$INSTDIR\${UNEXE}"'
  WriteRegStr ${REGROOT} "${UNINSTKEY}" "QuietUninstallString" '"$INSTDIR\${UNEXE}" /S'
  WriteRegDWORD ${REGROOT} "${UNINSTKEY}" "NoModify" 1
  WriteRegDWORD ${REGROOT} "${UNINSTKEY}" "NoRepair" 1
  ${GetSize} "$INSTDIR" "/S=0K" $0 $1 $2
  WriteRegDWORD ${REGROOT} "${UNINSTKEY}" "EstimatedSize" $0
SectionEnd

Function un.onInit
  SetRegView 64
!ifdef ALLUSERS
  SetShellVarContext all
!endif
FunctionEnd

Section "Uninstall"
  Call un.CloseRunningApp
  Delete "$SMPROGRAMS\${APPNAME}.lnk"
  Delete "$DESKTOP\${APPNAME}.lnk"
  ; usuwamy wyłącznie pliki programu – nie cały katalog wybrany przez użytkownika
  RMDir /r "$INSTDIR\resources"
  RMDir /r "$INSTDIR\locales"
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\*.dll"
  Delete "$INSTDIR\*.pak"
  Delete "$INSTDIR\*.bin"
  Delete "$INSTDIR\*.dat"
  Delete "$INSTDIR\vk_swiftshader_icd.json"
  Delete "$INSTDIR\LICENSE.electron.txt"
  Delete "$INSTDIR\LICENSES.chromium.html"
  Delete "$INSTDIR\${UNEXE}"
  RMDir "$INSTDIR"
  DeleteRegKey ${REGROOT} "${UNINSTKEY}"
  DeleteRegKey ${REGROOT} "Software\${COMPANY}\${APPNAME}"
  ; Projekty i ustawienia użytkowników (%APPDATA%\CAD Mechanik EDU) celowo pozostają.
SectionEnd
