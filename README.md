# Prime Tanki — Client (Test Server)

**BETA · Pre-release**

Game client and launcher for **Prime Tanki**, configured for the **Test server**
(`game.playprimetanki.com`).

## Contents
- `PrimeTankiLauncher.exe` — launcher (checks for updates, launches the game)
- `game/` — Adobe AIR captive-runtime game client (`Prime Tanki.exe`, `battles.swf`)
- `ui/` — launcher UI (HTML/CSS/JS)
- `launcher.json`, `game/socketTest.cfg` — server/launcher configuration

## Download note
> **`PrimeTankiLauncher.exe` is stored with [Git LFS](https://git-lfs.com).**
> Install Git LFS first, then `git clone` the repo -- otherwise (including GitHub's "Download ZIP") you'll get a tiny placeholder file instead of the real launcher and it won't run.

## Run
Launch `PrimeTankiLauncher.exe`, or run `game/Prime Tanki.exe` directly.
The client connects to the Test server defined in `game/socketTest.cfg`.

---
*Pre-release build for testing. Not the production/live client.*
