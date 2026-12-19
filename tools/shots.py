# usage: shots.py out.jpg W H cols spec...   spec = "gate" or "i[:tr[:to[:x[:y]]]]"
import asyncio, sys, os, io
from playwright.async_api import async_playwright
from PIL import Image
NM = '/home/claude/der/tools/node_modules/'
out, W, H, cols = sys.argv[1], int(sys.argv[2]), int(sys.argv[3]), int(sys.argv[4]); specs = sys.argv[5:]
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(executable_path='/usr/bin/google-chrome', args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'])
        ctx = await b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=1)
        async def cdn(route):
            u = route.request.url
            if 'cdn.jsdelivr.net/npm/three@0.170.0/' in u: await route.fulfill(path=NM + 'three/' + u.split('three@0.170.0/')[1], content_type='text/javascript')
            else: await route.abort()
        await ctx.route('https://**/*', cdn); pg = await ctx.new_page()
        pg.on('console', lambda m: m.type == 'error' and print('PAGE', m.text[:400])); pg.on('pageerror', lambda e: print('PAGE uncaught', str(e)[:600]))
        await pg.add_init_script('window.PG_MANUAL = true'); await pg.goto('http://localhost:8776/index.html')
        try: await pg.wait_for_function('window.PG && document.getElementById("gate").classList.contains("ready")', timeout=120000)
        except Exception as e: print('not ready', e); await pg.screenshot(path='/tmp/k3/notready.png'); await b.close(); return
        ims = []
        if os.environ.get('EVAL'): await pg.evaluate(os.environ['EVAL'])
        for s in specs:
            if s == 'gate': await pg.wait_for_timeout(1500); r = await pg.evaluate('PG.shot({gate:true,gear:0,yaw:2.6})')
            else:
                q = s.split(':'); f = lambda k, d=None: float(q[k]) if len(q) > k and q[k] else d; o = {'u': f(0), 'yaw': f(1, .5), 'pitch': f(2, .16), 'gear': int(f(3, 1)), 'T': f(4)}
                r = await pg.evaluate('o => PG.shot(o)', o); await pg.wait_for_timeout(int(os.environ.get('WAIT', '1400')))
            if os.environ.get('UI') == '0': await pg.add_style_tag(content='.ui,.gate,.sheet{display:none!important}')
            ims.append((s, r, Image.open(io.BytesIO(await pg.screenshot(type='jpeg', quality=88)))))
        await b.close()
    sc = int(os.environ.get('SCALE', '480')); ch = int(sc * H / W); rows = (len(ims) + cols - 1) // cols; sheet = Image.new('RGB', (cols * sc, rows * ch))
    for k, (s, r, im) in enumerate(ims): sheet.paste(im.resize((sc, ch), Image.LANCZOS), ((k % cols) * sc, (k // cols) * ch)); print(s, r)
    sheet.save(out, quality=86); print('sheet', sheet.size, out)
asyncio.run(main())
