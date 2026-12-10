# Original DS Cartridge Player

Open the `ds/` site in a browser and select an unzipped `.nds` cartridge dump. The page validates basic header fields, then passes an in-browser blob URL to the emulator. It does not accept or send the file through a server upload form. The emulator runtime and its assets load from the official EmulatorJS CDN; netplay is not configured.

Touch input is available on phones. Use the emulator's settings to inspect or remap keyboard, controller, and touch controls. Save in-game and use the emulator's save-file management to export a backup. Do not rely on private browsing for persistent saves.

This separate player does not replace the Sinnoh fan remake, and no commercial game ROM or BIOS is included. Powered by [EmulatorJS 4.2.3](https://github.com/EmulatorJS/EmulatorJS/tree/v4.2.3) and the [melonDS core](https://emulatorjs.org/docs/systems/nintendo-ds/).
