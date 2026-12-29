#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
tools=${TOOLS:-${ANDROID_HOME}/build-tools/35.0.0}
jar=${PLATFORM:-${ANDROID_HOME}/platforms/android-35/android.jar}
src=src/main
out=$(mktemp -d)
mkdir -p build "$out/classes" "$out/dex"
"$tools/aapt2" compile --dir "$src/res" -o "$out/res.zip"
"$tools/aapt2" link -I "$jar" --manifest "$src/AndroidManifest.xml" --java "$out" -A ../web -o "$out/base.apk" "$out/res.zip"
javac --release 11 -cp "$jar" -d "$out/classes" "$src"/java/pet/mallow/*.java "$out"/pet/mallow/R.java
"$tools/d8" --lib "$jar" --min-api 26 --output "$out/dex" "$out"/classes/pet/mallow/*.class
(cd "$out/dex"; zip -q ../base.apk classes.dex)
"$tools/zipalign" -f 4 "$out/base.apk" "$out/aligned.apk"
key=${KEYSTORE:-build/test.jks}
if [[ -z ${KEYSTORE:-} ]]; then
 export STORE_PASSWORD=android
 if [[ ! -f "$key" ]]; then
 keytool -genkeypair -keystore "$key" -alias mallow -storepass android -keyalg RSA -keysize 2048 -validity 10000 -dname CN=MallowTest
 fi
fi
"$tools/apksigner" sign --ks "$key" --ks-pass env:STORE_PASSWORD --out build/Mallow.apk "$out/aligned.apk"
"$tools/apksigner" verify --verbose build/Mallow.apk
