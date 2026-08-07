# Laboratory Management — foundation build

A bilingual (English / Arabic, with full RTL) web workstation for the lab, built to
replace the Excel + VBA workflow. This is the foundation layer: authentication,
roles, the shell, and the order/patient record screen. Patients, results,
inventory, finance and reporting are wired into the navigation but not yet
connected to data.

## Running

```bash
npm install
npm run dev      # http://localhost:5173
npm run build
```

## Seed access

Two gates guard the workstation: first the shared **system password**, then each
person's **personal PIN**.

System password: `lab-access-2024`

| User | Role | PIN |
| --- | --- | --- |
| Admin Ibrahim | Super admin | `4821` |
| Nadia Haddad | Sub admin | `2749` |
| Omar Saleh | Technician | `5163` |
| Dr. Lina Darwish | Doctor | `3072` |
| Rana Aziz | Lab staff | `6410` |

The hints shown on the sign-in screen are controlled by `SHOW_SEED_HINTS` in
`src/config.ts`. Set it to `false` once real credentials are in place.

## How credentials are handled

- Neither the system password nor any PIN is ever stored in readable form.
  `src/auth/store.ts` keeps only salted SHA-256 digests in `localStorage`.
- PIN and password fields are **not** `type="password"`. They are masked with CSS
  `text-security`, carry `autocomplete="off"` plus `data-lpignore` /
  `data-1p-ignore`, block paste, never sit inside a submitting `<form>`, and clear
  their value on unmount. Browsers and OS keychains therefore never offer to save
  them.
- The signed-in identity lives in memory only. Reloading the page returns to the
  PIN prompt.
- After **two minutes** without activity the workstation locks and the PIN must be
  entered again (`IDLE_TIMEOUT_MS` in `src/auth/AuthContext.tsx`). The live
  countdown sits next to the padlock in the top bar.
- Only **Admin Ibrahim** holds `security.manage`, so only he sees
  *Password & PIN settings* in the user menu and can change the system password or
  reset anyone's PIN.

## Roles

Defined in `src/auth/roles.ts` as a permission matrix rather than scattered role
checks.

| Role | Scope |
| --- | --- |
| `super_admin` | Everything, including credential management |
| `sub_admin` | Patients, orders, payments, finance, reports; read-only on users, no credential access |
| `technician` | Enters and uploads results |
| `doctor` | Reviews and approves results |
| `staff` | Registers patients, creates orders, collects payments |

Gating is visible in the UI: *Collect payment* is disabled for a technician, and
the order timeline only lets a doctor move an order to *Reviewed*.

## Structure

```
src/
  auth/         roles + permissions, credential digests, idle lock
  i18n/         dictionaries, direction switching, number and date formatting
  components/   shell chrome, secret inputs, modals
  screens/      gates, lock overlay, order record, placeholders
  sections/     patient header, order timeline, payment receipt
  data/         seed order
```

Adding a language means adding one dictionary in `src/i18n/dict.ts`; the `Dict`
type turns a missing key into a compile error.

## Design

The interface follows the *Paper Ledger* direction in `verdent-design/stage1/`:
warm paper canvas, sepia ink, terracotta accent, serif typography, horizontal tab
navigation, and ledger rules instead of card shadows.
