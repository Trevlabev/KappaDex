Target amd64-unicode
Unicode true
ManifestDPIAware true
RequestExecutionLevel user
SetCompressor zlib
SetOverwrite on
CRCCheck force
ShowInstDetails show
ShowUninstDetails show
Name "KappaDex Studio"
BrandingText "GreenKappa Labs"
!ifndef KD_OUTPUT
!error "Invoke the canonical installer/nsis/build.py."
!endif
OutFile "${KD_OUTPUT}"
InstallDir "$LOCALAPPDATA\Programs\GreenKappa Labs\KappaDex Studio"
!ifndef KD_ICON
!error "Invoke installer/nsis/build.py with the complete compiler host-path contract."
!endif
!ifndef KD_WIZARD_BMP
!error "Missing compiler host-path definition: KD_WIZARD_BMP"
!endif
!ifndef KD_WIZARD_SMALL_BMP
!error "Missing compiler host-path definition: KD_WIZARD_SMALL_BMP"
!endif
!ifndef KD_FILES_NSH
!error "Missing compiler host-path definition: KD_FILES_NSH"
!endif
!ifndef KD_DIRSCHECK_NSH
!error "Missing compiler host-path definition: KD_DIRSCHECK_NSH"
!endif
!ifndef KD_REMOVE_NSH
!error "Missing compiler host-path definition: KD_REMOVE_NSH"
!endif
!ifndef KD_PAYLOAD_GLOB
!error "Missing compiler host-path definition: KD_PAYLOAD_GLOB"
!endif
Icon "${KD_ICON}"
UninstallIcon "${KD_ICON}"
!ifndef RELEASE
!define RELEASE "1.0.0-beta.4-preview.1"
!endif
!ifndef PRODUCT_VERSION
!define PRODUCT_VERSION "1.0.0.4"
!endif
VIProductVersion "${PRODUCT_VERSION}"
VIAddVersionKey "ProductName" "KappaDex Studio"
VIAddVersionKey "CompanyName" "GreenKappa Labs"
VIAddVersionKey "FileDescription" "KappaDex Studio Windows Installer"
VIAddVersionKey "FileVersion" "${PRODUCT_VERSION}"
VIAddVersionKey "ProductVersion" "${RELEASE}"
VIAddVersionKey "LegalCopyright" "GreenKappa Labs"

!include MUI2.nsh
!include LogicLib.nsh
!include FileFunc.nsh
!include x64.nsh
!define APPID "GreenKappaLabs.KappaDexStudio.Wizard"
!define KEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\${APPID}"
!define LEGACY "Software\Microsoft\Windows\CurrentVersion\Uninstall\GreenKappaLabs.KappaDexStudio"
!ifndef PAYLOAD
!define PAYLOAD "cinematic-a98fbdc4bdd4"
!endif

!define MUI_ABORTWARNING
!define MUI_WELCOMEFINISHPAGE_BITMAP "${KD_WIZARD_BMP}"
!define MUI_UNWELCOMEFINISHPAGE_BITMAP "${KD_WIZARD_BMP}"
!define MUI_HEADERIMAGE
!define MUI_HEADERIMAGE_RIGHT
!define MUI_HEADERIMAGE_BITMAP "${KD_WIZARD_SMALL_BMP}"
!define MUI_HEADERIMAGE_UNBITMAP "${KD_WIZARD_SMALL_BMP}"
!define MUI_WELCOMEPAGE_TITLE "Welcome to KappaDex Studio"
!define MUI_WELCOMEPAGE_TEXT "Set up KappaDex Studio on this computer. The wizard installs the application only. Your adventures, artwork, settings and recordings stay where they are."
!define MUI_FINISHPAGE_RUN
!define MUI_FINISHPAGE_RUN_FUNCTION LaunchStudio
!define MUI_FINISHPAGE_RUN_TEXT "Open KappaDex Studio"
!define MUI_FINISHPAGE_RUN_NOTCHECKED
!define MUI_FINISHPAGE_TEXT "KappaDex Studio is ready. If you open it now, it may ask permission to download the recording engine. No download starts without your consent."
Var Work
Var Active
Var Stage
Var Backup
Var Existing
Var Legacy
Var LockHandle
!insertmacro MUI_PAGE_WELCOME
!define MUI_PAGE_CUSTOMFUNCTION_LEAVE CheckDestination
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH
!insertmacro MUI_LANGUAGE "English"

!macro pathGuard prefix
Function ${prefix}SafeDirectory
  Exch $0
  Push $1
  Push $2
  Push $3
  ; Check the local fixed-volume path and every existing ancestor for reparse points.
  StrCpy $3 0
  ${GetRoot} "$0" $2
  StrCpy $1 $0 2 1
  ${If} $1 != ":\"
    Goto done
  ${EndIf}
  System::Call 'kernel32::GetDriveTypeW(w "$2\") i.r1'
  ${If} $1 != 3
    Goto done
  ${EndIf}
  again:
    ${If} $0 == $2
      StrCpy $3 1
      Goto done
    ${EndIf}
    System::Call 'kernel32::GetFileAttributesW(w r0) i.r1'
    ${If} $1 <> -1
      IntOp $1 $1 & 0x410
      ${If} $1 <> 16
        Goto done
      ${EndIf}
    ${EndIf}
    ${If} $0 == $2
      StrCpy $3 1
      Goto done
    ${EndIf}
    ${GetParent} "$0" $0
    ${If} $0 == ""
      Goto done
    ${EndIf}
    Goto again
  done:
  StrCpy $0 $3
  Pop $3
  Pop $2
  Pop $1
  Exch $0
FunctionEnd
!macroend
!insertmacro pathGuard ""
!insertmacro pathGuard "un."
!macro CheckPayloadDir dir
  Push "$Work\${dir}"
  Call un.SafeDirectory
  Pop $0
  ${If} $0 != 1
    MessageBox MB_ICONSTOP "A packaged folder is not safe to remove. No files were removed."
    Abort
  ${EndIf}
!macroend

Function .onInit
  ${IfNot} ${RunningX64}
    MessageBox MB_ICONSTOP "KappaDex Studio needs a 64-bit x64-compatible Windows computer."
    Abort
  ${EndIf}
  SetShellVarContext current
  System::Call 'kernel32::CreateMutexW(p 0,i 0,w "Local\GreenKappaLabs.KappaDexStudio.Wizard") p.r0 ?e'
  Pop $1
  StrCpy $LockHandle $0
  ${If} $0 = 0
  ${OrIf} $1 = 183
    MessageBox MB_ICONSTOP "Another KappaDex Studio setup is already open."
    Abort
  ${EndIf}
  ReadRegStr $Existing HKCU "${KEY}" "InstallRoot"
  ReadRegStr $Legacy HKCU "${LEGACY}" "InstallLocation"
  ${If} $Existing != ""
    StrCpy $INSTDIR $Existing
  ${EndIf}
FunctionEnd

Function CheckDestination
  Push "$INSTDIR"
  Call SafeDirectory
  Pop $0
  ${GetRoot} "$INSTDIR" $1
  StrCpy $1 "$1\"
  ${If} $0 != 1
  ${OrIf} $INSTDIR == $1
    MessageBox MB_ICONSTOP "Choose a dedicated folder on a local drive. Drive roots and linked folders are not supported."
    Abort
  ${EndIf}
  ${If} $Existing != ""
  ${AndIf} $Existing != $INSTDIR
    MessageBox MB_ICONSTOP "Use the current wizard installation folder to upgrade. To move the app, uninstall this wizard version first. Your adventure data will stay in place."
    Abort
  ${EndIf}
  ${If} $Existing == ""
    FindFirst $2 $3 "$INSTDIR\*"
    loop:
      ${If} $3 != ""
        ${If} $3 != "."
        ${AndIf} $3 != ".."
          FindClose $2
          MessageBox MB_ICONSTOP "Choose a new or empty folder. This wizard will not overwrite an older installation or another folder's files."
          Abort
        ${EndIf}
        ClearErrors
        FindNext $2 $3
        ${IfNot} ${Errors}
          Goto loop
        ${EndIf}
      ${EndIf}
    FindClose $2
  ${EndIf}
  Push "$INSTDIR\versions"
  Call SafeDirectory
  Pop $0
  ${If} $0 != 1
    MessageBox MB_ICONSTOP "The application's versions folder is not safe to use."
    Abort
  ${EndIf}
FunctionEnd

Section "KappaDex Studio application (required)" SecMain
  SectionIn RO
  Call CheckDestination
  StrCpy $Active "$INSTDIR\versions\${PAYLOAD}"
  Push "$Active"
  Call SafeDirectory
  Pop $0
  ${If} $0 != 1
    Goto failed
  ${EndIf}
  ${If} ${FileExists} "$Active\*"
    ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
    ${If} $0 != $Active
      Goto failed
    ${EndIf}
    ClearErrors
    FileOpen $1 "$Active\.kappadex-wizard" r
    ${If} ${Errors}
      Goto failed
    ${EndIf}
    FileRead $1 $2
    FileClose $1
    ${If} $2 != "${PAYLOAD}"
      Goto failed
    ${EndIf}
  ${EndIf}
  ClearErrors
  CreateDirectory "$INSTDIR\versions"
  GetTempFileName $Stage "$INSTDIR\versions"
  ${If} ${Errors}
    Goto failed
  ${EndIf}
  Delete "$Stage"
  CreateDirectory "$Stage"
  ${If} ${Errors}
    Goto failed
  ${EndIf}
  StrCpy $Work $Stage
  DetailPrint "Installing the verified cinematic application and bundled runtime..."
  !include "${KD_FILES_NSH}"
  ${If} ${Errors}
    Goto failed
  ${EndIf}
  WriteUninstaller "$Stage\Uninstall.exe"
  FileOpen $1 "$Stage\.kappadex-wizard" w
  FileWrite $1 "${PAYLOAD}"
  FileClose $1
  ${If} ${Errors}
    Goto failed
  ${EndIf}
  SetOutPath "$INSTDIR"
  ${If} ${FileExists} "$Active\*"
    GetTempFileName $Backup "$INSTDIR\versions"
    ${If} ${Errors}
      Goto failed
    ${EndIf}
    Delete "$Backup"
    Rename "$Active" "$Backup"
    ${If} ${Errors}
      StrCpy $Backup ""
      Goto failed
    ${EndIf}
  ${EndIf}
  Rename "$Stage" "$Active"
  ${If} ${Errors}
    ${If} $Backup != ""
      Rename "$Backup" "$Active"
    ${EndIf}
    Goto failed
  ${EndIf}
  ClearErrors
  WriteRegStr HKCU "${KEY}" "UninstallString" '$\"$Active\Uninstall.exe$\"'
  WriteRegStr HKCU "${KEY}" "DisplayName" "KappaDex Studio"
  WriteRegStr HKCU "${KEY}" "DisplayVersion" "${RELEASE}"
  WriteRegStr HKCU "${KEY}" "Publisher" "GreenKappa Labs"
  WriteRegStr HKCU "${KEY}" "URLInfoAbout" "https://kappadex.site/"
  WriteRegStr HKCU "${KEY}" "InstallLocation" "$Active"
  WriteRegStr HKCU "${KEY}" "InstallRoot" "$INSTDIR"
  WriteRegStr HKCU "${KEY}" "DisplayIcon" "$Active\KappaDex Studio.exe"
  WriteRegDWORD HKCU "${KEY}" "NoModify" 1
  WriteRegDWORD HKCU "${KEY}" "NoRepair" 1
  ${If} ${Errors}
    MessageBox MB_ICONEXCLAMATION "Application files were installed, but Windows registration did not complete. Run setup again or open KappaDex Studio.exe from the installed folder."
    SetErrorLevel 3
    Abort
  ${EndIf}
  ${If} $Backup != ""
    DetailPrint "Prior application files retained at $Backup; no user files removed."
  ${EndIf}
  ${If} $Legacy != ""
    DetailPrint "The old installer entry and its files were left in place."
  ${EndIf}
  Goto ready
  failed:
    SetOutPath "$TEMP"
    ${If} $Stage != ""
    ${AndIf} $Work == $Stage
      !include "${KD_REMOVE_NSH}"
    ${EndIf}
    MessageBox MB_ICONSTOP "Setup could not finish. Close any running KappaDex Studio windows, then check that you have enough disk space and access to the folder. Your adventure data was not removed."
    SetErrorLevel 2
    Abort
  ready:
SectionEnd
Section "Start menu shortcut" SecMenu
  CreateDirectory "$SMPROGRAMS\KappaDex Studio"
  SetOutPath "$Active"
  CreateShortCut "$SMPROGRAMS\KappaDex Studio\KappaDex Studio.lnk" "$Active\KappaDex Studio.exe"
  WriteRegStr HKCU "${KEY}" "WizardStartMenu" "yes"
SectionEnd
Section /o "Desktop shortcut" SecDesktop
  SetOutPath "$Active"
  CreateShortCut "$DESKTOP\KappaDex Studio (Cinematic).lnk" "$Active\KappaDex Studio.exe"
  WriteRegStr HKCU "${KEY}" "WizardDesktop" "yes"
SectionEnd
!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
 !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "The Windows application, cinematic art, and Electron runtime."
 !insertmacro MUI_DESCRIPTION_TEXT ${SecMenu} "Add KappaDex Studio to your Start menu."
 !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "Add a shortcut on your desktop."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Function LaunchStudio
  SetOutPath "$Active"
  Exec '"$Active\KappaDex Studio.exe" --prepare-encoder'
FunctionEnd

Section "Uninstall"
  SetShellVarContext current
  StrCpy $Work $INSTDIR
  ReadRegStr $0 HKCU "${KEY}" "InstallLocation"
  ${If} $0 != $INSTDIR
    MessageBox MB_ICONSTOP "This uninstaller does not match the current registered installation."
    Abort
  ${EndIf}
  Push "$Work"
  Call un.SafeDirectory
  Pop $0
  ${If} $0 != 1
    Abort
  ${EndIf}
  !include "${KD_DIRSCHECK_NSH}"
  ClearErrors
  FileOpen $1 "$Work\.kappadex-wizard" r
  ${If} ${Errors}
    Abort
  ${EndIf}
  FileRead $1 $2
  FileClose $1
  ${If} $2 != "${PAYLOAD}"
    Abort
  ${EndIf}
  SetOutPath "$TEMP"
  ClearErrors
  Delete "$Work\KappaDex Studio.exe"
  ${If} ${Errors}
    MessageBox MB_ICONSTOP "Close KappaDex Studio before uninstalling."
    Abort
  ${EndIf}
  ReadRegStr $0 HKCU "${KEY}" "WizardStartMenu"
  ${If} $0 == "yes"
    Delete "$SMPROGRAMS\KappaDex Studio\KappaDex Studio.lnk"
    RMDir "$SMPROGRAMS\KappaDex Studio"
  ${EndIf}
  ReadRegStr $0 HKCU "${KEY}" "WizardDesktop"
  ${If} $0 == "yes"
    Delete "$DESKTOP\KappaDex Studio (Cinematic).lnk"
  ${EndIf}
  !include "${KD_REMOVE_NSH}"
  DeleteRegKey HKCU "${KEY}"
SectionEnd
