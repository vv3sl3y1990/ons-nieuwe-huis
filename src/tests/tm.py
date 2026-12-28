import asyncio
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        ctx=await b.new_context(viewport={'width':844,'height':390},device_scale_factor=2,is_mobile=True,has_touch=True)
        pg=await ctx.new_page(); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+'')
        await pg.wait_for_function('window.__game && !document.getElementById("go").disabled',timeout=90000)
        await pg.screenshot(path='m_start.png',timeout=120000)
        await pg.tap('#go'); await pg.wait_for_timeout(300)
        cdp=await ctx.new_cdp_session(pg)
        P=lambda: pg.evaluate('[__game.P.x,__game.P.z,__game.P.yaw]')
        print('start',await P())
        T=lambda typ,pts: cdp.send('Input.dispatchTouchEvent',{'type':typ,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in pts]})
        # joystick vooruit
        await T('touchStart',[(0,(84,256))])
        for k in range(1,6): await T('touchMove',[(0,(84,256-10*k))]); await pg.wait_for_timeout(60)
        await pg.wait_for_timeout(900)
        print('na joystick',await P())
        # tegelijk rondkijken met rechterduim
        await T('touchMove',[(0,(84,206)),(1,(600,200))]) if False else None
        await T('touchEnd',[])
        await T('touchStart',[(1,(600,200))])
        for k in range(1,6): await T('touchMove',[(1,(600+20*k,200))]); await pg.wait_for_timeout(40)
        await T('touchEnd',[])
        print('na kijken',await P())
        # deur: ga naar hal en mik op woonkamerdeur, tik
        await pg.evaluate("__game.go('hal')"); await pg.wait_for_timeout(300)
        await pg.evaluate("(()=>{const g=__game;const d=g.doors.find(d=>d.name==='deur woonkamer');const cx=d.hinge[0]+Math.cos(d.a0)*d.w/2,cz=d.hinge[2]+Math.sin(d.a0)*d.w/2;g.P.yaw=Math.atan2(cz-g.P.z,cx-g.P.x);g.P.pitch=0;})()")
        await pg.wait_for_timeout(300)
        print('btn hidden',await pg.evaluate("document.getElementById('usebtn').hidden"), await pg.evaluate("document.getElementById('hint').textContent"))
        await pg.screenshot(path='m_hal.png',timeout=120000)
        await pg.evaluate("window.__log=[];['pointerdown','pointerup','pointercancel'].forEach(t=>document.getElementById('c').addEventListener(t,e=>__log.push([t,e.pointerType,e.pointerId,Math.round(performance.now())])))")
        await pg.evaluate('performance.now=(()=>{const n=performance.now.bind(performance);let f=false;return ()=>n()})()'); await pg.tap('#usebtn'); print(await pg.evaluate('__log')); await pg.wait_for_timeout(1500)
        print('open',await pg.evaluate("__game.doors.filter(d=>d.target).map(d=>d.name)"))
        await pg.evaluate("__game.go('woon')"); await pg.wait_for_timeout(400)
        await T('touchStart',[(0,(84,256))]); await T('touchMove',[(0,(84,226))]); await pg.wait_for_timeout(200)
        await pg.screenshot(path='m_woon.png',timeout=120000); await T('touchEnd',[])
        print(errs); await b.close()
asyncio.run(main())
