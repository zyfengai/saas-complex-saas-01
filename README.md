# Pioneer Medical Lab — Laboratory Management System

نظام إدارة مختبر طبي متكامل · Full-stack replacement for the legacy Excel/VBA workflow.

## Stack

- **Backend** — Node.js + Express + SQLite (Node built-in `node:sqlite`, zero native deps). Data in `server/data/pioneer.db`, uploads in `server/uploads/`.
- **Frontend** — React 19 + Vite + Tailwind CSS 4, bilingual EN/AR (full RTL), print-ready receipts & labels.

## Run

```bash
npm run install:all   # install server + web deps
npm run build         # build the frontend into web/dist
npm start             # serves API + UI at http://localhost:4173
```

Dev mode: `npm run dev:server` (port 4173) + `npm run dev:web` (Vite on 5173 with proxy).

## Seed accounts

| User | Username | Password | PIN | Role |
|---|---|---|---|---|
| Ibrahim (Super Admin) | `ibrahim` | `admin123` | `1234` | admin |
| Sub Admin | `subadmin` | `sub123` | `2222` | subadmin |
| Karar | `karar` | `tech123` | `3333` | technician |
| Jalila | `jalila` | `tech123` | `4444` | technician |
| Dr. Ban | `drban` | `doc123` | `5555` | doctor |
| Dr. Mustafa | `drmustafa` | `doc123` | `6666` | doctor |
| Dr. Ibrahim | `dribrahim` | `doc123` | `7777` | doctor |
| Lab Worker | `worker` | `work123` | `8888` | worker |

## Business rules implemented

- **Patient ID** `PMP + YYYYMMDD + NNN` (no separators); Arabic first name auto-transliterated to English.
- **Payments** — manual amounts (USD or IQD, fixed rate 1 USD = 1480 IQD), receipt numbers `RCPT-YYYYMMDD-NNNN`, **one payment per patient per day** (409 otherwise), balance always shown in red when due.
- **Receipts** — single-page A4 print view, bilingual, cancelled tests excluded, family members included.
- **Results** — status workflow `pending → in_progress → completed (doctor approval) → delivered` with gray/blue/green/yellow badges; every edit logs editor identity + timestamp; WhatsApp / email notification links only when balance is zero and result delivered.
- **Cancellations** — partial/full refund + retained credit; refund ≤ amount paid; refund + credit ≤ test price; cancelled tests leave receipts and supplier balances entirely.
- **Suppliers** — payable = PMP (inter-lab) price of each active, non-zero-priced referral test, so the free spouse side of a DUO couple test never double-counts; payments ledger per supplier; profit = revenue − supplier costs − expenses.
- **Security** — password + PIN; PIN freshness window of 2 minutes enforced server-side for sensitive mutations (HTTP 428 → PIN modal); PIN fields block browser autofill; only the admin manages users, passwords, PINs and settings.
- **Permissions** — admin: everything incl. deleted files, hard delete, full finance; subadmin: catalog/suppliers/expenses, revenue-only finance; technician: result entry/upload; doctor: approval; worker: registration, tests, payments (PIN-gated).
- **Audit** — every deletion records actor name, role, timestamp, object; deleted patient files visible to admin only; hard delete admin-only.
- **Labels** — tube 50×25mm, container 60×35mm, slide 7×5cm, Code-128 barcode of PMP ID, selectable copies; CSS-driven for easy per-printer customization.

## API overview

All under `/api`, Bearer-token auth. `POST /auth/login` → `POST /auth/pin`. Resources: `patients`, `tests`, `payments`, `results`, `suppliers`, `expenses`, `finance/report`, `finance/profit`, `templates`, `users`, `settings`, `audit-log`, `deletions`.

## Layout

```
server/          Express API, schema + seed (db.js), auth/PIN (auth.js), routes/
web/             React SPA (src/pages, src/components, src/i18n)
```
