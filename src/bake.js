const SC=require('./scene.js'), MS=require('./mesh.js'), fs=require('fs'), zlib=require('zlib');
const S=SC.build();
const {irradiance,inside,cube,DIRS}=require('./light.js')(S);
const t0=Date.now();
const charts=MS.charts(S), N=MS.SIZE, H=N;
const img=new Float32Array(N*H*3), img2=new Float32Array(N*H*3), ok=new Uint8Array(N*H);
for(const c of charts){
  for(let j=0;j<c.nv;j++)for(let i=0;i<c.nu;i++){
    const iu=Math.min(0.45,0.012/c.lu), iv=Math.min(0.45,0.012/c.lv);
    const p=c.at(iu+(1-2*iu)*i/(c.nu-1), iv+(1-2*iv)*j/(c.nv-1));
    const k=(c.y+j)*N+c.x+i;
    if(inside([p[0]+c.n[0]*0.006,p[1]+c.n[1]*0.006,p[2]+c.n[2]*0.006]))continue;
    const e=irradiance(p,c.n); img.set(e,k*3); img2.set(irradiance(p,c.n,true),k*3); ok[k]=1;
  }
  // verborgen texels vullen vanuit buren
  for(let it=0;it<40;it++){let miss=0;const add=[];
    for(let j=0;j<c.nv;j++)for(let i=0;i<c.nu;i++){const k=(c.y+j)*N+c.x+i;if(ok[k])continue;
      let s=[0,0,0,0,0,0],n=0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(x<0||y<0||x>=c.nu||y>=c.nv)continue;const m=(c.y+y)*N+c.x+x;if(ok[m]){for(let q=0;q<3;q++){s[q]+=img[m*3+q];s[q+3]+=img2[m*3+q];}n++;}}
      if(n)add.push([k,s.map(v=>v/n)]);else miss++;}
    for(const [k,v] of add){img.set(v.slice(0,3),k*3);img2.set(v.slice(3),k*3);ok[k]=1;}
    if(!miss&&!add.length)break;}
}
console.log('lightmap',charts.length,'vlakken',charts.height,'rijen',(Date.now()-t0)/1000,'s');
const enc=v=>Math.round(255*Math.sqrt(Math.min(1,v/2.2)));
const crc=(()=>{const T=[];for(let n=0;n<256;n++){let c=n;for(let k=0;k<8;k++)c=c&1?0xedb88320^(c>>>1):c>>>1;T[n]=c>>>0;}
  return b=>{let c=0xffffffff;for(const x of b)c=T[(c^x)&255]^(c>>>8);return (c^0xffffffff)>>>0;};})();
const chunk=(t,d)=>{const b=Buffer.concat([Buffer.from(t),d]),o=Buffer.alloc(8+b.length);o.writeUInt32BE(d.length,0);b.copy(o,4);o.writeUInt32BE(crc(b),4+b.length);return o;};
function writePNG(name,img){
const raw=Buffer.alloc((N*3+1)*H);
for(let y=0;y<H;y++){raw[y*(N*3+1)]=1;let prev=[0,0,0];for(let x=0;x<N;x++)for(let c=0;c<3;c++){const v=enc(img[(y*N+x)*3+c]);raw[y*(N*3+1)+1+x*3+c]=(v-prev[c])&255;prev[c]=v;}}
const hdr=Buffer.alloc(13);hdr.writeUInt32BE(N,0);hdr.writeUInt32BE(H,4);hdr[8]=8;hdr[9]=2;
fs.writeFileSync(name,Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',hdr),chunk('IDAT',zlib.deflateSync(raw,{level:9})),chunk('IEND',Buffer.alloc(0))]));
}
writePNG('light.png',img);writePNG('light2.png',img2);
// lichtkubussen voor losse voorwerpen en deuren
const props=S.props.map(o=>o.emit||o.c[0]>20?null:cube(o.c,MS.bounds(o)));
const doors=S.doors.map(d=>{let c,h;if(d.kind==='swing'){const x=d.hinge[0]+Math.cos(d.a0)*d.w/2,z=d.hinge[2]+Math.sin(d.a0)*d.w/2;c=[x,d.hinge[1]+1.2,z];}else c=[(d.a[0]+d.b[0])/2,d.y+1.2,(d.a[1]+d.b[1])/2];
  return DIRS.map(n=>{const p=[c[0]+n[0]*0.2,c[1]+n[1]*0.6,c[2]+n[2]*0.2];return irradiance(p,n).concat(irradiance(p,n,true)).map(v=>Math.round(v*1000)/1000);});});
fs.writeFileSync('probes.json',JSON.stringify({props,doors}));
console.log('klaar',(Date.now()-t0)/1000,'s');
