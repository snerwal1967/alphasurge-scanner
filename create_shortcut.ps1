$WScriptShell = New-Object -ComObject WScript.Shell
$ShortcutPath = "$env:USERPROFILE\Desktop\NSE FNO Stock Scanner.lnk"
$Shortcut = $WScriptShell.CreateShortcut($ShortcutPath)
$Shortcut.TargetPath = "wscript.exe"
$Shortcut.Arguments = """C:\Users\SKN\.gemini\antigravity\scratch\nse-fno-scanner\run_app.vbs"""
$Shortcut.WorkingDirectory = "C:\Users\SKN\.gemini\antigravity\scratch\nse-fno-scanner"
$Shortcut.IconLocation = "shell32.dll,13"
$Shortcut.Description = "NSE 206 F&O Stock Scanner - AlphaSurge Desktop App"
$Shortcut.Save()

Write-Host "Desktop Shortcut created successfully at: $ShortcutPath"
