# Mallow

A small, offline cat companion. Time away restores energy and lets irritation fade. There are no reminders, deadlines or care requirements.

## Windows 10/11 x64

Extract the full Windows ZIP and run **Mallow.exe** inside the folder. Keep the resources folder beside it. The portable build is unsigned. Windows may display an unknown publisher warning. No administrator privileges are required.

Mallow lives on the primary display. Right-click the cat or click its tray icon for settings. The tray menu also offers a visibility switch, two toys and Quit. Choose a toy and click or drag on the desktop to place it. That one gesture takes over desktop input. Right-click to cancel. Otherwise pointer events pass through outside the cat's bounding area. Enable Follow pointer for occasional visits.

A local Windows PowerShell helper checks the foreground window rectangle and the shell's user notification state every 650 ms. Mallow can jump onto the foreground window's top edge when there is space, and returns to the work area bottom. Fullscreen detection uses primary display coverage and shell reports for presentation, busy and fullscreen states. App-specific slide shows in ordinary windows may go undetected. A managed device blocking PowerShell or Add-Type can disable these features. Use the tray to hide manually. Multi-monitor roaming is not implemented.

## Android

Install Mallow.apk on Android 8 or later with a current Android System WebView. This is a test-signed APK for sideloading. Open Mallow once, then go Home. Long-press an empty area, select Widgets, find Mallow and drag it onto an empty launcher page. Long-press the widget to expand it. Page creation and the exact grid depend on the launcher. Tap the scene to open the interactive room. No overlay, Internet, notification or background service permission is used.

[Android widget limitations](https://developer.android.com/develop/ui/views/appwidgets/overview#limitations) restrict gestures and layouts. A standard RemoteViews widget cannot host this custom Canvas/WebView. [Scheduled updates](https://developer.android.com/develop/ui/views/appwidgets/advanced#update-periodically) have a 30-minute minimum interval and may be deferred. When the activity pauses it renders four small stills using the current coat, visibility and size. The provider requests hourly updates to pick morning, daytime, evening or nighttime. These are representative scenes, not live simulation. Before the first save a bundled illustration is used. The app animates continuously while visible, with changing sunlight and a gradual dusk tint.

## Spending time together

- Tap near Mallow to call. On Windows tap the cat itself.
- Stroke across the fur without pausing. For a lift, press for about half a second before dragging. Release above the desired spot. The cat lands on an available surface.
- In the room, select Yarn or Moth and drag or tap. Tap the same button again to put it away.
- Short sessions are fine. Waking a sleeping cat or repeated handling can trigger a swat or retreat. A happy stroke can produce a slow blink, roll and optional synthesized purr.
- Try Quiet for 15 fps, Balanced for 30 or Smooth for up to 60. Sleep caps motion at 12 fps. The room background is cached. The desktop clears only the animated regions. Electron includes a Chromium runtime and uses more memory than a native sprite.

## Share one cat

Sync is manual and works without a server. Settings → Export on the first device creates Mallow.json. Transfer it by USB or your preferred file provider and use Settings → Import on the second. Accept the replacement prompt only when adopting the first cat. Export a backup of any different cat first. After playing offline on both, export from A, import on B, then export B's merged copy and import on A. Repeat whenever you want to sync. Keep clocks set correctly.

The file includes a random cat ID, stable personality, learned habits, coat and latest mood/position snapshot. Each installation owns a row of cumulative counters. Merging takes per-counter maxima, so repeated imports are safe. The most recent mood snapshot wins with a deterministic tie break. Coat edits have their own clock. Audio, visibility, motion, size and pointer settings are device-local. A larger time jump settles the cat instead of replaying activities. Local saves occur periodically and on interaction or page exit. Export before uninstalling or replacing a test build with a build signed using another key.

## Build and test

Use Node.js 24. Run `node mind.test.js` with no dependencies. For renderer tests install Playwright using `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`. Serve the assets with `python3 -m http.server 8061 --bind 127.0.0.1 --directory web`. In another terminal run `node checks/render.cjs`. CHROMIUM_PATH can select an installed Chromium. These tests mock the Electron bridge.

On Windows run `npm ci`, then `npm start` or `npm run dist` for a portable executable in dist. The supplied ZIP uses the unpacked official Electron 45.8.2 win32-x64 runtime. To reproduce that layout replace resources/default_app.asar with a resources/app directory containing package.json, windows and web. Copy windows/watch.ps1 to resources/windows/watch.ps1 and rename electron.exe to Mallow.exe. Retain both license files.

For Android use Linux or WSL, a JDK 21, zip and Android SDK command line tools. Set JAVA_HOME and ANDROID_HOME. Install `sdkmanager "platforms;android-35" "build-tools;35.0.0"`, then run `bash android/build.sh`. This packages the shared web directory with aapt2, compiles Java and DEX, aligns and signs android/build/Mallow.apk and runs apksigner verify. By default a local test key is generated in android/build. For release builds set KEYSTORE to an existing private single-key keystore and STORE_PASSWORD to its password, with the same key password. Keep keys outside source control. The CI workflow builds both platforms and uploads test artifacts. CI-generated Android test keys change between clean builds.

## Code map and verification

- web/mind.js handles state, merging, weighted decisions, interrupts and motion. Add actions to the validation list and the weighted choices in Mind.choose.
- web/cat.js draws a procedural articulated rig with blended poses. web/room.js draws the environment. web/app.js coordinates input, render scheduling and host integration.
- windows contains Electron IPC, tray and foreground detection. android/src/main contains the native WebView host, document picker and widget.

The builds were prepared on Linux. Before distribution check a real Windows taskbar, scaled displays, slideshow switching, click-through, export and tray exit. On Android check launcher resizing, overnight widget updates, screen rotation, document import and offline relaunch. Check cross-device round trips with two copies of one save. Battery consumption and native memory use have not been profiled.
