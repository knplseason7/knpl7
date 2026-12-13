/* Team Desk: "Team Group" tab – make the team WhatsApp group in 3 easy steps.
   Shows only the logged-in owner's own squad. Contacts live in grp/<id>.bin, encrypted with the team's
   Team Desk code (AES-GCM, PBKDF2 250k), so only that owner can open them. Needs desk.js (CODE, S, TX), common.js. */
(function () {
  Object.assign(window.TX, {
    tabGrp: ['Team Group', 'Team Group'],
    gpLogoH: ['Logos – HD, ready to use', 'Logos – HD, ഉപയോഗിക്കാൻ തയ്യാർ'],
    gpLogoP: ['For your group icon, banners, jerseys and sponsor posts. Tap to download.', 'Group icon, banner, jersey, sponsor post എന്നിവയ്ക്ക്. Download ചെയ്യാൻ ടാപ്പ് ചെയ്യുക.'],
    gpTeamLogo: ['Team logo', 'ടീം logo'], gpKnplLogo: ['KNPL logo', 'KNPL logo'], gpDl: ['Download', 'Download'], gpDlBoth: ['Download both', 'രണ്ടും download ചെയ്യുക'],
    gpIconTip: ['Tip: set the team logo as your WhatsApp group icon.', 'Tip: ടീം logo WhatsApp group icon ആക്കാം.'],
    gpHi: ['Namaskaram {name}! 🙏', 'നമസ്കാരം {name}! 🙏'],
    gpInsH: ['Your auction in numbers', 'നിങ്ങളുടെ auction – കണക്കുകളിൽ'],
    gpInsP: ['Squad locked. Here is what you built on 12 December – share it with your boys in the new group!', 'Squad തയ്യാർ. ഡിസംബർ 12-ന് നിങ്ങൾ ഒരുക്കിയത് ഇതാ – പുതിയ group-ൽ ടീമുമായി പങ്കിടൂ!'],
    gpPP: ['Paper Power', 'Paper Power'], gpBest: ['Strongest: {p} {v}', 'ഏറ്റവും ശക്തം: {p} {v}'],
    gpPts: ['Points used', 'ഉപയോഗിച്ച points'], gpSR: ['Squad Skill Rating', 'Squad Skill Rating'],
    gpDays: ['{pool} pool · {days}', '{pool} pool · {days}'],
    gpCheer: ['Every great season starts with one group chat. Let\'s go! 🔥', 'ഓരോ മികച്ച season-ഉം ഒരു group chat-ൽ നിന്നാണ് തുടങ്ങുന്നത്. തുടങ്ങാം! 🔥'],
    gpShareIns: ['Share these highlights in the group', 'ഈ highlights group-ൽ പങ്കിടാം'],
    gpHello: ['Build your {team} family', '{team} കുടുംബം ഒരുക്കാം'],
    gpHelloP: ['Your 14 warriors are ready. Bring them together in one WhatsApp group – it takes about 3 minutes.', 'നിങ്ങളുടെ 14 പോരാളികൾ തയ്യാർ. എല്ലാവരെയും ഒരു WhatsApp group-ൽ ഒന്നിപ്പിക്കാം – ഏകദേശം 3 മിനിറ്റ് മതി.'],
    gpPlayers: ['players', 'കളിക്കാർ'], gpInvited: ['invited', 'invite ചെയ്തു'], gpStepsDone: ['steps done', 'ഘട്ടം കഴിഞ്ഞു'],
    gpS1: ['Save contacts', 'Contacts save'], gpS2: ['Create group', 'Group ഉണ്ടാക്കുക'], gpS3: ['Invite players', 'Invite അയക്കുക'],
    gpS1H: ['Save all your players in one tap', 'ഒറ്റ ടാപ്പിൽ എല്ലാ കളിക്കാരെയും save ചെയ്യാം'],
    gpS1P: ['A contacts file downloads. Open it and tap "Import" / "Save" – all players are added to your phone, named "KNPL7 {short} …".', 'ഒരു contacts file download ആകും. അത് തുറന്ന് "Import" / "Save" ടാപ്പ് ചെയ്യുക – എല്ലാ കളിക്കാരും "KNPL7 {short} …" എന്ന പേരിൽ ഫോണിൽ save ആകും.'],
    gpSave: ['Save all {n} contacts', 'എല്ലാ {n} contacts-ഉം save ചെയ്യുക'], gpSaved: ['Saved – open the downloaded file', 'Save ചെയ്തു – download ചെയ്ത file തുറക്കുക'],
    gpCopy: ['Copy numbers', 'നമ്പറുകൾ copy'], gpCopied: ['Copied ✓', 'Copy ചെയ്തു ✓'],
    gpS2H: ['Create the group in WhatsApp', 'WhatsApp-ൽ group ഉണ്ടാക്കുക'],
    gpS2L: [['Open WhatsApp → ⋮ / New → New group', 'Add your players (search "KNPL7 {short}")', 'Name the group – copy the name below', 'Group name → Invite via link → Copy link, and paste it here'],
            ['WhatsApp തുറക്കുക → ⋮ / New → New group', 'കളിക്കാരെ ചേർക്കുക ("KNPL7 {short}" എന്ന് തിരയുക)', 'Group-ന് പേര് നൽകുക – താഴെയുള്ള പേര് copy ചെയ്യാം', 'Group name → Invite via link → Copy link, ഇവിടെ paste ചെയ്യുക']],
    gpName: ['Group name', 'Group-ന്റെ പേര്'], gpCopyName: ['Copy name', 'പേര് copy'], gpOpenWa: ['Open WhatsApp', 'WhatsApp തുറക്കുക'],
    gpLinkPh: ['Paste invite link here', 'Invite link ഇവിടെ paste ചെയ്യുക'], gpPaste: ['Paste', 'Paste'],
    gpLinkOk: ['Link added – now invite your players 👇', 'Link ചേർത്തു – ഇനി കളിക്കാരെ invite ചെയ്യാം 👇'],
    gpLinkBad: ['This should start with https://chat.whatsapp.com/', 'Link https://chat.whatsapp.com/ എന്ന് തുടങ്ങണം'],
    gpS3H: ['Invite every player', 'എല്ലാ കളിക്കാരെയും invite ചെയ്യുക'],
    gpS3P: ['Tap "Invite next" – WhatsApp opens with the message ready. Just press send and come back.', '"Invite next" ടാപ്പ് ചെയ്യുക – message തയ്യാറായി WhatsApp തുറക്കും. Send അമർത്തി തിരികെ വരിക.'],
    gpS3Wait: ['Add the group link in step 2 to unlock invites.', 'Invite അയക്കാൻ ഘട്ടം 2-ൽ group link ചേർക്കുക.'],
    gpNext: ['Invite next: {name}', 'അടുത്തത്: {name}'], gpAllDone: ['Your team family is complete! 🎉', 'നിങ്ങളുടെ ടീം കുടുംബം പൂർത്തിയായി! 🎉'],
    gpAllDoneP: ['Every player has his invite. Let the banter begin – Team Samam, Kali Kemam! 🏏', 'എല്ലാവർക്കും invite കിട്ടി. ഇനി ടീം ഒന്നിച്ച് – ടീം സമം, കളി കേമം! 🏏'],
    gpMsgSee: ['See the invite message', 'Invite message കാണുക'], gpMsgCopy: ['Copy message', 'Message copy'],
    gpSquad: ['Your squad', 'നിങ്ങളുടെ squad'], gpFind: ['Search player', 'കളിക്കാരനെ തിരയുക'],
    gpInv: ['Invite', 'Invite'], gpAgain: ['Sent ✓', 'അയച്ചു ✓'], gpUndo: ['Mark not sent', 'അയച്ചില്ലെന്ന് മാറ്റുക'],
    gpChat: ['Chat', 'Chat'], gpCall: ['Call', 'Call'], gpYou: ['You', 'നിങ്ങൾ'],
    gpTwo: ['2 numbers', '2 നമ്പർ'], gpNone: ['No number on record – ask the committee', 'നമ്പർ ഇല്ല – committee-യോട് ചോദിക്കുക'],
    gpPriv: ['These numbers are only for your team matters. Please do not share or forward them.', 'ഈ നമ്പറുകൾ ടീം കാര്യങ്ങൾക്ക് മാത്രം. ദയവായി share / forward ചെയ്യരുത്.'],
    gpLoading: ['Opening your squad…', 'നിങ്ങളുടെ squad തുറക്കുന്നു…'],
    gpNotReady: ['Squad contacts are not ready for your team yet. Please contact Krishnadas M N (9986218725).', 'നിങ്ങളുടെ ടീമിന്റെ squad contacts ഇതുവരെ തയ്യാറായിട്ടില്ല. Krishnadas M N (9986218725)-നെ ബന്ധപ്പെടുക.'],
    gpOwner: ['Owner', 'Owner'], gpDrafted: ['Drafted', 'Drafted'], gpSquadR: ['Squad', 'Squad']
  });
  const css = `
#grpbox{--gp:var(--saffron);--gn:#25d366}
.gp-hero{position:relative;overflow:hidden;border-radius:18px;padding:22px 20px;color:#fff;background:radial-gradient(420px 220px at 100% 0,#e07a1f99,transparent 70%),linear-gradient(135deg,#0b1a38,#1b2d5c);margin-bottom:14px}
.gp-hero:after{content:'';position:absolute;right:-30px;bottom:-40px;width:180px;height:180px;border-radius:50%;background:radial-gradient(circle,#25d36633,transparent 70%)}
.gp-top{display:flex;gap:14px;align-items:center;position:relative;z-index:1}
.gp-logo{width:64px;height:64px;border-radius:50%;background:#fff center/88% no-repeat;flex:none;box-shadow:0 0 0 3px #e07a1f,0 6px 18px #0006}
.gp-hero h2{margin:0;font-size:22px;line-height:1.15;color:#fff}.gp-hero p{margin:6px 0 0;opacity:.85;font-size:14px}
.gp-stats{display:flex;gap:8px;margin-top:16px;position:relative;z-index:1;flex-wrap:wrap}
.gp-stat{flex:1 1 90px;background:#ffffff14;border:1px solid #ffffff26;border-radius:12px;padding:8px 10px;text-align:center}
.gp-stat b{display:block;font-size:22px;line-height:1.1}.gp-stat span{font-size:11.5px;opacity:.8;letter-spacing:.04em;text-transform:uppercase}
.gp-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:0 0 14px}
.gp-st{border:1.5px solid var(--line);background:var(--surface);border-radius:12px;padding:8px 6px;text-align:center;cursor:pointer;font:700 12.5px var(--body);color:var(--muted);display:flex;flex-direction:column;align-items:center;gap:3px}
.gp-st i{font-style:normal;width:26px;height:26px;border-radius:50%;display:grid;place-items:center;background:var(--bg);color:var(--ink);font-size:13px}
.gp-st.on{border-color:var(--gp);color:var(--ink)}.gp-st.on i{background:var(--gp);color:#fff}
.gp-st.done i{background:var(--gn);color:#fff}
.gp-card{background:var(--surface);border:1.5px solid var(--line);border-radius:16px;padding:18px;margin-bottom:14px;transition:border-color .2s,box-shadow .2s;scroll-margin-top:70px}
.gp-card.cur{border-color:var(--gp);box-shadow:0 6px 24px #e07a1f22}
.gp-card.ok{border-color:#25d36688}
.gp-ch{display:flex;align-items:center;gap:10px;margin-bottom:6px}.gp-ch h3{margin:0;font-size:17px}
.gp-n{width:30px;height:30px;border-radius:50%;display:grid;place-items:center;font-weight:800;background:var(--gp);color:#fff;flex:none}.gp-card.ok .gp-n{background:var(--gn)}
.gp-p{color:var(--muted);font-size:14px;margin:0 0 12px}
.gp-big{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;box-sizing:border-box;border:0;border-radius:14px;padding:15px 16px;font:800 16px var(--body);color:#fff;background:linear-gradient(135deg,#e07a1f,#f0a04b);cursor:pointer;box-shadow:0 6px 18px #e07a1f44;text-decoration:none;text-align:center}
.gp-big.wa{background:linear-gradient(135deg,#128c7e,#25d366);box-shadow:0 6px 18px #25d36644}
.gp-big.done{background:var(--ok-soft);color:var(--ok);box-shadow:none}
.gp-big:active{transform:scale(.98)}
.gp-row{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}.gp-row>*{flex:1 1 140px}
.gp-sm{border:1.5px solid var(--line);background:var(--bg);color:var(--ink);border-radius:12px;padding:10px 12px;font:700 14px var(--body);cursor:pointer;text-align:center;text-decoration:none}
.gp-ol{list-style:none;margin:0 0 12px;padding:0;display:grid;gap:6px;counter-reset:g}
.gp-ol li{counter-increment:g;display:flex;gap:10px;align-items:flex-start;background:var(--bg);border-radius:10px;padding:9px 12px;font-size:14px}
.gp-ol li:before{content:counter(g);flex:none;width:22px;height:22px;border-radius:50%;background:var(--surface);border:1.5px solid var(--line);display:grid;place-items:center;font-weight:800;font-size:12px}
.gp-name{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:var(--bg);border:1.5px dashed var(--line);border-radius:12px;padding:8px 8px 8px 12px;margin-bottom:12px}
.gp-name b{flex:1;font-size:15px}.gp-name button{flex:none}
.gp-link{display:flex;gap:8px}.gp-link input{flex:1;min-width:0}
.gp-hint{font-weight:700;font-size:13.5px;margin-top:8px;min-height:20px}.gp-hint.ok{color:var(--ok)}.gp-hint.err{color:var(--red)}
.gp-prog{display:flex;align-items:center;gap:14px;margin-bottom:12px}
.gp-ring{--v:0;width:70px;height:70px;border-radius:50%;flex:none;background:conic-gradient(var(--gn) calc(var(--v)*1%),var(--line) 0);display:grid;place-items:center}
.gp-ring b{width:56px;height:56px;border-radius:50%;background:var(--surface);display:grid;place-items:center;font-size:16px}
.gp-done{text-align:center;padding:10px 0 4px}.gp-done b{display:block;font-size:20px;margin-bottom:4px}
.gp-find{display:block;width:100%;box-sizing:border-box;margin:4px 0 10px;font:600 15px var(--body);color:var(--ink);background:var(--bg);border:2px solid var(--line);border-radius:10px;padding:10px 12px}
.gp-card.shut>:not(.gp-ch){display:none}.gp-card.shut .gp-ch{margin:0;cursor:pointer}.gp-card.shut .gp-ch:after{content:'›';margin-left:auto;font-size:22px;color:var(--muted)}
.gp-grid{display:grid;gap:10px}@media(min-width:760px){.gp-grid{grid-template-columns:1fr 1fr}}
.gp-pl{display:flex;gap:12px;align-items:center;border:1.5px solid var(--line);border-radius:14px;padding:10px 12px;background:var(--bg)}
.gp-pl.sent{border-color:#25d36677;background:linear-gradient(90deg,#25d36612,transparent)}
.gp-av{width:46px;height:46px;border-radius:50%;flex:none;display:grid;place-items:center;font-weight:800;color:#fff;font-size:16px;position:relative}
.gp-av em{position:absolute;right:-4px;bottom:-4px;font-style:normal;font-size:12px;background:var(--surface);border-radius:50%;width:22px;height:22px;display:grid;place-items:center;box-shadow:0 1px 4px #0003}
.gp-who{flex:1;min-width:0}.gp-who b{display:block;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gp-who small{display:block;color:var(--muted);font-size:12.5px}.gp-who .num{color:var(--ink);font-weight:700;font-size:13px;margin-top:2px}
.gp-acts{display:flex;gap:6px;flex:none}
.gp-ic{width:40px;height:40px;border-radius:12px;display:grid;place-items:center;border:1.5px solid var(--line);background:var(--surface);font-size:17px;text-decoration:none;cursor:pointer}
.gp-inv{height:40px;border-radius:12px;padding:0 12px;display:flex;align-items:center;gap:6px;font:800 13.5px var(--body);color:#fff;background:#25d366;text-decoration:none;border:0;cursor:pointer;white-space:nowrap}
.gp-inv.sent{background:var(--ok-soft);color:var(--ok)}.gp-inv.off{background:var(--line);color:var(--muted);pointer-events:none}
.gp-priv{display:flex;gap:10px;align-items:flex-start;font-size:13px;color:var(--muted);background:var(--bg);border-radius:12px;padding:10px 12px;margin-top:12px}
.gp-msg summary{cursor:pointer;font-weight:700;font-size:14px;color:var(--muted);margin-top:12px}
.gp-msg pre{white-space:pre-wrap;font:600 14px var(--body);background:var(--bg);border-radius:12px;padding:12px;margin:8px 0}
.gp-toast{position:fixed;left:50%;bottom:22px;transform:translate(-50%,30px);opacity:0;background:#0b1a38;color:#fff;padding:11px 18px;border-radius:30px;font-weight:700;font-size:14px;z-index:50;transition:.25s;box-shadow:0 8px 24px #0005;max-width:90vw;text-align:center}
.gp-toast.in{transform:translate(-50%,0);opacity:1}
.gp-cf{position:fixed;inset:0;pointer-events:none;z-index:60;overflow:hidden}
.gp-cf i{position:absolute;top:-12px;width:9px;height:14px;border-radius:2px;animation:gpf 2.6s ease-in forwards}
@keyframes gpf{to{transform:translate(var(--x),105vh) rotate(720deg);opacity:.9}}
@media(max-width:600px){.gp-hero h2{font-size:20px}.gp-card{padding:15px}.gp-pl{flex-wrap:wrap;row-gap:8px}.gp-acts{width:100%;padding-left:58px;box-sizing:border-box}.gp-acts .gp-inv{flex:1;justify-content:center}}
`;
  const css2 = `.gp-lg{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:4px}
.gp-lt{border:1.5px solid var(--line);border-radius:14px;background:var(--bg);padding:12px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:8px}
.gp-lt .im{width:100%;aspect-ratio:1;border-radius:12px;background:#fff center/contain no-repeat;box-shadow:inset 0 0 0 1px #0000000f}
.gp-lt b{font-size:14px}.gp-lt small{color:var(--muted);font-size:12px}
.gp-lt a{width:100%;box-sizing:border-box;margin-top:auto}
.gp-hi{position:relative;z-index:1;font:800 13px var(--body);letter-spacing:.08em;text-transform:uppercase;color:#f2b36b;margin-bottom:10px}
.gp-ins{background:linear-gradient(160deg,var(--saffron-soft),var(--surface) 55%);border:1.5px solid var(--line);border-radius:16px;padding:18px;margin-bottom:14px}
.gp-ins h3{margin:0 0 4px;font-size:17px}.gp-ins>p{margin:0 0 12px;color:var(--muted);font-size:14px}
.gp-kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:10px}
.gp-kpi div{background:var(--surface);border:1.5px solid var(--line);border-radius:12px;padding:10px 8px;text-align:center}
.gp-kpi b{display:block;font-size:22px;line-height:1.1;color:var(--saffron)}.gp-kpi span{font-size:11.5px;color:var(--muted);font-weight:700}.gp-kpi small{display:block;font-size:11.5px;color:var(--ok);font-weight:700;margin-top:2px}
.gp-picks{display:grid;grid-template-columns:1fr 1fr;gap:8px}@media(min-width:760px){.gp-picks{grid-template-columns:repeat(4,1fr)}}
.gp-pk{background:var(--surface);border:1.5px solid var(--line);border-radius:12px;padding:10px 12px}
.gp-pk i{font-style:normal;font-size:20px}.gp-pk em{display:block;font-style:normal;font:800 10.5px var(--body);letter-spacing:.1em;color:var(--saffron);margin-top:2px}.gp-pk b{display:block;font-size:14.5px;line-height:1.2;margin-top:2px}.gp-pk span{font-size:12.5px;color:var(--muted)}
.gp-days{display:flex;align-items:center;gap:8px;margin-top:10px;font-weight:700;font-size:13.5px;background:var(--surface);border:1.5px dashed var(--line);border-radius:12px;padding:9px 12px}
.gp-cheer{margin-top:10px;font-weight:800;font-size:14.5px}
`;
  const st = document.createElement('style'); st.textContent = css + css2; document.head.append(st);
  const $ = id => document.getElementById(id);
  const E = (tag, cls, txt) => el(tag, cls, txt);
  let G = null, BUSY = false, LINK = '', STEP = 1, Q = '';
  const K = s => 'knpl_grp_' + s + '_' + (G ? G.team : '');
  const lsGet = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const lsSet = (k, v) => { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} };
  const hex = b => Array.from(new Uint8Array(b)).map(x => x.toString(16).padStart(2, '0')).join('');
  const sha = async s => crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  const TT = s => String(s || '').toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
  const short = team => String(team || '').split(/\s+/).filter(w => !/^(of|the)$/i.test(w)).map(w => w[0]).join('').toUpperCase();
  const plus = n => '+' + n;
  const pretty = n => n.length === 12 && n.startsWith('91') ? '+91 ' + n.slice(2, 7) + ' ' + n.slice(7) : plus(n);
  const ini = n => TT(n).split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0]).join('');
  const hue = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
  const ROLE = {Owner: '👑', Drafted: '⭐', Squad: '🏏'};
  const invitees = () => G.players.filter(p => p.r !== 'Owner' && p.wa.length);
  const sentN = () => invitees().filter(p => lsGet(K('sent_' + p.id))).length;
  const saved = () => !!lsGet(K('saved'));
  const teamName = () => TT(G.team);
  const groupName = () => teamName() + ' · KNPL-7';

  function toast(msg) { const tt = E('div', 'gp-toast', msg); document.body.append(tt); requestAnimationFrame(() => tt.classList.add('in')); setTimeout(() => { tt.classList.remove('in'); setTimeout(() => tt.remove(), 300); }, 1900); }
  function confetti() {
    const w = E('div', 'gp-cf'), C = ['#e07a1f', '#25d366', '#f1c75b', '#3b82f6', '#ef4444', '#ffffff'];
    for (let i = 0; i < 90; i++) { const c = E('i'); c.style.left = Math.random() * 100 + '%'; c.style.background = C[i % C.length]; c.style.setProperty('--x', (Math.random() * 160 - 80) + 'px'); c.style.animationDelay = Math.random() * .6 + 's'; c.style.animationDuration = 2 + Math.random() * 1.4 + 's'; w.append(c); }
    document.body.append(w); setTimeout(() => w.remove(), 4200);
  }
  async function copy(s, b, lab) { try { await navigator.clipboard.writeText(s); } catch (e) {} if (b) { b.textContent = t('gpCopied'); setTimeout(() => b.textContent = lab, 1500); } }

  async function load() {
    const norm = String(CODE || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    const fid = hex(await sha('KNPL7GRP|' + norm)).slice(0, 24);
    const salt = new Uint8Array(await sha('KNPL7GRP-SALT|' + fid)).slice(0, 16);
    const r = await fetch('grp/' + fid + '.bin?v=1', {cache: 'no-cache'});
    if (!r.ok) throw new Error('nf');
    const buf = new Uint8Array(await r.arrayBuffer());
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(norm), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256'}, base, {name: 'AES-GCM', length: 256}, false, ['decrypt']);
    const pt = await crypto.subtle.decrypt({name: 'AES-GCM', iv: buf.slice(0, 12)}, key, buf.slice(12));
    return JSON.parse(new TextDecoder().decode(pt));
  }
  const msgText = name => {
    const own = (S && S.owner && S.owner.name) ? TT(S.owner.name) : '';
    const hi = name ? 'Hi ' + TT(name).split(' ')[0] + '! ' : '';
    return '🏏 *' + groupName() + '*\n👉 ' + LINK + '\n\n' + hi + 'Welcome to the team! Please join our team WhatsApp group.\nടീമിലേക്ക് സ്വാഗതം! നമ്മുടെ ടീം WhatsApp group-ൽ ചേരുക.' + (own ? '\n\n— ' + own + ', ' + t('gpOwner') : '');
  };
  function vcf() {
    const tag = 'KNPL7 ' + short(G.team);
    return G.players.filter(p => p.wa.length && p.r !== 'Owner').map(p => ['BEGIN:VCARD', 'VERSION:3.0', 'N:' + TT(p.n) + ';' + tag + ';;;', 'FN:' + tag + ' ' + TT(p.n)]
      .concat(p.wa.map(n => 'TEL;TYPE=CELL:' + plus(n)), ['ORG:' + teamName(), 'NOTE:' + p.id + ' · ' + p.r, 'END:VCARD']).join('\r\n')).join('\r\n') + '\r\n';
  }
  const curStep = () => !saved() ? 1 : !LINK ? 2 : 3;
  const allDone = () => invitees().length > 0 && sentN() === invitees().length;
  const go = n => { STEP = n; paint(); setTimeout(() => { const tg = $('gp-c' + n); if (tg) tg.scrollIntoView({behavior: 'smooth', block: 'start'}); }, 60); };

  function hero() {
    const h = E('div', 'gp-hero'), top = E('div', 'gp-top');
    const lg = E('div', 'gp-logo'); try { lg.style.backgroundImage = 'url(../draft/logos/' + slug(title(S.team)) + '.png)'; } catch (e) {}
    const tx = E('div'); tx.append(E('h2', null, t('gpHello', {team: teamName()})), E('p', null, t('gpHelloP')));
    const own = S && S.owner && S.owner.name ? TT(S.owner.name).split(' ')[0] : '';
    if (own) h.append(E('div', 'gp-hi', t('gpHi', {name: own})));
    top.append(lg, tx); h.append(top);
    const sts = E('div', 'gp-stats'), done = [saved(), !!LINK, allDone()].filter(Boolean).length;
    [[G.players.length, t('gpPlayers')], [sentN() + '/' + invitees().length, t('gpInvited')], [done + '/3', t('gpStepsDone')]].forEach(([b, s]) => { const d = E('div', 'gp-stat'); d.append(E('b', null, String(b)), E('span', null, s)); sts.append(d); });
    h.append(sts); return h;
  }
  function insights() {
    const I = G.ins; if (!I) return E('div');
    const c = E('div', 'gp-ins'); c.append(E('h3', null, '📊 ' + t('gpInsH')), E('p', null, t('gpInsP')));
    const k = E('div', 'gp-kpi');
    const kp = (b, s, sm) => { const d = E('div'); d.append(E('b', null, b), E('span', null, s)); if (sm) d.append(E('small', null, sm)); k.append(d); };
    kp(String(I.pp), '⚡ ' + t('gpPP'), t('gpBest', {p: I.best[0], v: I.best[1]}));
    kp(Number(I.pts).toLocaleString('en-IN'), t('gpPts'));
    kp(String(I.sr), t('gpSR'));
    c.append(k);
    const pk = E('div', 'gp-picks');
    I.picks.forEach(([e, l, n, v]) => { const d = E('div', 'gp-pk'); d.append(E('i', null, e), E('em', null, l), E('b', null, n), E('span', null, v)); pk.append(d); });
    c.append(pk);
    const dy = E('div', 'gp-days'); dy.append(E('span', null, '🗓️'), E('span', null, t('gpDays', {pool: I.pool[0], days: I.pool[1]}) + ' · ' + I.pool[2])); c.append(dy);
    c.append(E('div', 'gp-cheer', t('gpCheer')));
    if (LINK) {
      const txt = '🏏 *' + groupName() + '*\n⚡ Paper Power ' + I.pp + ' · ' + I.best[0] + ' ' + I.best[1] + '\n' + I.picks.map(p => p[0] + ' ' + p[1] + ': ' + p[2] + ' (' + p[3] + ')').join('\n') + '\n🗓️ ' + I.pool[0] + ' · ' + I.pool[1] + ' · ' + I.pool[2] + '\n\nTeam Samam, Kali Kemam! 🔥';
      const b = E('button', 'gp-sm', '📋 ' + t('gpShareIns')); b.type = 'button'; b.style.marginTop = '10px'; b.style.width = '100%'; b.onclick = () => copy(txt, b, '📋 ' + t('gpShareIns')); c.append(b);
    }
    return c;
  }
  function logos() {
    const sl = x => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    const c = E('div', 'gp-card'); const ch = E('div', 'gp-ch'); ch.append(E('span', 'gp-n', '🎨'), E('h3', null, t('gpLogoH'))); c.append(ch, E('p', 'gp-p', t('gpLogoP')));
    const items = [['logos-hd/' + sl(G.team) + '.png?v=1', 'KNPL7-' + teamName().replace(/\s+/g, '-') + '-Logo-HD.png', t('gpTeamLogo'), teamName()], ['logos-hd/knpl.png?v=1', 'KNPL-Logo-HD.png', t('gpKnplLogo'), 'Kerala Namboodiris Premier League']];
    const g = E('div', 'gp-lg');
    const dl = async (u, fn) => { try { const r = await fetch(u); const b = await r.blob(); const a = E('a'); a.href = URL.createObjectURL(b); a.download = fn; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500); } catch (e) { window.open(u, '_blank'); } };
    items.forEach(([u, fn, lab, sub]) => {
      const tl = E('div', 'gp-lt'), im = E('div', 'im'); im.style.backgroundImage = 'url(' + u + ')';
      const b = E('a', 'gp-sm', '⬇ ' + t('gpDl')); b.href = u; b.download = fn; b.onclick = e => { e.preventDefault(); dl(u, fn); toast('⬇ ' + fn); };
      tl.append(im, E('b', null, lab), E('small', null, sub), b); g.append(tl);
    });
    c.append(g);
    const both = E('button', 'gp-big', '⬇ ' + t('gpDlBoth')); both.type = 'button'; both.style.marginTop = '12px';
    both.onclick = async () => { for (const [u, fn] of items) { await dl(u, fn); await new Promise(r => setTimeout(r, 700)); } toast('✓ ' + t('gpDlBoth')); };
    c.append(both, E('p', 'gp-p', '💡 ' + t('gpIconTip'))); c.lastChild.style.margin = '10px 0 0';
    return c;
  }
  function stepper() {
    const w = E('div', 'gp-steps');
    [[1, t('gpS1'), saved()], [2, t('gpS2'), !!LINK], [3, t('gpS3'), allDone()]].forEach(([n, lab, ok]) => {
      const b = E('button', 'gp-st' + (n === STEP ? ' on' : '') + (ok ? ' done' : '')); b.type = 'button';
      b.append(E('i', null, ok ? '✓' : String(n)), E('span', null, lab));
      b.onclick = () => go(n);
      w.append(b);
    });
    return w;
  }
  function card(n, head, ok) {
    const c = E('div', 'gp-card' + (n === curStep() && !ok ? ' cur' : '') + (ok ? ' ok' : '') + (ok && n !== STEP ? ' shut' : '')); c.id = 'gp-c' + n;
    const ch = E('div', 'gp-ch'); ch.append(E('span', 'gp-n', ok ? '✓' : String(n)), E('h3', null, head)); c.append(ch);
    if (ok && n !== STEP) ch.onclick = () => go(n);
    return c;
  }
  function step1() {
    const c = card(1, t('gpS1H'), saved());
    c.append(E('p', 'gp-p', t('gpS1P', {short: short(G.team)})));
    const n = invitees().length;
    const b = E('button', 'gp-big' + (saved() ? ' done' : ''), (saved() ? '✓ ' + t('gpSaved') : '⬇ ' + t('gpSave', {n}))); b.type = 'button';
    b.onclick = () => {
      const bl = new Blob([vcf()], {type: 'text/vcard'}), a = E('a'); a.href = URL.createObjectURL(bl); a.download = 'KNPL7-' + short(G.team) + '-Squad.vcf';
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
      const first = !saved(); lsSet(K('saved'), '1'); toast('📇 ' + t('gpSaved')); if (first) go(2); else paint();
    };
    const r = E('div', 'gp-row'), cp = E('button', 'gp-sm', '📋 ' + t('gpCopy')); cp.type = 'button';
    cp.onclick = () => copy(invitees().map(p => TT(p.n) + ': ' + p.wa.map(plus).join(' / ')).join('\n'), cp, '📋 ' + t('gpCopy'));
    r.append(cp); c.append(b, r); return c;
  }
  function step2() {
    const c = card(2, t('gpS2H'), !!LINK);
    const ol = E('ol', 'gp-ol'); window.TX.gpS2L[LANG === 'ml' ? 1 : 0].forEach(s => ol.append(E('li', null, s.replace('{short}', short(G.team))))); c.append(ol);
    const nm = E('div', 'gp-name'); nm.append(E('small', 'muted', t('gpName') + ':'), E('b', null, groupName()));
    const cb = E('button', 'gp-sm', t('gpCopyName')); cb.type = 'button'; cb.onclick = () => copy(groupName(), cb, t('gpCopyName')); nm.append(cb); c.append(nm);
    const ow = E('a', 'gp-big wa', '💬 ' + t('gpOpenWa')); ow.href = 'https://wa.me/'; ow.target = '_blank'; ow.rel = 'noopener'; ow.style.marginBottom = '12px'; c.append(ow);
    const lk = E('div', 'gp-link'), inp = E('input'); inp.type = 'text'; inp.inputMode = 'url'; inp.placeholder = t('gpLinkPh'); inp.value = LINK; inp.autocomplete = 'off';
    const ps = E('button', 'gp-sm', '📋 ' + t('gpPaste')); ps.type = 'button'; ps.style.flex = 'none';
    const hint = E('div', 'gp-hint' + (LINK ? ' ok' : ''), LINK ? '✓ ' + t('gpLinkOk') : '');
    const set = v => {
      v = String(v || '').trim().replace(/[?#].*$/, '');
      const ok = /^https:\/\/chat\.whatsapp\.com\/[A-Za-z0-9]{10,}$/.test(v);
      if (ok && v !== LINK) { LINK = v; lsSet(K('link'), v); toast('🔗 ' + t('gpLinkOk')); go(3); return; }
      if (!v && LINK) { LINK = ''; lsSet(K('link'), ''); paint(); return; }
      hint.className = 'gp-hint' + (v && !ok ? ' err' : ''); hint.textContent = v && !ok ? t('gpLinkBad') : '';
    };
    inp.oninput = () => set(inp.value);
    ps.onclick = async () => { try { const v = await navigator.clipboard.readText(); inp.value = v; set(v); } catch (e) { inp.focus(); } };
    lk.append(inp, ps); c.append(lk, hint); return c;
  }
  function step3() {
    const all = invitees(), n = sentN(), done = allDone();
    const c = card(3, t('gpS3H'), done);
    const pr = E('div', 'gp-prog'), ring = E('div', 'gp-ring'); ring.style.setProperty('--v', all.length ? Math.round(n / all.length * 100) : 0); ring.append(E('b', null, n + '/' + all.length));
    pr.append(ring, E('p', 'gp-p', LINK ? t('gpS3P') : t('gpS3Wait'))); c.append(pr);
    if (done) { const d = E('div', 'gp-done'); d.append(E('b', null, t('gpAllDone')), E('span', 'muted', t('gpAllDoneP'))); c.append(d); }
    else if (LINK) {
      const nx = all.find(p => !lsGet(K('sent_' + p.id)));
      if (nx) { const a = E('a', 'gp-big wa', '✉ ' + t('gpNext', {name: TT(nx.n).split(' ')[0]})); a.href = 'https://wa.me/' + nx.wa[0] + '?text=' + encodeURIComponent(msgText(nx.n)); a.target = '_blank'; a.rel = 'noopener'; a.onclick = () => mark(nx.id); c.append(a); }
    }
    if (LINK) { const dt = E('details', 'gp-msg'); dt.append(E('summary', null, t('gpMsgSee')), E('pre', null, msgText(''))); const mb = E('button', 'gp-sm', t('gpMsgCopy')); mb.type = 'button'; mb.onclick = () => copy(msgText(''), mb, t('gpMsgCopy')); dt.append(mb); c.append(dt); }
    return c;
  }
  function mark(id) {
    const before = allDone(); lsSet(K('sent_' + id), '1');
    setTimeout(() => { paint(); if (!before && allDone()) { confetti(); toast('🎉 ' + t('gpAllDone')); } }, 400);
  }
  function squad() {
    const c = E('div', 'gp-card');
    const ch = E('div', 'gp-ch'); ch.append(E('span', 'gp-n', '👥'), E('h3', null, t('gpSquad') + ' · ' + G.players.length)); c.append(ch);
    const f = E('input', 'gp-find'); f.type = 'search'; f.placeholder = '🔎 ' + t('gpFind'); f.value = Q; c.append(f);
    const g = E('div', 'gp-grid'); c.append(g);
    const draw = () => {
      g.replaceChildren();
      G.players.filter(p => !Q || (p.n + ' ' + p.id).toLowerCase().includes(Q.toLowerCase())).forEach(p => {
        const me = p.r === 'Owner', sent = !!lsGet(K('sent_' + p.id));
        const it = E('div', 'gp-pl' + (sent ? ' sent' : ''));
        const av = E('div', 'gp-av', ini(p.n)); av.style.background = 'hsl(' + hue(p.n) + ' 55% 42%)'; av.append(E('em', null, ROLE[p.r] || '🏏'));
        const who = E('div', 'gp-who'); const rl = {Owner: t('gpOwner'), Drafted: t('gpDrafted'), Squad: t('gpSquadR')}[p.r] || p.r;
        who.append(E('b', null, TT(p.n) + (me ? ' (' + t('gpYou') + ')' : '')), E('small', null, p.id + ' · ' + rl + (p.wa.length > 1 ? ' · ' + t('gpTwo') : '')));
        who.append(E('small', 'num', p.wa.length ? p.wa.map(pretty).join(' / ') : t('gpNone')));
        it.append(av, who);
        if (p.wa.length && !me) {
          const acts = E('div', 'gp-acts'), n = p.wa[0];
          const ch2 = E('a', 'gp-ic', '💬'); ch2.href = 'https://wa.me/' + n; ch2.target = '_blank'; ch2.rel = 'noopener'; ch2.title = t('gpChat');
          const ca = E('a', 'gp-ic call', '📞'); ca.href = 'tel:' + plus(n); ca.title = t('gpCall');
          acts.append(ch2, ca);
          if (sent) { const s = E('button', 'gp-inv sent', t('gpAgain')); s.type = 'button'; s.title = t('gpUndo'); s.onclick = () => { if (confirm(t('gpUndo') + '?')) { lsSet(K('sent_' + p.id), ''); paint(); } }; acts.append(s); }
          else { const iv = E('a', 'gp-inv' + (LINK ? '' : ' off'), '✉ ' + t('gpInv')); if (LINK) { iv.href = 'https://wa.me/' + n + '?text=' + encodeURIComponent(msgText(p.n)); iv.target = '_blank'; iv.rel = 'noopener'; iv.onclick = () => mark(p.id); } acts.append(iv); }
          it.append(acts);
        }
        g.append(it);
      });
    };
    f.oninput = () => { Q = f.value; draw(); };
    draw();
    const pv = E('div', 'gp-priv'); pv.append(E('span', null, '🔒'), E('span', null, t('gpPriv'))); c.append(pv);
    return c;
  }
  function paint() {
    const box = $('grpbox'); if (!box) return;
    box.replaceChildren();
    if (!G) { const c = E('div', 'gp-card'); c.append(E('h3', null, t('tabGrp')), E('p', 'msg' + (BUSY ? '' : ' err'), BUSY ? '⏳ ' + t('gpLoading') : t('gpNotReady'))); box.append(c); return; }
    box.append(hero(), insights(), logos(), stepper(), step1(), step2(), step3(), squad());
  }
  try { applyStatic(); } catch (e) {}
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('.lang button')) setTimeout(() => { const pg = $('pg-grp'); if (pg && !pg.hidden) paint(); }, 0); });
  document.addEventListener('visibilitychange', () => { const pg = $('pg-grp'); if (!document.hidden && pg && !pg.hidden && G) paint(); });
  window.renderGrp = async () => {
    const nk = x => String(x || '').toUpperCase().replace(/[^A-Z]/g, '');
    if (G && S && nk(G.team).slice(0, 6) !== nk(S.team).slice(0, 6)) G = null;
    if (!G && !BUSY) {
      BUSY = true; paint();
      try { G = await load(); LINK = lsGet(K('link')); STEP = curStep(); } catch (e) { G = null; }
      BUSY = false;
    }
    paint();
  };
})();
