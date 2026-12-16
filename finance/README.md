# KNPL-7 Finance Desk

Restricted finance dashboard for KNPL-7: income approvals from every source, expense orders with budget control,
payments, bank reconciliation, receipts / vouchers and the season's finance statement.

Live address after upload: `https://knplseason7.github.io/knpl7/finance/`
(also linked as **Finance Ledger ↗** on the Team Desk committee page).

## Files

| File | What it is |
|---|---|
| `index.html`, `fin.css`, `fin-app.js` | The page |
| `fin-core.js` | All business rules (approvals, budget check, explanation check, reconciliation, statement). The same file runs on the server |
| `fin-docs.js` | Receipt, payment voucher, finance statement, ledger CSV |
| `fin-demo.js` | Demo mode – sample data in the browser only |
| `config.js` | `API_URL` of the backend. Empty = demo mode |
| `apps-script/Code.gs` + `apps-script/FinanceCore.gs` | Google Apps Script backend (FinanceCore.gs is a copy of fin-core.js) |

The page also uses `../team/ocr.js` (bill / receipt reader) and `../team/a/knpl.png` (logo) from the Team Desk.

## Going live (about 15 minutes)

1. **Upload** the `finance` folder to the `knpl7` repository (and the updated `team/admin/index.html`).
   With `API_URL` empty the page opens in demo mode, so this is safe to do first.
2. In the KNPL Google account (knplone@gmail.com), **create a new Google Sheet** named `KNPL-7 Finance Ledger`.
3. **Extensions ▸ Apps Script**. Replace `Code.gs` with `apps-script/Code.gs`; add a script file `FinanceCore` and paste `apps-script/FinanceCore.gs`.
4. **Project Settings ▸ Script properties** – add `TEAMDESK_PIN` = the Team Desk **Finance** PIN (lets the Finance Desk read franchise payments, approve them and set jersey fees). Optional: `TEAMDESK_ADMIN_PIN` = the Team Desk committee admin PIN, needed only to move sponsorship credit between teams from the Finance Desk.
5. Run **`setup`** once (allow the permissions). The execution log shows the **access codes of the 6 profiles** (the 6th, *Food management – Vishal AN*, opens only the Food tab).
   The sheet now has the tabs Users, Heads, Income, Expenses, Ledger, Bank, Payees, Audit and Settings.
6. **Deploy ▸ New deployment ▸ Web app** – Execute as: *Me* · Who has access: *Anyone*. Copy the web app URL.
7. Put the URL in `finance/config.js` → `API_URL: 'https://script.google.com/macros/s/…/exec'` and upload it.
8. Open the page, sign in with the Admin code and your name, then:
   - **Budget** – check every head (amounts were pre-filled from the KNPL-7 budget plan; heads at ₹0 need a budget).
   - **Settings ▸ Access profiles** – share each profile's code with the people who do that job (WhatsApp button); "New code" replaces a code.
   - **Settings ▸ Income sources** – enable the Cover Drive sheet (paste its Sheet ID) and the Phase 2 registration sheet
     (use *Show the sheet columns* to copy the exact column names; registration uses a fixed ₹1,000).
   - **Settings ▸ Organisation** – bank name / account for the statement, signatories, opening balance.

When `fin-core.js` changes, paste it again into `FinanceCore.gs` and **Deploy ▸ Manage deployments ▸ Edit ▸ New version**.

## How it works

**Access profiles** – one access code per duty (KNPL-7):
Admin – Krishnadas M N (everything: settings, budget, codes, second approval, reversals) ·
Franchise fees – Unnikrishnan S (Team Desk income) ·
Finance – Vineeth Kannath (other income approval, expense approval incl. explanations, payments, bank reconciliation) ·
Expense creation – any committee member with the code (raise orders with bills, outbound income) ·
Viewer / Auditor – anyone with the code (read-only). Separate Other income / Expense approval / Payments & bank profiles can be
added in Settings if the work is split later.
At sign-in each person enters the code **and their name**, so approvals and the audit trail read "Name · Profile".
Codes are stored only as a hash; "New code" replaces a code and ends every session that used the old one; 30 wrong codes in
15 minutes pause sign-in; sessions end after 6 hours. Nothing is approved with the same code that created it.
If the Admin code is lost, run `newAdminCode()` in the Apps Script editor; `issueProfileCodes()` re-creates any missing profile.

**Income** – *Fetch from sources* reads the Team Desk payments (caution deposit, ownership, draft, jersey fee), the Cover Drive
sponsorship sheet and the registration sheet. Team Desk payments already approved by Finance on the Team Desk are posted directly
(the switch "Source approval counts" controls this per source); everything else waits in *Awaiting approval*. Outbound income
(not from any source) is added by hand with proof and a note. Approval posts the entry to the ledger and issues a receipt number.

**Expenses** – an order needs the head, payee, bill number/date, amount, the bill (photo/PDF) and payment details.
The bill is read automatically for account number, IFSC, UPI ID / GPay number, bill number, date and total; the IFSC is
looked up for bank and branch; payees paid before are remembered. Typed account numbers must be entered twice.
The live **budget check** shows budget, spent, committed and available. If the order goes over budget, or the head has no
budget (*outbound*), an **explanation note** is compulsory; random letters, keyboard runs, filler words, repeated words or a copy
of the title are rejected with advice to give a clear reason. Finance must tick that the explanation was read and accepted
before approving. Orders of ₹25,000+ and all outbound orders also need an Admin approval (Settings). Finance then pays
(UPI app button on phones) and records mode, date and reference → voucher number + ledger entry. Budget is re-checked at
approval time; earlier orders have priority over later ones.

**Bank & Reconcile** – import the bank statement (CSV, Excel or pasted rows; columns are detected, duplicates skipped).
Lines are auto-matched when the amount is equal and the reference appears in the narration. Others are matched by hand
(suggestions by amount, date, name; several entries can make up one bank line), turned into outbound income, or marked
"not in ledger" with a reason. Cash entries are marked as having no bank line. The bank reconciliation shows book balance,
bank balance and the difference.

**Ledger & Statements** – the ledger is never edited; mistakes are corrected by a reversal (Admin, with reason).
The finance statement contains: Income & Expenditure, Receipts & Payments, Statement of Balances (deposits as a liability),
Budget vs Actual, all over-budget / outbound payments with explanations and who acknowledged them, the Bank Reconciliation
Statement and a certification block. It is stamped DRAFT until everything is approved and reconciled, then FINAL.
Print or "Save as PDF" from the preview; the ledger downloads as CSV for Excel.

**Expense statement (PDF)** – button on the Expenses tab and the Reports tab. Downloads a real PDF (built in the browser by `fin-pdf.js` with the vendored `vendor/pdf-lib.min.js`, no print dialog): total dues to clear; payments to make now (approved orders) with the payee's bank account / IFSC / UPI ID / GPay number; orders awaiting approval with their status; Spending Ledger dues not yet raised as orders (reimburse the person or pay the supplier); head-wise budget, paid, dues and balance; and the payments already made. The Viewer profile gets masked account numbers. The PDF uses the standard Helvetica font, so Malayalam letters in names are left out (English text prints as typed).

Every action is in the **Audit trail**.

### Sponsorships (all categories)
The **Sponsorships** tab shows Cover Drive, Flick, Straight Drive and sponsorship received directly: totals, each promoter team against the ₹50,000 target, slot status from each portal, and the requests. Requests are approved / rejected here with the Finance code; the decision is written to that category's register sheet (Confirmed / Rejected), so the sponsor can download the receipt and poster, or the slot is released. Connect a category in **Settings ▸ Sponsorship categories** with its register sheet, shared with knplone@gmail.com as Editor.

### Team accounts
Jersey fee per team (Franchise fees / Admin code) and sponsorship credit moved between teams (Admin code) are set on the **Team accounts** tab. Both are written to the Team Desk, so the owners see the same figures there, and every change is kept in the audit trail. Credit moves do not touch the money or the ledger.

## Demo

Open the page with `?demo=1` (or an empty `API_URL`). Demo codes: Admin ADMN-DEMO · Franchise fees FEES-DEMO · Finance FNCE-DEMO ·
Expense creation CRTE-DEMO · Viewer VWER-DEMO · Food management FOOD-DEMO. *Reset demo data* in the yellow bar restores the sample set.


## Food tab (Food Arrangement committee page)
The *Food management – Vishal AN* profile (and Admin) sees a **Food** tab: Yes/No collection status per team, meal-by-meal counter allotment, buffer, daily used-vs-given record and a change log with names. The FOOD profile sees no finance data and cannot change anything else.
Go-live: deploy `FoodApi.gs` (see its header), then paste its `/exec` URL into `FOOD_API_URL` in `config.js`. Redeploy the Finance script too (it gained the `foodAuth` check), and re-run `setup` once to create the Food profile code.


## Jersey tab (Admin only)
- **Final design from the manufacturer:** pick the team, attach the file (JPG/PNG/WEBP/SVG/PDF, up to 15 MB) and upload. Each upload is a new version (older ones stay listed, can be removed from the list; the file stays in Drive). Stored in the `Jersey` sheet table + the Bills & Proofs Drive folder; every upload/removal is in the Audit trail.
- **Designs received from the teams (Choice 1 / Choice 2 / logo):** the committee Jersey Admin page, passed through to the Team Desk.
- Script property required: `JERSEY_ADMIN_PIN` (the Team Desk Jersey Admin PIN, format `JA7-XXXX-XXXX`).

## Backend now runs on Cloudflare (from 27 Nov 2026)

The page talks to a Cloudflare Worker (`cloudflare/`, worker name `knpl7-finance-api`, URL in `config.js`). It keeps every table in a
Durable Object (SQLite) and runs the same `fin-core.js` rules, so calls answer in ~0.1 s instead of 2-3 s. The Google Sheet and Apps Script
are no longer the live store; they remain as a backup and as a **bridge** (Drive file saving, Team Desk / jersey links, registration and sponsorship
sheets) protected by the script property `BRIDGE_SECRET`. Worker secrets: `BRIDGE_URL`, `BRIDGE_SECRET`, `ADMIN_SECRET`.
Deploys: pushing to GitHub builds `finance/cloudflare` automatically (root directory `finance/cloudflare`). Keep `cloudflare/src/core.js` and
`cloudflare/dist/worker.js` in step with `fin-core.js` (`npm run sync-core`, then rebuild the bundle).

### Food Arrangement on Cloudflare
The same Worker also serves the Food Arrangement backend at `/food`. `cloudflare/src/food-src.gs` is the Food Apps Script (unchanged rules); run
`npm run build-food` after editing it to regenerate `src/food-core.js`. Its sheets, cache and settings live in the `FoodDO` Durable Object, and the
7:30 / 12:00 / 3:00 allotment timer is the Worker's cron trigger (every minute). The Food page URLs are `FOOD_API_URL` in `finance/config.js` and `team/food/config.js`.

## Spending Ledger (individual payments)

- **Public page (no login):** `finance/spend/` – a 6-step wizard: name + mobile → upload receipts/bills (amount, date and UPI ref are read in the browser) → check details → category (Auction / Tournament / Other) + remarks → "I paid" (GPay / UPI / bank details to be paid back) or "Payment pending" (supplier details + a prefilled WhatsApp message asking for account details and a bill in the name of ONE – set in `config.js` `BILL_TO`) → submit. Heads are assigned by the committee. Entries are never deleted – only cancelled (VOID).
- **Committee tab:** Finance Desk → **Spending** (view: Admin, Fin-Ops, Exp-Approve, Exp-Create, Pay, Viewer; edit: Admin, Fin-Ops, Exp-Approve, Exp-Create). Assign the head, ask a query, mark READY, filter, export CSV. "Generate expense token" is the next step.
- **Backend:** `cloudflare/src/spend.js` (`SpendDO`, route `/spend`, binding `SPEND`, migration `v5`). Files go to Drive through the existing Apps Script bridge (`BRIDGE_URL` / `BRIDGE_SECRET`).
- **Deploy:** push to GitHub; Cloudflare rebuilds the Worker and applies migration v5. After changing `fin-core.js` run `npm run sync-core` in `cloudflare/`.
- Access is by name + number only (by design): anyone who knows both can see that person's entries.

### Spending Ledger – fast and works on weak internet
- Photos are shrunk on the phone before anything is sent (max 1600 px, JPEG, about 100–250 KB each; PDFs up to 3 MB are sent as they are).
- "Save & Submit" stores the expense on the phone first (IndexedDB outbox), then sends the entry and each file separately. Failed sends retry by themselves (back-off, when the internet returns, when the page is reopened). The entry id is `cid`-deduplicated and each file has a `key`, so retries never create doubles.
- A service worker (`spend/sw.js`) keeps the page and helper scripts on the phone; the sign-in is remembered, so the form opens at once and works offline.
- On 2G/3G/Data-saver the receipt amount is not auto-read (button "Read amount from this file" instead).
- **Direct-to-Drive upload:** the backend issues a 30-minute signed ticket per file (`ticket`), the phone posts the compressed file straight to the Apps Script web app (`fn:'upload'`, verified with `BRIDGE_SECRET`), then `attach` records the Drive link after checking the script's signature. If the script has not been redeployed with `upload_` (finance/apps-script/Code.gs) or the call fails, the page falls back to sending through the backend and stops trying direct for an hour.
- Photos are saved as WebP where the phone can encode it (JPEG otherwise), max 1400 px, aiming for ≤ ~140 KB.

## Jersey sponsorship proposal (Team Desk > Jersey tab)
`team/jerseyprop.js` draws a 2-page A4 proposal on canvas (English/Malayalam, so Malayalam is shaped by the phone fonts) and packs it into a PDF without any library. Logo-position boxes are dragged on the manufacturer design and saved per team in localStorage (`knpl7_jsp_<team>`).

Confirmed jersey sponsors are saved centrally by the Worker (`/jerseyprop`, `JerseyPropDO`, wrangler migration v6): the team code is checked against the Team Desk, the logo is stored as a compressed WebP (<=800 px, ~110 KB max), and the committee lists them in Finance Desk > Jersey.
