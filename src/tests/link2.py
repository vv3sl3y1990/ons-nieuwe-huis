import asyncio
from playwright.async_api import async_playwright
ARGS=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=ARGS); errs=[]
        ctx=await b.new_context(viewport={'width':1200,'height':800}); pg=await ctx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[2].joinpath('sleeppagina','index.html').as_uri()+'')
        # simuleer bestaande opstelling van de gebruiker zonder nieuwe items, eikenkast op oude plek
        await pg.evaluate("()=>{const s=items.filter(i=>!/^Stoel|Bureaustoel|Sonos/.test(i.name));const k=s.find(i=>i.name==='Eiken kast');k.x=721.31;k.y=332.67;localStorage.setItem('flierveld43-v1',JSON.stringify(s));localStorage.removeItem('flierveld43-v1-3d2')}")
        await pg.reload(); await pg.wait_for_timeout(500)
        print(await pg.evaluate("()=>[items.length,items.filter(i=>/^Stoel/.test(i.name)).length,items.find(i=>i.name==='Eiken kast').x,items.some(i=>i.name==='Sonos Sub'),items.some(i=>i.name==='Bureaustoel Jessie')]"))
        await pg.reload(); await pg.wait_for_timeout(300); print('na 2e laden',await pg.evaluate("items.length"))
        await pg.click('#to3d'); await pg.wait_for_timeout(300); code=await pg.input_value('#code3d')
        pg2=await ctx.new_page(); pg2.on('pageerror',lambda e:errs.append(str(e)))
        await pg2.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+'')
        await pg2.wait_for_function('window.__game && !document.getElementById("go").disabled',timeout=60000)
        print('std',await pg2.evaluate('__game.count()'))
        await pg2.click('#mine2'); await pg2.fill('#code',code); await pg2.click('#apply'); print(await pg2.inner_text('#lmsg'))
        await pg.screenshot(path='/tmp/sleep0.png')
        print(errs); await b.close()
asyncio.run(main())
