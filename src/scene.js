// Flierveld 43 - geometrie. X = lengterichting (richting water), Z = breedte (zoals plattegrond omlaag), Y = omhoog. Meters.
(function(root){
const G=(x,y)=>[(y-1479)/79.7+8.75,(978-x)/79.7];
const F1=(x,y)=>[(x-262)/94.5,(y-1099)/94.5];
const F2=(x,y)=>[(x-253)/96.2,(y-160)/96.2];
const FL=[0,2.69,5.40], CH=[2.39,2.41,2.30];
// materiaallagen
const M={plaster:0,wood:1,tile:2,gtile:3,brick:4,paver:5,fabric:6,oak:7,deck:8,dtile:9,siding:10,plain:11,grass:12};
const hex=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);

function build(){
const S={boxes:[],props:[],colliders:[],doors:[],glass:[],lamps:[],windows:[],surfaces:[],stairs:[],rooms:[[],[],[]]};
// statische doos met lichtkaart. o: {mat,col,gloss,faces:{...},solid,texel,yaw}
function box(x0,y0,z0,x1,y1,z1,o={}){
  if(x1<x0)[x0,x1]=[x1,x0]; if(z1<z0)[z0,z1]=[z1,z0];
  const b={c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h:[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],yaw:o.yaw||0,
    mat:o.mat??M.plaster,col:o.col||'#f2f0ec',gloss:o.gloss||0,faces:o.faces||{},texel:o.texel||0.05,occ:o.occ!==false,skip:o.skip||''};
  S.boxes.push(b); if(o.solid) collide(x0,z0,x1,z1,y0,y1); return b;
}
const collide=(x0,z0,x1,z1,y0,y1)=>{const along=(x1-x0)>(z1-z0);
  S.colliders.push(along?{ax:x0,az:(z0+z1)/2,bx:x1,bz:(z0+z1)/2,r:(z1-z0)/2,y0,y1}:{ax:(x0+x1)/2,az:z0,bx:(x0+x1)/2,bz:z1,r:(x1-x0)/2,y0,y1});};
// rechthoek in bronpixels van een verdieping
function R(fn,x0,y0,x1,y1){const a=fn(x0,y0),b=fn(x1,y1);return [Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[0],b[0]),Math.max(a[1],b[1])];}
function pb(fn,f,x0,y0,x1,y1,h0,h1,o){const r=R(fn,x0,y0,x1,y1);return box(r[0],FL[f]+h0,r[1],r[2],FL[f]+h1,r[3],o);}

// ---- muur van punt a naar b met openingen ----
// open: {a,b (m langs muur), sill, head, type:'window'|'door'|'gap', mull}
function wall(f,a,b,t,opens=[],o={}){
  const y=FL[f], H=o.h??(CH[f]+(f<2?0.294:0.18));
  const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), ux=dx/L, uz=dz/L, yaw=Math.atan2(uz,ux);
  const nx=-uz, nz=ux;
  const piece=(s0,s1,h0,h1,solid=true)=>{
    if(s1-s0<0.005||h1-h0<0.005)return;
    const cx=a[0]+ux*(s0+s1)/2, cz=a[1]+uz*(s0+s1)/2, hl=(s1-s0)/2;
    const bx={c:[cx,y+(h0+h1)/2,cz],h:[hl,(h1-h0)/2,t/2],yaw,mat:o.mat??M.plaster,col:o.col||'#f1efea',gloss:0,faces:{},texel:0.05,occ:true,skip:''};
    if(o.pz)bx.faces.pz=o.pz; if(o.nz)bx.faces.nz=o.nz;
    S.boxes.push(bx);
    if(h0===0&&h1>0.12&&s1-s0>0.06&&!o.noPlint) for(const sd of [-1,1]){const fc=sd<0?o.nz:o.pz; if(fc&&fc.mat!==M.plaster)continue;
      S.props.push({type:'box',c:[cx+nx*sd*(t/2+0.007),y+0.035,cz+nz*sd*(t/2+0.007)],h:[hl,0.035,0.007],yaw,col:'#f3f2ee',mat:M.plain,gloss:0.3,r:0.002,plint:1});}
    if(solid)S.colliders.push({ax:cx-ux*hl,az:cz-uz*hl,bx:cx+ux*hl,bz:cz+uz*hl,r:t/2,y0:y+h0,y1:y+h1,butt:true});
  };
  opens=opens.slice().sort((p,q)=>p.a-q.a);
  let s=0;
  for(const op of opens){
    piece(s,op.a,0,H);
    const sill=op.sill||0, head=op.head??2.12;
    piece(op.a,op.b,0,sill);
    if(op.transom){const ct=CH[f]-0.02; piece(op.a,op.b,head,head+0.06); piece(op.a,op.b,ct,H);
      const tc=a[0]+ux*(op.a+op.b)/2, tz=a[1]+uz*(op.a+op.b)/2;
      S.glass.push({c:[tc,y+(head+0.06+ct)/2,tz],h:[(op.b-op.a)/2,(ct-head-0.06)/2,0.005],yaw});}
    else piece(op.a,op.b,head,H);
    const cx=a[0]+ux*(op.a+op.b)/2, cz=a[1]+uz*(op.a+op.b)/2, w=op.b-op.a;
    const at=(s,h,off=0)=>[a[0]+ux*s+nx*off,y+h,a[1]+uz*s+nz*off];
    const bar=(s0,s1,h0,h1,d,col,off=0)=>{const c=at((s0+s1)/2,(h0+h1)/2,off);
      S.props.push({type:'box',c,h:[(s1-s0)/2,(h1-h0)/2,d/2],yaw,col,r:0.004,mat:M.plain,gloss:0.25});};
    if(op.type==='window'){
      const fc=op.frame||'#e9e7e2', fw=0.06, n=op.mull||1, off=op.off||0;
      bar(op.a,op.b,sill,sill+fw,0.09,fc,off); bar(op.a,op.b,head-fw,head,0.09,fc,off);
      for(let i=0;i<=n;i++){const p=op.a+(w-fw)*i/n; bar(p,p+fw,sill,head,0.09,fc,off);}
      if(op.hbar){bar(op.a,op.b,op.hbar-0.03,op.hbar+0.03,0.09,fc,off); if(op.frameOut)bar(op.a,op.b,op.hbar-0.03,op.hbar+0.03,0.012,op.frameOut,-(op.inward||1)*0.05);}
      S.glass.push({c:at((op.a+op.b)/2,(sill+head)/2,off),h:[w/2,(head-sill)/2,0.006],yaw});
      S.colliders.push({ax:at(op.a,0)[0],az:at(op.a,0)[2],bx:at(op.b,0)[0],bz:at(op.b,0)[2],r:t/2,y0:y+sill,y1:y+head,butt:true});
      if(op.frameOut){const ou=-(op.inward||1)*0.05, fo=op.frameOut;
        bar(op.a,op.b,sill,sill+fw,0.012,fo,ou); bar(op.a,op.b,head-fw,head,0.012,fo,ou);
        for(let i=0;i<=n;i++){const p=op.a+(w-fw)*i/n; bar(p,p+fw,sill,head,0.012,fo,ou);}}
      if(!op.fixed&&sill>=0.2&&w>=0.5){const inw=op.inward||1, hp=at(op.b-fw-0.035,(sill+head)/2,inw*0.055);   // raamkruk aan de binnenkant
       S.props.push({type:'box',c:hp,h:[0.012,0.035,0.012],yaw,col:'#d9dadb',mat:M.plain,gloss:0.6,r:0.006});
       S.props.push({type:'box',c:[hp[0],hp[1]-0.05,hp[2]],h:[0.008,0.05,0.008],yaw,col:'#d9dadb',mat:M.plain,gloss:0.6,r:0.006});}
      if(op.dress){const inw=op.inward||1, dz=inw*(t/2+0.07), D=op.dress, dc=op.dcol||'#33373b';
        const fab=(s0,s1,h0,h1,off,col,th=0.006)=>bar(s0,s1,h0,h1,th,col,off);
        if(D==='roll'||D==='jal'){const drop=op.drop??0.22;
          fab(op.a-0.03,op.b+0.03,head+0.005,head+0.075,dz,'#e9e8e4',0.07);                       // cassette
          if(D==='roll') fab(op.a+0.01,op.b-0.01,head-drop,head+0.005,dz,dc);
          else for(let h=head-0.01;h>head-drop;h-=0.025) fab(op.a+0.02,op.b-0.02,h-0.012,h,dz,'#f2f1ee',0.03);
          if(D==='roll') fab(op.a+0.01,op.b-0.01,head-drop-0.02,head-drop,dz,'#c8c9cb',0.014);}  // onderlat
        if(D==='val'){fab(op.a-0.05,op.b+0.05,head-0.2,head+0.08,dz,'#2f3336',0.012);
          for(let p=op.a;p<op.b;p+=0.13){fab(p,p+0.08,head-0.15,head-0.07,dz+inw*0.007,'#eeeeec',0.002);fab(p+0.065,p+0.12,head-0.19,head-0.12,dz+inw*0.007,'#d9d9d6',0.002);fab(p+0.03,p+0.09,head-0.06,head+0.0,dz+inw*0.007,'#e4e4e1',0.002);}}
        if(D==='curt'){const cw=op.cw||0.4, top=Math.min(head+0.16,H-0.03), bot=0.02;
          S.props.push({type:'cyl',c:at((op.a+op.b)/2,top+0.01,dz+inw*0.02),r:0.012,h:w+cw*2+0.1,axis:Math.abs(ux)>0.5?'x':'z',col:'#3b3b3b',gloss:0.6});
          for(const [s0,s1] of [[op.a-cw+0.08,op.a+0.08],[op.b-0.08,op.b+cw-0.08]])
            for(let i=0,p=s0;p<s1-0.01;p+=0.065,i++) fab(p,p+0.07,bot,top,dz+inw*(i%2?0.03:0.0),dc,0.02);}
      }
      if(sill>0.3) for(const side of [-1,1]) bar(op.a-0.02,op.b+0.02,sill-0.025,sill,0.06,'#efede8',side*(t/2+0.02));
      if(op.light!==0){const inward=op.inward||1;
        S.windows.push({c:at((op.a+op.b)/2,(sill+head)/2,inward*(t/2+0.03)),u:[ux*w,0,uz*w],v:[0,head-sill,0],n:[nx*inward,0,nz*inward],k:op.k||1});}
    } else if(op.type==='door'){
      const fc=o.frameCol||'#e8e6e1';
      for(const p of [[op.a-0.05,op.a],[op.b,op.b+0.05]]) bar(p[0],p[1],0,head+0.05,t+0.03,fc);
      bar(op.a,op.b,head,head+0.05,t+0.03,fc);
    }
    s=op.b;
  }
  piece(s,L,0,H);
}
// opening opgegeven in bronpixels: positie langs de dominante as
function wallP(fn,f,p0,p1,tpx,ops=[],o={}){
  const a=fn(...p0), b=fn(...p1), q=fn(p0[0]+tpx,p0[1]), q2=fn(p0[0],p0[1]);
  const scale=Math.hypot(q[0]-q2[0],q[1]-q2[1])/tpx;
  const horiz=Math.abs(p1[0]-p0[0])>Math.abs(p1[1]-p0[1]); const k=horiz?0:1;
  const L=Math.hypot(b[0]-a[0],b[1]-a[1]);
  const conv=ops.map(op=>{const s=(v)=>(v-p0[k])/(p1[k]-p0[k])*L; const u=s(op.p[0]),v=s(op.p[1]);
    return Object.assign({},op,{a:Math.max(0,Math.min(u,v)),b:Math.min(L,Math.max(u,v))});});
  wall(f,a,b,tpx*scale,conv,o);
}
// ---- deur: scharnier, dicht-uiteinde, open-uiteinde (bronpixels, als op de plattegrond) ----
function door(fn,f,h,cl,op,o={}){
  const H=fn(...h), C=fn(...cl), O=fn(...op);
  const a0=Math.atan2(C[1]-H[1],C[0]-H[0]); let d=Math.atan2(O[1]-H[1],O[0]-H[0])-a0;
  d=Math.atan2(Math.sin(d),Math.cos(d));
  S.doors.push({kind:'swing',hinge:[H[0],FL[f],H[1]],a0,sweep:Math.sign(d)*(o.max||1.62),w:Math.hypot(C[0]-H[0],C[1]-H[1]),
    h:o.h||2.11,col:o.col||'#2b2b2d',glass:o.glass||0,t:0.045,name:o.name||'deur'});
}
function slide(f,a,b,move,o={}){ // schuifdeur van a naar b, schuift 'move' meter richting a->b
  S.doors.push({kind:'slide',a,b,y:FL[f],move,h:o.h||2.2,col:o.col||'#e6e4df',glass:o.glass||0,t:0.035,name:o.name||'schuifdeur'});
}
function lamp(x,y,z,k=1,style='dot'){S.lamps.push({p:[x,y,z],k,style});}

// ====================== BEGANE GROND ======================
const brickOut={mat:M.brick,col:'#d2c6ae'}, brickDark={mat:M.brick,col:'#5b5450'};
// lange buitenmuur (Z=6,25..6,55)
wallP(G,0,[468,108],[468,1503],24,[],{});
// berging
wallP(G,0,[456,117],[679,117],24,[],{nz:brickOut});
wallP(G,0,[677,117],[703,449],20,[{p:[190,255],type:'door',head:2.12}],{nz:brickOut,frameCol:'#eceae5'});
door(G,0,[680,255],[676,190],[718,198],{col:'#eceae5',glass:1,name:'bergingdeur'});
wallP(G,0,[480,436],[712,436],25,[],{pz:{mat:M.plaster,col:'#22344d'}});
// woonkeuken: tuingevel met openslaande deuren
wallP(G,0,[698,449],[724,771],20,[
  {p:[466,533],type:'window',sill:0.1,head:2.30,inward:1,dress:'roll',drop:0.3,dcol:'#2b2f33',frameOut:'#454b52'},
  {p:[537,678],type:'door',head:2.30},
  {p:[682,758],type:'window',sill:0.1,head:2.30,inward:1,dress:'roll',drop:0.3,dcol:'#2b2f33',frameOut:'#454b52'}],{nz:brickDark,frameCol:'#e9e7e2'});
door(G,0,[706,537],[713,607.5],[776,534],{col:'#e9e7e2',glass:1,h:2.28,name:'tuindeur',max:1.7});
door(G,0,[720,678],[713,608.5],[787,672],{col:'#e9e7e2',glass:1,h:2.28,name:'tuindeur',max:1.7});
S.windows.push({c:[(G(705,607)[0]),1.2,G(703,607)[1]+0.05],u:[1.7,0,0],v:[0,2.0,0],n:[0,0,1],k:0.8});
// voorgevel hal met voordeur + zijlicht
wallP(G,0,[716,775],[1002,775],22,[{p:[866,901],type:'window',sill:0.1,head:2.3,inward:1,k:1.4,fixed:1},{p:[903,964],type:'door',head:2.3}],{nz:brickOut,frameCol:'#e9e7e2'});
door(G,0,[964,776],[903,776],[964,835],{col:'#e9e7e2',h:2.28,name:'voordeur'});
// zijmuur Z=0
wallP(G,0,[990,763],[990,1094],24,[]);
wallP(G,0,[990,1094],[990,1457],24,[],{pz:{mat:M.plaster,col:'#6f675c'}});
// achtergevel (water): schuifpui
wallP(G,0,[1002,1442],[658,1442],17,[{p:[954,682],type:'gap',head:2.32}],{nz:brickOut});
{const a=G(954,1440), b=G(682,1440), x=a[0], z0=Math.min(a[1],b[1]), z1=Math.max(a[1],b[1]);
 const strip=0.36, pw=(z1-z0-strip)/2, fr='#eceae5';
 const frame=(xc,za,zb,d)=>{for(const [yy,hh] of [[0.04,0.04],[2.28,0.04]]) S.props.push({type:'box',c:[xc,yy,(za+zb)/2],h:[d,hh,(zb-za)/2],col:fr,mat:M.plain,r:0.004,gloss:0.3});
   for(const zz of [za+0.04,zb-0.04]) S.props.push({type:'box',c:[xc,1.16,zz],h:[d,1.12,0.04],col:fr,mat:M.plain,r:0.004,gloss:0.3});};
 // buitenkozijn
 for(const [yy,hh] of [[0.015,0.015],[2.305,0.025]]) S.props.push({type:'box',c:[x+0.02,yy,(z0+z1)/2],h:[0.07,hh,(z1-z0)/2],col:fr,mat:M.plain,r:0.004});
 // vast paneel (buitenste rail) en vaste strook
 S.glass.push({c:[x+0.03,1.16,z0+pw/2],h:[0.006,1.1,pw/2-0.05],yaw:0}); frame(x+0.03,z0,z0+pw,0.03);
 S.glass.push({c:[x+0.03,1.16,z1-strip/2],h:[0.006,1.1,strip/2-0.04],yaw:0}); frame(x+0.03,z1-strip,z1,0.03);
 collide(x,z0,x+0.06,z0+pw,0,2.3); collide(x,z1-strip,x+0.06,z1,0,2.3);
 // schuifpaneel op de binnenste rail, schuift voor het vaste paneel langs
 slide(0,[x-0.04,z0+pw-0.04],[x-0.04,z1-strip+0.02],-(pw-0.12),{glass:1,h:2.3,name:'schuifpui',col:fr});
 S.windows.push({c:[x-0.1,1.2,(z0+z1)/2],u:[0,0,z1-z0],v:[0,2.2,0],n:[-1,0,0],k:1.15});
 // lage convector voor het vaste paneel
 S.props.push({type:'box',c:[x-0.3,0.21,z0+pw/2+0.05],h:[0.08,0.09,0.7],col:'#f3f3f1',mat:M.plain,gloss:0.35,r:0.015});
 for(const dz of [-0.55,0.55]) S.props.push({type:'box',c:[x-0.3,0.06,z0+pw/2+0.05+dz],h:[0.012,0.06,0.012],col:'#9a9c9e',r:0.004});
 collide(x-0.38,z0+pw/2-0.65,x-0.22,z0+pw/2+0.75,0,0.3);
 // koof boven de pui
 box(x-0.32,CH[0]-0.11,0,x-0.02,CH[0],z1,{col:'#f6f5f2'});}
wallP(G,0,[670,1433],[670,1503],24,[],{nz:brickOut});
wallP(G,0,[682,1491],[480,1491],24,[{p:[612,534],type:'window',sill:0.05,head:2.3,inward:1,dress:'roll',drop:0.18,dcol:'#2e3033',frameOut:'#3f454c'}],{nz:brickOut});
// hal - woonkamer
wallP(G,0,[675,1094],[978,1094],8,[{p:[910,970],type:'door'}]);
door(G,0,[970,1094],[910,1094],[970,1154],{glass:2,name:'deur woonkamer'});   // scharnier aan de wandkant, draait open richting eikenkast
// keuken - hal (kastenwand)
wallP(G,0,[783.5,786],[783.5,1012],7,[]);
// meterkast / wc
wallP(G,0,[787,874.5],[870,874.5],7,[{p:[793,845],type:'door'}]);
door(G,0,[845,874],[793,874],[845,840],{name:'meterkast'});
wallP(G,0,[787,908.5],[866,908.5],7,[]);
wallP(G,0,[866,871],[866,1012],8,[{p:[923,988],type:'door'}]);
door(G,0,[864,923],[864,988],[901,975],{name:'toiletdeur'});
wallP(G,0,[675,1011.5],[870,1011.5],7,[]);
// trapkast
wallP(G,0,[678.5,1008],[678.5,1098],7,[{p:[1022,1080],type:'door',head:2.0}],{h:CH[0]});
door(G,0,[678,1080],[678,1022],[643,1033],{h:1.99,name:'trapkast'});
wallP(G,0,[760,1015],[760,1090],5,[],{h:1.35});
// wandje links van de keuken
wallP(G,0,[480,776],[535,776],8,[]);
// schacht
pb(G,0,481,1078,529,1093,0,CH[0],{solid:true});

// ====================== 1e VERDIEPING ======================
wallP(F1,1,[248,1071],[248,1716],28,[{p:[1186,1368],type:'window',sill:0.92,head:2.15,mull:2,inward:-1,dress:'val'},{p:[1502,1613],type:'window',sill:1.45,head:2.1,frame:'#3a3d40',inward:-1,k:1.3}],{pz:brickOut});
wallP(F1,1,[262,1085],[1060,1085],28,[],{});
wallP(F1,1,[1046,1099],[1046,1476],28,[{p:[1122,1447],type:'window',sill:0.15,head:2.32,mull:2,inward:1,dress:'curt',dcol:'#1d3a31',cw:0.3,frameOut:'#3f454c',hbar:0.95}],{nz:brickOut});
wallP(F1,1,[1032,1462],[1117,1462],28,[],{nz:brickOut});
wallP(F1,1,[1103,1476],[1103,1688],28,[{p:[1531,1626],type:'window',sill:0.95,head:2.15,inward:1,dress:'roll',drop:0.12,dcol:'#3b302a',frame:'#45494e'}],{nz:brickOut});
wallP(F1,1,[262,1702],[1117,1702],28,[]);
wallP(F1,1,[531,1099],[531,1472],8,[{p:[1164,1236],type:'door',head:2.12,transom:1}]);
wallP(F1,1,[531,1472],[531,1688],8,[{p:[1483,1553],type:'door',transom:1},{p:[1609,1681],type:'door'}]);
door(F1,1,[529,1164],[529,1236],[489,1224],{col:'#e9e7e2',name:'slaapkamer Jessie'});
door(F1,1,[531,1553],[531,1483],[571,1495],{col:'#e9e7e2',name:'badkamer'});
door(F1,1,[531,1681],[531,1609],[459,1681],{col:'#222426',glass:1,name:'douchedeur'});
wallP(F1,1,[262,1472.5],[527,1472.5],7,[]);
wallP(F1,1,[721.5,1099],[721.5,1688],9,[{p:[1164,1236],type:'door',transom:1},{p:[1484,1556],type:'door',transom:1}]);
door(F1,1,[722,1164],[722,1236],[762,1224],{col:'#e9e7e2',name:'slaapkamer Suela'});
door(F1,1,[722,1484],[722,1556],[763,1543],{col:'#e9e7e2',name:'kleine slaapkamer'});
wallP(F1,1,[726,1472.5],[1032,1472.5],7,[]);
wallP(F1,1,[535,1567.5],[717,1567.5],9,[{p:[630,701],type:'door'}]);
door(F1,1,[701,1567],[630,1567],[643,1527],{col:'#e9e7e2',name:'toiletdeur'});
wallP(F1,1,[534,1597],[608,1597],8,[]);
wallP(F1,1,[608.5,1572],[608.5,1688],9,[]);
pb(F1,1,534,1572,604,1593,0,CH[1],{solid:true});
// kast op overloop met schuifdeuren
{const a=F1(535,1153),m=F1(626,1153),b=F1(717,1153);
 slide(1,a,m,(m[0]-a[0])*0.95,{h:CH[1]-0.02,name:'kast'}); slide(1,[m[0],m[1]+0.045],[b[0],b[1]+0.045],-(b[0]-m[0])*0.95,{h:CH[1]-0.02,name:'kast'});
 for(const h of [0.5,1.1,1.7]) box(a[0]+0.02,FL[1]+h,F1(535,1103)[1],b[0]-0.02,FL[1]+h+0.025,F1(535,1140)[1],{col:'#ffffff'});}

// ====================== 2e VERDIEPING ======================
const sid={mat:M.siding,col:'#e4e2dc'};
// slaapkamer-gevel aan dakterras, met raam in de nis
wallP(F2,2,[514.5,160],[514.5,315],29,[{p:[196,273],type:'window',sill:0.9,head:2.1,inward:-1,frameOut:'#5f6b76'}],{pz:sid});
wallP(F2,2,[514.5,315],[514.5,764],29,[{p:[383,614],type:'window',sill:0.05,head:2.2,mull:3,inward:-1,frameOut:'#5f6b76'},{p:[618,699],type:'door',head:2.2}],{pz:sid,frameCol:'#6d7780'});
door(F2,2,[515,618],[515,699],[434,699],{col:'#e9e7e2',glass:1,h:2.18,name:'dakterrasdeur'});
for(const y of [146,778]){wallP(F2,2,[399,y],[514.5,y],28,[],{nz:brickOut,pz:brickOut});wallP(F2,2,[514.5,y],[1121,y],28,[]);}
wallP(F2,2,[1107,160],[1107,764],28,[{p:[179,277],type:'window',sill:0.95,head:2.0,inward:1,dress:'jal',drop:0.12,frameOut:'#3f454c'},{p:[388,486],type:'window',sill:0.95,head:2.0,inward:1,dress:'curt',dcol:'#7b7e82',cw:0.38,frameOut:'#3f454c'},{p:[605,704],type:'window',sill:0.95,head:2.0,inward:1,dress:'jal',drop:0.12,frameOut:'#3f454c'}],{nz:brickOut});
wallP(F2,2,[529,317],[629,317],16,[]);
wallP(F2,2,[624.5,309],[624.5,548],9,[]);
wallP(F2,2,[624.5,543.5],[1093,543.5],9,[{p:[742,827],type:'door'}]);
door(F2,2,[742,540],[827,540],[742,454],{name:'slaapkamerdeur',col:'#222224'});
wallP(F2,2,[778,716],[778,764],10,[]); wallP(F2,2,[927,712],[927,764],8,[]);
{const xs=[529,628,726,825,923].map(v=>F2(v,712));
 for(let i=0;i<4;i++){const a=xs[i],b=xs[i+1],o=(i%2)*0.045;
  slide(2,[a[0],a[1]+o],[b[0],b[1]+o],(i%2?-1:1)*(b[0]-a[0])*0.95,{h:CH[2]-0.02,name:'schuifwand'});}}
// lage muur + hek rond dakterras
for(const r of [[224,132,247,792]]){pb(F2,2,...r,0,0.85,{mat:M.brick,col:'#cbb28e',solid:true});
  pb(F2,2,...r,0.85,0.93,{col:'#a9a59c',mat:M.paver});}
{const a=F2(235,160),b=F2(235,764); for(let z=a[1];z<=b[1];z+=1.5) S.props.push({type:'cyl',c:[a[0],FL[2]+1.07,z],r:0.02,h:0.15,col:'#8d9296'});
 S.props.push({type:'box',c:[a[0],FL[2]+1.22,(a[1]+b[1])/2],h:[0.03,0.025,(b[1]-a[1])/2],col:'#8d9296',r:0.02});
 S.colliders.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],r:0.1,y0:FL[2],y1:FL[2]+1.2});}
for(const y of [146,778]){const a=F2(247,y),b=F2(399,y);   // matglas windscherm 1,75 m
  S.glass.push({c:[(a[0]+b[0])/2,FL[2]+0.9,a[1]],h:[(b[0]-a[0])/2-0.03,0.86,0.006],yaw:0,frost:1});
  for(const [yy,hh] of [[0.03,0.03],[1.74,0.03]]) S.props.push({type:'box',c:[(a[0]+b[0])/2,FL[2]+yy,a[1]],h:[(b[0]-a[0])/2,hh,0.025],col:'#6d7780',mat:M.plain,r:0.004,gloss:0.4});
  for(const xx of [a[0]+0.03,b[0]-0.03]) S.props.push({type:'box',c:[xx,FL[2]+0.885,a[1]],h:[0.03,0.885,0.025],col:'#6d7780',mat:M.plain,r:0.004,gloss:0.4});
  S.colliders.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],r:0.04,y0:FL[2],y1:FL[2]+1.8});
  const p=F2(399,y),q=F2(514.5,y); box(p[0],FL[2]+2.48,p[1]-0.17,q[0],FL[2]+2.53,p[1]+0.17,{mat:M.paver,col:'#b9b6ae'});}

// ====================== VLOEREN / PLAFONDS ======================
const hole1={x0:F1(535,0)[0],x1:3.87,z0:1.54,z1:3.92}, hole2={x0:2.87,x1:3.84,z0:1.78,z1:4.04};
function slab(x0,z0,x1,z1,y0,y1,hole,o){
  if(!hole){box(x0,y0,z0,x1,y1,z1,o);return;}
  const ix0=Math.max(x0,hole.x0),ix1=Math.min(x1,hole.x1),iz0=Math.max(z0,hole.z0),iz1=Math.min(z1,hole.z1);
  if(ix1<=ix0||iz1<=iz0){box(x0,y0,z0,x1,y1,z1,o);return;}
  if(ix0>x0)box(x0,y0,z0,ix0,y1,z1,o); if(x1>ix1)box(ix1,y0,z0,x1,y1,z1,o);
  if(iz0>z0)box(ix0,y0,z0,ix1,y1,iz0,o); if(z1>iz1)box(ix0,y0,iz1,ix1,y1,z1,o);
}
const woodF={mat:M.wood,col:'#d2ac82',gloss:0.22}, ceil={col:'#f6f5f2'};
const floorO=(o)=>Object.assign({faces:{ny:{mat:M.plaster,col:'#f6f5f2'}},texel:0.05},o);
// begane grond
slab(0.0,0,8.2,6.27,-0.25,0,null,floorO(woodF));
slab(8.2,3.95,8.78,6.27,-0.25,0,null,floorO(woodF));
slab(-4.2,3.25,0.0,6.27,-0.25,0,null,floorO(woodF));
slab(-8.2,3.65,-4.2,6.27,-0.25,0,null,floorO({mat:M.paver,col:'#9b9a96'}));
// plafond bg = onderkant 1e vloer
const split=(x0,z0,x1,z1,f,hole,o)=>slab(x0,z0,x1,z1,FL[f]-0.30,FL[f],hole,o);
split(0,0,8.75,6.25,1,hole1,floorO(woodF));
split(8.15,0,8.2,3.95,1,null,floorO(woodF));
// plat dak boven keuken en berging
slab(-8.2,3.55,-4.3,6.3,2.39,2.55,null,{col:'#d8d6d0',texel:0.12});
slab(-4.3,2.5,0.0,6.3,2.39,2.69,null,{col:'#f6f5f2',faces:{py:{mat:M.plain,col:'#55565a'}}});
split(0,0,8.75,6.28,2,hole2,floorO({mat:M.wood,col:'#bd9873',gloss:0.25}));
// dak 2e
box(2.65,FL[2]+CH[2],0,8.85,FL[2]+CH[2]+0.22,6.3,{col:'#f6f5f2',faces:{py:{mat:M.plain,col:'#55565a'}}});
// overlays: tegels
const ov=(fn,f,r,o)=>pb(fn,f,...r,0,0.004,Object.assign({occ:false,skip:'ny px nx pz nz'},o));
const gt={mat:M.gtile,col:'#6f7072',gloss:0.2};
ov(G,0,[787,912,862,1008],gt);                    // wc bg
ov(G,0,[890,786,978,840],{mat:M.fabric,col:'#6b6a68'});  // mat
ov(F1,1,[262,1476,527,1688],gt); ov(F1,1,[534,1601,604,1688],gt); ov(F1,1,[613,1572,717,1688],gt);
pb(F2,2,253,160,500,764,0,0.008,{mat:M.paver,col:'#a9a69e',occ:false,skip:'ny'});
// wandtegels sanitair
const wt=(fn,f,x0,y0,x1,y1,h=CH[f])=>pb(fn,f,x0,y0,x1,y1,0,h,{mat:M.tile,col:'#eeeeec',gloss:0.3,occ:false});
wt(F1,1,262.3,1476,263.5,1500); wt(F1,1,262.3,1614,263.5,1688); wt(F1,1,262,1686.5,527,1687.7); wt(F1,1,262,1476.3,527,1477.5);
wt(F1,1,604,1600,603,1688); wt(F1,1,534,1686.5,604,1687.7); wt(F1,1,534,1601.3,604,1602.5);
wt(F1,1,716,1572,714.8,1688); wt(F1,1,613,1686.5,717,1687.7);
wt(G,0,787.2,912,788.4,1008); wt(G,0,787,913,862,914.2); wt(G,0,787,1006.8,862,1008);

// ====================== TRAPPEN ======================
function stair(x0,x1,z0,z1,y0,y1,n,closed){
  S.stairs.push({x0,x1,z0,z1,y0,y1});
  const rise=(y1-y0)/n, go=(z1-z0)/n;
  for(let i=0;i<n-1;i++){const top=y0+rise*(i+1);
    S.props.push({type:'box',c:[(x0+x1)/2,top-0.03,z0+go*(i+0.5)+0.01],h:[(x1-x0)/2-0.02,0.03,go/2+0.035],col:'#3a3b3d',mat:M.fabric,r:0.006});}
  const len=Math.hypot(z1-z0,y1-y0), pitch=Math.atan2(y1-y0,z1-z0);
  if(closed){ // stootborden en dichte onderkant
    for(let i=0;i<n;i++) S.props.push({type:'box',c:[(x0+x1)/2,y0+rise*(i+0.5)-0.03,z0+go*i+0.012],h:[(x1-x0)/2-0.02,rise/2,0.011],col:'#4a4b4e',mat:M.fabric,r:0.002});
    const za=z0+0.30*(z1-z0)/(y1-y0), yb=y1-0.30;   // onderplaat loopt 30 cm onder de trapneuzen
    S.props.push({type:'box',c:[(x0+x1)/2,(y0+yb)/2,(za+z1)/2],h:[(x1-x0)/2-0.005,0.012,Math.hypot(z1-za,yb-y0)/2],pitch,col:'#e9e7e2',r:0.002});
  }
  for(const x of [x0+0.025,x1-0.025]) S.props.push({type:'box',c:[x,(y0+y1)/2-0.06,(z0+z1)/2],h:[0.02,0.12,len/2],pitch,col:'#ecebe7',r:0.006});
  {const t0=0.04,t1=closed?0.78:0.86, zc=z0+(z1-z0)*(t0+t1)/2, yc=y0+(y1-y0)*(t0+t1)/2;   // leuning stopt voor het trapgat
   S.props.push({type:'box',c:[x0+0.07,yc+0.92,zc],h:[0.025,0.025,len*(t1-t0)/2],pitch,col:'#8a5a32',mat:M.oak,r:0.022});
   for(const t of [t0+0.02,t1-0.02])S.props.push({type:'box',c:[x0+0.035,y0+(y1-y0)*t+0.92,z0+(z1-z0)*t],h:[0.035,0.012,0.012],col:'#c9cbce',gloss:0.7,r:0.008});}
  if(!closed){ // dichte, gestucte onderkant zodat je van onderaf geen losse treden ziet
    const za=z0+0.22*(z1-z0)/(y1-y0), yb=y1-0.22;
    S.props.push({type:'box',c:[(x0+x1)/2,(y0+yb)/2-0.03,(za+z1)/2],h:[(x1-x0)/2-0.005,0.012,Math.hypot(z1-za,yb-y0)/2],pitch,col:'#eeece7',r:0.002});
    for(let i=0;i<n;i++) S.props.push({type:'box',c:[(x0+x1)/2,y0+rise*(i+0.5)-0.03,z0+go*i+0.012],h:[(x1-x0)/2-0.02,rise/2,0.011],col:'#4a4b4e',mat:M.fabric,r:0.002});
  }
}
stair(2.93,3.87,1.36,3.92,0,FL[1],13,true);
stair(hole1.x0,3.82,1.52,4.04,FL[1],FL[2],13);
// balustrade 1e langs trapgat
{const x=3.875, za=1.52, zb=3.9, y=FL[1];
 S.props.push({type:'box',c:[x,y+0.99,(za+zb)/2],h:[0.035,0.025,(zb-za)/2+0.03],col:'#eeede9',r:0.015});
 for(let z=za;z<=zb+0.001;z+=0.119) S.props.push({type:'box',c:[x,y+0.48,z],h:[0.012,0.49,0.012],col:'#eeede9',r:0.003});
 for(const z of [za,zb]) S.props.push({type:'box',c:[x,y+0.55,z],h:[0.04,0.55,0.04],col:'#eeede9',r:0.008});
 S.colliders.push({ax:x,az:za,bx:x,bz:zb,r:0.035,y0:y,y1:y+1.0});}
// loopvlakken
S.surfaces.push({x0:-14,x1:12.2,z0:-0.4,z1:6.52,y:0});
S.surfaces.push({x0:0,x1:8.8,z0:0,z1:6.3,y:FL[1],hole:hole1});
S.surfaces.push({x0:0,x1:8.8,z0:0,z1:6.3,y:FL[2],hole:hole2});

// ====================== PLINTEN / RADIATOREN ======================
const radiator=(f,x,z,len,alongX)=>{const y=FL[f];
 S.props.push({type:'box',c:[x,y+0.38,z],h:alongX?[len/2,0.26,0.04]:[0.04,0.26,len/2],col:'#f4f4f2',r:0.012,gloss:0.3});
 for(let s=-len/2+0.05;s<len/2;s+=0.07) S.props.push({type:'box',c:[x+(alongX?s:0),y+0.38,z+(alongX?0:s)],h:alongX?[0.018,0.235,0.048]:[0.048,0.235,0.018],col:'#e7e7e5',r:0.01});};
radiator(1,0.07,2.0,1.4,false); radiator(1,8.62,5.0,0.7,false);
radiator(0,1.2,0.07,0.8,true);

// lage convector onder raam Suela, radiator eethoek, koof boven erkerraam, ingebouwd bureau Jessie
S.props.push({type:'box',c:[8.02,FL[1]+0.22,1.6],h:[0.07,0.09,0.75],col:'#f3f3f1',mat:M.plain,gloss:0.35,r:0.015});
for(const dz of [-0.6,0.6]) S.props.push({type:'box',c:[8.02,FL[1]+0.07,1.6+dz],h:[0.012,0.07,0.012],col:'#9a9c9e',r:0.004});
S.props.push({type:'box',c:[-4.17,0.38,3.05],h:[0.045,0.22,0.3],col:'#f4f4f2',mat:M.plain,gloss:0.3,r:0.012});
box(8.43,CH[0]-0.11,3.71,8.76,CH[0],6.25,{col:'#f6f5f2'});
{const y=FL[1]; box(0.0,y+0.76,0.03,0.52,y+0.80,3.0,{col:'#f2f1ed',solid:true,texel:0.05});
 box(0.0,y,2.45,0.5,y+0.76,3.0,{col:'#eeede8',texel:0.05});
 S.props.push({type:'box',c:[0.505,y+0.38,2.72],h:[0.004,0.36,0.003],col:'#c9c8c4',r:0.001});
 S.props.push({type:'box',c:[0.515,y+0.55,2.62],h:[0.006,0.008,0.06],col:'#b9bcc0',r:0.004,gloss:0.7});
 S.props.push({type:'box',c:[0.515,y+0.55,2.82],h:[0.006,0.008,0.06],col:'#b9bcc0',r:0.004,gloss:0.7});}
// ====================== KEUKEN (bestaande opstelling) ======================
const KB=S.boxes.length,KP=S.props.length,KC=S.colliders.length;
const gloss={col:'#f3f3f1',gloss:0.6,mat:M.plain}, top={col:'#1c1c1e',mat:M.plain,gloss:0.5};
const handle=(x,y,z,len,alongX)=>S.props.push({type:'box',c:[x,y,z],h:alongX?[len/2,0.008,0.008]:[0.008,0.008,len/2],col:'#aeb1b4',gloss:0.8,r:0.006});
pb(G,0,481,780,527,1072,0.1,0.88,Object.assign({solid:true},gloss));
pb(G,0,481,780,522,1072,0,0.1,{col:'#8f9092'});
pb(G,0,480,780,530,1072,0.88,0.92,top);
{const r=R(G,481,780,527,1072); const z=r[1]-0.012;
 for(let x=r[0]+0.3;x<r[2]-0.1;x+=0.6){for(const y of [0.78,0.55,0.32]) handle(x,y,z,0.22,true);
  S.props.push({type:'box',c:[x+0.3,0.49,z+0.008],h:[0.003,0.39,0.006],col:'#8a8c8e',r:0.001});}}
pb(G,0,483,837,520,900,0.92,0.932,{col:'#9fa2a6',gloss:0.6,mat:M.plain});
for(const [px,py,r] of [[492,850,.075],[511,850,.055],[492,887,.055],[511,887,.075]]){const p=G(px,py);
 S.props.push({type:'cyl',c:[p[0],0.942,p[1]],r,h:0.012,col:'#151515'});}
pb(G,0,486,976,520,1012,0.92,0.926,{col:'#6d7074',gloss:0.7,mat:M.plain});
{const p=G(484,994); S.props.push({type:'cyl',c:[p[0],1.07,p[1]+0.0],r:0.016,h:0.30,col:'#17171a',gloss:0.6});
 S.props.push({type:'box',c:[p[0],1.22,p[1]-0.09],h:[0.014,0.014,0.1],col:'#17171a',r:0.012});}
// afzuigkap + achterwand
pb(G,0,480.2,836,481.4,902,0.92,1.6,{col:'#9a9c9e',gloss:0.4,mat:M.plain,occ:false});
pb(G,0,481,834,515,904,1.62,1.70,{col:'#b9bcc0',gloss:0.7,mat:M.plain});
pb(G,0,481,856,497,882,1.70,2.39,{col:'#b9bcc0',gloss:0.7,mat:M.plain});
// koelkast
pb(G,0,488,712,539,760,0,1.85,{col:'#c3c6ca',gloss:0.55,mat:M.plain,solid:true});
{const p=G(540,722); handle(p[0],1.2,p[1]-0.01,0.5,true);}
// kastenwand met ovens
pb(G,0,733,786,780,1006,0,2.32,Object.assign({solid:true},gloss));
for(const [a,b] of [[836,878],[910,955]]){pb(G,0,731.6,a,733,b,0.95,1.52,{col:'#9ea1a5',gloss:0.6,mat:M.plain,occ:false});
 pb(G,0,731,a+4,731.8,b-4,1.02,1.40,{col:'#101114',gloss:0.8,mat:M.plain,occ:false});
 const p=G(729.5,(a+b)/2); handle(p[0],1.45,p[1],0.4,false);}
for(const y of [834,880,908,957]){pb(G,0,732.4,y-0.5,733,y+0.5,0.02,2.3,{col:'#85878a',occ:false});}
for(const y of [830,870,904,953,1000]){const p=G(729.5,y); S.props.push({type:'box',c:[p[0],1.15,p[1]],h:[0.008,0.12,0.008],col:'#aeb1b4',gloss:0.8,r:0.006});}
// witte koof boven aanrecht
pb(G,0,480,780,545,1072,2.28,2.39,{col:'#f6f5f2'});

S.boxes.slice(KB).forEach(o=>{o.grp='oud';if(o.c[1]>1.0&&o.h[1]<0.6)o.occ=false;});S.props.slice(KP).forEach(o=>o.grp='oud');S.colliders.slice(KC).forEach(o=>o.grp='oud');
// ====================== NIEUWE KEUKEN (na verbouwing, indicatief) ======================
{const NP=S.props.length,NC=S.colliders.length;
 const fr='#e6e3dc', grv='#3b3b3d', st='#2e2d2c';
 const Q=(x0,y0,z0,x1,y1,z1,col,o={})=>S.props.push(Object.assign({type:'box',c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h:[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],col,mat:M.plain,r:0.003,gloss:0.15},o));
 // achterwand: onderkasten met greeplijst, composiet blad, inductie en spoelbak
 const xa=-0.9,xb=3.64,za=5.64,zb=6.27;
 Q(xa,0,za+0.07,xb,0.1,zb,'#2b2b2d');
 Q(xa,0.1,za,xb,0.84,zb,fr,{gloss:0.12});
 Q(xa,0.84,za-0.002,xb,0.865,za+0.04,grv,{r:0.002});
 for(let x=xa+0.6;x<xb-0.05;x+=0.6)Q(x-0.002,0.1,za-0.003,x+0.002,0.84,za+0.01,'#9c9993',{r:0.001});
 for(let x=xa;x<xb-0.05;x+=0.6)for(const y of [0.36,0.6])Q(x+0.01,y-0.002,za-0.003,Math.min(xb,x+0.6)-0.01,y+0.002,za+0.01,'#9c9993',{r:0.001});
 Q(xa-0.005,0.865,za-0.03,xb+0.005,0.905,zb,st,{gloss:0.35,r:0.004});
 Q(0.6,0.905,za+0.08,1.4,0.911,za+0.6,'#0e0e10',{gloss:0.9,r:0.004});
 for(const [x,z,r] of [[0.8,za+0.2,0.1],[1.2,za+0.2,0.08],[0.8,za+0.47,0.08],[1.2,za+0.47,0.1]])S.props.push({type:'cyl',c:[x,0.912,z],r,h:0.002,col:'#3a3a3e',gloss:0.6});
 Q(2.3,0.86,za+0.1,2.9,0.906,za+0.5,'#8d9196',{gloss:0.7,r:0.01});
 S.props.push({type:'cyl',c:[2.6,1.06,za+0.56],r:0.014,h:0.31,col:'#18181a',gloss:0.5});
 S.props.push({type:'box',c:[2.6,1.21,za+0.47],h:[0.012,0.012,0.09],col:'#18181a',r:0.011,gloss:0.5});
 Q(xa,1.45,zb-0.26,0.9,1.49,zb,'#b98d5f',{mat:M.oak,gloss:0.2,r:0.003});
 collide(xa,za,xb,zb,0,0.92);
 // kastenwand: geintegreerde koelkast, oven + combimagnetron, voorraadkasten
 const ka=0.05,kb=2.82,zz0=2.48,zz1=3.07;
 Q(ka,0,zz0,kb,0.1,zz1-0.06,'#2b2b2d');
 Q(ka,0.1,zz0,kb,2.34,zz1,fr,{gloss:0.12});
 const cols=[ka,ka+0.6,ka+1.2,ka+1.8,kb];
 for(const x of cols.slice(1,-1))Q(x-0.012,0.1,zz1-0.01,x+0.012,2.34,zz1+0.003,grv,{r:0.001});
 for(const x0 of [cols[1],cols[2]]){Q(x0+0.04,0.95,zz1,x0+0.56,1.52,zz1+0.012,'#121214',{gloss:0.85,r:0.004});
   Q(x0+0.06,1.47,zz1+0.012,x0+0.54,1.49,zz1+0.016,'#7d8085',{gloss:0.7,r:0.002});}
 Q(cols[1]+0.04,1.6,zz1,cols[1]+0.56,2.0,zz1+0.012,'#121214',{gloss:0.85,r:0.004});
 Q(cols[2]+0.04,1.6,zz1,cols[2]+0.56,2.0,zz1+0.012,fr,{gloss:0.12});
 Q(ka+0.003,0.1,zz1,cols[1]-0.02,0.88,zz1+0.004,'#d9d6cf',{r:0.001});
 Q(ka+0.003,0.9,zz1+0.001,cols[1]-0.02,0.904,zz1+0.006,'#9c9993',{r:0.001});
 for(const x0 of [cols[1],cols[2]])Q(x0+0.02,0.6,zz1,x0+0.58,0.604,zz1+0.006,'#9c9993',{r:0.001});
 collide(ka,zz0,kb,zz1,0,2.34);
 S.props.slice(NP).forEach(o=>o.grp='nieuw');S.colliders.slice(NC).forEach(o=>o.grp='nieuw');}
// ====================== SANITAIR ======================
const cer={col:'#f7f7f6',gloss:0.7};
function toilet(f,x,z,yaw){const c=Math.cos(yaw),s=Math.sin(yaw),at=(d,h)=>[x+c*d,FL[f]+h,z+s*d];
 S.props.push(Object.assign({type:'box',c:at(0.27,0.31),h:[0.25,0.10,0.18],yaw,r:0.09},cer));
 S.props.push(Object.assign({type:'box',c:at(0.29,0.425),h:[0.23,0.018,0.185],yaw,r:0.018},cer));
 S.props.push({type:'box',c:at(0.015,0.55),h:[0.012,0.62,0.45],yaw,col:'#5d5f62',mat:M.dtile,r:0.003});
 S.props.push({type:'box',c:at(0.035,0.95),h:[0.008,0.09,0.12],yaw,col:'#c9cbce',gloss:0.8,r:0.006});
 collide(Math.min(x,x+c*0.5)-Math.abs(s)*0.2,Math.min(z,z+s*0.5)-Math.abs(c)*0.2,Math.max(x,x+c*0.5)+Math.abs(s)*0.2,Math.max(z,z+s*0.5)+Math.abs(c)*0.2,FL[f],FL[f]+0.45);}
{const p=G(826,1007); toilet(0,p[0],p[1],Math.PI);}
function basin(f,x,z,w,d){S.props.push(Object.assign({type:'box',c:[x,FL[f]+0.84,z],h:[w/2,0.06,d/2],r:0.05},cer));
 S.props.push({type:'cyl',c:[x,FL[f]+0.98,z],r:0.014,h:0.2,col:'#b9bcc0',gloss:0.9});}
// wc 1e
{const p=F1(665,1687); toilet(1,p[0],p[1],-Math.PI/2);} {const p=F1(624,1603); basin(1,p[0],p[1],0.22,0.36);}
// badkamer
pb(F1,1,325,1477,438,1516,0.32,0.80,{col:'#1d1e20',gloss:0.6,mat:M.plain,solid:true});
pb(F1,1,325,1477,438,1517,0.80,0.90,cer);
for(const x of [354,410]){const p=F1(x,1500); S.props.push({type:'cyl',c:[p[0],FL[1]+0.902,p[1]],r:0.16,h:0.006,col:'#d9dcde',gloss:0.7});
 const q=F1(x,1481); S.props.push({type:'cyl',c:[q[0],FL[1]+0.99,q[1]],r:0.014,h:0.18,col:'#b9bcc0',gloss:0.9});}
pb(F1,1,328,1476.5,435,1478,1.12,1.95,{col:'#b9c9d2',gloss:1,mat:M.plain,occ:false});
pb(F1,1,262,1616,432,1688,0,0.55,{col:'#4a4c50',mat:M.dtile,solid:true,faces:{py:{mat:M.plain,col:'#f7f7f6'}}});
{const r=R(F1,272,1624,424,1680); S.props.push({type:'box',c:[(r[0]+r[2])/2,FL[1]+0.553,(r[1]+r[3])/2],h:[(r[2]-r[0])/2,0.004,(r[3]-r[1])/2],col:'#dfe4e6',r:0.004,gloss:0.8});}
{const p=F1(570,1684); S.props.push({type:'cyl',c:[p[0],FL[1]+1.45,p[1]],r:0.012,h:1.0,col:'#222326',gloss:0.7});
 S.props.push({type:'cyl',c:[p[0],FL[1]+2.0,p[1]-0.14],r:0.11,h:0.02,col:'#222326',gloss:0.7});}
// 2e: techniek
const white={col:'#f2f2f0',gloss:0.4,mat:M.plain};
for(const [a,b] of [[795,839],[853,899]]){pb(F2,2,a,720,b,762,0,0.85,Object.assign({solid:true},white));
 const p=F2((a+b)/2,719.2); S.props.push({type:'cyl',c:[p[0],FL[2]+0.43,p[1]],r:0.15,h:0.02,col:'#2a2d33',axis:'z',gloss:0.8});}
pb(F2,2,549,735,592,764,1.0,1.75,Object.assign({solid:true},white));
{const p=F2(716,742); S.props.push({type:'cyl',c:[p[0],FL[2]+0.75,p[1]],r:0.2,h:1.5,col:'#c9ccd0',gloss:0.5}); collide(p[0]-.2,p[1]-.2,p[0]+.2,p[1]+.2,FL[2],FL[2]+1.5);}

// ====================== VERLICHTING ======================
const ceilY=f=>FL[f]+CH[f]-0.03;
for(const [x,z,k,st] of [[6.1,1.7,1,'sput'],[6.1,4.4,1,'sput'],[0.0,4.8,1.1,'sput'],[-2.8,4.8,1,'hang'],[1.6,1.2,0.55,'bulbs'],[2.5,4.6,0.6],[2.0,0.8,0.35],[-6.2,4.9,0.5]]) lamp(x,ceilY(0),z,k,st);
{const p=G(825,960); lamp(p[0],ceilY(0),p[1],0.18);}
for(const [x,z,k,st] of [[1.4,2.0,0.8,'sput'],[6.5,2.0,0.9,'sput'],[6.9,5.1,0.7,'sput'],[4.4,4.4,0.6],[4.3,0.9,0.4],[1.4,5.2,0.65],[3.2,5.8,0.2],[4.3,5.8,0.2],[3.3,0.25,0.12]]) lamp(x,ceilY(1),z,k,st);
for(const [x,z,k] of [[4.3,1.0,0.5],[6.6,1.9,0.9],[4.6,5.0,0.6],[7.4,5.0,0.6],[3.3,2.8,0.35]]) lamp(x,ceilY(2),z,k);
for(const l of S.lamps){const [x,y,z]=l.p;
 if(l.style==='dot'){S.props.push({type:'cyl',c:[x,y+0.02,z],r:0.06,h:0.012,col:'#fff6e4',emit:1});}
 else if(l.style==='bulbs'){S.props.push({type:'cyl',c:[x,y+0.02,z],r:0.06,h:0.025,col:'#f2f2f0'});
  for(const [dx,dz,d] of [[-0.05,0,0.55],[0.04,0.04,0.75],[0.03,-0.05,0.95]]){S.props.push({type:'cyl',c:[x+dx,y+0.03-d/2,z+dz],r:0.004,h:d,col:'#222222'});
   S.props.push({type:'cyl',c:[x+dx,y-d-0.02,z+dz],r:0.016,h:0.05,col:'#b08a3e',gloss:0.8});
   S.props.push({type:'sph',c:[x+dx,y-d-0.09,z+dz],r:0.045,col:'#fff1d0',emit:1});}}
 else{const drop=l.style==='hang'?0.55:0.16, cy=y+0.03-drop;
  S.props.push({type:'cyl',c:[x,y+0.03-drop/2,z],r:0.008,h:drop,col:'#8d6f35',gloss:0.8});
  for(let i=0;i<6;i++){const a=i*Math.PI/3;
   S.props.push({type:'box',c:[x+Math.cos(a)*0.14,cy,z+Math.sin(a)*0.14],h:[0.14,0.008,0.008],yaw:a,col:'#a9873f',gloss:0.8,r:0.007});
   S.props.push({type:'sph',c:[x+Math.cos(a)*0.29,cy,z+Math.sin(a)*0.29],r:0.032,col:'#fff0cc',emit:1});}}
}
// ====================== BUITEN ======================
let seed=7; const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const P=(o)=>S.props.push(Object.assign({type:'box',mat:M.plain,r:0.004},o));
const pbx=(x0,y0,z0,x1,y1,z1,col,o={})=>P(Object.assign({c:[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h:[Math.abs(x1-x0)/2,Math.abs(y1-y0)/2,Math.abs(z1-z0)/2],col},o));
const beige={mat:M.brick,col:'#d2c6ae'}, tileC={mat:M.paver,col:'#7f8082'};
// ---- binnenplaats (voortuin) zoals op de foto's: grote donkergrijze tegels, grindstroken
box(-14.1,-0.3,-0.45,0,-0.02,3.28,Object.assign({texel:0.2},tileC));
box(-14.1,-0.3,3.28,-4.2,-0.02,3.65,Object.assign({texel:0.2},tileC));
for(const [x0,x1,z0,z1] of [[-14,-0.2,-0.35,-0.05],[-4.25,-0.15,2.95,3.2],[-8.3,-4.3,3.3,3.45]])
  box(x0,-0.02,z0,x1,0.0,z1,{mat:M.fabric,col:'#3c3d3f',occ:false,texel:0.2});
// linker erfgrens: lichte steen (buurberging), daklijst, houten lamellen bij de straat, latwerk
box(-14,0,-0.6,-0.3,2.45,-0.35,Object.assign({solid:true,texel:0.1},beige));
box(-14,2.45,-0.62,-0.3,2.55,-0.3,{mat:M.plain,col:'#8e9297',texel:0.2});
for(let y=1.15;y<2.75;y+=0.155) pbx(-14,y,-0.34,-9.6,y+0.13,-0.31,'#6e6559',{mat:M.siding});
for(const x of [-13.9,-11.8,-9.7]) pbx(x,0.9,-0.35,x+0.09,2.78,-0.28,'#5f574c',{mat:M.siding});
for(const x0 of [-8.2,-6.6,-5.0]){ // wit-grijs latwerk tegen de muur
  for(let k=0;k<=4;k++) pbx(x0+k*0.11,1.0,-0.345,x0+k*0.11+0.022,2.1,-0.33,'#c9c9c5');
  for(let k=0;k<=9;k++) pbx(x0,1.0+k*0.12,-0.345,x0+0.46,1.0+k*0.12+0.022,-0.33,'#c9c9c5');}
// straatzijde: houten poortgebouw met poortdeuren, brievenbus en stalen kopbalk
{const X=-14.15, wood={mat:M.siding,col:'#7a6450'};
 const panel=(z0,z1)=>{box(X-0.05,0,z0,X+0.05,2.3,z1,Object.assign({solid:true,texel:0.1},wood));};
 panel(-0.6,0.1); panel(2.35,6.6);
 // dichte poortdeur links, open poortdeur rechts (naar binnen gedraaid)
 box(X-0.04,0.03,0.1,X+0.04,2.2,1.25,Object.assign({solid:true,texel:0.1},wood));
 box(X+0.05,0.03,2.25,X+1.2,2.2,2.33,Object.assign({solid:true,texel:0.1},wood));
 for(const [x0,x1,z0,z1] of [[X-0.06,X-0.045,0.12,1.23],[X+0.06,X+1.18,2.22,2.235]]) for(const y of [0.35,1.85]) pbx(x0,y,z0,x1,y+0.1,z1,'#6a5543',{mat:M.siding});
 pbx(X-0.13,1.18,3.0,X-0.05,1.55,3.36,'#a9adb1',{gloss:0.4});            // brievenbus nr. 43
 pbx(X-0.075,2.3,-1.5,X+0.075,2.48,7.5,'#4a4d52',{gloss:0.3});            // stalen kopbalk
 pbx(X-0.09,0.95,4.75,X-0.05,1.1,4.77,'#b9bcc0',{gloss:0.8});}           // klink schuurdeur straatzijde
// houten buitenberging met golfplaat dak en grijze deur
box(-13.3,0,3.4,-8.35,2.25,6.35,{mat:M.siding,col:'#8e877b',texel:0.12,solid:true,faces:{py:{mat:M.siding,col:'#cfcdc6'}}});
box(-13.4,2.25,3.3,-8.25,2.33,6.45,{mat:M.siding,col:'#d6d4ce',texel:0.15});
{const z=3.39; pbx(-11.55,0,z-0.005,-10.55,2.1,z+0.005,'#eeeae2');
 pbx(-11.5,0.02,z-0.02,-10.6,2.05,z,'#4f5964',{gloss:0.3});
 pbx(-11.42,1.05,z-0.026,-10.68,1.95,z-0.018,'#2d3438',{gloss:0.85});
 for(let y=0.15;y<0.95;y+=0.13) pbx(-11.45,y,z-0.03,-10.65,y+0.08,z-0.02,'#56606b');
 pbx(-10.72,1.0,z-0.06,-10.66,1.02,z-0.02,'#b9bcc0',{gloss:0.8});}
// luifel boven de voordeur, regenpijpen, buitenlamp
pbx(-0.85,2.4,-0.1,-0.08,2.5,1.45,'#8d9196',{gloss:0.3});
for(const [x,z] of [[-0.25,3.15],[-4.45,3.43],[-0.25,-0.22]]){S.props.push({type:'cyl',c:[x,1.3,z],r:0.04,h:2.6,col:'#eeeeec',gloss:0.3});}
pbx(-2.2,1.85,3.24,-2.05,2.1,3.3,'#2b2d30',{gloss:0.5});
// keukengevel: witte boeidelen + aluminium daktrim
pbx(-4.35,2.3,3.08,-0.05,2.58,3.18,'#efede8',{mat:M.siding});
pbx(-8.45,2.5,3.3,-0.05,2.6,3.35,'#9da1a6',{gloss:0.5});
// rolluikkast buiten bij slaapkamer voor (1e)
{const x=-0.33, z0=F1(0,1186)[1], z1=F1(0,1368)[1], y=FL[1]+2.17;
 pbx(x-0.12,y,z0-0.05,x,y+0.2,z1+0.05,'#eeeae2',{gloss:0.3});
 pbx(x-0.06,y-0.22,z0,x-0.03,y,z1,'#e4e0d8');}
// terrasje met hek aan het water
box(8.4,-0.18,0.0,12.0,-0.01,3.78,{mat:M.deck,col:'#8b7f6c',texel:0.15});
function rail(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bz-az,bx-ax),mx=(ax+bx)/2,mz=(az+bz)/2;
 for(const y of [1.02,0.16]) S.props.push({type:'box',c:[mx,y,mz],h:[L/2,0.025,0.025],yaw,col:'#9aa0a4',r:0.02,gloss:0.5});
 // geperforeerde stalen panelen tussen staanders (zoals op de foto's)
 const n=Math.max(1,Math.round(L/1.2));
 for(let i=0;i<=n;i++){const t=i/n; S.props.push({type:'box',c:[ax+(bx-ax)*t,0.52,az+(bz-az)*t],h:[0.025,0.52,0.025],col:'#9aa0a4',r:0.008,gloss:0.4});}
 for(let i=0;i<n;i++){const t=(i+0.5)/n, pl=L/n/2-0.05;
   S.glass.push({c:[ax+(bx-ax)*t,0.59,az+(bz-az)*t],h:[pl,0.38,0.004],yaw,frost:1});
   for(const y of [0.2,0.98]) S.props.push({type:'box',c:[ax+(bx-ax)*t,y,az+(bz-az)*t],h:[pl,0.012,0.012],yaw,col:'#a8adb1',r:0.004});}
 S.colliders.push({ax,az,bx,bz,r:0.05,y0:-0.2,y1:1.05});}
rail(8.42,0.04,11.98,0.04); rail(11.98,0.04,11.98,3.75); rail(11.98,3.75,8.45,3.75);
for(const [x,z] of [[11.9,0.15],[11.9,3.65],[8.9,0.15],[8.9,3.65]]) S.props.push({type:'cyl',c:[x,-0.65,z],r:0.08,h:1.0,col:'#55493b'});
// gevel onder de woning (kade)
box(8.45,-1.2,3.9,8.8,-0.25,6.55,{mat:M.brick,col:'#8f7b63',texel:0.2});
box(8.2,-1.2,-0.3,8.4,-0.25,3.9,{mat:M.brick,col:'#8f7b63',texel:0.2});
// betonnen schijf tussen de woningen (zoals op de foto's), met nis
function pier(z){ // z = scheidingsvlak
 box(8.3,-1.2,z,8.92,FL[2],z+0.3,{mat:M.paver,col:'#b5b2ab',texel:0.12,solid:true});
 box(8.92,-1.2,z-0.42,9.55,FL[2],z+0.3,{mat:M.paver,col:'#b5b2ab',texel:0.12,solid:true});
 box(9.55,-1.2,z-0.42,10.35,4.25,z,{mat:M.paver,col:'#aeaba4',texel:0.12,solid:true});
 box(9.0,1.5,z+0.0,9.45,2.0,z+0.012,{col:'#8a8883',occ:false});
 box(9.7,3.3,z+0.0,10.1,3.55,z+0.012,{col:'#8a8883',occ:false});}
pier(-0.3);
// gevel onder de woning (kade)
box(8.45,-1.2,3.9,8.8,-0.25,6.55,{mat:M.brick,col:'#8f7b63',texel:0.2});
box(8.2,-1.2,-0.3,8.4,-0.25,3.9,{mat:M.brick,col:'#8f7b63',texel:0.2});
// ---- buurwoningen: zelfde gevelopbouw als nr. 43, aan weerszijden
const sid2={mat:M.siding,col:'#e2e0da'}, dkG='#2c3338', frG='#454b52';
function win(x,y0,y1,z0,z1,fr,face=1){ // donker glas met kozijn op een gevel (face=+1: kijkt naar +x)
 pbx(x,y0,z0,x+face*0.012,y1,z1,dkG,{gloss:0.85});
 for(const [a,b,c,d] of [[y0,y0+0.06,z0,z1],[y1-0.06,y1,z0,z1],[y0,y1,z0,z0+0.06],[y0,y1,z1-0.06,z1]]) pbx(x,a,c,x+face*0.03,b,d,fr);}
function nb(zo){
 const Z=v=>zo+v;
 box(0,-1.2,Z(-0.3),8.3,FL[2],Z(6.55),Object.assign({solid:true,texel:0.25},beige));
 box(8.3,-1.2,Z(3.71),8.9,FL[2],Z(6.55),Object.assign({solid:true,texel:0.25},beige));
 box(2.6,FL[2],Z(-0.3),8.9,FL[2]+2.52,Z(6.55),{mat:M.brick,col:'#d2c6ae',texel:0.25,solid:true,faces:{nx:sid2,py:{mat:M.plain,col:'#55565a'}}});
 box(0,FL[2],Z(-0.3),0.25,FL[2]+0.93,Z(6.55),{mat:M.brick,col:'#cbb28e',texel:0.25,solid:true});
 for(const z of [Z(-0.3),Z(6.27)]) box(1.52,FL[2],z,2.6,FL[2]+2.5,z+0.29,Object.assign({texel:0.2},beige));
 for(const z of [Z(-0.15),Z(6.4)]){pbx(0.28,FL[2],z-0.01,1.5,FL[2]+1.75,z+0.01,'#cfd6d4',{gloss:0.5});}
 pbx(0.1,FL[2]+1.12,Z(0),0.13,FL[2]+1.17,Z(6.25),'#8d9296',{gloss:0.5});
 // waterzijde: pui + 1e glaspui in de nis, kleine ramen in de erker, ramen 2e
 win(8.3,0.05,2.3,Z(0.3),Z(3.71),frG); win(8.3,FL[1]+0.15,FL[1]+2.32,Z(0.24),Z(3.68),frG);
 win(8.9,0.05,2.3,Z(4.62),Z(5.6),frG); win(8.9,FL[1]+0.95,FL[1]+2.15,Z(4.56),Z(5.57),frG);
 for(const [a,b] of [[0.2,1.22],[2.37,3.39],[4.59,5.62]]) win(8.9,FL[2]+0.95,FL[2]+2.0,Z(a),Z(b),frG);
 pier(Z(-0.3));
 box(8.4,-0.18,Z(0),12.0,-0.01,Z(3.78),{mat:M.deck,col:'#8b7f6c',texel:0.3});
 railN(8.42,Z(0.04),11.98,Z(0.04)); railN(11.98,Z(0.04),11.98,Z(3.75)); railN(11.98,Z(3.75),8.45,Z(3.75));
 for(const [x,z] of [[11.9,0.15],[11.9,3.65],[8.9,0.15],[8.9,3.65]]) S.props.push({type:'cyl',c:[x,-0.65,Z(z)],r:0.08,h:1.0,col:'#55493b'});
 // straatzijde: voordeur, keukenuitbouw, berging, schuur, ramen 1e en 2e
 pbx(-0.1,0,Z(0.18),-0.08,2.28,Z(0.94),'#eceae5'); win(-0.08,0.1,2.3,Z(0.97),Z(1.4),'#eceae5',-1);
 box(-4.3,-0.3,Z(-0.3),-0.05,2.55,Z(3.0),{mat:M.brick,col:'#5b5450',texel:0.25,solid:true,faces:{py:{mat:M.plain,col:'#55565a'}}});
 for(const [a,b] of [[-3.9,-3.05],[-2.95,-1.2],[-1.1,-0.3]]){pbx(a,0.1,Z(3.0),b,2.3,Z(3.02),dkG,{gloss:0.85});}
 pbx(-4.3,2.3,Z(3.0),-0.05,2.58,Z(3.1),'#efede8',{mat:M.siding});
 box(-8.3,-0.3,Z(-0.3),-4.3,2.5,Z(2.6),Object.assign({solid:true,texel:0.25},beige));
 box(-13.3,-0.3,Z(-0.15),-8.35,2.25,Z(2.8),{mat:M.siding,col:'#8e877b',texel:0.25,solid:true});
 box(-14.1,-0.3,Z(2.6),-0.05,-0.02,Z(6.5),Object.assign({texel:0.4},tileC));
 box(-14,0,Z(6.2),-0.3,2.45,Z(6.45),Object.assign({solid:true,texel:0.25},beige));
 box(-14.2,0,Z(-0.6),-14.1,2.3,Z(6.6),{mat:M.siding,col:'#7a6450',texel:0.2,solid:true});
 pbx(-14.225,2.3,Z(-0.6),-14.075,2.48,Z(6.6),'#4a4d52');
 win(-0.3,FL[1]+0.92,FL[1]+2.15,Z(0.92),Z(2.85),'#eceae5',-1); pbx(-0.45,FL[1]+2.17,Z(0.87),-0.33,FL[1]+2.37,Z(2.9),'#eeeae2');
 win(-0.3,FL[1]+1.45,FL[1]+2.1,Z(4.34),Z(5.52),frG,-1);
 win(2.6,FL[2]+0.05,FL[2]+2.2,Z(2.32),Z(4.72),'#5f6b76',-1); win(2.6,FL[2],FL[2]+2.2,Z(4.76),Z(5.6),'#eceae5',-1);
 win(2.6,FL[2]+0.9,FL[2]+2.1,Z(0.37),Z(1.18),'#5f6b76',-1);
}
function railN(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),yaw=Math.atan2(bz-az,bx-ax),mx=(ax+bx)/2,mz=(az+bz)/2;
 S.props.push({type:'box',c:[mx,1.02,mz],h:[L/2,0.025,0.025],yaw,col:'#9aa0a4',r:0.02,gloss:0.5});
 S.glass.push({c:[mx,0.59,mz],h:[L/2-0.03,0.38,0.004],yaw,frost:2});
 for(const t of [0,1]) S.props.push({type:'box',c:[ax+(bx-ax)*t,0.52,az+(bz-az)*t],h:[0.025,0.52,0.025],col:'#9aa0a4',r:0.008});}
const PITCH=6.85;
for(let k=1;k<=5;k++){nb(-PITCH*k); nb(PITCH*k);}
// verder doorlopend blok (eenvoudig) tot de bocht
for(const [z0,z1] of [[-90,-PITCH*5-0.3],[PITCH*6-0.3,70]]){
 box(-0.3,-1.2,z0,8.9,FL[2]+2.52,z1,{mat:M.brick,col:'#d2c6ae',texel:1.0,solid:true,occ:false});
 for(let z=z0+0.6;z<z1-1.2;z+=PITCH){for(const [y0,y1] of [[0.05,2.3],[FL[1]+0.15,FL[1]+2.32]]) win(8.9,y0,y1,z,z+3.4,frG);
   for(const y0 of [FL[2]+0.95]) for(const dz of [0.2,2.4,4.6]) win(8.9,y0,y0+1.0,z+dz,z+dz+1.0,frG);}}
// ---- straat, stoep, overkant straat (rode baksteen bebouwing)
box(-16.6,-0.32,-90,-14.25,-0.05,70,{mat:M.paver,col:'#8f8e8a',texel:1.0,skip:'ny'});
box(-16.75,-0.32,-90,-16.6,-0.02,70,{mat:M.plain,col:'#9b9a96',texel:1.0,skip:'ny'});
box(-24,-0.42,-90,-16.75,-0.1,70,{mat:M.paver,col:'#9a6f63',texel:1.0,skip:'ny'});
box(-26.5,-0.32,-90,-24,-0.05,70,{mat:M.paver,col:'#8f8e8a',texel:1.0,skip:'ny'});
for(const [z0,z1,h,col] of [[-60,-22,7.2,'#a4553f'],[-20,14,7.6,'#a85a44'],[16,52,6.4,'#9c8a73']]){
 box(-44,-0.3,z0,-31,h,z1,{mat:M.brick,col,texel:1.5,occ:false,solid:true,faces:{py:{mat:M.plain,col:'#58595d'}}});
 for(let y=0.9;y<h-1;y+=3.0) for(let z=z0+1;z<z1-1.5;z+=2.4) win(-31,y,y+1.4,z,z+1.4,'#f2f1ec',1);}
box(-60,-1.4,-90,-26.5,-0.32,70,{mat:M.paver,col:'#77736c',texel:3,skip:'ny'});
for(let z=-50;z<60;z+=11+rnd()*4) tree(-25.3,z,0.8,-0.05);
// grond naast/onder de buurtuinen
box(-14.2,-1.4,-90,8.2,-0.32,70,{mat:M.grass,col:'#6f7f45',texel:3,skip:'ny'});
// ---- overkant van het water: riet, talud, bomenrij, weg met auto's, rijtjeshuizen met kap
function tree(x,z,sc=1,y0=-0.55){const h=(3.2+rnd()*1.2)*sc;
 S.props.push({type:'cyl',c:[x,y0+h/2,z],r:0.18*sc,h,col:'#4d4033'});
 const n=7; for(let i=0;i<n;i++){const a=rnd()*6.28,rr=rnd()*1.7*sc;
  S.props.push({type:'sph',c:[x+Math.cos(a)*rr,y0+h+0.6*sc+rnd()*4.2*sc,z+Math.sin(a)*rr],r:(1.5+rnd()*1.1)*sc,col:['#5d7a3a','#4f6d31','#6d8a43','#57743a'][i%4],bumpy:0.25});}}
function willow(x,z){const h=3.0;S.props.push({type:'cyl',c:[x,-0.55+h/2,z],r:0.35,h,col:'#4b3f31'});
 for(let i=0;i<26;i++){const a=i/26*6.28,rr=2.2+rnd()*2.2;for(let k=0;k<3;k++)
  S.props.push({type:'sph',c:[x+Math.cos(a)*rr,-0.3+k*1.7+rnd()*0.6+(rr<3?2:0),z+Math.sin(a)*rr],r:1.0+rnd()*0.5,col:['#7f9b42','#8aa54b','#6f8c3a'][(i+k)%3],bumpy:0.3});}
 for(let i=0;i<8;i++) S.props.push({type:'sph',c:[x+rnd()*3-1.5,5.5+rnd()*2,z+rnd()*3-1.5],r:2.0,col:'#7f9b42',bumpy:0.3});}
box(34,-1.4,-120,90,-0.55,130,{mat:M.grass,col:'#718a42',texel:3,skip:'ny'});
for(let z=-110;z<120;z+=1.3){const h=0.7+rnd()*0.9; P({c:[34.6+rnd()*0.8,-0.55+h/2,z],h:[0.5,h/2,0.7],col:['#8c9a52','#9aa45c','#7c8c48','#a8a066'][Math.floor(rnd()*4)],mat:M.grass,r:0.2});}
box(42.2,-0.55,-120,43.7,-0.5,130,{mat:M.paver,col:'#9a9995',texel:2,skip:'ny'});
for(let z=-105;z<115;z+=8.5+rnd()*2) tree(44.6+rnd()*0.4,z,1.25);
box(45.5,-0.6,-120,51.5,-0.5,130,{mat:M.plain,col:'#56575b',texel:3,skip:'ny'});
for(let z=-95;z<110;z+=5.2+rnd()*9){const col=['#d8dadd','#2c2e33','#8a8f96','#3d4f6b','#a23b32','#f2f2ee'][Math.floor(rnd()*6)],x=50.4;
 P({c:[x,-0.08,z],h:[0.9,0.33,2.15],col,gloss:0.6,r:0.12}); P({c:[x,0.43,z+0.25],h:[0.82,0.24,1.2],col:'#2a3036',gloss:0.8,r:0.14});
 for(const dz of [-1.35,1.35]) for(const dx of [-0.8,0.8]) S.props.push({type:'cyl',c:[x+dx,-0.22,z+dz],r:0.3,h:0.2,axis:'x',col:'#1b1b1c'});}
box(51.5,-0.55,-120,53.2,-0.48,130,{mat:M.paver,col:'#9a9995',texel:2,skip:'ny'});
for(let z=-100,i=0;z<110;z+=5.4,i++){
 const col=['#9b5a44','#a86b50','#8e5240','#a46550'][Math.floor(i/6)%4], x0=55.5, x1=64, hW=5.6;
 if(i%6===5)continue;
 box(x0,-0.5,z,x1,hW,z+5.4,{mat:M.brick,col,texel:2,occ:false,solid:false});
 for(const sgn of [-1,1]) P({c:[(x0+x1)/2+sgn*2.1,hW+1.45,z+2.7],h:[2.7,0.09,2.8],yaw:Math.PI/2,pitch:sgn*0.72,col:'#4a3b35',mat:M.paver,r:0.02});
 for(const [y,w] of [[0.5,1.6],[3.2,1.2]]){win(x0,y,y+1.4,z+0.6,z+0.6+w*1.3,'#f2f1ec',-1);win(x0,y,y+1.4,z+3.0,z+4.4,'#f2f1ec',-1);}
 P({c:[x0-0.02,1.05,z+2.4],h:[0.02,1.05,0.45],col:['#2f3b4a','#4a2f2a','#efefea'][i%3]});}
willow(30.5,62); willow(37.5,-70); tree(31,-80,1.1,-0.55);
// ====================== SCHAKELAARS EN WANDCONTACTDOZEN ======================
{const solidAt=(x,y,z)=>S.colliders.some(c=>{if(!(c.y0<y&&c.y1>y))return false;let ux=c.bx-c.ax,uz=c.bz-c.az;const L=Math.hypot(ux,uz);ux/=L;uz/=L;
   const s=(x-c.ax)*ux+(z-c.az)*uz,q=-(x-c.ax)*uz+(z-c.az)*ux;return s>=-0.001&&s<=L+0.001&&Math.abs(q)<=c.r+0.001;});
 // zoekt vanaf een punt in de muur het wandvlak in richting (dx,dz) en zet daar een afdekraam
 const plate=(x,y,z,dx,dz,kind)=>{if(!solidAt(x,y,z))return false;let t=0;while(t<0.5&&solidAt(x+dx*t,y,z+dz*t))t+=0.005;if(t>=0.5)return false;
   const px=x+dx*(t+0.006),pz=z+dz*(t+0.006),yaw=Math.atan2(dz,dx)+Math.PI/2;
   S.props.push({type:'box',c:[px,y,pz],h:[0.04,0.04,0.006],yaw,col:'#f5f5f3',mat:M.plain,gloss:0.35,r:0.004});
   if(kind==='sw')S.props.push({type:'box',c:[px+dx*0.006,y,pz+dz*0.006],h:[0.028,0.028,0.004],yaw,col:'#fbfbfa',mat:M.plain,gloss:0.4,r:0.003});
   else for(const o of [-0.011,0.011])S.props.push({type:'cyl',c:[px+dx*0.0065-dz*o,y,pz+dz*0.0065+dx*o],r:0.0035,h:0.004,axis:Math.abs(dx)>0.5?'x':'z',col:'#2a2a2a'});
   return true;};
 const skip=/voordeur|tuindeur|berging|dakterras|douche|meterkast|trapkast/;
 for(const d of S.doors){if(d.kind!=='swing'||skip.test(d.name))continue;
   const ux=Math.cos(d.a0),uz=Math.sin(d.a0),sg=Math.sign(d.sweep),nx=-uz*sg,nz=ux*sg;   // n wijst naar de kant waar de deur opendraait
   const ex=d.hinge[0]+ux*(d.w+0.13),ez=d.hinge[2]+uz*(d.w+0.13);
   plate(ex,d.hinge[1]+1.05,ez,nx,nz,'sw');
   plate(ex+ux*0.12,d.hinge[1]+0.30,ez+uz*0.12,nx,nz,'wcd');}
 // rookmelders (hal, overloop 1e, overloop 2e) en thermostaat woonkamer
 for(const [f,x,z] of [[0,2.3,1.6],[1,4.35,2.6],[2,6.0,5.2]]){const y=FL[f]+CH[f];
   S.props.push({type:'cyl',c:[x,y-0.02,z],r:0.055,h:0.04,col:'#f6f6f4',gloss:0.3});
   S.props.push({type:'cyl',c:[x,y-0.041,z],r:0.03,h:0.004,col:'#e3e3e1'});
   S.props.push({type:'sph',c:[x+0.035,y-0.04,z],r:0.004,col:'#ff2a1a',emit:1});}
 {const y=1.5,z=3.3;let x=3.6;while(x<4.4&&!solidAt(x,y,z))x+=0.005;  // wand hal/woonkamer, vanaf de woonkamerkant
  x=4.4;while(x>3.6&&!solidAt(x,y,z))x-=0.005; x+=0.012;
  S.props.push({type:'box',c:[x,y,z],h:[0.012,0.045,0.045],col:'#f3f3f1',mat:M.plain,gloss:0.4,r:0.008});
  S.props.push({type:'box',c:[x+0.0125,y+0.008,z],h:[0.001,0.018,0.03],col:'#1b1d20',mat:M.plain,gloss:0.8,r:0.001});}
 // extra wandcontactdozen bij tv, bedden, bureaus en keuken
 const wcd=[[0,7.9,5.2,1,0],[0,7.9,2.0,1,0],[0,4.5,0.05,0,-1],[0,0.6,4.0,0,1],[1,0.05,3.0,-1,0],[1,0.05,1.0,-1,0],[1,8.6,2.8,1,0],[1,8.6,0.5,1,0],[1,8.6,4.6,1,0],[2,8.65,3.9,1,0],[2,8.65,1.2,1,0],[2,4.0,6.25,0,1]];
 for(const [f,x,z,dx,dz] of wcd){const y=FL[f]+0.30;for(let t=0;t<0.6;t+=0.01){const X=x+dx*t,Z=z+dz*t;if(solidAt(X,y,Z)){
   let b=t;while(b<1.2&&solidAt(x+dx*b,y,z+dz*b))b+=0.005; plate(x+dx*(t+0.01),y,z+dz*(t+0.01),-dx,-dz,'wcd');break;}}}
}
return S;
}
root.SCENE={build,FL,CH,M,hex,G,F1,F2};
if(typeof module!=='undefined')module.exports=root.SCENE;
})(typeof window!=='undefined'?window:globalThis);
