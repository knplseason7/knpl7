"""Builds auction/xl/KNPL7-auction-backup.xlsx – the Excel backup of the XBID auction.
   Formulas check every result by Rule Book 4A (the same checks as the XBID engine).
   The pages fill in the live results and download it; ⬆ Load Excel reads it back into XBID."""
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.defined_name import DefinedName

ROOT = '/home/claude/knpl7/auction/'
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + 'xl/KNPL7-auction-backup.xlsx'
D = json.load(open(ROOT + 'data.json'))
CAT = [('Conqueror Vanguard', 'C', 'CV', 12000, 10000, 10000), ('Conqueror Core', 'C', 'CC', 10000, 8000, 8000),
       ('Dominator Apex', 'D', 'DA', 8000, 6000, 6000), ('Dominator Core', 'D', 'DC', 6000, 4000, 4000),
       ('Rising Star Elite', 'R', 'RSE', 4000, 2000, 2000), ('Rising Star Core', 'R', 'RSC', 2000, 2000, 1000)]
CI = {c[0]: c for c in CAT}; CR = {c[2]: 20 + i for i, c in enumerate(CAT)}   # RULES row of each category
ROUNDS = [('DOM1', 'Dominator – 1st round', 'All 1st-round limits', 'Base point'), ('DOM2', 'Dominator – 2nd round', 'No round limits', '2nd-round opening'),
          ('RSE1', 'Rising Star Elite – 1st round', 'All 1st-round limits', 'Base point'), ('RSE2', 'Rising Star Elite – 2nd round', 'No round limits', '2nd-round opening'),
          ('RSC1', 'Rising Star Core + all unsold', 'Rising Star Core: RS Core 4, Rising Stars 10', '2,000'), ('RSC2', 'Rising Star Core – 2nd round', 'No round limits', '2,000'),
          ('R3', 'Round 3 – teams short of 14', 'No round limits', '2,000')]
N0, N1 = 8, 407
PL = sorted(D['players'], key=lambda p: p['id']); P0 = 4; PE = P0 + len(PL) - 1
TEAMS = D['teams']; T0 = 5; T1 = T0 + len(TEAMS) - 1
init = {}
for t in TEAMS:
    for x in t['init']: init[x['id']] = (t['n'], x['role'], x['pt'])
PX = {p['id']: p for p in D['players']}
def label(p): return '%s (%s)' % (p['n'], p['id'][-4:])
def rng(sheet, col, a, b): return "%s!$%s$%d:$%s$%d" % (sheet, col, a, col, b)

NAVY = '1C2B5A'
thin = Side(style='thin', color='D8DDE8'); BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
F_IN = PatternFill('solid', fgColor='FFF7DC'); F_HD = PatternFill('solid', fgColor=NAVY); F_SUB = PatternFill('solid', fgColor='E8EEF8'); F_CALC = PatternFill('solid', fgColor='F4F6FA')
HF = Font(name='Arial', bold=True, color='FFFFFF', size=10); BF = Font(name='Arial', size=10); BB = Font(name='Arial', size=10, bold=True); GF = Font(name='Arial', size=9, color='777777')
CEN = Alignment(horizontal='center', vertical='center')
def hdr(ws, row, labels, col=1, h=30):
    for j, l in enumerate(labels):
        c = ws.cell(row, col + j, l); c.fill = F_HD; c.font = HF; c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True); c.border = BOX
    ws.row_dimensions[row].height = h
def title(ws, text, sub, span):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=span)
    c = ws.cell(1, 1, text); c.font = Font(name='Arial', bold=True, size=15, color='FFFFFF'); c.fill = F_HD; c.alignment = Alignment(vertical='center', indent=1)
    ws.row_dimensions[1].height = 30
    if sub:
        ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=span)
        c = ws.cell(2, 1, sub); c.font = Font(name='Arial', size=10, italic=True, color=NAVY); c.alignment = Alignment(vertical='center', indent=1)
def put(ws, r, c, v, font=BF, fmt=None, fill=None, al=None, border=True):
    x = ws.cell(r, c, v); x.font = font
    if fmt: x.number_format = fmt
    if fill: x.fill = fill
    if al: x.alignment = al
    if border: x.border = BOX
    return x

wb = Workbook(); wb.calculation.fullCalcOnLoad = True
A = wb.active; A.title = 'AUCTION'
TM = wb.create_sheet('TEAMS'); MY = wb.create_sheet('MY TEAM'); PS = wb.create_sheet('PLAYERS'); R = wb.create_sheet('RULES'); RM = wb.create_sheet('READ ME')

# ================= RULES
title(R, 'KNPL-7 Mega Auction – rules used by this sheet (Rule Book Rev. 4A)', 'Every check in the AUCTION sheet uses these values – the same rules as XBID.', 12)
params = [('Points for each team (14 players, owner and drafted included)', 100000, 'PURSE'), ('Players in a squad', 14, 'SQUAD'), ('Team Skill Rating cap', 560, 'SRCAP'),
          ('One-time Skill Rating bonus (on request)', 25, 'BONUSPTS'), ('Max Conqueror + Dominator in a squad', 6, 'MAXTOP'), ('Min Rising Stars in a squad', 8, 'MINRS'),
          ('Max Rising Stars in a squad', 10, 'MAXRS'), ('1st rounds: max Dominators (3 if the team has a Conqueror)', 4, None), ('1st rounds: max Conqueror + Dominator', 4, None),
          ('1st rounds: max Dominator Apex', 1, None), ('1st rounds: max Rising Star Elite', 7, None), ('1st rounds: max Rising Star Core', 4, None),
          ('Timer – first bid (seconds)', 15, None), ('Timer – after each bid (seconds)', 10, None)]
hdr(R, 3, ['Rule', 'Value'], col=2)
for i, (lab, v, nm) in enumerate(params):
    put(R, 4 + i, 2, lab); put(R, 4 + i, 3, v, BB, '#,##0')
    if nm: wb.defined_names[nm] = DefinedName(nm, attr_text="RULES!$C$%d" % (4 + i))
hdr(R, 19, ['Category', 'Group', 'Short', 'Opening – 1st round (base point)', 'Opening – 2nd round', 'Cash bid minimum ₹', 'Players in the auction pool', 'Total SR of the pool', 'Sold in the auction', 'Still available', 'SR still available'], col=2, h=44)
for i, (n, g, s, bp, r2, pr) in enumerate(CAT):
    r = 20 + i
    for j, v in enumerate([n, g, s, bp, r2, pr]): put(R, r, 2 + j, v, fmt='#,##0' if j >= 3 else None)
    put(R, r, 8, '=COUNTIFS(%s,B%d,%s,"")' % (rng('PLAYERS', 'D', P0, PE), r, rng('PLAYERS', 'K', P0, PE)), fmt='#,##0')
    put(R, r, 9, '=SUMIFS(%s,%s,B%d,%s,"")' % (rng('PLAYERS', 'G', P0, PE), rng('PLAYERS', 'D', P0, PE), r, rng('PLAYERS', 'K', P0, PE)), fmt='#,##0')
    put(R, r, 10, '=COUNTIFS(%s,D%d,%s,1)' % (rng('AUCTION', 'R', N0, N1), r, rng('AUCTION', 'N', N0, N1)), fmt='#,##0')
    put(R, r, 11, '=H%d-J%d' % (r, r), fmt='#,##0')
    put(R, r, 12, '=I%d-SUMIFS(%s,%s,D%d,%s,1)' % (r, rng('AUCTION', 'E', N0, N1), rng('AUCTION', 'R', N0, N1), r, rng('AUCTION', 'N', N0, N1)), fmt='#,##0')
put(R, 27, 2, 'Points reserve for each other empty place, now (Rule 6.3: base point of the lowest category still available)', BB)
put(R, 27, 3, '=IF(K25>0,E25,IF(K24>0,E24,IF(K23>0,E23,IF(K22>0,E22,IF(K21>0,E21,IF(K20>0,E20,2000))))))', BB, '#,##0', F_SUB)
put(R, 28, 2, 'Skill Rating kept for each other empty place, now (average SR of the lowest category still available)', BB)
put(R, 28, 3, '=IF(K25>0,ROUNDUP(L25/K25,0),IF(K24>0,ROUNDUP(L24/K24,0),IF(K23>0,ROUNDUP(L23/K23,0),IF(K22>0,ROUNDUP(L22/K22,0),IF(K21>0,ROUNDUP(L21/K21,0),IF(K20>0,ROUNDUP(L20/K20,0),0))))))', BB, '#,##0', F_SUB)
hdr(R, 30, ['Round', 'Name', 'Round limits', 'Opening bid'], col=2)
for i, row in enumerate(ROUNDS):
    for j, v in enumerate(row): put(R, 31 + i, 2 + j, v)
hdr(R, 39, ['Current bid', 'Next bid adds'], col=2)
for i, (a, b) in enumerate([('below 4,000', 100), ('4,000 – 5,999', 200), ('6,000 – 7,999', 250), ('8,000 – 9,999', 400), ('10,000 and above', 500)]):
    put(R, 40 + i, 2, a); put(R, 40 + i, 3, b, fmt='#,##0')
notes = ['Every bid must leave enough points for the other empty places (points reserve, Rule 6.3) and enough Skill Rating room (team SR cap).',
         'Tie (Rule 9.3): if a team can only match the bid, the auctioneer re-opens for all eligible teams, or holds a 3-minute closed cash bid among the tied teams (minimum = cash minimum of the category). The player goes at the tied points – write How = Tie-cash and the cash ₹.',
         'Equal cash offers → one more round → draw of lots. A tied team that sends no offer is treated as not wanting the player.',
         'Owners and drafted players are fixed in their teams and cannot be changed.',
         'Unsold players move on: Dominator 1st → Dominator 2nd → Rising Star Core round · RS Elite 1st → RS Elite 2nd → Rising Star Core round · RS Core 1st → RS Core 2nd → Round 3.']
put(R, 46, 2, 'Notes', BB, border=False)
for i, t in enumerate(notes):
    R.merge_cells(start_row=47 + i, start_column=2, end_row=47 + i, end_column=12); c = R.cell(47 + i, 2, '• ' + t); c.font = BF; c.alignment = Alignment(wrap_text=True, vertical='top'); R.row_dimensions[47 + i].height = 30
R.column_dimensions['A'].width = 2; R.column_dimensions['B'].width = 60; R.column_dimensions['C'].width = 24
for col in 'DEFGHIJKL': R.column_dimensions[col].width = 14

# ================= PLAYERS
title(PS, 'KNPL-7 – all players', 'Status comes from the AUCTION sheet (accepted rows only). Owners and drafted players are fixed.', 18)
hdr(PS, 3, ['Reg ID', 'Player (as in the AUCTION list)', 'Name', 'Category', 'Group', 'Short', 'SR', 'Opening 1st round', 'Opening 2nd round', 'Cash min ₹', 'Initial team', 'Initial role', 'Initial points', 'Sold to', 'Points', 'Status', 'Team now', 'MY TEAM #'], h=36)
AK = rng('AUCTION', 'O', N0, N1)
for i, p in enumerate(PL):
    r = P0 + i; c = CI[p['c']]; it = init.get(p['id'])
    vals = [p['id'], label(p), p['n'], p['c'], c[1], c[2], p['s'], c[3], c[4], c[5], it[0] if it else None, it[1] if it else None, it[2] if it else None]
    for j, v in enumerate(vals): put(PS, r, 1 + j, v, fmt='#,##0' if j in (7, 8, 9, 12) else None)
    put(PS, r, 14, '=IF(K%d<>"","",IFERROR(INDEX(%s,MATCH(B%d,%s,0)),""))' % (r, rng('AUCTION', 'H', N0, N1), r, AK), fill=F_CALC)
    put(PS, r, 15, '=IF(K%d<>"",M%d,IFERROR(INDEX(%s,MATCH(B%d,%s,0)),""))' % (r, r, rng('AUCTION', 'I', N0, N1), r, AK), fmt='#,##0', fill=F_CALC)
    put(PS, r, 16, '=IF(K%d<>"",L%d,IF(N%d<>"","Sold",IF(COUNTIFS(%s,B%d,%s,"UNSOLD")>0,"Unsold – still available","Available")))' % (r, r, r, rng('AUCTION', 'C', N0, N1), r, rng('AUCTION', 'G', N0, N1)), fill=F_CALC)
    put(PS, r, 17, '=IF(K%d<>"",K%d,N%d)' % (r, r, r), fill=F_CALC)
    put(PS, r, 18, "=IF(AND(Q%d<>\"\",Q%d='MY TEAM'!$C$3),COUNTIF(Q$%d:Q%d,'MY TEAM'!$C$3),\"\")" % (r, r, P0, r), fill=F_CALC)
PS.freeze_panes = 'C4'
for col, w in zip('ABCDEFGHIJKLMNOPQR', [12, 30, 24, 18, 7, 7, 6, 10, 10, 10, 22, 10, 10, 22, 9, 20, 22, 8]): PS.column_dimensions[col].width = w
PS.auto_filter.ref = 'A3:R%d' % PE

# ================= TEAMS
title(TM, 'KNPL-7 – teams right now', 'Counts include owners, drafted players and every accepted (green) row of the AUCTION sheet.', 18)
hdr(TM, 4, ['Team', 'Code', 'Players', 'Places left', 'Points used', 'Points left', 'Max bid now', 'SR used', 'SR cap', 'SR left', 'SR room now', 'Con + Dom (max 6)', 'Dominators', 'Dominator Apex', 'RS Elite', 'RS Core', 'Rising Stars (min 8)', '+25 bonus used (Y/N)'], h=44)
hdr(TM, 4, ['Init players', 'Init points', 'Init SR', 'Init C', 'Init D', 'Init DA', 'Init RSE', 'Init RSC', 'Init R'], col=20, h=44)
def ac(col): return rng('AUCTION', col, N0, N1)
for i, t in enumerate(TEAMS):
    r = T0 + i; ids = [x['id'] for x in t['init']]; cs = [CI[PX[x]['c']] for x in ids]
    iv = [len(ids), sum(x['pt'] for x in t['init']), sum(PX[x]['s'] for x in ids), sum(c[1] == 'C' for c in cs), sum(c[1] == 'D' for c in cs), sum(c[2] == 'DA' for c in cs), sum(c[2] == 'RSE' for c in cs), sum(c[2] == 'RSC' for c in cs), sum(c[1] == 'R' for c in cs)]
    for j, v in enumerate(iv): put(TM, r, 20 + j, v, GF, '#,##0')
    put(TM, r, 1, t['n'], BB); put(TM, r, 2, t['c'])
    cnt = lambda extra='': 'COUNTIFS(%s,$A%d,%s,1%s)' % (ac('H'), r, ac('N'), extra)
    put(TM, r, 3, '=T%d+%s' % (r, cnt()), BB, '#,##0', F_CALC, CEN)
    put(TM, r, 4, '=SQUAD-C%d' % r, BF, '#,##0', F_CALC, CEN)
    put(TM, r, 5, '=U%d+SUMIFS(%s,%s,$A%d,%s,1)' % (r, ac('I'), ac('H'), r, ac('N')), BF, '#,##0', F_CALC)
    put(TM, r, 6, '=PURSE-E%d' % r, BB, '#,##0', F_CALC)
    put(TM, r, 7, '=F%d-RULES!$C$27*MAX(D%d-1,0)' % (r, r), BB, '#,##0', F_CALC)
    put(TM, r, 8, '=V%d+SUMIFS(%s,%s,$A%d,%s,1)' % (r, ac('E'), ac('H'), r, ac('N')), BF, '#,##0', F_CALC, CEN)
    put(TM, r, 9, '=SRCAP+IF(UPPER(R%d)="Y",BONUSPTS,0)' % r, BF, '#,##0', F_CALC, CEN)
    put(TM, r, 10, '=I%d-H%d' % (r, r), BF, '#,##0', F_CALC, CEN)
    put(TM, r, 11, '=J%d-RULES!$C$28*MAX(D%d-1,0)' % (r, r), BB, '#,##0', F_CALC, CEN)
    put(TM, r, 12, '=W%d+X%d+%s+%s' % (r, r, cnt(',%s,"C"' % ac('Q')), cnt(',%s,"D"' % ac('Q'))), BF, None, F_CALC, CEN)
    put(TM, r, 13, '=X%d+%s' % (r, cnt(',%s,"D"' % ac('Q'))), BF, None, F_CALC, CEN)
    put(TM, r, 14, '=Y%d+%s' % (r, cnt(',%s,"DA"' % ac('R'))), BF, None, F_CALC, CEN)
    put(TM, r, 15, '=Z%d+%s' % (r, cnt(',%s,"RSE"' % ac('R'))), BF, None, F_CALC, CEN)
    put(TM, r, 16, '=AA%d+%s' % (r, cnt(',%s,"RSC"' % ac('R'))), BF, None, F_CALC, CEN)
    put(TM, r, 17, '=AB%d+%s' % (r, cnt(',%s,"R"' % ac('Q'))), BF, None, F_CALC, CEN)
    put(TM, r, 18, 'N', BB, None, F_IN, CEN)
TM.cell(T1 + 2, 1, 'Max bid now = points left minus the reserve for the other empty places (Rule 6.3). SR room now = SR left minus the SR kept for the other empty places. Type Y in the last column if the team has used its +25 bonus.').font = GF
dv = DataValidation(type='list', formula1='"Y,N"', allow_blank=True); TM.add_data_validation(dv); dv.add('R%d:R%d' % (T0, T1))
TM.conditional_formatting.add('A%d:Q%d' % (T0, T1), FormulaRule(formula=['$D%d<=0' % T0], fill=PatternFill('solid', fgColor='E3F5EA')))
TM.freeze_panes = 'B5'
for col, w in zip('ABCDEFGHIJKLMNOPQR', [26, 7, 8, 8, 10, 10, 11, 8, 7, 7, 9, 10, 10, 10, 8, 8, 11, 11]): TM.column_dimensions[col].width = w
for col in ['T', 'U', 'V', 'W', 'X', 'Y', 'Z', 'AA', 'AB']: TM.column_dimensions[col].width = 8

# ================= AUCTION (main page)
title(A, 'KNPL-7 MEGA AUCTION – BACKUP SHEET (XBID)', 'Prepared from XBID: –', 13)
put(A, 3, 1, 'Check a team ▸', BB, border=False)
put(A, 3, 3, TEAMS[0]['n'], BB, None, F_IN)
labs = ['Places left', 'Points left', 'Max bid now', 'SR room now', 'Con + Dom', 'Rising Stars', 'Apex', 'Dominators']
cols = [4, 6, 7, 11, 12, 17, 14, 13]
for j, (l, cc) in enumerate(zip(labs, cols)):
    put(A, 3, 4 + j, l, Font(name='Arial', size=8, bold=True, color='555555'), None, F_SUB, CEN)
    put(A, 4, 4 + j, '=IFERROR(INDEX(TEAMS!$%s$%d:$%s$%d,MATCH($C$3,TEAMS!$A$%d:$A$%d,0)),"")' % (chr(64 + cc), T0, chr(64 + cc), T1, T0, T1), Font(name='Arial', size=12, bold=True), '#,##0', F_SUB, CEN)
dv = DataValidation(type='list', formula1='=TEAMS!$A$%d:$A$%d' % (T0, T1), allow_blank=True); A.add_data_validation(dv); dv.add('C3')
put(A, 5, 1, 'Fill one row for every player called, in order: Round → Player → SOLD / UNSOLD → Team → Points (How and Cash only for a tie, a given player or Round 4).  GREEN = accepted · RED = not accepted, the reason is shown · GREY = unsold.', GF, border=False)
A.merge_cells('A5:L5'); A.row_dimensions[5].height = 26; A['A5'].alignment = Alignment(wrap_text=True, vertical='center')
hdr(A, 7, ['#', 'Round', 'Player', 'Category', 'SR', 'Opening', 'Result', 'Team', 'Points', 'How', 'Cash ₹ (tie)', 'CHECK (by Rule Book 4A)'], h=32)
hdr(A, 7, ['OK', 'Key', 'P#', 'Grp', 'Cat', 'T#', 'n0', 'p0', 'sr0', 'C0', 'D0', 'DA0', 'RSE0', 'RSC0', 'R0', 'remRSC', 'remRSE', 'remDC', 'remDA', 'remCC', 'remCV', 'Reserve', 'SRres', 'Cap', 'Places', 'MaxBid', 'SRroom', 'Lim', 'Already', 'CashMin'], col=14, h=32)
PI = lambda col: rng('PLAYERS', col, P0, PE)
TI = lambda col: rng('TEAMS', col, T0, T1)
for r in range(N0, N1 + 1):
    up = lambda col: '%s$%d:%s%d' % (col, N0 - 1, col, r - 1)
    put(A, r, 1, r - N0 + 1, GF, None, None, CEN)
    for cc in (2, 3, 7, 8, 9, 10, 11): put(A, r, cc, None, BF, '#,##0' if cc in (9, 11) else None, F_IN)
    put(A, r, 4, '=IF($P%d="","",INDEX(%s,$P%d))' % (r, PI('D'), r), GF)
    put(A, r, 5, '=IF($P%d="","",INDEX(%s,$P%d))' % (r, PI('G'), r), GF, None, None, CEN)
    put(A, r, 6, '=IF($P%d="","",IF(OR($B%d="DOM1",$B%d="RSE1"),INDEX(%s,$P%d),IF(OR($B%d="DOM2",$B%d="RSE2"),INDEX(%s,$P%d),2000)))' % (r, r, r, PI('H'), r, r, r, PI('I'), r), GF, '#,##0')
    L = ('=IF(AND($C{r}="",$G{r}="",$H{r}="",$I{r}=""),"",IF($B{r}="","✖ Choose the round",IF($P{r}="","✖ Choose the player from the list",IF($G{r}="","✖ Choose SOLD or UNSOLD",'
         'IF($G{r}="UNSOLD",IF(OR($H{r}<>"",$I{r}<>""),"✖ Unsold – leave Team and Points empty",IF($AP{r},"✖ Player already in a squad","○ Unsold – moves to the next round")),'
         'IF($H{r}="","✖ Choose the team",IF($S{r}="","✖ Team not in the list",IF($I{r}="","✖ Enter the points",IF($AP{r},"✖ Player already in a squad",'
         'IF($J{r}="Round 4","✔ Round 4 (extra) – accepted",'
         'IF(AND($J{r}<>"Given",$I{r}<$F{r}),"✖ Below the opening bid ("&TEXT($F{r},"#,##0")&")",'
         'IF($AL{r}<=0,"✖ Squad full (14)",'
         'IF($I{r}>$AM{r},"✖ Points reserve – max bid "&TEXT(MAX($AM{r},0),"#,##0"),'
         'IF($E{r}>$AN{r},"✖ Skill Rating cap – room "&$AN{r},'
         'IF(AND(OR($Q{r}="C",$Q{r}="D"),$W{r}+$X{r}+1>MAXTOP),"✖ Max 6 Conqueror + Dominator",'
         'IF(AND($AO{r},$Q{r}="C",$W{r}>=1),"✖ Conqueror limit (1)",'
         'IF(AND($AO{r},$Q{r}="C",$W{r}+$X{r}>=4),"✖ Top-tier limit (4)",'
         'IF(AND($AO{r},$R{r}="DA",$Y{r}>=1),"✖ Dominator Apex limit (1)",'
         'IF(AND($AO{r},$Q{r}="D",$X{r}>=IF($W{r}=0,4,3)),"✖ Dominator limit ("&IF($W{r}=0,4,3)&")",'
         'IF(AND($AO{r},$Q{r}="D",$W{r}+$X{r}>=4),"✖ Top-tier limit (4)",'
         'IF(AND($AO{r},$R{r}="DA",$W{r}=0,$X{r}>=3),"✖ Extra place is for Dominator Core only",'
         'IF(AND($AO{r},$R{r}="RSE",$Z{r}>=7),"✖ Rising Star Elite limit (7)",'
         'IF(AND($AO{r},$R{r}="RSC",$AA{r}>=4),"✖ Rising Star Core limit (4)",'
         'IF(AND($AO{r},$Q{r}="R",$AB{r}>=10),"✖ Rising Star limit (10)",'
         'IF(AND($J{r}="Tie-cash",N($K{r})<$AQ{r}),"✖ Cash offer below ₹"&TEXT($AQ{r},"#,##0"),'
         '"✔ OK – accepted")))))))))))))))))))))))))').format(r=r)
    put(A, r, 12, L, BB)
    H = {}
    H['N'] = '=IF(LEFT($L%d,1)="✔",1,0)' % r
    H['O'] = '=IF($N%d=1,$C%d,"")' % (r, r)
    H['P'] = '=IF($C%d="","",IFERROR(MATCH($C%d,%s,0),""))' % (r, r, PI('B'))
    H['Q'] = '=IF($P%d="","",INDEX(%s,$P%d))' % (r, PI('E'), r)
    H['R'] = '=IF($P%d="","",INDEX(%s,$P%d))' % (r, PI('F'), r)
    H['S'] = '=IF($H%d="","",IFERROR(MATCH($H%d,%s,0),""))' % (r, r, TI('A'))
    cnt = lambda extra='': 'COUNTIFS(%s,$H%d,%s,1%s)' % (up('H'), r, up('N'), extra)
    ini = lambda col: 'INDEX(%s,$S%d)' % (TI(col), r)
    H['T'] = '=IFERROR(%s+%s,0)' % (ini('T'), cnt())
    H['U'] = '=IFERROR(%s+SUMIFS(%s,%s,$H%d,%s,1),0)' % (ini('U'), up('I'), up('H'), r, up('N'))
    H['V'] = '=IFERROR(%s+SUMIFS(%s,%s,$H%d,%s,1),0)' % (ini('V'), up('E'), up('H'), r, up('N'))
    H['W'] = '=IFERROR(%s+%s,0)' % (ini('W'), cnt(',%s,"C"' % up('Q')))
    H['X'] = '=IFERROR(%s+%s,0)' % (ini('X'), cnt(',%s,"D"' % up('Q')))
    H['Y'] = '=IFERROR(%s+%s,0)' % (ini('Y'), cnt(',%s,"DA"' % up('R')))
    H['Z'] = '=IFERROR(%s+%s,0)' % (ini('Z'), cnt(',%s,"RSE"' % up('R')))
    H['AA'] = '=IFERROR(%s+%s,0)' % (ini('AA'), cnt(',%s,"RSC"' % up('R')))
    H['AB'] = '=IFERROR(%s+%s,0)' % (ini('AB'), cnt(',%s,"R"' % up('Q')))
    for col, sh in (('AC', 'RSC'), ('AD', 'RSE'), ('AE', 'DC'), ('AF', 'DA'), ('AG', 'CC'), ('AH', 'CV')):
        H[col] = '=RULES!$H$%d-COUNTIFS(%s,"%s",%s,1)' % (CR[sh], up('R'), sh, up('N'))
    H['AI'] = '=IF($AC{r}>0,RULES!$E$25,IF($AD{r}>0,RULES!$E$24,IF($AE{r}>0,RULES!$E$23,IF($AF{r}>0,RULES!$E$22,IF($AG{r}>0,RULES!$E$21,IF($AH{r}>0,RULES!$E$20,2000))))))'.format(r=r)
    srp = lambda col, sh: 'ROUNDUP((RULES!$I$%d-SUMIFS(%s,%s,"%s",%s,1))/$%s%d,0)' % (CR[sh], up('E'), up('R'), sh, up('N'), col, r)
    H['AJ'] = '=IF($AC{r}>0,{a},IF($AD{r}>0,{b},IF($AE{r}>0,{c},IF($AF{r}>0,{d},IF($AG{r}>0,{e},IF($AH{r}>0,{f},0))))))'.format(r=r, a=srp('AC', 'RSC'), b=srp('AD', 'RSE'), c=srp('AE', 'DC'), d=srp('AF', 'DA'), e=srp('AG', 'CC'), f=srp('AH', 'CV'))
    H['AK'] = '=IFERROR(SRCAP+IF(UPPER(%s)="Y",BONUSPTS,0),SRCAP)' % ini('R')
    H['AL'] = '=SQUAD-$T%d' % r
    H['AM'] = '=PURSE-$U{r}-$AI{r}*MAX($AL{r}-1,0)'.format(r=r)
    H['AN'] = '=$AK{r}-$V{r}-$AJ{r}*MAX($AL{r}-1,0)'.format(r=r)
    H['AO'] = '=OR($B{r}="DOM1",$B{r}="RSE1",AND($B{r}="RSC1",$R{r}="RSC"))'.format(r=r)
    H['AP'] = '=IF($P{r}="",FALSE,OR(INDEX({k},$P{r})<>"",COUNTIF({o},$C{r})>0))'.format(r=r, k=PI('K'), o=up('O'))
    H['AQ'] = '=IF($P%d="",0,INDEX(%s,$P%d))' % (r, PI('J'), r)
    for col, f in H.items():
        x = A[col + str(r)]; x.value = f; x.font = GF
cf = lambda f, color, font=None: FormulaRule(formula=[f], fill=PatternFill('solid', fgColor=color), font=font)
A.conditional_formatting.add('A%d:L%d' % (N0, N1), cf('LEFT($L%d,1)="✔"' % N0, 'C9F2D6'))
A.conditional_formatting.add('A%d:L%d' % (N0, N1), cf('LEFT($L%d,1)="✖"' % N0, 'F9C9C9', Font(name='Arial', bold=True, color='9C1C1C')))
A.conditional_formatting.add('A%d:L%d' % (N0, N1), cf('LEFT($L%d,1)="○"' % N0, 'E2E4EA'))
for col, f1 in (('B', '"DOM1,DOM2,RSE1,RSE2,RSC1,RSC2,R3"'), ('C', '=' + PI('B')), ('G', '"SOLD,UNSOLD"'), ('H', '=' + TI('A')), ('J', '"Bid,Tie-cash,Given,Round 4"')):
    dv = DataValidation(type='list', formula1=f1, allow_blank=True, showErrorMessage=True, errorTitle='Not in the list', error='Please choose from the list.')
    A.add_data_validation(dv); dv.add('%s%d:%s%d' % (col, N0, col, N1))
dv = DataValidation(type='whole', operator='between', formula1='0', formula2='200000', allow_blank=True, showErrorMessage=True, error='Points must be a whole number.'); A.add_data_validation(dv); dv.add('I%d:I%d' % (N0, N1))
A.freeze_panes = 'A8'
for col, w in zip('ABCDEFGHIJKL', [5, 8, 30, 17, 5, 9, 10, 25, 10, 10, 11, 44]): A.column_dimensions[col].width = w
for k in range(14, 44):
    from openpyxl.utils import get_column_letter
    A.column_dimensions[get_column_letter(k)].hidden = True
A.sheet_view.zoomScale = 110

# ================= MY TEAM
title(MY, 'KNPL-7 – my team', 'Choose the team in the yellow box. Everything below follows the AUCTION sheet.', 8)
put(MY, 3, 1, 'Team ▸', BB, border=False); MY.merge_cells('C3:E3'); put(MY, 3, 3, TEAMS[0]['n'], Font(name='Arial', size=13, bold=True), None, F_IN)
dv = DataValidation(type='list', formula1='=' + TI('A'), allow_blank=False); MY.add_data_validation(dv); dv.add('C3')
kp = [('Players', 'C'), ('Places left', 'D'), ('Points left', 'F'), ('Max bid now', 'G'), ('SR left', 'J'), ('SR room now', 'K'), ('Con + Dom (max 6)', 'L'), ('Rising Stars (min 8)', 'Q'), ('Dominators', 'M'), ('Dominator Apex', 'N'), ('RS Elite', 'O'), ('RS Core', 'P')]
for j, (l, col) in enumerate(kp):
    rr = 5 + j // 4 * 2; cc = 1 + (j % 4) * 2
    put(MY, rr, cc, l, Font(name='Arial', size=8, bold=True, color='555555'), None, F_SUB, CEN); MY.merge_cells(start_row=rr, start_column=cc, end_row=rr, end_column=cc + 1)
    put(MY, rr + 1, cc, '=IFERROR(INDEX(%s,MATCH($C$3,%s,0)),"")' % (TI(col), TI('A')), Font(name='Arial', size=14, bold=True), '#,##0', None, CEN); MY.merge_cells(start_row=rr + 1, start_column=cc, end_row=rr + 1, end_column=cc + 1)
hdr(MY, 12, ['#', 'Player', 'Category', 'SR', 'Points', 'How'])
for k in range(1, 17):
    r = 12 + k; m = 'MATCH(%d,%s,0)' % (k, PI('R'))
    put(MY, r, 1, k, GF, None, None, CEN)
    put(MY, r, 2, '=IFERROR(INDEX(%s,%s),"")' % (PI('C'), m)); put(MY, r, 3, '=IFERROR(INDEX(%s,%s),"")' % (PI('D'), m))
    put(MY, r, 4, '=IFERROR(INDEX(%s,%s),"")' % (PI('G'), m), al=CEN); put(MY, r, 5, '=IFERROR(INDEX(%s,%s),"")' % (PI('O'), m), fmt='#,##0')
    put(MY, r, 6, '=IFERROR(INDEX(%s,%s),"")' % (PI('P'), m))
for col, w in zip('ABCDEFGH', [12, 26, 18, 10, 12, 12, 12, 12]): MY.column_dimensions[col].width = w

# ================= READ ME
title(RM, 'How to use this backup sheet', 'For the auctioneer and the 16 teams – when XBID or the Wi-Fi has a problem.', 3)
steps = [('When to use', 'Only if XBID or the venue Wi-Fi stops working. The auction goes on with paddles; results are written in the AUCTION sheet.'),
         ('1. Get the latest copy', 'Auctioneer: XBID Auctioneer page → 🛟 Safety → ⬇ Backup Excel. It already holds owners, drafted players and every result so far. Teams: Team page → 💡 Insights → ⬇ My Excel.'),
         ('2. Open it', 'Excel, Google Sheets or the Excel app on a phone. Yellow cells are for typing; everything else is worked out.'),
         ('3. One row per player called', 'On the next empty row of the AUCTION sheet: Round → Player (from the list) → SOLD or UNSOLD → Team → Points. How and Cash ₹ only for a tie (Tie-cash), a given player (Given) or Round 4.'),
         ('4. Read the colour', 'GREEN = accepted by the rules. RED = not accepted – the reason is in the CHECK column (points reserve, SR cap, category limit…). Fix the row or ask the team to bid again. GREY = unsold.'),
         ('5. Check a team', 'AUCTION top: choose a team to see its places, points, max bid and SR room. TEAMS sheet: all 16 teams. MY TEAM sheet: one team\'s squad.'),
         ('6. Back to XBID', 'When XBID works again: Auctioneer page → 🛟 Safety → ⬆ Load Excel → choose this file. XBID re-checks every row, shows a summary and asks before it replaces the auction state. Then continue bidding on XBID.'),
         ('Keep in mind', 'Only green rows count. Never delete or reorder earlier rows – the checks depend on the order of the results. Owners and drafted players cannot be changed.')]
for i, (a, b) in enumerate(steps):
    put(RM, 4 + i, 1, a, BB, al=Alignment(vertical='top', wrap_text=True)); put(RM, 4 + i, 2, b, BF, al=Alignment(vertical='top', wrap_text=True)); RM.row_dimensions[4 + i].height = 46
RM.column_dimensions['A'].width = 26; RM.column_dimensions['B'].width = 110

wb.save(OUT); print('saved', OUT)
