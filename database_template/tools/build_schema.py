"""Builds the single ERD v1.1 definition (schema_v11.json) from the v1.0 dictionary and changes_v11.py.

Everything else (Oracle DDL, lab data dictionary, DBML, CSV, diagrams, PDF) is generated from schema_v11.json.
Run: python3 build_schema.py   → writes schema_v11.json and prints the validation report.
"""
import os as _os
TOOLS = _os.path.dirname(_os.path.abspath(__file__))
ROOT = _os.path.dirname(TOOLS)
import json, re, copy, sys
from changes_v11 import PATCHES, NEW, DOMAINS, PK_NAMES, C

PREFIX = 'BNS_'
V10 = json.load(open(TOOLS + '/v10.json'))

ORACLE_RESERVED = set('''ACCESS ADD ALL ALTER AND ANY AS ASC AUDIT BETWEEN BY CHAR CHECK CLUSTER COLUMN COMMENT COMPRESS CONNECT CREATE CURRENT DATE
DECIMAL DEFAULT DELETE DESC DISTINCT DROP ELSE EXCLUSIVE EXISTS FILE FLOAT FOR FROM GRANT GROUP HAVING IDENTIFIED IMMEDIATE IN INCREMENT INDEX
INITIAL INSERT INTEGER INTERSECT INTO IS LEVEL LIKE LOCK LONG MAXEXTENTS MINUS MLSLABEL MODE MODIFY NOAUDIT NOCOMPRESS NOT NOWAIT NULL NUMBER OF
OFFLINE ON ONLINE OPTION OR ORDER PCTFREE PRIOR PUBLIC RAW RENAME RESOURCE REVOKE ROW ROWID ROWNUM ROWS SELECT SESSION SET SHARE SIZE SMALLINT
START SUCCESSFUL SYNONYM SYSDATE TABLE THEN TO TRIGGER UID UNION UNIQUE UPDATE USER VALIDATE VALUES VARCHAR VARCHAR2 VIEW WHENEVER WHERE WITH'''.split())

LONG_TEXT = {'body', 'text_content', 'claim_excerpt', 'detail', 'reason', 'resolution_note', 'comment', 'bio', 'thesis', 'risk_statement',
             'conflict_disclosure', 'description'}
NAME_TEXT = {'title', 'name', 'publisher', 'provider_name', 'provider', 'model_identifier', 'masked_label', 'simulated_bank_label', 'issuer'}
URI_TEXT = {'text_uri', 'canonical_url', 'storage_key', 'credential_secret_ref', 'embedding_ref', 'evidence_ref', 'license_reference', 'deep_link',
            'page_or_section'}
KEY_TEXT = {'idempotency_key', 'client_order_key', 'event_key', 'execution_key', 'dedupe_key', 'source_event_key', 'external_event_id',
            'external_order_id', 'external_id_token', 'correlation_id', 'aggregate_key', 'resource_key', 'provider_message_id', 'subject_key',
            'reason_code', 'aggregate_type', 'event_type', 'resource_type', 'mime_type', 'device_key_hash'}
VERSION_TEXT = {'engine_version', 'rules_version', 'tool_version', 'prompt_policy_version', 'method_version', 'calendar_version', 'evaluation_reference',
                'embedding_model', 'time_zone', 'timezone', 'reporting_period'}
MONEY_COLS_V10 = True  # every v1.0 numeric(24,8) is an IDR amount or price → NUMBER(15,2)


def map_type(name, v10type):
    base = v10type.split(' / ')[0].strip()
    if base == 'uuid': return 'NUMBER'
    if base == 'text':
        if name in LONG_TEXT: return 'VARCHAR2(4000)'
        if name in NAME_TEXT: return 'VARCHAR2(200)'
        if name in URI_TEXT: return 'VARCHAR2(500)'
        if name in KEY_TEXT: return 'VARCHAR2(120)'
        if name in VERSION_TEXT: return 'VARCHAR2(60)'
        return 'VARCHAR2(400)'
    m = re.match(r'(?:varchar|char)\((\d+)\)', base)
    if m: return f'VARCHAR2({m.group(1)})'
    return {'integer': 'NUMBER(10)', 'bigint': 'NUMBER(19)', 'numeric(24,8)': 'NUMBER(15,2)', 'boolean': 'NUMBER(1)', 'jsonb': 'JSON',
            'timestamptz': 'TIMESTAMP', 'date': 'DATE'}[base]


ENUM_RE = re.compile(r'^([A-Z][A-Z0-9_]*(?: / [A-Z][A-Z0-9_]*)+)\.?$')


def from_v10(tname, t):
    cols = []
    for name, typ, mean in t['cols']:
        if name in ('id',): continue
        keys = typ.split(' / ')[1] if ' / ' in typ else ''
        fk = None
        m = re.search(r'\s*FK: (\w+)\.id', mean)
        if m:
            fk = 'app_users' if m.group(1) == 'app_user' else m.group(1)
            mean = mean[:m.start()].strip()
        c = C(name, map_type(name, typ), null=('NULL' in keys and 'NOT NULL' not in keys), desc=mean, fk=fk, uq=('UQ' in keys))
        em = ENUM_RE.match(mean)
        if em: c['check'] = [x.strip() for x in em.group(1).split('/')]
        if mean.startswith('Initial scope EQUITY'): c['check'] = ['EQUITY']
        if name in ('currency', 'base_currency', 'valuation_currency') and c['type'] == 'VARCHAR2(3)': c['check'] = ['IDR']
        cols.append(c)
    uniques = []
    for u in re.finditer(r'(?<!Partial )UNIQUE\(([^)]*)\)', t['integrity']):
        cols_u = [x.strip() for x in u.group(1).split(',')]
        uniques.append(cols_u)
    return dict(name=tname, stage=t['stage'], desc=t['desc'], cols=cols, uniques=uniques, checks=[], partial_uniques=[], indexes=[],
                integrity=t['integrity'], origin='v1.0', changes=[])


def build():
    tables = {}
    changelog = []
    for tname, t in V10.items():
        T = from_v10(tname, t)
        P = PATCHES.get(tname)
        if P:
            ch = []
            if 'rename' in P:
                ch.append(f"Renamed {tname} → {P['rename']}"); T['name'] = P['rename']; T['renamed_from'] = tname
            for old, new in P.get('rename_cols', {}).items():
                for c in T['cols']:
                    if c['name'] == old: c['name'] = new
                for u in T['uniques']:
                    u[:] = [new if x == old else x for x in u]
                ch.append(f'Column {old} → {new}')
            for d in P.get('drop', []):
                T['cols'] = [c for c in T['cols'] if c['name'] != d]; ch.append(f'Dropped {d}')
            for cname, mod in P.get('modify', {}).items():
                c = next(c for c in T['cols'] if c['name'] == cname)
                c.update(mod)
                bits = []
                if 'check' in mod: bits.append('allowed values')
                if 'null' in mod: bits.append('nullable' if mod['null'] else 'required')
                if 'default' in mod: bits.append('default')
                if bits: ch.append(f"Changed {cname} ({', '.join(bits)})")
            if P.get('add_first'):
                T['cols'] = P['add_first'] + T['cols']; ch += [f"Added {c['name']}" for c in P['add_first']]
            if P.get('add'):
                T['cols'] += P['add']; ch += [f"Added {c['name']}" for c in P['add']]
            for key, neworder in P.get('unique_order', {}).items():
                for u in T['uniques']:
                    if ','.join(u) == key: u[:] = neworder; ch.append(f"Unique key reordered to ({', '.join(neworder)})")
            if P.get('checks'):
                T['checks'] += P['checks']; ch.append('Added row checks: ' + ', '.join(n for n, _ in P['checks']))
            if P.get('uniques'):
                T['uniques'] += P['uniques']; ch.append('Added unique key: ' + '; '.join(', '.join(u) for u in P['uniques']))
            if P.get('partial_uniques'):
                T['partial_uniques'] += P['partial_uniques']; ch.append('Added partial unique index')
            if P.get('indexes'):
                T['indexes'] += P['indexes']; ch.append('Added index: ' + ', '.join(n for n, _ in P['indexes']))
            if 'stage' in P:
                ch.append(f"Stage {T['stage']} → {P['stage']}"); T['stage'] = P['stage']
            if 'integrity_set' in P: T['integrity'] = P['integrity_set']
            if 'integrity_append' in P: T['integrity'] = T['integrity'].rstrip() + ' ' + P['integrity_append']
            T['origin'] = 'v1.0 (changed)'
            T['changes'] = ch; T['why'] = P.get('why', '')
            changelog.append(dict(table=T['name'], kind='CHANGED', changes=ch, why=P.get('why', '')))
        tables[T['name']] = T
    for N in NEW:
        T = dict(name=N['name'], stage=N['stage'], desc=N['desc'], cols=copy.deepcopy(N['cols']), uniques=N.get('uniques', []),
                 checks=N.get('checks', []), partial_uniques=N.get('partial_uniques', []), indexes=N.get('indexes', []), integrity=N['integrity'], origin='v1.1 (new)',
                 changes=['New table'], why=N['why'])
        tables[T['name']] = T
        changelog.append(dict(table=T['name'], kind='NEW', changes=['New table'], why=N['why']))
    changelog.append(dict(table='analytics_event', kind='REPLACED', changes=['Proposed in the addendum; replaced by analytics_bucket before release'],
                          why='Correction 4: aggregate analytics without subject identifiers.'))

    # domains / order
    order = [t for ts in DOMAINS.values() for t in ts]
    missing = set(tables) - set(order); extra = set(order) - set(tables)
    assert not missing and not extra, (missing, extra)
    for dom, ts in DOMAINS.items():
        for t in ts: tables[t]['domain'] = dom

    # physical layer
    for t in tables.values():
        t['physical'] = PREFIX + t['name'].upper()
        t['pk'] = PK_NAMES.get(t['name'], t['name'] + '_id')
        pkcol = dict(name=t['pk'], type='NUMBER', null=False, desc='Primary key (identity, starts at 1001; seed rows use explicit ids below 1000).',
                     fk=None, uq=False, default=None, check=None, is_pk=True)
        t['cols'] = [pkcol] + [c for c in t['cols']]
        t['cols'] = [c for c in t['cols'] if c['name'] != 'created_at'] + [C('created_at', 'TIMESTAMP', desc='UTC creation timestamp.')]
        for c in t['cols']:
            c.setdefault('is_pk', False)
            if c['name'] == 'created_at':
                c['default'] = 'SYS_EXTRACT_UTC(SYSTIMESTAMP)'; c['desc'] = 'UTC creation timestamp.'
            if c['type'] == 'JSON':
                c['type'] = 'VARCHAR2(4000)'; c['json'] = True
            else:
                c['json'] = c.get('json', False)
            if c['type'] == 'NUMBER(1)' and c['check'] is None: c['check'] = [0, 1]
            if c['name'] == 'version' and c['type'] == 'NUMBER(19)' and not c.get('default'): c['default'] = '0'
        # self-references and FK target columns
        for c in t['cols']:
            if c['fk']:
                c['fk_col'] = PK_NAMES.get(c['fk'], c['fk'] + '_id')
        # v1.0 self-FK columns that pointed at "id"
    # composite FK (community_post current revision)
    tables['community_post']['composite_fks'] = [dict(name='fk_bns_community_post_current_rev', cols=['post_id', 'current_revision_no'],
                                                      ref='post_revision', ref_cols=['post_id', 'revision_no'])]
    for t in tables.values(): t.setdefault('composite_fks', [])

    # constraint names
    for t in tables.values():
        tl = t['name']
        t['pk_name'] = f'pk_bns_{tl}'
        for c in t['cols']:
            if c['fk']:
                base = c['name'][:-3] if c['name'].endswith('_id') else c['name']
                c['fk_name'] = f'fk_bns_{tl}_{base}'
            if c['uq']: c['uq_name'] = f'uq_bns_{tl}_{c["name"]}'
            if c['check'] is not None: c['ck_name'] = f'ck_bns_{tl}_{c["name"]}'
            if c['json']: c['json_ck_name'] = f'ck_bns_{tl}_{c["name"]}_json'
        t['unique_constraints'] = [dict(name=f'uq_bns_{tl}_' + '_'.join(u), cols=u) for u in t['uniques']]
        t['table_checks'] = [dict(name=f'ck_bns_{tl}_{n}', expr=e) for n, e in t['checks']]
        t['partial_unique_indexes'] = [dict(name=f'ux_bns_{tl}_{n}', cols=cols, where=w) for n, cols, w in t['partial_uniques']]
        # Plain (non-unique) indexes for frequent lookups, e.g. the newest quote of a stock.
        t['plain_indexes'] = [dict(name=f'ix_bns_{tl}_{n}', cols=cols) for n, cols in t['indexes']]

    ordered = [tables[n] for n in order]
    return ordered, changelog


def check_expr(c):
    ch = c['check']
    if isinstance(ch, list):
        vals = ', '.join(str(v) if isinstance(v, int) else "'" + v + "'" for v in ch)
        return f"{c['name']} IN ({vals})"
    return ch


def validate(tables):
    errs, warns = [], []
    by = {t['name']: t for t in tables}
    names = set()
    fks = 0
    for t in tables:
        colnames = [c['name'] for c in t['cols']]
        if len(colnames) != len(set(colnames)): errs.append(f"{t['name']}: duplicate column")
        if sum(c['is_pk'] for c in t['cols']) != 1: errs.append(f"{t['name']}: not exactly one PK")
        if 'created_at' not in colnames: errs.append(f"{t['name']}: no created_at")
        for c in t['cols']:
            if c['name'].upper() in ORACLE_RESERVED: errs.append(f"{t['name']}.{c['name']}: Oracle reserved word")
            if len(c['name']) > 128: errs.append(f"{t['name']}.{c['name']}: too long")
            if c['fk']:
                fks += 1
                if c['fk'] not in by: errs.append(f"{t['name']}.{c['name']}: FK to missing table {c['fk']}")
                elif by[c['fk']]['pk'] != c['fk_col']: errs.append(f"{t['name']}.{c['name']}: FK column mismatch")
            for k in ('fk_name', 'uq_name', 'ck_name', 'json_ck_name'):
                if c.get(k):
                    if c[k] in names: errs.append(f'duplicate constraint {c[k]}')
                    names.add(c[k])
        for u in t['unique_constraints']:
            for col in u['cols']:
                if col not in colnames: errs.append(f"{t['name']}: unique on missing column {col}")
            if u['name'] in names: errs.append(f"duplicate {u['name']}")
            names.add(u['name'])
        for k in t['table_checks']:
            for ident in re.findall(r'\b([a-z_][a-z0-9_]*)\b', k['expr']):
                if ident not in colnames and ident.upper() not in ('AND', 'OR', 'NOT', 'NULL', 'IS', 'IN', 'BETWEEN', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END'):
                    errs.append(f"{t['name']} check {k['name']}: unknown identifier {ident}")
            if k['name'] in names: errs.append(f"duplicate {k['name']}")
            names.add(k['name'])
        for p in t['partial_unique_indexes']:
            for col in p['cols']:
                if col not in colnames: errs.append(f"{t['name']}: partial unique on missing {col}")
        for ix in t['plain_indexes']:
            for col in ix['cols']:
                if col not in colnames: errs.append(f"{t['name']}: index on missing {col}")
            if ix['name'] in names: errs.append(f"duplicate {ix['name']}")
            names.add(ix['name'])
        for cf in t['composite_fks']:
            fks += 1
            if cf['ref'] not in by: errs.append('composite FK to missing table')
            else:
                rc = [c['name'] for c in by[cf['ref']]['cols']]
                if not all(x in rc for x in cf['ref_cols']): errs.append('composite FK to missing columns')
                if not any(u['cols'] == cf['ref_cols'] for u in by[cf['ref']]['unique_constraints']): errs.append('composite FK target not unique')
        for c in t['cols']:
            if c['type'] == 'FLOAT': errs.append('FLOAT used')
        money = [c for c in t['cols'] if re.search(r'(amount|price|cash|cost|pnl|balance|buying_power|withdrawable|turnover|limit)$', c['name'])
                 and c['type'] not in ('NUMBER(15,2)',) and not c['name'].endswith('_id')]
        for c in money:
            if c['type'].startswith('NUMBER') and c['type'] != 'NUMBER(12,4)':
                warns.append(f"{t['name']}.{c['name']}: money-like column typed {c['type']}")
    return errs, warns, fks


if __name__ == '__main__':
    tables, changelog = build()
    errs, warns, fks = validate(tables)
    for t in tables:
        for c in t['cols']:
            if c['check'] is not None: c['check_sql'] = check_expr(c)
    out = dict(version='1.1', date='2026-12-02', prefix=PREFIX, tables=tables, changelog=changelog, domains=list(DOMAINS.keys()),
               stats=dict(tables=len(tables), fks=fks, new=sum(t['origin'] == 'v1.1 (new)' for t in tables),
                          changed=sum(t['origin'] == 'v1.0 (changed)' for t in tables), unchanged=sum(t['origin'] == 'v1.0' for t in tables),
                          stages={s: sum(t['stage'] == s for t in tables) for s in ('MVP', 'PILOT', 'FUTURE')}))
    json.dump(out, open(TOOLS + '/schema_v11.json', 'w'), indent=1)
    print(json.dumps(out['stats']))
    print('ERRORS', len(errs)); [print(' ', e) for e in errs]
    print('WARNINGS', len(warns)); [print(' ', w) for w in warns]
    sys.exit(1 if errs else 0)
