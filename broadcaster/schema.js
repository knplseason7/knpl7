/* KNPL-7 Broadcaster Questionnaire - question schema, scoring model (shared by the form and the committee page) */
(function (g) {
  'use strict';
  var YES = ['Yes', 'No'];
  function H(why, good, eg) { return { why: why, good: good || '', eg: eg || '' }; }
  var years = []; for (var y = 2026; y >= 2005; y--) years.push(String(y));
  var districts = ['Thiruvananthapuram','Kollam','Pathanamthitta','Alappuzha','Kottayam','Idukki','Ernakulam','Thrissur','Palakkad','Malappuram','Kozhikode','Wayanad','Kannur','Kasaragod','Outside Keralam'];
  var EQUIP = ['Main camera','Secondary cameras','Lenses (zoom range)','Tripods and heads','Gimbal / jib / pole','Vision mixer / switcher','Encoder / streaming PC','Capture cards','Replay / slow-motion system','Graphics software','Wireless video link','Intercom','Audio mixer','Commentary mics and headsets','Ambient microphones','Monitors','Bonding / uplink device and router','UPS / generator','Recording storage','Drone (if any)'];

  var sections = [
  { id: 'company', short: 'Company', title: 'About your company', intro: 'Tell us who you are and who we should speak to. This takes about two minutes.',
    fields: [
      { id: 'co_name', label: 'Registered name of your company or firm', type: 'text', required: true, placeholder: 'e.g. Wide View Stream', help: H('We use this name on the work order and all records.', 'The legal name as on your registration or GST certificate.', 'Wide View Stream Media Pvt Ltd') },
      { id: 'co_type', label: 'Type of business', type: 'select', options: ['Proprietorship','Partnership','LLP','Private Limited','Other'], required: true, help: H('The type decides who signs the work order and how tax is handled.') },
      { id: 'co_year', label: 'Year you started', type: 'select', options: years, required: true, help: H('Shows how long you have been in the business.') },
      { id: 'co_exp', label: 'Years of live sports streaming experience', type: 'select', options: ['Less than 1 year','1 to 2 years','3 to 5 years','More than 5 years'], required: true, help: H('We want to know how long you have streamed live sport, not video work in general.', 'Count only the years you streamed live matches.') },
      { id: 'co_district', label: 'Where is your office?', type: 'select', options: districts, required: true, help: H('Your distance from Angamaly affects travel, set-up time and support on match days.') },
      { id: 'co_address', label: 'Office and studio address', type: 'textarea', rows: 2, required: true, help: H('We may visit your studio or send papers here.') },
      { id: 'co_reg', label: 'GST / MSME / company registration number', type: 'text', required: true, placeholder: 'Write "None" if not registered', help: H('Needed for the tax invoice. If you are not registered, write "None" and we will discuss.', 'GST number if you have one.') },
      { id: 'co_crew', label: 'Full-time crew in your company', type: 'number', min: 0, required: true, placeholder: 'Number of people', help: H('Total regular team, not freelancers you call only for big events.') },
      { id: 'ct_name', label: 'Contact person for this proposal', type: 'text', required: true, help: H('The person we call about this form and who can answer technical and price questions.') },
      { id: 'ct_role', label: 'Designation', type: 'text', required: false, placeholder: 'e.g. Director' },
      { id: 'ct_mobile', label: 'Mobile number (WhatsApp preferred)', type: 'tel', required: true, placeholder: '10-digit mobile', help: H('We will use this for quick follow-up and for match-day coordination if you are selected.') },
      { id: 'ct_email', label: 'Email address', type: 'email', required: true, help: H('A confirmation with your reference number is sent here.') },
      { id: 'ct_web', label: 'Website or main social page (optional)', type: 'url', placeholder: 'https://', help: H('Anything that shows your work.') }
    ] },
  { id: 'reach', short: 'Reach', title: 'Reach and visibility', intro: 'KNPL-7 will be streamed on your channel, so your audience is our audience. Please give real figures from YouTube Studio and attach screenshots as proof.',
    fields: [
      { id: 'ch_url', label: 'Link to your main YouTube channel', type: 'url', required: true, placeholder: 'https://youtube.com/@yourchannel', help: H('This is where KNPL-7 will be streamed. We will look at the channel and its past live streams.', 'The channel link that opens your channel home page.') },
      { id: 'ch_subs', label: 'Subscribers on that channel', type: 'number', min: 0, required: true, unit: 'subscribers', help: H('A simple size measure of your audience.', 'The number shown on your channel page or in YouTube Studio.') },
      { id: 'ch_avg_conc', label: 'Average people watching live during a cricket match', type: 'number', min: 0, required: true, unit: 'viewers', help: H('This is the most useful reach figure: how many people are watching at the same time during a typical cricket live stream.', 'YouTube Studio, Analytics, Live, "Average concurrent viewers" for your cricket streams.', '350') },
      { id: 'ch_peak', label: 'Highest number watching at one time (best match)', type: 'number', min: 0, required: false, unit: 'viewers', help: H('Shows how big your audience can get on a big match day.', 'The "Peak concurrent viewers" of your best cricket live stream.') },
      { id: 'ch_views', label: 'Average total views per cricket match stream', type: 'number', min: 0, required: false, unit: 'views', help: H('Counts people who watched live and later.', 'Take your last 5 cricket live streams, add their views and divide by 5.') },
      { id: 'ch_hours', label: 'Live watch hours in the last 12 months', type: 'number', min: 0, required: false, unit: 'hours', help: H('Shows how much your audience watches.', 'YouTube Studio, Analytics, Content, Live, "Watch time (hours)".') },
      { id: 'ch_other', label: 'Other places where you stream or post', type: 'multi', options: ['Facebook page','Instagram','WhatsApp channel','X (Twitter)','Own website','Other'], help: H('More places means more people can see KNPL-7 and our sponsors.') },
      { id: 'ch_other_n', label: 'Followers on those pages (write the numbers)', type: 'text', placeholder: 'e.g. Facebook 12,000; Instagram 8,500', help: H('Give the page name and follower count for each.') },
      { id: 'ch_brand', label: 'Will you stream KNPL-7 on your channel with KNPL name and logo in every title and thumbnail?', type: 'radio', options: ['Yes','Yes, with conditions','No'], required: true, help: H('We want the tournament name prominent so that people searching for KNPL find the stream.', 'Yes. Title example: "KNPL-7 | Match 12 | Gandiva | Day 1 | LIVE".') },
      { id: 'ch_brand_c', label: 'What are the conditions?', type: 'textarea', rows: 2, showIf: { id: 'ch_brand', eq: 'Yes, with conditions' } },
      { id: 'ch_co', label: 'Will you also share the live feed with the official KNPL YouTube channel?', type: 'select', options: ['Yes, at no extra cost','Yes, with conditions','No'], required: true, help: H('Streaming on both channels gives KNPL both audiences.', 'Yes. The KNPL channel can co-stream or simulcast the same feed.') },
      { id: 'ch_rev', label: 'Who keeps the ad income and super chats from streams on your channel?', type: 'select', options: ['Broadcaster keeps all','KNPL keeps all','Shared'], required: true, help: H('Streams on your channel earn income. We need to agree how it is treated.') },
      { id: 'ch_rev_pct', label: 'Share offered to KNPL (percent)', type: 'number', min: 0, max: 100, unit: '%', showIf: { id: 'ch_rev', eq: 'Shared' } },
      { id: 'ch_promo', label: 'How will you promote KNPL-7 before and during the tournament?', type: 'multi', options: ['Pre-event posts','Daily shorts and reels','YouTube community posts','Collaboration with KNPL pages','WhatsApp groups','Paid promotion','Other'], required: true, help: H('Good promotion brings viewers to the matches and to our sponsors.', 'Pick all you will really do and give numbers in the next box.') },
      { id: 'ch_promo_d', label: 'Give the plan in a few lines (what, how many, when)', type: 'textarea', rows: 3, help: H('Numbers and dates make the plan believable.', '4 teaser reels in the week before; 10 shorts a day during the event; one post per match.') },
      { id: 'ch_sponsor', label: 'Will you carry KNPL sponsors as per our sponsor schedule? Any conflicting sponsor or restricted category?', type: 'textarea', rows: 2, required: true, help: H('KNPL sponsors are promised on-screen presence. We must avoid clashes with your existing sponsors.', 'Yes. No conflicting sponsors. We do not carry tobacco or betting brands.') },
      { id: 'f_proof', label: 'Attach YouTube Studio screenshots as proof of the figures above', type: 'file', group: 'proof', max: 5, required: true, accept: 'image/*,.pdf', help: H('Proof lets us trust your numbers and compare you fairly with other broadcasters.', 'Screenshots of your Analytics overview and one cricket live stream showing average and peak viewers.') }
    ] },
  { id: 'exp', short: 'Experience', title: 'Experience and references', intro: 'KNPL-7 has 47 matches over four days on two grounds. Tell us about similar work you have done.',
    fields: [
      { id: 'tournaments', label: 'Tournaments you streamed in the last 12 months', type: 'table', required: true, minRows: 1, rows: 5, addable: false, cols: [
        { id: 'name', label: 'Tournament', type: 'text', placeholder: 'Name' }, { id: 'dates', label: 'Dates', type: 'text', placeholder: 'e.g. 8-11 Dec 2026' },
        { id: 'grounds', label: 'Grounds at same time', type: 'select', options: ['1','2','3 or more'] }, { id: 'matches', label: 'Matches', type: 'number', placeholder: 'Count' }, { id: 'link', label: 'YouTube link', type: 'url', placeholder: 'https://' }],
        help: H('We will watch these streams to judge your work.', 'Put the largest and most recent ones first. Add at least one with a link we can open.') },
      { id: 'largest_days', label: 'Largest event you streamed: number of days', type: 'number', min: 0, required: true, unit: 'days', help: H('KNPL-7 is a four-day event.') },
      { id: 'largest_matches', label: 'Largest event you streamed: number of matches', type: 'number', min: 0, required: true, unit: 'matches', help: H('KNPL-7 has 47 matches.') },
      { id: 'two_ground', label: 'Have you streamed two grounds at the same time with separate crews?', type: 'radio', options: YES, required: true, help: H('KNPL-7 runs on two grounds in parallel on all four days. This is the hardest part of the job.') },
      { id: 'two_ground_d', label: 'Describe how you ran it', type: 'textarea', rows: 3, showIf: { id: 'two_ground', eq: 'Yes' }, help: H('What event, how many crew on each ground, how you kept both streams stable.') },
      { id: 'refs', label: 'Three organisers we may call as references', type: 'table', required: true, minRows: 2, rows: 3, addable: false, cols: [
        { id: 'org', label: 'Tournament / organiser', type: 'text' }, { id: 'person', label: 'Contact person', type: 'text' }, { id: 'mobile', label: 'Mobile', type: 'tel' }],
        help: H('We will call at least two. Choose organisers who will speak honestly about your reliability.') }
    ] },
  { id: 'prod', short: 'Production', title: 'Production quality', intro: 'What viewers will see and hear. Please be exact: we will compare your answers with the other broadcasters.',
    fields: [
      { id: 'cam_league', label: 'Cameras per ground for league matches', type: 'select', options: ['1','2','3','4','5 or more'], required: true, help: H('More cameras give better coverage and replays.', 'At least 2: a main wide camera and one more for close-ups and replays.') },
      { id: 'cam_ko', label: 'Cameras per ground for quarterfinals and semifinals', type: 'select', options: ['1','2','3','4','5 or more'], required: true, help: H('Knockouts need more coverage.', 'At least 3.') },
      { id: 'cam_final', label: 'Cameras for the Grand Final', type: 'select', options: ['1','2','3','4','5 or more'], required: true, help: H('The Final is the showpiece.', 'At least 4, with a boundary camera and a replay operator.') },
      { id: 'res', label: 'Video quality you will stream at', type: 'select', options: ['720p','1080p at 30 fps','1080p at 60 fps','4K'], required: true, help: H('Higher quality needs stronger internet. We want a quality that stays steady for the whole match.', '1080p at 30 fps is a solid choice for live cricket.') },
      { id: 'sw', label: 'Streaming software or hardware', type: 'select', options: ['vMix','OBS Studio','Wirecast','TriCaster','Blackmagic ATEM with encoder','LiveU or similar hardware','Other'], required: true, help: H('The system that mixes cameras and sends the stream.') },
      { id: 'replay', label: 'How do you produce instant replays?', type: 'select', options: ['Dedicated replay system','Switcher with instant replay','Software replay','No replays'], required: true, help: H('Replays of wickets, boundaries and run-outs are what viewers remember.', 'A dedicated replay system with an operator.') },
      { id: 'overlay', label: 'Live score on screen from CricHeroes', type: 'select', options: ['Done before with live CricHeroes data','Can build, will show a sample','Manual score entry','Not possible'], required: true, help: H('KNPL scores every match on CricHeroes. The on-screen score must match it exactly.', 'You have done it before and can show a screenshot.') },
      { id: 'graphics', label: 'Graphics you can supply', type: 'multi', options: ['Score bug','Line-ups','Partnership','Fall of wickets','Toss and result','Player of the Match','Points table','Sponsor strips','Thumbnails'], required: true, help: H('Graphics make the stream look professional and carry our sponsors.') },
      { id: 'audio', label: 'Audio set-up (microphones, mixing, balance of ground sound and commentary)', type: 'textarea', rows: 3, required: true, help: H('Bad sound loses viewers faster than bad video.', 'Two ambient mics, a mixer, headsets for commentators, levels checked before each match.') },
      { id: 'comm', label: 'Commentary', type: 'select', options: ['We supply commentators','KNPL supplies commentators','Both are possible'], required: true, help: H('KNPL may appoint its own commentators. Tell us what you can do.') },
      { id: 'comm_lang', label: 'Commentary languages you can supply', type: 'multi', options: ['Malayalam','English','Hindi','Other'], help: H('Most of our audience prefers Malayalam.') },
      { id: 'drone', label: 'Drone coverage', type: 'select', options: ['Yes, with all permissions','Yes, but permissions not in hand','No drone'], required: true, help: H('A drone is optional. It needs permissions from the authorities and the ground.') },
      { id: 'crew_ground', label: 'Crew you will deploy at each ground', type: 'number', min: 1, required: true, unit: 'people per ground', help: H('A full crew has a director, camera operators, graphics, audio and a technical lead.', 'For two cameras: at least 5 people.') },
      { id: 'sample1', label: 'Link to a full recording of a recent match you streamed', type: 'url', required: true, placeholder: 'https://youtube.com/...', help: H('We watch it to judge picture, sound, graphics and commentary.', 'Your best recent cricket stream, a full match rather than highlights.') },
      { id: 'sample2', label: 'Link to a second recording (optional)', type: 'url', placeholder: 'https://youtube.com/...' }
    ] },
  { id: 'equip', short: 'Equipment', title: 'Equipment, firmware and facilities', intro: 'List the exact gear you would bring to KNPL-7. We compare broadcasters on the actual equipment, so please give make, model and firmware or software version.',
    fields: [
      { id: 'equip', label: 'Equipment list for our event (total for both grounds)', type: 'table', required: true, minRows: 4, fixedRows: EQUIP, cols: [
        { id: 'model', label: 'Make and model', type: 'text', placeholder: 'e.g. Sony FX6' }, { id: 'qty', label: 'Qty', type: 'number', placeholder: '0' },
        { id: 'own', label: 'Owned / hired', type: 'select', options: ['Owned','Hired'] }, { id: 'fw', label: 'Firmware / software version', type: 'text', placeholder: 'e.g. v5.00' }],
        help: H('A real equipment list tells us what quality to expect. Leave a row blank if you will not use that item.', 'Cameras, the switcher and the encoder are most important. Include versions.') },
      { id: 'cam_detail', label: 'Camera details: sensor size, output format, zoom reach of the main lens, and how you handle low light and strong sun', type: 'textarea', rows: 3, required: true, help: H('Grounds are large and matches run in bright sun and shadow.', '200 mm full-frame equivalent on the main camera reaches the far boundary from behind the bowler.') },
      { id: 'signal', label: 'Signal path from camera to stream (SDI, HDMI, fibre, wireless), cable lengths and delay', type: 'textarea', rows: 2, required: true, help: H('A clean signal path avoids drop-outs and delay.') },
      { id: 'fw_freeze', label: 'Will you freeze all firmware and software versions 14 days before the event and test the exact set-up?', type: 'radio', options: YES, required: true, help: H('A last-minute update is a common cause of failure on match day.') },
      { id: 'fw_date', label: 'When were your cameras, switcher and encoder software last updated?', type: 'text', placeholder: 'Month and year', help: H('Shows how well your gear is maintained.') },
      { id: 'spares', label: 'Spares you carry for each ground (cameras, batteries, cables, encoder, microphones)', type: 'textarea', rows: 2, required: true, help: H('If something fails the stream must not stop.') },
      { id: 'avail', label: 'Do you have any other booking between 9 and 14 February 2027 that uses the same equipment or crew?', type: 'radio', options: ['No, fully available for KNPL-7','Yes, partly','Yes'], required: true, help: H('We need your equipment and crew for all four days, plus the test day.') },
      { id: 'avail_d', label: 'Explain the other booking', type: 'textarea', rows: 2, showIf: { id: 'avail', in: ['Yes, partly','Yes'] } },
      { id: 'second_kit', label: 'Can you run two complete, separate production units at the same time without sharing any equipment or crew?', type: 'radio', options: YES, required: true, help: H('Two grounds mean two full set-ups running together.') },
      { id: 'facilities', label: 'Facilities you own', type: 'multi', options: ['Studio','Mobile control room or OB van','Edit suite','Own transport','Storage server','None of these'], help: H('Owning facilities means less dependence on hired items.') },
      { id: 'fac_use', label: 'Can KNPL use your studio, equipment or crew for other work (auction day, interviews, promos, training our team)?', type: 'select', options: ['Yes, at no extra cost','Yes, at an agreed rate','Only for the event','No'], required: true, help: H('Extra use of your facilities adds value to this partnership.') },
      { id: 'fac_use_d', label: 'Conditions and rates for that use', type: 'textarea', rows: 2, showIf: { id: 'fac_use', in: ['Yes, at no extra cost','Yes, at an agreed rate'] } },
      { id: 'f_data', label: 'Attach equipment data sheets or photos (optional)', type: 'file', group: 'datasheets', max: 5, accept: 'image/*,.pdf', help: H('Photos of your set-up and data sheets save time.') }
    ] },
  { id: 'rel', short: 'Reliability', title: 'Reliability and risk control', intro: 'Four days, 47 matches, two grounds. We need a broadcaster that does not drop the stream. Please be frank: honest answers about problems count in your favour.',
    fields: [
      { id: 'uplink', label: 'Internet uplink you will bring to each ground', type: 'table', required: true, minRows: 1, rows: 3, addable: false, cols: [
        { id: 'role', label: 'Role', type: 'select', options: ['Primary','Backup','Second backup'] }, { id: 'type', label: 'Type', type: 'select', options: ['Fibre / leased line','Broadband','Bonded 4G/5G','Single 4G/5G','Satellite','Other'] },
        { id: 'provider', label: 'Provider', type: 'text' }, { id: 'mbps', label: 'Upload speed (Mbps)', type: 'number', placeholder: 'Mbps' }],
        help: H('One link can fail. A backup link on a different network keeps the stream alive.', 'At least 20 Mbps upload on the primary link and a backup on another network.') },
      { id: 'bk_enc', label: 'Do you carry a backup encoder ready to take over?', type: 'radio', options: YES, required: true, help: H('If the main encoder fails, the backup should take over within minutes.') },
      { id: 'bk_power', label: 'Power backup', type: 'multi', options: ['UPS','Generator','Battery packs','None'], required: true, help: H('Power cuts at the ground are common.') },
      { id: 'fail_hist', label: 'In the last 12 months, did any stream you ran fail or drop?', type: 'select', options: ['No failures','One short drop, restored quickly','A few drops','Serious failure'], required: true, help: H('Everybody has problems. What matters is how you handled them.') },
      { id: 'fail_d', label: 'What happened, how long did it last, and how did you restore it?', type: 'textarea', rows: 3, showIf: { id: 'fail_hist', in: ['One short drop, restored quickly','A few drops','Serious failure'] } },
      { id: 'restore', label: 'How fast can you restore a failed stream?', type: 'select', options: ['Within 2 minutes','2 to 5 minutes','5 to 10 minutes','More than 10 minutes'], required: true, help: H('Viewers leave quickly if the stream is down.', 'Within 2 minutes, using a hot backup.') },
      { id: 'tech_lead', label: 'Name of the technical lead for each ground', type: 'text', required: true, help: H('The person who is responsible for the stream at the ground.') },
      { id: 'site_test', label: 'Will you do a site visit and test stream at both grounds before the event (we propose 9 February 2027)?', type: 'radio', options: YES, required: true, help: H('Testing at the real ground finds network and power problems early.') },
      { id: 'insured', label: 'Do you insure your crew and equipment?', type: 'select', options: ['Yes, both','Equipment only','Crew only','No'], required: true, help: H('Equipment and people at a ground are at risk. Insurance protects everyone.') },
      { id: 'deduct', label: 'Do you accept a fee deduction for any match not streamed because of your fault (one forty-seventh of the fee per match)?', type: 'radio', options: YES, required: true, help: H('A fair deal for both sides. It rewards reliability.') },
      { id: 'timing', label: 'Can your crew be at the ground by 6:30 AM, finish technical checks by 7:00 AM and be live 15 minutes before play?', type: 'radio', options: YES, required: true, help: H('Play starts at 7:30 AM every day.') }
    ] },
  { id: 'deliv', short: 'Deliverables', title: 'Deliverables and rights', intro: 'What you will hand over after the matches, and who owns it.',
    fields: [
      { id: 'rec', label: 'Will you give KNPL a full recording of every match?', type: 'select', options: ['Yes, clean program feed','Yes, program feed and raw camera files','No'], required: true, help: H('KNPL wants every match for its archive.') },
      { id: 'rec_when', label: 'When will you hand over recordings?', type: 'select', options: ['Within 7 days of the Final','Within 14 days','Later'], required: true },
      { id: 'hl', label: 'Highlights video of each day', type: 'select', options: ['Within 24 hours','Within 48 hours','More than 48 hours'], required: true, help: H('We ask for daily highlights within 24 hours and Final highlights within 48 hours.') },
      { id: 'clips', label: 'Short vertical clips per day for social media', type: 'number', min: 0, required: true, unit: 'clips a day', help: H('Short clips spread the tournament on Instagram and WhatsApp.', 'Up to 10 a day, within 12 hours of the match.') },
      { id: 'own', label: 'Do you agree that KNPL owns all footage and you will not sell or license it to anyone else?', type: 'radio', options: ['Yes','Yes, with conditions','No'], required: true, help: H('The tournament belongs to KNPL and its sponsors.') },
      { id: 'own_c', label: 'What are the conditions?', type: 'textarea', rows: 2, showIf: { id: 'own', eq: 'Yes, with conditions' } },
      { id: 'copyright', label: 'How do you make sure there are no copyright claims on music, fonts and graphics?', type: 'textarea', rows: 2, required: true, help: H('A copyright claim can mute or block a live stream.', 'We use licensed music only or music supplied by KNPL.') },
      { id: 'knpl_chan', label: 'Can you also stream on the official KNPL YouTube channel using our stream key?', type: 'radio', options: YES, required: true, help: H('We may want a feed on our own channel as well.') }
    ] },
  { id: 'comm', short: 'Commercial', title: 'Commercial offer', intro: 'Your price for the full scope in our work order: 47 matches, 4 days, 2 grounds. Prices are kept confidential and used only for this evaluation.',
    fields: [
      { id: 'fee', label: 'Total fee excluding GST', type: 'number', min: 0, required: true, unit: 'Rs (rupees)', help: H('Give one total price for the whole scope.', 'The full price for all 47 matches on both grounds.') },
      { id: 'gst', label: 'GST applicable', type: 'select', options: ['Not registered','5%','12%','18%'], required: true },
      { id: 'incl', label: 'What your fee includes', type: 'multi', options: ['Cameras and crew','Internet uplink','Score overlay and graphics','Replays','Highlights and clips','Recordings','Crew travel and stay','Insurance'], required: true, help: H('So we can compare prices fairly. Tick only what is truly inside the fee.') },
      { id: 'excl', label: 'What is not included or costs extra (with rates)', type: 'textarea', rows: 3, required: true, help: H('Hidden extras are a common cause of dispute. Write them here.', 'Drone Rs 8,000 a day; extra camera Rs 5,000 a day.') },
      { id: 'pay', label: 'Payment terms you propose', type: 'select', options: ['30% advance, 40% before event, 30% after','50% advance, 50% after','100% after the event','Other'], required: true, help: H('KNPL proposes 30% on signing, 40% before the event and 30% after delivery.') },
      { id: 'pay_d', label: 'Notes on payment terms or discount for streaming on your channel', type: 'textarea', rows: 2 },
      { id: 'valid', label: 'This offer is valid for', type: 'select', options: ['15 days','30 days','45 days','60 days'], required: true },
      { id: 'cancel', label: 'Cancellation and rescheduling terms', type: 'textarea', rows: 2, required: true, help: H('Rain or postponement can happen. Say what happens to the fee.') }
    ] }
  ];

  /* ---------- helpers ---------- */
  function num(v) { var n = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(n) ? n : 0; }
  function camNum(v) { v = String(v || ''); return v.indexOf('5') === 0 ? 5 : (parseInt(v, 10) || 0); }
  function rowsOf(a, id) { return (a && a[id] && a[id].length) ? a[id] : []; }
  function filled(r) { for (var k in r) if (r[k] !== '' && r[k] != null) return true; return false; }
  var REPLAY = { 'Dedicated replay system': 3, 'Switcher with instant replay': 2, 'Software replay': 1, 'No replays': 0 };
  var OVERLAY = { 'Done before with live CricHeroes data': 3, 'Can build, will show a sample': 2, 'Manual score entry': 1, 'Not possible': 0 };
  var RES = { '720p': 1, '1080p at 30 fps': 2, '1080p at 60 fps': 3, '4K': 4 };
  var FAIL = { 'No failures': 1, 'One short drop, restored quickly': 0.7, 'A few drops': 0.3, 'Serious failure': 0 };
  var RESTORE = { 'Within 2 minutes': 1, '2 to 5 minutes': 0.7, '5 to 10 minutes': 0.35, 'More than 10 minutes': 0 };

  function derive(a) {
    a = a || {};
    var ul = rowsOf(a, 'uplink').filter(function (r) { return num(r.mbps) > 0; });
    var mbpsTotal = ul.reduce(function (s, r) { return s + num(r.mbps); }, 0);
    var mbpsMax = ul.reduce(function (s, r) { return Math.max(s, num(r.mbps)); }, 0);
    var power = (a.bk_power || []).filter(function (x) { return x !== 'None'; }).length;
    var incl = (a.incl || []).length;
    var tn = rowsOf(a, 'tournaments').filter(filled).length;
    var refs = rowsOf(a, 'refs').filter(filled).length;
    var eq = rowsOf(a, 'equip').filter(function (r) { return r && (r.model || '') !== ''; }).length;
    var fee = num(a.fee);
    return {
      subs: num(a.ch_subs), conc: num(a.ch_avg_conc), peak: num(a.ch_peak), views: num(a.ch_views), hours: num(a.ch_hours),
      promo: (a.ch_promo || []).length, camL: camNum(a.cam_league), camK: camNum(a.cam_ko), camF: camNum(a.cam_final),
      res: RES[a.res] || 0, replay: REPLAY[a.replay] || 0, overlay: OVERLAY[a.overlay] || 0, gfx: (a.graphics || []).length,
      crew: num(a.crew_ground), tournaments: tn, refs: refs, bigDays: num(a.largest_days), bigMatches: num(a.largest_matches),
      twoGround: a.two_ground === 'Yes', secondKit: a.second_kit === 'Yes',
      links: ul.length, mbpsTotal: mbpsTotal, mbpsMax: mbpsMax, bkEnc: a.bk_enc === 'Yes', power: power,
      fail: FAIL[a.fail_hist] == null ? 0 : FAIL[a.fail_hist], restore: RESTORE[a.restore] == null ? 0 : RESTORE[a.restore],
      siteTest: a.site_test === 'Yes', deduct: a.deduct === 'Yes', insured: a.insured === 'Yes, both', fwFreeze: a.fw_freeze === 'Yes',
      free: a.avail === 'No, fully available for KNPL-7', ownOk: a.own === 'Yes', brandOk: a.ch_brand === 'Yes', coOk: a.ch_co === 'Yes, at no extra cost',
      hl24: a.hl === 'Within 24 hours', clips: num(a.clips), incl: incl, fee: fee, perMatch: fee ? Math.round(fee / 47) : 0,
      equipRows: eq, proofFiles: 0, answers: a
    };
  }
  function clamp(x) { return Math.max(0, Math.min(1, x)); }
  /* indicative scores 0-5 per pillar. ctx = {maxConc, maxSubs, maxViews, minFee} across all vendors compared */
  function autoScores(d, ctx) {
    var cam = (Math.min(d.camL, 2) / 2 + Math.min(d.camK, 3) / 3 + Math.min(d.camF, 4) / 4) / 3;
    var gear = Math.min(d.equipRows, 10) / 10;
    var q = 0.28 * cam + 0.12 * (d.res / 4) + 0.18 * (d.replay / 3) + 0.18 * (d.overlay / 3) + 0.12 * Math.min(d.gfx, 6) / 6 + 0.12 * gear;
    var uplink = d.links >= 2 && d.mbpsMax >= 20 ? 1 : (d.mbpsMax >= 20 ? 0.5 : (d.links ? 0.2 : 0));
    var r = 0.25 * uplink + 0.12 * (d.bkEnc ? 1 : 0) + 0.12 * Math.min(d.power, 2) / 2 + 0.12 * (d.twoGround ? 1 : 0) + 0.12 * (d.secondKit ? 1 : 0) + 0.08 * d.fail + 0.07 * d.restore + 0.06 * (d.siteTest ? 1 : 0) + 0.03 * (d.fwFreeze ? 1 : 0) + 0.03 * (d.free ? 1 : 0);
    var re = 0.4 * (ctx.maxConc ? d.conc / ctx.maxConc : 0) + 0.25 * (ctx.maxSubs ? d.subs / ctx.maxSubs : 0) + 0.12 * (ctx.maxViews ? d.views / ctx.maxViews : 0) + 0.1 * Math.min(d.promo, 5) / 5 + 0.08 * (d.coOk ? 1 : 0) + 0.05 * (d.brandOk ? 1 : 0);
    var c = 0.6 * (d.fee && ctx.minFee ? ctx.minFee / d.fee : 0) + 0.2 * Math.min(d.incl, 8) / 8 + 0.1 * (d.ownOk ? 1 : 0) + 0.1 * (d.deduct ? 1 : 0);
    var f = function (x) { return Math.round(clamp(x) * 5 * 10) / 10; };
    return { quality: f(q), reliability: f(r), reach: f(re), commercial: f(c) };
  }
  function redFlags(d, files) {
    var out = [];
    if (d.links < 2) out.push('No backup internet link listed');
    if (d.camL < 2) out.push('Fewer than 2 cameras per ground for league matches');
    if (!d.twoGround) out.push('No two-ground parallel streaming experience');
    if (!d.secondKit) out.push('Cannot run a second full production unit');
    if (d.a_own_no) out.push('Does not accept KNPL ownership of footage');
    if (d.answers && d.answers.own === 'No') out.push('Does not accept KNPL ownership of footage');
    if (d.answers && d.answers.ch_brand === 'No') out.push('Will not stream on own channel with KNPL branding');
    if (!d.bkEnc) out.push('No backup encoder');
    if (d.answers && d.answers.avail && d.answers.avail !== 'No, fully available for KNPL-7') out.push('Equipment or crew not fully free on event dates');
    if (files != null && files < 1) out.push('No reach proof attached');
    return out;
  }
  function pct(a, section) { /* completeness of required fields in section(s) */
    var req = 0, ok = 0;
    sections.forEach(function (s) { if (section && s.id !== section) return; s.fields.forEach(function (f) {
      if (!f.required) return; if (f.showIf && !shown(f, a)) return; req++; if (hasValue(f, a)) ok++; }); });
    return req ? Math.round(ok * 100 / req) : 100;
  }
  function shown(f, a) { if (!f.showIf) return true; var v = a[f.showIf.id]; if (f.showIf.eq != null) return v === f.showIf.eq; if (f.showIf.in) return f.showIf.in.indexOf(v) >= 0; return true; }
  function hasValue(f, a) {
    var v = a[f.id];
    if (f.type === 'multi') return v && v.length > 0;
    if (f.type === 'table') { var rows = (v || []).filter(filled); return rows.length >= (f.minRows || 1); }
    if (f.type === 'file') return (a['__files_' + f.group] || 0) > 0;
    return v != null && String(v).trim() !== '';
  }
  g.BQ = { sections: sections, derive: derive, autoScores: autoScores, redFlags: redFlags, shown: shown, hasValue: hasValue, pct: pct, num: num, filled: filled,
    weights: { quality: 30, reliability: 30, reach: 25, commercial: 15 },
    pillars: [ { id: 'quality', name: 'Quality', note: 'Cameras, replays, score overlay, graphics, gear' }, { id: 'reliability', name: 'Reliability', note: 'Backups, two-ground capacity, failure history' },
               { id: 'reach', name: 'Reach', note: 'Audience, promotion, co-streaming' }, { id: 'commercial', name: 'Commercial', note: 'Price, inclusions, rights' } ] };
})(window);
