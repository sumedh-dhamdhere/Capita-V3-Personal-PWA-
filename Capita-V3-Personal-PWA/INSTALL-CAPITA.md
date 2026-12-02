# Capita V3 Personal PWA — Installation Guide

Capita is a static Progressive Web App. It keeps transactions in the browser storage of each device; there is no sign-in or cloud synchronization in this edition.

## Before you start

- Deploy the **contents of this folder** to a static HTTPS host (not the ZIP file itself).
- Keep the folder structure intact, especially `assets/`, `manifest.json`, and `sw.js`.
- Open the HTTPS address once while online so the app shell and available chart library can be cached.

## Recommended: host once, install on your devices

### Option A — Netlify (simple drag and drop)

1. Extract `Capita-V3-Personal-PWA.zip` on your computer.
2. Open Netlify and sign in or create an account.
3. Create a new site using manual deploy / drag and drop.
4. Drag the extracted **`mobile v3` folder contents** (the folder containing `index.html`, `manifest.json`, and `sw.js`) into the deploy area. Do not upload only `index.html`.
5. Open the HTTPS site address Netlify gives you.
6. Keep that address private if you do not want other people to find the app. The app's transactions are stored locally, but the website files themselves are publicly reachable at that address unless access controls are added.

### Option B — GitHub Pages

1. Create a private or public GitHub repository. (A private repository can still publish a Pages site depending on your GitHub plan and settings.)
2. Upload all files and folders from this project folder to the repository root.
3. In repository Settings → Pages, select deploy from the `main` branch and `/ (root)`.
4. Wait for GitHub Pages to publish, then open the HTTPS site address.

## Install on Windows laptop

1. Open the Capita HTTPS address in current Google Chrome or Microsoft Edge.
2. Use the browser's Install app icon in the address bar, or open the browser menu and choose **Install Capita** / **Install this site as an app**.
3. Confirm installation. Capita can then open in its own app window and be pinned to Start or the taskbar.

### Run locally on Windows (laptop only)

1. Extract this ZIP.
2. Open the `mobile v3` folder.
3. Double-click `Start-Capita-Windows.bat`.
4. It opens `http://localhost:8000/index.html`. Keep the command window open while using the local copy.
5. On localhost, Chrome/Edge can offer PWA installation and service-worker support.

The local-only launch is for the laptop. A phone cannot install from the laptop's `localhost` address. For phone installation, use the HTTPS hosting steps above.

## Install on Android

1. Open the Capita HTTPS address in Chrome.
2. Tap the three-dot menu → **Install app** (or **Add to Home screen**, depending on browser version).
3. Confirm. Launch Capita from the home screen or app drawer.

## Install on iPhone / iPad

1. Open the Capita HTTPS address in Safari.
2. Tap **Share** → **Add to Home Screen**.
3. Keep **Open as Web App** enabled if that option is shown, then tap **Add**.

## Offline use

- Open the website once while online and allow the service worker to finish installing.
- Reopen Capita from its installed app icon at least once while online before relying on offline access.
- The app shell, CSS, JavaScript, images, and a chart-library copy are cached when available.
- Exchange-rate reference data is refreshed online and saved on the same device; when offline, the last saved reference rates are used. The rates are reference estimates, not live dealing quotes.
- If a file was never cached, the app may show a text fallback instead of that resource while offline.

## Your financial data and backups

- Transactions are stored in that browser/device only. Installing Capita on your laptop and phone creates two separate ledgers; this build does **not** synchronize them.
- Use Settings → Data Management → Export Data (JSON) regularly. Store the downloaded backup somewhere safe.
- A previous non-empty ledger snapshot is also kept locally and can be restored through **Restore Last Backup**. This is a recovery aid, not a substitute for exporting backups.
- Import a JSON backup on another device to copy transactions there. Import replaces that device's current ledger, so export its current records first.
- Browser storage is not encrypted by Capita. Use a device passcode, keep the device account private, and do not enter bank passwords, card PINs, or other credentials.
- Clearing browser/site data, uninstalling the browser, or resetting the device may erase local transactions. Export backups before doing that.

## Important currency note

The selected ledger currency controls formatting and the currency label. It does not convert previously stored transaction amounts. Choose the correct currency before entering records. The default for a new installation is INR.

## Troubleshooting

- **Install option not visible:** confirm that you are using an HTTPS address (or localhost on the laptop), then reopen the site in Chrome/Edge. On iPhone use Safari's Share menu.
- **Offline page not available:** open Capita while online, wait for the page to finish loading, then close and reopen it once.
- **Charts missing offline:** connect once so the Chart.js library can be cached. Transaction entry and stored records remain available without charts.
- **Storage warning:** export your data, then check browser storage permissions/free space. Do not clear site data before making a backup.

