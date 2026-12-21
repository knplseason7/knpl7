/* KNPL-7 Player Card page. Needs ../common.js (t, el, $, slug, title, setLang, applyStatic, msgOf) and config.js.
 * Flow: team -> name -> last 4 digits -> confirm photo / CricHeroes ID / jersey -> about you -> your game -> match day -> card. */
'use strict';
const DEMO = !window.PROFILE_API_URL || new URLSearchParams(location.search).has('demo');
const CFG = {game: true, safety: true, ...(window.PROFILE_STEPS || {})};
const NAVY = '#0b1b3a';
const PROFS = [
  ['Student', '🎓', 'Student', 'വിദ്യാർത്ഥി'], ['IT / Software', '💻', 'IT / Software', 'ഐടി / സോഫ്റ്റ്‌വെയർ'], ['Engineer', '🛠️', 'Engineer', 'എൻജിനീയർ'],
  ['Doctor / Health', '⚕️', 'Doctor / Health', 'ഡോക്ടർ / ആരോഗ്യം'], ['Teacher / Professor', '📚', 'Teacher / Professor', 'അധ്യാപകൻ'], ['Business / Self-employed', '🏪', 'Business / Self-employed', 'ബിസിനസ് / സ്വയം തൊഴിൽ'],
  ['Government / PSU', '🏛️', 'Government / PSU', 'സർക്കാർ / പൊതുമേഖല'], ['Banking / Finance', '🏦', 'Banking / Finance', 'ബാങ്കിങ് / ധനകാര്യം'], ['CA / Lawyer / Consultant', '⚖️', 'CA / Lawyer / Consultant', 'CA / വക്കീൽ / കൺസൾട്ടന്റ്'],
  ['Priest / Thantri / Pooja Rituals', '🪔', 'Priest / Thantri / Pooja Rituals', 'പൂജാരി / തന്ത്രി / പൂജാകർമ്മങ്ങൾ'], ['Agriculture', '🌾', 'Agriculture', 'കൃഷി'], ['Technician / Skilled work', '🔧', 'Technician / Skilled work', 'ടെക്നീഷ്യൻ / നൈപുണ്യ ജോലി'],
  ['Retired', '🌿', 'Retired', 'വിരമിച്ചവർ'], ['Other', '✍️', 'Other', 'മറ്റുള്ളത്']];
const ROLES = [['Opener', '🏏', 'Opener', 'ഓപ്പണർ'], ['Middle order', '🎯', 'Middle order', 'മിഡിൽ ഓർഡർ'], ['Wicket-keeper', '🧤', 'Wicket-keeper', 'വിക്കറ്റ് കീപ്പർ'], ['All-rounder', '⚡', 'All-rounder', 'ഓൾറൗണ്ടർ'], ['Bowler', '🎳', 'Bowler', 'ബൗളർ']];
const BATS = [['Right-hand', 'Right-hand', 'വലംകൈ'], ['Left-hand', 'Left-hand', 'ഇടംകൈ']];
const BOWLS = [['Right-arm fast', 'Right-arm fast', 'വലംകൈ ഫാസ്റ്റ്'], ['Right-arm medium', 'Right-arm medium', 'വലംകൈ മീഡിയം'], ['Right-arm off-spin', 'Right-arm off-spin', 'വലംകൈ ഓഫ് സ്പിൻ'], ['Right-arm leg-spin', 'Right-arm leg-spin', 'വലംകൈ ലെഗ് സ്പിൻ'],
  ['Left-arm fast', 'Left-arm fast', 'ഇടംകൈ ഫാസ്റ്റ്'], ['Left-arm medium', 'Left-arm medium', 'ഇടംകൈ മീഡിയം'], ['Left-arm orthodox', 'Left-arm orthodox', 'ഇടംകൈ ഓർത്തഡോക്സ്'], ['Does not bowl', 'Does not bowl', 'ബൗൾ ചെയ്യില്ല']];
const MONTHS = [['Jan','ജനുവരി'],['Feb','ഫെബ്രുവരി'],['Mar','മാർച്ച്'],['Apr','ഏപ്രിൽ'],['May','മേയ്'],['Jun','ജൂൺ'],['Jul','ജൂലൈ'],['Aug','ഓഗസ്റ്റ്'],['Sep','സെപ്റ്റംബർ'],['Oct','ഒക്ടോബർ'],['Nov','നവംബർ'],['Dec','ഡിസംബർ']];
const HOBBIES = [['Music','🎵','Music','സംഗീതം'],['Travel','✈️','Travel','യാത്ര'],['Reading','📚','Reading','വായന'],['Cooking','🍳','Cooking','പാചകം'],['Fitness / Gym','💪','Fitness / Gym','Fitness / Gym'],['Movies','🎬','Movies','സിനിമ'],['Photography','📷','Photography','Photography'],['Gardening','🌱','Gardening','പൂന്തോട്ടം'],['Gaming','🎮','Gaming','Gaming'],['Temple / Spiritual','🛕','Temple / Spiritual','ക്ഷേത്രം / ആത്മീയം'],['Trekking','🥾','Trekking','Trekking'],['Family time','👨‍👩‍👧','Family time','കുടുംബത്തോടൊപ്പം']];
const BLOODS = ['A+','A-','B+','B-','O+','O-','AB+','AB-'];
const STEP_META = {photo: ['📸', 'Photo', 'ഫോട്ടോ'], ch: ['🆔', 'CricHeroes', 'CricHeroes'], jersey: ['🎽', 'Jersey', 'ജഴ്സി'], about: ['🙋', 'About you', 'നിങ്ങളെക്കുറിച്ച്'], game: ['🏏', 'Your game', 'നിങ്ങളുടെ കളി'], sub: ['💼', 'Second work', 'രണ്ടാമത്തെ ജോലി'], likes: ['🎯', 'Likes', 'ഇഷ്ടങ്ങൾ'], story: ['🎙️', 'Your story', 'നിങ്ങളുടെ കഥ'], safety: ['🛡️', 'Match day', 'മത്സര ദിവസം']};

window.TX = {
  h: ['Player Card', 'പ്ലെയർ കാർഡ്'], demo: ['TRAINING DEMO · made-up players · nothing is saved · last 4 digits: 1234', 'ട്രെയിനിങ് ഡെമോ · സാങ്കല്പിക കളിക്കാർ · ഒന്നും സേവ് ആകില്ല · അവസാന 4 അക്കം: 1234'],
  pickTeam: ['Pick your team', 'നിങ്ങളുടെ ടീം തിരഞ്ഞെടുക്കുക'],
  pickTeamNote: ['A few taps and your KNPL-7 player card is ready. We already have most of your details, so you only need to confirm.', 'ഏതാനും ടാപ്പുകൾ കൊണ്ട് നിങ്ങളുടെ KNPL-7 പ്ലെയർ കാർഡ് തയ്യാർ. മിക്ക വിവരങ്ങളും ഞങ്ങളുടെ കയ്യിലുണ്ട്, ശരിയാണോ എന്ന് ഉറപ്പാക്കിയാൽ മതി.'],
  nPlayers: ['{n} players', '{n} കളിക്കാർ'], doneOf: ['{d} of {n} done', '{n}-ൽ {d} പേർ പൂർത്തിയാക്കി'],
  pickName: ['Tap your name', 'നിങ്ങളുടെ പേര് ടാപ്പ് ചെയ്യുക'], find: ['Search name', 'പേര് തിരയുക'], notHere: ['My name is not here · search all teams', 'എന്റെ പേര് ഇല്ല · എല്ലാ ടീമിലും തിരയുക'],
  back: ['← Back', '← തിരികെ'], l4: ['Enter the last 4 digits of your registered WhatsApp number', 'രജിസ്റ്റർ ചെയ്ത WhatsApp നമ്പറിന്റെ അവസാന 4 അക്കം നൽകുക'],
  l4note: ['This keeps your details safe. Only you can change them.', 'ഇത് നിങ്ങളുടെ വിവരങ്ങൾ സുരക്ഷിതമാക്കാനാണ്. നിങ്ങൾക്ക് മാത്രമേ മാറ്റാനാകൂ.'], v4: ['Enter all 4 digits.', '4 അക്കവും നൽകുക.'],
  cont: ['Continue', 'തുടരുക'], confirm: ['💾 Save & continue', '💾 സേവ് ചെയ്ത് തുടരുക'], cancel: ['Cancel', 'റദ്ദാക്കുക'], skip: ['Skip for now', 'ഇപ്പോൾ വേണ്ട'], optional: ['optional', 'ഓപ്ഷണൽ'],
  welcome: ['Welcome back, {n}', 'വീണ്ടും സ്വാഗതം, {n}'], itsMe: ['Continue as {n}', '{n} ആയി തുടരുക'],
  photoK: ['Photo', 'ഫോട്ടോ'], photoH: ['Is this you?', 'ഇത് നിങ്ങളാണോ?'], photoP: ['This is the photo we have. It will be on your card and posters.', 'ഇതാണ് ഞങ്ങളുടെ കയ്യിലുള്ള ഫോട്ടോ. ഇത് നിങ്ങളുടെ കാർഡിലും പോസ്റ്ററുകളിലും ഉപയോഗിക്കും.'],
  photoYes: ['💾 Save & continue', '💾 സേവ് ചെയ്ത് തുടരുക'], photoChange: ['📷 Change photo', '📷 ഫോട്ടോ മാറ്റുക'], photoAdd: ['📷 Add photo', '📷 ഫോട്ടോ ചേർക്കുക'],
  cropHint: ['Drag to move, slide to zoom. Face in the middle, good light.', 'നീക്കാൻ വലിക്കുക, വലുതാക്കാൻ സ്ലൈഡ് ചെയ്യുക. മുഖം നടുവിൽ, നല്ല വെളിച്ചത്തിൽ.'], cropUse: ['💾 Update & save', '💾 അപ്ഡേറ്റ് ചെയ്ത് സേവ് ചെയ്യുക'],
  noPhoto: ['We do not have a photo yet. Please add one.', 'ഫോട്ടോ ഇതുവരെ ഇല്ല. ദയവായി ചേർക്കുക.'], vPhoto: ['Please add a photo first.', 'ആദ്യം ഒരു ഫോട്ടോ ചേർക്കുക.'], badImg: ['That file could not be opened. Choose a photo.', 'ആ ഫയൽ തുറക്കാനായില്ല. ഒരു ഫോട്ടോ തിരഞ്ഞെടുക്കുക.'],
  chK: ['CricHeroes', 'CricHeroes'], chH: ['Your CricHeroes profile for KNPL-7', 'KNPL-7-ന് നിങ്ങൾ ഉപയോഗിക്കുന്ന CricHeroes പ്രൊഫൈൽ'],
  chP1: ['This is the CricHeroes ID we have. Is it the one you will play KNPL-7 with?', 'ഇതാണ് ഞങ്ങളുടെ കയ്യിലുള്ള CricHeroes ID. KNPL-7 കളിക്കാൻ ഇതാണോ ഉപയോഗിക്കുന്നത്?'],
  chPn: ['We found {n} CricHeroes profiles for you. Pick the ONE you will use in KNPL-7. Your awards and stats follow it.', 'നിങ്ങൾക്ക് {n} CricHeroes പ്രൊഫൈലുകൾ കണ്ടു. KNPL-7-ന് ഉപയോഗിക്കുന്ന ഒന്ന് മാത്രം തിരഞ്ഞെടുക്കുക. നിങ്ങളുടെ അവാർഡുകളും സ്ഥിതിവിവരങ്ങളും ഇതിനെ ആശ്രയിച്ചാണ്.'],
  chP0: ['We do not have a CricHeroes ID for you yet. Please enter it.', 'CricHeroes ID ഇതുവരെ ഇല്ല. ദയവായി നൽകുക.'], chFound: ['From your registration', 'രജിസ്ട്രേഷനിൽ നിന്ന്'], chOtherOpt: ['A different ID', 'മറ്റൊരു ID'],
  chOtherL: ['Your CricHeroes ID', 'നിങ്ങളുടെ CricHeroes ID'], chOtherN: ['Digits only. You can see it in your CricHeroes profile.', 'അക്കങ്ങൾ മാത്രം. CricHeroes പ്രൊഫൈലിൽ കാണാം.'],
  vCh: ['Choose your CricHeroes profile, or enter the ID.', 'CricHeroes പ്രൊഫൈൽ തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ ID നൽകുക.'], vChNum: ['Enter 4 to 10 digits.', '4 മുതൽ 10 വരെ അക്കം നൽകുക.'],
  jerK: ['Jersey', 'ജഴ്സി'], jerH: ['Your jersey', 'നിങ്ങളുടെ ജഴ്സി'], jerP1: ['This is what we have. Is it right?', 'ഇതാണ് ഞങ്ങളുടെ കയ്യിലുള്ള വിവരം. ശരിയാണോ?'], jerP0: ['Tell us your jersey size, name and number.', 'നിങ്ങളുടെ ജഴ്സി സൈസ്, പേര്, നമ്പർ അറിയിക്കുക.'],
  jerLocked: ['Jersey details are closed now. To change, call Ivish Kumar: +91 98466 54562.', 'ജഴ്സി വിവരങ്ങൾ ഇപ്പോൾ അടച്ചു. മാറ്റാൻ Ivish Kumar-നെ വിളിക്കുക: +91 98466 54562.'],
  looksRight: ['💾 Save & continue', '💾 സേവ് ചെയ്ത് തുടരുക'], change: ['✏️ Change', '✏️ മാറ്റണം'], size: ['Size', 'സൈസ്'], sleeve: ['Sleeve', 'സ്ലീവ്'], half: ['Half', 'ഹാഫ്'], full: ['Full', 'ഫുൾ'],
  nm: ['Name on the back', 'പിൻവശത്തെ പേര്'], nmNote: ['Capital letters, up to 12.', 'ഇംഗ്ലീഷ് വലിയ അക്ഷരം, പരമാവധി 12.'], num: ['Number (0–99)', 'നമ്പർ (0–99)'],
  takenL: ['Already taken in your team: {l}', 'ടീമിൽ ഇതിനകം എടുത്തത്: {l}'], saveJersey: ['💾 Update & save', '💾 അപ്ഡേറ്റ് ചെയ്ത് സേവ് ചെയ്യുക'], vJer: ['Choose size and sleeve, then enter name and number.', 'സൈസ്, സ്ലീവ് തിരഞ്ഞെടുത്ത് പേരും നമ്പറും നൽകുക.'],
  vTaken: ['Number {n} is already taken in your team.', '{n} എന്ന നമ്പർ ടീമിൽ ഇതിനകം എടുത്തിട്ടുണ്ട്.'],
  abK: ['About you', 'നിങ്ങളെക്കുറിച്ച്'], abH: ['Tell us about you', 'നിങ്ങളെക്കുറിച്ച് പറയൂ'], abP: ['For your player card and match-day introductions. It may appear on your card.', 'നിങ്ങളുടെ പ്ലെയർ കാർഡിനും മത്സര ദിവസത്തെ പരിചയപ്പെടുത്തലിനും. ഇത് കാർഡിൽ കാണിച്ചേക്കാം.'],
  yobL: ['Year of birth', 'ജനന വർഷം'], profL: ['Your MAIN profession', 'നിങ്ങളുടെ പ്രധാന തൊഴിൽ'], profW: ['Pick ONE: the work that takes most of your time and gives most of your income.', 'ഒന്ന് മാത്രം തിരഞ്ഞെടുക്കുക: ഏറ്റവും കൂടുതൽ സമയം എടുക്കുന്നതും പ്രധാന വരുമാനം തരുന്നതുമായ ജോലി.'],
  max3: ['You can pick up to 3.', '3 എണ്ണം വരെ തിരഞ്ഞെടുക്കാം.'],
  moL: ['Month of birth', 'ജനന മാസം'], moN: ['Tap your birth month. Commentators may wish you on your birthday.', 'ജനന മാസം തിരഞ്ഞെടുക്കുക. പിറന്നാളിന് commentators ആശംസിച്ചേക്കാം.'], vMo: ['Choose your birth month.', 'ജനന മാസം തിരഞ്ഞെടുക്കുക.'],
  subK: ['Second work', 'രണ്ടാമത്തെ ജോലി'], subH: ['Do you do any other work?', 'വേറെ ഏതെങ്കിലും ജോലിയും ചെയ്യുന്നുണ്ടോ?'], subP: ['Apart from your main work, do you also have a second job, a business or a side income? For example, an engineer who also runs a farm. Pick one, or tap “No, only one”.', 'പ്രധാന ജോലിക്ക് പുറമേ രണ്ടാമതൊരു ജോലിയോ ബിസിനസോ ഉണ്ടോ? ഉദാഹരണം: എൻജിനീയർ ആയിരിക്കെ കൃഷിയും ചെയ്യുന്നു. ഒന്ന് തിരഞ്ഞെടുക്കുക, ഇല്ലെങ്കിൽ “ഇല്ല, ഒന്നേയുള്ളൂ” തൊടുക.'], subNone: ['No, only one', 'ഇല്ല, ഒന്നേയുള്ളൂ'], vSub: ['Pick one, or tap “No, only one”.', 'ഒന്ന് തിരഞ്ഞെടുക്കുക, അല്ലെങ്കിൽ “ഇല്ല, ഒന്നേയുള്ളൂ” തൊടുക.'],
  lkK: ['Likes', 'ഇഷ്ടങ്ങൾ'], lkH: ['What do you enjoy?', 'നിങ്ങൾക്ക് എന്താണ് ഇഷ്ടം?'], lkP: ['Pick up to 3 hobbies. Commentators can chat about them during your match.', 'പരമാവധി 3 ഹോബികൾ തിരഞ്ഞെടുക്കുക. കളിക്കിടെ commentators ഇത് പറയും.'], hobL: ['Hobbies (up to 3)', 'ഹോബികൾ (3 വരെ)'], bgL: ['Blood group (optional)', 'Blood group (ഓപ്ഷണൽ)'], bgN: ['Only organisers see your blood group. It is not shown on your card.', 'Blood group organisers മാത്രമേ കാണൂ. കാർഡിൽ വരില്ല.'], bgUnk: ['Not sure', 'അറിയില്ല'],
  stK: ['Your story', 'നിങ്ങളുടെ കഥ'], stH: ['Your commentary corner', 'നിങ്ങളുടെ commentary കോർണർ'], stP: ['Three small lines the commentators can use when you bat or bowl.', 'നിങ്ങൾ ബാറ്റ് ചെയ്യുമ്പോഴോ ബൗൾ ചെയ്യുമ്പോഴോ commentators-ന് പറയാൻ മൂന്ന് ചെറിയ വരികൾ.'], houseL: ['Illam / Madom / House name', 'ഇല്ലം / മഠം / വീട്ടുപേര്'], housePh: ['e.g. Moorkkannoor Mana', 'ഉദാ: മൂർക്കന്നൂർ മന'], cricL: ['Favourite cricketer', 'ഇഷ്ടപ്പെട്ട ക്രിക്കറ്റർ'], cricPh: ['e.g. Sachin Tendulkar', 'ഉദാ: സച്ചിൻ തെണ്ടുൽക്കർ'], mantraL: ['Your life mantra', 'നിങ്ങളുടെ ജീവിതമന്ത്രം'], mantraPh: ['A line you live by', 'നിങ്ങൾ പിന്തുടരുന്ന ഒരു വരി'], mantraN: ['Keep it short and positive. It may appear on your card and in commentary.', 'ചെറുതും positive ആയും എഴുതുക. കാർഡിലും commentary-യിലും വന്നേക്കാം.'],
  subL: ['Anything else you do? (optional)', 'വേറെ ഏതെങ്കിലും ജോലി ഉണ്ടോ? (ഓപ്ഷണൽ)'], subN: ['A second job or business, if any.', 'രണ്ടാമതൊരു ജോലിയോ ബിസിനസോ ഉണ്ടെങ്കിൽ.'], profOtherPh: ['Type your work', 'നിങ്ങളുടെ ജോലി എഴുതുക'],
  vYob: ['Choose your year of birth.', 'ജനന വർഷം തിരഞ്ഞെടുക്കുക.'], vProf: ['Choose your main profession.', 'പ്രധാന തൊഴിൽ തിരഞ്ഞെടുക്കുക.'], vProfO: ['Type your work.', 'നിങ്ങളുടെ ജോലി എഴുതുക.'], ageAbout: ['about {n} years', 'ഏകദേശം {n} വയസ്സ്'], none: ['None', 'ഇല്ല'],
  gmK: ['Your game', 'നിങ്ങളുടെ കളി'], gmH: ['How do you play?', 'നിങ്ങൾ എങ്ങനെ കളിക്കുന്നു?'], gmP: ['Helps us introduce you properly. We filled in what CricHeroes shows; change it if needed.', 'നിങ്ങളെ ശരിയായി പരിചയപ്പെടുത്താൻ സഹായിക്കും. CricHeroes-ൽ കാണുന്നത് ഞങ്ങൾ ചേർത്തിട്ടുണ്ട്, വേണമെങ്കിൽ മാറ്റാം.'],
  roleL: ['Your main role in the team', 'ടീമിലെ പ്രധാന റോൾ'], batL: ['Batting', 'ബാറ്റിങ്'], bowlL: ['Bowling', 'ബൗളിങ്'], vRole: ['Choose your main role.', 'പ്രധാന റോൾ തിരഞ്ഞെടുക്കുക.'],
  sfK: ['Match day', 'മത്സര ദിവസം'], sfH: ['Safety and photos', 'സുരക്ഷയും ഫോട്ടോകളും'], sfP: ['Someone we can call in an emergency. Only the organisers can see this.', 'അടിയന്തര ഘട്ടത്തിൽ വിളിക്കാവുന്ന ഒരാൾ. സംഘാടകർക്ക് മാത്രമേ ഇത് കാണാനാകൂ.'],
  ecName: ['Contact person', 'വിളിക്കേണ്ട ആളുടെ പേര്'], ecPhone: ['Mobile number', 'മൊബൈൽ നമ്പർ'], ecSaved: ['Saved: {n} · {p}. Leave the boxes empty to keep it.', 'സേവ് ചെയ്തത്: {n} · {p}. മാറ്റേണ്ടെങ്കിൽ ബോക്സുകൾ ഒഴിച്ചിടുക.'],
  consent: ['I am happy for KNPL to use my photos and videos from the tournament, including live broadcast.', 'ടൂർണമെന്റിലെ എന്റെ ഫോട്ടോകളും വീഡിയോകളും, തത്സമയ സംപ്രേഷണം ഉൾപ്പെടെ, KNPL ഉപയോഗിക്കുന്നതിൽ എനിക്ക് സമ്മതമാണ്.'],
  finish: ['💾 Save & finish 🎉', '💾 സേവ് ചെയ്ത് പൂർത്തിയാക്കുക 🎉'], vEc: ['Enter the name and a 10-digit mobile number.', 'പേരും 10 അക്ക മൊബൈൽ നമ്പറും നൽകുക.'],
  doneH: ['Your player card is ready!', 'നിങ്ങളുടെ പ്ലെയർ കാർഡ് തയ്യാർ!'], doneP: ['Thank you! Everything is saved. Download your card and share it with your team.', 'നന്ദി! എല്ലാം സേവ് ചെയ്തു. നിങ്ങളുടെ കാർഡ് ഡൗൺലോഡ് ചെയ്ത് ടീമിനൊപ്പം പങ്കിടൂ.'],
  doneMiss: ['Almost there! A few steps are still pending, shown below.', 'ഏകദേശം കഴിഞ്ഞു! ചില ഘട്ടങ്ങൾ ബാക്കിയാണ്, താഴെ കാണാം.'],
  dlCard: ['⬇ Download card', '⬇ കാർഡ് ഡൗൺലോഡ്'], shCard: ['📤 Share', '📤 ഷെയർ'], reviewAll: ['Review or change my answers', 'ഉത്തരങ്ങൾ പരിശോധിക്കാനോ മാറ്റാനോ'], doneN: ['You can open this link again any time to change something.', 'എന്തെങ്കിലും മാറ്റണമെങ്കിൽ ഈ ലിങ്ക് ഏത് സമയത്തും വീണ്ടും തുറക്കാം.'],
  todo: ['to do', 'ബാക്കി'], done: ['Done', 'ആയി'], saving: ['Saving…', 'സേവ് ചെയ്യുന്നു…'], saved: ['Saved ✓', 'സേവ് ചെയ്തു ✓'], retry: ['Not saved · tap to retry', 'സേവ് ആയില്ല · വീണ്ടും ശ്രമിക്കാൻ ടാപ്പ് ചെയ്യുക'],
  nsH: ['⚠️ Your card is NOT complete yet', '⚠️ നിങ്ങളുടെ കാർഡ് ഇനിയും പൂർത്തിയായിട്ടില്ല'], nsP: ['A page marked "to do" below did not reach us. Tap the button, or open that page and Save again.', 'താഴെ "ബാക്കി" എന്ന് കാണിക്കുന്ന പേജ് സേവ് ആയിട്ടില്ല. ബട്ടൺ അമർത്തുക, അല്ലെങ്കിൽ ആ പേജ് തുറന്ന് വീണ്ടും Save ചെയ്യുക.'],
  nsWait: ['Saving your last page… please wait', 'അവസാന പേജ് സേവ് ചെയ്യുന്നു… ഒരു നിമിഷം'], nsRetry: ['Try saving again', 'വീണ്ടും സേവ് ചെയ്യുക'], nsFix: ['Finish that page', 'ആ പേജ് പൂർത്തിയാക്കുക'],
  loadErr: ['Could not load. Tap to try again.', 'ലോഡ് ചെയ്യാനായില്ല. വീണ്ടും ശ്രമിക്കാൻ ടാപ്പ് ചെയ്യുക.'], cardSaved: ['Card downloaded', 'കാർഡ് ഡൗൺലോഡ് ആയി'],
  foot: ['KNPL-7 · Kerala Namboodiris Premier League · Questions? Ask your team owner or Team KNPL.', 'KNPL-7 · Kerala Namboodiris Premier League · സംശയങ്ങൾക്ക് ടീം ഉടമയെയോ Team KNPL-നെയോ ബന്ധപ്പെടുക.']
};

/* ---------- state + helpers ---------- */
const S = {players: [], team: '', me: null, d: null, l4: '', cur: '', info: null, chips: new Set(), draft: {}};
const L = () => LANG === 'ml' ? 1 : 0;
const lab = a => a[L() + (a.length === 4 ? 2 : 1)];        // [key, emoji, en, ml] or [key, en, ml]
const tn = t => title(t);
const vib = n => { try { navigator.vibrate && navigator.vibrate(n || 10); } catch (_) {} };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const lum = h => { const c = [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4)); return .2126 * c[0] + .7152 * c[1] + .0722 * c[2]; };
const on = (e, ev, f) => e.addEventListener(ev, f);
const q = (s, r) => (r || document).querySelector(s);
const qa = (s, r) => Array.from((r || document).querySelectorAll(s));
function stepKeys() { return ['photo', 'ch', 'jersey', 'about', 'sub'].concat(CFG.game ? ['game'] : [], ['likes', 'story'], CFG.safety ? ['safety'] : []); }
const REQUIRED = ['photo', 'ch', 'jersey', 'about'];
function toast(msg, ms) { const e = $('toast'); e.textContent = msg; e.hidden = false; e.style.animation = 'none'; void e.offsetWidth; e.style.animation = ''; clearTimeout(toast.t); toast.t = setTimeout(() => e.hidden = true, ms || 2200); }
async function papi(fn, args) {
  if (DEMO) return window.demoApi(fn, args || {});
  let r; try { r = await fetch(window.PROFILE_API_URL, {method: 'POST', body: JSON.stringify({fn, args: args || {}}), redirect: 'follow'}); }
  catch (_) { const e = new Error('Could not reach the server. Check your internet connection and try again.\nസെർവറുമായി ബന്ധിപ്പിക്കാനായില്ല. ഇന്റർനെറ്റ് പരിശോധിച്ച് വീണ്ടും ശ്രമിക്കുക.'); e.net = true; throw e; }
  const j = await r.json(); if (!j.ok) throw new Error(j.error || 'Request failed.'); return j.result;
}
function teamColours(name) {
  const k = S.info && Object.keys(S.info).find(x => slug(x) === slug(name)); const line = k ? (S.info[k].line || '') : '';
  let c = (line.match(/#[0-9A-Fa-f]{6}/g) || ['#1C2B5A', '#D8BD8C']).map(x => x.toUpperCase());
  const sorted = c.slice().sort((a, b) => lum(a) - lum(b));
  return {all: c, dark: sorted[0], light: sorted[sorted.length - 1], body: c[0], trim: c[1] || c[0]};
}
function applyTeamColours(name) { const k = teamColours(name); document.documentElement.style.setProperty('--c1', lum(k.dark) < .5 ? k.dark : '#1C2B5A'); document.documentElement.style.setProperty('--c2', k.light); }
const logoOf = name => '../../draft/logos/' + slug(tn(name)) + '.png';
function setLogo(img, name) { img.onerror = () => { img.onerror = null; img.src = '../a/knpl.png'; }; img.src = logoOf(name); }

/* ---------- screens ---------- */
const GATE = ['team', 'name', 'pin'];
function show(key) {
  S.cur = key; qa('.scr').forEach(s => s.hidden = s.dataset.s !== key);
  const gate = GATE.includes(key), done = key === 'done';
  document.body.classList.toggle('s-gate', gate); document.body.classList.toggle('s-step', !gate && !done); document.body.classList.toggle('s-done', done);
  $('cardcol').hidden = gate; $('rail').hidden = gate || done;
  if (!gate) { paintCard(); paintRail(); }
  const sc = $('sc-' + key); if (sc) { sc.style.animation = 'none'; void sc.offsetWidth; sc.style.animation = ''; }
  if (!gate) { const nos = stepKeys(); const n = nos.indexOf(key) + 1; if (n > 0) { const no = q('.chap .no', sc); if (no) no.textContent = n; } }
  if (sc) sc.scrollTop = 0; window.scrollTo(0, 0);
  paint(key);
}
function paint(key) {
  ({team: paintTeams, name: paintNames, pin: paintPin, photo: paintPhoto, ch: paintCh, jersey: paintJersey, about: paintAbout, sub: paintSub, game: paintGame, likes: paintLikes, story: paintStory, safety: paintSafety, done: paintDone})[key || S.cur]?.();
}
function missingReq() { return S.d ? stepKeys().find(k => !S.d.done[k]) : ''; }
function maxStep() { const ks = stepKeys(), i = ks.findIndex(k => !S.d.done[k]); return i < 0 ? ks.length - 1 : i; }
function go(key) { vib(8); if (key === 'done' && pend) { pill('saving'); Q.then(() => go('done'), () => go('done')); return; } if (key === 'done' && Object.keys(FAILS).length) key = Object.keys(FAILS)[0]; if (S.d && key !== 'done' && stepKeys().includes(key) && stepKeys().indexOf(key) > maxStep()) { key = stepKeys()[maxStep()]; toast(L() ? 'ആദ്യം ഈ പേജ് പൂരിപ്പിക്കൂ' : 'Please fill this page first', 3000); }
  if (key === 'done') { const m = missingReq(); if (m) { key = m; toast(L() ? 'ഈ ഘട്ടം കൂടി പൂർത്തിയാക്കൂ' : 'One more step to finish your card', 3800); } } show(key); }
function nextAfter(key) {
  const ks = stepKeys(), i = ks.indexOf(key); const rest = ks.slice(i + 1).concat(ks.slice(0, i));
  const nxt = rest.find(k => !S.d.done[k] && (REQUIRED.includes(k) || !S.d.done[k]));
  if (i < ks.length - 1 && ks[i + 1]) { const n = ks[i + 1]; return n; }
  return missingReq() || 'done';
}

/* ---------- gate: team, name, pin ---------- */
function groupTeams() { const m = {}; S.players.forEach(p => { (m[p.team] = m[p.team] || []).push(p); }); return Object.keys(m).sort().map(t => ({team: t, players: m[t], done: m[t].filter(p => p.done).length})); }
function paintTeams() {
  const g = $('tgrid'); g.replaceChildren();
  if (!S.players.length) { for (let i = 0; i < 8; i++) g.append(el('div', 'skel')); return; }
  groupTeams().forEach((x, i) => {
    const b = el('button', 'tt'); const k = teamColours(x.team); b.style.setProperty('--c1', lum(k.dark) < .5 ? k.dark : '#1C2B5A');
    const im = el('img'); im.alt = ''; setLogo(im, x.team); b.append(im, el('b', null, tn(x.team)), el('small', null, t('doneOf', {d: x.done, n: x.players.length})));
    b.onclick = () => { S.team = x.team; go('name'); }; g.append(b);
  });
}
function paintNames() {
  const list = S.team ? S.players.filter(p => p.team === S.team) : S.players; const all = !S.team;
  const th = $('teamhead'); th.replaceChildren();
  if (S.team) { const im = el('img'); im.alt = ''; setLogo(im, S.team); const d = list.filter(p => p.done).length; const w = el('div'); w.append(el('b', null, tn(S.team)), el('div', 'small mut', t('doneOf', {d, n: list.length})));
    const bar = el('div', 'bar'); const i = el('i'); i.style.width = (list.length ? d / list.length * 100 : 0) + '%'; bar.append(i); w.append(bar); th.append(im, w); }
  $('find').hidden = list.length <= 16; $('allp').hidden = all; const f = $('find').value.trim().toLowerCase(); const box = $('plist'); box.replaceChildren();
  const saved = (() => { try { return JSON.parse(localStorage.getItem('knpl_pf_me') || 'null'); } catch (_) { return null; } })();
  if (saved && !f) { const me = S.players.find(p => p.id === saved.id && (!S.team || p.team === S.team)); if (me) { const b = el('button', 'cta ok', t('itsMe', {n: me.name})); b.onclick = () => pick(me); box.append(b); } }
  list.filter(p => !f || p.name.toLowerCase().includes(f) || p.id.includes(f)).slice(0, 60).forEach((p, i) => {
    const b = el('button', 'pr'); const a = el('span', 'av', p.name.trim().charAt(0).toUpperCase());
    const n = el('span', 'nm', p.name); n.append(el('small', null, 'KNPL7-' + p.id + (all ? ' · ' + tn(p.team) : '')));
    b.append(a, n, el('span', 'st ' + (p.done ? 'done' : 'todo'), p.done ? '✓ ' + t('done') : t('todo'))); b.onclick = () => pick(p); box.append(b);
  });
}
function pick(p) { S.me = p; if (!S.team) S.team = p.team; go('pin'); }
function paintPin() { $('pinname').textContent = S.me.name; $('pinMsg').textContent = ''; const ins = qa('#pin input'); ins.forEach(i => i.value = ''); setTimeout(() => ins[0].focus(), 120); }
function pinVal() { return qa('#pin input').map(i => i.value).join(''); }
async function openMe() {
  const v = pinVal(); const m = $('pinMsg'); m.textContent = ''; if (v.length !== 4) { m.textContent = t('v4'); shake(); return; }
  const b = $('pinGo'); b.disabled = true;
  try { S.d = await papi('open', {id: S.me.id, last4: v}); S.l4 = v; try { localStorage.setItem('knpl_pf_me', JSON.stringify({id: S.me.id})); } catch (_) {}
    S.team = S.d.player.team; applyTeamColours(S.team); S.chips = new Set(); S.draft = {}; startSteps(); }
  catch (e) { m.textContent = msgOf(e); shake(); qa('#pin input').forEach(i => i.value = ''); qa('#pin input')[0].focus(); }
  finally { b.disabled = false; }
}
function shake() { const p = $('pin'); p.classList.remove('shake'); void p.offsetWidth; p.classList.add('shake'); vib([30, 40, 30]); }
function startSteps() { const first = stepKeys().find(k => !S.d.done[k]); go(first || 'done'); if (!first) setTimeout(burst, 300); }

/* ---------- card + rail ---------- */
function photoSrc() { const p = S.d && S.d.photo; return p ? (p.data || (p.id ? 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(p.id) + '&sz=w600' : '')) : ''; }
function paintCard() {
  if (!S.d) return; const d = S.d; $('pcname').textContent = d.player.name; $('pcteam').textContent = tn(d.player.team); setLogo($('pclogo'), d.player.team);
  const src = photoSrc(), im = $('pcimg'); if (src) { if (im.getAttribute('src') !== src) im.src = src; im.style.display = ''; $('pcph').hidden = true; } else { im.removeAttribute('src'); im.style.display = 'none'; $('pcph').hidden = false; }
  const j = d.jersey || {}; $('pcno').textContent = j.num !== undefined && j.num !== '' && j.num !== null ? j.num : '';
  const chips = [];
  if (d.done.ch && d.ch.chosen) chips.push(['ch', '🆔 ' + d.ch.chosen]);
  if (d.done.jersey && j.name) chips.push(['jersey', '🎽 ' + j.name + (j.num !== '' ? ' · ' + j.num : '')]);
  if (d.done.about && d.about.prof) chips.push(['prof', (PROFS.find(p => p[0] === d.about.prof) || ['', '💼'])[1] + ' ' + (d.about.prof === 'Other' && d.about.profOther ? d.about.profOther : d.about.prof)]);
  if (d.done.game && d.game.role) chips.push(['role', (ROLES.find(r => r[0] === d.game.role) || ['', '🏏'])[1] + ' ' + d.game.role]);
  const box = $('pcchips'); const keep = new Set(chips.map(c => c[0] + c[1])); qa('.pcc', box).forEach(c => { if (!keep.has(c.dataset.k)) c.remove(); });
  chips.forEach(c => { const k = c[0] + c[1]; if (!q('[data-k="' + CSS.escape(k) + '"]', box)) { const e = el('span', 'pcc', c[1]); e.dataset.k = k; box.append(e); } });
  const ks = stepKeys(), n = ks.filter(k => d.done[k]).length; $('mfill').style.width = (n / ks.length * 100) + '%'; $('mtxt').textContent = Math.round(n / ks.length * 100) + '%';
}
function paintRail() {
  const r = $('rail'); r.replaceChildren(); const ks = stepKeys();
  ks.forEach((k, i) => { const m = STEP_META[k]; const lock = i > maxStep(), b = el('button', (S.d.done[k] ? 'done ' : '') + (k === S.cur ? 'cur' : '') + (lock ? ' lock' : '')); b.append(el('span', null, S.d.done[k] && k !== S.cur ? '✓' : m[0]), el('span', 'l', m[1 + L()])); b.onclick = () => go(k); r.append(b); });
}

/* ---------- saving queue ---------- */
let Q = Promise.resolve(), pend = 0, FAILED = null; const FAILS = {};
function pill(kind) { const p = $('savepill'); if (!kind) { p.hidden = true; return; } p.hidden = false; p.className = 'savepill ' + (kind === 'ok' ? 'ok' : kind === 'bad' ? 'bad' : ''); p.textContent = t(kind === 'ok' ? 'saved' : kind === 'bad' ? 'retry' : 'saving'); if (kind === 'ok') { clearTimeout(pill.t); pill.t = setTimeout(() => { if (!pend) p.hidden = true; }, 1600); } }
function save(step, data) {
  S.d.done[step] = true; pend++; pill('saving'); paintCard();
  delete FAILS[step];
  Q = Q.then(() => attempt(step, data, 0)).then(() => { pend--; if (!Object.keys(FAILS).length) FAILED = null; if (!pend) { pill(Object.keys(FAILS).length ? 'bad' : 'ok'); if (S.cur === 'done') paintDone(); } }, e => { pend--; if (e.fatal) { S.d.done[step] = false; pill(); toast(msgOf(e), 4200); showErr(step, msgOf(e)); go(step); } else { notSaved(step, data); } });
}
async function attempt(step, data, n) {
  try { const r = await papi('save', {id: S.me.id, last4: S.l4, step, data}); if (r && r.jersey) S.d.jersey = Object.assign(S.d.jersey || {}, r.jersey); return r; }
  catch (e) { if (e.net && n < 2) { await sleep(1300 * (n + 1)); return attempt(step, data, n + 1); } if (!e.net) e.fatal = true; throw e; }
}
/* A page that could not be saved (weak network) is NOT counted as done: the card stays incomplete, the page says so, and it retries by itself. */
function notSaved(step, data) {
  FAILS[step] = data; FAILED = {step, data}; S.d.done[step] = false; pill('bad'); paintCard();
  const m = STEP_META[step] || ['', step, step];
  toast((L() ? '“' + m[2] + '” സേവ് ആയില്ല (network). വീണ്ടും ശ്രമിക്കുന്നു…' : '“' + m[1] + '” was not saved (network). Trying again…'), 5200);
  if (S.cur === 'done') paintDone();
}
function retryAll() { const ks = Object.keys(FAILS); if (!ks.length || pend) return; ks.forEach(k => { const d = FAILS[k]; save(k, d); }); }
on($('savepill'), 'click', retryAll);
addEventListener('online', () => setTimeout(retryAll, 800));
setInterval(() => { if (Object.keys(FAILS).length && navigator.onLine !== false) retryAll(); }, 20000);
addEventListener('beforeunload', e => { if (pend || Object.keys(FAILS).length) { e.preventDefault(); e.returnValue = ''; } });
const ERRBOX = {photo: 'phMsg', ch: 'chMsg', jersey: 'jMsg', about: 'abMsg', sub: 'subMsg', game: 'gmMsg', likes: 'lkMsg', story: 'stMsg', safety: 'sfMsg'};
function showErr(step, m) { const b = $(ERRBOX[step]); if (b) { b.textContent = m; b.className = 'msg err'; } }
function clearErrs() { Object.values(ERRBOX).forEach(i => $(i).textContent = ''); }
function advance(from) { clearErrs(); vib(14); const n = nextAfter(from); go(n); if (n === 'done') Q.then(() => { if (S.cur === 'done' && !missingReq() && !Object.keys(FAILS).length) setTimeout(burst, 250); }, () => {}); }

/* ---------- 1 photo ---------- */
function paintPhoto() {
  const src = photoSrc(), im = $('phImg'); if (src) { im.src = src; im.style.display = ''; $('phPh').hidden = true; } else { im.removeAttribute('src'); im.style.display = 'none'; $('phPh').hidden = false; }
  $('phYes').hidden = !src; q('label[for=phFile]').textContent = t(src ? 'photoChange' : 'photoAdd'); $('cropbox').hidden = true; $('sc-photo').classList.remove('cropping'); q('.lead', $('sc-photo')).textContent = t(src ? 'photoP' : 'noPhoto');
}
const CR = {img: null, z: 1, ox: 0, oy: 0, base: 1};
function cropDraw() { const c = $('cropc'), g = c.getContext('2d'), W = c.width; g.fillStyle = '#000'; g.fillRect(0, 0, W, W); if (!CR.img) return; const s = CR.base * CR.z; g.drawImage(CR.img, CR.ox + (W - CR.img.width * s) / 2, CR.oy + (W - CR.img.height * s) / 2, CR.img.width * s, CR.img.height * s); }
function cropClamp() { const W = 320, s = CR.base * CR.z, mx = Math.max(0, (CR.img.width * s - W) / 2), my = Math.max(0, (CR.img.height * s - W) / 2); CR.ox = Math.max(-mx, Math.min(mx, CR.ox)); CR.oy = Math.max(-my, Math.min(my, CR.oy)); }
function openCrop(file) {
  const m = $('phMsg'); m.textContent = ''; const u = URL.createObjectURL(file), i = new Image();
  i.onload = () => { CR.img = i; CR.base = 320 / Math.min(i.width, i.height); CR.z = 1; CR.ox = CR.oy = 0; $('zoom').value = 100; $('cropbox').hidden = false; $('sc-photo').classList.add('cropping'); cropDraw(); };
  i.onerror = () => { m.textContent = t('badImg'); }; i.src = u;
}
(function () {
  const c = $('cropc'); let drag = null;
  on(c, 'pointerdown', e => { drag = {x: e.clientX, y: e.clientY, ox: CR.ox, oy: CR.oy}; c.setPointerCapture(e.pointerId); });
  on(c, 'pointermove', e => { if (!drag || !CR.img) return; const k = 320 / c.getBoundingClientRect().width; CR.ox = drag.ox + (e.clientX - drag.x) * k; CR.oy = drag.oy + (e.clientY - drag.y) * k; cropClamp(); cropDraw(); });
  on(c, 'pointerup', () => drag = null); on(c, 'pointercancel', () => drag = null);
  on($('zoom'), 'input', () => { CR.z = $('zoom').value / 100; if (CR.img) { cropClamp(); cropDraw(); } });
  on($('phFile'), 'change', e => { const f = e.target.files[0]; e.target.value = ''; if (f) openCrop(f); });
  on($('cropNo'), 'click', () => { $('cropbox').hidden = true; $('sc-photo').classList.remove('cropping'); });
  on($('cropUse'), 'click', () => {
    const OUT = 600; /* small on purpose: 600x600 JPEG is about 40-90 KB, enough for the card and the broadcast */ const o = document.createElement('canvas'); o.width = o.height = OUT; const g = o.getContext('2d'), k = OUT / 320, s = CR.base * CR.z * k; g.fillStyle = '#fff'; g.fillRect(0, 0, OUT, OUT); g.imageSmoothingQuality = 'high';
    g.drawImage(CR.img, CR.ox * k + (OUT - CR.img.width * s) / 2, CR.oy * k + (OUT - CR.img.height * s) / 2, CR.img.width * s, CR.img.height * s);
    let url = o.toDataURL('image/jpeg', .78); if (url.length > 130000) url = o.toDataURL('image/jpeg', .6); S.d.photo = {data: url, id: S.d.photo && S.d.photo.id || ''}; $('cropbox').hidden = true; $('sc-photo').classList.remove('cropping'); save('photo', {action: 'new', data: url.split(',')[1]}); advance('photo');
  });
  on($('phYes'), 'click', () => { save('photo', {action: 'keep'}); advance('photo'); });
})();

/* ---------- 2 CricHeroes ---------- */
function paintCh() {
  const ids = S.d.ch.ids || [], sel = S.draft.ch !== undefined ? S.draft.ch : (S.d.ch.chosen || (ids.length === 1 ? ids[0] : '')); S.draft.ch = sel;
  $('chP').textContent = !ids.length ? t('chP0') : ids.length === 1 ? t('chP1') : t('chPn', {n: ids.length});
  const box = $('chlist'); box.replaceChildren();
  ids.forEach(id => { const b = el('button', 'cho' + (sel === id ? ' on' : '')); b.type = 'button'; const w = el('span'); w.append(el('b', null, id), el('small', null, t('chFound'))); b.append(el('span', 'rd'), w); b.onclick = () => { S.draft.ch = id; paintCh(); vib(8); }; box.append(b); });
  const isOther = sel === '__other' || !ids.length; if (ids.length) { const b = el('button', 'cho' + (isOther ? ' on' : '')); b.type = 'button'; b.append(el('span', 'rd'), el('b', null, t('chOtherOpt'))); b.onclick = () => { S.draft.ch = '__other'; paintCh(); setTimeout(() => $('chOther').focus(), 50); }; box.append(b); }
  $('chOtherBox').hidden = !isOther; if (!$('chOther').value && S.d.ch.chosen && !ids.includes(S.d.ch.chosen)) $('chOther').value = S.d.ch.chosen;
}
on($('chOther'), 'input', e => { e.target.value = e.target.value.replace(/\D/g, ''); });
on($('chGo'), 'click', () => {
  const m = $('chMsg'); m.textContent = ''; const sel = S.draft.ch; let id = sel, src = 'found';
  if (!sel && !($('chOtherBox').hidden === false)) { m.textContent = t('vCh'); return; }
  if (sel === '__other' || !(S.d.ch.ids || []).length) { id = $('chOther').value.trim(); src = 'entered'; if (!/^\d{4,10}$/.test(id)) { m.textContent = id ? t('vChNum') : t('vCh'); return; } }
  S.d.ch.chosen = id; S.draft.ch = id; save('ch', {id, source: src}); advance('ch');
});

/* ---------- 3 jersey ---------- */
function jerseySvg(j) {
  const k = teamColours(S.team), body = k.body, trim = k.trim, tx = lum(body) > .45 ? '#111' : '#fff', nm = (j.name || 'NAME').toUpperCase(), num = j.num === undefined || j.num === '' || j.num === null ? '00' : String(j.num);
  const fs = nm.length > 9 ? 14 : nm.length > 7 ? 16 : nm.length > 5 ? 19 : 24, tl = Math.min(118, Math.round(nm.length * fs * .66));
  return '<svg viewBox="0 0 220 250" xmlns="http://www.w3.org/2000/svg" aria-label="Jersey back"><defs><linearGradient id="jg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".25"/></linearGradient></defs>' +
    '<path d="M72 10 L22 38 L4 98 L44 112 L44 238 L176 238 L176 112 L216 98 L198 38 L148 10 Q110 34 72 10Z" fill="' + body + '"/>' +
    '<path d="M72 10 L22 38 L4 98 L44 112 L52 62Z M148 10 L198 38 L216 98 L176 112 L168 62Z" fill="' + trim + '"/>' +
    '<path d="M72 10 Q110 34 148 10" fill="none" stroke="' + trim + '" stroke-width="9" stroke-linecap="round"/>' +
    '<path d="M72 10 L22 38 L4 98 L44 112 L44 238 L176 238 L176 112 L216 98 L198 38 L148 10 Q110 34 72 10Z" fill="url(#jg)" stroke="rgba(0,0,0,.35)" stroke-width="2"/>' +
    '<text x="110" y="86" text-anchor="middle" textLength="' + tl + '" lengthAdjust="spacingAndGlyphs" font-family="Saira Condensed,Arial Narrow,Arial" font-weight="800" font-size="' + fs + '" fill="' + tx + '">' + nm.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</text>' +
    '<text x="110" y="192" text-anchor="middle" font-family="Saira Condensed,Arial Narrow,Arial" font-weight="800" font-size="' + (num.length > 1 ? 100 : 120) + '" fill="' + tx + '">' + num + '</text></svg>';
}
function jDraft() { return S.draft.j || (S.draft.j = Object.assign({size: '', sleeve: '', name: '', num: ''}, S.d.jersey && S.d.jersey.filled ? S.d.jersey : {})); }
function paintJersey() {
  const j = S.d.jersey || {}, locked = !!j.locked, filled = !!j.filled, edit = S.draft.jEdit || (!filled && !locked);
  q('.lead', $('sc-jersey')).textContent = locked ? t('jerLocked') : filled && !edit ? t('jerP1') : t('jerP0');
  const dj = edit ? jDraft() : j; $('jsvg').innerHTML = jerseySvg(dj); $('jsvg').classList.toggle('sm', edit && !locked);
  $('jview').hidden = edit || !filled; $('jform').hidden = !edit || locked; $('jBtns').hidden = edit && !locked ? true : !filled;
  $('jEdit').hidden = locked; $('jYes').textContent = locked ? t('cont') : t('looksRight');
  if (filled) { $('vSize').textContent = j.size; $('vSleeve').textContent = j.sleeve === 'Half' ? t('half') : t('full'); $('vName').textContent = j.name; $('vNum').textContent = j.num; }
  if (edit && !locked) {
    const d = jDraft(), sz = $('jSize'); sz.replaceChildren(); (S.d.sizes || ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL']).forEach(s => { const b = el('button', 'chip' + (d.size === s ? ' on' : ''), s); b.type = 'button'; b.onclick = () => { d.size = s; vib(6); paintJersey(); }; sz.append(b); });
    const sl = $('jSleeve'); sl.replaceChildren(); [['Half', 'half'], ['Full', 'full']].forEach(([v, k]) => { const b = el('button', 'chip' + (d.sleeve === v ? ' on' : ''), t(k)); b.type = 'button'; b.onclick = () => { d.sleeve = v; vib(6); paintJersey(); }; sl.append(b); });
    $('jName').value = d.name; $('jNum').value = d.num; const tk = (j.taken || []).slice().sort((a, b) => a - b); $('jTaken').textContent = tk.length ? t('takenL', {l: tk.join(', ')}) : '';
  }
}
function jLive() { const d = jDraft(); d.name = $('jName').value.toUpperCase().replace(/[^A-Z .\-']/g, '').slice(0, 12); d.num = $('jNum').value.replace(/\D/g, '').slice(0, 2); $('jName').value = d.name; $('jNum').value = d.num; $('jsvg').innerHTML = jerseySvg(d); }
on($('jName'), 'input', jLive); on($('jNum'), 'input', jLive);
on($('jMinus'), 'click', () => { const d = jDraft(); d.num = String(Math.max(0, (Number(d.num) || 0) - 1)); $('jNum').value = d.num; jLive(); vib(5); });
on($('jPlus'), 'click', () => { const d = jDraft(); d.num = String(Math.min(99, (Number(d.num) || 0) + 1)); $('jNum').value = d.num; jLive(); vib(5); });
on($('jEdit'), 'click', () => { S.draft.jEdit = true; S.draft.j = null; paintJersey(); });
on($('jYes'), 'click', () => { const j = S.d.jersey || {}; if (j.locked) { advance('jersey'); return; } save('jersey', {confirm: true}); advance('jersey'); });
on($('jSave'), 'click', () => {
  const d = jDraft(), m = $('jMsg'); m.textContent = ''; const num = d.num === '' ? NaN : Number(d.num);
  if (!d.size || !d.sleeve || !d.name.trim() || isNaN(num)) { m.textContent = t('vJer'); return; }
  const tk = (S.d.jersey.taken || []); if (tk.map(Number).includes(num)) { m.textContent = t('vTaken', {n: num}); return; }
  S.d.jersey = Object.assign(S.d.jersey || {}, {filled: true, size: d.size, sleeve: d.sleeve, name: d.name.trim(), num}); S.draft.jEdit = false; S.draft.j = null;
  save('jersey', {size: d.size, sleeve: d.sleeve, name: d.name.trim(), num}); advance('jersey');
});

/* ---------- 4 about you: birth year -> birth month -> main profession ---------- */
function paintAbout() {
  const ab = S.d.about || {}, a = S.draft.a || (S.draft.a = {yob: ab.yob || '', month: ab.month || '', prof: ab.prof || '', profOther: ab.profOther || '', dec: '', ap: 0});
  const maxY = 2012, decs = [2010, 2000, 1990, 1980, 1970, 1960, 1950]; if (!a.dec) a.dec = a.yob ? Math.floor(a.yob / 10) * 10 : 1990;
  qa('#sc-about .ap').forEach(x => x.hidden = Number(x.dataset.ap) !== a.ap);
  $('abBack').hidden = a.ap === 0; $('abGo').textContent = t(a.ap === 2 ? 'confirm' : 'cont'); $('abMsg').textContent = '';
  const dh = $('decs'); dh.replaceChildren(); decs.forEach(d => { const b = el('button', 'chip' + (a.dec === d ? ' on' : ''), d + 's'); b.type = 'button'; b.onclick = () => { a.dec = d; vib(6); paintAbout(); }; dh.append(b); });
  const yh = $('yrs'); yh.replaceChildren(); for (let y = a.dec; y < a.dec + 10; y++) { if (y > maxY || y < 1955) continue; const b = el('button', 'chip yr' + (Number(a.yob) === y ? ' on' : ''), String(y)); b.type = 'button'; b.onclick = () => { a.yob = y; vib(8); paintAbout(); setTimeout(() => { if (a.ap === 0) { a.ap = 1; paintAbout(); } }, 260); }; yh.append(b); }
  const ys = $('yobShow'); ys.hidden = !a.yob; if (a.yob) { ys.textContent = '🎂 ' + a.yob; ys.append(el('small', null, t('ageAbout', {n: new Date().getFullYear() - a.yob}))); }
  const mh = $('months'); mh.replaceChildren(); MONTHS.forEach((m, i) => { const b = el('button', 'chip mo' + (Number(a.month) === i + 1 ? ' on' : ''), m[L()]); b.type = 'button'; b.onclick = () => { a.month = i + 1; vib(8); paintAbout(); setTimeout(() => { if (a.ap === 1 && a.month === i + 1) { a.ap = 2; paintAbout(); } }, 260); }; mh.append(b); });
  const box = $('prof'); box.replaceChildren(); PROFS.forEach(p => { const b = el('button', 'tile' + (a.prof === p[0] ? ' on' : '')); b.type = 'button'; b.append(el('span', 'e', p[1]), el('span', null, p[2 + L()])); b.onclick = () => { a.prof = p[0]; vib(10); paintAbout(); if (p[0] === 'Other') setTimeout(() => $('profOther').focus(), 60); }; box.append(b); });
  $('profOtherBox').hidden = a.prof !== 'Other'; $('profOther').value = a.profOther;
}
on($('profOther'), 'input', e => { S.draft.a.profOther = e.target.value; });
on($('abBack'), 'click', () => { const a = S.draft.a; if (a.ap > 0) { a.ap--; paintAbout(); } });
on($('abGo'), 'click', () => {
  const a = S.draft.a, m = $('abMsg'); m.textContent = '';
  if (a.ap === 0) { if (!a.yob) { m.textContent = t('vYob'); return; } a.ap = 1; paintAbout(); return; }
  if (a.ap === 1) { if (!a.month) { m.textContent = t('vMo'); return; } a.ap = 2; paintAbout(); return; }
  if (!a.prof) { m.textContent = t('vProf'); return; } if (a.prof === 'Other' && !a.profOther.trim()) { m.textContent = t('vProfO'); return; }
  S.d.about = Object.assign(S.d.about || {}, {yob: a.yob, month: a.month, prof: a.prof, profOther: a.prof === 'Other' ? a.profOther.trim() : ''});
  save('about', {yob: a.yob, month: a.month, prof: a.prof, profOther: S.d.about.profOther}); a.ap = 0; advance('about');
});

/* ---------- 5 second work (its own step, so nobody misses it) ---------- */
function paintSub() {
  const ab = S.d.about || {}, b = S.draft.sb || (S.draft.sb = {sub: ab.sub || '', subOther: ab.subOther || ''});
  const box = $('subTiles'); box.replaceChildren(); $('subMsg').textContent = '';
  PROFS.filter(p => p[0] === 'Other' || p[0] !== ab.prof).forEach(p => { const x = el('button', 'tile' + (b.sub === p[0] ? ' on' : '')); x.type = 'button'; x.append(el('span', 'e', p[1]), el('span', null, p[2 + L()])); x.onclick = () => { b.sub = p[0]; vib(10); paintSub(); if (p[0] === 'Other') setTimeout(() => $('subOther').focus(), 60); }; box.append(x); });
  $('subOtherBox').hidden = b.sub !== 'Other'; $('subOther').value = b.subOther;
}
on($('subOther'), 'input', e => { S.draft.sb.subOther = e.target.value; });
on($('subGo'), 'click', () => {
  const b = S.draft.sb, m = $('subMsg'); m.textContent = ''; if (!b.sub) { m.textContent = t('vSub'); return; } if (b.sub === 'Other' && !b.subOther.trim()) { m.textContent = t('vProfO'); return; }
  S.d.about = Object.assign(S.d.about || {}, {sub: b.sub, subOther: b.sub === 'Other' ? b.subOther.trim() : ''}); save('sub', {sub: b.sub, subOther: S.d.about.subOther}); advance('sub');
});
on($('subNone'), 'click', () => { S.draft.sb = {sub: '', subOther: ''}; S.d.about = Object.assign(S.d.about || {}, {sub: '', subOther: ''}); save('sub', {sub: ''}); advance('sub'); });

/* ---------- 5 your game ---------- */
function mapBat(s) { s = String(s || ''); return /LHB|left[- ]hand/i.test(s) ? 'Left-hand' : /RHB|right[- ]hand/i.test(s) ? 'Right-hand' : ''; }
function mapBowl(s) {
  s = String(s || '').toLowerCase().replace(/^.*\/\s*/, ''); if (!s.trim()) return ''; const left = /left/.test(s), right = /right/.test(s);
  if (/orthodox|chinaman|slow left/.test(s)) return 'Left-arm orthodox'; if (/off[- ]?(break|spin)/.test(s)) return 'Right-arm off-spin'; if (/leg[- ]?(break|spin)/.test(s)) return 'Right-arm leg-spin';
  if (/fast/.test(s) && !/medium/.test(s)) return left ? 'Left-arm fast' : 'Right-arm fast'; if (/medium/.test(s)) return left ? 'Left-arm medium' : 'Right-arm medium'; return '';
}
function paintGame() {
  const g = S.draft.g || (S.draft.g = {role: S.d.game.role || '', bat: S.d.game.bat || mapBat(S.d.game.cricheroes), bowl: S.d.game.bowl || mapBowl(S.d.game.cricheroes)});
  const rb = $('role'); rb.replaceChildren(); ROLES.forEach(r => { const b = el('button', 'tile' + (g.role === r[0] ? ' on' : '')); b.type = 'button'; b.append(el('span', 'e', r[1]), el('span', null, r[2 + L()])); b.onclick = () => { g.role = r[0]; vib(10); paintGame(); }; rb.append(b); });
  const ch = (box, list, key) => { box.replaceChildren(); list.forEach(x => { const b = el('button', 'chip' + (g[key] === x[0] ? ' on' : ''), x[1 + L()]); b.type = 'button'; b.onclick = () => { g[key] = x[0]; vib(6); paintGame(); }; box.append(b); }); };
  ch($('bat'), BATS, 'bat'); ch($('bowl'), BOWLS, 'bowl');
}
on($('gmGo'), 'click', () => { const g = S.draft.g, m = $('gmMsg'); m.textContent = ''; if (!g.role) { m.textContent = t('vRole'); return; } S.d.game = Object.assign(S.d.game || {}, {role: g.role, bat: g.bat, bowl: g.bowl}); save('game', {role: g.role, bat: g.bat, bowl: g.bowl}); advance('game'); });
$('gmSkip') && on($('gmSkip'), 'click', () => { save('game', {skipped: true}); advance('game'); });

/* ---------- 6 likes: hobbies + blood group ---------- */
function paintLikes() {
  const lk = S.d.likes || {}, b = S.draft.lk || (S.draft.lk = {hobbies: (lk.hobbies || []).slice(), blood: lk.blood || ''});
  const hh = $('hobs'); hh.replaceChildren(); HOBBIES.forEach(h => { const c = el('button', 'chip' + (b.hobbies.includes(h[0]) ? ' on' : '')); c.type = 'button'; c.append(el('span', 'e', h[1]), document.createTextNode(h[2 + L()])); c.onclick = () => { const i = b.hobbies.indexOf(h[0]); if (i >= 0) b.hobbies.splice(i, 1); else if (b.hobbies.length < 3) b.hobbies.push(h[0]); else { toast(t('max3')); return; } vib(8); paintLikes(); }; hh.append(c); });
  const bb = $('bloods'); bb.replaceChildren(); BLOODS.forEach(x => { const c = el('button', 'chip' + (b.blood === x ? ' on' : ''), x); c.type = 'button'; c.onclick = () => { b.blood = b.blood === x ? '' : x; vib(8); paintLikes(); }; bb.append(c); });
  $('lkMsg').textContent = '';
}
on($('lkGo'), 'click', () => { const b = S.draft.lk; if (!b.hobbies.length) { $('lkMsg').textContent = L() ? 'ഒരു ഹോബിയെങ്കിലും തിരഞ്ഞെടുക്കൂ' : 'Pick at least one hobby'; return; } S.d.likes = {hobbies: b.hobbies.slice(), blood: b.blood}; save('likes', {hobbies: b.hobbies, blood: b.blood}); advance('likes'); });
$('lkSkip') && on($('lkSkip'), 'click', () => { save('likes', {skipped: true}); advance('likes'); });

/* ---------- 7 your story: illam / favourite cricketer / life mantra ---------- */
function paintStory() {
  const st = S.d.story || {}, b = S.draft.st || (S.draft.st = {house: st.house || '', cricketer: st.cricketer || '', mantra: st.mantra || ''});
  $('stHouse').value = b.house; $('stCric').value = b.cricketer; $('stMantra').value = b.mantra; $('stMsg').textContent = '';
}
[['stHouse', 'house'], ['stCric', 'cricketer'], ['stMantra', 'mantra']].forEach(([id, k]) => on($(id), 'input', e => { (S.draft.st || (S.draft.st = {}))[k] = e.target.value; }));
on($('stGo'), 'click', () => { const b = {house: $('stHouse').value.trim(), cricketer: $('stCric').value.trim(), mantra: $('stMantra').value.trim()}; S.draft.st = b; if (!b.house || !b.cricketer || !b.mantra) { $('stMsg').textContent = L() ? 'ഇല്ലം / വീട്ടുപേര്, ഇഷ്ട ക്രിക്കറ്റർ, ജീവിത മന്ത്രം – മൂന്നും എഴുതൂ' : 'Please fill house name, favourite cricketer and life mantra'; return; } S.d.story = b; save('story', b); advance('story'); });
$('stSkip') && on($('stSkip'), 'click', () => { save('story', {skipped: true}); advance('story'); });

/* ---------- 6 match day ---------- */
function paintSafety() {
  const s = S.d.safety || {}; $('consent').checked = S.draft.consent !== undefined ? S.draft.consent : !!s.consent; $('ecName').value = S.draft.ecName || ''; $('ecPhone').value = S.draft.ecPhone || '';
  $('ecMasked').textContent = s.cname ? t('ecSaved', {n: s.cname, p: s.cphone}) : '';
}
on($('sfGo'), 'click', () => {
  const m = $('sfMsg'); m.textContent = ''; const n = $('ecName').value.trim(), p = $('ecPhone').value.replace(/[^\d]/g, '').replace(/^(91|0)(?=\d{10}$)/, '');
  if (!(S.d.safety && S.d.safety.cname && !n && !p) && (!n || !/^[6-9]\d{9}$/.test(p))) { m.textContent = t('vEc'); return; }
  const data = {consent: $('consent').checked}; if (n) { data.cname = n; data.cphone = p; }
  S.d.safety = Object.assign(S.d.safety || {}, {consent: data.consent}); if (n) { S.d.safety.cname = n; S.d.safety.cphone = '••••••' + p.slice(-4); }
  save('safety', data); advance('safety');
});
$('sfSkip') && on($('sfSkip'), 'click', () => { save('safety', {skipped: true}); advance('safety'); });

/* ---------- done + card image ---------- */
function paintDone() {
  const ks = stepKeys(), miss = ks.filter(k => !S.d.done[k] && REQUIRED.includes(k)), box = $('recap'); box.replaceChildren();
  q('.lead', $('sc-done')).textContent = t(miss.length ? 'doneMiss' : 'doneP');
  const bad = Object.keys(FAILS), nb = $('notSaved'); nb.hidden = !(bad.length || pend || miss.length);
  $('sc-done').classList.toggle('incomplete', !nb.hidden);
  if (!nb.hidden) { nb.querySelector('b').textContent = pend ? t('nsWait') : t('nsH'); nb.querySelector('span').textContent = pend ? '' : t('nsP'); nb.querySelector('button').hidden = !!pend || (!bad.length && !miss.length);
    nb.querySelector('button').onclick = () => { if (bad.length) retryAll(); else go(miss[0]); }; nb.querySelector('button').textContent = t(bad.length ? 'nsRetry' : 'nsFix'); }
  ks.forEach(k => { const d = S.d.done[k], m = STEP_META[k]; const r = el('div', 'rc'); r.append(el('i', null, m[0]), el('span', null, m[1 + L()])); const e = el('em', null, d ? '✓ ' + t('done') : t('todo')); if (!d) e.style.color = 'var(--yel)'; r.append(e); if (!d) { r.style.cursor = 'pointer'; r.onclick = () => go(k); } box.append(r); });
}
on($('reviewAll'), 'click', () => go('photo'));
function loadImg(src) { return new Promise(res => { if (!src) return res(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = () => res(null); i.src = src; }); }
async function drawCard() {
  await (document.fonts && document.fonts.ready); const d = S.d, k = teamColours(S.team), W = 1080, H = 1350, c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
  const c1 = lum(k.dark) < .5 ? k.dark : '#1C2B5A'; let gr = g.createLinearGradient(0, 0, W * .6, H); gr.addColorStop(0, c1); gr.addColorStop(.75, NAVY); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  gr = g.createRadialGradient(W * .5, 300, 20, W * .5, 300, 620); gr.addColorStop(0, k.light + '88'); gr.addColorStop(1, 'transparent'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const j = d.jersey || {}; if (j.num !== undefined && j.num !== '' && j.num !== null) { g.fillStyle = 'rgba(255,255,255,.09)'; g.font = '800 640px "Saira Condensed",Arial Narrow,Arial'; g.textAlign = 'right'; g.fillText(String(j.num), W - 30, 760); }
  const [logo, ph] = await Promise.all([loadImg(logoOf(S.team)), loadImg(photoSrc())]);
  if (logo) { g.save(); g.beginPath(); g.arc(120, 110, 62, 0, 7); g.clip(); g.fillStyle = '#fff'; g.fillRect(58, 48, 124, 124); g.drawImage(logo, 62, 52, 116, 116); g.restore(); }
  g.fillStyle = 'rgba(0,0,0,.4)'; g.beginPath(); g.roundRect(W - 290, 70, 230, 64, 32); g.fill(); g.fillStyle = '#fff'; g.font = '800 30px "Public Sans",Arial'; g.textAlign = 'center'; g.fillText('KNPL-7', W - 175, 112);
  const cx = W / 2, cy = 430, R = 240; const ring = g.createLinearGradient(cx - R, cy - R, cx + R, cy + R); ['#ff2d95', '#ffd400', '#7cff4d', '#00e5ff'].forEach((x, i) => ring.addColorStop(i / 3, x)); g.fillStyle = ring; g.beginPath(); g.arc(cx, cy, R + 12, 0, 7); g.fill();
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = '#1b2c55'; g.fillRect(cx - R, cy - R, 2 * R, 2 * R); if (ph) { const s = Math.max(2 * R / ph.width, 2 * R / ph.height); g.drawImage(ph, cx - ph.width * s / 2, cy - ph.height * s / 2, ph.width * s, ph.height * s); } g.restore();
  g.fillStyle = '#fff'; g.textAlign = 'center'; let fs = 104; g.font = '800 ' + fs + 'px "Saira Condensed",Arial Narrow,Arial'; const nm = d.player.name.toUpperCase(); while (g.measureText(nm).width > W - 120 && fs > 50) { fs -= 4; g.font = '800 ' + fs + 'px "Saira Condensed",Arial Narrow,Arial'; } g.fillText(nm, cx, 830);
  g.fillStyle = '#ffffffcc'; g.font = '700 36px "Public Sans",Arial'; g.fillText(tn(S.team).toUpperCase(), cx, 886);
  const chips = []; if (d.done.ch && d.ch.chosen) chips.push('🆔 CricHeroes ' + d.ch.chosen); if (d.done.jersey && j.name) chips.push('🎽 ' + j.name + (j.num !== '' ? '  #' + j.num : '')); if (d.done.about && d.about.prof) chips.push((PROFS.find(p => p[0] === d.about.prof) || ['', '💼'])[1] + ' ' + (d.about.prof === 'Other' && d.about.profOther ? d.about.profOther : d.about.prof)); if (d.done.game && d.game.role) chips.push((ROLES.find(r => r[0] === d.game.role) || ['', '🏏'])[1] + ' ' + d.game.role);
  { const st = d.story || {}, lk = d.likes || {}; if (st.house) chips.unshift('🏠 ' + st.house); if (st.cricketer) chips.push('⭐ Fan of ' + st.cricketer); if ((lk.hobbies || []).length) chips.push(lk.hobbies.map(h => (HOBBIES.find(x => x[0] === h) || ['', '', h])[2]).join(' · ')); }
  g.font = '800 34px "Public Sans",Arial,sans-serif'; { const mq = (d.story && d.story.mantra) || ''; if (mq) { g.fillStyle = '#ffd400'; g.textAlign = 'center'; let mf = 36; g.font = 'italic 700 ' + mf + 'px "Public Sans",Arial'; const txt = '“' + mq + '”'; while (g.measureText(txt).width > W - 140 && mf > 24) { mf -= 2; g.font = 'italic 700 ' + mf + 'px "Public Sans",Arial'; } g.fillText(txt, cx, 950, W - 100); } }
  { const i = chips.findIndex(c => c.startsWith('🆔')); if (i >= 0) chips.push(chips.splice(i, 1)[0]); }      // CricHeroes ID is the least interesting on a shared card
  g.font = '800 32px "Public Sans",Arial,sans-serif'; let y = 1045, x = 0; const rows = [[]]; chips.forEach(cn => { const w = g.measureText(cn).width + 56; let r = rows[rows.length - 1]; const tw = r.reduce((a, b) => a + b.w + 14, 0); if (tw + w > W - 120) { r = []; rows.push(r); } r.push({cn, w}); });
  rows.slice(0, 3).forEach(r => { let tw = r.reduce((a, b) => a + b.w + 14, -14); x = (W - tw) / 2; r.forEach(o => { g.fillStyle = 'rgba(255,255,255,.18)'; g.beginPath(); g.roundRect(x, y - 44, o.w, 70, 35); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'left'; g.fillText(o.cn, x + 28, y + 4); x += o.w + 14; }); y += 80; });
  g.fillStyle = '#ffd400'; g.fillRect(0, H - 110, W, 110); g.fillStyle = '#000'; g.fillRect(0, H - 114, W, 6); g.fillStyle = '#0b1b3a'; g.textAlign = 'center'; g.font = '800 36px "Public Sans",Arial'; g.fillText('KERALA NAMBOODIRIS PREMIER LEAGUE · SEASON 7', W / 2, H - 42);
  return new Promise(res => c.toBlob(res, 'image/png'));
}
on($('dlCard'), 'click', async () => { const b = await drawCard(), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'KNPL7-' + slug(S.d.player.name) + '-card.png'; document.body.append(a); a.click(); a.remove(); toast(t('cardSaved')); });
on($('shCard'), 'click', async () => { const b = await drawCard(), f = new File([b], 'KNPL7-card.png', {type: 'image/png'}); try { if (navigator.canShare && navigator.canShare({files: [f]})) await navigator.share({files: [f], title: 'KNPL-7 Player Card'}); else $('dlCard').click(); } catch (_) {} });

/* ---------- confetti ---------- */
function burst() {
  if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const c = $('confetti'), g = c.getContext('2d'); c.width = innerWidth; c.height = innerHeight;
  const cols = ['#ff2d95', '#ffd400', '#7cff4d', '#00e5ff', '#ff8a1f', '#fff'], P = Array.from({length: 110}, () => ({x: innerWidth / 2 + (Math.random() - .5) * 200, y: innerHeight * .35, vx: (Math.random() - .5) * 16, vy: -Math.random() * 15 - 4, s: 6 + Math.random() * 8, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[Math.random() * cols.length | 0]}));
  let f = 0; (function step() { g.clearRect(0, 0, c.width, c.height); P.forEach(p => { p.vy += .42; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; g.save(); g.translate(p.x, p.y); g.rotate(p.r); g.fillStyle = p.c; g.globalAlpha = Math.max(0, 1 - f / 150); g.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); g.restore(); }); if (++f < 150) requestAnimationFrame(step); else g.clearRect(0, 0, c.width, c.height); })(); vib([20, 40, 20, 40, 60]);
}

/* ---------- boot ---------- */
async function loadList() {
  try { const r = await papi('list', {}); S.players = r.players; try { localStorage.setItem('knpl_pf_list', JSON.stringify(r.players)); } catch (_) {} }
  catch (e) { if (!S.players.length) { const g = $('tgrid'); g.replaceChildren(); const b = el('button', 'cta ghost', t('loadErr')); b.onclick = () => { paintTeams(); loadList(); }; g.append(b); return; } }
  const tm = new URLSearchParams(location.search).get('team'); if (tm && !S.team && S.cur === 'team') { const x = groupTeams().find(g => slug(tn(g.team)) === slug(tm)); if (x) { S.team = x.team; show('name'); return; } }
  if (S.cur === 'team') paintTeams(); else if (S.cur === 'name') paintNames();
}
function bind() {
  qa('[data-go]').forEach(b => b.onclick = () => { if (b.dataset.go === 'team') S.team = ''; go(b.dataset.go); });
  on($('find'), 'input', paintNames); on($('allp'), 'click', () => { S.team = ''; go('name'); });
  const ins = qa('#pin input'); ins.forEach((i, n) => {
    on(i, 'input', () => { i.value = i.value.replace(/\D/g, '').slice(-1); if (i.value && n < 3) ins[n + 1].focus(); if (pinVal().length === 4) openMe(); });
    on(i, 'keydown', e => { if (e.key === 'Backspace' && !i.value && n) ins[n - 1].focus(); if (e.key === 'Enter') openMe(); });
    on(i, 'paste', e => { const v = (e.clipboardData.getData('text') || '').replace(/\D/g, '').slice(-4); if (v.length === 4) { e.preventDefault(); ins.forEach((x, k) => x.value = v[k]); openMe(); } });
  });
  on($('pinGo'), 'click', openMe);
  qa('.lang button').forEach(b => b.onclick = () => setLang(b.dataset.l, () => { paintCardText(); paint(); if (S.d) paintRail(); }));
}
function paintCardText() { if (S.d) paintCard(); }
(async function boot() {
  applyStatic(); $('demo').hidden = !DEMO; bind();
  try { const c = localStorage.getItem('knpl_pf_list'); if (c && !DEMO) S.players = JSON.parse(c); } catch (_) {}
  if (DEMO) await new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'demo.js?v=1'; s.onload = res; s.onerror = rej; document.head.append(s); });
  S.info = {}; show('team'); loadList();                                   // paint at once from the saved list, refresh in the background
  fetch('../a/teams.json?v=1').then(r => r.json()).then(j => { S.info = j; if (S.cur === 'team') paintTeams(); else if (S.cur === 'name') paintNames(); }).catch(() => {});
})();
