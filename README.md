
# Ledger — Personal Finance Dashboard

Ledger is a single-page personal finance dashboard powered by Vue 3 and Chart.js. It lets you track income, expenses, balances, and savings goals entirely in the browser, with optional Firebase sync if you want a cloud copy. All data stays in `localStorage` by default, so nothing leaves your machine unless you opt in.

## Features
- Responsive dashboard with income, expense, and net balance KPIs.
- Multiple chart types (bar, line, doughnut, pie, savings-rate) rendered by Chart.js.
- Transactions workspace with month filter, category pills, search, and quick-add modals.
- Dedicated savings-goals view with progress bars, inline updates, and completion status.
- Import/Export flow that saves data as JSON (`ledger-data.json`).
- Auto-bootstrapping from bundled JSON demo data when `localStorage` is empty.
- Optional Firebase bootstrap (anonymous auth + Firestore) if you drop in your own credentials.

## Project Structure
- [index.html](index.html) — root layout, Vue mount point, and modal markup.
- [styles.css](styles.css) — custom Syne/DM font stack, dashboard layout, and color system.
- [script.js](script.js) — Vue app, demo datasets, persistence, Chart.js plumbing, Firebase hooks.
- [ledger-data.json](ledger-data.json) — starter dataset loaded automatically when no local data exists.
- [year-2025.json](year-2025.json) — extended sample you can import manually for a full year of entries.

## Getting Started
1. Clone or download this folder.
2. Serve it over HTTP (recommended) so fetch requests for JSON files succeed.
3. Visit the served URL in a modern browser.

### Quick Local Server
```powershell
# from project root
python -m http.server 8000
# open http://localhost:8000
```
Other static servers (VS Code Live Server, `npx serve`, etc.) work as well.

### Data Flow & Persistence
- All data lives under the `ledger_data_v1` key in `localStorage`.
- On load, the app tries (in order): existing `localStorage`, then bundled JSON files (`ledger-data.json`, `data.json`, `sample-2025.json`).
- As soon as a file loads successfully its contents are persisted to `localStorage`, so you only need to import once per browser.

### Import / Export
- `Export` downloads the current transactions + goals as `ledger-data.json`.
- `Import` accepts a JSON file with `{ transactions: [], goals: [] }`. Imported data replaces the current in-memory dataset and is saved to `localStorage`.
- You can also inject data via the browser console:
  ```javascript
  fetch('ledger-data.json')
    .then(r => r.json())
    .then(d => { localStorage.setItem('ledger_data_v1', JSON.stringify(d)); location.reload(); });
  ```

### Clearing Local Data
Use DevTools → Application → Local Storage and delete `ledger_data_v1`, or run:
```javascript
localStorage.removeItem('ledger_data_v1');
location.reload();
```

## Tech Stack
- Vue 3 (Composition API) for state, modals, and computed views.
- Chart.js 4.4 for visualizations.
- Vanilla CSS with modern layout primitives (grid/flex) and a custom palette.
- Optional Firebase (App, Auth, Firestore) loaded from the CDN build.
