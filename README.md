# MessMate2.0

A glassmorphic, mobile-first **8-Friends Mess & Personal Finance** web app with Day/Night themes, full inline editability & `±` adjustments, separate Quick Copy statements, Important Details (Notes & Checklists), rearrangeable/custom tabs, JSON Backup Export/Import, and **Zero-Config Per-Gmail Firebase Cloud Sync**.

## Included Files
- `index.html` — Main app shell (with sticky frosted Day/Night header)
- `css/styles.css` — Glassmorphic Day/Night design system
- `js/state.js` — LocalStorage persistence, data model & calculation engine
- `js/sync.js` — Safe Zero-Config Per-Gmail Firebase Auth + Firestore cloud sync (with anti-wipe guard)
- `js/ui-mess.js` — 8-Friends Mess Dashboard (`± Adjust Pool`, `± Adjust Expense`, member wallet `± Adjust`), Log Expense (Multi-Meal, default Dinner, attendance split), Ledger & Mess Quick Copy
- `js/ui-personal.js` — Separate Personal Finance accounts/sub-tabs (`± Adjust Balance`, `±` Credits/Expenses, individual account `± Adjust`), budgets, categories, transfers & Personal Quick Copy
- `js/ui-notes.js` — Important Details (Notes & Tickable Checklists)
- `js/ui-settings.js` — Tab manager, theme, currency, PIN lock, JSON Backup & one-click Google Sign-In controls
- `js/app.js` — App controller, custom tabs & modal system
- `firebase-config.js` — Built-in Firebase configuration (no extra JSON/API input needed in the UI)
- `firestore.rules` — Security rules enforcing strict per-Gmail isolation (`/users/{userId}/appData/main`)

## Free Online Hosting (Cloudflare Pages / GitHub Pages)
1. Extract `MessMate2.0-final.zip` to a folder.
2. Upload the `MessMate2.0` folder directly to **Cloudflare Pages** (Workers & Pages -> Create -> Pages -> Upload assets) or push to a **GitHub** repository with **GitHub Pages** enabled.
3. Open **Settings -> Online Cloud Sync** and click **Sign in with Google** — no JSON or API keys required.
