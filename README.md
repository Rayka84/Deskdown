Deskdown
A live Windows wallpaper that reads your desktop icon positions and builds the scene around them. Twelve environments, each with day and night.

Try it
No install: open Deskdown-demo.html in a browser and drag the icons around.
On Windows 10/11 (64-bit): run the installer from the release folder. The installer is not digitally signed, so SmartScreen will warn you.
After installing, the Deskdown icon appears next to the clock. Left-click opens settings, right-click opens the menu. "Exit" restores your previous wallpaper.

If something looks wrong
Turn on "Show icon positions" in settings. The boxes should line up exactly with your icons.
%APPDATA%\app.deskdown.wallpaper\deskdown.log records which desktop structure was found, how many icons were read, and what failed.
Building
Requires Node 20, Rust, and Visual Studio Build Tools.

npm install
npm test             # platform logic, clock, scene rotation
npm run dev          # browser preview: / and /settings.html
npm run app:dev      # the app on Windows
npm run app:build    # installer in core/target/release/bundle/nsis
.github/workflows/windows.yml does the same on GitHub and creates a release for every v* tag.

The Python tools need playwright and Pillow:

tools/shoot.py: screenshots every scene in day and night and checks icon label contrast (minimum 4.5).
tools/thumbs.py: regenerates the gallery images.
tools/ui_test.py and test/pause.py: test the UI and motion pause in a browser.
Structure
Folder	Purpose
core/	Windows app (Tauri 2): pinning the window behind icons, reading icons via IFolderView2, monitors, auto-pause, tray menu
renderer/	WebGL2 engine: background, platforms, particles, lighting, smooth platform motion
scenes/	one folder per environment
ui/	wallpaper page, settings, and browser demo
Adding a new environment
Create a folder in scenes/ with four files and add it to scenes/index.js, ui/thumbs.js, and the SCENES list in core/src/settings.rs. npm test verifies the lists match.

index.js: name, eight day colors and eight night colors, and layer painting
background.glsl: scene(uv, p)
platform.glsl: platform(p, w, cell), the platform under each icon
particles.glsl: particle motion and shape
The simplest examples are lava and desert.
