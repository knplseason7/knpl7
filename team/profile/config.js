/* KNPL-7 Player Profile: connection to the Profile Apps Script (apps-script/ProfileApi.gs).
 * Paste the deployed web-app /exec URL below. While it is empty the page runs in DEMO mode (made-up players, nothing is saved).
 * Add ?demo=1 to the page address to force demo mode even after going live. */
window.PROFILE_API_URL='https://script.google.com/macros/s/AKfycbyB7r8FsNM7g4yLBHOgpjnG7dJqv14-0nT5mxX0VDcBOcYuzJysGLq6_x_46fi1zlI/exec';
/* Steps shown to players. 'photo', 'ch', 'jersey', 'about' are required. 'game' and 'safety' can be switched off with false. */
window.PROFILE_STEPS = {game: true, safety: true};
/* Where the jersey step closes (the existing Jersey form closes for Mega Auction players on 25 Dec 2026). The server enforces its own date too. */
window.PROFILE_JERSEY_LAST = '2026-12-25';
/* Player Card collection FROZEN: all 224 cards completed on 23 Dec 2026. The page shows a 'closed' screen, nothing can be saved,
 * the live board stops refreshing. Remove this line (and bump config.js?v=) only if the Core Committee reopens it. Add ?demo=1 to test the old flow. */
window.PROFILE_FROZEN = '23 Dec 2026';
