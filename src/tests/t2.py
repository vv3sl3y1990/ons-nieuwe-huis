import sys,json,asyncio
from playwright.async_api import async_playwright
# usage: t2.py plan.json ; plan items: [name, js_before, x,z,lvl,yaw,pitch] or [name, js] (js only, then screenshot)
async def main():
    plan=json.load(open(sys.argv[1]))
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':900,'height':560})
        errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m:m.type in('error','warning') and errs.append(m.text))
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+'')
        try: await pg.wait_for_function('window.__game && !document.getElementById("go").disabled',timeout=90000)
        except Exception as e: print('ERR',errs); raise
        await pg.click('#go')
        for it in plan:
            name=it[0]; js=it[1]
            if js: await pg.evaluate(js)
            if len(it)>2 and it[2] is not None:
                await pg.evaluate('([x,z,l,yaw,pitch])=>{const g=__game;g.P.x=x;g.P.z=z;g.P.y=[0,2.69,5.4][l];g.P.yaw=yaw;g.P.pitch=pitch;}',it[2:7])
            await pg.wait_for_timeout(it[7] if len(it)>7 else 400)
            if name: await pg.screenshot(path=f'v_{name}.png',timeout=120000)
        print('errors:',errs[:8])
        await b.close()
asyncio.run(main())
