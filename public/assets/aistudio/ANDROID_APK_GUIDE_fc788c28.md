# Android APK & Google Play Store Porting Guide

This machine currently does not have **Node.js**, **Java (JDK 17)**, **Gradle**, or the **Android SDK** installed, so an `.apk` binary could not be compiled directly here. Everything else is **already pre-configured** for a one-command Android APK build.

---

## Option A — Fastest Zero-Install APK (GitHub Actions Cloud Build)

The included workflow [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) automatically installs Node, Java 17, Android SDK, Capacitor, builds the APK, and uploads `app-debug.apk`.

1. Create a new GitHub repository and push this entire `desi-horror-haveli-1998` folder to the `main` branch.
2. Open **Actions → Build Android APK (Haveli 1998)** in GitHub.
3. Wait ~3–4 minutes for the green checkmark.
4. Under **Artifacts**, download **`haveli-1998-debug-apk`** and extract **`app-debug.apk`**.
5. Install on any Android phone (allow "Install unknown apps" for testing).

---

## Option B — Build APK Locally with Capacitor + Android Studio

1. Install **Node.js LTS (20+)** and **Android Studio** (includes JDK 17 + Android SDK + Build Tools).
2. In the project folder (`desi-horror-haveli-1998`), run:
   ```bash
   npm install
   npm run prepare:www
   npx cap add android
   npx cap sync android
   ```
3. Force **landscape fullscreen** in `android/app/src/main/AndroidManifest.xml`:
   Add `android:screenOrientation="sensorLandscape"` inside the `<activity android:name=".MainActivity" ...>` tag.
4. Build the debug **APK**:
   ```bash
   cd android
   ./gradlew assembleDebug
   ```
   Output APK location:
   ```
   android/app/build/outputs/apk/debug/app-debug.apk
   ```
   (On Windows PowerShell/CMD use `gradlew.bat assembleDebug`.)
5. Install straight to a connected Android device:
   ```bash
   adb install -r android/app/build/outputs/apk/debug/app-debug.apk
   ```

---

## Option C — Production Signed Release (APK / Google Play `.aab`)

1. Open Android Studio: `npx cap open android`.
2. In Android Studio: **Build → Generate Signed Bundle / APK...**
3. Choose **Android App Bundle (.aab)** for Google Play Store upload (or **APK** for direct sideloading).
4. Create/select your upload keystore (back it up safely!).
5. Next polish steps before Play Store submission:
   - Replace app icon & splash screen via `@capacitor/assets`.
   - Hide system status/navigation bars in `MainActivity.java` using `WindowInsetsControllerCompat` (sticky immersive mode).
   - Add `KEEP_SCREEN_ON` window flag during gameplay so the screen doesn't dim.
   - Add localized Hindi/English subtitle toggles, real recorded *ghungroo* / thunder SFX, and an extra room/puzzle for Act 2.
   - Complete Google Play **targetSdkVersion 34+**, Data Safety form, privacy policy, and landscape tablet screenshots.
