"""Render a vehicle and run the floating-part check.
usage: python3 render.py <vehicle-id> [outprefix]
Writes renders/<id>_{hero,front,rear,top,low}.png and prints the check JSON."""
import sys, asyncio, json
from playwright.async_api import async_playwright
VID = sys.argv[1]; OUT = sys.argv[2] if len(sys.argv) > 2 else f'/home/claude/russia/renders/{VID}'
THREE = '/home/claude/render/node_modules/three/build/three.min.js'
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--allow-file-access-from-files'])
        pg = await b.new_page(viewport={'width':1000,'height':700})
        errs = []
        pg.on('pageerror', lambda e: errs.append('pageerror: '+str(e)))
        pg.on('console', lambda m: errs.append('console: '+m.text) if m.type=='error' and 'Failed to load resource' not in m.text else None)
        await pg.route('**/three.min.js', lambda r: r.fulfill(path=THREE, content_type='application/javascript'))
        await pg.route('https://fonts.googleapis.com/**', lambda r: r.fulfill(body='', content_type='text/css'))
        await pg.goto(f'file:///home/claude/russia/index.html#{VID}')
        await pg.wait_for_timeout(1500)
        ok = await pg.evaluate(f"VEHICLES.some(v=>v.id==='{VID}')")
        if not ok: print(json.dumps({'error':'vehicle id not registered', 'errors':errs})); await b.close(); return
        await pg.evaluate("window.__noMerge = true")
        await pg.evaluate(f"__show('{VID}')")
        await pg.evaluate("document.querySelector('.bar').style.display='none'")
        views = {'hero':(0.72,0.55), 'front':(1.75,0.18), 'rear':(-2.3,0.45), 'top':(0.72,1.45), 'low':(-0.9,0.08)}
        for name,(az,el) in views.items():
            await pg.evaluate(f"__view({az},{el})"); await pg.wait_for_timeout(500)
            await pg.screenshot(path=f'{OUT}_{name}.png')
        chk = await pg.evaluate("__check()")
        chk['errors'] = errs
        print(json.dumps(chk, indent=1))
        await b.close()
asyncio.run(main())
