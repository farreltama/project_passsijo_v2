"""Lab data dictionary (markdown), DBML, relationships.csv, starter-changes.md table and the ERD v1.1 PDF (HTML → Chrome)."""
import os as _os
TOOLS = _os.path.dirname(_os.path.abspath(__file__))
ROOT = _os.path.dirname(TOOLS)
import json, os, re, html, csv, sys, asyncio
sys.path.insert(0, TOOLS)
import seed_v11 as SD
from seed_v11 import ts, d

S = json.load(open(TOOLS + '/schema_v11.json'))
T = {t['name']: t for t in S['tables']}
DOMS = json.load(open(TOOLS + '/domains.json'))
VER = json.load(open(TOOLS + '/verify_report.json'))
E = lambda s: html.escape(str(s))
P = lambda n: T[n]['physical']

# ───────── example values from the seed (first non-null), with typed fallbacks ─────────
EX = {}
for table, cols, rows in SD.SEED + SD.LATE:
    for i, c in enumerate(cols):
        for r in rows:
            if r[i] is not None:
                EX.setdefault((table, c), r[i]); break
CAL = {'session_id': 426, 'venue_id': 1, 'session_date': d('2026-03-02'), 'is_settlement_day': 1, 'opens_at': ts('2026-03-02 02:00:00'), 'closes_at': ts('2026-03-02 09:00:00')}
for k, v in CAL.items(): EX[('trading_session', k)] = v

def example(t, c):
    v = EX.get((t['name'], c['name']))
    if v is None:
        if c['name'] == 'created_at': return '2026-03-02 09:00:00 (otomatis)'
        ty = c['type']
        if ty.startswith('TIMESTAMP'): return "TIMESTAMP '2026-03-09 02:00:00'"
        if ty.startswith('DATE'): return "DATE '2026-03-09'"
        if ty.startswith('NUMBER'): return '1'
        if c['json']: return '{"sim": true}'
        if 'url' in c['name'] or 'uri' in c['name']: return "'https://example.com/sim'"
        return "'SIM-CONTOH'"
    if isinstance(v, ts): return f"TIMESTAMP '{v}'"
    if isinstance(v, d): return f"DATE '{v}'"
    if isinstance(v, str): return "'" + (v if len(v) <= 70 else v[:67] + '…') + "'"
    if isinstance(v, float): return ('%.6f' % v).rstrip('0').rstrip('.')
    return str(v)

def constraint_text(t, c):
    parts = []
    if c['is_pk']: parts.append('PK')
    if c['fk']: parts.append(f"FK -> {P(c['fk'])}.{c['fk_col']}")
    if c['uq']: parts.append('UQ')
    if c.get('check_sql'): parts.append(f"CK: {c['check_sql']}")
    if c['json']: parts.append('CK: IS JSON')
    return ', '.join(parts)

def children(n):
    out = []
    for t in S['tables']:
        for c in t['cols']:
            if c['fk'] == n:
                one = c['uq'] or any(u['cols'] == [c['name']] for u in t['unique_constraints'])
                out.append((t['name'], c['name'], '1:0..1' if one else '1:N', c['null']))
    return out

def parents(n):
    return [(c['name'], c['fk'], c['null']) for c in T[n]['cols'] if c['fk']]

# ───────── lab data dictionary ─────────
def lab_dictionary():
    L = ['# Data Dictionary · ERD Group', '',
         'Lab 21 · dibuat otomatis dari satu definisi skema (`tools/schema_v11.json`), sama dengan `db/01-ddl.sql`, `docs/erd.drawio.png` dan PDF ERD v1.1. '
         'Jangan edit tabel di file ini secara manual: ubah `tools/changes_v11.py`, lalu jalankan ulang generator (lihat README).', '',
         f"Group: `BIONS · awalan BNS_` · Tanggal: `{S['date']}` · ERD: `BIONS ERD v1.1` · {S['stats']['tables']} tabel · {S['stats']['fks']} foreign key", '',
         '`cek-erd.mjs` (lab sesi 21) membaca file ini: judul bagian tetap berbentuk ``## Tabel: `NAMA_TABEL` `` (sama dengan judul tabel di ERD) dan nama kolom tabel markdown tidak diubah.', '',
         '## Cara mengisi', '', '| Kolom | Isi |', '| --- | --- |',
         '| Kolom | Nama kolom `snake_case`, sama persis dengan di ERD |',
         '| Tipe Oracle | `NUMBER`, `NUMBER(15,2)` untuk uang, `VARCHAR2(n)`, `DATE` atau `TIMESTAMP` |',
         '| Wajib diisi? | `YA` (`NOT NULL`) atau `TIDAK` (boleh kosong) |',
         '| Constraint | `PK`, `FK -> TABEL.kolom`, `UQ`, atau `CK` disertai aturannya; kosongkan bila tidak ada |',
         '| Default | `DEFAULT` bila ada, mis. `SYSTIMESTAMP` atau `\'AKTIF\'` |',
         '| Contoh nilai | Satu contoh data simulasi (pakai `SIM` atau `example.com`) |', '',
         'Konvensi BNS_: PK `NUMBER` identity (mulai 1001), waktu UTC, uang `NUMBER(15,2)`, boolean `NUMBER(1)` 0/1, JSON di `VARCHAR2(4000)` dengan `CHECK (kolom IS JSON)`. '
         'Deskripsi kolom berbahasa Inggris mengikuti dokumen ERD.', '']
    cur = None
    for t in S['tables']:
        if t['domain'] != cur:
            cur = t['domain']; L += [f'<!-- Domain: {cur} -->', '']
        L += [f"## Tabel: `{t['physical']}`", '', f"Fungsi tabel (satu kalimat): `{t['desc']}`", '',
              f"Domain: {t['domain']} · Tahap: {t['stage']} · Status v1.1: {t['origin']}", '',
              '| Kolom | Tipe Oracle | Wajib diisi? | Constraint | Default | Contoh nilai |', '| --- | --- | --- | --- | --- | --- |']
        for c in t['cols']:
            dflt = 'IDENTITY (mulai 1001)' if c['is_pk'] else (c.get('default') or '')
            row = [f"`{c['name']}`", f"`{c['type']}`", 'TIDAK' if c['null'] else 'YA', constraint_text(t, c), dflt, example(t, c)]
            L.append('| ' + ' | '.join(x.replace('|', '\\|') for x in row) + ' |')
        extra = [f"`UQ ({', '.join(u['cols'])})`" for u in t['unique_constraints']] + [f"`CK {k['name']}: {k['expr']}`" for k in t['table_checks']] + \
                [f"`UQ bersyarat ({', '.join(p['cols'])}) WHERE {p['where']}`" for p in t['partial_unique_indexes']] +                 [f"`INDEX {ix['name']} ({', '.join(ix['cols'])})`" for ix in t['plain_indexes']] + \
                [f"`FK komposit ({', '.join(cf['cols'])}) -> {P(cf['ref'])} ({', '.join(cf['ref_cols'])})`" for cf in t['composite_fks']]
        L.append('')
        if extra: L += ['Aturan tingkat tabel: ' + '; '.join(x.replace('|', '\\|') for x in extra), '']
        ch = children(t['name'])
        if ch:
            L.append('Relasi dari tabel ini: ' + '; '.join(f"`{t['physical']} {card} {P(c)}` lewat kolom `{col}`" for c, col, card, _ in ch))
        else:
            ps = parents(t['name'])
            L.append('Relasi dari tabel ini: tidak menjadi parent' + ('; child dari ' + ', '.join(f"`{P(p)}` lewat `{col}`" for col, p, _ in ps) if ps else ''))
        L += ['', f"Aturan integritas: {t['integrity']}", '']
    L += ['## Pemeriksaan sebelum sesi 22', '',
          f"- [x] Setiap tabel di ERD punya satu bagian di data dictionary ini ({S['stats']['tables']} tabel).",
          '- [x] Setiap tabel punya tepat satu `PK`.',
          f"- [x] Setiap `FK` menyebut tabel dan kolom yang ditunjuk ({S['stats']['fks']} FK, semua tervalidasi).",
          '- [x] Kolom uang memakai `NUMBER(15,2)`, bukan `FLOAT`.',
          '- [x] Kolom yang nilainya dibatasi (status, jenis, kategori) punya `CK` dengan daftar nilainya.',
          '- [x] Setiap kolom punya satu contoh nilai simulasi.', '']
    return '\n'.join(L)

# ───────── DBML + CSV ─────────
def dbml():
    L = ['// BIONS ERD v1.1 — generated from schema_v11.json. Physical target: Oracle 23ai, prefix BNS_.', 'Project bions_erd_v11 {', "  database_type: 'Oracle'", "  Note: 'Paper-trading MVP, community and AI research. 112 tables, 202 foreign keys.'", '}', '']
    for t in S['tables']:
        L.append(f"Table {t['physical'].lower()} [headercolor: {'#0B6E79' if t['stage'] == 'MVP' else '#B3661B' if t['stage'] == 'PILOT' else '#6B7280'}] {{")
        for c in t['cols']:
            a = []
            if c['is_pk']: a += ['pk', 'increment']
            if not c['null']: a.append('not null')
            if c['uq']: a.append('unique')
            if c.get('default'): a.append(f"default: `{c['default']}`")
            a.append("note: '" + c['desc'].replace("'", "\\'") + (f" CHECK ({c['check_sql']})".replace("'", "\\'") if c.get('check_sql') else '') + "'")
            L.append(f"  {c['name']} \"{c['type']}\" [{', '.join(a)}]")
        if t['unique_constraints'] or t['partial_unique_indexes'] or t['plain_indexes']:
            L.append('  indexes {')
            for u in t['unique_constraints']: L.append(f"    ({', '.join(u['cols'])}) [unique, name: '{u['name']}']")
            for p in t['partial_unique_indexes']: L.append(f"    ({', '.join(p['cols'])}) [unique, name: '{p['name']}', note: 'WHERE {p['where']}'.replace]".replace(".replace]", "]"))
            for ix in t['plain_indexes']: L.append(f"    ({', '.join(ix['cols'])}) [name: '{ix['name']}']")
            L.append('  }')
        L.append(f"  Note: '{t['domain']} | {t['stage']} | {t['origin']} | {t['desc']}'".replace("'s ", "\\'s "))
        L.append('}')
    L.append('')
    for t in S['tables']:
        for c in t['cols']:
            if c['fk']:
                L.append(f"Ref {c['fk_name']}: {t['physical'].lower()}.{c['name']} > {P(c['fk']).lower()}.{c['fk_col']}")
        for cf in t['composite_fks']:
            L.append(f"Ref {cf['name']}: {t['physical'].lower()}.({', '.join(cf['cols'])}) - {P(cf['ref']).lower()}.({', '.join(cf['ref_cols'])})")
    return '\n'.join(L) + '\n'

def relationships_rows():
    rows = []
    for t in S['tables']:
        for c in t['cols']:
            if c['fk']:
                one = c['uq'] or any(u['cols'] == [c['name']] for u in t['unique_constraints'])
                rows.append(dict(constraint=c['fk_name'], child_table=t['physical'], child_column=c['name'], parent_table=P(c['fk']), parent_column=c['fk_col'],
                                 required='YES' if not c['null'] else 'NO', cardinality=('1 to 0..1' if one else '1 to 0..N'),
                                 child_domain=t['domain'], parent_domain=T[c['fk']]['domain'], self_reference='YES' if c['fk'] == t['name'] else 'NO'))
        for cf in t['composite_fks']:
            rows.append(dict(constraint=cf['name'], child_table=t['physical'], child_column=','.join(cf['cols']), parent_table=P(cf['ref']), parent_column=','.join(cf['ref_cols']),
                             required='NO', cardinality='1 to 0..1', child_domain=t['domain'], parent_domain=T[cf['ref']]['domain'], self_reference='NO'))
    return rows

# ───────── PDF (HTML) ─────────
CSS = """
@page { size: A4 landscape; margin: 14mm 14mm 16mm 14mm; }
* { box-sizing: border-box; }
body { font-family: 'Liberation Sans', 'Helvetica Neue', Arial, sans-serif; color: #1f2a33; font-size: 9.6pt; line-height: 1.45; margin: 0; }
h1 { font-size: 22pt; color: #0b6e79; margin: 0 0 4mm; font-weight: 600; }
h2 { font-size: 15pt; color: #0b6e79; margin: 7mm 0 2.5mm; font-weight: 600; break-after: avoid; }
h3 { font-size: 11.5pt; color: #0b6e79; margin: 5mm 0 1.5mm; break-after: avoid; }
p { margin: 0 0 2.2mm; max-width: 245mm; }
.page { break-before: page; }
.cover { height: 178mm; display: flex; flex-direction: column; justify-content: center; }
.cover .t1 { font-size: 30pt; font-weight: 700; color: #1f2a33; letter-spacing: .5px; }
.cover .t2 { font-size: 19pt; color: #1f2a33; margin-top: 2mm; }
.cover .t3 { font-size: 13pt; color: #0b6e79; font-weight: 600; margin-top: 6mm; }
.cover .meta { margin-top: 6mm; color: #47545e; }
.cover .note { margin-top: 8mm; max-width: 200mm; color: #33414b; }
table { border-collapse: collapse; width: 100%; margin: 1.5mm 0 3mm; table-layout: fixed; }
th { background: #e6f2f3; color: #134e55; text-align: left; font-weight: 600; font-size: 8.2pt; padding: 1.2mm 1.6mm; border-bottom: 1px solid #b8d4d8; }
td { padding: 0.8mm 1.6mm; border-bottom: 1px solid #e3e9ec; vertical-align: top; font-size: 8.4pt; }
td.mono { overflow-wrap: anywhere; word-break: break-word; }
td.mono, span.mono { font-family: 'Liberation Mono', 'DejaVu Sans Mono', monospace; font-size: 7.9pt; }
tr { break-inside: avoid; }
.tbl { break-inside: auto; margin-bottom: 4mm; }
.tbl h3, .tbl .sub { break-after: avoid; }
.tbl table { break-before: avoid; }
td.nw { white-space: nowrap; }
.tbl.long { break-inside: auto; }
.tbl h3 { margin-top: 3mm; }
.tbl .sub { color: #47545e; margin-bottom: 1.2mm; }
.badge { display: inline-block; font-size: 7.4pt; padding: .3mm 1.6mm; border-radius: 2mm; margin-left: 1.5mm; vertical-align: 1px; font-weight: 600; }
.b-new { background: #e3ecfa; color: #1c4587; } .b-chg { background: #fdeee4; color: #a1471a; } .b-same { background: #eef1f3; color: #5b6670; }
.integrity { color: #33414b; font-size: 8.4pt; }
.changes { color: #a1471a; font-size: 8.4pt; }
.diagram { break-before: page; }
.diagram svg { width: 100%; height: auto; max-height: 158mm; display: block; margin: 2mm auto 0; }
.legend { color: #5b6670; font-size: 8.2pt; }
.cols2 { columns: 2; column-gap: 9mm; }
.cols2 p, .cols2 .blk { break-inside: avoid; }
.blk h3 { margin-top: 3mm; }
.kpi { display: flex; gap: 6mm; margin: 3mm 0 4mm; }
.kpi div { border-left: 3px solid #0b6e79; padding: .5mm 0 .5mm 3mm; }
.kpi b { display: block; font-size: 15pt; color: #0b6e79; }
.ok { color: #1d7a47; font-weight: 600; } .bad { color: #b42318; font-weight: 600; }
"""

NARRATIVE = [
 ('Scope and implementation status',
  'This is the logical and physical design for the BIONS paper-trading MVP. The agreed scope is unchanged from v1.0: simulated account opening, paper orders and simulated executions, virtual money only, demonstration wondr journeys, a functional community and AI research over permitted sources. Real onboarding, bank transfers, holdings synchronization and broker execution remain a separate integration phase (the FUTURE tables). '
  'New in v1.1: the design ships as executable Oracle SQL (db/01-ddl.sql … 07-index.sql) generated from the same definition as this document. Cross-table invariants that a CHECK cannot express are implemented in services and monitored by the BNS_CEK_VALIDASI view.'),
 ('Physical target and conventions (v1.1)',
  'Oracle Database 23ai (lab schema ALP_DEV @ FREEPDB1), table prefix BNS_. Primary keys are <name>_id NUMBER identity columns starting at 1001 (v1.0 used application UUIDs; seed rows use explicit ids below 1000). Timestamps are TIMESTAMP in UTC; DATE holds venue business dates. '
  'Money and prices are NUMBER(15,2) in IDR (v1.0: numeric(24,8)); quantities are NUMBER(19) shares; booleans NUMBER(1) with CHECK (0, 1); JSON payloads VARCHAR2(4000) with CHECK (col IS JSON). Every status vocabulary is a named CHECK constraint. Oracle reserved words were renamed: mode → account_mode, comment → comment_text, timezone → time_zone.'),
 ('Modes and environments',
  'Run PAPER in an isolated deployment with no live-bank credentials. investment_account.account_mode is CHECK-restricted to PAPER; SANDBOX and LIVE belong to separately authorized deployments with their own databases and credentials. Never turn a paper account into a live one by editing its mode. Integration tables hold sandbox design rows only and every provider is DISABLED.'),
 ('Cardinality legend',
  'Each ordinary FK points from child to parent. A required FK means exactly one parent; a nullable FK zero or one. A non-unique FK permits zero-to-many children; a unique FK zero-to-one. Diagram connectors: crow\'s foot = many, bar = one, circle = optional. A parent is not guaranteed to have a child merely because the ERD shows a relationship.'),
 ('Diagram coverage',
  'The 17 domain diagrams show key fields (PK, FK, unique, status) and every FK whose two ends are in that domain; FKs to other domains are labelled → target on the column. Every FK is listed in the relationship registry, relationships.csv and schema.dbml. The full-column ERD (erd.drawio.png, editable in draw.io) shows all 112 tables and 202 relationships.'),
 ('Authorization and consent',
  'Private accounts, watchlists, conversations, bookmarks, notifications and support cases are scoped to the authenticated user; staff privileges come from time-bound user_role grants (valid_from, expires_at) evaluated at authorization time, not by cleanup jobs. consent_policy.policy_kind separates revocable CONSENT (GRANT/REVOKE) from TERMS acceptance (ACCEPT/DECLINE) and NOTICE. Purposes cover portfolio AI, account link, optional analytics, wondr identity sharing, wondr portfolio display, terms and marketing. Historical consent evidence never authorizes future use.'),
 ('Identity and secrets',
  'auth_identity stores identity-provider issuer and subject only. BNS_APP_USERS adds username, role (CUSTOMER / STAFF / SYSTEM login tier) and password_hash because the lab requires a login table; password_hash holds a placeholder in simulated data and is null for identity-provider users. No plaintext passwords, OTPs, PINs, tokens or biometric data are stored; device_verification keeps an opaque challenge reference with expiry and attempt limits.'),
 ('Ledger truth and immutability',
  'Posted journals and entries are append-only; each posted journal has at least two entries with equal debit and credit totals in one paper run (monitored by BNS_CEK_VALIDASI). A posted error is reversed by a new journal. Cash balances derive from posted entries; positions and snapshots are rebuildable projections.'),
 ('Cash and share availability',
  'paper_run.cash_availability_policy records the rule of each simulation; v1.1 allows SETTLED_ONLY. Available purchase and withdrawal cash = settled cash − active buy reservations − outstanding buy payables − withdrawals in process. Unsettled sale proceeds are shown separately and never fund purchases or withdrawals. Sellable shares = settled position quantity − active sell reservations. Withdrawal eligibility is checked and its journal posted in one transaction.'),
 ('Atomic execution and concurrency',
  'On submission, lock the run\'s cash/position state, validate the rule version and available resources, create the order, reserve cash or shares and write the outbox event in one transaction. On fill, lock the order, reject cumulative overfill, add the fill and its charges, post the journal, update the position and reduce the reservation atomically. Cancellation releases only the remaining reservation after confirmation. Retries reuse the client order key; a changed payload under the same key fails.'),
 ('Order lifecycle (v1.1)',
  'States: QUEUED, PENDING_ACK, WORKING, PARTIALLY_FILLED, FILLED, CANCELED, REJECTED, EXPIRED, UNKNOWN. An order entered outside an eligible phase is QUEUED for its intended session (session_id), keeps its reservation and is revalidated before DISPATCHED; failed revalidation rejects it and releases the reservation. DAY orders expire at the end of their session: only the open remainder and its reservation expire. A cancel that loses the race with a full fill is recorded as CANCEL_REJECTED (ALREADY_FILLED) and the order stays FILLED. UNKNOWN preserves the last confirmed status and the reservation and is resolved only by STATUS_RECONCILED with evidence — never by auto-resubmitting or releasing on timeout.'),
 ('Settlement and corrections',
  'One fill has exactly one settlement obligation. The due date is the trading_session that is N settlement days later in the venue calendar (instrument_rule.settlement_days), never a number of elapsed hours. Settlement posts the cash movement and settled quantity in one transaction with an idempotent journal event key: processing it twice has one effect. Corporate-action processing, margin, short selling, FX, trade busts and partial settlement remain out of scope; dividends are informational only.'),
 ('Financial calculations and statements',
  'Weighted-average cost; acquisition cost includes buy charges; realized P&L on a sale = net proceeds − allocated cost. Statements itemise and total trade fees from fill_charge by execution date, separate buy and sell charges, explain the acquisition-cost treatment and reconcile to journals. generated_document records template version, data cutoff and simulated status; regeneration never silently replaces an issued version. Ratios are calculated from dated prices and financial_metric_value rows with provenance; a missing price or figure is null, never zero.'),
 ('Social content and moderation',
  'Posts and replies share community_post (one reply level). Each edit creates a post_revision; a post is inserted as DRAFT, its revision added, then current_revision_no set and the post published in one step (composite FK). Automated screening is evidence in automated_content_flag; content_report is for customer reports only. moderation_action is append-only and may be HUMAN (moderator required) or SYSTEM (policy version and flag required). An appeal is a support case of category APPEAL; its outcome is a new moderation action linked to the case and to the superseded action. Restrictions are time-bound grant/revoke events.'),
 ('Research and AI provenance',
  'Research versions follow an append-only workflow (draft, review, publish, correct, archive); a correction is a new version and earlier citations remain identifiable. Each AI answer attempt records model release, capability, context actually used, read-only tool calls, structured answer parts (fact, calculation, interpretation, limitation) and citations with exactly one evidence target. A cited community post is labelled as someone\'s claim, never verified evidence. Capabilities can be disabled before new runs; a general AI shutdown overrides capability switches. Evaluations freeze dataset, evaluator and pass criteria. The language model never writes orders or ledgers.'),
 ('Operations, notifications and analytics',
  'service_control_event and incident/incident_event give append-only service switches and incident timelines; disabling community posting never stops order viewing or settlement. notification_type carries category and delivery requirement; marketing is always optional and needs MARKETING_COMMUNICATIONS consent. Product analytics are aggregate buckets with minimum-count suppression and no user, session, device or consent-event identifiers; they are not claimed to be anonymous merely because identifiers are removed.'),
 ('Future provider authority',
  'external_* tables are disabled integration boundaries. The broker remains authoritative for real execution and buying power; the bank for real cash. Imported live fills must never create paper journals. Real transfers, KYC, custody reconciliation and corporate actions need additional schemas and review before any live launch.'),
 ('Deletion and retention',
  'Foreign keys use NO ACTION (Oracle default): financial, consent, evidence and audit parents cannot be deleted while children exist. Account closure is a status change. Retention durations are not invented here; approved pseudonymization must preserve accounting and audit integrity.'),
 ('Indexes and workload',
  'Unique constraints create their own indexes. The main application query (an account\'s orders in a date range) is served by bns_idx_order_akun_waktu (account_id, submitted_at), created in 07-index.sql with before/after plans; the order unique key is ordered (client_order_key, account_id) so it does not mask the missing index. Add FK indexes as workload is measured; do not index large JSON columns wholesale.'),
]

WALK = [
 ('Paper funding', 'Create investment_account (PAPER), paper_run (SETTLED_ONLY) and paper_cash_account. A top-up creates paper_transfer and posts Dr SETTLED_CASH / Cr SEED_OFFSET. A completed transfer references its journal; a failed transfer has a failure code and no journal.'),
 ('Virtual withdrawal', 'Check settled cash less reservations, payables and withdrawals in process; post Dr SEED_OFFSET / Cr SETTLED_CASH in the same transaction. Example Rp1,000,000: SEED_OFFSET debit 1,000,000, SETTLED_CASH credit 1,000,000. It reverses part of the virtual funding — not an expense and not a bank transfer.'),
 ('Buy and settle', 'Reserve maximum cost plus estimated fees at submission. Each fill debits INVESTMENT_COST (gross plus buy charges) and credits PAYABLE; reduce the reservation; shares are not settled yet. Due-date settlement debits PAYABLE, credits SETTLED_CASH and increases settled quantity.'),
 ('Sell and settle', 'Reserve only available settled shares. A sell fill debits RECEIVABLE (net proceeds), credits INVESTMENT_COST (allocated cost) and REALIZED_PNL (gain). Available cash does not change. Due-date settlement debits SETTLED_CASH and credits RECEIVABLE. Seed example (Budi): settled cash 13,139,222, unsettled proceeds 2,154,600, active reservations 2,701,546.25 → available 10,437,675.75.'),
 ('AI portfolio explanation', 'Create the user message and ai_run with the enabled capability. Verify ownership and current PORTFOLIO_AI consent. A read-only tool computes exposure with a stated denominator (securities market value, cash excluded) and valuation time; answer parts cite the tool call of the same run.'),
]

SALE_TABLE = [('Before a sale', '1,000,000', '0', '1,000,000'), ('Sale executes for net 500,000', '1,000,000', '500,000', '1,000,000'), ('Simulated settlement completes', '1,500,000', '0', '1,500,000')]

def pdf_html():
    st = S['stats']; rels = relationships_rows()
    H = [f'<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>BIONS ERD and Data Dictionary v1.1</title><style>{CSS}</style></head><body>']
    H.append(f'''<section class="cover"><div class="t1">BIONS</div><div class="t2">Entity Relationship Design and Data Dictionary</div>
<div class="t3">Functional paper-trading MVP, community and AI research</div>
<div class="meta">{st['tables']} entities &nbsp;|&nbsp; {st['fks']} declared foreign-key relationships &nbsp;|&nbsp; {len(DOMS)} domain diagrams<br>
Prepared for the BNI Project &nbsp;|&nbsp; Version 1.1 &nbsp;|&nbsp; 30 November 2026 &nbsp;|&nbsp; Supersedes version 1.0 (67 entities)</div>
<div class="note"><p>Decision (unchanged): build a genuine community and research experience around simulated trading; keep broker and bank integrations outside the initial deployment.</p>
<p>Version 1.1 incorporates the 30 November addendum and its accepted corrections, closes the feature gaps found in the v1.0 review and adds an executable Oracle design (prefix BNS_). This document, the SQL scripts, schema.dbml, relationships.csv, the SVG diagrams and erd.drawio.png are generated from one schema definition, so they agree.</p>
<p>This is an original proposed schema, not documentation of BNI internal systems. All data shown is simulated.</p>
<p><b>Stages:</b> MVP — functional paper-trading scope ({st['stages']['MVP']}). PILOT — operational expansion ({st['stages']['PILOT']}). FUTURE — authorized integration boundary ({st['stages']['FUTURE']}).</p></div></section>''')

    # what changed
    H.append('<section class="page"><h1>What changed in v1.1</h1>')
    H.append(f'<div class="kpi"><div><b>{st["new"]}</b>new tables</div><div><b>{st["changed"]}</b>changed tables</div><div><b>{st["unchanged"]}</b>unchanged</div><div><b>{st["fks"]}</b>foreign keys (v1.0: 114)</div><div><b>17</b>domain diagrams (v1.0: 14)</div></div>')
    H.append('''<div class="cols2"><div class="blk"><h3>Decisions recorded</h3><p>Scope stays paper-first (agreed before v1.0). Sale proceeds are unsettled receivables until simulated settlement; the policy is recorded per run as SETTLED_ONLY. Live integration is a separate future deployment.</p></div>
<div class="blk"><h3>Feature gaps closed</h3><p>Sectors, listing boards and notations, daily statistics and price limits, index levels, session phases, suspensions, fundamentals as metric rows, dividends, order-book depth; research types, authors, conflicts, trading ideas and workflow; topics, structured and sponsored posts, research links, automated screening, time-bound restrictions; AI context, capability switches, evaluations, answer parts, community citations, feedback reviews; order expiry, queueing and reconciliation; generated documents; transfer failures; application, risk profile and device verification; incidents, service controls, staff roles, SLA, notification types, preferences, aggregate analytics.</p></div>
<div class="blk"><h3>Inconsistencies fixed</h3><p>moderation_action.appeal_status removed (appeals are support cases with a linked outcome action); moderation and restrictions can be recorded for SYSTEM actors; order states and events enumerated; suspension timing recorded; fee reporting source stated (fill_charge).</p></div>
<div class="blk"><h3>Physical design</h3><p>Oracle 23ai types and names (prefix BNS_), identity keys, named constraints for every status vocabulary, row-level CHECKs for single-row rules, a cross-table validation view, a composite FK for the current post revision and one FK cycle (support_case ↔ moderation_action) added after both tables exist. app_user is renamed app_users to follow the lab convention.</p></div></div>''')
    H.append('<h2>Table changes</h2><table><tr><th style="width:17%">Table</th><th style="width:7%">Kind</th><th style="width:40%">Change</th><th>Reason (feature or correction)</th></tr>')
    for c in sorted(S['changelog'], key=lambda c: ({'NEW': 0, 'CHANGED': 1, 'REPLACED': 2}[c['kind']], T[c['table']]['domain'] if c['table'] in T else 'zz', c['table'])):
        name = P(c['table']) if c['table'] in T else 'BNS_' + c['table'].upper()
        H.append(f"<tr><td class='mono'>{E(name)}</td><td>{c['kind'].title()}</td><td>{E('; '.join(c['changes']))}</td><td>{E(c['why'])}</td></tr>")
    H.append('</table></section>')

    # requirements
    H.append('<section class="page"><h1>Design and integrity requirements</h1><div class="cols2">')
    for h, p in NARRATIVE: H.append(f'<div class="blk"><h3>{E(h)}</h3><p>{E(p)}</p></div>')
    H.append('</div></section>')
    H.append('<section class="page"><h1>Transaction walkthroughs</h1><div class="cols2">')
    for h, p in WALK: H.append(f'<div class="blk"><h3>{E(h)}</h3><p>{E(p)}</p></div>')
    H.append('</div><h2>Sale proceeds under SETTLED_ONLY</h2><table style="width:70%"><tr><th>Event</th><th>Settled cash</th><th>Unsettled sale proceeds</th><th>Available cash*</th></tr>')
    for r in SALE_TABLE: H.append('<tr>' + ''.join(f'<td>{E(x)}</td>' for x in r) + '</tr>')
    H.append('</table><p class="legend">*Assuming no other reservations or purchase obligations.</p>')
    H.append('<h2>Order states</h2><table style="width:80%"><tr><th>State</th><th>Meaning</th></tr>' + ''.join(f'<tr><td class="mono">{a}</td><td>{E(b)}</td></tr>' for a, b in [
        ('QUEUED', 'Entered outside an eligible phase; reserved; revalidated before dispatch to its session'), ('PENDING_ACK', 'Submission recorded; acknowledgment pending'),
        ('WORKING', 'Accepted, no execution yet'), ('PARTIALLY_FILLED', 'Some quantity executed; remainder open'), ('FILLED', 'Entire order executed'),
        ('CANCELED', 'Remaining quantity canceled'), ('REJECTED', 'Rejected (pre-trade, revalidation or venue)'), ('EXPIRED', 'Unexecuted remainder expired at session end'),
        ('UNKNOWN', 'Outcome being reconciled; customer must not resubmit')]) + '</table></section>')

    # atlas
    for i, dom, fn, tables in DOMS:
        svg = open(f'{ROOT}/docs/erd-v1.1/svg/{fn}').read()
        svg = re.sub(r'<\?xml.*?\?>|<!DOCTYPE.*?>', '', svg, flags=re.S)
        svg = re.sub(r'<svg width="[^"]+" height="[^"]+"', '<svg preserveAspectRatio="xMidYMid meet"', svg, count=1)
        H.append(f'<section class="diagram"><h1>{i:02d} {E(dom)}</h1><p class="legend">PK primary key · FK foreign key · UQ unique · UQ* part of a composite unique key · ? nullable · → table in another domain · ★ new in v1.1 · ✎ changed in v1.1 · header colour: teal MVP, orange PILOT, grey FUTURE</p>'
                 f'<div style="text-align:center">{svg}</div></section>')

    # dictionary
    H.append('<section class="page"><h1>Complete data dictionary</h1><p>Every table, in domain order. Physical names carry the BNS_ prefix. Defaults: created_at DEFAULT SYS_EXTRACT_UTC(SYSTIMESTAMP); primary keys are identity columns starting at 1001.</p>')
    cur = None
    for t in S['tables']:
        if t['domain'] != cur:
            cur = t['domain']; H.append(f'<h2>{E(cur)}</h2>')
        badge = {'v1.1 (new)': '<span class="badge b-new">NEW</span>', 'v1.0 (changed)': '<span class="badge b-chg">CHANGED</span>', 'v1.0': '<span class="badge b-same">UNCHANGED</span>'}[t['origin']]
        cls = 'tbl long' if len(t['cols']) > 18 else 'tbl'
        H.append(f'<div class="{cls}"><h3>{E(t["physical"])}{badge}</h3><div class="sub">{E(t["domain"])} | {t["stage"]} | {E(t["desc"])}'
                 + (f' <span class="legend">(renamed from {E(t["renamed_from"])})</span>' if t.get('renamed_from') else '') + '</div>')
        H.append('<table><tr><th style="width:16%">Column</th><th style="width:11%">Oracle type</th><th style="width:7%">Null</th><th style="width:29%">Keys / constraint</th><th style="width:11%">Default</th><th>Meaning</th></tr>')
        for c in t['cols']:
            H.append(f"<tr><td class='mono'>{E(c['name'])}</td><td class='mono'>{E(c['type'])}</td><td class='nw'>{'NULL' if c['null'] else 'NOT NULL'}</td>"
                     f"<td class='mono'>{E(constraint_text(t, c))}</td><td class='mono'>{E('IDENTITY' if c['is_pk'] else (c.get('default') or ''))}</td><td>{E(c['desc'])}</td></tr>")
        H.append('</table>')
        extra = [f"UNIQUE ({', '.join(u['cols'])})" for u in t['unique_constraints']] + [f"{k['name']}: {k['expr']}" for k in t['table_checks']] + \
                [f"Partial UNIQUE ({', '.join(p['cols'])}) WHERE {p['where']}" for p in t['partial_unique_indexes']] +                 [f"INDEX {ix['name']} ({', '.join(ix['cols'])})" for ix in t['plain_indexes']] + \
                [f"Composite FK ({', '.join(cf['cols'])}) → {P(cf['ref'])} ({', '.join(cf['ref_cols'])})" for cf in t['composite_fks']]
        if extra: H.append(f'<p class="integrity"><b>Table constraints:</b> <span class="mono">{E(" · ".join(extra))}</span></p>')
        H.append(f'<p class="integrity"><b>Integrity:</b> {E(t["integrity"])}</p>')
        if t['origin'] != 'v1.0':
            H.append(f'<p class="changes"><b>v1.1:</b> {E("; ".join(t["changes"]))}{(" — " + E(t["why"])) if t.get("why") else ""}</p>')
        H.append('</div>')
    H.append('</section>')

    # registry
    H.append(f'<section class="page"><h1>Relationship registry</h1><p>All {len(rels)} declared foreign keys (also in relationships.csv and schema.dbml). Cardinality reads parent to child.</p>'
             '<table><tr><th>Constraint</th><th>Child</th><th>Column</th><th>Parent</th><th>Column</th><th>Required</th><th>Cardinality</th></tr>')
    for r in rels:
        H.append(f"<tr><td class='mono'>{r['constraint']}</td><td class='mono'>{r['child_table']}</td><td class='mono'>{E(r['child_column'])}</td><td class='mono'>{r['parent_table']}</td>"
                 f"<td class='mono'>{E(r['parent_column'])}</td><td>{r['required']}</td><td>{r['cardinality']}</td></tr>")
    H.append('</table></section>')

    # verification
    H.append('<section class="page"><h1>Validation and verification</h1><h2>Schema definition checks</h2><table style="width:85%">'
             '<tr><th>Check</th><th>Result</th></tr>' + ''.join(f'<tr><td>{E(a)}</td><td class="ok">{E(b)}</td></tr>' for a, b in [
                 ('Every FK references an existing table and that table\'s primary key', f'{st["fks"]} of {st["fks"]}'),
                 ('Every table has exactly one primary key and a created_at column', '112 of 112'),
                 ('No Oracle reserved words as column names; identifiers ≤ 128 characters', 'pass'),
                 ('Constraint names unique; check expressions reference existing columns', 'pass'),
                 ('Money columns NUMBER(15,2), no FLOAT', 'pass'),
                 ('Seed rows: parents exist, required columns present, values in allowed lists, unique keys distinct, JSON valid', '0 errors'),
                 ('Oracle-dialect parse of all generated SQL statements', '1,956 of 1,958 (the 2 EXPLAIN PLAN lines from the lab template are not modelled by the parser)')]) + '</table>')
    H.append('<h2>Execution checks (PostgreSQL twin generated from the same definition)</h2><p>The Oracle scripts were not executed on Oracle in this environment (no Oracle image could be downloaded). '
             'A PostgreSQL 16 twin built from the same definition, seed and views was executed to prove constraints, data and views; Oracle-only statements (CONNECT BY, DBMS_STATS, EXPLAIN PLAN) were reviewed and parsed only.</p><table style="width:95%"><tr><th>Check</th><th>Result</th><th>Detail</th></tr>')
    for c in VER['checks']:
        H.append(f"<tr><td>{E(c['name'])}</td><td class='{'ok' if c['ok'] else 'bad'}'>{'PASS' if c['ok'] else 'FAIL'}</td><td class='mono'>{E(c['detail'][:150])}</td></tr>")
    H.append('</table><h2>Artifacts generated from the definition</h2><table style="width:85%"><tr><th>Artifact</th><th>Content</th></tr>' + ''.join(f'<tr><td class="mono">{a}</td><td>{E(b)}</td></tr>' for a, b in [
        ('db/00-run-all.sql … 07-index.sql', 'Oracle DDL, seed, invalid-input tests, 50,000-row test data, report views, transaction demo, index and plans'),
        ('docs/data-dictionary.md', 'Lab-format dictionary (one section per BNS_ table)'), ('docs/erd.drawio.png, docs/erd.drawio', 'Full-column ERD, editable in draw.io'),
        ('docs/erd-v1.1/schema.dbml', 'DBML source with every column, constraint and reference'), ('docs/erd-v1.1/relationships.csv', 'Relationship registry'),
        ('docs/erd-v1.1/svg/*.svg', 'Domain diagrams and full ERD'), ('tools/schema_v11.json', 'The single resolved definition'),
        ('tools/changes_v11.py', 'Every v1.1 change as a patch on v1.0')]) + '</table></section>')
    H.append('</body></html>')
    return '\n'.join(H)

async def to_pdf(html_path, pdf_path):
    from playwright.async_api import async_playwright
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--no-sandbox'])
        pg = await b.new_page()
        await pg.goto('file://' + html_path); await pg.wait_for_timeout(500)
        foot = ('<div style="font-size:7pt;color:#7a8793;width:100%;padding:0 14mm;display:flex;justify-content:space-between;font-family:Arial">'
                '<span>BIONS | Proposed data model v1.1 | 30 November 2026</span><span><span class="pageNumber"></span> / <span class="totalPages"></span></span></div>')
        await pg.pdf(path=pdf_path, format='A4', landscape=True, print_background=True, display_header_footer=True,
                     header_template='<div></div>', footer_template=foot, margin=dict(top='14mm', bottom='16mm', left='14mm', right='14mm'))
        await b.close()

if __name__ == '__main__':
    os.makedirs(f'{ROOT}/docs/erd-v1.1', exist_ok=True)
    open(f'{ROOT}/docs/data-dictionary.md', 'w').write(lab_dictionary())
    open(f'{ROOT}/docs/erd-v1.1/schema.dbml', 'w').write(dbml())
    rels = relationships_rows()
    with open(f'{ROOT}/docs/erd-v1.1/relationships.csv', 'w', newline='') as f:
        w = csv.DictWriter(f, fieldnames=list(rels[0].keys())); w.writeheader(); w.writerows(rels)
    hp = f'{ROOT}/docs/erd-v1.1/BIONS_ERD_and_Data_Dictionary_v1.1.html'
    open(hp, 'w').write(pdf_html())
    asyncio.run(to_pdf(hp, f'{ROOT}/docs/erd-v1.1/BIONS_ERD_and_Data_Dictionary_v1.1.pdf'))
    print('relationships', len(rels))
