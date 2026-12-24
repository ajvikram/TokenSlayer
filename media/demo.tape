# Re-record from the repository root: vhs media/demo.tape
Output media/demo.gif
Set Shell bash
Set FontSize 18
Set Width 1200
Set Height 640
Set Padding 20
Set Framerate 12
Set TypingSpeed 20ms
Set Theme "Dracula"

Hide
Type "export PS1='$ ' FILE=mcp-server/eval/fixtures/auth_service.ts && clear" Enter
Show

Type "# What an agent reads today: the whole file" Enter
Type "cat $FILE" Enter
Sleep 1500ms
Type "clear" Enter
Type "# What it reads with TokenSlayer" Enter
Type "node standalone/tokenslayer.js $FILE" Enter
Sleep 5s
Type "clear" Enter
Type "# Bigger files save more" Enter
Type "node standalone/tokenslayer.js src/extension.ts | head -3" Enter
Sleep 3s
