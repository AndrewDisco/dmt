; Custom NSIS installer script for IPTO.AI Data Management Tool

; Set installation directory permissions
!macro customInstall
  ; Ensure the installation directory has proper permissions
  ; AccessControl::GrantOnFile "$INSTDIR" "(BU)" "GenericRead + GenericExecute"

  ; Create necessary data directories
  CreateDirectory "$APPDATA\IPTO.AI\DMT"
  CreateDirectory "$APPDATA\IPTO.AI\DMT\data"
  CreateDirectory "$APPDATA\IPTO.AI\DMT\models"

  ; Set data directory permissions
  ; AccessControl::GrantOnFile "$APPDATA\IPTO.AI\DMT" "(BU)" "FullAccess"
!macroend

; Custom uninstall cleanup
!macro customUnInstall
  ; Remove application data directory (optional - ask user)
  MessageBox MB_YESNO "Do you want to remove all application data including models and processed files?" IDNO skip_data_removal
    RMDir /r "$APPDATA\IPTO.AI\DMT"
  skip_data_removal:

  ; Remove registry entries
  DeleteRegKey HKCU "Software\IPTO.AI\DMT"
!macroend

; Add to Windows Firewall exceptions
!macro customInstallMode
  ; Add firewall exception for WebRTC functionality
  nsExec::ExecToLog 'netsh advfirewall firewall add rule name="IPTO.AI DMT" dir=in action=allow program="$INSTDIR\${APP_EXECUTABLE_FILENAME}" enable=yes'
!macroend