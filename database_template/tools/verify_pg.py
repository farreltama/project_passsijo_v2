"""Executes the PostgreSQL twin and asserts the lab expectations. Writes verify_report.json."""
import os as _os
TOOLS = _os.path.dirname(_os.path.abspath(__file__))
ROOT = _os.path.dirname(TOOLS)
import subprocess, json, re, sys
PG = ['psql', '-h', '/tmp', '-p', '5433', '-U', 'postgres', '-d', 'bns', '-X', '-q', '-t', '-A', '-F', '|']
D = TOOLS + '/pg'
S = json.load(open(TOOLS + '/schema_v11.json'))
META = json.load(open(f'{D}/meta.json'))
rep = {'checks': [], 'counts': {}}

def sql(q, stop=True, autocommit=True):
    args = PG + (['-v', 'ON_ERROR_STOP=1'] if stop else [])
    pre = '' if autocommit else '\\set AUTOCOMMIT off\n'
    r = subprocess.run(args, input=pre + q, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()

def runfile(f):
    r = subprocess.run(PG + ['-v', 'ON_ERROR_STOP=1', '-f', f'{D}/{f}'], capture_output=True, text=True)
    errs = [l for l in r.stderr.splitlines() if 'ERROR' in l]
    return r.returncode, errs

def check(name, ok, detail=''):
    rep['checks'].append(dict(name=name, ok=bool(ok), detail=str(detail)))
    print(('PASS ' if ok else 'FAIL ') + name + (f' — {detail}' if detail else ''))

def build():
    for f in ['01-ddl.sql', '02-seed.sql', '04-test-data.sql', '05-views.sql']:
        rc, errs = runfile(f)
        if rc != 0 or errs: return f, errs
    return None, []

# full rebuild twice (lab: 00-run-all twice in a row without error)
for attempt in (1, 2):
    bad, errs = build()
    check(f'Full rebuild #{attempt} (DDL, seed, 50k test data, views) without error', bad is None, f'{bad}: {errs[:2]}' if bad else '')

names = [t['name'] for t in S['tables']]
union = ' UNION ALL '.join(f"SELECT '{n}', COUNT(*) FROM bns_{n}" for n in names)
_, out, _ = sql(union + ';')
counts = {l.split('|')[0]: int(l.split('|')[1]) for l in out.splitlines()}
rep['counts'] = counts
check(f"{S['stats']['tables']} tables exist", len(counts) == S['stats']['tables'], len(counts))
few = {k: v for k, v in counts.items() if v < 3}
check('Every table has at least 3 rows', not few, few)
check('BNS_TRADE_ORDER = 9 SIM + 50,000 UJI rows', counts['trade_order'] == 50009, counts['trade_order'])
_, out, _ = sql("SELECT COUNT(DISTINCT account_id), MIN(c), MAX(c) FROM (SELECT account_id, COUNT(*) c FROM bns_trade_order WHERE client_order_key LIKE 'UJI-%' GROUP BY account_id) x;")
check('UJI rows spread over 500 test accounts', out.startswith('500|'), out)

_, out, _ = sql("SELECT COUNT(*) FROM bns_cek_validasi;")
check('BNS_CEK_VALIDASI returns 0 rows', out == '0', out)
_, out, _ = sql("SELECT account_id, akun, username FROM bns_lap_tanpa_pasangan;")
check('BNS_LAP_TANPA_PASANGAN returns the deliberate parent (Rina)', out == '3|Akun Simulasi Rina|sim.rina', out)
_, out, _ = sql("SELECT saham, jumlah_order, order_tereksekusi, lembar_tereksekusi, nilai_transaksi, total_biaya FROM bns_lap_ringkasan ORDER BY saham;")
rep['lap_ringkasan'] = out.splitlines()
check('BNS_LAP_RINGKASAN groups SIM orders by stock', len(out.splitlines()) == 5, out.replace('\n', '; '))
_, out, _ = sql("SELECT COUNT(*), MIN(submitted_at), MAX(submitted_at) FROM bns_query_utama;")
rep['query_utama'] = out
check('BNS_QUERY_UTAMA returns rows for account 100042 in March 2026', int(out.split('|')[0]) > 0, out)
_, out, _ = sql("SELECT order_id, client_order_key, symbol, side, quantity, limit_price, status, submitted_at FROM bns_query_utama ORDER BY submitted_at;")
rep['query_utama_rows'] = out.splitlines()

# ledger sanity: Budi's balances (run 1)
_, out, _ = sql("""SELECT la.code, SUM(CASE WHEN e.side = la.normal_side THEN e.amount ELSE -e.amount END)
FROM bns_ledger_entry e JOIN bns_ledger_account la ON la.ledger_account_id = e.ledger_account_id JOIN bns_ledger_journal j ON j.journal_id = e.journal_id
WHERE la.paper_run_id = 1 AND j.status = 'POSTED' GROUP BY la.code ORDER BY la.code;""")
bal = dict(l.split('|') for l in out.splitlines())
rep['budi_ledger'] = bal
check('Budi settled cash = 13,139,222; receivable (unsettled sale) = 2,154,600',
      float(bal['SETTLED_CASH']) == 13139222 and float(bal['RECEIVABLE']) == 2154600, bal)
_, out, _ = sql("SELECT SUM(reserved_cash) FROM bns_order_reservation r JOIN bns_trade_order o ON o.order_id = r.order_id WHERE r.status = 'ACTIVE' AND o.paper_run_id = 1;")
check('Budi active buy reservations = 2,701,546.25 → available cash 10,437,675.75 (proceeds excluded)', float(out) == 2701546.25, out)
_, out, _ = sql("SELECT COUNT(*) FROM (SELECT p.paper_run_id, p.instrument_id FROM bns_position p) x;")

# invalid tests: each must fail on the expected constraint
for i, (rule, code, cons, stmt) in enumerate(META['invalid'], 1):
    rc, out, err = sql(f'BEGIN;\n{stmt};\nROLLBACK;\n')
    if cons:
        ok = rc != 0 and cons in err
    else:
        ok = rc != 0 and 'null value in column "username"' in err
    check(f'03 #{i} rejected: {rule}', ok, (cons or 'NOT NULL') + ' | ' + (err.splitlines()[0] if err else 'NO ERROR'))
_, out, _ = sql("SELECT COUNT(*) FROM bns_cek_validasi;")
check('Data unchanged after invalid tests (cek_validasi still 0)', out == '0', out)

# 06 transaction script, Oracle text run with autocommit off (same semantics as Oracle)
trx = open(ROOT + '/db/06-transaksi.sql').read()
r = subprocess.run(PG + ['-v', 'AUTOCOMMIT=off'], input='\\set AUTOCOMMIT off\n' + trx, capture_output=True, text=True)
errs = [l for l in r.stderr.splitlines() if 'ERROR' in l]
rep['trx_stdout'] = r.stdout.strip().splitlines()
check('06 scenario B fails exactly once, on ck_bns_order_reservation_amounts', len(errs) == 1 and 'ck_bns_order_reservation_amounts' in errs[0], errs)
_, out, _ = sql("SELECT (SELECT COUNT(*) FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-A'), (SELECT COUNT(*) FROM bns_order_reservation r JOIN bns_trade_order o ON o.order_id = r.order_id WHERE o.client_order_key = 'SIM-ORD-DEMO-A'), (SELECT COUNT(*) FROM bns_trade_order WHERE client_order_key = 'SIM-ORD-DEMO-B');")
check('06 scenario A committed (order + reservation); scenario B rolled back', out == '1|1|0', out)
r2 = subprocess.run(PG + ['-v', 'AUTOCOMMIT=off'], input='\\set AUTOCOMMIT off\n' + trx, capture_output=True, text=True)
errs2 = [l for l in r2.stderr.splitlines() if 'ERROR' in l]
check('06 can be run again (cleanup at top)', len(errs2) == 1, errs2)
_, out, _ = sql("SELECT COUNT(*) FROM bns_cek_validasi;")
check('cek_validasi still 0 after 06', out == '0', out)

# negative control: cek_validasi really detects a violation
rc, out, err = sql("BEGIN; UPDATE bns_ledger_entry SET amount = amount + 1 WHERE ledger_entry_id = 1; SELECT aturan FROM bns_cek_validasi; ROLLBACK;")
check('Negative control: an unbalanced journal shows up in cek_validasi', 'JURNAL_TIDAK_SEIMBANG' in out, out)
rc, out, err = sql("BEGIN; UPDATE bns_trade_order SET status = 'FILLED' WHERE order_id = 3; SELECT aturan FROM bns_cek_validasi; ROLLBACK;")
check('Negative control: FILLED order without fills shows up', 'STATUS_TIDAK_SESUAI_EKSEKUSI' in out, out)

# PG plan for query_utama before/after composite index (indicative only; Oracle plan is produced by 07-index.sql)
_, before, _ = sql("EXPLAIN SELECT * FROM bns_query_utama;")
sql("CREATE INDEX bns_idx_order_akun_waktu ON bns_trade_order (account_id, submitted_at); ANALYZE bns_trade_order;")
_, after, _ = sql("EXPLAIN SELECT * FROM bns_query_utama;")
rep['pg_plan'] = dict(before=before.splitlines(), after=after.splitlines())
check('Twin plan uses the composite index after creation', 'bns_idx_order_akun_waktu' in after and 'bns_idx_order_akun_waktu' not in before,
      before.splitlines()[0][:90] + ' → ' + [l for l in after.splitlines() if 'idx' in l][0].strip()[:90] if 'bns_idx_order_akun_waktu' in after else after)
sql("DROP INDEX bns_idx_order_akun_waktu;")

# empty strings would behave differently in Oracle ('' = NULL)
_, out, _ = sql(' UNION ALL '.join(f"SELECT '{t['name']}.{c['name']}' FROM bns_{t['name']} WHERE {c['name']} = ''" for t in S['tables'] for c in t['cols'] if c['type'].startswith('VARCHAR2')) + ';')
check("No empty strings (Oracle treats '' as NULL)", out == '', out[:200])

ok = sum(c['ok'] for c in rep['checks']); n = len(rep['checks'])
print(f'\n{ok}/{n} checks passed')
json.dump(rep, open(TOOLS + '/verify_report.json', 'w'), indent=1)
sys.exit(0 if ok == n else 1)
