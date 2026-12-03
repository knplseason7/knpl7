# KNPL-7 Mega Auction (KNPL × TENVOX Sports)

Pages (GitHub Pages): `index.html` (start), `team.html` (team bidding), `live.html` (public live view; `?big=1` for the venue screen with sound),
`admin.html` (auctioneer console + offline standby), `net.html` (network check), `sim.html` (practice simulator).

* Rules: `engine.js` (Rule Book Rev. 4) – used by the server, the pages and the offline standby.
* Server: Cloudflare Worker `knpl7-finance-api`, path `/auction` – Durable Object `AuctionDO` (`finance/cloudflare/src/auction.js`).
  Bids are handled one at a time; the timer is the server clock; state is saved after every change; every action is logged.
* After editing `engine.js` or `data.json`: `cd finance/cloudflare && npm run build-auction`, commit, push (deploys automatically).
* Login codes: one per team + one admin code. Only their SHA-256 hashes are in `src/auction-hash.js`; the codes are with the Core Committee.
* Backup: the console saves a full copy on the auctioneer's laptop every 15 s and after every sale; "Switch to STANDBY" continues the
  auction offline with the same rules (paddle bids, `live.html?local=1` on the projector); "Send standby state to server" goes back online.
