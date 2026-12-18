/* KNPL-7 All Links – one script for the three link pages (Public, Committee, Admin).
   Which card shows on which page is decided by the admin in "Arrange pages" and saved on the KNPL server (Admin Desk code). */
(function () {
  var VIEW = window.LINKS_VIEW || 'pub';
  var API = 'https://knpl7-finance-api.sobhapremierleague2020.workers.dev/auction';
  var FX = 'https://knplseason7.github.io/knpl7-fixture/', K = 'https://knplseason7.github.io/knpl7/', CD = 'https://knplseason7.github.io/knpl7-cover-drive/', TX = 'https://sobhapremierleague2020-prog.github.io/tenvox-live/';
  var P = [
    /* ---------- PUBLIC ---------- */
    {id:'sponsor-knpl-7-sponsorship', g:'pub', st:'live', ic:'🤝', t:'Sponsor KNPL-7 · Sponsorship', u:CD, w:'The one sponsorship link, with three choices: I’m a player (get your team link to share), I’d like to sponsor (choose and pay to ONE), and Team progress · Caution deposit (every team’s progress, owners pay the deposit, players find open sponsorships).', wm:'Sponsorship-നുള്ള ഒറ്റ link: Player – team link; Sponsor – തിരഞ്ഞെടുത്ത് ONE-ലേക്ക് pay; Team progress – എല്ലാ team-ന്റെയും നില, Owner-ന് caution deposit.', who:'Sponsors, all players, team owners', key:'No code for sponsors. Players and owners: last 4 digits of their registered WhatsApp number. Owners need the Team Desk code once for the deposit.', ck:'td', s:'sponsor sponsorship log progress caution deposit cover drive flick straight drive poster boy annadanam mithra rates brochure team link'},
    {id:'tenvox-xview-live-scores', g:'pub', st:'soon', ic:'📺', t:'TENVOX XVIEW · Live scores', u:TX + 'xview.html', w:'Live scores, results and awards, fixtures, points table, Dream XI and food counters, all on one screen.', wm:'Live score, results, fixtures, points table – എല്ലാം ഒരു page-ൽ.', who:'Everyone', key:'No code. Goes live for the tournament, 11–14 Feb 2027.', free:1, s:'score fixture points table results match live'},
    {id:'knpl-dream-xi', g:'pub', st:'soon', ic:'🎯', t:'KNPL Dream XI', u:K + 'paw-picks/live.html', w:'Free Dream XI contest for every match. Pick your XI, choose a captain, climb the leaderboard.', wm:'ഓരോ match-നും free Dream XI contest.', who:'Everyone', key:'Your name + mobile number + a 4-digit PIN you choose the first time.', free:1, s:'contest fantasy leaderboard paw picks'},
    {id:'samshayappetti-ask-thuppan', g:'pub', st:'live', ic:'💬', t:'Samshayappetti · Ask Thuppan', u:K + 'petti/', w:'Any doubt about KNPL-7 rules or arrangements? Thuppan and Shankaran answer.', wm:'KNPL-7 rules-നെ കുറിച്ച് എന്ത് സംശയവും ചോദിക്കാം.', who:'Everyone', key:'No code.', free:1, s:'rules doubt help question faq thuppan shankaran'},
    {id:'spending-ledger', g:'pub', st:'live', ic:'🧾', t:'Spending Ledger', u:K + 'finance/spend/', w:'Paid money from your pocket for KNPL? Register the receipt here so the committee can settle it.', wm:'KNPL-നായി സ്വന്തം പണം ചെലവാക്കിയോ? Receipt ഇവിടെ upload ചെയ്യുക.', who:'Anyone who paid for KNPL', key:'Your name + mobile number. No code.', free:1, s:'expense bill receipt reimburse paid'},
    {id:'knpl-flexcards', g:'pub', st:'soon', ic:'🪪', t:'KNPL FlexCards', u:K + 'awards/', w:'Award poster cards from CricHeroes stats. Scan the QR on your memento, take a selfie poster.', wm:'Award ലഭിച്ചവർക്കുള്ള poster card. Memento-യിലെ QR scan ചെയ്യുക.', who:'Award winners, fans', key:'No code. Opens with the tournament.', free:1, s:'award poster memento qr selfie'},
    {id:'final-squads-find-your-team-card', g:'pub', st:'live', ic:'🏟️', t:'Final squads · Find your Team Card', u:K + 'auction/live.html', w:'All 16 final squads after the Mega Auction. Search your name or Reg ID to get your Team Card.', wm:'16 team-ന്റെയും final squad. പേര് / Reg ID search ചെയ്ത് Team Card എടുക്കാം.', who:'Everyone', key:'No code.', free:1, s:'squad team card auction result players reg id'},
    {id:'fixture-centre', g:'pub', st:'live', ic:'🪜', t:'Fixture Centre', u:FX, w:'KNPL-7 fixtures and the Dynamic Ladder: rounds, matches, grounds and times.', wm:'KNPL-7 fixtures – rounds, matches, grounds, സമയം.', who:'Everyone', key:'No code to view.', free:1, s:'fixture schedule dynamic ladder round match ground time'},
    {id:'dynamic-ladder-simulator', g:'pub', st:'live', ic:'🧮', t:'Dynamic Ladder simulator', u:FX + 'stage.html', w:'Try the Dynamic Ladder format: see how teams get paired round by round.', wm:'Dynamic Ladder format എങ്ങനെ എന്ന് simulate ചെയ്ത് നോക്കാം.', who:'Owners, players, fans', key:'No code.', free:1, s:'format ladder simulator pairing'},
    {id:'pool-draw', g:'pub', st:'live', ic:'🎲', t:'Pool Draw', u:FX + 'draw.html', w:'The draw that splits the 16 teams into Group A and Group B.', wm:'16 teams-നെ Group A, B ആയി തിരിക്കുന്ന draw.', who:'Everyone', key:'No code to view.', free:1, s:'draw group pool lottery'},
    {id:'thuppan-knpl-smart-assistant', g:'pub', st:'live', ic:'🤖', t:'Thuppan · KNPL Smart Assistant', u:K + 'thuppan/', w:'Ask Thuppan anything about KNPL in English or Malayalam.', wm:'KNPL-നെ കുറിച്ച് തുപ്പനോട് എന്തും ചോദിക്കാം.', who:'Everyone', key:'No code.', free:1, s:'assistant ai ask help thuppan'},
    {id:'strategist-challenge', g:'pub', st:'live', ic:'♟️', t:'Strategist Challenge', u:K + 'strategist/', w:'The Playbook quiz contest for owners, drafted players and committee members, with results.', wm:'Playbook quiz contest – results.', who:'Owners, drafted players, committee', key:'Your mobile number + the 4-digit PIN you set when you played.', free:1, s:'quiz contest playbook results'},
    {id:'cover-drive-sponsorship', g:'pub', st:'live', ic:'🏏', t:'Cover Drive (sponsorship)', u:CD + 'cover-drive/', w:'Category page: trophies, title prizes, SAHAYOG & FARMRISE, team jerseys, lunch and season awards. Same as choosing Cover Drive on “Sponsor KNPL-7 · Sponsorship”.', wm:'Cover Drive category page. “Sponsor KNPL-7 · Sponsorship” വഴിയും എത്താം.', who:'Sponsors', key:'No code.', free:1, s:'sponsorship category cover drive'},
    {id:'straight-drive-sponsorship', g:'pub', st:'live', ic:'🏏', t:'Straight Drive (sponsorship)', u:CD + 'straight-drive/', w:'Category page: Star of the Match, Game Changer, Salute, Russet Cap, match balls and officials. Same as on “Sponsor KNPL-7 · Sponsorship”.', wm:'Straight Drive category page.', who:'Sponsors', key:'No code.', free:1, s:'sponsorship category straight drive'},
    {id:'flick-sponsorship', g:'pub', st:'live', ic:'🏏', t:'Flick (sponsorship)', u:CD + 'flick/', w:'Category page: your name on a match, a breakfast or a special season award. Same as on “Sponsor KNPL-7 · Sponsorship”.', wm:'Flick category page.', who:'Sponsors', key:'No code.', free:1, s:'sponsorship category flick'},
    {id:'poster-boy-sponsorship', g:'pub', st:'live', ic:'🏏', t:'Poster Boy (sponsorship)', u:CD + 'poster-boy/', w:'Category page: your brand on the auction, contests, Dream XI, FlexCard, Thuppan and the live telecast. Same as on “Sponsor KNPL-7 · Sponsorship”.', wm:'Poster Boy category page.', who:'Sponsors', key:'No code.', free:1, s:'sponsorship category poster boy'},
    {id:'annadanam-mithra-sponsorship', g:'pub', st:'live', ic:'🍚', t:'Annadanam Mithra (sponsorship)', u:CD + 'annadanam-mithra/', w:'Category page: rice, dal, milk, coconut and more for every meal of KNPL-7, from ₹32. Same as on “Sponsor KNPL-7 · Sponsorship”.', wm:'Annadanam Mithra – ₹32 മുതൽ.', who:'Sponsors', key:'No code.', free:1, s:'sponsorship category annadanam food provisions'},
    {id:'live-sponsorship-status', g:'pub', st:'live', ic:'📈', t:'Live sponsorship status', u:CD + 'status.html', w:'Slots taken and open in every sponsorship category, live.', wm:'ഓരോ category-യിലും ബാക്കിയുള്ള slots live ആയി.', who:'Everyone', key:'No code.', free:1, s:'status slots open taken'},
    {id:'broadcaster-questionnaire', g:'pub', st:'live', ic:'📺', t:'Broadcaster Questionnaire', u:K + 'broadcaster/', w:'Form for live-broadcast vendors: quality, reliability, reach, equipment, fee. Needed only until the broadcaster is chosen.', wm:'Broadcaster-മാർക്കുള്ള form. Broadcaster തീരുമാനിക്കുന്നത് വരെ മാത്രം.', who:'Broadcast vendors', key:'No code.', free:1, s:'broadcast stream vendor form wideview'},
    {id:'knpl-dream-xi-practice', g:'pub', st:'live', ic:'🎮', t:'KNPL Dream XI · practice', u:K + 'paw-picks/', w:'Practice version of Dream XI with demo matches, so people learn how to play before February.', wm:'February-ന് മുമ്പ് Dream XI കളിച്ച് പഠിക്കാനുള്ള practice page.', who:'Everyone', key:'No code.', free:1, s:'dream xi practice demo fantasy'},
    /* ---------- TEAM ---------- */
    {id:'team-desk', g:'team', st:'live', ic:'🏏', t:'Team Desk', u:K + 'team/', w:'Your franchise’s own page: pay fees and get receipts, squad, jersey link for players, sponsorship tab, Player Cards, food.', wm:'Team-ന്റെ സ്വന്തം page: fees, receipts, squad, jersey link, sponsorship, food.', who:'Team owners (and the person they trust)', key:'Team Desk code.', ck:'td', s:'owner franchise fees receipt squad payment'},
    {id:'player-card', g:'team', st:'live', ic:'🪪', t:'Player Card', u:K + 'team/profile/', w:'Every squad player fills his own Player Card (photo, CricHeroes ID, jersey, about you, your game).', wm:'Squad-ലെ ഓരോ player-ഉം സ്വന്തം Player Card പൂരിപ്പിക്കണം.', who:'All 224 squad players', key:'Last 4 digits of your registered WhatsApp number.', free:1, s:'profile player card photo cricheroes'},
    {id:'jersey-details', g:'team', st:'live', ic:'👕', t:'Jersey details', u:'', w:'Jersey size, sleeve, name and number to print. Each team has its own link.', wm:'Jersey size, sleeve, പേര്, നമ്പർ. Owner അയക്കുന്ന team link വഴി മാത്രം.', who:'Squad players', key:'Use the Jersey Link your owner shares from the Team Desk. Owners: Team Desk → Jersey.', free:1, s:'jersey size number sleeve'},
    {id:'xride-green-traveller', g:'team', st:'live', ic:'🌱', t:'XRIDE · Green Traveller', u:K + 'going/xride.html', w:'Share a car or bike to the grounds on 11–14 Feb. Offer seats, join rides near you, earn Green points for your team.', wm:'Ground-ലേക്ക് car / bike share ചെയ്യാം. Green points team-ന്.', who:'Squad players & committee', key:'Your mobile number as in the KNPL registration.', free:1, s:'ride car pool bike travel ground transport'},
    {id:'food-tap-your-meals', g:'team', st:'soon', ic:'🍽️', t:'Food · tap your meals', u:'', w:'Tell us which breakfast, lunch and tea you will have on match days.', wm:'Match ദിവസങ്ങളിലെ ഭക്ഷണം tap ചെയ്ത് അറിയിക്കുക.', who:'Squad players', key:'Link comes from your owner (Team Desk) nearer the tournament.', free:1, s:'food meals breakfast lunch tea'},
    {id:'player-cards-live-status', g:'team', st:'live', ic:'📋', t:'Player Cards · live status', u:K + 'team/profile/live/', w:'Live count of Player Cards completed by every team, so owners can follow up.', wm:'ഓരോ team-ഉം എത്ര Player Card പൂർത്തിയാക്കി എന്ന് live ആയി.', who:'Owners & committee', key:'No code.', free:1, s:'player card status count follow up'},
    {id:'jersey-approval', g:'team', st:'live', ic:'🎨', t:'Jersey Approval', u:K + 'jersey/', w:'Teams submit their jersey design choices and logo for approval.', wm:'Team jersey design-ഉം logo-ഉം approval-ന് സമർപ്പിക്കാൻ.', who:'Team owners', key:'Team Desk code.', ck:'td', s:'jersey design approval logo'},
    /* ---------- COMMITTEE ---------- */
    {id:'knpl-admin-desk', g:'adm', st:'live', ic:'🧭', t:'KNPL Admin Desk', u:K + 'admin/', w:'The all-in-one committee page: Launch Control (CricHeroes link, go live), Jersey Desk, sponsors and demo links, XRIDE panel, contests, Awards Podium, Fixture Centre, Food, Thumbnails and every tool.', wm:'Committee-ന്റെ all-in-one page. എല്ലാ tools-ഉം ഇവിടെ നിന്ന്.', who:'Core Committee (admin)', key:'Admin code.', ck:'ad', s:'launch control jersey desk fixture awards podium thumbnails all tools'},
    {id:'finance-desk', g:'adm', st:'live', ic:'📒', t:'Finance Desk', u:K + 'finance/', w:'Income approvals, expenses vs budget, bank, Team Building Allowance, statement. Food, Jersey and Spending tabs are inside.', wm:'Income, expense, budget, bank – KNPL-7 finance എല്ലാം.', who:'Finance duty holders (each has a personal code)', key:'Your personal Finance Desk access code.', ck:'fd', s:'income expense budget bank approval food jersey spending'},
    {id:'team-desk-committee', g:'adm', st:'live', ic:'✅', t:'Team Desk · Committee', u:K + 'team/admin/', w:'Approve franchise payments so owners can download receipts; squads, jersey details.', wm:'Franchise payments approve ചെയ്യാൻ.', who:'Team fees approver (Unnikrishnan S) & admin', key:'Committee PIN for the Team Desk.', ck:'tp', s:'approve payment receipt franchise fees'},
    {id:'meeting-desk', g:'adm', st:'live', ic:'🎥', t:'Meeting Desk', u:'https://knplseason7.github.io/knpl-meeting-desk/', w:'KNPL meeting room: video meetings, minutes, attendance and polls.', wm:'KNPL meetings – video, MoM, attendance, polls.', who:'Committee & owners (when a meeting is called)', key:'Join with the meeting link that is shared for each meeting.', free:1, s:'meeting video mom minutes poll'},
    {id:'tenvox-xtap-umpires', g:'adm', st:'soon', ic:'🏏', t:'TENVOX XTAP · Umpires', u:TX + 'xtap.html', w:'On-field award picks by umpires and officials, checked by two people before they go to FlexCards.', wm:'Umpires-ന് match awards രേഖപ്പെടുത്താൻ.', who:'Umpires & match officials', key:'Your name + mobile number.', free:1, s:'umpire award match officials'},
    {id:'food-counter', g:'adm', st:'soon', ic:'🍛', t:'Food Counter', u:K + 'team/food/counter.html', w:'Serving counter: check each player’s meal code and mark meals served.', wm:'Food counter-ൽ meal code check ചെയ്യാൻ.', who:'Food counter managers', key:'Counter code.', ck:'fc', s:'food counter serving'},
    {id:'jersey-admin', g:'adm', st:'live', ic:'👔', t:'Jersey Admin', u:K + 'jersey/admin/', w:'Committee view of jersey design submissions and approvals.', wm:'Jersey design approvals – committee.', who:'Jersey committee (Ivish Kumar) & admin', key:'Jersey admin PIN.', ck:'ja', s:'jersey approval admin'},
    {id:'jersey-production-pack', g:'adm', st:'live', ic:'📦', t:'Jersey Production Pack', u:K + 'team/admin/jersey-pack.html', w:'All teams’ jersey details (size, sleeve, name, number) ready for the manufacturer.', wm:'Manufacturer-ന് നൽകാനുള്ള jersey details.', who:'Jersey committee & admin', key:'Team Desk committee PIN.', ck:'tp', s:'jersey production manufacturer size list'},
    {id:'food-committee', g:'adm', st:'soon', ic:'🍲', t:'Food Committee', u:K + 'team/food/admin.html', w:'Meal plan per team by match times, counters and counter codes.', wm:'Match സമയം അനുസരിച്ച് ഓരോ team-ന്റെയും ഭക്ഷണ plan.', who:'Food Management (Vishal AN) & admin', key:'Finance Desk access code of the Food management (or Admin) profile.', ck:'fd', s:'food admin meal plan counter'},
    {id:'broadcaster-evaluation', g:'adm', st:'live', ic:'⚖️', t:'Broadcaster Evaluation', u:K + 'broadcaster/compare.html', w:'Scoreboard, side-by-side comparison and award of the broadcaster. Needed only until the broadcaster is chosen.', wm:'Broadcaster താരതമ്യം – committee.', who:'Core Committee', key:'Committee access code.', ck:'bc', s:'broadcast compare evaluation award'},
    {id:'fixture-centre-admin', g:'adm', st:'soon', ic:'🪜', t:'Fixture Centre · admin', u:'https://knplseason7.github.io/knpl7-fixture/#/admin', w:'Run the Dynamic Ladder: draw, rounds, fixtures and results. Also reachable from Admin Desk → Launch.', wm:'Fixtures, rounds, results – committee.', who:'Fixture committee & admin', key:'Committee use (opened from the Admin Desk).', free:1, s:'fixture admin draw rounds results'},
    {id:'awards-podium', g:'adm', st:'soon', ic:'🏆', t:'Awards Podium', u:TX + 'podium.html', w:'Verify and publish match and season awards (TENVOX Award Engine). Also reachable from Admin Desk → Launch.', wm:'Awards verify ചെയ്ത് publish ചെയ്യാൻ.', who:'Awards committee & admin', key:'Committee use (opened from the Admin Desk).', free:1, s:'awards podium publish verify'},
    {id:'tenvox-relay', g:'adm', st:'soon', ic:'📡', t:'TENVOX Relay', u:TX, w:'The live data feed from CricHeroes that the scores, Dream XI, awards and fixture pages read from. Set up once in Launch Control.', wm:'CricHeroes live data feed – എല്ലാ live pages-ഉം ഇതിൽ നിന്ന്.', who:'Admin (technical)', key:'Relay token – set in Admin Desk → Launch.', free:1, s:'relay cricheroes feed live data token'},
    {id:'sponsor-demo-page-branded', g:'adm', st:'live', ic:'🎁', t:'Sponsor demo page (branded)', u:K + 'sponsor/', w:'Shows a prospective sponsor how KNPL pages look with their name and logo. Links are made in Admin Desk → Sponsors. Not the page where sponsors pay.', wm:'Sponsor-ന്റെ logo വെച്ച് KNPL pages എങ്ങനെ കാണും എന്ന demo. പണം അടയ്ക്കാനുള്ള page അല്ല.', who:'Committee, for sponsor pitches', key:'Open the link made in Admin Desk → Sponsors.', free:1, s:'sponsor demo branded pitch preview'},
    {id:'dream-xi-sponsor-previews', g:'adm', st:'live', ic:'🎯', t:'Dream XI sponsor previews', u:K + 'devar/', w:'Dream XI branded previews made for sponsor pitches: Devar (this link) and GreatWhite (/knpl7/greatwhite/).', wm:'Sponsor pitch-നുള്ള Dream XI previews – Devar, GreatWhite.', who:'Committee, for sponsor pitches', key:'No code.', free:1, s:'devar greatwhite dream xi sponsor preview pitch'}
  ];
  /* recommendations (18 Dec 2026) – keep: stays on this page · hide: keep the page live, take it off this list · stop: close the page · later: decide on the date given */
  var REC = {"Sponsor KNPL-7 · Sponsorship": {"k": "keep", "n": "The single sponsorship page (updated 18 Dec). Sponsors, players and owners all start here; the Sponsorship Log and all five categories open from inside it."}, "TENVOX XVIEW · Live scores": {"k": "keep", "n": "The all-in-one public match page for 11–14 Feb: scores, results, fixtures, points table, Dream XI and food counters. Make it the main link during the tournament."}, "KNPL Dream XI": {"k": "keep", "n": "Real contest page. Show it from 11 Feb; until then the practice card covers it. Use one Dream XI card only."}, "Samshayappetti · Ask Thuppan": {"k": "keep", "n": "Newer rules & info page (11 Dec) with Thuppan and Shankaran. Use this as the single “ask a question” page."}, "Spending Ledger": {"k": "keep", "n": "Still needed to catch payments people made for KNPL. Only page for this job."}, "KNPL FlexCards": {"k": "keep", "n": "Needed for awards and memento QR codes from 11 Feb. Only page for this job."}, "Final squads · Find your Team Card": {"k": "later", "n": "Useful now for squads and Team Cards. Once TENVOX XVIEW goes live (it also shows squads), drop this one from the list."}, "Fixture Centre": {"k": "keep", "n": "The all-in-one fixture page (updated 18 Dec). It already has “Try the simulation” and “How it works” inside, so the separate simulator is not needed."}, "Dynamic Ladder simulator": {"k": "hide", "n": "Same job as Fixture Centre → “Try the simulation”. This stage.html was made for the Playbook presentations (4 Dec). Remove from the list; keep the page live so old links still open."}, "Pool Draw": {"k": "stop", "n": "The draw is done and Round 1 fixtures are released (14–16 Dec). Nothing left to do on it. Remove from the list; it can show a “draw completed” note."}, "Thuppan · KNPL Smart Assistant": {"k": "hide", "n": "Older assistant (2 Dec). Samshayappetti (11 Dec) does the same job with newer rules and community info. Keep one: Samshayappetti."}, "Strategist Challenge": {"k": "stop", "n": "Playbook quiz finished on 7 Dec. Results are already published. Remove from the list."}, "Cover Drive (sponsorship)": {"k": "hide", "n": "Same as choosing Cover Drive on “Sponsor KNPL-7 · Sponsorship”. Remove from the list but keep it live: sponsors’ “My receipt” links and old QR codes open here."}, "Straight Drive (sponsorship)": {"k": "hide", "n": "Same as choosing Straight Drive on “Sponsor KNPL-7 · Sponsorship”. Remove from the list; keep live for receipts and old links."}, "Flick (sponsorship)": {"k": "hide", "n": "Same as choosing Flick on “Sponsor KNPL-7 · Sponsorship”. Remove from the list; keep live for receipts and old links."}, "Poster Boy (sponsorship)": {"k": "hide", "n": "Same as choosing Poster Boy on “Sponsor KNPL-7 · Sponsorship”. Remove from the list; keep live for receipts and old links."}, "Annadanam Mithra (sponsorship)": {"k": "hide", "n": "Same as choosing Annadanam Mithra on “Sponsor KNPL-7 · Sponsorship”. Remove from the list; keep live for receipts and old links."}, "Live sponsorship status": {"k": "stop", "n": "Older page (8 Dec). The Sponsorship Log now shows the same, team-wise and live. Use the Log only."}, "Broadcaster Questionnaire": {"k": "later", "n": "Needed only until the broadcaster is chosen. Remove from the list the day the broadcaster is finalised."}, "KNPL Dream XI · practice": {"k": "keep", "n": "The useful Dream XI page until 10 Feb (practice). On 11 Feb swap this card for the live contest so there is only one Dream XI card."}, "Team Desk": {"k": "keep", "n": "The all-in-one owners’ page (updated 17 Dec): fees, receipts, squad, jersey link, sponsorship, Player Cards. Only page for this job."}, "Player Card": {"k": "keep", "n": "All 224 squad players must still fill it (updated 18 Dec). Only page for this job."}, "Jersey details": {"k": "keep", "n": "Players still enter jersey size, name and number through the owner’s link. Only page for this job."}, "XRIDE · Green Traveller": {"k": "keep", "n": "New (18 Dec) and the only ride-sharing page for 11–14 Feb."}, "Food · tap your meals": {"k": "later", "n": "Not finished (last change 2 Dec, demo) and not yet linked from the Team Desk. Decide in January when the food plan goes live."}, "Player Cards · live status": {"k": "keep", "n": "Helps owners chase players who have not filled their Player Card. Remove once all cards are done."}, "Jersey Approval": {"k": "later", "n": "Design submissions were a one-time job (last change 1 Dec). Keep only until design changes close on 2 Jan 2027, then stop."}, "KNPL Admin Desk": {"k": "keep", "n": "The all-in-one committee page (updated 18 Dec). Everything technical (Launch, Fixture admin, Awards Podium, Relay, sponsor demos) opens from here."}, "Finance Desk": {"k": "keep", "n": "Only finance page; Food, Jersey and Spending tabs are inside (updated 18 Dec)."}, "Team Desk · Committee": {"k": "keep", "n": "Needed by the team fees approver, who does not use the Admin Desk."}, "Meeting Desk": {"k": "keep", "n": "Only KNPL meeting room. Keep."}, "TENVOX XTAP · Umpires": {"k": "keep", "n": "Umpires need a direct link; they do not use the Admin Desk. Needed 11–14 Feb."}, "Food Counter": {"k": "keep", "n": "Counter staff need a direct link on match days. Only page for this job."}, "Jersey Admin": {"k": "hide", "n": "Older (1 Dec). The Admin Desk → Jersey Desk now does design uploads, approvals and jersey details. Use the Admin Desk."}, "Jersey Production Pack": {"k": "keep", "n": "The list for the jersey manufacturer (updated 17 Dec). Needed until all jerseys are printed (from 5 Jan)."}, "Food Committee": {"k": "keep", "n": "Food Management’s own page (updated 18 Dec). Vishal does not use the Admin Desk, so keep a direct link."}, "Broadcaster Evaluation": {"k": "later", "n": "Committee page needed only until the broadcaster is chosen. Remove on that day."}, "Fixture Centre · admin": {"k": "hide", "n": "Opens from the Admin Desk → Launch. Not needed on the public list."}, "Awards Podium": {"k": "hide", "n": "Opens from the Admin Desk → Launch. Not needed on the public list."}, "TENVOX Relay": {"k": "hide", "n": "Technical feed, set once in the Admin Desk → Launch. Nobody else needs to open it. Remove from the list."}, "Sponsor demo page (branded)": {"k": "hide", "n": "A pitch tool, made from the Admin Desk → Sponsors. Showing it publicly may confuse sponsors (it is not the payment page). Remove from the list."}, "Dream XI sponsor previews": {"k": "hide", "n": "One-off pitch pages for Devar and GreatWhite (16 Dec). Share directly with those sponsors only. Remove from the list."}};
  /* what each code looks like – never the code itself */
  var C = {
    td:{n:'Team Desk code', like:'<code>KD7-XXXX-XXXXXX</code> – always starts with <code>KD7</code>', who:'Each team owner (one per team; same as the Team Draft code)', srch:'<code>KD7-</code>', ask:'Krishnadas M N · 99862 18725'},
    ad:{n:'Admin code', like:'Committee admin code', who:'Core Committee admin only', srch:'–', ask:'Krishnadas M N · 99862 18725'},
    fd:{n:'Finance Desk access code', like:'<code>XXXX-XXXX</code> (8 letters/digits) – personal, one per duty', who:'Finance duty holders: franchise fees, other income & payments, expense creation, food, viewer', srch:'<code>Finance Desk</code>', ask:'Krishnadas M N (Finance Admin) · 99862 18725'},
    tp:{n:'Team Desk committee PIN', like:'Committee PIN', who:'Team fees approver and admin', srch:'<code>Team Desk Committee</code>', ask:'Krishnadas M N · 99862 18725'},
    fc:{n:'Food counter code', like:'Counter code set in the Food admin', who:'Counter managers', srch:'<code>Food counter</code>', ask:'Vishal AN (Food Management) or Krishnadas'},
    ja:{n:'Jersey admin PIN', like:'Committee PIN for Jersey Admin', who:'Jersey committee and admin', srch:'<code>Jersey Admin</code>', ask:'Ivish Kumar · 98466 54562 or Krishnadas'},
    bc:{n:'Broadcaster committee code', like:'Committee access code', who:'Core Committee', srch:'<code>Broadcaster</code>', ask:'Krishnadas M N · 99862 18725'}
  };

  var SH = {"sponsor-knpl-7-sponsorship": ["Sponsor · team link · team progress", "Sponsorship, team link, caution deposit", "No code for sponsors"], "tenvox-xview-live-scores": ["Live scores, results, fixtures, points table", "Live score, results, points table", "No code"], "knpl-dream-xi": ["Free Dream XI contest for every match", "ഓരോ match-നും Dream XI", "Name + mobile + your PIN"], "samshayappetti-ask-thuppan": ["Ask any doubt about KNPL-7 rules", "Rules സംശയങ്ങൾ ചോദിക്കാം", "No code"], "spending-ledger": ["Paid for KNPL? Upload your receipt", "KNPL-നായി ചെലവാക്കിയ receipt", "Name + mobile"], "knpl-flexcards": ["Award poster cards & memento QR", "Award poster card", "No code"], "final-squads-find-your-team-card": ["All 16 squads · get your Team Card", "16 team squads, Team Card", "No code"], "fixture-centre": ["Fixtures, rounds, grounds & times", "Fixtures, rounds, grounds", "No code"], "dynamic-ladder-simulator": ["See how the Dynamic Ladder pairs teams", "Dynamic Ladder simulation", "No code"], "pool-draw": ["Group A / Group B draw", "Group draw", "No code"], "thuppan-knpl-smart-assistant": ["Ask Thuppan about KNPL", "തുപ്പനോട് ചോദിക്കാം", "No code"], "strategist-challenge": ["Playbook quiz & results", "Playbook quiz results", "Mobile + your PIN"], "cover-drive-sponsorship": ["Cover Drive sponsorship category", "Cover Drive category", "No code"], "straight-drive-sponsorship": ["Straight Drive sponsorship category", "Straight Drive category", "No code"], "flick-sponsorship": ["Flick sponsorship category", "Flick category", "No code"], "poster-boy-sponsorship": ["Poster Boy sponsorship category", "Poster Boy category", "No code"], "annadanam-mithra-sponsorship": ["Annadanam Mithra – food provisions from ₹32", "Annadanam Mithra – ₹32 മുതൽ", "No code"], "live-sponsorship-status": ["Open and taken sponsorship slots", "Sponsorship slots നില", "No code"], "broadcaster-questionnaire": ["Form for live-broadcast vendors", "Broadcaster form", "No code"], "knpl-dream-xi-practice": ["Practise Dream XI before February", "Dream XI practice", "No code"], "team-desk": ["Owners: fees, receipts, squad", "Owner page: fees, receipts, squad", "Code KD7-…"], "player-card": ["Every squad player fills his Player Card", "Player Card പൂരിപ്പിക്കുക", "Last 4 digits"], "jersey-details": ["Jersey size, name & number", "Jersey size, പേര്, നമ്പർ", "Link from your owner"], "xride-green-traveller": ["Share rides to the grounds", "Ground-ലേക്ക് ride share", "Registered mobile"], "food-tap-your-meals": ["Book your match-day meals", "Match-day ഭക്ഷണം", "Link from your owner"], "player-cards-live-status": ["Player Cards filled, team-wise", "Player Card നില – team തിരിച്ച്", "No code"], "jersey-approval": ["Teams submit jersey designs", "Jersey design സമർപ്പിക്കാൻ", "Code KD7-…"], "knpl-admin-desk": ["All committee tools in one place", "Committee all-in-one page", "Admin code"], "finance-desk": ["Income, expenses, budget, bank", "Income, expense, budget", "Finance access code"], "team-desk-committee": ["Approve franchise payments & receipts", "Franchise payments approve", "Committee PIN"], "meeting-desk": ["KNPL video meetings, minutes, polls", "KNPL meetings", "Meeting link"], "tenvox-xtap-umpires": ["Umpires record match awards", "Umpires – match awards", "Name + mobile"], "food-counter": ["Check meal codes at the counter", "Food counter", "Counter code"], "jersey-admin": ["Jersey design approvals", "Jersey approvals", "Jersey admin PIN"], "jersey-production-pack": ["Jersey list for the manufacturer", "Manufacturer-ന് jersey list", "Committee PIN"], "food-committee": ["Meal plan per team & counters", "Food plan", "Food access code"], "broadcaster-evaluation": ["Compare & choose the broadcaster", "Broadcaster താരതമ്യം", "Committee code"], "fixture-centre-admin": ["Run fixtures, rounds & results", "Fixtures നടത്താൻ", "From Admin Desk"], "awards-podium": ["Verify & publish awards", "Awards publish", "From Admin Desk"], "tenvox-relay": ["Live CricHeroes data feed", "CricHeroes data feed", "Relay token"], "sponsor-demo-page-branded": ["Branded demo for sponsor pitches", "Sponsor demo", "From Admin Desk"], "dream-xi-sponsor-previews": ["Dream XI previews for sponsor pitches", "Sponsor previews", "No code"]};
  var PAGES = {pub: {t: 'Public', ic: '🌍', h: 'KNPL-7 · <span>Links</span>', d: 'For everyone: sponsors, players, owners and fans.', url: K + 'links/'},
    com: {t: 'Committee', ic: '🛡️', h: 'KNPL-7 · <span>Committee Links</span>', d: 'For committee members and duty holders.', url: K + 'links/committee/'},
    adm: {t: 'Admin', ic: '🔑', h: 'KNPL-7 · <span>Admin Links</span>', d: 'For the KNPL admin.', url: K + 'links/admin/'}};
  var COL = {pub: 'var(--pub)', team: 'var(--team)', adm: 'var(--adm)'};
  var HEAD = {pub: ['🌍 For everyone', 'No code needed.'], team: ['🏏 For teams', 'Franchise owners and squad players.'], adm: ['🛡️ For the committee', 'Committee members and duty holders. Most need a code.']};
  var RL = {keep: '✅ Suggested: keep on a links page.', hide: '👁 Suggested: no need to list (a newer page does this).', stop: '⛔ Suggested: stop the page.', later: '⏸ Suggested: decide later.'};
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
  var $ = function (id) { return document.getElementById(id); };
  try { localStorage.removeItem('knpl7-links-review'); } catch (e) {}   // the old Keep / Stop marks are no longer used

  /* ---------- marks: {id: ['pub','com','adm']} ---------- */
  function defaults() { var m = {}; P.forEach(function (p) { m[p.id] = p.g === 'adm' ? ['com', 'adm'] : ['pub', 'adm']; }); return m; }
  var LIVE = null, DRAFT = null, ARR = false, G = '', Q = '', SAVEDAT = 0;
  var DK = 'knpl7-links-draft';
  function marks() { return ARR ? DRAFT : (LIVE || defaults()); }
  function on(id, pg) { var m = marks()[id]; return !!(m && m.indexOf(pg) >= 0); }
  function loadDraft() { try { var d = JSON.parse(localStorage.getItem(DK) || 'null'); if (d && typeof d === 'object') return d; } catch (e) {} return JSON.parse(JSON.stringify(LIVE || defaults())); }
  function saveDraft() { try { localStorage.setItem(DK, JSON.stringify(DRAFT)); } catch (e) {} }

  /* ---------- cards ---------- */
  function card(p) {
    var c = p.ck && C[p.ck], link = p.u && !ARR, tag = link ? 'a' : 'div';
    var key = p.free ? '<div class="key free">🔓 <span>' + esc(p.key) + '</span></div>'
      : '<div class="key">🔑 <span>' + esc(p.key) + (c ? (/<code>/.test(c.like) ? ' Looks like ' + c.like + '.' : '') + ' <span data-code class="fmc">Find my code</span>' : '') + '</span></div>';
    var r = REC[p.t], arr = '';
    if (ARR) {
      arr = (r ? '<div class="rec r-' + r.k + '"><b>' + RL[r.k] + '</b> ' + esc(r.n) + '</div>' : '') +
        '<div class="mk"><span>Show on:</span>' + ['pub', 'com', 'adm'].map(function (g) { return '<button type="button" data-mk="' + p.id + '" data-pg="' + g + '" class="' + (on(p.id, g) ? 'on' : '') + '">' + PAGES[g].ic + ' ' + PAGES[g].t + '</button>'; }).join('') + '</div>';
    }
    var none = ARR && !['pub', 'com', 'adm'].some(function (g) { return on(p.id, g); });
    return '<' + tag + ' class="card' + (p.u ? '' : ' nolink') + (none ? ' off' : '') + '" style="--c:' + COL[p.g] + '"' + (link ? ' href="' + p.u + '" target="_blank" rel="noopener"' : '') + '>' +
      '<div class="top"><div class="ic">' + p.ic + '</div><b>' + esc(p.t) + '</b><span class="st ' + p.st + '">' + (p.st === 'live' ? 'OPEN NOW' : 'FEB 2027') + '</span></div>' +
      '<div class="what">' + esc(p.w) + '<span class="ml">' + esc(p.wm) + '</span></div>' +
      '<dl class="meta"><dt>For</dt><dd>' + esc(p.who) + '</dd></dl>' + key +
      '<div class="go">' + (p.u ? (ARR ? '<a href="' + p.u + '" target="_blank" rel="noopener">Open ↗</a>' : 'Open ↗') : 'Link comes from your team owner') + '</div>' + arr + '</' + tag + '>';
  }
  function tile(p) {
    var sh = SH[p.id] || [p.t, '', p.key], c = p.ck && C[p.ck];
    var inner = '<span class="tic">' + p.ic + '</span><span class="tx"><b>' + esc(p.t) + '</b><span class="ts">' + esc(sh[0]) + '</span>' + (sh[1] ? '<span class="tm ml">' + esc(sh[1]) + '</span>' : '') +
      '<span class="tk"><i class="' + (p.free ? 'fr' : 'lk') + '">' + (p.free ? '🔓 ' : '🔑 ') + esc(sh[2]) + '</i>' + (p.st === 'soon' ? '<i class="sn">Feb 2027</i>' : '') + '</span></span>';
    return '<div class="tile" style="--c:' + COL[p.g] + '">' + (p.u ? '<a class="tl" href="' + p.u + '" target="_blank" rel="noopener">' + inner + '</a>' : '<div class="tl" data-info="' + p.id + '">' + inner + '</div>') +
      '<button class="ti" type="button" data-info="' + p.id + '" aria-label="More about ' + esc(p.t) + '">i</button></div>';
  }
  function fit() {
    var L = $('list'); if (ARR || !L.classList.contains('tiles')) return;
    var n = L.children.length, w = L.clientWidth, cols = w < 560 ? (n <= 3 ? 1 : 2) : w < 900 ? (n <= 4 ? 2 : 3) : (n <= 4 ? 2 : n <= 9 ? 3 : 4);
    L.style.gridTemplateColumns = 'repeat(' + cols + ',minmax(0,1fr))';
    /* if any card's text does not fit, drop the Malayalam line, then the icon size, so everything stays on one screen */
    L.classList.remove('tight', 'tighter');
    if (L.classList.contains('many')) return;
    var over = function () { return [].some.call(L.querySelectorAll('.tl'), function (t) { return t.scrollHeight > t.clientHeight + 1; }); };
    if (over()) { L.classList.add('tight'); if (over()) L.classList.add('tighter'); }
  }
  function info(id) {
    var p = P.filter(function (x) { return x.id === id; })[0]; if (!p) return;
    var c = p.ck && C[p.ck];
    $('shc').innerHTML = '<div class="shh" style="--c:' + COL[p.g] + '"><span class="tic">' + p.ic + '</span><b>' + esc(p.t) + '</b></div>' +
      '<p>' + esc(p.w) + '</p><p class="ml">' + esc(p.wm) + '</p><p><span class="lb">For</span> ' + esc(p.who) + '</p>' +
      '<p class="kb ' + (p.free ? 'fr' : '') + '">' + (p.free ? '🔓 ' : '🔑 ') + esc(p.key) + '</p>' +
      (c ? '<div class="cc"><b>' + c.n + '</b><span>Looks like: ' + c.like + '</span><span>Who has it: ' + c.who + '</span><span>Search WhatsApp for: ' + c.srch + '</span><span>Lost it? Ask ' + c.ask + '</span></div>' : '') +
      (p.u ? '<a class="sbtn" href="' + p.u + '" target="_blank" rel="noopener">Open ' + esc(p.t) + ' ↗</a>' : '<p class="lb">The link comes from your team owner (Team Desk).</p>');
    $('sheet').hidden = false;
  }
  function codesSheet() {
    var used = {}; P.forEach(function (p) { if (on(p.id, VIEW) && p.ck) used[p.ck] = 1; });
    var ks = Object.keys(C).filter(function (k) { return used[k]; });
    $('shc').innerHTML = '<div class="shh" style="--c:var(--gold)"><span class="tic">🔑</span><b>Find my code</b></div><p class="lb">Codes are never shown here – only what your code looks like and whom to ask. <span class="ml">Code ഇവിടെ കാണിക്കില്ല.</span></p>' +
      (ks.length ? ks.map(function (k) { var c = C[k]; return '<div class="cc"><b>' + c.n + '</b><span>Looks like: ' + c.like + '</span><span>Who has it: ' + c.who + '</span><span>Search WhatsApp for: ' + c.srch + '</span><span>Lost it? Ask ' + c.ask + '</span></div>'; }).join('') : '<p>No page here needs a code. Pages for players use the last 4 digits of the WhatsApp number.</p>') +
      '<p class="lb" style="margin-top:10px">Help: Krishnadas M N <a href="tel:+919986218725">99862 18725</a> · Team fees: Unnikrishnan S <a href="tel:+919961255542">99612 55542</a> · Jersey: Ivish Kumar <a href="tel:+919846654562">98466 54562</a></p>';
    $('sheet').hidden = false;
  }
  function visible(p) { return ARR ? (G === '' || on(p.id, G) || (G === 'none' && !['pub', 'com', 'adm'].some(function (g) { return on(p.id, g); }))) : on(p.id, VIEW); }
  function draw() {
    var q = Q.toLowerCase().trim(), out = '', shown = [];
    document.body.classList.toggle('compact', !ARR);
    if (!ARR) {
      var rows = P.filter(function (p) { return visible(p) && (!q || (p.t + ' ' + p.w + ' ' + p.wm + ' ' + p.who + ' ' + p.key + ' ' + (p.s || '') + ' ' + (SH[p.id] || []).join(' ')).toLowerCase().indexOf(q) >= 0); });
      var order = {pub: 0, team: 1, adm: 2}; rows.sort(function (a, b) { return order[a.g] - order[b.g]; });
      var L = $('list'); L.className = 'tiles' + (P.filter(visible).length > 12 ? ' many' : ''); L.innerHTML = rows.map(tile).join('');
      $('qbar').style.display = P.filter(visible).length > 9 ? '' : 'none';
      $('empty').style.display = rows.length ? 'none' : 'block'; fit(); return;
    }
    $('list').className = '';
    ['pub', 'team', 'adm'].forEach(function (g) {
      var rows = P.filter(function (p) { return p.g === g && visible(p) && (!q || (p.t + ' ' + p.w + ' ' + p.wm + ' ' + p.who + ' ' + p.key + ' ' + (p.s || '') + ' ' + (p.ck ? C[p.ck].n + ' ' + C[p.ck].like : '')).toLowerCase().indexOf(q) >= 0); });
      shown = shown.concat(rows); if (!rows.length) return;
      out += '<section style="--c:' + COL[g] + '"><div class="gh"><h2>' + HEAD[g][0] + '</h2><span>' + HEAD[g][1] + '</span></div><div class="grid">' + rows.map(card).join('') + '</div></section>';
    });
    $('list').innerHTML = out;
    var used = {}; shown.forEach(function (p) { if (p.ck) used[p.ck] = 1; });
    var ks = Object.keys(C).filter(function (k) { return used[k]; });
    $('ctab').innerHTML = ks.map(function (k) { var c = C[k]; return '<tr><td><b>' + c.n + '</b></td><td>' + c.like + '</td><td>' + c.who + '</td><td>' + c.srch + '</td><td>' + c.ask + '</td></tr>'; }).join('');
    $('codesec').style.display = ks.length && !ARR ? '' : 'none';
    $('empty').style.display = shown.length ? 'none' : 'block';
    if (ARR) counts();
  }
  function counts() {
    var n = {pub: 0, com: 0, adm: 0, none: 0}; P.forEach(function (p) { var any = 0; ['pub', 'com', 'adm'].forEach(function (g) { if (on(p.id, g)) { n[g]++; any = 1; } }); if (!any) n.none++; });
    $('acount').innerHTML = '🌍 ' + n.pub + ' · 🛡️ ' + n.com + ' · 🔑 ' + n.adm + ' · <span style="color:var(--mu)">not shown ' + n.none + '</span>';
    [].forEach.call(document.querySelectorAll('#afilt button'), function (b) { var g = b.dataset.f; b.classList.toggle('on', G === g); b.querySelector('i').textContent = g === '' ? P.length : n[g]; });
    var dirty = JSON.stringify(DRAFT) !== JSON.stringify(LIVE || defaults());
    $('asave').textContent = dirty ? 'Save & publish' : 'Saved ✓'; $('asave').disabled = !dirty;
  }

  /* ---------- page shell ---------- */
  function shell() {
    var pg = PAGES[VIEW];
    document.title = 'KNPL-7 · ' + (VIEW === 'pub' ? 'All Links' : pg.t + ' Links');
    $('h1').innerHTML = pg.h; $('sub').textContent = pg.d;
    if (VIEW !== 'adm') { $('views').style.display = 'none'; $('arrb').style.display = 'none'; return; }   // Public and Committee pages show only their own links
    $('views').innerHTML = ['pub', 'com', 'adm'].map(function (g) { return '<a href="' + PAGES[g].url + '" class="' + (g === VIEW ? 'on' : '') + '">' + PAGES[g].ic + ' ' + PAGES[g].t + '</a>'; }).join('');
  }
  function setArr(v) {
    ARR = v; document.body.classList.toggle('arr', v); G = '';
    if (v) DRAFT = loadDraft();
    var u = new URL(location.href); if (v) u.searchParams.set('arrange', '1'); else u.searchParams.delete('arrange'); history.replaceState(null, '', u);
    draw(); window.scrollTo({top: 0});
  }
  function load() {
    return fetch(API + '/links?t=' + Math.floor(Date.now() / 15000)).then(function (r) { return r.json(); }).then(function (j) {
      if (j && j.ok && j.cfg) { LIVE = j.cfg.marks || null; SAVEDAT = j.cfg.updated || 0; if (LIVE) P.forEach(function (p) { if (!LIVE[p.id]) LIVE[p.id] = ['adm']; }); /* a page added after the last arrange shows on Admin only */ }
    }).catch(function () {}).then(function () { $('saved').textContent = SAVEDAT ? 'Last arranged ' + new Date(SAVEDAT).toLocaleString('en-IN', {day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit'}) : ''; draw(); });
  }
  function publish(reset) {
    var code = sessionStorage.getItem('knpl7-links-code') || prompt('Admin Desk code (the code you use to open the KNPL Admin Desk):');
    if (!code) return;
    var b = $('asave'); b.disabled = true; b.textContent = 'Saving…';
    fetch(API + '/links/set', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({code: code, marks: DRAFT, reset: !!reset})}).then(function (r) { return r.json(); }).then(function (j) {
      if (!j.ok) { try { sessionStorage.removeItem('knpl7-links-code'); } catch (e) {} alert(j.error || 'Could not save.'); counts(); return; }
      try { sessionStorage.setItem('knpl7-links-code', code); localStorage.removeItem(DK); } catch (e) {}
      LIVE = j.cfg.marks; SAVEDAT = j.cfg.updated; if (!LIVE) { LIVE = null; DRAFT = defaults(); }
      $('saved').textContent = 'Saved and published ✓'; counts(); draw();
    }).catch(function () { alert('Could not reach the KNPL server. Your marks are kept on this device; try Save again.'); counts(); });
  }

  /* ---------- events ---------- */
  $('q').addEventListener('input', function (e) { Q = e.target.value; draw(); });
  document.addEventListener('click', function (e) {
    var m = e.target.closest('[data-mk]');
    if (m) { e.preventDefault(); var id = m.dataset.mk, g = m.dataset.pg, a = (DRAFT[id] || []).slice(), i = a.indexOf(g); if (i >= 0) a.splice(i, 1); else a.push(g); DRAFT[id] = a; saveDraft(); draw(); return; }
    var f = e.target.closest('#afilt button'); if (f) { G = f.dataset.f; draw(); return; }
    var inf = e.target.closest('[data-info]'); if (inf && !ARR) { e.preventDefault(); info(inf.getAttribute('data-info')); return; }
    if (e.target.closest('#codesb')) { codesSheet(); return; }
    if (e.target.id === 'sheet' || e.target.closest('#shx')) { $('sheet').hidden = true; return; }
    var c = e.target.closest('[data-code]'); if (c) { e.preventDefault(); e.stopPropagation(); $('codesec').style.display = ''; $('codesec').scrollIntoView({behavior: 'smooth'}); }
  }, true);
  $('arrb').onclick = function () { setArr(true); };
  $('adone').onclick = function () { setArr(false); };
  $('asave').onclick = function () { publish(false); };
  $('areset').onclick = function () { if (!confirm('Clear every mark? All pages will be "not shown" until you mark them again. Nothing is published until you tap Save & publish.')) return; DRAFT = {}; P.forEach(function (p) { DRAFT[p.id] = []; }); saveDraft(); draw(); };
  $('arec').onclick = function () { if (!confirm('Mark pages as suggested? Pages suggested to keep or decide later go on the page for their group (Public, or Committee for committee tools) and on Admin; the rest go on Admin only. You can change any card after this.')) return; DRAFT = {}; P.forEach(function (p) { var r = REC[p.t], k = r ? r.k : 'keep'; DRAFT[p.id] = k === 'keep' || k === 'later' ? (p.g === 'adm' ? ['com', 'adm'] : ['pub', 'adm']) : ['adm']; }); saveDraft(); draw(); };
  $('aundo').onclick = function () { DRAFT = JSON.parse(JSON.stringify(LIVE || defaults())); try { localStorage.removeItem(DK); } catch (e) {} draw(); };

  window.addEventListener('resize', fit);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') $('sheet').hidden = true; });
  shell();
  if (/[?&]arrange\b/.test(location.search)) { load().then(function () { setArr(true); }); } else load();
  draw();
})();
