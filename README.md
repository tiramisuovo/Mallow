# Mallow

A little kitten that lives on your Windows desktop or Android home screen.

- **Windows** — Run Mallow. Right-click the kitten → Monitor. Choose a display or All monitors to roam between screens during walks.
- **Android** — Install the APK and add the Mallow widget. Tap to open, then long-press for settings.

Drag furniture to reposition it. Adjust movement speed and activity separately in settings.

Stroke to pet, drag to move, or place a weather window and choose a city or your current location. Weather is optional and uses [Open-Meteo](https://open-meteo.com/).

## Build

- **Windows** — With Node.js 24, run `npm ci` then `npm run dist`.
- **Android** — On Linux or WSL with JDK 21, Android SDK 35 and Build Tools 35.0.0, set `JAVA_HOME` and `ANDROID_HOME`, then run `bash android/build.sh`.
