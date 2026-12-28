// meet in het 3D-model: afstand tussen wandvlakken, deurbreedtes, meubels tegen muren
require('./scene.js'); require('./furniture.js');
const SC=globalThis.SCENE, S=SC.build(), F=globalThis.FURN, FL=SC.FL;
function ray(y,px,pz,dx,dz){let best=99;for(const c of S.colliders){if(!(c.y0<y+1&&c.y1>y+1))continue;
  let ux=c.bx-c.ax,uz=c.bz-c.az;const L=Math.hypot(ux,uz);ux/=L;uz/=L;const ox=(px-c.ax)*ux+(pz-c.az)*uz,ot=-(px-c.ax)*uz+(pz-c.az)*ux,vx=dx*ux+dz*uz,vt=-dx*uz+dz*ux;
  let t0=0,t1=99;for(const [o,v,lo,hi] of [[ox,vx,0,L],[ot,vt,-c.r,c.r]]){if(Math.abs(v)<1e-9){if(o<lo||o>hi){t0=1;t1=0;}continue;}let a=(lo-o)/v,b=(hi-o)/v;if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);}
  if(t0<=t1&&t0<best)best=t0;}return best;}
const dim=(f,x,z,axis)=>{const d=axis==='x'?[1,0]:[0,1];return ray(FL[f],x,z,...d)+ray(FL[f],x,z,-d[0],-d[1]);};
const rooms=[['Woonkamer lengte tot erker (br. 4.79)',0,6.5,5.0,'x',4.79,'half',3.97],['Woonkamer breedte',0,6.0,3.0,'z',6.23],['Keuken muur tot muur (achter kasten)',0,1.5,4.5,'z',3.78],
 ['Hal breedte',0,1.0,1.2,'z',2.38],['Hal diepte',0,1.5,1.2,'x',3.82],['Berging lengte',0,-6.3,5.0,'x',3.70],
 ['Slaapkamer voor breedte',1,1.4,2.5,'x',2.80],['Slaapkamer voor lengte',1,1.4,2.5,'z',3.91],['Slaapkamer groot breedte',1,6.5,2.5,'x',3.24],['Slaapkamer groot lengte',1,6.5,2.5,'z',3.90],['Slaapkamer klein lengte',1,6.5,5.0,'x',3.85],['Slaapkamer klein breedte',1,6.5,5.0,'z',2.27],
 ['Overloop lengte',1,4.78,2.5,'z',4.96],['Overloop breedte',1,3.5,1.7,'x',1.96],['2e slaapkamer breedte',2,6.5,2.0,'z',3.93],['2e slaapkamer lengte',2,6.0,3.0,'x',4.82],['2e overloop lengte',2,5.0,4.6,'x',5.84]];
for(const r of rooms){let v=dim(r[1],r[2],r[3],r[4]);if(r[6])v=r[2]+ray(FL[r[1]],r[2],r[3],1,0)-r[7];console.log(r[0].padEnd(40),'brochure',r[5].toFixed(2),'3D',v.toFixed(2),'verschil',Math.round((v-r[5])*100),'cm');}
console.log('--- deuren (breedte deurblad, m)');for(const d of S.doors)if(d.kind==='swing')console.log(' ',['bg','1e','2e'][Math.round(d.hinge[1]/2.7)],d.name.padEnd(20),d.w.toFixed(2));
console.log('--- meubels die door een muur of deurzwaai steken');
const items=F.defaults();
for(const it of items){const fu=F.build([it],S.colliders);const y=FL[it.floor];const bad=new Set();
  for(const c of fu.colliders){let ux=c.bx-c.ax,uz=c.bz-c.az;const L=Math.hypot(ux,uz);ux/=L;uz/=L;
    for(let a=0.04;a<L-0.03;a+=0.04)for(let t=-c.r+0.04;t<=c.r-0.04;t+=0.04){const x=c.ax+ux*a-uz*t,z=c.az+uz*a+ux*t;
      for(const w of S.colliders){if(!(w.y0<y+0.5&&w.y1>y+0.5))continue;let vx=w.bx-w.ax,vz=w.bz-w.az;const M=Math.hypot(vx,vz);vx/=M;vz/=M;const s=(x-w.ax)*vx+(z-w.az)*vz,q=-(x-w.ax)*vz+(z-w.az)*vx;if(s>0&&s<M&&Math.abs(q)<w.r)bad.add('muur');}
      for(const d of S.doors){if(d.kind!=='swing'||Math.abs(d.hinge[1]-y)>0.1)continue;const rx=x-d.hinge[0],rz=z-d.hinge[2];if(Math.hypot(rx,rz)>d.w)continue;let a2=Math.atan2(rz,rx)-d.a0;a2=Math.atan2(Math.sin(a2),Math.cos(a2));const sw=Math.sign(d.sweep)*1.57;if(a2/sw>0.02&&a2/sw<0.98)bad.add('zwaai '+d.name);}}}
  if(bad.size)console.log(' ',it.name,[...bad].join(', '));}
