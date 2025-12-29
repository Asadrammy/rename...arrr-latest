; NSIS Installer Script for Backend Server
; This creates a standalone installer for the backend-server.exe

!include "MUI2.nsh"

;--------------------------------
; General

Name "Rename...arrr Backend Server"
OutFile "..\backend\dist-installer\Renamearrr-Backend-Setup.exe"
InstallDir "$PROGRAMFILES64\Renamearrr\Backend"
RequestExecutionLevel admin

;--------------------------------
; Interface Settings

!define MUI_ABORTWARNING

;--------------------------------
; Pages

!insertmacro MUI_PAGE_WELCOME
; License page - comment out if LICENSE.txt doesn't exist
; !insertmacro MUI_PAGE_LICENSE "..\LICENSE.txt"
!insertmacro MUI_PAGE_COMPONENTS
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_WELCOME
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_UNPAGE_FINISH

;--------------------------------
; Languages

!insertmacro MUI_LANGUAGE "English"

;--------------------------------
; Installer Sections

Section "Backend Server" SecServer
    SectionIn RO
    
    SetOutPath "$INSTDIR"
    File "..\backend\dist\backend-server.exe"
    
    ; Create uninstaller
    WriteUninstaller "$INSTDIR\Uninstall.exe"
    
    ; Add to Add/Remove Programs
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "DisplayName" "Rename...arrr Backend Server"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "UninstallString" "$INSTDIR\Uninstall.exe"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "Publisher" "Rename...arrr"
    WriteRegStr HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "DisplayVersion" "1.0.0"
    WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "NoModify" 1
    WriteRegDWORD HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend" \
        "NoRepair" 1
SectionEnd

Section "Desktop Shortcut" SecShortcut
    CreateShortcut "$DESKTOP\Renamearrr Backend Server.lnk" "$INSTDIR\backend-server.exe"
SectionEnd

Section "Start Menu Shortcut" SecStartMenu
    CreateDirectory "$SMPROGRAMS\Renamearrr Backend"
    CreateShortcut "$SMPROGRAMS\Renamearrr Backend\Backend Server.lnk" "$INSTDIR\backend-server.exe"
    CreateShortcut "$SMPROGRAMS\Renamearrr Backend\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
SectionEnd

;--------------------------------
; Descriptions

LangString DESC_SecServer ${LANG_ENGLISH} "Install the backend server executable."
LangString DESC_SecShortcut ${LANG_ENGLISH} "Create a desktop shortcut."
LangString DESC_SecStartMenu ${LANG_ENGLISH} "Create Start Menu shortcuts."

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecServer} $(DESC_SecServer)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecShortcut} $(DESC_SecShortcut)
  !insertmacro MUI_DESCRIPTION_TEXT ${SecStartMenu} $(DESC_SecStartMenu)
!insertmacro MUI_FUNCTION_DESCRIPTION_END

;--------------------------------
; Uninstaller Section

Section "Uninstall"
    Delete "$INSTDIR\backend-server.exe"
    Delete "$INSTDIR\Uninstall.exe"
    
    ; Remove shortcuts
    Delete "$DESKTOP\Renamearrr Backend Server.lnk"
    RMDir /r "$SMPROGRAMS\Renamearrr Backend"
    
    ; Remove directory if empty
    RMDir "$INSTDIR"
    
    ; Remove from registry
    DeleteRegKey HKLM "Software\Microsoft\Windows\CurrentVersion\Uninstall\RenamearrrBackend"
SectionEnd

