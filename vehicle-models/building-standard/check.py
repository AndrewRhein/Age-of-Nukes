"""Check a building against the standard and take reference pictures.

usage: python3 check.py <building.js> [out-folder]        (default out-folder: renders/)

Writes <id>_game.png (the in-game camera), _close, _left, _back, _phone and one picture per stage
(_build1 _build2 _build3 _destroyed1 _destroyed2), then prints JSON:
  floating  parts that touch nothing, must be []
  errors    script errors, must be []
  minY      lowest point, must be 0
  stages    the same checks per stage, MISSING if there is none
  footprint size of everything except the grass. The game shrinks a model until its widest side fits the lot.

Needs: pip install playwright && playwright install chromium, and `npm install` in ../tools (three r128).
Set CHROME to use an installed Chrome instead of the Playwright one."""
import asyncio, json, os, re, sys
from pathlib import Path
from playwright.async_api import async_playwright

HERE = Path(__file__).resolve().parent
SRC = Path(sys.argv[1]).resolve()
OUT = Path(sys.argv[2] if len(sys.argv) > 2 else HERE / 'renders'); OUT.mkdir(parents=True, exist_ok=True)
VID = re.search(r"registerBuilding\(\{\s*id:\s*'([^']+)'", SRC.read_text()).group(1)
THREE = Path(os.environ.get('THREE_JS', HERE.parent / 'tools/node_modules/three/build/three.min.js'))
REL = os.path.relpath(SRC, HERE).replace(os.sep, '/')
LISTED = f'<script src="{REL}">' in (HERE / 'index.html').read_text()   # already in the viewer
URL = (HERE / 'index.html').as_uri() + ('' if LISTED else f'?add={REL}') + '#' + VID
VIEWS = {'game': (.7854, .5236, 1), 'close': (.7854, .5236, .5), 'left': (-.3, .45, 1), 'back': (3.93, .5236, 1)}

BOUNDS = """() => { const r = __check(); delete r.size; const B = new THREE.Box3(), b = new THREE.Box3();
  __root().traverse(o => { if (o.isMesh && o.name !== 'terrain') B.union(b.setFromObject(o)); });
  const s = B.getSize(new THREE.Vector3()); r.footprint = [s.x, s.z].map(v => +v.toFixed(1)); r.height = +s.y.toFixed(1); return r; }"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path=os.environ.get('CHROME') or None,
            args=['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--allow-file-access-from-files'])
        async def page(**kw):
            pg = await (await b.new_context(**kw)).new_page()
            if THREE.exists(): await pg.route('**/three.min.js', lambda r: r.fulfill(path=str(THREE), content_type='application/javascript'))
            await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
            errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
            pg.on('console', lambda m: errs.append(m.text) if m.type == 'error' and 'Failed to load resource' not in m.text else None)
            await pg.goto(URL)
            await pg.wait_for_timeout(2000); await pg.evaluate(f"__show('{VID}')")
            return pg, errs
        pg, errs = await page(viewport={'width': 1000, 'height': 700})
        await pg.add_style_tag(content='.bar,.hint{display:none!important}')
        dist = await pg.evaluate(f"VEHICLES.find(v => v.id === '{VID}').view.dist")
        for name, (az, el, k) in VIEWS.items():
            await pg.evaluate(f'__view({az},{el},{dist * k})'); await pg.wait_for_timeout(700)
            await pg.screenshot(path=str(OUT / f'{VID}_{name}.png'))
        res = await pg.evaluate(BOUNDS)
        # every authored state, from the game camera, on the finished building's lot
        states = await pg.evaluate("BUILDING_STAGES"); res['stages'] = {}
        for st in states:
            if not await pg.evaluate(f"VEHICLES.some(v => v.id === '{VID}--{st}')"): res['stages'][st] = 'MISSING'; continue
            await pg.evaluate(f"__show('{VID}--{st}')"); await pg.evaluate(f'__view(.7854,.5236,{dist})'); await pg.wait_for_timeout(900)
            await pg.screenshot(path=str(OUT / f'{VID}_{st}.png'))
            res['stages'][st] = await pg.evaluate(BOUNDS); a = res['stages'][st]
            if max(a['footprint']) > max(res['footprint']) + .1: a['warning'] = 'sticks out past the finished building'
        ph, e2 = await page(viewport={'width': 390, 'height': 780}, device_scale_factor=2)
        await ph.wait_for_timeout(700); await ph.screenshot(path=str(OUT / f'{VID}_phone.png'))
        res['errors'] = errs + e2; print(json.dumps(res, indent=1)); await b.close()

asyncio.run(main())
