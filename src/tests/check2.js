// keten-meting: loopt een lijn door het model en geeft vrije stukken en muurdiktes
require('./scene.js');
const SC=globalThis.SCENE,S=SC.build(),FL=SC.FL;
function inside(y,x,z){for(const c of S.colliders){if(!(c.y0<y&&c.y1>y))continue;let ux=c.bx-c.ax,uz=c.bz-c.az;const L=Math.hypot(ux,uz);ux/=L;uz/=L;
 const s=(x-c.ax)*ux+(z-c.az)*uz,q=-(x-c.ax)*uz+(z-c.az)*ux;if(s>=0&&s<=L&&Math.abs(q)<=c.r)return true;}return false;}
function chain(f,h,x0,z0,x1,z1){const y=FL[f]+h,L=Math.hypot(x1-x0,z1-z0),st=0.002;let segs=[],cur=null,start=0;
 for(let t=0;t<=L;t+=st){const x=x0+(x1-x0)*t/L,z=z0+(z1-z0)*t/L,s=inside(y,x,z)?'W':'_';if(s!==cur){if(cur)segs.push([cur,t-start]);cur=s;start=t;}}
 segs.push([cur,L-start]);return segs.map(([k,v])=>(k==='W'?'[muur ':'')+(v*100).toFixed(0)+(k==='W'?']':'')).join(' ');}
const A=process.argv.slice(2).map(Number);
console.log(chain(...A));
