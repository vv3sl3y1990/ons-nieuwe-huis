// Meubels uit de indeling van de sleeppagina. Item: {floor,name,s,w,d,a,b,x,y,rot,mir,c}; x,y in punten van die pagina, maten in cm.
(function(root){
const PT=28.3464567, OFF=[[544.64,326.72],[471.24,326.93],[471.66,325.99]], FL=[0,2.69,5.40];
const at=(f,wx,wz)=>({x:OFF[f][0]+wx*PT,y:OFF[f][1]+wz*PT});
const G=(x,y)=>[(y-1479)/79.7+8.75,(978-x)/79.7], F1=(x,y)=>[(x-262)/94.5,(y-1099)/94.5], F2=(x,y)=>[(x-253)/96.2,(y-160)/96.2];
function defaults(){ // indeling van bewoner, PDF van 30-11-2026
  const m=(floor,name,w,d,x,y,rot=0,extra={})=>Object.assign({floor,name,s:'r',w,d,x,y,rot,mir:false},extra);
  const j={c:'#b9a6e0'}, su={c:'#8fcfb8'}, o={c:'#e8a9a0'};
  return [m(0,'Tafel',211,91,476.35,461.29),m(0,'L-bank',300,220,748.8,471.93,180,{s:'l',a:105,b:110}),m(0,'Tv-meubel',180,41.5,663.71,394.53,90),
    m(0,'Eiken kast',300,40,731.73,332.67),m(0,'Salontafel groot',60,60,743.07,449.02,0,{s:'o'}),m(0,'Salontafel klein',46,46,723.6,458.84,0,{s:'o'}),
    m(1,'Bed Jessie',98,208,521.35,423.98,90,j),m(1,'Bureau Jessie',50,105,680.56,447.38,90,j),m(1,'Bed Suela',96,206,624.44,408.6,0,su),
    m(1,'Bureau Suela',140,60,675.33,335.95,0,su),m(1,'Kledingkast Suela',50,117,635.07,334.15,90,su),
    m(2,'Bed',180,200,681.05,409.58,0,o),m(2,'Ladekast',90,44,559.8,350.02,90,o),m(2,'Wasmeubel',120,50,589.91,408.27,90,{c:'#a9cfe0'}),
    ...[[-1,1,0],[0,1,0],[1,1,0],[-1,-1,180],[0,-1,180],[1,-1,180]].map(([sx,sy,r])=>m(0,'Stoel',52,55,476.35+sx*18.71,461.29+sy*21.4,r,{c:'#9aa1a6'})),
    m(1,'Bureaustoel Jessie',50,55,677.16,463.82,0,j),m(0,'Sonos Sub',15.8,40.2,663.67,365.07,0,{c:'#dddddd'})];
}
function parse(text){
  const i=text.indexOf('FL43:'); if(i<0)throw new Error('geen code');
  const j=text.lastIndexOf(']'); const list=JSON.parse(text.slice(i+5,j+1));
  const num=(v,lo,hi)=>Number.isFinite(v)&&v>=lo&&v<=hi;
  if(!Array.isArray(list)||!list.length||list.length>200)throw new Error('lege code');
  return list.map(q=>{if(![0,1,2].includes(q.floor)||!num(q.w,1,2000)||!num(q.d,1,2000)||!num(q.x,-2000,4000)||!num(q.y,-2000,4000))throw new Error('onleesbaar meubel');
    return {floor:q.floor,name:String(q.name||'').slice(0,60),s:['r','l','o'].includes(q.s)?q.s:'r',w:q.w,d:q.d,a:num(q.a,1,2000)?q.a:q.d/2,b:num(q.b,1,2000)?q.b:q.w/2,
      x:q.x,y:q.y,rot:num(q.rot,-3600,3600)?q.rot:0,mir:!!q.mir,c:/^#[0-9a-f]{6}$/i.test(q.c||'')?q.c:undefined};});
}
const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.substr(i,2),16)*(1-t)+parseInt(b.substr(i,2),16)*t).toString(16).padStart(2,'0')).join('');
// walls: botssegmenten van de woning, om te bepalen welke kant tegen een muur staat
function clearance(walls,y,px,pz,dx,dz){let best=9;
  for(const c of walls){if(!(c.y0<y+0.5&&c.y1>y+0.5))continue;const ex=c.bx-c.ax,ez=c.bz-c.az,den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;
    const wx=c.ax-px,wz=c.az-pz,t=(wx*ez-wz*ex)/den,u=(wx*dz-wz*dx)/den;if(t>=-0.1&&u>=0&&u<=1)best=Math.min(best,Math.max(0,t-c.r));}
  return best;}
function build(items,walls){
  const M=root.SCENE?root.SCENE.M:{fabric:6,oak:7,plain:11};
  const out={props:[],colliders:[],shadows:[]};
  for(const it of items){
    const f=it.floor, y0=FL[f], cx=(it.x-OFF[f][0])/PT, cz=(it.y-OFF[f][1])/PT, yaw=it.rot*Math.PI/180, co=Math.cos(yaw), si=Math.sin(yaw);
    const w=it.w/100, d=it.d/100, mir=it.mir?-1:1;
    const W=(lx,lz)=>[cx+lx*co-lz*si, cz+lx*si+lz*co];
    // doos in lokale maten: x0,x1,z0,z1,h0,h1
    const bx=(x0,x1,z0,z1,h0,h1,col,o={})=>{const p=W((x0+x1)/2,(z0+z1)/2);
      out.props.push(Object.assign({type:'box',c:[p[0],y0+(h0+h1)/2,p[1]],h:[Math.abs(x1-x0)/2,Math.abs(h1-h0)/2,Math.abs(z1-z0)/2],yaw,col,r:0.015},o));};
    const cyl=(lx,lz,h0,h1,r,col,o={})=>{const p=W(lx,lz);out.props.push(Object.assign({type:'cyl',c:[p[0],y0+(h0+h1)/2,p[1]],r,h:h1-h0,col},o));};
    const solid=(x0,x1,z0,z1,h)=>{const a=W(x0,(z0+z1)/2),b=W(x1,(z0+z1)/2);out.colliders.push({ax:a[0],az:a[1],bx:b[0],bz:b[1],r:(z1-z0)/2,y0,y1:y0+h});
      const p=W((x0+x1)/2,(z0+z1)/2);out.shadows.push({x:p[0],y:y0+0.006,z:p[1],hx:(x1-x0)/2,hz:(z1-z0)/2,yaw});};
    // assenstelsel met u langs de lange zijde en v van achter (-) naar voor (+); achter = kant bij de muur
    const oriented=(alongLength)=>{ // alongLength: v loopt over de lange maat (bed), anders over de korte (kast)
      const longX=w>=d, vIsX=alongLength?longX:!longX;
      const U=vIsX?d:w, V=vIsX?w:d;
      const dir=s=>vIsX?[co*s,si*s]:[-si*s,co*s];
      const cl=s=>{const q=dir(s);return clearance(walls,y0,cx+q[0]*V/2,cz+q[1]*V/2,q[0],q[1]);};
      const front=cl(1)>=cl(-1)?1:-1;
      const loc=(u,v)=>vIsX?[v*front,u]:[u,v*front];
      return {U,V,
        box:(u0,u1,v0,v1,h0,h1,col,o)=>{const a=loc(u0,v0),b=loc(u1,v1);bx(Math.min(a[0],b[0]),Math.max(a[0],b[0]),Math.min(a[1],b[1]),Math.max(a[1],b[1]),h0,h1,col,o);},
        cyl:(u,v,h0,h1,r,col,o)=>{const a=loc(u,v);cyl(a[0],a[1],h0,h1,r,col,o);}};
    };
    const n=it.name.toLowerCase();
    const all=h=>solid(-w/2,w/2,-d/2,d/2,h);
    const legs=(h,col,t=0.03,inset=0.07)=>{for(const sx of [-1,1])for(const sz of [-1,1]){const x=sx*Math.max(0,w/2-inset),z=sz*Math.max(0,d/2-inset);bx(x-t,x+t,z-t,z+t,0,h,col,{r:0.008});}};
    const cyaw=yaw+Math.PI, ccs=Math.cos(cyaw), csn=Math.sin(cyaw), at=(x,z)=>[cx+x*ccs-z*csn,cz+x*csn+z*ccs];   // z = naar voren (zitkant)
    if(/bureaustoel/.test(n)){
      // IKEA JULES junior: witte gebogen zitschaal met 9 gaten, grijze stervoet met 5 wieltjes
      const SH=0.45, W2='#f3f1ea';let q;
      out.props.push({type:'cyl',c:[cx,y0+(0.06+SH-0.04)/2,cz],r:0.022,h:SH-0.1,col:'#9ea3a8',gloss:0.6});
      for(let k=0;k<5;k++){const a0=k/5*6.283+0.3;q=at(Math.cos(a0)*0.135,Math.sin(a0)*0.135);
        out.props.push({type:'box',c:[q[0],y0+0.08,q[1]],h:[0.135,0.012,0.016],yaw:cyaw+a0,col:'#9ea3a8',gloss:0.5,r:0.01});
        q=at(Math.cos(a0)*0.27,Math.sin(a0)*0.27);out.props.push({type:'cyl',c:[q[0],y0+0.03,q[1]],r:0.03,h:0.06,col:'#1c1c1c'});}
      q=at(0,0.01);out.props.push({type:'box',c:[q[0],y0+SH-0.005,q[1]],h:[0.205,0.01,0.19],yaw:cyaw,col:W2,gloss:0.2,r:0.012});
      q=at(0,-0.2);out.props.push({type:'box',c:[q[0],y0+SH+0.175,q[1]],h:[0.2,0.175,0.018],yaw:cyaw,pitch:0.12,col:W2,gloss:0.2,r:0.03});
      for(let r=0;r<3;r++)for(let c=0;c<3;c++){const hh=SH+0.1+r*0.08;q=at(-0.12+c*0.12,-0.2-0.02-0.12*(hh-SH-0.175));
        out.props.push({type:'box',c:[q[0],y0+hh,q[1]],h:[0.02,0.02,0.004],yaw:cyaw,pitch:0.12,col:'#55595e',r:0.018});}
      out.colliders.push({ax:cx-0.18,az:cz,bx:cx+0.18,bz:cz,r:0.18,y0,y1:y0+0.8});
    } else if(/^stoel|eetkamerstoel/.test(n)){
      // eetkamerstoel naar foto: zitting 45 cm (52 breed), rug tot 85 cm (47 breed), gequilt grijs, zwarte schuine poten
      const gr='#8d9295', F={mat:M.fabric,gloss:0.08};let q;
      q=at(0,0.02);out.props.push(Object.assign({type:'box',c:[q[0],y0+0.43,q[1]],h:[0.26,0.03,0.23],yaw:cyaw,pitch:-0.05,col:gr,r:0.03},F));
      q=at(0,-0.2);out.props.push(Object.assign({type:'box',c:[q[0],y0+0.66,q[1]],h:[0.235,0.19,0.025],yaw:cyaw,pitch:0.2,col:gr,r:0.025},F));
      q=at(0,-0.15);out.props.push(Object.assign({type:'box',c:[q[0],y0+0.5,q[1]],h:[0.2,0.06,0.03],yaw:cyaw,pitch:0.6,col:gr,r:0.03},F));
      for(const [lx2,lz2] of [[-1,-1],[1,-1],[1,1],[-1,1]]){q=at(lx2*0.19,lz2*0.15+0.02);
        out.props.push({type:'box',c:[q[0],y0+0.205,q[1]],h:[0.012,0.205,0.012],yaw:cyaw+Math.atan2(lz2,lx2),col:'#1a1a1b',gloss:0.4,r:0.01});}
      out.colliders.push({ax:cx-0.2,az:cz,bx:cx+0.2,bz:cz,r:0.2,y0,y1:y0+0.85});
    } else if(/sonos|subwoofer/.test(n)){
      // Sonos Sub (Gen 3), 389 x 158 x 402 mm (h x b x d), wit hoogglans met tunnel in het midden
      bx(-w/2,w/2,-d/2,d/2,0.005,0.394,'#f2f2f0',{gloss:0.7,r:0.06});
      bx(-w/2-0.002,w/2+0.002,-d/2+0.095,d/2-0.095,0.1,0.3,'#2a2b2d',{gloss:0.2,r:0.03});
      solid(-w/2,w/2,-d/2,d/2,0.39);
    } else if(it.s==='o'&&/salon/.test(n)){
      // trommeltafel: crème metalen voet die naar boven breder wordt, klinknagels, eiken blad met lichte rand
      const h=w>=0.55?0.44:0.31, R=w/2, top=0.035, k=8;
      for(let i=0;i<k;i++){const y0=i*(h-top)/k,y1=(i+1)*(h-top)/k,r=R*(0.74+0.2*(i+0.5)/k);cyl(0,0,y0,y1+0.001,r,'#ebe5d8',{gloss:0.25});}
      cyl(0,0,h-top,h,R,'#d8b07a',{mat:M.oak,gloss:0.2});cyl(0,0,h-0.004,h+0.001,R-0.025,'#a9784a',{mat:M.oak,gloss:0.25});
      for(const a0 of [0.4,2.5,4.6])for(let j=0;j<6;j++){const t=(j+0.5)/6,y=0.02+t*(h-top-0.04),r=R*(0.74+0.2*t)+0.003;
        out.props.push({type:'sph',c:[cx+Math.cos(a0+yaw)*r,y0+y,cz+Math.sin(a0+yaw)*r],r:0.006,col:'#c9c6bf',gloss:0.6});}
      for(let j=0;j<24;j++){const a0=j/24*6.283,r=R*0.75+0.003;out.props.push({type:'sph',c:[cx+Math.cos(a0)*r,y0+0.02,cz+Math.sin(a0)*r],r:0.005,col:'#c9c6bf',gloss:0.6});}
      solid(-R,R,-R,R,h);
    } else if(it.s==='o'){
      const h=/tafel/.test(n)?0.75:0.45, col='#2a2a2c';
      cyl(0,0,h-0.03,h,w/2,col,{gloss:0.35});cyl(0,0,0,h-0.02,0.03,'#1d1d1f',{gloss:0.4});cyl(0,0,0,0.022,w*0.3,'#1d1d1f',{gloss:0.4});solid(-w/2,w/2,-w/2,w/2,h);
    } else if(it.s==='l'){
      const a=Math.min(it.a/100,d), b=Math.min(it.b/100,w);
      // hoekdelen: x van 0..w (gespiegeld indien nodig), z van 0..d
      const L=(x0,x1,z0,z1,h0,h1,col,o)=>bx((x0-w/2)*mir,(x1-w/2)*mir,z0-d/2,z1-d/2,h0,h1,col,o);
      const fb=(x0,x1,z0,z1,h0,h1,col,r=0.07)=>{const xa=(x0-w/2)*mir,xb=(x1-w/2)*mir;bx(Math.min(xa,xb),Math.max(xa,xb),z0-d/2,z1-d/2,h0,h1,col,{mat:M.fabric,r});};
      if(/bank|sofa/.test(n)){
        // olijfgroen velours: zitting 50 cm, armleuning 65 cm, rugkussens tot 90 cm, zwarte metalen pootjes; lange kant met arm, korte kant open chaise
        const ol='#5e5430', od='#4a4226', oc='#6b6038', bk=0.2, arm=0.2, LEG=0.12;
        const V={mat:M.fabric,gloss:0.12};
        const box=(x0,x1,z0,z1,h0,h1,col,r)=>{const xa=(x0-w/2)*mir,xb=(x1-w/2)*mir;bx(Math.min(xa,xb),Math.max(xa,xb),z0-d/2,z1-d/2,h0,h1,col,Object.assign({r},V));};
        // onderstel en rugframe
        box(0,w,0,a,LEG,0.41,od,0.02); box(0,b,a,d,LEG,0.41,od,0.02);
        box(0,w,0,bk,0.41,0.56,od,0.03); box(0,bk,bk,d,0.41,0.56,od,0.03);
        box(w-arm,w,0,a,LEG,0.65,ol,0.035);                                   // armleuning
        // zitkussens
        const sc=(x0,x1,z0,z1)=>{box(x0+0.005,x1-0.005,z0,z1,0.41,0.5,oc,0.045);box(x0+0.02,x1-0.02,z1-0.03,z1+0.005,0.415,0.49,ol,0.02);};
        sc(bk,b,bk,a); const L2=w-arm-b, n2=Math.max(1,Math.round(L2/0.78));for(let i=0;i<n2;i++)sc(b+L2*i/n2,b+L2*(i+1)/n2,bk,a);
        {const xa=(bk-w/2)*mir,xb=(b-w/2)*mir;bx(Math.min(xa,xb)+0.005,Math.max(xa,xb)-0.005,a-d/2,d-d/2-0.005,0.41,0.5,oc,Object.assign({r:0.045},V));}
        // losse rugkussens, iets achterover
        const L1=w-arm-bk, n1=Math.max(1,Math.round(L1/0.8));for(let i=0;i<n1;i++)box(bk+L1*i/n1+0.01,bk+L1*(i+1)/n1-0.01,0.03,0.25,0.48,0.9,oc,0.08);
        box(0.03,bk+0.02,0.03,bk+0.03,0.48,0.9,oc,0.08);
        const L3=d-0.12-bk, n3=Math.max(1,Math.round(L3/0.75));for(let i=0;i<n3;i++){const za=bk+L3*i/n3+0.01,zb=bk+L3*(i+1)/n3-0.01;box(0.03,0.25,za,zb,0.48,0.88,oc,0.08);}
        // pootjes
        for(const [x,z] of [[0.06,0.06],[w-0.06,0.06],[w-0.06,a-0.06],[0.06,d-0.06],[b-0.06,d-0.06],[b-0.06,a+0.02]]){const xx=(x-w/2)*mir;cyl(xx,z-d/2,0,LEG,0.017,'#1b1b1c',{gloss:0.5});}
      } else { fb(0,w,0,a,0,0.75,it.c||'#b9b2a6',0.02);fb(0,b,a,d,0,0.75,it.c||'#b9b2a6',0.02); }
      const sol=(x0,x1,z0,z1)=>{const xa=(x0-w/2)*mir,xb=(x1-w/2)*mir;solid(Math.min(xa,xb),Math.max(xa,xb),z0-d/2,z1-d/2,0.8);};
      sol(0,w,0,a);sol(0,b,a,d);
    } else if(/bed/.test(n)&&/jessie/.test(n)){
      // halfhoogslaper naar foto: wit hout, hoogste punt 114 cm, matras-bovenkant 23 cm onder de rand, laddertje, speelgordijnen eronder
      const WH='#f3f1eb', P=0.065, TOP=1.14, MT=TOP-0.23, ux=[co,si], uz=[-si,co];
      const cl=(sx,sz)=>clearance(walls,y0,cx+(ux[0]*sx*w/2+uz[0]*sz*d/2),cz+(ux[1]*sx*w/2+uz[1]*sz*d/2),ux[0]*sx+uz[0]*sz,ux[1]*sx+uz[1]*sz);
      const fx=cl(1,0)>=cl(-1,0)?1:-1, lz=cl(0,1)>=cl(0,-1)?1:-1;   // fx: open lange zijde, lz: kant van de ladder
      const B=(x0,x1,z0,z1,h0,h1,col,o)=>bx(Math.min(x0,x1),Math.max(x0,x1),Math.min(z0,z1),Math.max(z0,z1),h0,h1,col,Object.assign({r:0.006,gloss:0.15},o||{}));
      const hw=w/2, hd=d/2;
      for(const sx of [-1,1])for(const sz of [-1,1])B(sx*hw-sx*P,sx*hw,sz*hd-sz*P,sz*hd,0,TOP,WH,{r:0.012});
      const slats=[[0.70,0.82],[0.90,0.98],[1.05,TOP]];
      // achterkant en kopse kanten: 3 planken
      for(const [h0,h1] of slats){B(-fx*hw,-fx*(hw-0.025),-hd+P,hd-P,h0,h1,WH);for(const sz of [-1,1])B(-hw+P,hw-P,sz*hd,sz*(hd-0.025),h0,h1,WH);}
      // voorkant: onderste plank over de hele lengte, bovenste twee vanaf de ladderopening
      const open=0.5, zs=lz>0?[-hd+P,hd-P-open]:[-hd+P+open,hd-P];
      B(fx*hw,fx*(hw-0.025),-hd+P,hd-P,0.70,0.82,WH);
      for(const [h0,h1] of slats.slice(1))B(fx*hw,fx*(hw-0.025),zs[0],zs[1],h0,h1,WH);
      {const zp=lz>0?zs[1]:zs[0];B(fx*hw,fx*(hw-P),zp-0.03,zp+0.03,0.70,TOP,WH,{r:0.02});}
      out.props.push({type:'cyl',c:(()=>{const p=W(fx*(hw+0.004),lz>0?zs[1]-0.25:zs[0]+0.25);return [p[0],y0+1.0,p[1]];})(),r:0.028,h:0.006,axis:Math.abs(ux[0])>0.5?'x':'z',col:'#e48aa0'});   // hartje
      // bodem, matras, dekbed, kussen
      B(-hw+P,hw-P,-hd+P,hd-P,0.70,0.72,'#d9cdb4');
      B(-hw+0.03,hw-0.03,-hd+0.03,hd-0.03,0.72,MT,'#fafaf7',{mat:M.fabric,r:0.04});
      B(-hw+0.04,hw-0.04,-lz*(hd-0.5),lz*(hd-0.08),MT-0.01,MT+0.07,'#a9ddd3',{mat:M.fabric,r:0.05});
      B(-hw+0.12,hw-0.12,-lz*(hd-0.08),-lz*(hd-0.42),MT,MT+0.11,'#c5ebe4',{mat:M.fabric,r:0.05});
      // ladder (3 treden) aan de open kant
      const ze=lz*(hd-0.02), zl=ze-lz*0.44, lxp=fx*(hw+0.035);
      for(const z of [ze,zl])B(lxp-0.02,lxp+0.02,z-0.035,z+0.035,0,TOP-0.02,WH,{r:0.015});
      for(const h of [0.27,0.5,0.73])B(lxp-0.06,lxp+0.06,Math.min(ze,zl)+0.035,Math.max(ze,zl)-0.035,h-0.025,h,WH);
      // speelgordijnen: voorkant roze-rood-roze met bloem, kopse kanten rood
      const cx0=fx*(hw-0.01), L=2*(hd-P)/3;
      const cols=['#f2a7b8','#e2475c','#f2a7b8'];
      for(let i=0;i<3;i++){const z0=-hd+P+L*i;B(cx0,cx0+fx*0.006,z0,z0+L,0.03,0.70,cols[i],{mat:M.fabric,gloss:0.35,r:0.003});}
      for(const sz of [-1,1])B(-hw+P,hw-P,sz*(hd-0.03),sz*(hd-0.036),0.03,0.70,'#d8344c',{mat:M.fabric,gloss:0.3,r:0.003});
      const flower=(zc)=>{const xo=fx*(hw-0.01)+fx*0.008, p=W(xo,zc);
        out.props.push({type:'cyl',c:[p[0],y0+0.36,p[1]],r:0.045,h:0.004,axis:Math.abs(ux[0])>0.5?'x':'z',col:'#f7c3cf'});
        for(let k=0;k<8;k++){const an=k/8*6.283, q=W(xo,zc+0.085*Math.sin(an));
          out.props.push({type:'box',c:[q[0],y0+0.36+0.085*Math.cos(an),q[1]],h:[0.003,0.05,0.026],yaw,pitch:-an,col:'#e0415a',r:0.02,mat:M.fabric});}};
      flower(-hd+P+L*0.5); flower(-hd+P+L*2.5);
      all(TOP);
    } else if(/bed/.test(n)){
      const o=oriented(true), U=o.U, V=o.V, kid=it.c||'#33343a';
      const frame=U>1.4?'#33343a':mix(kid,'#202028',0.45), duvet=U>1.4?'#ece6df':mix(kid,'#ffffff',0.35), fab={mat:M.fabric,r:0.03};
      o.box(-U/2,U/2,-V/2,V/2,0.09,0.35,frame,fab);
      for(const su of [-1,1])for(const sv of [-1,1]) o.box(su*(U/2-0.11),su*(U/2-0.05),sv*(V/2-0.11),sv*(V/2-0.05),0,0.09,'#999a9c',{r:0.02,gloss:0.7});
      o.box(-U/2+0.02,U/2-0.02,-V/2+0.02,V/2-0.02,0.33,0.53,'#f1efe9',{mat:M.fabric,r:0.07});
      o.box(-U/2-0.015,U/2+0.015,-V/2+0.39,V/2+0.01,0.495,0.605,duvet,{mat:M.fabric,r:0.055});
      const two=U>1.4;for(const s of (two?[-1,1]:[0])){const pw=two?U/4-0.07:U/2-0.14;o.box(s*U/4-pw,s*U/4+pw,-V/2+0.13,-V/2+0.51,0.52,0.65,'#fbfaf7',{mat:M.fabric,r:0.064});}
      o.box(-U/2,U/2,-V/2,-V/2+0.07,0.2,1.1,frame,fab); all(0.58);
    } else if(/bank|sofa/.test(n)){
      const o=oriented(false), U=o.U, V=o.V, fab=(r)=>({mat:M.fabric,r});
      o.box(-U/2,U/2,-V/2,V/2,0.08,0.3,'#7d7b77',fab(0.04));o.box(-U/2,U/2,-V/2,-V/2+0.24,0.28,0.86,'#8b8985',fab(0.1));
      for(const s of [-1,1])o.box(s*U/2,s*(U/2-0.22),-V/2+0.2,V/2,0.28,0.64,'#8b8985',fab(0.09));
      const k=Math.max(1,Math.round((U-0.44)/0.75)),sw=(U-0.44)/k;for(let i=0;i<k;i++){const u=-U/2+0.22+i*sw;o.box(u,u+sw-0.01,-V/2+0.24,V/2,0.28,0.47,'#95938f',fab(0.07));}
      all(0.8);
    } else if(/bureau/.test(n)&&/jessie/.test(n)){
      // IKEA MICKE 105x50, 75 hoog: links opbergkastje 35 cm (lade + deur), rechts lade en wit metalen U-frame; JULES junior bureaustoel
      const o=oriented(false), U=o.U, V=o.V, H=0.75, T=0.03, WH='#f6f6f4', E={gloss:0.25,r:0.004};
      o.box(-U/2,U/2,-V/2,V/2,H-T,H,WH,E);
      const cw=0.35, c0=-U/2, c1=c0+cw;
      o.box(c0,c0+0.018,-V/2,V/2,0,H-T,WH,E); o.box(c1-0.018,c1,-V/2,V/2,0,H-T,WH,E);
      o.box(c0,c1,-V/2,-V/2+0.01,0.02,H-T,WH,E); o.box(c0,c1,-V/2,V/2-0.02,0,0.03,WH,E);
      o.box(c0+0.02,c1-0.02,V/2-0.02,V/2-0.002,0.57,H-T-0.005,'#f8f8f6',{gloss:0.3,r:0.003});   // lade
      o.box(c0+0.02,c0+0.11,V/2-0.018,V/2-0.016,0.55,0.565,'#2a2a2a',{r:0.002});               // greepsleuf
      o.box(c0+0.028,c1-0.028,V/2-0.02,V/2-0.004,0.035,0.54,'#f8f8f6',{gloss:0.3,r:0.003});      // deur
      o.box(c0+0.028,c0+0.12,V/2-0.02,V/2-0.018,0.54,0.55,'#2a2a2a',{r:0.002});
      o.box(c1,U/2-0.02,V/2-0.025,V/2-0.003,H-T-0.13,H-T-0.005,'#f8f8f6',{gloss:0.3,r:0.003});  // brede lade
      o.box(c1,U/2-0.02,-V/2+0.02,V/2-0.03,H-T-0.135,H-T-0.12,WH,E);
      o.box(c1,U/2,-V/2,-V/2+0.012,H-T-0.2,H-T,WH,E);                                          // achterpaneel
      for(const v of [-V/2+0.03,V/2-0.03])o.box(U/2-0.035,U/2-0.01,v-0.012,v+0.012,0,H-T,'#f0f0ee',{gloss:0.4,r:0.008});
      o.box(U/2-0.035,U/2-0.01,-V/2+0.03,V/2-0.03,0,0.022,'#f0f0ee',{gloss:0.4,r:0.008});
      all(H);
    } else if(/bureau/.test(n)){
      bx(-w/2,w/2,-d/2,d/2,0.72,0.75,'#f3f2ee',{r:0.008,gloss:0.3});legs(0.72,'#c9cbce',0.022,0.05);all(0.75);
    } else if(/salontafel/.test(n)){
      bx(-w/2,w/2,-d/2,d/2,0.38,0.42,'#7a5634',{mat:M.oak,r:0.012,gloss:0.25});legs(0.38,'#1d1d1f',0.025,0.06);all(0.42);
    } else if(/tv/.test(n)){
      // naar foto: wit hoogglans, 3 greeploze klepdeuren, witte glasplaat erop; kast 39 cm op pootjes van 11 cm
      const o=oriented(false), U=o.U, V=o.V, LEG=0.11, KH=0.39, wh='#f4f4f2', G={gloss:0.7,r:0.006};
      o.box(-U/2,U/2,-V/2,V/2-0.018,LEG,LEG+KH,wh,G);
      for(let i=0;i<3;i++){const u0=-U/2+U*i/3;o.box(u0+0.002,u0+U/3-0.002,V/2-0.018,V/2,LEG+0.004,LEG+KH-0.004,'#f7f7f5',{gloss:0.75,r:0.004});}
      o.box(-U/2+0.005,U/2-0.005,-V/2+0.005,V/2-0.005,LEG+KH,LEG+KH+0.008,'#eef1f0',{gloss:0.95,r:0.002});    // glasplaat
      for(const su of [-1,1])for(const sv of [-1,1])o.cyl(su*(U/2-0.06),sv*(V/2-0.06),0,LEG,0.014,'#c9ccd0',{gloss:0.8});
      // tv 107 x 61,5 aan de muur; plankje 67 x 15 x 0,9 op 26,5 cm boven de kast; Sonos soundbar 65 x 6,5; 5 cm tussen soundbar en tv
      const top=LEG+KH+0.008, sb=top+0.265, st=sb+0.009, tb=st+0.065+0.05;
      o.box(-0.535,0.535,-V/2-0.02,-V/2+0.006,tb,tb+0.615,'#0a0b0d',{r:0.004,gloss:0.3});
      o.box(-0.53,0.53,-V/2+0.006,-V/2+0.008,tb+0.005,tb+0.61,'#050607',{r:0.001,gloss:0.35});
      o.cyl(0,-V/2+0.009,tb-0.006,tb+0.002,0.004,'#ff3020',{emit:1});
      o.box(-0.335,0.335,-V/2-0.02,-V/2+0.13,sb,st,'#f4f4f2',{gloss:0.5,r:0.002});
      o.box(-0.325,0.325,-V/2+0.02,-V/2+0.12,st,st+0.065,'#eeeeec',{gloss:0.3,r:0.03});
      solid(-w/2,w/2,-d/2,d/2,LEG+KH);
    } else if(/was(meubel|tafel|bak)/.test(n)){
      const o=oriented(false), U=o.U, V=o.V;
      o.box(-U/2,U/2,-V/2,V/2-0.01,0.1,0.82,'#b08a60',{mat:M.oak,r:0.006});o.box(-U/2-0.01,U/2+0.01,-V/2,V/2+0.01,0.82,0.86,'#e9e7e3',{gloss:0.5,r:0.006});
      for(const u of [-U/6,U/6])o.box(u-0.003,u+0.003,V/2-0.012,V/2-0.006,0.12,0.8,'#5d4428',{r:0.001});
      o.cyl(0,0.03,0.86,0.96,Math.min(0.19,V*0.4),'#fbfbfa',{gloss:0.7});o.cyl(0,-V/2+0.07,0.86,1.1,0.015,'#b9bcc0',{gloss:0.9});
      o.box(-U*0.35,U*0.35,-V/2,-V/2+0.015,1.12,1.9,'#b9c9d2',{gloss:1,r:0.002});all(0.86);
    } else if(/eiken/.test(n)&&/kast/.test(n)&&w>=1.5){
      // nagebouwd naar foto's: oud eiken, 3 delen (lades / open met manden / glasdeuren met glas-in-lood)
      const o=oriented(false), U=o.U, V=o.V, H=1.97, sm=it.mir?-1:1, sc=U/3.0;
      const wood='#a46f3d', dark='#8a5a2e', inner='#6e4824', iron='#1d1b1a', wick='#7a6650';
      const OA={mat:M.oak,gloss:0.12,r:0.006};
      const B=(u0,u1,v0,v1,h0,h1,col,ex=OA)=>{const a=sm*u0,b=sm*u1;o.box(Math.min(a,b),Math.max(a,b),v0,v1,h0,h1,col,ex);};
      const knob=(u,h)=>{const a=o;a.cyl(sm*u,V/2+0.012,h-0.016,h+0.016,0.016,iron,{gloss:0.5});};
      const vb=-V/2, vf=V/2;
      const door=(u0,u1,h0,h1,hingeLeft,glass)=>{const fw=0.055;
        B(u0+0.004,u1-0.004,vf-0.025,vf,h0+0.004,h1-0.004,wood);                         // deurblad
        if(glass){B(u0+fw,u1-fw,vf-0.004,vf+0.003,h0+fw,h1-fw,'#3c4341',{gloss:0.9,r:0.001});
          const cw=(u1-u0-2*fw), ch=(h1-h0-2*fw), n=Math.round(ch/0.11);
          for(let i=1;i<n;i++){const hh=h0+fw+ch*i/n;B(u0+fw,u1-fw,vf+0.002,vf+0.005,hh-0.003,hh+0.003,'#8e9290',{gloss:0.6,r:0.001});}
          B((u0+u1)/2-0.003,(u0+u1)/2+0.003,vf+0.002,vf+0.005,h0+fw,h1-fw,'#8e9290',{gloss:0.6,r:0.001});}
        else{B(u0+fw,u1-fw,vf-0.004,vf+0.006,h0+fw,h1-fw,dark,OA);                          // paneel
          B(u0+fw+0.02,u1-fw-0.02,vf+0.004,vf+0.01,h0+fw+0.02,h1-fw-0.02,wood,OA);}
        const ku=hingeLeft?u1-0.045:u0+0.045; knob(ku,(h0+h1)/2);
        const hu=hingeLeft?u0+0.008:u1-0.008;for(const hh of [h0+0.08,h1-0.1])B(hu-0.008,hu+0.008,vf-0.005,vf+0.008,hh-0.03,hh+0.03,iron,{r:0.002});};
      const drawer=(u0,u1,h0,h1)=>{B(u0+0.006,u1-0.006,vf-0.025,vf+0.004,h0+0.005,h1-0.005,wood);knob((u0+u1)/2,(h0+h1)/2);};
      const shelf=(u0,u1,h)=>B(u0,u1,vb+0.02,vf-0.01,h,h+0.028,wood);
      const basket=(u0,u1,h0,h1)=>{B(u0,u1,vb+0.05,vf-0.05,h0,h1,wick,{mat:M.fabric,r:0.012});
        B(u0-0.006,u1+0.006,vb+0.045,vf-0.045,h1-0.025,h1,mix(wick,'#000000',0.2),{mat:M.fabric,r:0.01});};
      const W3=[1.15*sc,0.95*sc,0.90*sc]; let u=-U/2; const sec=W3.map(x=>{const s=[u,u+x];u+=x;return s;});
      // romp: achterwand, staanders, bovenblad, plint
      B(-U/2,U/2,vb,vb+0.02,0.07,H-0.06,inner);
      for(const x of [sec[0][0],sec[0][1],sec[1][1],sec[2][1]]) B(x-(x===sec[0][0]?0:0.03),x+(x===sec[2][1]?0:0.03),vb,vf,0.0,H-0.06,wood);
      B(-U/2-0.01,U/2+0.01,vb,vf+0.015,H-0.065,H,wood);
      B(-U/2,U/2,vb+0.02,vf-0.03,0,0.07,dark);
      const g=0.03;   // binnenkant van een vak
      // links: 3 lades, rand, manden, 2 deuren, open vak met flessen
      {const [a,b]=sec[0],ia=a+g,ib=b-g;
       drawer(ia,ib,0.07,0.29);drawer(ia,ib,0.29,0.51);drawer(ia,ib,0.51,0.72);
       B(ia,ib,vf-0.03,vf+0.01,0.72,0.79,wood);shelf(ia,ib,0.79);
       basket(ia+0.04,(ia+ib)/2-0.01,0.82,1.10);basket((ia+ib)/2+0.01,ib-0.04,0.82,1.10);
       shelf(ia,ib,1.12);door(ia,(ia+ib)/2,1.15,1.55,true,false);door((ia+ib)/2,ib,1.15,1.55,false,false);shelf(ia,ib,1.55);
       for(let i=0;i<9;i++){const bu=ia+0.12+i*0.075,hb=0.24+((i*7)%5)*0.03;o.cyl(sm*bu,-0.02+((i%2)*0.06),1.58,1.58+hb,0.035,['#2d3b28','#5a2d1e','#d8d4c8','#3a2a18'][i%4],{gloss:0.8});}}
      // midden: 2 deuren onder, manden, open planken
      {const [a,b]=sec[1],ia=a+g,ib=b-g;
       door(ia,(ia+ib)/2,0.07,0.78,true,false);door((ia+ib)/2,ib,0.07,0.78,false,false);shelf(ia,ib,0.78);
       basket(ia+0.03,(ia+ib)/2-0.01,0.81,1.07);basket((ia+ib)/2+0.01,ib-0.03,0.81,1.07);shelf(ia,ib,1.10);
       const bw=(ib-ia-0.06)/3;for(let i=0;i<3;i++)basket(ia+0.03+bw*i+0.005,ia+0.03+bw*(i+1)-0.005,1.13,1.29);
       shelf(ia,ib,1.37);shelf(ia,ib,1.63);
       o.cyl(sm*(ia+0.25),0,1.66,1.80,0.07,'#f4f3ef',{gloss:0.6});for(let i=0;i<4;i++)o.cyl(sm*(ia+0.42+i*0.07),0.02,1.66,1.75,0.03,'#f4f3ef',{gloss:0.6});}
      // rechts: 2 deuren onder, manden, 2 glasdeuren
      {const [a,b]=sec[2],ia=a+g,ib=b-g;
       door(ia,(ia+ib)/2,0.07,0.58,true,false);door((ia+ib)/2,ib,0.07,0.58,false,false);shelf(ia,ib,0.58);
       basket(ia+0.03,(ia+ib)/2-0.01,0.61,0.85);basket((ia+ib)/2+0.01,ib-0.03,0.61,0.85);shelf(ia,ib,0.86);
       door(ia,(ia+ib)/2,0.89,1.89,true,true);door((ia+ib)/2,ib,0.89,1.89,false,true);}
      all(H);
    } else if(/kast|dressoir|commode/.test(n)){
      const o=oriented(false), U=o.U, V=o.V, oak=/eiken/.test(n);
      const h=oak?1.97:(/kleding|boeken|hoge/.test(n)?2.0:(/lade|commode/.test(n)?0.8:0.9));
      const col=oak?'#c89c66':'#eeeae2', ex=oak?{mat:M.oak,gloss:0.15,r:0.006}:{gloss:0.2,r:0.006}, line=oak?'#6d5033':'#77797c';
      o.box(-U/2,U/2,-V/2,V/2-0.012,0.07,h,col,ex);
      for(const s of [-1,1])o.box(s*(U/2-0.07),s*(U/2-0.03),-V/2+0.03,V/2-0.05,0,0.07,'#222222',{r:0.006});
      if(/lade|commode/.test(n)){const k=3,dh=(h-0.07)/k;for(let i=0;i<k;i++){if(i)o.box(-U/2+0.01,U/2-0.01,V/2-0.013,V/2-0.009,0.07+dh*i,0.076+dh*i,line,{r:0.001});
          o.box(-0.09,0.09,V/2-0.008,V/2+0.006,0.07+dh*(i+0.65),0.086+dh*(i+0.65),'#8d9094',{r:0.006,gloss:0.7});}}
      else{const k=Math.max(2,oak?Math.round(U/0.5):Math.round(U/0.55)),dw=U/k;for(let i=0;i<k;i++){const u=-U/2+dw*i;if(i)o.box(u-0.002,u+0.002,V/2-0.013,V/2-0.009,0.09,h-0.02,line,{r:0.001});
          const hu=u+(i%2?0.07:dw-0.07),hy=h>1.5?0.95:h*0.5;o.box(hu-0.007,hu+0.007,V/2-0.008,V/2+0.008,hy,hy+Math.min(0.2,h*0.2),'#222222',{r:0.005});}}
      all(h);
    } else if(/tafel/.test(n)){
      // eettafel naar foto: verweerd eiken blad, wit geschilderd onderstel, 3 lades aan een lange zijde, 3 haakjes aan een korte zijde; 4 grijze kuipstoelen
      const H=0.79, tt=0.045, ov=0.05, lg=0.085, ap=0.13, wh='#ece8de';
      const W2=w/2, D2=d/2, iw=W2-ov, id=D2-ov;
      bx(-W2,W2,-D2,D2,H-tt,H,'#c9a27a',{mat:M.oak,r:0.01,gloss:0.12});
      bx(-W2+0.01,W2-0.01,-D2+0.01,D2-0.01,H-0.004,H+0.001,'#d8b892',{mat:M.oak,r:0.004,gloss:0.1});
      for(const sx of [-1,1])for(const sz of [-1,1])bx(sx*iw-(sx>0?lg:0),sx*iw+(sx<0?lg:0),sz*id-(sz>0?lg:0),sz*id+(sz<0?lg:0),0,H-tt,wh,{r:0.008,gloss:0.2});
      for(const sz of [-1,1])bx(-iw+lg,iw-lg,sz*id-(sz>0?0.025:0),sz*id+(sz<0?0.025:0),H-tt-ap,H-tt,wh,{r:0.006,gloss:0.2});
      for(const sx of [-1,1])bx(sx*iw-(sx>0?0.025:0),sx*iw+(sx<0?0.025:0),-id+lg,id-lg,H-tt-ap,H-tt,wh,{r:0.006,gloss:0.2});
      // 3 lades (lange zijde +z)
      const dw=(2*iw-2*lg)/3;for(let i=0;i<3;i++){const x0=-iw+lg+dw*i;bx(x0+0.015,x0+dw-0.015,id-0.002,id+0.004,H-tt-ap+0.015,H-tt-0.015,'#e3ded2',{r:0.003});
        cyl(x0+dw/2,id+0.012,H-tt-ap/2-0.012,H-tt-ap/2+0.012,0.012,'#8a6a3a',{gloss:0.6});}
      // 3 messing haakjes (korte zijde +x)
      for(const zz of [-0.28,0,0.28]){bx(iw+0.004,iw+0.012,zz-0.01,zz+0.01,H-tt-0.08,H-tt-0.04,'#9b7b3e',{gloss:0.7,r:0.004});
        bx(iw+0.01,iw+0.045,zz-0.006,zz+0.006,H-tt-0.105,H-tt-0.09,'#9b7b3e',{gloss:0.7,r:0.005});bx(iw+0.035,iw+0.047,zz-0.006,zz+0.006,H-tt-0.105,H-tt-0.07,'#9b7b3e',{gloss:0.7,r:0.005});}
      solid(-W2,W2,-D2,D2,H);

    } else { bx(-w/2,w/2,-d/2,d/2,0,0.75,it.c||'#b9b2a6',{r:0.02}); all(0.75); }
  }
  return out;
}
root.FURN={defaults,parse,build,PT,OFF};
if(typeof module!=='undefined')module.exports=root.FURN;
})(typeof window!=='undefined'?window:globalThis);
