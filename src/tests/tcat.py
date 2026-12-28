import asyncio,json
from playwright.async_api import async_playwright
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':800,'height':500}); errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+'')
        await pg.wait_for_function('window.__game && !document.getElementById("go").disabled',timeout=90000)
        await pg.click('#go')
        # simulatie: alle deuren open, kat 1500 s laten zwerven
        r=await pg.evaluate('''()=>{const g=__game,C=g.CAT.C;g.doors.forEach(d=>{d.open=d.target=1});g.P.x=-50;g.P.z=-50;
          const seen={},bad=[];let maxy=0;for(let i=0;i<200;i++){g.CAT.step(0.05);seen[C.node]=1;maxy=Math.max(maxy,C.y);if(!isFinite(C.x+C.y+C.z))bad.push(i);}
          return {seen:Object.keys(seen).length,nodes:Object.keys(seen).sort().join(' '),maxy,bad:bad.length,state:C.state,pos:[C.x,C.y,C.z]}}''')
        print(r)
        # deuren dicht: blijft hij binnen?
        r=await pg.evaluate('''()=>{const g=__game,C=g.CAT.C;g.doors.forEach(d=>{d.open=d.target=0});const seen={};for(let i=0;i<100;i++){g.CAT.step(0.05);seen[C.node]=1;}
          return Object.keys(seen).sort().join(' ')}''')
        print('dicht:',r)
        # poses voor screenshots
        for name,st,path in [('loop','walk',None),('zit','sit',None),('lig','lie',None)]:
            await pg.evaluate('''([st])=>{const g=__game,C=g.CAT.C;C.x=5.6;C.z=2.6;C.y=0;C.node='w1';C.yaw=0;C.petted=0;
              if(st==='walk'){C.state='walk';C.path=['w3','w1','w3','w1'];C.speed=0.6;}else{C.state=st;C.t=999;C.path=[];}
              C.pose.sit=st==='sit'?1:0;C.pose.lie=st==='lie'?1:0;g.P.x=5.75;g.P.z=4.1;g.P.y=0;g.P.yaw=-1.571;g.P.pitch=-0.12;window.__eye=0.55;window.__hfov=45;document.querySelectorAll('.hud,#bar,#map,#cross').forEach(x=>x.style.visibility='hidden');}''',[st])
            await pg.wait_for_timeout(600)
            await pg.screenshot(path=f'cat_{name}.png',timeout=120000)
        print(errs)
        await b.close()
asyncio.run(main())
