Set WshShell = CreateObject("WScript.Shell")
WshShell.CurrentDirectory = "C:\Users\SKN\.gemini\antigravity\scratch\nse-fno-scanner"
WshShell.Run "cmd.exe /c npx.cmd electron .", 0, False
