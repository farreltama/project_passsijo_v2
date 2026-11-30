"""Domain diagrams (SVG, for the PDF and docs/erd-v1.1/svg) and the full lab ERD (erd.drawio.png with embedded draw.io XML)."""
import os as _os
TOOLS = _os.path.dirname(_os.path.abspath(__file__))
ROOT = _os.path.dirname(TOOLS)
import json, os, re, subprocess, html, zlib, struct, urllib.parse
S = json.load(open(TOOLS + '/schema_v11.json'))
T = {t['name']: t for t in S['tables']}
OUTSVG = ROOT + '/docs/erd-v1.1/svg'
os.makedirs(OUTSVG, exist_ok=True)
TEAL, PILOT, FUTURE, NEW = '#0b6e79', '#b3661b', '#6b7280', '#1c4587'
STAGE_COL = {'MVP': TEAL, 'PILOT': PILOT, 'FUTURE': FUTURE}
e = lambda s: html.escape(str(s), quote=True)
slug = lambda s: re.sub(r'[^a-z0-9]+', '-', s.lower()).strip('-')

def key_of(c):
    k = []
    if c['is_pk']: k.append('PK')
    if c['fk']: k.append('FK')
    if c['uq']: k.append('UQ')
    return ' '.join(k)

def in_unique(t, c):
    return any(c['name'] in u['cols'] for u in t['unique_constraints'])

def domain_dot(dom, tables):
    names = set(tables)
    L = ['digraph G {', 'graph [rankdir=LR, splines=true, nodesep=0.35, ranksep=1.1, fontname="Helvetica", bgcolor="white", pad=0.2];',
         'node [shape=plaintext, fontname="Helvetica", fontsize=10];', 'edge [color="#7a8793", penwidth=1.0, fontname="Helvetica", fontsize=8, fontcolor="#5b6670"];']
    for n in tables:
        t = T[n]
        head = STAGE_COL[t['stage']]
        badge = ' ★ new' if t['origin'] == 'v1.1 (new)' else (' ✎ changed' if t['origin'] == 'v1.0 (changed)' else '')
        rows = [f'<TR><TD COLSPAN="2" BGCOLOR="{head}" ALIGN="LEFT" CELLPADDING="5"><FONT COLOR="white"><B>{e(t["physical"].lower())}</B>  [{t["stage"]}]{badge}</FONT></TD></TR>']
        shown = [c for c in t['cols'] if c['is_pk'] or c['fk'] or c['uq'] or in_unique(t, c) or c['name'] in ('status', 'code', 'symbol', 'username')]
        for c in shown:
            k = key_of(c) or ('UQ*' if in_unique(t, c) else '')
            ext = ''
            if c['fk'] and c['fk'] not in names:
                ext = f'<FONT COLOR="#8a94a0" POINT-SIZE="8">  → {e(T[c["fk"]]["physical"].lower())}</FONT>'
            nul = ' ?' if c['null'] else ''
            rows.append(f'<TR><TD PORT="{c["name"]}_l" ALIGN="LEFT" BGCOLOR="#eef6f7">{('<FONT POINT-SIZE="8" COLOR="#0b6e79"><B>' + k + '</B></FONT>') if k else ' '}</TD>'
                        f'<TD PORT="{c["name"]}" ALIGN="LEFT">{e(c["name"])}{nul}{ext}</TD></TR>')
        rest = len(t['cols']) - len(shown)
        if rest > 0:
            rows.append(f'<TR><TD COLSPAN="2" ALIGN="LEFT"><FONT POINT-SIZE="8" COLOR="#8a94a0">+ {rest} kolom lain (lihat kamus data)</FONT></TD></TR>')
        L.append(f'"{n}" [label=<<TABLE BORDER="1" COLOR="#9fb3bf" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3">{"".join(rows)}</TABLE>>];')
    for n in tables:
        for c in T[n]['cols']:
            if c['fk'] and c['fk'] in names:
                p = T[c['fk']]
                uniq = c['uq'] or any(u['cols'] == [c['name']] for u in T[n]['unique_constraints'])
                head = 'teeodot' if c['null'] else 'teetee'
                tail = 'teeodot' if uniq else 'crowodot'
                L.append(f'"{n}":"{c["name"]}":e -> "{c["fk"]}":"{p["pk"]}_l":w [dir=both, arrowhead={head}, arrowtail={tail}];')
        for cf in T[n]['composite_fks']:
            L.append(f'"{n}":"post_id" -> "{cf["ref"]}":"post_id" [dir=both, arrowhead=teeodot, arrowtail=teeodot, style=dashed, label="current revision"];')
    L.append('}')
    return '\n'.join(L)

def build_domains():
    out = []
    for i, dom in enumerate(S['domains'], 1):
        tables = [t['name'] for t in S['tables'] if t['domain'] == dom]
        dot = domain_dot(dom, tables)
        fn = f'{OUTSVG}/{i:02d}-{slug(dom)}.svg'
        r = subprocess.run(['dot', '-Tsvg', '-o', fn], input=dot, text=True, capture_output=True)
        if r.returncode: raise SystemExit(r.stderr)
        out.append((i, dom, fn, tables))
    return out

# ───────────────────────── full lab ERD (all columns, draw.io editable PNG) ─────────────────────────
NAVY, ORANGE = '#1C4587', '#F06634'
def full_dot():
    L = ['digraph ERD {', 'graph [rankdir=LR, splines=true, nodesep=0.25, ranksep=0.9, fontname="Helvetica", bgcolor="white", pad=0.4, newrank=true, compound=true];',
         'node [shape=plaintext, fontname="Helvetica", fontsize=11];', 'edge [color="#6d7a88", penwidth=0.8, arrowsize=0.7];']
    for i, dom in enumerate(S['domains'], 1):
        L.append(f'subgraph "cluster_{i}" {{ label=<<B>{e(dom)}</B>>; fontsize=22; fontcolor="{NAVY}"; style="rounded,filled"; fillcolor="#f4f7fb"; color="#c9d6e8"; margin=18;')
        for t in [t for t in S['tables'] if t['domain'] == dom]:
            head = NAVY if t['stage'] == 'MVP' else (ORANGE if t['stage'] == 'PILOT' else '#6b7280')
            rows = [f'<TR><TD COLSPAN="3" BGCOLOR="{head}" CELLPADDING="6"><FONT COLOR="white" POINT-SIZE="13"><B>{e(t["physical"])}</B></FONT></TD></TR>']
            for c in t['cols']:
                k = key_of(c)
                rows.append(f'<TR><TD PORT="{c["name"]}_k" ALIGN="CENTER" BGCOLOR="#eef3fa" WIDTH="34">{('<FONT COLOR="' + NAVY + '" POINT-SIZE="10"><B>' + k + '</B></FONT>') if k else ' '}</TD>'
                            f'<TD PORT="{c["name"]}" ALIGN="LEFT"><B>{e(c["name"])}</B></TD>'
                            f'<TD PORT="{c["name"]}_t" ALIGN="LEFT"><FONT COLOR="#6b7a8c">{e(c["type"])}{"" if not c["null"] else " ?"}</FONT></TD></TR>')
            L.append(f'"{t["name"]}" [label=<<TABLE BORDER="1" COLOR="{NAVY}" CELLBORDER="0" CELLSPACING="0" CELLPADDING="3">{"".join(rows)}</TABLE>>];')
        L.append('}')
    for t in S['tables']:
        for c in t['cols']:
            if c['fk']:
                p = T[c['fk']]
                L.append(f'"{t["name"]}":"{c["name"]}_t":e -> "{c["fk"]}":"{p["pk"]}_k":w [dir=both, arrowtail=crowodot, arrowhead={"teeodot" if c["null"] else "teetee"}];')
        for cf in t['composite_fks']:
            L.append(f'"{t["name"]}":"current_revision_no_t":e -> "{cf["ref"]}":"revision_no_k":w [dir=both, arrowtail=teeodot, arrowhead=teeodot, style=dashed];')
    L.append('}')
    return '\n'.join(L)

def drawio_xml(layout):
    """draw.io model from the Graphviz layout: one ER table shape per table, one row per column, ER edges row-to-row."""
    objs = {o['name']: o for o in layout['objects'] if 'name' in o and o['name'] in T}
    clusters = [o for o in layout['objects'] if o.get('name', '').startswith('cluster_')]
    H = float(layout['bb'].split(',')[3])
    pt = 96 / 72  # points → px
    cells = ['<mxCell id="0"/>', '<mxCell id="1" parent="0"/>']
    for cl in clusters:
        x0, y0, x1, y1 = map(float, cl['bb'].split(','))
        cells.append(f'<mxCell id="{cl["name"]}" value="{e(cl.get("label", "")).replace("&lt;B&gt;", "").replace("&lt;/B&gt;", "")}" '
                     f'style="rounded=1;arcSize=2;whiteSpace=wrap;html=1;fillColor=#F4F7FB;strokeColor=#C9D6E8;verticalAlign=top;align=left;spacingLeft=12;fontSize=22;fontStyle=1;fontColor={NAVY};" '
                     f'vertex="1" parent="1"><mxGeometry x="{x0*pt:.0f}" y="{(H-y1)*pt:.0f}" width="{(x1-x0)*pt:.0f}" height="{(y1-y0)*pt:.0f}" as="geometry"/></mxCell>')
    ROWH = 26
    for t in S['tables']:
        o = objs[t['name']]
        cx, cy = map(float, o['pos'].split(','))
        w = float(o['width']) * 72 * pt; hgt = (len(t['cols']) + 1) * ROWH + 4
        x = cx * pt - w / 2; y = (H - cy) * pt - hgt / 2
        head = NAVY if t['stage'] == 'MVP' else (ORANGE if t['stage'] == 'PILOT' else '#6B7280')
        tid = 't_' + t['name']
        cells.append(f'<mxCell id="{tid}" value="{t["physical"]}" style="shape=table;startSize={ROWH + 4};container=1;collapsible=1;childLayout=tableLayout;fixedRows=1;rowLines=0;'
                     f'fontStyle=1;align=center;resizeLast=1;html=1;fillColor={head};fontColor=#FFFFFF;strokeColor={NAVY};fontSize=13;" vertex="1" parent="1">'
                     f'<mxGeometry x="{x:.0f}" y="{y:.0f}" width="{w:.0f}" height="{hgt}" as="geometry"/></mxCell>')
        for i, c in enumerate(t['cols']):
            rid = f'{tid}__{c["name"]}'
            cells.append(f'<mxCell id="{rid}" value="" style="shape=tableRow;horizontal=0;startSize=0;swimlaneHead=0;swimlaneBody=0;fillColor=#FFFFFF;collapsible=0;dropTarget=0;'
                         f'points=[[0,0.5],[1,0.5]];portConstraint=eastwest;top=0;left=0;right=0;bottom=0;html=1;" vertex="1" parent="{tid}">'
                         f'<mxGeometry y="{ROWH + 4 + i * ROWH}" width="{w:.0f}" height="{ROWH}" as="geometry"/></mxCell>')
            cells.append(f'<mxCell id="{rid}__k" value="{key_of(c)}" style="shape=partialRectangle;connectable=0;fillColor=#EEF3FA;top=0;left=0;bottom=0;right=0;fontStyle=1;'
                         f'fontColor={NAVY};overflow=hidden;html=1;fontSize=11;" vertex="1" parent="{rid}"><mxGeometry width="40" height="{ROWH}" as="geometry"><mxRectangle width="40" height="{ROWH}" as="alternateBounds"/></mxGeometry></mxCell>')
            label = f'<b>{e(c["name"])}</b>&nbsp;&nbsp;<font color=&quot;#6B7A8C&quot;>{e(c["type"])}{" ?" if c["null"] else ""}</font>'
            cells.append(f'<mxCell id="{rid}__n" value="{e(label)}" style="shape=partialRectangle;connectable=0;fillColor=none;top=0;left=0;bottom=0;right=0;align=left;spacingLeft=6;'
                         f'overflow=hidden;html=1;fontSize=11;" vertex="1" parent="{rid}"><mxGeometry x="40" width="{w - 40:.0f}" height="{ROWH}" as="geometry"><mxRectangle width="{w - 40:.0f}" height="{ROWH}" as="alternateBounds"/></mxGeometry></mxCell>')
    n = 0
    for t in S['tables']:
        for c in t['cols']:
            if c['fk']:
                n += 1
                end = 'ERzeroToOne' if c['null'] else 'ERmandOne'
                cells.append(f'<mxCell id="e{n}" style="edgeStyle=entityRelationEdgeStyle;fontSize=10;html=1;endArrow={end};startArrow=ERzeroToMany;endFill=0;startFill=0;strokeColor=#6D7A88;" '
                             f'edge="1" parent="1" source="t_{t["name"]}__{c["name"]}" target="t_{c["fk"]}__{T[c["fk"]]["pk"]}"><mxGeometry relative="1" as="geometry"/></mxCell>')
        for cf in t['composite_fks']:
            n += 1
            cells.append(f'<mxCell id="e{n}" style="edgeStyle=entityRelationEdgeStyle;html=1;dashed=1;endArrow=ERzeroToOne;startArrow=ERzeroToOne;endFill=0;startFill=0;strokeColor=#6D7A88;" '
                         f'edge="1" parent="1" source="t_{t["name"]}__current_revision_no" target="t_{cf["ref"]}__revision_no"><mxGeometry relative="1" as="geometry"/></mxCell>')
    model = f'<mxGraphModel dx="1400" dy="900" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="0" pageScale="1" math="0" shadow="0"><root>{"".join(cells)}</root></mxGraphModel>'
    return f'<mxfile host="Electron" agent="bns-erd-generator" version="24.7.17"><diagram id="bns-erd-v11" name="ERD BIONS v1.1">{model}</diagram></mxfile>', n

def png_with_mxfile(png_path, xml):
    """Embed the draw.io XML in a tEXt chunk (keyword 'mxfile', URL-encoded) so the PNG opens as an editable diagram."""
    data = open(png_path, 'rb').read()
    assert data[:8] == b'\x89PNG\r\n\x1a\n'
    payload = b'mxfile\x00' + urllib.parse.quote(xml, safe='').encode('latin-1')
    chunk = struct.pack('>I', len(payload)) + b'tEXt' + payload
    chunk += struct.pack('>I', zlib.crc32(b'tEXt' + payload) & 0xffffffff)
    pos = 8 + 4 + 4 + 13 + 4  # after IHDR
    open(png_path, 'wb').write(data[:pos] + chunk + data[pos:])

if __name__ == '__main__':
    doms = build_domains()
    json.dump([[i, d, os.path.basename(f), ts] for i, d, f, ts in doms], open(TOOLS + '/domains.json', 'w'))
    print('domain svgs:', len(doms))
    dot = full_dot()
    open(TOOLS + '/erd_full.dot', 'w').write(dot)
    lay = subprocess.run(['dot', '-Tjson'], input=dot, text=True, capture_output=True)
    if lay.returncode: raise SystemExit(lay.stderr[:2000])
    layout = json.loads(lay.stdout)
    xml, nedges = drawio_xml(layout)
    os.makedirs(ROOT + '/docs', exist_ok=True)
    open(ROOT + '/docs/erd.drawio', 'w').write(xml)
    png = ROOT + '/docs/erd.drawio.png'
    subprocess.run(['dot', '-Tsvg', '-o', ROOT + '/docs/erd-v1.1/svg/00-erd-lengkap.svg'], input=dot, text=True, check=True)
    subprocess.run(['dot', '-Tpng', '-Gdpi=96', '-o', png], input=dot, text=True, check=True)
    png_with_mxfile(png, xml)
    print('edges in drawio:', nedges, 'bb', layout['bb'])
