# vergelijkt brochurefoto's met 3D-render vanaf zelfde standpunt
import sys,json,asyncio
from playwright.async_api import async_playwright
from PIL import Image,ImageDraw
async def main(spec,out):
    shots=json.load(open(spec))
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':620,'height':408})
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+'')
        await pg.wait_for_function('window.__game && !document.getElementById("go").disabled',timeout=90000)
        await pg.click('#go')
        await pg.add_style_tag(content='.hud,#bar,#map,#cross,#joy,#usebtn{display:none!important}')
        rows=[]
        for s in shots:
            ph,x,z,l,yaw,pitch,fov,eye=s[:8]; opn=s[8] if len(s)>8 else 0
            await pg.evaluate('([x,z,l,yaw,pitch,fov,eye,o])=>{window.__hfov=fov;window.__eye=eye;const g=__game;g.P.x=x;g.P.z=z;g.P.y=[0,2.69,5.4][l];g.P.yaw=yaw;g.P.pitch=pitch;g.doors.forEach(d=>{d.open=d.target=o})}',[x,z,l,yaw,pitch,fov,eye,opn])
            await pg.wait_for_timeout(300); fn=f'/tmp/r_{ph}.png'; await pg.screenshot(path=fn,timeout=120000)
            a=Image.open(f'../../bronnen/brochure/foto_{ph}.jpg').convert('RGB').resize((620,408)); r=Image.open(fn).convert('RGB')
            c=Image.new('RGB',(1240,408)); c.paste(a,(0,0)); c.paste(r,(620,0)); ImageDraw.Draw(c).text((5,5),ph,fill='red'); rows.append(c)
        await b.close()
    for k in range(0,len(rows),3):
        g=rows[k:k+3]; c=Image.new('RGB',(1240,408*len(g)))
        for i,r in enumerate(g): c.paste(r,(0,408*i))
        c.save(f'{out}{k//3}.png')
asyncio.run(main(sys.argv[1],sys.argv[2]))
