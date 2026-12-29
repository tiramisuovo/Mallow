# Mallow 1.6

A small cat companion that works offline. Time away restores energy and lets irritation fade. There are no reminders, deadlines or care requirements.

## Weather window

Open the menu with a long press on Android or a right click on Windows. Choose **Furniture → Weather window → Place**, then tap a spot. In **Window weather**, choose **Use current location** or enter a town, press **Find** and select a result. Leave it unset to keep the window offline.

Location is optional. Android requests approximate foreground location. Windows needs location services enabled for desktop apps. If detection fails, choose a town. City searches send the typed name to Open-Meteo. Weather requests send coordinates rounded to 0.1 degree. The selection stays on this device and is excluded from cat exports. Forget the location or remove the window to clear it.

The active view checks for new conditions about every 30 minutes. Android widgets can refresh weather for the last selected area on launcher updates. Open the app after travelling to refresh device location. After three hours without a reading the sky returns to a neutral scene on refresh. The launcher controls widget timing.

Weather and city lookup by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The window illustrates weather codes and local day or night.

## Place furniture, offer treats and play

Right-click Mallow on Windows, or tap the Android widget and hold a blank area of the interactive view for about three quarters of a second.

- Open **Furniture**, choose a piece and press **Place**. Click or tap a free spot. The shelf uses both coordinates. Other pieces rest along the bottom at the chosen horizontal position. Placement selects Large mode and keeps one piece per device. Placing another replaces it. Positions adjust to keep a clear landing zone.
- Tap a piece to invite a visit. Mallow can perch on shelves, settle into beds, hop over box rims and approach a post or plant from the side. Turning off **Keep on screen** restores rotation. **Clear furniture** removes the piece and selects Compact mode. Switch Space to Automatic or Large to resume spontaneous visits.
- **Offer a treat** serves a small dish. Mallow finishes landing before eating. No hunger meter, timers, rewards or health effects are attached to feeding.
- **Butterfly** starts a chase. Mallow looks up, runs, waits for lower passes and leaps. Random butterflies may also be watched or ignored. Moving toys no longer drag the kitten into the air.

The widget uses the last selected furniture and adapts the layout to its own grid, including a fixed shelf height. Use the interactive view for precise placement, live physics, feeding and direct play. Furniture placement stays on the device. Personality and preferences travel with the exported cat.

## Space and play

Open the contextual menu and choose **Space**. Automatic uses compact mode on small surfaces. Compact keeps the wallpaper clear except for Mallow and passing visitors. Large introduces one temporary furnishing at a time. A minimum size still applies so that Mallow fits. In Automatic, the Android widget uses the larger layout at 250 × 300 dp or above when there is room around the selected cat size. In the interactive view Automatic starts at 325 × 310 CSS pixels with clearance for the rig. Try Compact on Windows if you prefer less movement.

Tap an unoccupied part of a prop to invite Mallow to investigate. A post offers a scratch, a blanket invites kneading, a box offers cover and a wooden shelf or climbing platform provides a lookout. Items fade out between visits. While a visit is in progress its furniture stays put. Visitors range from rolling yarn to butterflies, a seasonal trinket and a rare firefly. A curious cat may stalk, watch or pounce. Sleep and quiet time take priority. Try the yarn or moth from the contextual menu to play directly.

Save files from earlier releases remain readable. Optional preference counters track individual objects across installations. Update both devices before exchanging new saves, since older releases cannot interpret new pose names.

## Windows 10/11 x64

Quit any running copy of Mallow. Extract the full Windows ZIP into a new folder and run **Mallow.exe** inside the folder. Keep the resources folder beside it. The portable build is unsigned. Windows may display an unknown publisher warning. No administrator privileges are required.

Mallow lives on the primary display. Right-click the cat or click its tray icon for settings. The tray menu also offers a visibility switch, two toys and Quit. Choose a toy and click or drag on the desktop to place it. That one gesture takes over desktop input. Right-click to cancel. Otherwise pointer events pass through outside the cat and interactive object bounds. Enable Follow pointer for occasional visits.

A local Windows PowerShell helper checks the foreground window rectangle and the shell's user notification state every 650 ms. Mallow can jump onto the foreground window's top edge when there is space, and also wander across the primary work area. Drag the cat to set a temporary resting location. Fullscreen detection uses primary display coverage and shell reports for presentation, busy and fullscreen states. App-specific slide shows in ordinary windows may go undetected. A managed device blocking PowerShell or Add-Type can disable these features. Use the tray to hide manually. Multi-monitor roaming is not implemented.

## Android

Install Mallow-1.6.apk on Android 8 or later with an up-to-date Android System WebView. The supplied test APK uses the same test key as the original download. Install over the original to keep your cat. Export before uninstalling. On the home screen, open the launcher's widget picker, find Mallow, drag it onto the wallpaper and resize it. If an older widget stays cached, remove just the widget and add it again.

Tap the widget to call the cat and open the smooth interactive activity. Android displays the system wallpaper through the transparent WebView and window. No wallpaper screenshot, floating overlay, background service or notification is used. Back returns to the launcher. The interactive activity occupies the screen and receives touches while open. The widget itself occupies its grid cells, including its transparent pixels.

### Launcher animation

[Android RemoteViews](https://developer.android.com/reference/android/widget/RemoteViews) supports ViewFlipper and ImageView. [Widget gestures](https://developer.android.com/develop/ui/views/appwidgets/overview#limitations) are launcher-controlled. The launcher can flip transparent PNG poses exported from the same kitten rig as the interactive view. The provider layers sprite sequences, passing objects and optional furniture using time, available dimensions, sleep, playfulness, position, size and coat. It uses fewer frames during rest. Launcher playback is a simplified representation and does not advance the saved simulation. Routes repeat until the next update. The launcher controls playback and may pause it, show only one pose or add its own widget chrome. Tap for continuous autonomous behaviour and direct gestures. Hidden cats can be restored from the app menu.

Active poses request 180 ms per frame, Quiet uses 340 ms and resting poses use 1350 ms. The app requests a new route on resize, leaving the activity and roughly every 30 minutes, the [minimum scheduled update period](https://developer.android.com/develop/ui/views/appwidgets/advanced#update-periodically). No per-frame service, alarm or network request is needed.

## Spending time together

- Right-click Mallow on Windows. In the Android activity, hold still for about three quarters of a second anywhere to open the contextual menu. The launcher reserves long presses for moving and resizing widgets.
- Tap to call. Stroke across the fur immediately to pet. To lift, hold for about half a second and start dragging before the menu opens.
- Choose Yarn or Moth in the menu, then tap or drag to play for one gesture. Signs of affection or sleep appear briefly when relevant.
- Quiet, Balanced and Smooth cap interactive playback at 15, 30 and 60 fps. Sleep caps it at 12 fps. Electron includes Chromium and uses more memory than a native sprite.

## Share one cat

Sync is manual and works without a server. Settings → Export on the first device creates Mallow.json. Transfer it by USB or your preferred file provider and use Settings → Import on the second. Accept the replacement prompt only when adopting the first cat. Export a backup of any different cat first. After playing offline on both, export from A, import on B, then export B's merged copy and import on A. Repeat whenever you want to sync. Keep clocks set correctly.

The file includes a random cat ID, stable personality, learned habits, coat and latest mood/position snapshot. Each installation owns a row of cumulative counters. Merging takes per-counter maxima, so repeated imports are safe. The most recent mood snapshot wins with a deterministic tie break. Coat edits have their own clock. Audio, visibility, motion, size and pointer settings are device-local. A larger time jump settles the cat instead of replaying activities. Local saves occur periodically and on interaction or page exit. Export before uninstalling or replacing a test build with a build signed using another key.

## Build and test

Use Node.js 24. Run `node mind.test.js`, `node world.test.js` and `node physics.test.js` with no dependencies. For renderer tests install Playwright using `npm install --no-save --package-lock=false playwright` and `npx playwright install chromium`. Serve the assets with `python3 -m http.server 8061 --bind 127.0.0.1 --directory web`. In another terminal run `node checks/render.cjs`, `node checks/play.cjs` and `node checks/weather.cjs`. CHROMIUM_PATH can select an installed Chromium. These tests simulate both host bridges. Run `bash checks/widget.sh` with JDK 21 for route and sprite checks. With the same local server, `node checks/sprites.cjs` regenerates launcher assets after rig edits. Run `node checks/proportions.cjs` to compare four poses in all three coats. On Linux, `node checks/illustrations.cjs` renders a PNG sheet under /tmp. With FFmpeg installed, `node checks/preview.cjs` produces a transparent WebP demonstration there.

On Windows run `npm ci`, then `npm start` or `npm run dist` for a portable executable in dist. The supplied ZIP uses the unpacked official Electron 45.8.2 win32-x64 runtime. To reproduce that layout replace resources/default_app.asar with a resources/app directory containing package.json, windows and web. Copy windows/watch.ps1 to resources/windows/watch.ps1 and rename electron.exe to Mallow.exe. Retain both license files.

For Android use Linux or WSL, a JDK 21, zip and Android SDK command line tools. Set JAVA_HOME and ANDROID_HOME. Install `sdkmanager "platforms;android-35" "build-tools;35.0.0"`, then run `bash android/build.sh`. This packages the shared web directory with aapt2, compiles Java and DEX, aligns and signs android/build/Mallow.apk and runs apksigner verify. By default a local test key is generated in android/build. For release builds set KEYSTORE to an existing private single-key keystore and STORE_PASSWORD to its password, with the same key password. Keep keys outside source control. The CI workflow builds both platforms and uploads test artifacts. CI-generated Android test keys change between clean builds.

## Code map and verification

- web/mind.js handles state, merging, weighted decisions, interrupts and motion. Add actions to the validation list and the weighted choices in Mind.choose.
- web/physics.js defines floor contacts, furniture clearances, shelf height, gravity and arcs. Collision shapes approximate the cat and props. Fur, tails and paw gestures can overlap the artwork.
- web/world.js defines encounter weights, cooldowns, motion, and furniture sequences. web/objects.js draws the layers. Update checks/sprites.cjs and Route.java to include new poses in the Android widget.
- web/cat.js draws a procedural articulated rig with blended poses. web/app.js coordinates input, render scheduling and host integration.
- windows contains Electron IPC, tray and foreground detection. android/src/main contains the native WebView host, document picker and widget.

The builds were prepared on Linux. Before distribution check a real Windows taskbar, scaled displays, slideshow switching, click-through, export and tray exit. On Android check wallpaper transparency, launcher resizing, playback after screen unlock, rotation, widget taps, long press and offline relaunch. Check cross-device round trips with two copies of one save. Battery consumption and native memory use have not been profiled.
