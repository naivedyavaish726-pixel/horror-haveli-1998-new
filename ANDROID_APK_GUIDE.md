# Desi Horror: Haveli 1998 — Android APK & GitHub Guide

This project is pre-configured to build **Desi Horror: Haveli 1998** (`com.desihorror.haveli1998`) into an installable Android **`.apk`** file automatically using **GitHub Actions** + **Capacitor**.

## Option A — Automatic APK on GitHub (Recommended)

1. Push this project to your GitHub repository (`main` branch). Make sure `.github/workflows/build-apk.yml` and `capacitor.config.json` are included.
2. Open your repository on GitHub and click the **Actions** tab.
3. Wait ~3–4 minutes for **Build Android APK (Haveli 1998)** to finish with a green checkmark.
4. Download **`haveli-1998.apk`** from either:
   - **Actions → latest run → Artifacts → `haveli-1998-debug-apk`**, or
   - **Releases** on the right sidebar of your repository.
5. Install `haveli-1998.apk` on any Android 8.0+ phone (enable "Install unknown apps" when prompted).

## Option B — Local Android Studio Build

```bash
npm install
npm run build
npm install --no-save @capacitor/core@^6.1.2 @capacitor/cli@^6.1.2 @capacitor/android@^6.1.2
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
```

Output file: `android/app/build/outputs/apk/debug/app-debug.apk`
(Rename it to `haveli-1998.apk` and place it inside `public/downloads/` if you want the website download button to serve the binary directly.)
