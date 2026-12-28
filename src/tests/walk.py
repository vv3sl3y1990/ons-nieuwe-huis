import asyncio,json
from playwright.async_api import async_playwright
JS='''(route)=>{const g=__game,P=g.P,log=[];
 const goto=(x,z)=>{for(let i=0;i<600;i++){const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz);if(d<0.06)return true;const s=Math.min(0.04,d);g.move(dx/d*s,dz/d*s);}return false;};
 for(const [x,z,note] of route){const ok=goto(x,z);log.push([note,ok,+P.x.toFixed(2),+P.z.toFixed(2),+P.y.toFixed(2)]);}return log;}'''
UP=[[0.75,0.85,'start'],[3.4,0.85,'voet trap 1'],[3.4,4.35,'boven 1e'],[4.35,4.35,'overloop'],[4.35,1.0,'naar voor'],[3.35,1.0,'voet trap 2'],[3.35,4.5,'boven 2e'],[5.5,4.6,'voor slaapkamerdeur']]
DOWN=[[3.35,4.5,'terug'],[3.35,1.0,'beneden 1e'],[4.35,1.0,'a'],[4.35,4.35,'b'],[3.4,4.35,'c'],[3.4,0.9,'beneden bg']]
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        pg=await b.new_page(viewport={'width':960,'height':600}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)))
        await pg.goto(''+__import__('pathlib').Path(__file__).resolve().parents[1].joinpath('Flierveld43_3D.html').as_uri()+''); await pg.wait_for_function('window.__game && !document.getElementById("go").disabled')
        for r in (UP,): 
            for l in await pg.evaluate(JS,r): print(l)
        # dichte slaapkamerdeur 2e moet blokkeren
        print('dicht', await pg.evaluate(JS,[[5.5,3.2,'door dichte deur']]))
        await pg.click('#go')
        await pg.evaluate('()=>{__game.P.x=5.5;__game.P.z=4.7;__game.P.yaw=-Math.PI/2}')
        await pg.wait_for_timeout(300); print('mik',await pg.evaluate('__game.aimed()&&__game.aimed().name'))
        await pg.keyboard.press('KeyE')
        for i in range(40):
            await pg.wait_for_timeout(300)
            if await pg.evaluate("__game.doors.find(d=>d.name==='slaapkamerdeur').open")>=1: break
        print('open', await pg.evaluate(JS,[[5.5,3.2,'door open deur']]))
        await pg.evaluate(JS,[[5.5,4.6,'x']])
        for l in await pg.evaluate(JS,DOWN): print(l)
        # alle ruimtes bereikbaar vanuit de start met alle deuren open (flood fill)
        res=await pg.evaluate('''()=>{const g=__game;g.doors.forEach(d=>d.open=d.target=1);const seen=new Set(),q=[[0.75,0.85,0]];const k=(x,z,y)=>Math.round(x/0.15)+','+Math.round(z/0.15)+','+Math.round(y/1.3);
          const pts=[];while(q.length&&pts.length<40000){const [x,z,y]=q.pop();for(const [dx,dz] of [[0.15,0],[-0.15,0],[0,0.15],[0,-0.15]]){g.P.x=x;g.P.z=z;g.P.y=y;g.move(dx,dz);const kk=k(g.P.x,g.P.z,g.P.y);if(!seen.has(kk)){seen.add(kk);q.push([g.P.x,g.P.z,g.P.y]);pts.push([g.P.x,g.P.z,g.P.y]);}}}
          const has=(x,z,y)=>pts.some(p=>Math.hypot(p[0]-x,p[1]-z)<0.35&&Math.abs(p[2]-[0,2.69,5.4][y])<0.2);
          const t={hal:[1,1,0],woon:[6,3,0],keuken:[2,4.5,0],berging:[-6,5,0],tuin:[-10,1,0],terras:[10.5,2,0],wc:[2,1.95,0],jessie:[1.5,2,1],bad:[1.5,5,1],suela:[6,2.5,1],klein:[6.5,5.2,1],wc1:[4.3,5.6,1],douche:[3.2,5.8,1],slaap2:[6,2,2],overloop2:[6,5,2],dakterras:[1.2,3,2]};
          const out={n:pts.length,maxy:Math.max(...pts.map(p=>p[2])),stairpts:pts.filter(p=>p[2]>0.1&&p[2]<0.8).slice(0,3),near:pts.some(p=>Math.hypot(p[0]-3.4,p[1]-1.2)<0.2)};for(const n in t)out[n]=has(...t[n]);
          out.buitenbounds=pts.filter(p=>p[0]<-14.1||p[0]>12.1||p[1]<-0.5||p[1]>6.6||(p[2]>1&&(p[0]<-0.1||p[0]>8.8||p[1]<-0.1||p[1]>6.35))).length;out.vb=pts.filter(p=>p[0]<-14.1||p[0]>12.1||p[1]<-0.5||p[1]>6.6||(p[2]>1&&(p[0]<-0.1||p[0]>8.8||p[1]<-0.1||p[1]>6.35))).filter((p,i)=>i%12==0).map(p=>p.map(v=>+v.toFixed(2)));return out;}''')
        print(res); print(errs); await b.close()
asyncio.run(main())
