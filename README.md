
# Ledger — Personal Finance Dashboard

A lightweight, client-side personal finance dashboard built with Vue 3 and Chart.js. This repository contains a responsive UI for tracking income, expenses, and savings goals. The app supports local persistence (so data survives between browser sessions), optional Firebase sync, and import/export for backup/restore.

**Contents**
- **Description:** Ledger UI with charts and modals to add and manage transactions and goals.
- **Files:**
  - [index.html](index.html) — main app markup and Vue mount point.
  - [styles.css](styles.css) — all styles extracted and formatted.
  - [script.js](script.js) — Vue app logic, demo data, Firebase stub, and local persistence.
  
**Features**
- Dashboard with KPIs (income, expenses, balance).
- Interactive charts: bar, line, pie/doughnut (Chart.js).
- Transactions view with search, category filters, and quick-add modal.
- Goals view with progress bars and updates.
- Local persistence using `localStorage` (data is saved automatically).
- Import / Export JSON to back up or move data between devices.
- Optional Firebase sync (anonymous auth) — demo data used when Firebase not configured.

Getting started
1. Open the project folder in your editor.
2. Serve the folder (recommended) or open `index.html` in a browser.

Quick local server (recommended):
```powershell
# from project root
python -m http.server 8000
# then open http://localhost:8000 in a browser
```

Local persistence details
- The app stores transactions and goals in the browser `localStorage` under the key `ledger_data_v1` so entries persist between sessions.
- On startup the app prefers loading saved local data if present. If no local data exists, it falls back to demo data or Firebase (if configured).

Import / Export
- Use the `Export` button in the top bar to download a `ledger-data.json` file containing transactions and goals.
- Use the `Import` button to load a previously exported JSON file. Imported data replaces the current in-memory dataset and is saved locally.

Resetting local data
- To clear stored data you can remove the `ledger_data_v1` key from browser storage (DevTools → Application → Local Storage) or run this in the browser console:
```javascript
localStorage.removeItem('ledger_data_v1');
location.reload();
```

Firebase setup (optional)
- Open `script.js` and replace the `FIREBASE_CONFIG` placeholder with your Firebase project's config.
- The app uses anonymous auth and reads/writes to `users/{uid}/transactions` and `users/{uid}/goals` when Firebase is available.

Notes for developers
- `script.js` is an ES module and the app should be served over HTTP (not file://) in many browsers.
- To modify styles, edit `styles.css`.
- To change demo data, update the `DEMO_TX` and `DEMO_GOALS` arrays in `script.js`.

License
This project is provided as-is for learning and prototyping.
