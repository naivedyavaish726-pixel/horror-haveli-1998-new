# Desi Horror: Haveli 1998

A first-person Indian survival-escape horror vertical slice with a **live horror download website**, **zero-dependency WebGL + Web Audio browser build**, and **automated Android APK + GitHub Pages deployment**.

## Repository Layout
- **`/` (root)** — Official horror APK download website (`index.html`, `styles.css`, `script.js`, `assets/hero-haveli.jpg`, `downloads/`)
- **`/game/`** — Complete playable 3D WebGL survival-escape horror game (`index.html`, `styles.css`, `manifest.webmanifest`, `src/`)
- **`.github/workflows/build-apk-and-pages.yml`** — Automatically builds `haveli-1998.apk` AND publishes the website + playable game + real downloadable APK to GitHub Pages on every push to `main`.

## One-Time Setup on GitHub (3 Minutes)
1. Create a **Public** repo on GitHub named `haveli-1998`.
2. Push this folder to the `main` branch (make sure the hidden `.github` folder is included).
3. Go to **Settings → Pages → Source** and choose **GitHub Actions**.
4. Open the **Actions** tab and wait ~3–4 minutes for **Build APK & Deploy GitHub Pages** to turn green.
5. Done! Your site is live at:
   - **Horror Download Website:** `https://<YOUR-USERNAME>.github.io/haveli-1998/`
   - **Playable Browser Game:** `https://<YOUR-USERNAME>.github.io/haveli-1998/game/`
   - **Direct APK Download:** `https://<YOUR-USERNAME>.github.io/haveli-1998/downloads/haveli-1998.apk`

## Run Locally
Double-click `start_game.bat` (or run `python serve.py`) and open:
- Website: `http://127.0.0.1:8080/`
- Game: `http://127.0.0.1:8080/game/`
