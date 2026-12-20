export const BUILD_APK_WORKFLOW_YML = `name: Build Android APK (Haveli 1998)

on:
  push:
    branches: [ main, master ]
  workflow_dispatch:

permissions:
  contents: write

jobs:
  build-apk:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'

      - name: Setup Java JDK 17
        uses: actions/setup-java@v4
        with:
          distribution: 'temurin'
          java-version: '17'

      - name: Setup Android SDK
        uses: android-actions/setup-android@v3

      - name: Install web dependencies
        run: npm install --legacy-peer-deps

      - name: Build production web app
        run: npm run build

      - name: Install Capacitor & create Android project
        run: |
          npm install --no-save @capacitor/core@^6.1.2 @capacitor/cli@^6.1.2 @capacitor/android@^6.1.2
          if [ ! -d "android" ]; then
            npx cap add android
          fi
          npx cap sync android

      - name: Configure landscape fullscreen in AndroidManifest
        run: |
          MANIFEST="android/app/src/main/AndroidManifest.xml"
          if [ -f "$MANIFEST" ] && ! grep -q "screenOrientation" "$MANIFEST"; then
            sed -i 's/android:name=".MainActivity"/android:name=".MainActivity" android:screenOrientation="sensorLandscape"/' "$MANIFEST"
          fi

      - name: Build debug APK with Gradle
        working-directory: android
        run: |
          chmod +x gradlew
          ./gradlew assembleDebug --no-daemon

      - name: Stage APK as haveli-1998.apk
        run: |
          mkdir -p artifacts
          cp android/app/build/outputs/apk/debug/app-debug.apk artifacts/haveli-1998.apk

      - name: Upload APK artifact
        uses: actions/upload-artifact@v4
        with:
          name: haveli-1998-debug-apk
          path: artifacts/haveli-1998.apk
          retention-days: 30

      - name: Publish GitHub Release with APK
        if: github.ref == 'refs/heads/main'
        uses: softprops/action-gh-release@v2
        with:
          tag_name: v0.1.0-\${{ github.run_number }}
          name: Haveli 1998 v0.1.0 (Build #\${{ github.run_number }})
          body: |
            Automated Android APK build for **Desi Horror: Haveli 1998**.
            Download \`haveli-1998.apk\` below and install on Android 8.0+ (landscape mode).
          files: artifacts/haveli-1998.apk`;

export const CAPACITOR_CONFIG_JSON = `{
  "appId": "com.desihorror.haveli1998",
  "appName": "Haveli 1998",
  "webDir": "dist",
  "bundledWebRuntime": false,
  "android": {
    "allowMixedContent": false,
    "backgroundColor": "#07080d",
    "webContentsDebuggingEnabled": false
  },
  "server": {
    "androidScheme": "https"
  }
}`;

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
