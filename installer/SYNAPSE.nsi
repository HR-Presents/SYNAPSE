Unicode true

!include "MUI2.nsh"

# SYNAPSE LICENSE COMPLIANCE - guarded review draft
!ifndef SYNAPSE_INTERNAL_LICENSE_TEST
  !ifndef SYNAPSE_LICENSE_REVIEW_COMPLETE
    !error "License review pending. Use internal-test mode only for private acceptance."
  !endif
!endif

Name "SYNAPSE"
Caption "SYNAPSE Setup"
!ifdef SYNAPSE_INTERNAL_LICENSE_TEST
OutFile "..\release-artifacts\SYNAPSE-v0.1.0-INTERNAL-LICENSE-TEST-Setup.exe"
!else
OutFile "..\release-artifacts\SYNAPSE-v0.1.0-Setup.exe"
!endif

InstallDir "$LOCALAPPDATA\Programs\HR-Presents\SYNAPSE"

RequestExecutionLevel user

SetCompressor /SOLID lzma
ShowInstDetails show
ShowUninstDetails show

VIProductVersion "0.1.0.0"

VIAddVersionKey "ProductName" "SYNAPSE"
VIAddVersionKey "CompanyName" "HR-Presents"
VIAddVersionKey "FileDescription" "SYNAPSE Installation"
VIAddVersionKey "FileVersion" "0.1.0"
VIAddVersionKey "ProductVersion" "0.1.0"

!define MUI_ABORTWARNING

!define MUI_FINISHPAGE_RUN "$INSTDIR\SYNAPSE.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Launch SYNAPSE"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Function .onInit

    System::Call 'kernel32::OpenMutexW(i 0x100000, i 0, w "Local\HRPresents-SYNAPSE") p .r0'

    StrCmp $0 0 ready

    System::Call 'kernel32::CloseHandle(p r0)'

    MessageBox MB_OK|MB_ICONEXCLAMATION "SYNAPSE is running. Select Exit SYNAPSE from the system tray, then restart the installer."

    Abort

    ready:

FunctionEnd

Section "SYNAPSE Application"

    SetShellVarContext current

    SetOutPath "$INSTDIR"

    RMDir /r "$INSTDIR\_internal"

    File /r "..\release-artifacts\desktop\SYNAPSE\*"

    # Application-owned licensing materials (no learner data)
    File "..\LICENSE"
    File "..\NOTICE"
    File "..\THIRD_PARTY_NOTICES.md"
    SetOutPath "$INSTDIR\licenses"
    File /r "..\licenses\*"
    SetOutPath "$INSTDIR"

    WriteUninstaller "$INSTDIR\Uninstall.exe"

    CreateDirectory "$SMPROGRAMS\HR-Presents"

    CreateShortCut "$DESKTOP\SYNAPSE.lnk" "$INSTDIR\SYNAPSE.exe"

    CreateShortCut "$SMPROGRAMS\HR-Presents\SYNAPSE.lnk" "$INSTDIR\SYNAPSE.exe"

    CreateShortCut "$SMPROGRAMS\HR-Presents\Uninstall SYNAPSE.lnk" "$INSTDIR\Uninstall.exe"

    WriteRegStr HKCU "Software\HR-Presents\SYNAPSE" "InstallLocation" "$INSTDIR"

    WriteRegStr HKCU "Software\HR-Presents\SYNAPSE" "Version" "0.1.0"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "DisplayName" "SYNAPSE"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "DisplayVersion" "0.1.0"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "Publisher" "HR-Presents"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "InstallLocation" "$INSTDIR"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "DisplayIcon" "$INSTDIR\SYNAPSE.exe"

    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "UninstallString" '"$INSTDIR\Uninstall.exe"'

    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "NoModify" 1

    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE" "NoRepair" 1

SectionEnd

Function un.onInit

    System::Call 'kernel32::OpenMutexW(i 0x100000, i 0, w "Local\HRPresents-SYNAPSE") p .r0'

    StrCmp $0 0 ready

    System::Call 'kernel32::CloseHandle(p r0)'

    MessageBox MB_OK|MB_ICONEXCLAMATION "Exit SYNAPSE from the system tray before uninstalling."

    Abort

    ready:

FunctionEnd

Section "Uninstall"

    SetShellVarContext current

    Delete "$DESKTOP\SYNAPSE.lnk"

    Delete "$SMPROGRAMS\HR-Presents\SYNAPSE.lnk"

    Delete "$SMPROGRAMS\HR-Presents\Uninstall SYNAPSE.lnk"

    RMDir "$SMPROGRAMS\HR-Presents"

    Delete "$INSTDIR\SYNAPSE.exe"

    RMDir /r "$INSTDIR\_internal"

    # Remove only the dedicated application licensing directory
    Delete "$INSTDIR\LICENSE"
    Delete "$INSTDIR\NOTICE"
    Delete "$INSTDIR\THIRD_PARTY_NOTICES.md"
    RMDir /r "$INSTDIR\licenses"
    Delete "$INSTDIR\Uninstall.exe"

    RMDir "$INSTDIR"

    DeleteRegKey HKCU "Software\HR-Presents\SYNAPSE"

    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\SYNAPSE"

    DetailPrint "Learner data has been preserved."

SectionEnd
