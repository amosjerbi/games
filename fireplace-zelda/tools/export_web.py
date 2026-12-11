#!/usr/bin/env python3
"""Exports the DS build's scene to the three.js game (web-game/data/scene_data.js).

It runs nds/tools/convert.py up to the point where it writes C, so the room, the mantel,
the throwables, their tray icons and the tray layout are exactly the DS game's, then
writes them out as a JS file the page loads with a plain <script> (so it opens from disk).

Changes from the DS build:
  - no culling to the DS's 4:3 frustum (phones show wider or taller views)
  - the floor reaches further toward the camera
  - textures at their source resolution, not palettised
  - tray icons rendered at 64 px instead of 42

Run: python3 web-game/tools/export_web.py
"""
import base64, io, json, math, pathlib, sys

HERE = pathlib.Path(__file__).resolve().parent
ROOT = HERE.parent.parent
CONVERT = ROOT / 'nds' / 'tools' / 'convert.py'
OUT = HERE.parent / 'data' / 'scene_data.js'
SOUND = ROOT / 'nds' / 'tools' / 'src_assets' / 'fire_loop.mp3'

src = CONVERT.read_text()
src = src.split('# ------------------------------------------------------------------ write C')[0]
src = src.split('# ------------------------------------------------------------------ preview')[0]


def patch(old, new):
    global src
    assert old in src, 'convert.py changed: cannot find %r' % old
    src = src.replace(old, new, 1)


patch('def outside_view(pts):\n', 'def outside_view(pts):\n    return False\n')
patch('zmax = CAM[2] + 4', 'zmax = 460')
patch("        if name in s.ids: return s.ids[name]\n        im = im.convert('RGBA')\n",
      "        if name in s.ids: return s.ids[name]\n        im = im.convert('RGBA')\n"
      "        s.__dict__.setdefault('orig', {})[name] = im.copy()\n")

ns = {'__file__': str(CONVERT), '__name__': 'convert_for_web'}
sys.argv = [str(CONVERT)]
exec(compile(src, str(CONVERT), 'exec'), ns)

TEX, STATIC, ITEMS = ns['TEX'], ns['STATIC'], ns['ITEMS']
ITEM_ORDER, FUEL, TRAY = ns['ITEM_ORDER'], ns['FUEL'], ns['TRAY']
from PIL import Image


def png_url(im):
    b = io.BytesIO()
    im.save(b, 'PNG', optimize=True)
    return 'data:image/png;base64,' + base64.b64encode(b.getvalue()).decode()


R = lambda v, k=3: round(v, k)

# ---- textures that the geometry uses (particles and glows are drawn by the page)
used = {p['tex'] for p in STATIC if p['tex'] is not None}
for d in ITEMS.values():
    used |= {part['tex'] for part in d['parts'] if part['tex'] is not None}
tex_out, tex_index = [], {}
for i in sorted(used):
    T = TEX.list[i]
    im = TEX.orig.get(T['name'], T['img'])
    if T['transp']:   # cut-out: keep the alpha
        im = im.convert('RGBA')
    else:
        im = im.convert('RGB')
    tex_index[i] = len(tex_out)
    tex_out.append(dict(name=T['name'], src=png_url(im), repeat=bool(T['repeat']), cut=bool(T['transp'])))


def tri_fan(pts):
    return [(0, k, k + 1) for k in range(1, len(pts) - 1)]


# ---- the static room, batched by texture, lighting mode and alpha
batches = {}
for p in STATIC:
    key = (tex_index[p['tex']] if p['tex'] is not None else -1, p['mode'], p['alpha'])
    b = batches.setdefault(key, dict(tex=key[0], mode=key[1], alpha=key[2], pos=[], nrm=[], uv=[], col=[]))
    for tri in tri_fan(p['pts']):
        for k in tri:
            b['pos'] += [R(c, 2) for c in p['pts'][k]]
            b['nrm'] += [R(c, 3) for c in p['nrms'][k]]
            b['uv'] += [R(c, 4) for c in p['uvs'][k]]
            b['col'] += [R(c, 3) for c in p['color']]
static_out = list(batches.values())
for b in static_out:   # uniform colour: store it once
    cols = {tuple(b['col'][i:i + 3]) for i in range(0, len(b['col']), 3)}
    if len(cols) == 1:
        b['color'] = list(cols.pop()); del b['col']

# ---- the throwables
items_out = {}
for t in ITEM_ORDER:
    d = ITEMS[t]
    parts = []
    for part in d['parts']:
        pos, uv = [], []
        for q, u in part['polys']:
            for tri in tri_fan(q):
                for k in tri:
                    pos += [R(c, 3) for c in q[k]]
                    uv += [R(c, 4) for c in u[k]]
        parts.append(dict(pos=pos, uv=uv, tex=tex_index[part['tex']] if part['tex'] is not None else -1,
                          color=[R(c) for c in part['color']], emis=[R(c) for c in part['emis']],
                          lit=bool(part['lit']), cull=part['cull'], alpha=part['alpha']))
    home = d.get('home')
    items_out[t] = dict(parts=parts, r=R(d['r']), home=[R(c) for c in home] if home else None,
                        fuel=FUEL[t][0], burn=FUEL[t][1])

# ---- tray icons, a little larger than the DS's
ns['ICON'] = 64
icons = {t: png_url(ns['outline'](ns['render_icon'](t))) for t in ITEM_ORDER}

hearth = ns['BBTEX'][next(i for i, t in ns['BBTEX'].items() if t['name'] == 'hearth')]['img'].convert('RGB')

data = dict(
    textures=tex_out, static=static_out, items=items_out, order=ITEM_ORDER, icons=icons,
    tray=[dict(type=t, col=ns['COLS'].index(x), row=ns['ROWS'].index(y if y in ns['ROWS'] else y + 2), kind=k, slot=s)
          for t, x, y, k, s in TRAY],
    hearthTex=png_url(hearth),
    sound='data:audio/mpeg;base64,' + base64.b64encode(SOUND.read_bytes()).decode() if SOUND.exists() else None,
)
OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text('/* generated by web-game/tools/export_web.py from the DS build: do not edit */\nwindow.SCENE = ' +
               json.dumps(data, separators=(',', ':')) + ';\n')
nverts = sum(len(b['pos']) // 3 for b in static_out)
print('static: %d verts in %d batches; items: %d types; textures: %d; %d KB' %
      (nverts, len(static_out), len(items_out), len(tex_out), OUT.stat().st_size // 1024))
