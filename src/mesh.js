(function(root){
const lin=h=>[1,3,5].map(i=>Math.pow(parseInt(h.substr(i,2),16)/255,2.2));
const STR=22; // pos3 nor3 uv2 lm2 col3 par3 light3 nightlight3
function xf(b){const c=Math.cos(b.yaw||0),s=Math.sin(b.yaw||0),cp=Math.cos(b.pitch||0),sp=Math.sin(b.pitch||0);
  const rot=v=>{const y=v[1]*cp+v[2]*sp, z=-v[1]*sp+v[2]*cp; return [v[0]*c-z*s, y, v[0]*s+z*c];};
  return {rot,pt:v=>{const r=rot(v);return [b.c[0]+r[0],b.c[1]+r[1],b.c[2]+r[2]];}};}
// vlakken van een doos: normaal-as, teken, u-as, v-as
const FACES=[['px',0,1,2,1],['nx',0,-1,2,1],['py',1,1,0,2],['ny',1,-1,0,2],['pz',2,1,0,1],['nz',2,-1,0,1]];
const SIZE=2048;
function charts(S){
  const out=[];
  for(const b of S.boxes){ if(b.occOnly)continue; const t=xf(b);
    for(const [name,na,sg,ua,va] of FACES){
      if(b.skip.includes(name))continue;
      if(name==='ny' && b.c[1]-b.h[1]<-0.2 && b.c[1]+b.h[1]<0.05)continue;
      const lu=2*b.h[ua], lv=2*b.h[va]; if(lu<0.002||lv<0.002)continue;
      const f=b.faces[name]||{};
      const nu=Math.min(220,Math.max(2,Math.ceil(lu/b.texel)+1)), nv=Math.min(220,Math.max(2,Math.ceil(lv/b.texel)+1));
      const loc=(a,bb)=>{const v=[0,0,0];v[na]=sg*b.h[na];v[ua]=a;v[va]=bb;return v;};
      const n=[0,0,0];n[na]=sg;
      out.push({b,f,nu,nv,lu,lv,n:t.rot(n),at:(s,tt,off=0)=>{const v=loc(-b.h[ua]+s*lu,-b.h[va]+tt*lv);v[na]+=sg*off;return t.pt(v);}});
    }
  }
  const order=out.map((_,i)=>i).sort((i,j)=>out[j].nv-out[i].nv||i-j);
  let x=0,y=0,row=0;
  for(const i of order){const c=out[i]; if(x+c.nu+1>SIZE){x=0;y+=row+1;row=0;} c.x=x;c.y=y;x+=c.nu+1;row=Math.max(row,c.nv);}
  out.height=y+row; if(out.height>SIZE) throw new Error('atlas vol '+out.height);
  return out;
}
function pushV(a,p,n,uv,lm,col,par,light){a.push(p[0],p[1],p[2],n[0],n[1],n[2],uv[0],uv[1],lm[0],lm[1],col[0],col[1],col[2],par[0],par[1],par[2],light[0],light[1],light[2],light[3]||0,light[4]||0,light[5]||0);}
function worldUV(p,n){const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);
  if(ay>ax&&ay>az)return [p[0],p[2]]; if(ax>az)return [p[2],-p[1]]; return [p[0],-p[1]];}
function boxMesh(S,pred){
  const a=[];
  for(const c of charts(S)){
    if(pred&&!pred(c.b))continue;
    const b=c.b, mat=c.f.mat??b.mat, col=lin(c.f.col||b.col), par=[mat,b.gloss,0];
    const q=[[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]];
    for(const [s,t] of q){const p=c.at(s,t);
      pushV(a,p,c.n,worldUV(p,c.n),[(c.x+0.5+s*(c.nu-1))/SIZE,(c.y+0.5+t*(c.nv-1))/SIZE],col,par,[0,0,0,0,0,0]);}
  }
  return a;
}
// ---- losse vormen: lijst van [positie, normaal] driehoeken ----
function grid(a,nu,nv,fn){for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const q=[fn(i,j),fn(i+1,j),fn(i+1,j+1),fn(i,j+1)];a.push(q[0],q[1],q[2],q[0],q[2],q[3]);}}
function shape(o){
  const t=[];
  if(o.type==='box'){
    const h=o.h, r=Math.min(o.r??0.02,h[0],h[1],h[2]), seg=r>0.03?3:1;
    const line=hh=>{const l=[];for(let i=0;i<=seg;i++)l.push(-hh+r*(1-Math.cos((1-i/seg)*Math.PI/2)*0)-r+r*(i/seg));return l;};
    const coords=hh=>{const l=[];for(let i=0;i<=seg;i++)l.push(-hh+r*i/seg);for(let i=0;i<=seg;i++)l.push(hh-r+r*i/seg);return l;};
    const X=xf(o);
    for(const [,na,sg,ua,va] of FACES){const U=coords(h[ua]),V=coords(h[va]);
      grid(t,U.length-1,V.length-1,(i,j)=>{const v=[0,0,0];v[na]=sg*h[na];v[ua]=U[i];v[va]=V[j];
        const inner=v.map((x,k)=>Math.max(-(h[k]-r),Math.min(h[k]-r,x)));let d=v.map((x,k)=>x-inner[k]);const len=Math.hypot(...d);
        if(len<1e-9){d=[0,0,0];d[na]=sg;} else d=d.map(x=>x/len);
        const p=inner.map((x,k)=>x+d[k]*r);return [X.pt(p),X.rot(d)];});}
  } else if(o.type==='cyl'){
    const N=o.r>0.1?28:12, hh=o.h/2;
    const map=v=>o.axis==='z'?[v[2]*0+v[0],v[2],v[1]]:o.axis==='x'?[v[1],v[0],v[2]]:v;
    const P=v=>{const m=map(v);return [o.c[0]+m[0],o.c[1]+m[1],o.c[2]+m[2]];};
    for(let i=0;i<N;i++){const a=i/N*2*Math.PI,b=(i+1)/N*2*Math.PI;
      const A=[Math.cos(a),0,Math.sin(a)],B=[Math.cos(b),0,Math.sin(b)];
      const v=(d,y)=>[P([d[0]*o.r,y,d[2]*o.r]),map(d)];
      t.push(v(A,-hh),v(B,-hh),v(B,hh),v(A,-hh),v(B,hh),v(A,hh));
      for(const s of [-1,1]){const n=map([0,s,0]);t.push([P([0,s*hh,0]),n],[P([A[0]*o.r,s*hh,A[2]*o.r]),n],[P([B[0]*o.r,s*hh,B[2]*o.r]),n]);}}
  } else if(o.type==='sph'){
    const N=o.bumpy?14:10;
    grid(t,N*2,N,(i,j)=>{const a=i/N*Math.PI,b=j/N*Math.PI-Math.PI/2;
      const d=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];
      const k=o.bumpy?1+o.bumpy*(Math.sin(d[0]*9+o.c[2])*Math.sin(d[1]*11)*Math.sin(d[2]*8+o.c[0])*2):1;
      return [[o.c[0]+d[0]*o.r*k,o.c[1]+d[1]*o.r*k,o.c[2]+d[2]*o.r*k],d];});
  }
  return t;
}
// lichtkubus (6 richtingen) -> kleur voor een normaal
function cubeLight(cube,n){const out=[0,0,0,0,0,0];for(let k=0;k<3;k++){const w=n[k]*n[k],i=k*2+(n[k]<0?1:0);for(let c=0;c<cube[i].length;c++)out[c]+=w*cube[i][c];}return out;}
function addShape(a,o,cube){
  const col=lin(o.col), par=[o.mat??11,o.gloss||0,o.emit||0];
  for(const [p,n] of shape(o)) pushV(a,p,n,worldUV(p,n),[-1,-1],col,par,cube?cubeLight(cube,n):[0.8,0.8,0.8,0.12,0.11,0.1]);
}
function bounds(o){ if(o.type==='box'){const c=Math.abs(Math.cos(o.yaw||0)),s=Math.abs(Math.sin(o.yaw||0));
    const hy=o.pitch?Math.abs(o.h[2]*Math.sin(o.pitch))+o.h[1]:o.h[1]; return [c*o.h[0]+s*o.h[2],hy,s*o.h[0]+c*o.h[2]];}
  if(o.type==='cyl')return [o.r,o.axis==='z'?o.r:o.h/2,o.r]; return [o.r,o.r,o.r]; }
root.MESH={charts,boxMesh,addShape,bounds,xf,SIZE,STR};
if(typeof module!=='undefined')module.exports=root.MESH;
})(typeof window!=='undefined'?window:globalThis);
