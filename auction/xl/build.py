"""Builds auction/xl/KNPL7-auction-backup.xlsx (+ xl/map.json) – the Excel backup of the XBID auction.
   ROUND 1 lists all 248 players (owners / drafted fixed); a player marked UNSOLD moves to the next round sheet:
     Dominator / RS Elite: ROUND 1 → ROUND 2 → RSC ROUND 1 → RSC ROUND 2 → FINAL ROUND
     RS Core:              ROUND 1 → ROUND 2 → FINAL ROUND
   Every SOLD row is checked by Rule Book 4A in auction order (hidden CALC sheet = the XBID engine's checks)."""
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.formatting.rule import FormulaRule
from openpyxl.worksheet.datavalidation import DataValidation
from openpyxl.workbook.defined_name import DefinedName
from openpyxl.utils import get_column_letter as CL

ROOT = '/home/claude/knpl7/auction/'
OUT = sys.argv[1] if len(sys.argv) > 1 else ROOT + 'xl/KNPL7-auction-backup.xlsx'
D = json.load(open(ROOT + 'data.json'))
CAT = [('Conqueror Vanguard', 'C', 'CV', 12000, 10000, 10000), ('Conqueror Core', 'C', 'CC', 10000, 8000, 8000),
       ('Dominator Apex', 'D', 'DA', 8000, 6000, 6000), ('Dominator Core', 'D', 'DC', 6000, 4000, 4000),
       ('Rising Star Elite', 'R', 'RSE', 4000, 2000, 2000), ('Rising Star Core', 'R', 'RSC', 2000, 2000, 1000)]
CI = {c[0]: c for c in CAT}; CR = {c[2]: 20 + i for i, c in enumerate(CAT)}
SHEETS = ['ROUND 1', 'ROUND 2', 'RSC ROUND 1', 'RSC ROUND 2', 'FINAL ROUND']
STEPNAME = {'DOM1': 'Dominator – 1st round', 'DOM2': 'Dominator – 2nd round', 'RSE1': 'Rising Star Elite – 1st round', 'RSE2': 'Rising Star Elite – 2nd round',
            'RSC1': 'Rising Star Core + all unsold', 'RSC2': 'Rising Star Core – 2nd round', 'R3': 'Round 3 – teams short of 14'}
ORDER = ['DOM1', 'DOM2', 'RSE1', 'RSE2', 'RSC1', 'RSC2', 'R3']
def kind(p): s = CI[p['c']][2]; return 'RSC' if s == 'RSC' else ('RSE' if s == 'RSE' else 'DOM')
def step_of(p, k):
    kd = kind(p)
    if kd == 'RSC': return {1: 'RSC1', 2: 'RSC2', 5: 'R3'}.get(k)
    return {1: kd + '1', 2: kd + '2', 3: 'RSC1', 4: 'RSC2', 5: 'R3'}[k]
def opening(p, step):
    c = CI[p['c']]
    return c[3] if step in ('DOM1', 'RSE1') else c[4] if step in ('DOM2', 'RSE2') else 2000
init = {}
for t in D['teams']:
    for x in t['init']: init[x['id']] = (t['n'], x['role'], x['pt'])
GR = {'C': 0, 'D': 0}
def okey(p): return ({'DOM': 0, 'RSE': 1, 'RSC': 2}[kind(p)], -p['s'], p['id'])
POOL = sorted([p for p in D['players'] if p['id'] not in init], key=okey)
INIT = [next(p for p in D['players'] if p['id'] == x['id']) for t in D['teams'] for x in t['init']]
PX = {p['id']: p for p in D['players']}
def label(p): return '%s (%s)' % (p['n'], p['id'][-4:])
TEAMS = D['teams']; T0 = 5; T1 = T0 + len(TEAMS) - 1
NPOOL = len(POOL)
# PLAYERS rows: pool (calling order) then owners / drafted
PLR = {}; P0 = 4
for i, p in enumerate(POOL + INIT): PLR[p['id']] = P0 + i
PE = P0 + len(POOL) + len(INIT) - 1
# ROUND sheets: first data row 8; capacity
R0 = 8
CAP = {1: NPOOL + len(INIT), 2: NPOOL, 3: sum(kind(p) != 'RSC' for p in POOL), 4: sum(kind(p) != 'RSC' for p in POOL), 5: NPOOL}
S1ROW = {p['id']: R0 + i for i, p in enumerate(POOL)}
S1INIT = {p['id']: R0 + NPOOL + 1 + i for i, p in enumerate(INIT)}   # one blank heading row between
# CALC slots in auction order
SLOTS = []
for st in ORDER:
    mem = []
    for p in POOL:
        for k in (1, 2, 3, 4, 5):
            if step_of(p, k) == st: mem.append((p, k))
    mem.sort(key=lambda x: (-x[0]['s'], x[0]['id']))
    SLOTS += [(p, k, st) for p, k in mem]
C0 = 4; C1 = C0 + len(SLOTS) - 1
json.dump({'sheets': SHEETS, 'r0': R0, 's1row': S1ROW, 'order': [p['id'] for p in POOL], 'slots': [[p['id'], k, st] for p, k, st in SLOTS]}, open(ROOT + 'xl/map.json', 'w'))

NAVY = '1C2B5A'
thin = Side(style='thin', color='D8DDE8'); BOX = Border(left=thin, right=thin, top=thin, bottom=thin)
F_IN = PatternFill('solid', fgColor='FFF7DC'); F_HD = PatternFill('solid', fgColor=NAVY); F_SUB = PatternFill('solid', fgColor='E8EEF8'); F_CALC = PatternFill('solid', fgColor='F4F6FA'); F_FIX = PatternFill('solid', fgColor='E6EEFF')
HF = Font(name='Arial', bold=True, color='FFFFFF', size=10); BF = Font(name='Arial', size=10); BB = Font(name='Arial', size=10, bold=True); GF = Font(name='Arial', size=9, color='777777')
CEN = Alignment(horizontal='center', vertical='center')
def hdr(ws, row, labels, col=1, h=30):
    for j, l in enumerate(labels):
        c = ws.cell(row, col + j, l); c.fill = F_HD; c.font = HF; c.alignment = Alignment(horizontal='center', vertical='center', wrap_text=True); c.border = BOX
    ws.row_dimensions[row].height = h
def title(ws, text, sub, span):
    ws.merge_cells(start_row=1, start_column=1, end_row=1, end_column=span)
    c = ws.cell(1, 1, text); c.font = Font(name='Arial', bold=True, size=15, color='FFFFFF'); c.fill = F_HD; c.alignment = Alignment(vertical='center', indent=1); ws.row_dimensions[1].height = 30
    ws.merge_cells(start_row=2, start_column=1, end_row=2, end_column=span)
    c = ws.cell(2, 1, sub); c.font = Font(name='Arial', size=10, italic=True, color=NAVY); c.alignment = Alignment(vertical='center', indent=1)
def put(ws, r, c, v, font=BF, fmt=None, fill=None, al=None, border=True):
    x = ws.cell(r, c, v); x.font = font
    if fmt: x.number_format = fmt
    if fill: x.fill = fill
    if al: x.alignment = al
    if border: x.border = BOX
    return x
def rng(sheet, col, a, b): return "'%s'!$%s$%d:$%s$%d" % (sheet, col, a, col, b)

wb = Workbook(); wb.calculation.fullCalcOnLoad = True
WS = [wb.active]; WS[0].title = SHEETS[0]
for n in SHEETS[1:]: WS.append(wb.create_sheet(n))
TM = wb.create_sheet('TEAMS'); MY = wb.create_sheet('MY TEAM'); PS = wb.create_sheet('PLAYERS'); R = wb.create_sheet('RULES'); RM = wb.create_sheet('READ ME'); CA = wb.create_sheet('CALC')

# ================= RULES
title(R, 'KNPL-7 Mega Auction – rules used by this sheet (Rule Book Rev. 4A)', 'Every check in the round sheets uses these values – the same rules as XBID.', 12)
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
OKR = rng('CALC', 'Q', C0, C1)
for i, (n, g, s, bp, r2, pr) in enumerate(CAT):
    r = 20 + i
    for j, v in enumerate([n, g, s, bp, r2, pr]): put(R, r, 2 + j, v, fmt='#,##0' if j >= 3 else None)
    put(R, r, 8, sum(1 for p in POOL if p['c'] == n), fmt='#,##0'); put(R, r, 9, sum(p['s'] for p in POOL if p['c'] == n), fmt='#,##0')
    put(R, r, 10, '=COUNTIFS(%s,D%d,%s,1)' % (rng('CALC', 'L', C0, C1), r, OKR), fmt='#,##0')
    put(R, r, 11, '=H%d-J%d' % (r, r), fmt='#,##0')
    put(R, r, 12, '=I%d-SUMIFS(%s,%s,D%d,%s,1)' % (r, rng('CALC', 'M', C0, C1), rng('CALC', 'L', C0, C1), r, OKR), fmt='#,##0')
put(R, 27, 2, 'Points reserve for each other empty place, now (Rule 6.3: base point of the lowest category still available)', BB)
put(R, 27, 3, '=IF(K25>0,E25,IF(K24>0,E24,IF(K23>0,E23,IF(K22>0,E22,IF(K21>0,E21,IF(K20>0,E20,2000))))))', BB, '#,##0', F_SUB)
put(R, 28, 2, 'Skill Rating kept for each other empty place, now (average SR of the lowest category still available)', BB)
put(R, 28, 3, '=IF(K25>0,ROUNDUP(L25/K25,0),IF(K24>0,ROUNDUP(L24/K24,0),IF(K23>0,ROUNDUP(L23/K23,0),IF(K22>0,ROUNDUP(L22/K22,0),IF(K21>0,ROUNDUP(L21/K21,0),IF(K20>0,ROUNDUP(L20/K20,0),0))))))', BB, '#,##0', F_SUB)
hdr(R, 30, ['Sheet', 'Who is listed', 'Round (XBID)', 'Round limits', 'Opening bid'], col=2)
rr = [('ROUND 1', 'All players (owners and drafted fixed)', 'DOM1 / RSE1 / RSC1', 'All 1st-round limits (RS Core: RS Core 4, Rising Stars 10)', 'Base point of the category'),
      ('ROUND 2', 'Unsold in ROUND 1', 'DOM2 / RSE2 / RSC2', 'No round limits', 'Dominator / RS Elite: 2nd-round opening · RS Core: 2,000'),
      ('RSC ROUND 1', 'Dominators and RS Elite unsold in ROUND 2', 'RSC1 (Rising Star Core + all unsold)', 'No round limits for these players', '2,000'),
      ('RSC ROUND 2', 'Unsold in RSC ROUND 1', 'RSC2', 'No round limits', '2,000'),
      ('FINAL ROUND', 'Unsold in RSC ROUND 2, and RS Core unsold in ROUND 2', 'R3 (teams short of 14)', 'No round limits', '2,000')]
for i, row in enumerate(rr):
    for j, v in enumerate(row): put(R, 31 + i, 2 + j, v, al=Alignment(wrap_text=True, vertical='top'))
    R.row_dimensions[31 + i].height = 28
hdr(R, 38, ['Current bid', 'Next bid adds'], col=2)
for i, (a, b) in enumerate([('below 4,000', 100), ('4,000 – 5,999', 200), ('6,000 – 7,999', 250), ('8,000 – 9,999', 400), ('10,000 and above', 500)]):
    put(R, 39 + i, 2, a); put(R, 39 + i, 3, b, fmt='#,##0')
notes = ['Every bid must leave enough points for the other empty places (points reserve, Rule 6.3) and enough Skill Rating room (team SR cap).',
         'Tie (Rule 9.3): if a team can only match the bid, the auctioneer re-opens for all eligible teams, or holds a 3-minute closed cash bid among the tied teams (minimum = cash minimum of the category). The player goes at the tied points – write How = Tie-cash and the cash ₹.',
         'Equal cash offers → one more round → draw of lots. A tied team that sends no offer is treated as not wanting the player.',
         'Owners and drafted players are fixed in their teams and cannot be changed.',
         'The sheet checks the sales in auction order: Dominator 1st round → Dominator 2nd round → RS Elite 1st → RS Elite 2nd → RS Core + all unsold → RS Core 2nd → final round; inside a round, by Skill Rating (highest first), as XBID calls them.']
put(R, 45, 2, 'Notes', BB, border=False)
for i, t in enumerate(notes):
    R.merge_cells(start_row=46 + i, start_column=2, end_row=46 + i, end_column=12); c = R.cell(46 + i, 2, '• ' + t); c.font = BF; c.alignment = Alignment(wrap_text=True, vertical='top'); R.row_dimensions[46 + i].height = 30
R.column_dimensions['A'].width = 2; R.column_dimensions['B'].width = 52; R.column_dimensions['C'].width = 30; R.column_dimensions['D'].width = 26; R.column_dimensions['E'].width = 34; R.column_dimensions['F'].width = 30
for col in 'GHIJKL': R.column_dimensions[col].width = 13

# ================= PLAYERS (with each player's result in every round sheet)
title(PS, 'KNPL-7 – all players', 'Status comes from the round sheets (accepted rows only). Owners and drafted players are fixed.', 18)
base = ['Reg ID', 'Player', 'Name', 'Category', 'Group', 'Short', 'SR', 'Opening 1st round', 'Opening 2nd round', 'Cash min ₹', 'Initial team', 'Initial role', 'Initial points', 'Sold to', 'Points', 'Status', 'Team now', 'MY TEAM #']
blk = []
for k in range(1, 6): blk += ['In %s' % SHEETS[k - 1], '# in sheet', 'Result', 'Team', 'Points', 'How', 'Cash']
hdr(PS, 3, base + blk, h=40)
BC = {}   # (k, field) -> column letter
fields = ['elig', 'rank', 'res', 'team', 'pts', 'how', 'cash']
for k in range(1, 6):
    for j, f in enumerate(fields): BC[(k, f)] = CL(19 + (k - 1) * 7 + j)
LASTC = CL(19 + 35 - 1)
SHR = {k: R0 + CAP[k] - 1 for k in range(1, 6)}
INP = {'res': 'H', 'team': 'I', 'pts': 'J', 'how': 'K', 'cash': 'L'}
OKK = rng('CALC', 'R', C0, C1)
for p in POOL + INIT:
    r = PLR[p['id']]; c = CI[p['c']]; it = init.get(p['id'])
    vals = [p['id'], label(p), p['n'], p['c'], c[1], c[2], p['s'], c[3], c[4], c[5], it[0] if it else None, it[1] if it else None, it[2] if it else None]
    for j, v in enumerate(vals): put(PS, r, 1 + j, v, fmt='#,##0' if j in (7, 8, 9, 12) else None)
    put(PS, r, 14, '=IF(K%d<>"","",IFERROR(INDEX(%s,MATCH(A%d,%s,0)),""))' % (r, rng('CALC', 'G', C0, C1), r, OKK), fill=F_CALC)
    put(PS, r, 15, '=IF(K%d<>"",M%d,IFERROR(INDEX(%s,MATCH(A%d,%s,0)),""))' % (r, r, rng('CALC', 'H', C0, C1), r, OKK), fmt='#,##0', fill=F_CALC)
    put(PS, r, 16, '=IF(K{r}<>"",L{r},IF(N{r}<>"","Sold",IF(OR({u}),"Unsold – still available","Available")))'.format(r=r, u=','.join('%s%d="UNSOLD"' % (BC[(k, 'res')], r) for k in range(1, 6))), fill=F_CALC)
    put(PS, r, 17, '=IF(K%d<>"",K%d,N%d)' % (r, r, r), fill=F_CALC)
    put(PS, r, 18, "=IF(AND(Q%d<>\"\",Q%d='MY TEAM'!$C$3),COUNTIF(Q$%d:Q%d,'MY TEAM'!$C$3),\"\")" % (r, r, P0, r), fill=F_CALC)
    if it: continue
    kd = kind(p)
    for k in range(1, 6):
        e, rk = BC[(k, 'elig')], BC[(k, 'rank')]
        if k == 1: el = 'TRUE'
        elif k == 2: el = '%s%d="UNSOLD"' % (BC[(1, 'res')], r)
        elif k == 3: el = 'AND(F%d<>"RSC",%s%d="UNSOLD")' % (r, BC[(2, 'res')], r)
        elif k == 4: el = '%s%d="UNSOLD"' % (BC[(3, 'res')], r)
        else: el = 'OR(AND(F{r}<>"RSC",{a}{r}="UNSOLD"),AND(F{r}="RSC",{b}{r}="UNSOLD"))'.format(r=r, a=BC[(4, 'res')], b=BC[(2, 'res')])
        PS['%s%d' % (e, r)] = '=' + el
        if k == 1: PS['%s%d' % (rk, r)] = S1ROW[p['id']] - R0 + 1
        else: PS['%s%d' % (rk, r)] = '=IF(%s%d,COUNTIF(%s$%d:%s%d,TRUE),"")' % (e, r, e, P0, e, r)
        for f, col in INP.items():
            if k == 1: ref = "'%s'!%s%d" % (SHEETS[0], col, S1ROW[p['id']])
            else: ref = 'INDEX(%s,%s%d)' % (rng(SHEETS[k - 1], col, R0, SHR[k]), rk, r)
            PS['%s%d' % (BC[(k, f)], r)] = '=IF(%s%d="","",IF(%s="","",%s))' % (rk, r, ref, ref) if k > 1 else '=IF(%s="","",%s)' % (ref, ref)
    for k in range(1, 6):
        for f in fields: PS['%s%d' % (BC[(k, f)], r)].font = GF
PS.freeze_panes = 'C4'
for col, w in zip('ABCDEFGHIJKLMNOPQR', [12, 30, 24, 18, 7, 7, 6, 10, 10, 10, 22, 10, 10, 22, 9, 20, 22, 8]): PS.column_dimensions[col].width = w
PS.auto_filter.ref = 'A3:R%d' % PE

# ================= CALC (hidden): one row per possible sale, in auction order – the XBID checks
hdr(CA, 3, ['Key', 'Reg ID', 'Sheet', 'Round', 'PLAYERS row', 'Result', 'Team', 'Points', 'How', 'Cash', 'Grp', 'Short', 'SR', 'Opening', 'Cash min', 'CHECK', 'OK', 'OK id',
            'T#', 'n0', 'p0', 'sr0', 'C0', 'D0', 'DA0', 'RSE0', 'RSC0', 'R0', 'remRSC', 'remRSE', 'remDC', 'remDA', 'remCC', 'remCV', 'Reserve', 'SRres', 'Cap', 'Places', 'MaxBid', 'SRroom', 'Lim'])
TI = lambda col: rng('TEAMS', col, T0, T1)
NXT = {1: 'ROUND 2', 2: 'RSC ROUND 1', 3: 'RSC ROUND 2', 4: 'FINAL ROUND', 5: '–'}
for i, (p, k, st) in enumerate(SLOTS):
    r = C0 + i; pr = PLR[p['id']]; c = CI[p['c']]
    up = lambda col: '$%s$%d:%s%d' % (col, C0 - 1, col, r - 1)
    nxt = 'FINAL ROUND' if (kind(p) == 'RSC' and k == 2) else NXT[k]
    vals = [p['id'] + '|' + str(k), p['id'], k, st, pr]
    for j, v in enumerate(vals): CA.cell(r, 1 + j, v)
    for j, f in enumerate(['res', 'team', 'pts', 'how', 'cash']): CA.cell(r, 6 + j, '=PLAYERS!%s%d' % (BC[(k, f)], pr))
    for j, v in enumerate([c[1], c[2], p['s'], opening(p, st), c[5]]): CA.cell(r, 11 + j, v)
    lim = 'TRUE' if st in ('DOM1', 'RSE1') or (st == 'RSC1' and kind(p) == 'RSC') else 'FALSE'
    CA['AO%d' % r] = '=' + lim
    S = '$F{r}="SOLD"'.format(r=r)
    CA['S%d' % r] = '=IF($G%d="","",IFERROR(MATCH($G%d,%s,0),""))' % (r, r, TI('A'))
    cnt = lambda extra='': 'COUNTIFS(%s,$G%d,%s,1%s)' % (up('G'), r, up('Q'), extra)
    ini = lambda col: 'INDEX(%s,$S%d)' % (TI(col), r)
    g = lambda f: '=IF(AND(%s,$S%d<>""),IFERROR(%s,0),0)' % (S, r, f)
    CA['T%d' % r] = g('%s+%s' % (ini('T'), cnt()))
    CA['U%d' % r] = g('%s+SUMIFS(%s,%s,$G%d,%s,1)' % (ini('U'), up('H'), up('G'), r, up('Q')))
    CA['V%d' % r] = g('%s+SUMIFS(%s,%s,$G%d,%s,1)' % (ini('V'), up('M'), up('G'), r, up('Q')))
    CA['W%d' % r] = g('%s+%s' % (ini('W'), cnt(',%s,"C"' % up('K'))))
    CA['X%d' % r] = g('%s+%s' % (ini('X'), cnt(',%s,"D"' % up('K'))))
    CA['Y%d' % r] = g('%s+%s' % (ini('Y'), cnt(',%s,"DA"' % up('L'))))
    CA['Z%d' % r] = g('%s+%s' % (ini('Z'), cnt(',%s,"RSE"' % up('L'))))
    CA['AA%d' % r] = g('%s+%s' % (ini('AA'), cnt(',%s,"RSC"' % up('L'))))
    CA['AB%d' % r] = g('%s+%s' % (ini('AB'), cnt(',%s,"R"' % up('K'))))
    for col, sh in (('AC', 'RSC'), ('AD', 'RSE'), ('AE', 'DC'), ('AF', 'DA'), ('AG', 'CC'), ('AH', 'CV')):
        CA['%s%d' % (col, r)] = '=IF(%s,RULES!$H$%d-COUNTIFS(%s,"%s",%s,1),0)' % (S, CR[sh], up('L'), sh, up('Q'))
    CA['AI%d' % r] = '=IF($AC{r}>0,RULES!$E$25,IF($AD{r}>0,RULES!$E$24,IF($AE{r}>0,RULES!$E$23,IF($AF{r}>0,RULES!$E$22,IF($AG{r}>0,RULES!$E$21,IF($AH{r}>0,RULES!$E$20,2000))))))'.format(r=r)
    srp = lambda col, sh: 'ROUNDUP((RULES!$I$%d-SUMIFS(%s,%s,"%s",%s,1))/$%s%d,0)' % (CR[sh], up('M'), up('L'), sh, up('Q'), col, r)
    CA['AJ%d' % r] = '=IF(NOT({S}),0,IF($AC{r}>0,{a},IF($AD{r}>0,{b},IF($AE{r}>0,{c},IF($AF{r}>0,{d},IF($AG{r}>0,{e},IF($AH{r}>0,{f},0)))))))'.format(S=S, r=r, a=srp('AC', 'RSC'), b=srp('AD', 'RSE'), c=srp('AE', 'DC'), d=srp('AF', 'DA'), e=srp('AG', 'CC'), f=srp('AH', 'CV'))
    CA['AK%d' % r] = '=IFERROR(SRCAP+IF(UPPER(%s)="Y",BONUSPTS,0),SRCAP)' % ini('R')
    CA['AL%d' % r] = '=SQUAD-$T%d' % r
    CA['AM%d' % r] = '=PURSE-$U{r}-$AI{r}*MAX($AL{r}-1,0)'.format(r=r)
    CA['AN%d' % r] = '=$AK{r}-$V{r}-$AJ{r}*MAX($AL{r}-1,0)'.format(r=r)
    CA['P%d' % r] = ('=IF($F{r}="","",IF($F{r}="UNSOLD",IF(OR($G{r}<>"",$H{r}<>""),"✖ Unsold – leave Team and Points empty","○ Unsold – moves to {nx}"),IF($F{r}<>"SOLD","✖ Write SOLD or UNSOLD",'
                     'IF($G{r}="","✖ Choose the team",IF($S{r}="","✖ Team not in the list",IF($H{r}="","✖ Enter the points",'
                     'IF($I{r}="Round 4","✔ Round 4 (extra) – accepted",'
                     'IF(AND($I{r}<>"Given",$H{r}<$N{r}),"✖ Below the opening bid ("&TEXT($N{r},"#,##0")&")",'
                     'IF($AL{r}<=0,"✖ Squad full (14)",'
                     'IF($H{r}>$AM{r},"✖ Points reserve – max bid "&TEXT(MAX($AM{r},0),"#,##0"),'
                     'IF($M{r}>$AN{r},"✖ Skill Rating cap – room "&$AN{r},'
                     'IF(AND(OR($K{r}="C",$K{r}="D"),$W{r}+$X{r}+1>MAXTOP),"✖ Max 6 Conqueror + Dominator",'
                     'IF(AND($AO{r},$K{r}="C",$W{r}>=1),"✖ Conqueror limit (1)",'
                     'IF(AND($AO{r},$K{r}="C",$W{r}+$X{r}>=4),"✖ Top-tier limit (4)",'
                     'IF(AND($AO{r},$L{r}="DA",$Y{r}>=1),"✖ Dominator Apex limit (1)",'
                     'IF(AND($AO{r},$K{r}="D",$X{r}>=IF($W{r}=0,4,3)),"✖ Dominator limit ("&IF($W{r}=0,4,3)&")",'
                     'IF(AND($AO{r},$K{r}="D",$W{r}+$X{r}>=4),"✖ Top-tier limit (4)",'
                     'IF(AND($AO{r},$L{r}="DA",$W{r}=0,$X{r}>=3),"✖ Extra place is for Dominator Core only",'
                     'IF(AND($AO{r},$L{r}="RSE",$Z{r}>=7),"✖ Rising Star Elite limit (7)",'
                     'IF(AND($AO{r},$L{r}="RSC",$AA{r}>=4),"✖ Rising Star Core limit (4)",'
                     'IF(AND($AO{r},$K{r}="R",$AB{r}>=10),"✖ Rising Star limit (10)",'
                     'IF(AND($I{r}="Tie-cash",N($J{r})<$O{r}),"✖ Cash offer below ₹"&TEXT($O{r},"#,##0"),'
                     '"✔ OK – accepted"))))))))))))))))))))))').format(r=r, nx=nxt)
    CA['Q%d' % r] = '=IF(LEFT($P%d,1)="✔",1,0)' % r
    CA['R%d' % r] = '=IF($Q%d=1,$B%d,"")' % (r, r)
CA.sheet_state = 'hidden'

# ================= TEAMS
title(TM, 'KNPL-7 – teams right now', 'Counts include owners, drafted players and every accepted (green) row of the round sheets.', 18)
hdr(TM, 4, ['Team', 'Code', 'Players', 'Places left', 'Points used', 'Points left', 'Max bid now', 'SR used', 'SR cap', 'SR left', 'SR room now', 'Con + Dom (max 6)', 'Dominators', 'Dominator Apex', 'RS Elite', 'RS Core', 'Rising Stars (min 8)', '+25 bonus used (Y/N)'], h=44)
hdr(TM, 4, ['Init players', 'Init points', 'Init SR', 'Init C', 'Init D', 'Init DA', 'Init RSE', 'Init RSC', 'Init R'], col=20, h=44)
ac = lambda col: rng('CALC', col, C0, C1)
for i, t in enumerate(TEAMS):
    r = T0 + i; ids = [x['id'] for x in t['init']]; cs = [CI[PX[x]['c']] for x in ids]
    iv = [len(ids), sum(x['pt'] for x in t['init']), sum(PX[x]['s'] for x in ids), sum(c[1] == 'C' for c in cs), sum(c[1] == 'D' for c in cs), sum(c[2] == 'DA' for c in cs), sum(c[2] == 'RSE' for c in cs), sum(c[2] == 'RSC' for c in cs), sum(c[1] == 'R' for c in cs)]
    for j, v in enumerate(iv): put(TM, r, 20 + j, v, GF, '#,##0')
    put(TM, r, 1, t['n'], BB); put(TM, r, 2, t['c'])
    cnt = lambda extra='': 'COUNTIFS(%s,$A%d,%s,1%s)' % (ac('G'), r, ac('Q'), extra)
    put(TM, r, 3, '=T%d+%s' % (r, cnt()), BB, '#,##0', F_CALC, CEN)
    put(TM, r, 4, '=SQUAD-C%d' % r, BF, '#,##0', F_CALC, CEN)
    put(TM, r, 5, '=U%d+SUMIFS(%s,%s,$A%d,%s,1)' % (r, ac('H'), ac('G'), r, ac('Q')), BF, '#,##0', F_CALC)
    put(TM, r, 6, '=PURSE-E%d' % r, BB, '#,##0', F_CALC)
    put(TM, r, 7, '=F%d-RULES!$C$27*MAX(D%d-1,0)' % (r, r), BB, '#,##0', F_CALC)
    put(TM, r, 8, '=V%d+SUMIFS(%s,%s,$A%d,%s,1)' % (r, ac('M'), ac('G'), r, ac('Q')), BF, '#,##0', F_CALC, CEN)
    put(TM, r, 9, '=SRCAP+IF(UPPER(R%d)="Y",BONUSPTS,0)' % r, BF, '#,##0', F_CALC, CEN)
    put(TM, r, 10, '=I%d-H%d' % (r, r), BF, '#,##0', F_CALC, CEN)
    put(TM, r, 11, '=J%d-RULES!$C$28*MAX(D%d-1,0)' % (r, r), BB, '#,##0', F_CALC, CEN)
    put(TM, r, 12, '=W%d+X%d+%s+%s' % (r, r, cnt(',%s,"C"' % ac('K')), cnt(',%s,"D"' % ac('K'))), BF, None, F_CALC, CEN)
    put(TM, r, 13, '=X%d+%s' % (r, cnt(',%s,"D"' % ac('K'))), BF, None, F_CALC, CEN)
    put(TM, r, 14, '=Y%d+%s' % (r, cnt(',%s,"DA"' % ac('L'))), BF, None, F_CALC, CEN)
    put(TM, r, 15, '=Z%d+%s' % (r, cnt(',%s,"RSE"' % ac('L'))), BF, None, F_CALC, CEN)
    put(TM, r, 16, '=AA%d+%s' % (r, cnt(',%s,"RSC"' % ac('L'))), BF, None, F_CALC, CEN)
    put(TM, r, 17, '=AB%d+%s' % (r, cnt(',%s,"R"' % ac('K'))), BF, None, F_CALC, CEN)
    put(TM, r, 18, 'N', BB, None, F_IN, CEN)
TM.cell(T1 + 2, 1, 'Max bid now = points left minus the reserve for the other empty places (Rule 6.3). SR room now = SR left minus the SR kept for the other empty places. Type Y in the last column if the team has used its +25 bonus.').font = GF
dv = DataValidation(type='list', formula1='"Y,N"', allow_blank=True); TM.add_data_validation(dv); dv.add('R%d:R%d' % (T0, T1))
TM.freeze_panes = 'B5'
for col, w in zip('ABCDEFGHIJKLMNOPQR', [26, 7, 8, 8, 10, 10, 11, 8, 7, 7, 9, 10, 10, 10, 8, 8, 11, 11]): TM.column_dimensions[col].width = w

# ================= ROUND sheets
cf = lambda f, color, font=None: FormulaRule(formula=[f], fill=PatternFill('solid', fgColor=color), font=font)
SUBS = {1: 'All 248 players. Fill Result, Team and Points against each player as he is sold (owners and drafted players are fixed at the bottom). UNSOLD players move to ROUND 2.',
        2: 'Players unsold in ROUND 1 appear here by themselves. Dominators / RS Elite unsold here move to RSC ROUND 1; RS Core unsold here move to FINAL ROUND.',
        3: 'Dominators and RS Elite unsold in ROUND 2 (the Rising Star Core + all unsold round). Unsold here move to RSC ROUND 2.',
        4: 'Players unsold in RSC ROUND 1. Unsold here move to FINAL ROUND.',
        5: 'Last chance – teams short of 14 (unsold in RSC ROUND 2, and RS Core unsold in ROUND 2).'}
for k in range(1, 6):
    ws = WS[k - 1]
    title(ws, 'KNPL-7 MEGA AUCTION – %s' % SHEETS[k - 1], SUBS[k], 13)
    put(ws, 3, 1, 'Check a team ▸', BB, border=False); put(ws, 3, 3, TEAMS[0]['n'], BB, None, F_IN)
    for (l, cc), (c1, c2) in zip(zip(['Places left', 'Points left', 'Max bid now', 'SR room now', 'Con + Dom', 'Rising Stars', 'Apex', 'Dominators'], [4, 6, 7, 11, 12, 17, 14, 13]), [(4, 4), (5, 6), (7, 8), (9, 9), (10, 10), (11, 11), (12, 12), (13, 13)]):
        put(ws, 3, c1, l, Font(name='Arial', size=8, bold=True, color='555555'), None, F_SUB, CEN)
        put(ws, 4, c1, '=IFERROR(INDEX(TEAMS!$%s$%d:$%s$%d,MATCH($C$3,TEAMS!$A$%d:$A$%d,0)),"")' % (CL(cc), T0, CL(cc), T1, T0, T1), Font(name='Arial', size=12, bold=True), '#,##0', F_SUB, CEN)
        if c2 > c1: ws.merge_cells(start_row=3, start_column=c1, end_row=3, end_column=c2); ws.merge_cells(start_row=4, start_column=c1, end_row=4, end_column=c2)
    d = DataValidation(type='list', formula1='=' + TI('A'), allow_blank=True); ws.add_data_validation(d); d.add('C3')
    put(ws, 5, 1, 'GREEN = accepted by Rule Book 4A · RED = not accepted, the reason is in CHECK · GREY = unsold (moves to the next sheet) · BLUE = owner / drafted (fixed).', GF, border=False)
    ws.merge_cells('A5:M5')
    hdr(ws, 7, ['#', 'Reg ID', 'Player', 'Category', 'SR', 'Round', 'Opening', 'Result', 'Team', 'Points', 'How', 'Cash ₹ (tie)', 'CHECK (Rule Book 4A)'], h=32)
    last = R0 + CAP[k] - 1
    for j in range(CAP[k]):
        r = R0 + j
        if k == 1 and j >= NPOOL: break
        put(ws, r, 1, j + 1, GF, None, None, CEN)
        if k == 1:
            p = POOL[j]; st = step_of(p, 1)
            for cc, v in zip(range(2, 8), [p['id'], p['n'], p['c'], p['s'], st, opening(p, st)]): put(ws, r, cc, v, BF if cc != 3 else BB, '#,##0' if cc == 7 else None, None, CEN if cc in (5, 6) else None)
            put(ws, r, 13, '=IF(H{r}="","",IFERROR(INDEX({p},MATCH(B{r}&"|1",{k},0)),""))'.format(r=r, p=rng('CALC', 'P', C0, C1), k=rng('CALC', 'A', C0, C1)), BB)
        else:
            m = 'MATCH(%d,%s,0)' % (j + 1, rng('PLAYERS', BC[(k, 'rank')], P0, PE))
            put(ws, r, 2, '=IFERROR(INDEX(%s,%s),"")' % (rng('PLAYERS', 'A', P0, PE), m))
            put(ws, r, 3, '=IF($B%d="","",INDEX(%s,MATCH($B%d,%s,0)))' % (r, rng('PLAYERS', 'C', P0, PE), r, rng('PLAYERS', 'A', P0, PE)), BB)
            put(ws, r, 4, '=IF($B%d="","",INDEX(%s,MATCH($B%d,%s,0)))' % (r, rng('PLAYERS', 'D', P0, PE), r, rng('PLAYERS', 'A', P0, PE)))
            put(ws, r, 5, '=IF($B%d="","",INDEX(%s,MATCH($B%d,%s,0)))' % (r, rng('PLAYERS', 'G', P0, PE), r, rng('PLAYERS', 'A', P0, PE)), al=CEN)
            put(ws, r, 6, '=IF($B{r}="","",IFERROR(INDEX({d},MATCH($B{r}&"|{k}",{a},0)),""))'.format(r=r, k=k, d=rng('CALC', 'D', C0, C1), a=rng('CALC', 'A', C0, C1)), al=CEN)
            put(ws, r, 7, '=IF($B{r}="","",IFERROR(INDEX({n},MATCH($B{r}&"|{k}",{a},0)),""))'.format(r=r, k=k, n=rng('CALC', 'N', C0, C1), a=rng('CALC', 'A', C0, C1)), fmt='#,##0')
            put(ws, r, 13, '=IF(OR($B{r}="",$H{r}=""),"",IFERROR(INDEX({p},MATCH($B{r}&"|{k}",{a},0)),""))'.format(r=r, k=k, p=rng('CALC', 'P', C0, C1), a=rng('CALC', 'A', C0, C1)), BB)
        for cc in (8, 9, 10, 11, 12): put(ws, r, cc, None, BF, '#,##0' if cc in (10, 12) else None, F_IN)
    if k == 1:   # owners and drafted players, fixed
        hr = R0 + NPOOL; ws.merge_cells(start_row=hr, start_column=1, end_row=hr, end_column=13)
        c = ws.cell(hr, 1, 'OWNERS AND DRAFTED PLAYERS – fixed in their teams'); c.font = HF; c.fill = F_HD; c.alignment = Alignment(indent=1)
        for j, p in enumerate(INIT):
            r = S1INIT[p['id']]; it = init[p['id']]
            for cc, v in zip(range(1, 14), [NPOOL + j + 1, p['id'], p['n'], p['c'], p['s'], 'DRAFT' if it[1] != 'Owner' else 'OWNER', None, 'SOLD', it[0], it[2], it[1], None, '🔒 ' + it[1] + ' – fixed']):
                put(ws, r, cc, v, BB if cc == 3 else BF, '#,##0' if cc == 10 else None, F_FIX, CEN if cc in (5, 6) else None)
        last = S1INIT[INIT[-1]['id']]
    ws.conditional_formatting.add('A%d:M%d' % (R0, last), cf('LEFT($M%d,1)="✔"' % R0, 'C9F2D6'))
    ws.conditional_formatting.add('A%d:M%d' % (R0, last), cf('LEFT($M%d,1)="✖"' % R0, 'F9C9C9', Font(name='Arial', bold=True, color='9C1C1C')))
    ws.conditional_formatting.add('A%d:M%d' % (R0, last), cf('LEFT($M%d,1)="○"' % R0, 'E2E4EA'))
    if k > 1: ws.conditional_formatting.add('A%d:M%d' % (R0, last), cf('$B%d=""' % R0, 'FFFFFF', Font(color='FFFFFF')))
    inl = R0 + (NPOOL if k == 1 else CAP[k]) - 1
    for col, f1 in (('H', '"SOLD,UNSOLD"'), ('I', '=' + TI('A')), ('K', '"Bid,Tie-cash,Given,Round 4"')):
        d = DataValidation(type='list', formula1=f1, allow_blank=True, showErrorMessage=True, errorTitle='Not in the list', error='Please choose from the list.')
        ws.add_data_validation(d); d.add('%s%d:%s%d' % (col, R0, col, inl))
    d = DataValidation(type='whole', operator='between', formula1='0', formula2='200000', allow_blank=True, showErrorMessage=True, error='Points must be a whole number.'); ws.add_data_validation(d); d.add('J%d:J%d' % (R0, inl))
    ws.freeze_panes = 'D8'
    ws.page_setup.orientation = 'landscape'; ws.page_setup.paperSize = ws.PAPERSIZE_A4; ws.page_setup.fitToWidth = 1; ws.page_setup.fitToHeight = 0; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_rows = '7:7'
    for col, w in zip('ABCDEFGHIJKLM', [5, 11, 24, 17, 5, 7, 9, 9, 25, 10, 10, 10, 42]): ws.column_dimensions[col].width = w
    ws.sheet_view.zoomScale = 110

# ================= MY TEAM
title(MY, 'KNPL-7 – my team', 'Choose the team in the yellow box. Everything below follows the round sheets.', 8)
put(MY, 3, 1, 'Team ▸', BB, border=False); MY.merge_cells('C3:E3'); put(MY, 3, 3, TEAMS[0]['n'], Font(name='Arial', size=13, bold=True), None, F_IN)
d = DataValidation(type='list', formula1='=' + TI('A'), allow_blank=False); MY.add_data_validation(d); d.add('C3')
kp = [('Players', 'C'), ('Places left', 'D'), ('Points left', 'F'), ('Max bid now', 'G'), ('SR left', 'J'), ('SR room now', 'K'), ('Con + Dom (max 6)', 'L'), ('Rising Stars (min 8)', 'Q'), ('Dominators', 'M'), ('Dominator Apex', 'N'), ('RS Elite', 'O'), ('RS Core', 'P')]
for j, (l, col) in enumerate(kp):
    rr_ = 5 + j // 4 * 2; cc = 1 + (j % 4) * 2
    put(MY, rr_, cc, l, Font(name='Arial', size=8, bold=True, color='555555'), None, F_SUB, CEN); MY.merge_cells(start_row=rr_, start_column=cc, end_row=rr_, end_column=cc + 1)
    put(MY, rr_ + 1, cc, '=IFERROR(INDEX(%s,MATCH($C$3,%s,0)),"")' % (TI(col), TI('A')), Font(name='Arial', size=14, bold=True), '#,##0', None, CEN); MY.merge_cells(start_row=rr_ + 1, start_column=cc, end_row=rr_ + 1, end_column=cc + 1)
hdr(MY, 12, ['#', 'Player', 'Category', 'SR', 'Points', 'How'])
PI = lambda col: rng('PLAYERS', col, P0, PE)
for k in range(1, 17):
    r = 12 + k; m = 'MATCH(%d,%s,0)' % (k, PI('R'))
    put(MY, r, 1, k, GF, None, None, CEN)
    put(MY, r, 2, '=IFERROR(INDEX(%s,%s),"")' % (PI('C'), m)); put(MY, r, 3, '=IFERROR(INDEX(%s,%s),"")' % (PI('D'), m))
    put(MY, r, 4, '=IFERROR(INDEX(%s,%s),"")' % (PI('G'), m), al=CEN); put(MY, r, 5, '=IFERROR(INDEX(%s,%s),"")' % (PI('O'), m), fmt='#,##0')
    put(MY, r, 6, '=IFERROR(INDEX(%s,%s),"")' % (PI('P'), m))
for col, w in zip('ABCDEFGH', [12, 26, 18, 10, 12, 12, 12, 12]): MY.column_dimensions[col].width = w

# ================= READ ME
title(RM, 'How to use this backup sheet', 'For the auctioneer and the 16 teams – when XBID or the Wi-Fi has a problem.', 3)
steps = [('When to use', 'Only if XBID or the venue Wi-Fi stops working. The auction goes on with paddles; results are written in the round sheets.'),
         ('1. Get the latest copy', 'Auctioneer: XBID Auctioneer page → 🛟 Safety → ⬇ Backup Excel. It already holds owners, drafted players and every result so far. Teams: Team page → 💡 Insights → ⬇ My Excel.'),
         ('2. Open it', 'Excel, Google Sheets or the Excel app on a phone. Yellow cells are for typing; everything else is worked out.'),
         ('3. ROUND 1', 'All 248 players are listed in calling order. When a player is sold, write against his name: Result = SOLD, Team, Points. If nobody buys him, Result = UNSOLD. How and Cash ₹ only for a tie (Tie-cash), a given player (Given) or Round 4.'),
         ('4. Unsold players move on', 'A player marked UNSOLD appears by himself in the next sheet: ROUND 2 → RSC ROUND 1 → RSC ROUND 2 → FINAL ROUND (RS Core: ROUND 2 → FINAL ROUND). Fill his result there the same way.'),
         ('5. Read the colour', 'GREEN = accepted by the rules. RED = not accepted – the reason is in CHECK (points reserve, SR cap, category limit…). Fix the row or ask the team to bid again. GREY = unsold.'),
         ('6. Check a team', 'Top of every round sheet: choose a team to see its places, points, max bid and SR room. TEAMS sheet: all 16 teams. MY TEAM: one team\'s squad.'),
         ('7. Back to XBID', 'When XBID works again: Auctioneer page → 🛟 Safety → ⬆ Load Excel → choose this file. XBID re-checks every row, shows a summary and asks before it replaces the auction state. Then continue bidding on XBID.'),
         ('Keep in mind', 'Only green rows count. Do not change a result in an earlier sheet after players have been entered in a later sheet – the later list would move. Owners and drafted players cannot be changed.')]
for i, (a, b) in enumerate(steps):
    put(RM, 4 + i, 1, a, BB, al=Alignment(vertical='top', wrap_text=True)); put(RM, 4 + i, 2, b, BF, al=Alignment(vertical='top', wrap_text=True)); RM.row_dimensions[4 + i].height = 46
RM.column_dimensions['A'].width = 26; RM.column_dimensions['B'].width = 110

wb.save(OUT); print('saved', OUT, 'slots', len(SLOTS), 'caps', CAP)
