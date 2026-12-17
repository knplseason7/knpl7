# KNPL-7 Player Card (player profile page)

One page for every player (224 now) to **confirm what we already hold** and **add what is missing**. Nobody is asked for something we already have.

Live address after upload: `https://knplseason7.github.io/knpl7/team/profile/`
Team link (owners share this in the team group): `.../team/profile/?team=madhura-mavericks`
Owners also get it inside the Team Desk, in the new **Player Cards** tab (progress, who is pending, WhatsApp message).

## What the player sees

| Step | Already held (shown, player only confirms) | Asked fresh |
|---|---|---|
| 1 Photo | Registration photo | "Change photo" is optional (crop + zoom). **Update & save replaces the old photo** |
| 2 CricHeroes | All CricHeroes IDs from registration (35 players have more than one) | Pick the ONE used in KNPL-7, or type another |
| 3 Jersey | Size, sleeve, name, number from *Jersey Details* (57 filled so far) | Players with none fill it here; "Change" edits it |
| 4 About you | – | Year of birth, MAIN profession (one), optional second profession |
| 5 Your game (optional) | Bat / bowl type from CricHeroes pre-filled | Main role |
| 6 Match day (optional) | – | Emergency contact, photo/video/broadcast consent |

Steps 5 and 6 can be switched off in `config.js` (`PROFILE_STEPS`). Steps 1 to 4 are required. At the end the player gets a downloadable / shareable **player card** image.

The page explains the purpose only as "player card, introductions and tournament records". Award names are never mentioned.

## Where the data is stored

Everything stays in **your existing Google Sheet** "KNPL-7 Player Registration - 1st Phase":

* **Player Profile** (new tab, one row per player, keyed by Reg ID): year of birth, main profession (+ other text), sub profession, CricHeroes ID chosen for KNPL-7 (and whether it was confirmed or typed), photo status, jersey status, role, bat, bowl, emergency contact, consent, steps done, completed on. The Awards Engine reads year of birth (Emerging Player) and main profession (Kaayika Sreshta) from here.
* **Jersey Details** (existing tab): jersey changes are written in the same columns the Team Desk uses, `Updated By = Player Profile`. Same-team number clashes are refused.
* **Photos**: when a player taps *Update & save*, the new photo is stored in the Drive folder "KNPL-7 Profile Photos" and **replaces the old one** in Registrations (Photo, Photo File ID) and Player Stats (Photo Link). The old file is moved to the Drive trash (recoverable for 30 days; switch `TRASH_OLD_PHOTO` in `ProfileApi.gs`), and its ID is noted in Player Profile (Photo Status).
* **Profile Log** (tab, errors only) and **Profile Summary** (tab, run `rebuildSummary` any time).

## Going live (about 10 minutes)

1. **Upload** the `team` folder changes to the `knpl7` repository (new `team/profile/` and `team/profiletab.js`; edited `team/index.html`, `team/desk.js`, `team/tabnav.js`). With `PROFILE_API_URL` empty everything runs in **demo mode** (made-up players, last 4 digits `1234`), so this is safe to do first.
2. In the Google account that **owns the registration sheet**: open script.google.com, **New project**, paste `apps-script/ProfileApi.gs` over `Code.gs`. In *Project Settings* tick "Show appsscript.json" and paste `apps-script/appsscript.json`.
3. Run **`setup`** once and allow the permissions (it creates the Player Profile tab and the photo folder).
4. **Deploy > New deployment > Web app** - Execute as *Me*, Who has access *Anyone*. Copy the `/exec` URL.
5. Paste the URL into `team/profile/config.js` (`PROFILE_API_URL`) and upload that file. The Team Desk tab and the player page both go live.
6. Optional Script properties: `SHEET_ID` (if the sheet ever changes) and `JERSEY_LAST` (default `2026-12-25T23:59:00+05:30`, when jersey edits close).
7. After changing `ProfileApi.gs` later: **Deploy > Manage deployments > Edit > New version**.

## Safety notes

* Login = name + last 4 digits of the registered WhatsApp number; 5 wrong tries lock that player for 15 minutes. The pre-login list shows only names, teams and a done flag.
* The emergency number is write-only from the page: after saving it is shown masked (`••••••1234`).
* The Apps Script runs as the sheet owner, so nothing in the sheet is exposed except through the four calls the page makes (`list`, `open`, `save`, `teamStatus`).

## Files

`index.html`, `profile.css`, `profile.js` (the page) · `config.js` · `demo.js` (demo mode) · `apps-script/ProfileApi.gs`, `appsscript.json` · `../profiletab.js` (Team Desk tab)
