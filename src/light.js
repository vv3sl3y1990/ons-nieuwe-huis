(function(root){
function makeLight(S){
const occ=S.boxes.filter(b=>b.occ).map(b=>{const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0);
  return {c:b.c,h:b.h,cs:c,sn:s,hx:Math.abs(c)*b.h[0]+Math.abs(s)*b.h[2],hz:Math.abs(s)*b.h[0]+Math.abs(c)*b.h[2]};});
const CELL=0.6, grid=new Map(), big=[];
const key=(i,j,k)=>((i+300)*1000+(j+20))*1000+(k+300);
occ.forEach((o,n)=>{const lo=[o.c[0]-o.hx,o.c[1]-o.h[1],o.c[2]-o.hz].map(v=>Math.floor(v/CELL)),hi=[o.c[0]+o.hx,o.c[1]+o.h[1],o.c[2]+o.hz].map(v=>Math.floor(v/CELL));
  const cells=(hi[0]-lo[0]+1)*(hi[1]-lo[1]+1)*(hi[2]-lo[2]+1); if(cells>400){big.push(n);return;}
  for(let i=lo[0];i<=hi[0];i++)for(let j=lo[1];j<=hi[1];j++)for(let k=lo[2];k<=hi[2];k++){const K=key(i,j,k);if(!grid.has(K))grid.set(K,[]);grid.get(K).push(n);}});
function hit(o,px,py,pz,dx,dy,dz,tmax){
  const rx=px-o.c[0],ry=py-o.c[1],rz=pz-o.c[2];
  const ox=rx*o.cs+rz*o.sn, oz=-rx*o.sn+rz*o.cs, vx=dx*o.cs+dz*o.sn, vz=-dx*o.sn+dz*o.cs;
  let t0=0.0005,t1=tmax;
  const P=[ox,ry,oz],V=[vx,dy,vz];
  for(let a=0;a<3;a++){const h=o.h[a];if(Math.abs(V[a])<1e-9){if(P[a]<-h||P[a]>h)return false;continue;}
    let u=(-h-P[a])/V[a],v=(h-P[a])/V[a];if(u>v){const w=u;u=v;v=w;}if(u>t0)t0=u;if(v<t1)t1=v;if(t0>t1)return false;}
  return true;
}
const stamp=new Int32Array(occ.length); let ray=0;
function blocked(px,py,pz,dx,dy,dz,tmax){
  ray++;
  for(const n of big) if(hit(occ[n],px,py,pz,dx,dy,dz,tmax))return true;
  const P=[px,py,pz],D=[dx,dy,dz],c=[0,0,0],step=[0,0,0],next=[0,0,0],del=[0,0,0];
  for(let a=0;a<3;a++){c[a]=Math.floor(P[a]/CELL);step[a]=D[a]>0?1:-1;
    if(Math.abs(D[a])<1e-9){next[a]=Infinity;del[a]=Infinity;}else{next[a]=((c[a]+(D[a]>0?1:0))*CELL-P[a])/D[a];del[a]=CELL/Math.abs(D[a]);}}
  let t=0; const lim=Math.min(tmax,30);
  while(t<=lim){
    const l=grid.get(key(c[0],c[1],c[2]));
    if(l)for(const n of l){if(stamp[n]===ray)continue;stamp[n]=ray;if(hit(occ[n],px,py,pz,dx,dy,dz,tmax))return true;}
    let a=next[0]<next[1]?(next[0]<next[2]?0:2):(next[1]<next[2]?1:2);
    t=next[a];next[a]+=del[a];c[a]+=step[a];
    if(c[1]<-4||c[1]>16)break;
  }
  return false;
}
function inside(p){const l=(grid.get(key(...p.map(v=>Math.floor(v/CELL))))||[]).concat(big);
  for(const n of l){const o=occ[n],rx=p[0]-o.c[0],ry=p[1]-o.c[1],rz=p[2]-o.c[2],x=rx*o.cs+rz*o.sn,z=-rx*o.sn+rz*o.cs;
    if(Math.abs(x)<o.h[0]-0.002&&Math.abs(ry)<o.h[1]-0.002&&Math.abs(z)<o.h[2]-0.002)return true;}return false;}
const norm=v=>{const l=Math.hypot(...v);return v.map(x=>x/l);};
const SUN=norm([-0.5,0.72,-0.48]);
const AO=[];for(let i=0;i<40;i++){const u=(i+0.5)/40,r=Math.sqrt(u),a=i*2.39996323;AO.push([r*Math.cos(a),r*Math.sin(a),Math.sqrt(1-u)]);}
const SKY=[];for(let i=0;i<32;i++){const y=(i+0.5)/32,r=Math.sqrt(1-y*y),a=i*2.39996323;SKY.push([r*Math.cos(a),y,r*Math.sin(a)]);}
function irradiance(p,n,night){
  const q=[p[0]+n[0]*0.006,p[1]+n[1]*0.006,p[2]+n[2]*0.006];
  const t=norm(Math.abs(n[1])<0.9?[n[2],0,-n[0]]:[0,n[2],-n[1]]), b=[n[1]*t[2]-n[2]*t[1],n[2]*t[0]-n[0]*t[2],n[0]*t[1]-n[1]*t[0]];
  const indoor=q[0]>-8.3&&q[0]<8.85&&q[2]>-0.02&&q[2]<6.3&&q[1]<7.9&&blocked(q[0],q[1],q[2],0.001,1,0.001,3.2);
  let r=0,g=0,bl=0;
  let free=0;for(const d of AO){const dx=t[0]*d[0]+b[0]*d[1]+n[0]*d[2],dy=t[1]*d[0]+b[1]*d[1]+n[1]*d[2],dz=t[2]*d[0]+b[2]*d[1]+n[2]*d[2];
    if(!blocked(q[0],q[1],q[2],dx,dy,dz,0.7))free++;}
  const ao=free/AO.length;
  if(night)return nightIrr(q,n,indoor,ao);
  const sunc=n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2];
  if(sunc>0&&!blocked(q[0],q[1],q[2],...SUN,60)){const k=sunc*(indoor?0.9:0.95);r+=k*1.05;g+=k*0.96;bl+=k*0.82;}
  if(indoor){
    const a=0.27*(0.3+0.7*ao);r+=a*1.02;g+=a;bl+=a*0.97;
    if(n[1]<-0.7){r+=0.09*ao;g+=0.085*ao;bl+=0.08*ao;}
    for(const w of S.windows){
      const dc=[q[0]-w.c[0],q[1]-w.c[1],q[2]-w.c[2]];
      if(dc[0]*w.n[0]+dc[2]*w.n[2]<=0)continue; const d2c=dc[0]**2+dc[1]**2+dc[2]**2; if(d2c>81)continue;
      const area=Math.hypot(...w.u)*Math.hypot(...w.v);
      const nu=d2c<6?5:3, nv=d2c<6?4:2, dA=area/(nu*nv);
      for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const s=(i+0.5)/nu-0.5,tt=(j+0.5)/nv-0.5;
        const x=w.c[0]+w.u[0]*s+w.v[0]*tt-q[0],y=w.c[1]+w.u[1]*s+w.v[1]*tt-q[1],z=w.c[2]+w.u[2]*s+w.v[2]*tt-q[2];
        const d=Math.hypot(x,y,z),dx=x/d,dy=y/d,dz=z/d;
        const cp=dx*n[0]+dy*n[1]+dz*n[2],cw=-(dx*w.n[0]+dz*w.n[2]); if(cp<=0||cw<=0)continue;
        const e=1.5*w.k*cp*(0.25+0.75*cw)*dA/(Math.PI*d*d+dA);
        if(e<0.002)continue; if(blocked(q[0],q[1],q[2],dx,dy,dz,d-0.02))continue;
        r+=e*0.93;g+=e*0.98;bl+=e*1.06;}
    }
    for(const l of S.lamps){
      const x=l.p[0]-q[0],y=l.p[1]-0.06-q[1],z=l.p[2]-q[2],d2=x*x+y*y+z*z; if(d2>30)continue;
      const d=Math.sqrt(d2),cp=(x*n[0]+y*n[1]+z*n[2])/d; if(cp<=0)continue;
      const e=0.52*l.k*cp*(0.4+0.6*Math.max(0,y/d))/(0.55+d2)*(1-d2/30);
      if(e<0.003)continue; if(blocked(q[0],q[1],q[2],x/d,y/d,z/d,d-0.02))continue;
      r+=e*1.08;g+=e*0.96;bl+=e*0.78;}
  } else {
    let sky=0;for(const d of SKY){const c=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(c>0&&!blocked(q[0],q[1],q[2],...d,12))sky+=c;}
    sky/=SKY.length*0.5; const a=0.62*Math.min(1,sky)+0.16*(0.3+0.7*ao); r+=a*0.92;g+=a*0.98;bl+=a*1.08;
  }
  return [r,g,bl];
}
function nightIrr(q,n,indoor,ao){
  let r=0,g=0,bl=0;
  if(indoor){const a=0.018*(0.3+0.7*ao);r+=a*0.8;g+=a*0.9;bl+=a*1.2;
    for(const l of S.lamps){
      const x=l.p[0]-q[0],y=l.p[1]-0.06-q[1],z=l.p[2]-q[2],d2=x*x+y*y+z*z; if(d2>30)continue;
      const d=Math.sqrt(d2),cp=(x*n[0]+y*n[1]+z*n[2])/d;
      const fall=(1-d2/30);
      const e=cp>0?0.85*l.k*cp*(0.4+0.6*Math.max(0,y/d))/(0.55+d2)*fall:0;
      const bounce=d2<20?0.07*l.k*(0.3+0.7*ao)*(1-d2/20):0;
      if(e+bounce<0.003)continue; if(blocked(q[0],q[1],q[2],x/d,y/d,z/d,d-0.02))continue;
      r+=(e+bounce)*1.1;g+=(e+bounce)*0.93;bl+=(e+bounce)*0.7;}
  } else {
    let sky=0;for(const d of SKY){const c=d[0]*n[0]+d[1]*n[1]+d[2]*n[2];if(c>0&&!blocked(q[0],q[1],q[2],...d,12))sky+=c;}
    sky/=SKY.length*0.5; const a=0.07*Math.min(1,sky)+0.02*(0.3+0.7*ao); r+=a*0.7;g+=a*0.85;bl+=a*1.25;
    for(const l of S.lamps){const x=l.p[0]-q[0],y=l.p[1]-0.06-q[1],z=l.p[2]-q[2],d2=x*x+y*y+z*z; if(d2>16)continue;
      const d=Math.sqrt(d2),cp=(x*n[0]+y*n[1]+z*n[2])/d; if(cp<=0)continue; if(blocked(q[0],q[1],q[2],x/d,y/d,z/d,d-0.02))continue;
      const e=0.5*l.k*cp/(0.55+d2)*(1-d2/16);r+=e*1.1;g+=e*0.93;bl+=e*0.7;}
  }
  return [r,g,bl];
}
const DIRS=[[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]];
const cube=(c,h)=>DIRS.map((d,i)=>{let p=[c[0]+d[0]*(h[0]+0.015),c[1]+d[1]*(h[1]+0.015),c[2]+d[2]*(h[2]+0.015)];
  let guard=0; while(inside(p)&&guard++<6){p=[p[0]+d[0]*0.07,p[1]+d[1]*0.07+0.02,p[2]+d[2]*0.07];}
  return irradiance(p,d).concat(irradiance(p,d,true)).map(v=>Math.round(v*1000)/1000);});
return {irradiance,inside,cube,DIRS};}
root.makeLight=makeLight;if(typeof module!=='undefined')module.exports=makeLight;
})(typeof window!=='undefined'?window:globalThis);
