(function(){
const $=id=>document.getElementById(id), SC=window.SCENE, MS=window.MESH, FL=SC.FL;
const cv=$('c'), gl=cv.getContext('webgl2',{antialias:true,powerPreference:'high-performance'});
if(!gl){$('start').innerHTML='<div class="card"><h1>3D werkt niet</h1><p>Deze browser ondersteunt geen WebGL 2. Probeer Chrome of Edge op de computer.</p></div>';return;}
const S=SC.build();
// ---------- texturen (zelf getekend) ----------
const TS=512, SCALE=[2,2.4,1.2,1.2,0.84,1.2,0.5,1,1.12,1.2,1.2,1,2,2.4];
function tex(i){
  const c=document.createElement('canvas');c.width=c.height=TS;const x=c.getContext('2d');
  let seed=11+i*97;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
  const fill=v=>{x.fillStyle=`rgb(${v|0},${v|0},${v|0})`;};
  fill(245);x.fillRect(0,0,TS,TS);
  const noise=(amp,size,n)=>{for(let k=0;k<n;k++){x.fillStyle=R()<0.5?`rgba(0,0,0,${R()*amp})`:`rgba(255,255,255,${R()*amp})`;x.fillRect(R()*TS,R()*TS,size,size);}};
  const m=TS/SCALE[i];
  const tiles=(w,h,grout,gc,base,vary,off)=>{fill(gc);x.fillRect(0,0,TS,TS);const W=w*m,H=h*m,G=Math.max(1,grout*m);
    for(let r=0;r*H<TS;r++){const o=off?(r%2)*W*off:0;for(let k=-1;k*W+o<TS;k++){fill(base+(R()-0.5)*vary);x.fillRect(k*W+o+G/2,r*H+G/2,W-G,H-G);}}};
  const grain=(y0,h,len,a)=>{for(let k=0;k<len;k++){x.strokeStyle=`rgba(60,35,10,${R()*a})`;x.lineWidth=0.6+R()*1.6;const y=y0+R()*h,x0=R()*TS,l=40+R()*220;
    x.beginPath();x.moveTo(x0,y);x.bezierCurveTo(x0+l*.3,y+(R()-.5)*5,x0+l*.6,y+(R()-.5)*5,x0+l,y+(R()-.5)*3);x.stroke();
    x.beginPath();x.moveTo(x0-TS,y);x.lineTo(x0-TS+l,y);x.stroke();}};
  const boards=(h,gap,base,vary,joints)=>{const H=h*m;for(let r=0;r*H<TS-1;r++){let p=R()*TS;
      const parts=joints===true?2:(joints||1);for(let q=0;q<parts;q++){fill(base+(R()-0.5)*vary);const a=p+q*TS/parts,w=TS/parts+1;x.fillRect(a%TS,r*H,w,H);x.fillRect((a%TS)-TS,r*H,w,H);}
      grain(r*H+2,H-4,34,0.2);
      x.fillStyle=`rgba(30,18,5,${gap})`;x.fillRect(0,r*H,TS,1.6);
      if(joints)for(let q=0;q<parts;q++)x.fillRect((p+q*TS/parts)%TS,r*H,1.6,H);}};
  if(i===0){noise(0.025,3,5000);}
  if(i===1){boards(0.2,0.32,232,20,1);}
  if(i===2){tiles(0.6,0.3,0.004,190,248,5,0);}
  if(i===3){tiles(0.6,0.6,0.005,150,235,14,0);noise(0.07,3,7000);}
  if(i===4){tiles(0.21,0.0646,0.011,200,226,34,0.5);noise(0.09,3,9000);}
  if(i===5){tiles(0.6,0.6,0.008,150,230,24,0);noise(0.1,3,10000);}
  if(i===6){noise(0.12,2,26000);}
  if(i===7){boards(0.25,0.08,232,22,false);grain(0,TS,160,0.22);}
  if(i===8){boards(0.14,0.8,225,45,false);for(let y=0;y<TS;y+=0.14*m){x.fillStyle='rgba(0,0,0,.55)';x.fillRect(0,y,TS,5);}noise(0.1,3,6000);}
  if(i===9){tiles(0.6,0.15,0.005,200,225,22,0);}
  if(i===10){for(let y=0;y<TS;y+=0.15*m){fill(238);x.fillRect(0,y,TS,0.15*m);x.fillStyle='rgba(0,0,0,.4)';x.fillRect(0,y,TS,4);}grain(0,TS,150,0.12);noise(0.07,3,4000);}
  if(i===11){fill(255);x.fillRect(0,0,TS,TS);}
  if(i===12){fill(215);x.fillRect(0,0,TS,TS);noise(0.35,4,16000);}
  if(i===13){boards(0.2,0.22,236,12,2);noise(0.03,2,3000);}
  return c;
}
const aniso=gl.getExtension('EXT_texture_filter_anisotropic');
const tarr=gl.createTexture();gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tarr);
gl.texStorage3D(gl.TEXTURE_2D_ARRAY,10,gl.SRGB8_ALPHA8,TS,TS,SCALE.length);
for(let i=0;i<SCALE.length;i++)gl.texSubImage3D(gl.TEXTURE_2D_ARRAY,0,0,0,i,TS,TS,1,gl.RGBA,gl.UNSIGNED_BYTE,tex(i));
gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
gl.texParameteri(gl.TEXTURE_2D_ARRAY,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
if(aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,aniso.TEXTURE_MAX_ANISOTROPY_EXT,8);
// ---------- shaders ----------
function prog(v,f){const p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const o=gl.createShader(t);gl.shaderSource(o,'#version 300 es\nprecision highp float;precision highp sampler2DArray;\n'+s);gl.compileShader(o);
    if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));gl.attachShader(p,o);}
  gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));return p;}
const COMMON=`
uniform float night;
vec3 sky0(vec3 d){float h=clamp(d.y,0.0,1.0);vec3 c=mix(vec3(0.74,0.82,0.92),vec3(0.20,0.42,0.80),pow(h,0.55));
 if(d.y>0.01){vec2 p=d.xz/(d.y+0.12)*1.3;float n=0.0,a=0.55;for(int i=0;i<5;i++){vec2 g=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
   vec4 r=fract(sin(vec4(dot(g,vec2(127.1,311.7)),dot(g+vec2(1,0),vec2(127.1,311.7)),dot(g+vec2(0,1),vec2(127.1,311.7)),dot(g+vec2(1,1),vec2(127.1,311.7))))*43758.5453);
   n+=a*mix(mix(r.x,r.y,f.x),mix(r.z,r.w,f.x),f.y);p=p*2.03+vec2(1.7,9.2);a*=0.5;}
   c=mix(c,vec3(0.93,0.94,0.96),smoothstep(0.46,0.78,n)*smoothstep(0.01,0.12,d.y));}
 if(d.y<0.0)c=mix(vec3(0.55,0.6,0.55),vec3(0.22,0.25,0.18),clamp(-d.y*5.0,0.0,1.0));
 return c;}
vec3 sky(vec3 d){vec3 c=sky0(d);if(night<=0.0)return c;
 vec3 n=mix(vec3(0.035,0.045,0.085),vec3(0.006,0.009,0.03),pow(clamp(d.y,0.0,1.0),0.5));
 if(d.y>0.02){vec3 q=floor(d*180.0);float h=fract(sin(dot(q,vec3(12.9898,78.233,37.719)))*43758.5453);n+=vec3(step(0.9965,h)*0.7*smoothstep(0.02,0.2,d.y));}
 if(d.y<0.0)n=mix(vec3(0.02,0.025,0.03),vec3(0.008,0.01,0.01),clamp(-d.y*5.0,0.0,1.0));
 return mix(c,n,night);}
vec3 tone(vec3 c){c*=1.08;c=(c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14);return pow(clamp(c,0.0,1.0),vec3(1.0/2.2));}`;
const main=prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=2)in vec2 uv;layout(location=3)in vec2 lm;layout(location=4)in vec3 col;layout(location=5)in vec3 par;layout(location=6)in vec3 li;layout(location=7)in vec3 li2;
uniform mat4 VP,Mm;out vec3 P,N,C,Q,L,L2;out vec2 U,LM;
void main(){vec4 w=Mm*vec4(p,1.0);P=w.xyz;N=mat3(Mm)*n;C=col;Q=par;L=li;L2=li2;U=uv;LM=lm;gl_Position=VP*w;}`,
`uniform sampler2DArray T;uniform sampler2D LT,LT2;uniform vec3 eye;uniform float scales[14];uniform float lamps,reno;uniform vec3 FLv,CHv;in vec3 P,N,C,Q,L,L2;in vec2 U,LM;out vec4 o;${COMMON}
void main(){int m=int(Q.x+0.5);vec3 nn=normalize(N);
 bool house=P.x>-4.3&&P.x<8.86&&P.z>-0.01&&P.z<6.31&&P.y<8.0;
 float fl=P.y>=FLv.z-0.05?FLv.z:(P.y>=FLv.y-0.05?FLv.y:FLv.x), ch=P.y>=FLv.z-0.05?CHv.z:(P.y>=FLv.y-0.05?CHv.y:CHv.x), hh=P.y-fl;
 vec3 C2=C;
 if(reno>0.5&&house&&nn.y>0.9&&abs(hh)<0.03&&(m==1||m==3||m==7)&&P.x>-4.25){
   bool keep=(fl<0.1&&P.x>1.62&&P.x<2.86&&P.z>1.44&&P.z<2.42)||(fl>1.0&&fl<3.0&&((P.x<2.86&&P.z>3.94)||(P.x>2.84&&P.x<4.92&&P.z>4.93)));
   if(!keep){m=13;C2=vec3(0.60,0.46,0.32);}}
 vec3 t=texture(T,vec3(U/scales[m],float(m))).rgb;
 if(reno>0.5&&house&&m==0&&abs(nn.y)<0.3)t=mix(t,vec3(1.0),0.85);
 vec3 alb=C2*t;
 vec3 dl=L,nl=L2;if(LM.x>=0.0){vec3 e=texture(LT,LM).rgb;dl=e*e*2.2;vec3 e2=texture(LT2,LM).rgb;nl=e2*e2*2.2;}
 vec3 nightL=mix(nl*0.06+vec3(0.008,0.010,0.016),nl,lamps);
 vec3 light=mix(dl,nightL*1.25,night);
 if(house&&abs(nn.y)<0.3&&hh>-0.05&&hh<ch+0.05){light*=1.0-0.17*(1.0-smoothstep(0.0,0.42,hh))-0.13*(1.0-smoothstep(0.0,0.38,ch-hh));}
 vec3 n=nn,v=normalize(eye-P);
 float f=pow(1.0-clamp(dot(n,v),0.0,1.0),4.0);
 vec3 c=alb*light;
 float g=Q.y;if(g>0.0){vec3 r=reflect(-v,n);float lum=dot(light,vec3(0.33));
   vec3 env=mix(vec3(0.35,0.33,0.30),vec3(0.9,0.93,0.97),smoothstep(-0.3,0.7,r.y))*lum;
   if(g>0.95)c=env*0.75+alb*0.12; else c=mix(c,env,g*(0.04+0.5*f))+vec3(pow(max(dot(r,normalize(vec3(0.3,0.9,0.2))),0.0),40.0))*g*0.12*lum;}
 c=mix(c,C*mix(1.6,2.6*lamps,night),Q.z);
 vec3 d=P-eye;float fog=smoothstep(30.0,160.0,length(d));
 o=vec4(mix(tone(c),tone(mix(vec3(0.55,0.64,0.76),vec3(0.02,0.025,0.05),night)),fog),1.0);}`);
const quadV=`const vec2 q[3]=vec2[3](vec2(-1,-1),vec2(3,-1),vec2(-1,3));uniform mat4 IVP;out vec3 D;uniform vec3 eye;
void main(){vec2 p=q[gl_VertexID];vec4 w=IVP*vec4(p,1.0,1.0);D=w.xyz/w.w-eye;gl_Position=vec4(p,0.9999,1.0);}`;
const skyP=prog(quadV,`in vec3 D;out vec4 o;${COMMON} void main(){o=vec4(tone(sky(normalize(D))*0.95),1.0);}`);
const waterP=prog(`uniform mat4 VP;out vec3 P;void main(){vec2 q=vec2((gl_VertexID==1||gl_VertexID==2||gl_VertexID==4)?1.0:0.0,(gl_VertexID==2||gl_VertexID==4||gl_VertexID==5)?1.0:0.0);
P=vec3(mix(8.2,34.0,q.x),-0.95,mix(-130.0,140.0,q.y));gl_Position=VP*vec4(P,1.0);}`,
`in vec3 P;uniform vec3 eye;uniform float time;out vec4 o;${COMMON}
void main(){vec3 v=normalize(P-eye);vec2 p=P.xz;float a=sin(p.x*3.1+time*1.3+sin(p.y*1.7))+0.6*sin(p.y*5.3-time*1.9+p.x)+0.4*sin((p.x+p.y)*9.0+time*2.3);
float b=cos(p.y*2.7+time*1.1+sin(p.x*2.1))+0.6*cos(p.x*6.1+time*1.7-p.y)+0.4*cos((p.x-p.y)*8.0-time*2.0);
float k=0.018/(1.0+length(P-eye)*0.05);vec3 n=normalize(vec3(a*k,1.0,b*k));vec3 r=reflect(v,n);r.y=abs(r.y);
vec3 refl=sky(r)*0.8;refl=mix(vec3(0.07,0.11,0.045),refl,smoothstep(0.03,0.22,r.y));
float f=0.07+0.7*pow(1.0-clamp(-dot(v,n),0.0,1.0),4.0);o=vec4(tone(mix(mix(vec3(0.13,0.125,0.055),vec3(0.01,0.012,0.015),night),refl*vec3(0.72,0.75,0.58),f)),1.0);}`);
const glassP=prog(`layout(location=0)in vec3 p;layout(location=1)in vec3 n;layout(location=4)in vec3 col;uniform mat4 VP,Mm;out vec3 P,N;out float F;void main(){vec4 w=Mm*vec4(p,1.0);P=w.xyz;N=mat3(Mm)*n;F=step(col.r,0.99)+step(col.r,0.9);gl_Position=VP*w;}`,
`in vec3 P,N;in float F;uniform vec3 eye;out vec4 o;${COMMON}
void main(){vec3 v=normalize(P-eye),n=normalize(N);if(dot(n,v)>0.0)n=-n;float f=0.04+0.96*pow(1.0-clamp(-dot(v,n),0.0,1.0),5.0);
vec3 c=tone(sky(reflect(v,n))*0.8);vec3 fc=(F>1.5?vec3(0.66,0.68,0.69):vec3(0.80,0.84,0.83))*(1.0-0.85*night);float fa=F>1.5?0.84:0.62;o=vec4(mix(c,fc,min(F,1.0)),mix(clamp(0.07+f*0.7,0.0,0.85),fa,min(F,1.0)));}`);
// ---------- buffers ----------
const STR=MS.STR;
function mesh(arr){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(arr),gl.STATIC_DRAW);
  let off=0;[3,3,2,2,3,3,3,3].forEach((n,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,STR*4,off*4);off+=n;});
  return {vao,buf:b,n:arr.length/STR};}
const PR=window.PROBES;
const stat=MS.boxMesh(S,b=>!b.grp), oldA=MS.boxMesh(S,b=>b.grp==='oud'), newA=[];
S.props.forEach((o,i)=>MS.addShape(o.grp==='oud'?oldA:o.grp==='nieuw'?newA:stat,o,PR.props[i]));
const world=mesh(stat), kOld=mesh(oldA), kNew=mesh(newA);
const MODE={night:0,nightT:0,lamps:1,reno:0};
// ---------- meubels uit de indeling ----------
const LIGHTS=window.makeLight(S), allCol=S.colliders.slice();let baseColliders=allCol.filter(c=>c.grp!=='nieuw'),furnCol=[];const FURN=window.FURN, LKEY='fl43-3d-indeling-4';
let furn=null, blob=null;
const free=m=>{if(m){gl.deleteVertexArray(m.vao);gl.deleteBuffer(m.buf);}};
function setLayout(items){
  const f=FURN.build(items,baseColliders), a=[], sh=[];
  for(const o of f.props) MS.addShape(a,o,LIGHTS.cube(o.c,MS.bounds(o)));
  for(const s of f.shadows){const c=Math.cos(s.yaw),n=Math.sin(s.yaw),ex=s.hx+0.14,ez=s.hz+0.14;
    for(const [u,v] of [[-1,-1],[1,-1],[1,1],[-1,-1],[1,1],[-1,1]]){const x=u*ex,z=v*ez;sh.push(s.x+x*c-z*n,s.y,s.z+x*n+z*c,x,z,s.hx,s.hz);}}
  free(furn);free(blob);furn=mesh(a);
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);const buf=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(sh),gl.STATIC_DRAW);
  [[0,3,0],[1,2,3],[2,2,5]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,28,o*4);});
  blob={vao,buf,n:sh.length/7};
  furnCol=f.colliders;S.colliders=baseColliders.concat(furnCol);
}
function setReno(v){MODE.reno=v?1:0;baseColliders=allCol.filter(c=>!c.grp||c.grp===(v?'nieuw':'oud'));S.colliders=baseColliders.concat(furnCol);}
const shadowP=prog(`layout(location=0)in vec3 p;layout(location=1)in vec2 q;layout(location=2)in vec2 h;uniform mat4 VP;out vec2 Q,H;void main(){Q=q;H=h;gl_Position=VP*vec4(p,1.0);}`,
`in vec2 Q,H;out vec4 o;void main(){vec2 d=abs(Q)-H+0.06;float s=length(max(d,0.0))+min(max(d.x,d.y),0.0);o=vec4(0.0,0.0,0.0,0.34*(1.0-smoothstep(-0.08,0.2,s)));}`);
const I=[1,0,0,0, 0,1,0,0, 0,0,1,0, 0,0,0,1];
// deuren in eigen coordinaten: x langs de deur
const doors=S.doors.map((d,i)=>{
  const a=[],g=[],cube=PR.doors[i];
  const sw=d.kind==='swing';
  const w=sw?d.w:Math.hypot(d.b[0]-d.a[0],d.b[1]-d.a[1]);
  const base=sw?0:0, h=d.h, t=d.t;
  const add=(x0,x1,y0,y1,th,col,o={})=>MS.addShape(a,Object.assign({type:'box',c:[(x0+x1)/2,(y0+y1)/2,0],h:[(x1-x0)/2,(y1-y0)/2,th/2],col,r:0.006,gloss:0.25},o),cube);
  const pane=(x0,x1,y0,y1)=>MS.addShape(g,{type:'box',c:[(x0+x1)/2,(y0+y1)/2,0],h:[(x1-x0)/2,(y1-y0)/2,0.004],col:'#ffffff',r:0},cube);
  if(d.glass===1){const f=0.09;add(0,f,0,h,t,d.col);add(w-f,w,0,h,t,d.col);add(f,w-f,h-f,h,t,d.col);add(f,w-f,0,f*1.6,t,d.col);pane(f,w-f,f*1.6,h-f);}
  else if(d.glass===2){const f=0.13;add(0,f,0,h,t,d.col);add(w-f,w,0,h,t,d.col);add(f,w-f,h-f,h,t,d.col);add(f,w-f,0,0.8,t,d.col);add(w/2-0.025,w/2+0.025,0.8,h-f,t,d.col);pane(f,w-f,0.8,h-f);add(f,w-f,1.4,1.43,t,d.col);}
  else add(0,w,0.008,h,t,d.col);
  if(sw){for(const y of [0.25,h/2+0.1,h-0.25])MS.addShape(a,{type:'box',c:[0.004,y,0],h:[0.008,0.05,t/2+0.004],col:'#c4c6c8',r:0.004,gloss:0.7},cube);
    for(const s of [-1,1])MS.addShape(a,{type:'box',c:[w-0.045,0.88,s*(t/2+0.003)],h:[0.018,0.028,0.003],col:'#b9bcc0',r:0.004,gloss:0.8},cube);
    for(const s of [-1,1]){MS.addShape(a,{type:'box',c:[w-0.1,1.03,s*(t/2+0.045)],h:[0.065,0.011,0.011],col:'#b9bcc0',r:0.01,gloss:0.8},cube);
      MS.addShape(a,{type:'box',c:[w-0.045,1.03,s*(t/2+0.022)],h:[0.012,0.012,0.025],col:'#b9bcc0',r:0.01,gloss:0.8},cube);}}
  else if(!d.glass){add(0.01,0.03,0.02,h-0.01,t+0.012,'#a8abae');add(w-0.03,w-0.01,0.02,h-0.01,t+0.012,'#a8abae');}
  else for(const s of [-1,1]) MS.addShape(a,{type:'box',c:[d.move<0?w-0.12:0.12,1.05,s*0.05],h:[0.012,0.13,0.015],col:'#b9bcc0',r:0.01,gloss:0.8},cube);
  return Object.assign({},d,{w,mesh:mesh(a),gmesh:g.length?mesh(g):null,open:0,target:0});
});
function doorPose(d,t){ // [oorsprong, richting]
  if(d.kind==='swing'){const a=d.a0+d.sweep*t;return {o:[d.hinge[0],d.hinge[1],d.hinge[2]],u:[Math.cos(a),Math.sin(a)]};}
  const dx=(d.b[0]-d.a[0])/d.w,dz=(d.b[1]-d.a[1])/d.w;return {o:[d.a[0]+dx*d.move*t,d.y,d.a[1]+dz*d.move*t],u:[dx,dz]};
}
const doorM=d=>{const {o,u}=doorPose(d,d.open);return [u[0],0,u[1],0, 0,1,0,0, -u[1],0,u[0],0, o[0],o[1],o[2],1];};
const gArr=[];for(const g of S.glass)MS.addShape(gArr,{type:'box',c:g.c,h:g.h,yaw:g.yaw,col:g.frost===2?'#d0d0d0':(g.frost?'#f2f2f2':'#ffffff'),r:0},null);
const glass=mesh(gArr);
// ---------- speler ----------
const RAD=0.2, EYE=1.65;
const SPOTS={
  hal:[0.75,0.85,0,0.12,'Hal'], woon:[4.45,2.9,0,0.55,'Woonkamer'], keuken:[2.4,4.4,0,3.14,'Woonkeuken'], tuin:[-2.0,1.2,0,3.0,'Tuin'],
  eerste:[3.35,4.45,1,-1.571,'1e verdieping'], tweede:[3.9,4.8,2,0.0,'2e verdieping'], terras:[1.7,3.5,2,3.14,'Dakterras']};
const P={x:0,z:0,y:0,yaw:0,pitch:-0.05,vy:0};
function go(k){const s=SPOTS[k];P.x=s[0];P.z=s[1];P.y=FL[s[2]];P.yaw=s[3];P.pitch=-0.08;}
go('hal');
function surfaceAt(x,z,feet){
  let best=-Infinity;
  for(const s of S.surfaces){if(x<s.x0||x>s.x1||z<s.z0||z>s.z1)continue;const h=s.hole;if(h&&x>h.x0&&x<h.x1&&z>h.z0&&z<h.z1)continue;if(s.y<=feet+0.32&&s.y>best)best=s.y;}
  for(const s of S.stairs){if(x<s.x0-0.03||x>s.x1+0.03||z<s.z0||z>s.z1)continue;const y=s.y0+(z-s.z0)/(s.z1-s.z0)*(s.y1-s.y0);if(y<=feet+0.32&&y>best)best=y;}
  return best;
}
function pushSeg(pos,ax,az,bx,bz,r){ // rechthoek rond het segment
  let dx=bx-ax,dz=bz-az;const L=Math.hypot(dx,dz)||1e-6;dx/=L;dz/=L;
  const rx=pos.x-ax,rz=pos.z-az,s=rx*dx+rz*dz,t=-rx*dz+rz*dx;
  const cs=Math.max(0,Math.min(L,s)),ct=Math.max(-r,Math.min(r,t));
  let es=s-cs,et=t-ct;const d=Math.hypot(es,et);
  if(d>=RAD)return false;
  let ns=s,nt=t;
  if(d>1e-6){ns=cs+es/d*RAD;nt=ct+et/d*RAD;}
  else{const o=[[s+RAD,1],[L-s+RAD,2],[r-Math.abs(t)+RAD,3]].sort((a,b)=>a[0]-b[0])[0][1];
    if(o===1)ns=-RAD;else if(o===2)ns=L+RAD;else nt=(t>=0?1:-1)*(r+RAD);}
  pos.x=ax+dx*ns-dz*nt;pos.z=az+dz*ns+dx*nt;return true;
}
const overlaps=(y0,y1,feet)=>y1>feet+0.33&&y0<feet+1.72;
function doorSeg(d,t){const {o,u}=doorPose(d,t);return [o[0],o[2],o[0]+u[0]*d.w,o[2]+u[1]*d.w,o[1]];}
function collide(pos,feet){
  for(let it=0;it<3;it++){let hit=false;
    for(const c of S.colliders) if(overlaps(c.y0,c.y1,feet)) hit=pushSeg(pos,c.ax,c.az,c.bx,c.bz,c.r)||hit;
    for(const d of doors){const [ax,az,bx,bz,y]=doorSeg(d,d.open);if(overlaps(y,y+d.h,feet))hit=pushSeg(pos,ax,az,bx,bz,0.025)||hit;}
    if(!hit)break;}
}
function move(dx,dz){
  const n=Math.max(1,Math.ceil(Math.hypot(dx,dz)/0.05));
  for(let i=0;i<n;i++){
    const q={x:P.x+dx/n,z:P.z+dz/n};collide(q,P.y);
    let h=surfaceAt(q.x,q.z,P.y);
    if(h<P.y-0.45){ // langs een rand glijden
      let ok=false;for(const alt of [{x:q.x,z:P.z},{x:P.x,z:q.z}]){const a=surfaceAt(alt.x,alt.z,P.y);if(a>=P.y-0.45){q.x=alt.x;q.z=alt.z;h=a;ok=true;break;}}
      if(!ok)continue;}
    P.x=q.x;P.z=q.z;P.y=h;
  }
}
// ---------- Max, de maine coon ----------
const CAT=(function(){
  const M4=(a,b)=>{const o=new Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s;}return o;};
  const T=(x,y,z)=>[1,0,0,0, 0,1,0,0, 0,0,1,0, x,y,z,1];
  const RY=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,0,s,0, 0,1,0,0, -s,0,c,0, 0,0,0,1];};   // zelfde draairichting als de deuren
  const RZ=a=>{const c=Math.cos(a),s=Math.sin(a);return [c,s,0,0, -s,c,0,0, 0,0,1,0, 0,0,0,1];};   // + = neus omhoog / poot naar voren
  const G='#7f8183',GD='#55575a',GL='#a9a9a6',CR='#ddd5c6',WH='#e9e5dc',EY='#c3be55';
  const fur=(o)=>Object.assign({mat:SC.M.fabric,gloss:0.05},o);
  // onderdelen in lokale maten (x naar voren, y omhoog, z opzij), elk rond een draaipunt
  const parts={
    body:[fur({type:'box',c:[0,0,0],h:[0.25,0.115,0.112],r:0.105,col:G}),fur({type:'box',c:[0,-0.06,0],h:[0.19,0.06,0.09],r:0.06,col:GL}),
      fur({type:'sph',c:[0.2,-0.02,0],r:0.11,col:CR,bumpy:0.03}),fur({type:'sph',c:[0.12,0.02,0],r:0.1,col:G,bumpy:0.03}),fur({type:'sph',c:[0.25,0.06,0],r:0.095,col:G,bumpy:0.03}),fur({type:'sph',c:[0.27,-0.0,0],r:0.09,col:CR,bumpy:0.03}),
      ...[-1,1].map(s=>fur({type:'sph',c:[-0.19,-0.01,0.055*s],r:0.095,col:G,bumpy:0.03})),
      ...[-0.16,-0.08,0,0.08].map(x=>fur({type:'box',c:[x,0.098,0],h:[0.016,0.012,0.08],r:0.011,col:'#66686a'})),
      ...[-1,1].flatMap(s=>[-0.12,-0.02,0.07].map(x=>fur({type:'box',c:[x,0.03,0.1*s],h:[0.013,0.05,0.008],r:0.007,col:'#66686a'})))],
    head:[fur({type:'sph',c:[0,0,0],r:0.097,col:G,bumpy:0.03}),...[-1,1].map(s=>fur({type:'sph',c:[-0.005,-0.03,0.052*s],r:0.062,col:GL,bumpy:0.03})),
      fur({type:'sph',c:[-0.02,-0.065,0],r:0.065,col:CR,bumpy:0.03}),
      fur({type:'box',c:[0.068,-0.028,0],h:[0.03,0.026,0.036],r:0.025,col:WH}),{type:'sph',c:[0.097,-0.008,0],r:0.011,col:'#b9837f',gloss:0.4},
      ...[-1,1].flatMap(s=>[{type:'sph',c:[0.066,0.018,0.036*s],r:0.017,col:EY,gloss:0.9},{type:'sph',c:[0.08,0.018,0.036*s],r:0.007,col:'#111111',gloss:0.9},
        fur({type:'box',c:[-0.005,0.09,0.05*s],h:[0.012,0.04,0.034],r:0.012,col:G}),fur({type:'box',c:[0.007,0.085,0.05*s],h:[0.004,0.03,0.022],r:0.003,col:CR}),
        {type:'box',c:[-0.005,0.135,0.05*s],h:[0.004,0.012,0.004],r:0.003,col:GD}]),
      ...[-0.01,0.02].map(z=>fur({type:'box',c:[0.06,0.055,z],h:[0.02,0.006,0.004],r:0.003,col:GD})),fur({type:'box',c:[0.05,0.06,-0.02],h:[0.02,0.006,0.004],r:0.003,col:GD})],
    leg:[fur({type:'box',c:[0,-0.12,0],h:[0.04,0.13,0.04],r:0.037,col:G}),fur({type:'sph',c:[0.015,-0.265,0],r:0.042,col:WH,bumpy:0.03}),
      ...[-0.09,-0.16].map(y=>fur({type:'box',c:[0.022,y,0],h:[0.012,0.012,0.03],r:0.01,col:GD}))],
    thigh:[fur({type:'sph',c:[0,-0.02,0],r:0.07,col:G,bumpy:0.03})],
    tail:[0,1].map(k=>fur({type:'sph',c:[-0.04,0,0],r:0.066,col:k?GD:GL,bumpy:0.03}))
  };
  let meshes=null,cubePos=null;
  function build(pos){
    if(meshes)for(const k in meshes)free(meshes[k]);meshes={};cubePos=pos.slice();
    const cube=LIGHTS.cube(pos,[0.4,0.3,0.4]);
    for(const k in parts){if(k==='tail'){for(const j of [0,1]){const a=[];MS.addShape(a,parts.tail[j],cube);meshes['tail'+j]=mesh(a);}continue;}
      const a=[];for(const o of parts[k])MS.addShape(a,o,cube);meshes[k]=mesh(a);}
  }
  // ---- looproutes door het huis (x,z,verdieping) en verbindingen; sommige alleen als een deur open is
  const N={h0:[0.5,0.55,0],h1:[1.6,0.9,0],h2:[3.4,1.05,0],h3:[3.5,0.5,0],w0:[4.35,0.55,0],w1:[5.6,2.6,0],w3:[7.3,1.7,0],w5:[7.6,2.6,0],b1:[9.4,2.6,0],b2:[10.8,1.4,0],
    w4:[4.6,5.0,0],w2:[7.4,5.0,0],k0:[2.4,4.4,0],k1:[0.2,4.4,0],k2:[-2.2,4.0,0],k3:[-3.7,4.4,0],t0:[-2.2,2.5,0],f0:[-0.7,0.55,0],t1:[-6,1.3,0],t2:[-11,1.5,0],
    s1t:[3.4,4.3,1],o1:[4.4,4.35,1],o2:[4.4,2.4,1],o3:[4.4,1.07,1],o4:[3.35,1.07,1],jd:[3.1,1.07,1],j1:[1.8,1.07,1],j2:[1.5,2.3,1],su1:[5.6,1.07,1],su2:[6.5,2.1,1],
    kl1:[5.6,4.4,1],kl2:[6.9,5.1,1],ba1:[2.2,4.4,1],ba2:[1.3,4.7,1],
    s2t:[3.35,4.4,2],p1:[4.3,5.0,2],p3:[5.5,4.45,2],p2:[7.8,5.0,2],sl1:[5.5,3.4,2],sl2:[6.8,2.0,2],tr0:[2.0,5.2,2],tr1:[1.2,3.0,2],tr2:[1.2,0.8,2]};
  const E=[['h0','h1'],['h1','h2'],['h1','h3'],['h2','h3'],['h3','w0','deur woonkamer'],['w0','w1'],['w1','w3'],['w1','w5'],['w3','w5'],['w5','b1','schuifpui'],['b1','b2'],
    ['w1','w4'],['w4','w2'],['w1','w2'],['w4','k0'],['k0','k1'],['k1','k2'],['k2','k3'],['k2','t0','tuindeur'],['h0','f0','voordeur'],['f0','t0'],['t0','t1'],['t1','t2'],
    ['h2','s1t'],['s1t','o1'],['o1','o2'],['o2','o3'],['o3','o4'],['o4','jd'],['jd','j1','slaapkamer Jessie'],['j1','j2'],['o3','su1','slaapkamer Suela'],['su1','su2'],
    ['o1','kl1','kleine slaapkamer'],['kl1','kl2'],['s1t','ba1','badkamer'],['ba1','ba2'],['o4','s2t'],['s2t','p1'],['p1','p3'],['p3','p2'],['p1','p2'],['p3','sl1','slaapkamerdeur'],['sl1','sl2'],
    ['p1','tr0','dakterrasdeur'],['tr0','tr1'],['tr1','tr2']];
  const FAV=['w2','w1','sl2','su2','j2','kl2','k3','b2','tr1','t1','h1','o2','p2','ba2','t2','w3','k0'];   // plekjes waar Max graag ligt
  const doorOpen=name=>doors.some(d=>d.name===name&&d.open>(d.kind==='swing'?0.8:0.75));
  const ok=e=>!e[2]||doorOpen(e[2]);
  function route(from,to){const prev={[from]:null},q=[from];
    while(q.length){const n=q.shift();if(n===to)break;for(const e of E){if(!ok(e))continue;const m=e[0]===n?e[1]:e[1]===n?e[0]:null;if(m&&!(m in prev)){prev[m]=n;q.push(m);}}}
    if(!(to in prev))return null;const r=[];for(let n=to;n!==from;n=prev[n])r.unshift(n);return r;}
  const C={x:N.w1[0],z:N.w1[1],y:0,yaw:0.4,node:'w1',path:[],state:'lie',t:6,phase:0,speed:0,look:0,petted:0,headYaw:0,pose:{sit:0,lie:1}};
  let rnd=7;const R=()=>(rnd=(rnd*16807)%2147483647)/2147483647;
  function plan(){
    for(let i=0;i<8;i++){const goal=R()<0.75?FAV[Math.floor(R()*FAV.length)]:Object.keys(N)[Math.floor(R()*Object.keys(N).length)];
      if(goal===C.node)continue;const r=route(C.node,goal);if(r){C.path=r;C.state='walk';return;}}
    C.state='sit';C.t=4+R()*6;}
  function step(dt){
    if(!meshes||Math.hypot(C.x-cubePos[0],C.z-cubePos[2])>1.2||Math.abs(C.y-cubePos[1])>0.5)build([C.x,C.y+0.3,C.z]);
    const dP=Math.hypot(P.x-C.x,P.z-C.z), near=dP<0.55&&Math.abs(P.y-C.y)<1;
    let tSit=0,tLie=0;
    if(C.petted>0){C.petted-=dt;tSit=1;C.speed=0;const want=Math.atan2(P.z-C.z,P.x-C.x);C.yaw+=Math.atan2(Math.sin(want-C.yaw),Math.cos(want-C.yaw))*Math.min(1,dt*4);}
    else if(C.state==='walk'){
      const nk=C.path[0], n=N[nk], dx=n[0]-C.x, dz=n[1]-C.z, L=Math.hypot(dx,dz);
      const e=E.find(e=>(e[0]===C.node&&e[1]===nk)||(e[1]===C.node&&e[0]===nk));
      if(e&&!ok(e)&&L>0.3){C.state='wait';C.t=3+R()*4;C.path=[];}               // deur ging dicht: even wachten
      else{const want=Math.atan2(dz,dx);let dy=Math.atan2(Math.sin(want-C.yaw),Math.cos(want-C.yaw));C.yaw+=Math.sign(dy)*Math.min(Math.abs(dy),dt*5);
        const target=near?0:(Math.abs(dy)>0.9?0.15:0.62);C.speed+=(target-C.speed)*Math.min(1,dt*4);
        const s=Math.min(L,C.speed*dt);if(L>1e-4){C.x+=dx/L*s;C.z+=dz/L*s;}
        if(L<0.05){C.node=nk;C.path.shift();if(!C.path.length){C.state=R()<0.55?'lie':'sit';C.t=C.state==='lie'?10+R()*20:4+R()*8;}}}}
    else{C.speed+=(0-C.speed)*Math.min(1,dt*5);C.t-=dt;if(C.state==='sit'||C.state==='wait')tSit=1;else tLie=1;
      if(C.state!=='lie'&&dP<2.5&&Math.abs(P.y-C.y)<1){const want=Math.atan2(P.z-C.z,P.x-C.x);C.headYaw+=(Math.max(-0.8,Math.min(0.8,Math.atan2(Math.sin(want-C.yaw),Math.cos(want-C.yaw))))-C.headYaw)*Math.min(1,dt*3);}
      else C.headYaw*=1-Math.min(1,dt*2);
      if(C.t<=0)plan();}
    C.pose.sit+=(tSit-C.pose.sit)*Math.min(1,dt*3);C.pose.lie+=(tLie-C.pose.lie)*Math.min(1,dt*2);
    const fl=N[C.node][2], sy=surfaceAt(C.x,C.z,C.y+0.05);C.y=isFinite(sy)?sy:FL[fl];
    C.phase+=dt*C.speed*11;
  }
  function draw(uMm){
    if(!meshes)return;const sit=C.pose.sit,lie=C.pose.lie,w=Math.min(1,C.speed/0.5)*(1-Math.max(sit,lie)),ph=C.phase,t=performance.now()/1000;
    // stand van het lijf: zitten = achterkant omlaag, liggen = plat op de grond
    const bodyY=0.33-0.075*sit-0.2*lie+0.008*Math.abs(Math.sin(ph))*w, bodyP=0.8*sit, breathe=1+0.012*Math.sin(t*2.2)*lie;
    const root=M4(T(C.x,C.y,C.z),RY(C.yaw));
    const body=M4(root,M4(T(0,bodyY,0),RZ(bodyP)));
    const put=(m,k)=>{gl.uniformMatrix4fv(uMm,false,m);gl.bindVertexArray(meshes[k].vao);gl.drawArrays(gl.TRIANGLES,0,meshes[k].n);};
    put(M4(body,[1,0,0,0,0,breathe,0,0,0,0,1,0,0,0,0,1]),'body');
    const headTurn=C.headYaw+0.15*Math.sin(t*0.6)*lie, headDrop=-0.25*lie+0.05*Math.sin(ph)*w;
    put(M4(body,M4(T(0.32,0.12-0.08*lie,0),M4(RZ(-bodyP+headDrop),RY(headTurn)))),'head');
    // poten: diagonale paren in tegenfase; bij zitten/liggen gevouwen
    for(const [x,s,front] of [[0.17,1,1],[0.17,-1,1],[-0.17,1,0],[-0.17,-1,0]]){
      const swing=0.5*Math.sin(ph+(front?0:Math.PI)+(s>0?0:Math.PI))*w;
      const fold=front?(-bodyP+1.4*lie):(-bodyP+1.45*sit+1.4*lie);
      const hip=M4(body,M4(T(x,-0.03,0.068*s),RZ(swing+fold)));
      if(!front)put(M4(body,T(x,-0.01,0.07*s)),'thigh');
      put(hip,'leg');
    }
    // staart: 7 pluizige bolletjes; omhoog gekruld bij lopen, om het lijf gevouwen bij zitten/liggen
    const rest=Math.min(1,sit+lie), sway=0.35*Math.sin(ph*0.5)*w+0.22*Math.sin(t*1.3)*(1-w)*(1-lie);
    let m=M4(body,M4(T(-0.24,0.05,0),RZ(-0.8*(1-rest)-0.5*sit+0.05*lie)));
    for(let i=0;i<7;i++){if(i)m=M4(m,M4(RZ(-0.1*(1-rest)+0.03*rest),RY(sway*0.3+0.36*rest)));
      put(m,'tail'+(i%2));m=M4(m,T(-0.075,0,0));}
  }
  function pet(){const dP=Math.hypot(P.x-C.x,P.z-C.z);if(dP>2.2||Math.abs(P.y-C.y)>1)return false;
    const fx=Math.cos(P.yaw),fz=Math.sin(P.yaw);if(((C.x-P.x)*fx+(C.z-P.z)*fz)/dP<0.8)return false;C.petted=6;C.path=[];C.state='sit';C.t=6;return true;}
  function headPos(){return [C.x+Math.cos(C.yaw)*0.3,C.y+0.62-0.25*C.pose.lie,C.z+Math.sin(C.yaw)*0.3];}
  return {step,draw,pet,headPos,C};
})();

// ---------- deuren bedienen ----------
function aimed(){
  let best=null,score=1e9;const fx=Math.cos(P.yaw),fz=Math.sin(P.yaw);
  for(const d of doors){const [ax,az,bx,bz,y]=doorSeg(d,d.open);if(Math.abs(y-P.y)>1.2)continue;
    for(const k of [0.15,0.35,0.5,0.65,0.85]){const x=ax+(bx-ax)*k-P.x,z=az+(bz-az)*k-P.z,dist=Math.hypot(x,z);if(dist>2.1)continue;
      const ang=Math.acos(Math.max(-1,Math.min(1,(x*fx+z*fz)/(dist||1))));if(ang>0.7)continue;const s=ang+dist*0.25;if(s<score){score=s;best=d;}}}
  return best;
}
function use(){const d=aimed();if(d){d.target=d.target?0:1;return;}CAT.pet();}
function stepDoors(dt){
  for(const d of doors){if(d.open===d.target)continue;
    const speed=d.kind==='swing'?1.5:1.1;const nx=d.target>d.open?Math.min(d.target,d.open+dt*speed):Math.max(d.target,d.open-dt*speed);
    const [ax,az,bx,bz,y]=doorSeg(d,nx);const q={x:P.x,z:P.z};
    if(overlaps(y,y+d.h,P.y)&&pushSeg(q,ax,az,bx,bz,0.025)){ // zachtjes opzij
      collide(q,P.y);const r={x:q.x,z:q.z};if(pushSeg(r,ax,az,bx,bz,0.025)||surfaceAt(q.x,q.z,P.y)<P.y-0.45)continue;P.x=q.x;P.z=q.z;}
    d.open=nx;}
}
// ---------- invoer ----------
const keys={};let active=false,dragging=null;
function look(dx,dy){P.yaw+=dx*0.0024;P.pitch=Math.max(-1.35,Math.min(1.35,P.pitch-dy*0.0024));}
function lock(){try{const r=cv.requestPointerLock&&cv.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
const TOUCH=('ontouchstart' in window)||matchMedia('(pointer:coarse)').matches;if(TOUCH)document.body.classList.add('touch');
function start(){active=true;$('start').hidden=true;cv.focus();if(!TOUCH)lock();}
$('go').onclick=start;
$('help').onclick=()=>{stopTour();active=false;$('start').hidden=false;if(document.pointerLockElement)document.exitPointerLock();};
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>{stopTour();go(b.dataset.go);b.blur();});
function full(){try{const r=document.fullscreenElement?document.exitFullscreen():document.documentElement.requestFullscreen();if(r&&r.catch)r.catch(()=>{});}catch(e){}}
$('full').onclick=e=>{full();e.target.blur();};
$('findcat').onclick=e=>{stopTour();const C=CAT.C;let best=null;for(const [dx,dz] of [[1,0],[-1,0],[0,1],[0,-1],[0.7,0.7],[-0.7,0.7],[0.7,-0.7],[-0.7,-0.7]]){
  const x=C.x+dx*1.6,z=C.z+dz*1.6,y=surfaceAt(x,z,C.y+0.1);if(Math.abs(y-C.y)<0.05){const q={x,z};collide(q,C.y);if(Math.hypot(q.x-x,q.z-z)<0.05){best=[x,z];break;}}}
  if(!best)best=[C.x-1.2,C.z];P.x=best[0];P.z=best[1];P.y=C.y;P.yaw=Math.atan2(C.z-P.z,C.x-P.x);P.pitch=-0.35;e.target.blur();};
$('openall').onclick=e=>{const v=doors.some(d=>!d.target)?1:0;doors.forEach(d=>{if(!/schuifpui|voordeur|tuindeur|dakterras|bergingdeur/.test(d.name))d.target=v;});e.target.blur();};
const K=['KeyW','KeyA','KeyS','KeyD','KeyZ','KeyQ','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','ShiftLeft','ShiftRight'];
addEventListener('keydown',e=>{
  if(!active){if(e.code==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.tagName!=='BUTTON'&&$('layout').hidden)start();return;}
  if(K.includes(e.code)){keys[e.code]=true;e.preventDefault();if(tour&&!/Shift/.test(e.code))stopTour();}
  if(e.code==='KeyT'&&!e.repeat){tour?stopTour():startTour();}
  if(e.code==='KeyN'&&!e.repeat)setNight(!MODE.nightT);
  if(e.code==='KeyL'&&!e.repeat&&MODE.nightT)setLamps(!MODE.lamps);
  if(e.code==='KeyV'&&!e.repeat)toggleReno();
  if(e.code==='Escape')stopTour();
  if((e.code==='KeyE'||e.code==='Space')&&!e.repeat){use();e.preventDefault();}
  if(e.code==='KeyF'&&!e.repeat)full();
  if(e.code==='KeyM'&&!e.repeat)$('map').hidden=!$('map').hidden;
  const n=['Digit1','Digit2','Digit3','Digit4','Digit5','Digit6','Digit7'].indexOf(e.code);if(n>=0){stopTour();go(Object.keys(SPOTS)[n]);}
});
addEventListener('keyup',e=>{keys[e.code]=false;});
addEventListener('blur',()=>{for(const k in keys)keys[k]=false;});
cv.addEventListener('mousedown',e=>{if(!active||Date.now()-lastTouch<800)return;if(document.pointerLockElement===cv){use();return;}dragging={x:e.clientX,y:e.clientY,moved:0};});
addEventListener('mousemove',e=>{if(document.pointerLockElement===cv){look(e.movementX,e.movementY);return;}
  if(dragging){const dx=e.clientX-dragging.x,dy=e.clientY-dragging.y;dragging.moved+=Math.abs(dx)+Math.abs(dy);dragging.x=e.clientX;dragging.y=e.clientY;look(dx*1.5,dy*1.5);}});
addEventListener('mouseup',()=>{if(dragging&&dragging.moved<5){if(tour){dragging=null;return;}use();lock();}else if(dragging&&tour)tour.dragged=true;dragging=null;});
// ---------- aanraken: joystick links, slepen rechts, tikken = deur ----------
const joy={x:0,y:0,id:null,cx:0,cy:0},lookT={id:null,x:0,y:0,t:0,moved:0};let lastTouch=0;
const JR=56;
function setKnob(){$('knob').style.transform=`translate(${joy.x*JR}px,${joy.y*JR}px)`;}
cv.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse')return;e.preventDefault();lastTouch=Date.now();
  if(!TOUCH)document.body.classList.add('touch');
  if(!active)return;
  if(e.clientX<innerWidth*0.45&&joy.id===null){joy.id=e.pointerId;const b=$('joy').getBoundingClientRect();
    // joystick springt naar de duim als die ver van de cirkel begint
    if(Math.hypot(e.clientX-(b.left+b.width/2),e.clientY-(b.top+b.height/2))>b.width){$('joy').style.left=(e.clientX-b.width/2)+'px';$('joy').style.top=(e.clientY-b.height/2)+'px';$('joy').style.bottom='auto';}
    const c=$('joy').getBoundingClientRect();joy.cx=c.left+c.width/2;joy.cy=c.top+c.height/2;joyMove(e);}
  else if(lookT.id===null){lookT.id=e.pointerId;lookT.x=e.clientX;lookT.y=e.clientY;lookT.t=performance.now();lookT.moved=0;}
  try{cv.setPointerCapture(e.pointerId);}catch(_){}});
function joyMove(e){if(tour)stopTour();let dx=(e.clientX-joy.cx)/JR,dy=(e.clientY-joy.cy)/JR;const m=Math.hypot(dx,dy);if(m>1){dx/=m;dy/=m;}joy.x=dx;joy.y=dy;setKnob();}
cv.addEventListener('pointermove',e=>{if(e.pointerType==='mouse')return;e.preventDefault();
  if(e.pointerId===joy.id)joyMove(e);
  else if(e.pointerId===lookT.id){const dx=e.clientX-lookT.x,dy=e.clientY-lookT.y;lookT.moved+=Math.abs(dx)+Math.abs(dy);if(tour&&lookT.moved>12)tour.dragged=true;lookT.x=e.clientX;lookT.y=e.clientY;look(dx*2.2,dy*2.2);}});
function touchEnd(e){if(e.pointerType==='mouse')return;lastTouch=Date.now();
  if(e.pointerId===joy.id){joy.id=null;joy.x=joy.y=0;setKnob();$('joy').style.left='';$('joy').style.top='';$('joy').style.bottom='';}
  if(e.pointerId===lookT.id){if(e.type==='pointerup'&&lookT.moved<12&&performance.now()-lookT.t<600)use();lookT.id=null;}}
cv.addEventListener('pointerup',touchEnd);cv.addEventListener('pointercancel',touchEnd);
$('usebtn').onclick=e=>{use();e.target.blur();};
for(const ev of ['touchstart','touchmove'])cv.addEventListener(ev,e=>e.preventDefault(),{passive:false});
// ---------- indeling plakken ----------
const say=t=>{$('lmsg').textContent=t;};
let layoutCount=0;
function useLayout(items){setLayout(items);layoutCount=items.length;}
try{const t=localStorage.getItem(LKEY);if(t)useLayout(FURN.parse(t));}catch(e){}
if(!furn)useLayout(FURN.defaults());
$('mine').onclick=e=>{active=false;for(const k in keys)keys[k]=false;if(document.pointerLockElement)document.exitPointerLock();$('start').hidden=true;$('layout').hidden=false;say('');e.target.blur();$('code').focus();};
$('mine2').onclick=$('mine').onclick;
$('apply').onclick=()=>{const t=$('code').value;let items;try{items=FURN.parse(t);}catch(e){say('Deze code kan ik niet lezen. Kopieer hem opnieuw op de sleeppagina en plak alles.');return;}
  useLayout(items);let kept=true;try{localStorage.setItem(LKEY,t);}catch(e){kept=false;}
  say(items.length+' meubels geplaatst.'+(kept?' Ze blijven bewaard in deze browser.':' Bewaren lukt niet in deze browser.'));};
$('std').onclick=()=>{try{localStorage.removeItem(LKEY);}catch(e){}useLayout(FURN.defaults());say('Standaardindeling teruggezet.');};
$('close').onclick=()=>{$('layout').hidden=true;$('code').value='';start();};
// ---------- menu, avond, verbouwing ----------
const menu=$('menu');
function setMenu(v){menu.hidden=!v;$('menubtn').setAttribute('aria-expanded',v?'true':'false');}
$('menubtn').onclick=e=>{setMenu(menu.hidden);if(!menu.hidden&&document.pointerLockElement)document.exitPointerLock();e.target.blur();};
menu.addEventListener('click',e=>{if(e.target.tagName==='BUTTON'&&e.target.id!=='mapbtn')setMenu(false);});
$('mapbtn').onclick=e=>{$('map').hidden=!$('map').hidden;e.target.blur();};
function setNight(v){MODE.nightT=v?1:0;$('daybtn').textContent=v?'☀️ Dag':'🌙 Avond';$('daybtn').classList.toggle('on',!!v);$('lampbtn').hidden=!v;}
function setLamps(v){MODE.lamps=v?1:0;$('lampbtn').textContent=v?'💡 Lampen uit':'💡 Lampen aan';}
function toggleReno(){setReno(!MODE.reno);$('renobtn').textContent=MODE.reno?'🏠 Nu':'🔨 Na verbouwing';$('renobtn').classList.toggle('on',!!MODE.reno);
  flash(MODE.reno?'Na verbouwing: PVC-vloer met vloerverwarming, gestucte muren en een voorbeeldkeuken':'Huidige situatie');if(tour)showText();}
$('daybtn').onclick=e=>{setNight(!MODE.nightT);e.target.blur();};
$('lampbtn').onclick=e=>{setLamps(!MODE.lamps);e.target.blur();};
$('renobtn').onclick=e=>{toggleReno();e.target.blur();};
let flashT=null;function flash(t){const h=$('hint');h.textContent=t;h.hidden=false;h.dataset.flash=1;clearTimeout(flashT);flashT=setTimeout(()=>{delete h.dataset.flash;},2600);}
// ---------- rondleiding ----------
// [x, z, verdieping, kijkrichting begin, eind, omlaag kijken, naam, tekst nu, tekst na verbouwing]
const TOUR=[
 [0.6,0.55,0,0.3,0.8,-0.12,'Hal','De entree, met de trap naar boven en het toilet.','Ook in de hal komt de nieuwe PVC-vloer met vloerverwarming.'],
 [4.35,0.55,0,0.65,1.45,-0.12,'Woonkamer','Binnenkomen in de woonkamer: de eikenkast, de bank met salontafels en de tv.','Vloerverwarming met een PVC-vloer en gestucte muren.'],
 [4.4,5.5,0,-0.55,-1.35,-0.15,'Woonkamer – zicht op het water','Via de schuifpui naar het terras aan het water.','Vloerverwarming met een PVC-vloer en gestucte muren.'],
 [3.6,4.3,0,2.75,3.3,-0.15,'Woonkeuken','De woonkeuken met de eettafel en zes stoelen. Dit is de huidige keuken; zet "Na verbouwing" aan voor een voorbeeld van de nieuwe.','Voorbeeld van de nieuwe keuken: greeploze fronten, inductie en een kastenwand met oven. Vorm en kleur zijn nog niet gekozen. De eethoek krijgt dezelfde PVC-vloer.'],
 [-2.0,1.2,0,2.6,3.3,-0.08,'Tuin','De tuin aan de achterkant, met de berging.','Na de verbouwing pakken we ook de tuin aan.'],
 [11.0,1.6,0,2.9,0.6,-0.06,'Terras aan het water','Het terras aan de voorkant, direct aan het water.','Het terras aan de voorkant, direct aan het water.'],
 [2.5,1.07,1,2.0,2.75,-0.25,'Slaapkamer Jessie','Met haar hoogslaper en bureau.','Met haar hoogslaper, bureau en een nieuwe vloer.'],
 [5.4,1.0,1,0.55,1.35,-0.25,'Slaapkamer Suela','Een ruime kamer met een groot raam.','Een ruime kamer met een groot raam en een nieuwe vloer.'],
 [5.4,4.45,1,-0.2,0.6,-0.22,'Kleine slaapkamer','De derde slaapkamer op deze verdieping.','De derde slaapkamer, met een nieuwe vloer.'],
 [2.3,4.4,1,2.6,3.5,-0.2,'Badkamer','Bad, wastafel en de douche.','De badkamer krijgt nieuwe wandpanelen.'],
 [4.25,0.75,2,0.15,0.9,-0.2,'Slaapkamer 2e verdieping','De grote slaapkamer op de bovenste verdieping.','Het toilet in deze kamer gaat eruit; daar komt een wasmeubel.'],
 [1.25,4.6,2,-1.5,-2.2,-0.1,'Dakterras','Het dakterras boven de keuken.','De pui naar het dakterras wordt vervangen.']];
let tour=null,savedDoors=null;
const smooth=t=>t<0?0:t>1?1:t*t*(3-2*t);
function showText(){const s=TOUR[tour.i];$('tstep').textContent=`${tour.i+1} van ${TOUR.length} · ${['Begane grond','1e verdieping','2e verdieping'][s[2]]}`;$('tname').textContent=s[6];$('ttext').textContent=MODE.reno?s[8]:s[7];}
function tourTo(i){if(!tour)return;i=(i+TOUR.length)%TOUR.length;const f=$('fade');f.style.opacity=1;tour.busy=true;
  setTimeout(()=>{if(!tour)return;tour.i=i;tour.t=0;const s=TOUR[i];P.x=s[0];P.z=s[1];P.y=FL[s[2]];P.yaw=s[3];P.pitch=s[5];showText();f.style.opacity=0;tour.busy=false;},380);}
function startTour(){if(tour)return;setMenu(false);active=true;$('start').hidden=true;$('layout').hidden=true;if(document.pointerLockElement)document.exitPointerLock();
  savedDoors=doors.map(d=>d.target);doors.forEach(d=>{if(/deur woonkamer|slaapkamer|badkamer|dakterrasdeur/.test(d.name)){d.target=1;d.open=1;}});
  tour={i:0,t:0,auto:true,busy:false};$('tour').hidden=false;document.body.classList.add('tour-on');$('tourbtn').classList.add('on');$('tourbtn').textContent='■ Stop rondleiding';$('tplay').textContent='⏸ Pauze';tourTo(0);cv.focus();}
function stopTour(){if(!tour)return;tour=null;$('tour').hidden=true;document.body.classList.remove('tour-on');$('tourbtn').classList.remove('on');$('tourbtn').textContent='▶ Rondleiding';
  if(savedDoors)doors.forEach((d,i)=>{d.target=savedDoors[i];});savedDoors=null;$('fade').style.opacity=0;}
const DWELL=8;
function stepTour(dt){if(!tour||tour.busy)return;const s=TOUR[tour.i];tour.t+=dt;
  if(tour.auto||tour.t<DWELL){const k=smooth(Math.min(tour.t,DWELL)/DWELL);if(!tour.dragged){P.yaw=s[3]+(s[4]-s[3])*k;P.pitch=s[5];}}
  if(tour.auto&&tour.t>DWELL+1.2)tourTo(tour.i+1);}
$('gotour').onclick=startTour;
$('tourbtn').onclick=e=>{tour?stopTour():startTour();e.target.blur();};
$('tnext').onclick=e=>{tourTo(tour.i+1);e.target.blur();};
$('tprev').onclick=e=>{tourTo(tour.i-1);e.target.blur();};
$('tstop').onclick=e=>{stopTour();e.target.blur();};
$('tplay').onclick=e=>{tour.auto=!tour.auto;tour.t=Math.min(tour.t,DWELL);e.target.textContent=tour.auto?'⏸ Pauze':'▶ Verder';e.target.blur();};
// ---------- matrices ----------
const mul=(a,b)=>{const r=new Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];r[i*4+j]=s;}return r;};
function inv(m){const a=[];for(let r=0;r<4;r++){a[r]=[0,1,2,3].map(c=>m[c*4+r]).concat([0,1,2,3].map(c=>+(c===r)));}
  for(let c=0;c<4;c++){let p=c;for(let r=c+1;r<4;r++)if(Math.abs(a[r][c])>Math.abs(a[p][c]))p=r;[a[c],a[p]]=[a[p],a[c]];const d=a[c][c];a[c]=a[c].map(v=>v/d);
    for(let r=0;r<4;r++)if(r!==c){const f=a[r][c];a[r]=a[r].map((v,k)=>v-f*a[c][k]);}}
  const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o.push(a[r][4+c]);return o;}
function camera(eye,aspect){
  const cp=Math.cos(P.pitch),f=[cp*Math.cos(P.yaw),Math.sin(P.pitch),cp*Math.sin(P.yaw)];
  let s=[-f[2],0,f[0]];const sl=Math.hypot(...s);s=s.map(v=>v/sl);
  const u=[s[1]*f[2]-s[2]*f[1],s[2]*f[0]-s[0]*f[2],s[0]*f[1]-s[1]*f[0]];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
  const V=[s[0],u[0],-f[0],0, s[1],u[1],-f[1],0, s[2],u[2],-f[2],0, -dot(s,eye),-dot(u,eye),dot(f,eye),1];
  const hfov=(window.__hfov||80)*Math.PI/180; let vfov=2*Math.atan(Math.tan(hfov/2)/aspect); if(!window.__hfov)vfov=Math.max(0.75,Math.min(1.2,vfov));
  const t=1/Math.tan(vfov/2),n=0.05,F=300;
  const Pm=[t/aspect,0,0,0, 0,t,0,0, 0,0,(F+n)/(n-F),-1, 0,0,2*F*n/(n-F),0];
  return mul(Pm,V);
}
// ---------- kaartje en ruimtenamen ----------
const G=SC.G,F1=SC.F1,F2=SC.F2;
const rooms=[
 [[0,0,2.7,2.5,'Hal'],[1.5,2.9,2.9,3.9,'Trapkast'],[3.95,0,8.8,6.3,'Woonkamer'],[-4.2,2.5,3.9,6.3,'Woonkeuken'],[-8.2,3.65,-4.2,6.3,'Berging'],[-14,-0.4,0,6.6,'Tuin'],[8.2,0,12.1,3.95,'Terras aan het water'],[2.7,0,3.9,4.1,'Hal / trap'],[0,0,2.9,3.3,'Hal']],
 [[0,0,2.85,3.95,'Slaapkamer Jessie'],[0,3.95,2.85,6.3,'Badkamer'],[4.9,0,8.2,3.95,'Slaapkamer Suela'],[4.9,3.95,8.8,6.3,'Slaapkamer klein'],[2.85,0,4.85,4.95,'Overloop'],[2.85,4.95,4.9,6.3,'Toilet / douche']],
 [[0,0,2.7,6.3,'Dakterras'],[3.9,0,8.8,4.0,'Slaapkamer'],[2.7,4.0,8.8,6.3,'Overloop'],[2.7,0,3.9,4.0,'Trap']]];
const level=()=>P.y>FL[2]-1.2?2:P.y>FL[1]-1.2?1:0;
const mc=$('map'),mx=mc.getContext('2d');
function drawMap(){
  if(mc.hidden)return;const l=level(),k=14,ox=14.4,oz=0.6;
  mx.clearRect(0,0,mc.width,mc.height);mx.save();mx.scale(k,k);mx.translate(l===0?ox:ox-8,oz);
  mx.lineCap='butt';mx.strokeStyle='#fff';const feet=FL[l];
  for(const c of S.colliders){if(!(c.y1>feet+1.0&&c.y0<feet+1.0))continue;mx.lineWidth=Math.max(0.08,c.r*2);mx.beginPath();mx.moveTo(c.ax,c.az);mx.lineTo(c.bx,c.bz);mx.stroke();}
  mx.strokeStyle='#ffc45e';mx.lineWidth=0.1;for(const d of doors){const [ax,az,bx,bz,y]=doorSeg(d,d.open);if(Math.abs(y-feet)>0.5)continue;mx.beginPath();mx.moveTo(ax,az);mx.lineTo(bx,bz);mx.stroke();}
  mx.translate(P.x,P.z);mx.rotate(P.yaw);mx.fillStyle='#ff4d4d';mx.beginPath();mx.moveTo(0.5,0);mx.lineTo(-0.3,0.3);mx.lineTo(-0.3,-0.3);mx.fill();mx.restore();
}
// ---------- tekenen ----------
const U=(p,n)=>gl.getUniformLocation(p,n);
const u={night:[U(main,'night'),U(skyP,'night'),U(waterP,'night'),U(glassP,'night')],lamps:U(main,'lamps'),reno:U(main,'reno'),VP:U(main,'VP'),Mm:U(main,'Mm'),eye:U(main,'eye'),IVP:U(skyP,'IVP'),seye:U(skyP,'eye'),wVP:U(waterP,'VP'),weye:U(waterP,'eye'),wt:U(waterP,'time'),gVP:U(glassP,'VP'),gM:U(glassP,'Mm'),geye:U(glassP,'eye')};
gl.useProgram(main);gl.uniform1i(U(main,'T'),0);gl.uniform1i(U(main,'LT'),1);gl.uniform1i(U(main,'LT2'),2);gl.uniform3fv(U(main,'FLv'),SC.FL);gl.uniform3fv(U(main,'CHv'),SC.CH);gl.uniform1fv(U(main,'scales[0]'),SCALE);
const lt=gl.createTexture(), lt2=gl.createTexture();
function render(time){
  const dpr=Math.min(devicePixelRatio||1,TOUCH?1.5:2),w=Math.round(cv.clientWidth*dpr),h=Math.round(cv.clientHeight*dpr);
  if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h;}
  gl.viewport(0,0,w,h);gl.enable(gl.DEPTH_TEST);gl.depthMask(true);gl.disable(gl.BLEND);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const eye=[P.x,P.y+(window.__eye||EYE),P.z],VP=camera(eye,w/h);
  const progs=[main,skyP,waterP,glassP];progs.forEach((p,i)=>{gl.useProgram(p);gl.uniform1f(u.night[i],MODE.night);});
  gl.useProgram(main);gl.uniformMatrix4fv(u.VP,false,VP);gl.uniform3fv(u.eye,eye);gl.uniform1f(u.lamps,MODE.lamps);gl.uniform1f(u.reno,MODE.reno);
  gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D_ARRAY,tarr);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,lt);gl.activeTexture(gl.TEXTURE2);gl.bindTexture(gl.TEXTURE_2D,lt2);
  gl.uniformMatrix4fv(u.Mm,false,I);gl.bindVertexArray(world.vao);gl.drawArrays(gl.TRIANGLES,0,world.n);
  {const k=MODE.reno?kNew:kOld;if(k.n){gl.bindVertexArray(k.vao);gl.drawArrays(gl.TRIANGLES,0,k.n);}}
  for(const d of doors){gl.uniformMatrix4fv(u.Mm,false,doorM(d));gl.bindVertexArray(d.mesh.vao);gl.drawArrays(gl.TRIANGLES,0,d.mesh.n);}
  gl.uniformMatrix4fv(u.Mm,false,I);gl.bindVertexArray(furn.vao);gl.drawArrays(gl.TRIANGLES,0,furn.n);
  CAT.draw(u.Mm);gl.uniformMatrix4fv(u.Mm,false,I);window.__VP=VP;
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(-2,-2);
  gl.useProgram(shadowP);gl.uniformMatrix4fv(gl.getUniformLocation(shadowP,'VP'),false,VP);gl.bindVertexArray(blob.vao);gl.drawArrays(gl.TRIANGLES,0,blob.n);
  gl.disable(gl.POLYGON_OFFSET_FILL);gl.disable(gl.BLEND);gl.depthMask(true);
  gl.useProgram(waterP);gl.uniformMatrix4fv(u.wVP,false,VP);gl.uniform3fv(u.weye,eye);gl.uniform1f(u.wt,time/1000);gl.bindVertexArray(null);gl.drawArrays(gl.TRIANGLES,0,6);
  gl.depthFunc(gl.LEQUAL);gl.useProgram(skyP);gl.uniformMatrix4fv(u.IVP,false,inv(VP));gl.uniform3fv(u.seye,eye);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(glassP);gl.uniformMatrix4fv(u.gVP,false,VP);gl.uniform3fv(u.geye,eye);gl.uniformMatrix4fv(u.gM,false,I);gl.bindVertexArray(glass.vao);gl.drawArrays(gl.TRIANGLES,0,glass.n);
  for(const d of doors)if(d.gmesh){gl.uniformMatrix4fv(u.gM,false,doorM(d));gl.bindVertexArray(d.gmesh.vao);gl.drawArrays(gl.TRIANGLES,0,d.gmesh.n);}
  gl.depthMask(true);
}
let last=null,bob=0,roomName='';
function tick(now){
  const dt=last===null?0:Math.min(0.05,(now-last)/1000);last=now;
  if(active){
    const f=(keys.KeyW||keys.KeyZ||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0),s=(keys.KeyD?1:0)-(keys.KeyA||keys.KeyQ?1:0);
    P.yaw+=((keys.ArrowRight?1:0)-(keys.ArrowLeft?1:0))*dt*2.0;
    let F=f,Sd=s,boost=1;if(joy.id!==null&&Math.hypot(joy.x,joy.y)>0.12){F=-joy.y;Sd=joy.x;boost=Math.hypot(F,Sd)>0.9?1.6:1;}
    if(F||Sd){const f=F,s=Sd;const mag=Math.min(1,Math.hypot(f,s));const sp=boost*mag*(keys.ShiftLeft||keys.ShiftRight?3.2:1.7)*dt/Math.hypot(f,s),c=Math.cos(P.yaw),sn=Math.sin(P.yaw);move((c*f-sn*s)*sp,(sn*f+c*s)*sp);}
  }
  stepTour(dt);MODE.night+=(MODE.nightT-MODE.night)*Math.min(1,dt*2.5);if(Math.abs(MODE.nightT-MODE.night)<0.002)MODE.night=MODE.nightT;
  stepDoors(dt);CAT.step(dt);render(now);
  {const hp=CAT.headPos(),V=window.__VP,lb=$('catlabel');let show=false;
   if(V&&Math.hypot(hp[0]-P.x,hp[2]-P.z)<5&&Math.abs(CAT.C.y-P.y)<1.5){const x=V[0]*hp[0]+V[4]*hp[1]+V[8]*hp[2]+V[12],y=V[1]*hp[0]+V[5]*hp[1]+V[9]*hp[2]+V[13],w=V[3]*hp[0]+V[7]*hp[1]+V[11]*hp[2]+V[15];
     if(w>0.1){const sx=(x/w*0.5+0.5)*innerWidth,sy=(0.5-y/w*0.5)*innerHeight;if(sx>0&&sx<innerWidth&&sy>0&&sy<innerHeight){show=true;lb.style.left=sx+'px';lb.style.top=(sy-34)+'px';
       lb.textContent=CAT.C.petted>0?'Max spint… 😺':(CAT.C.state==='lie'?'Max 💤':'Max');}}}
   lb.hidden=!show;}
  const l=level(),r=rooms[l].find(r=>P.x>=r[0]&&P.x<=r[2]&&P.z>=r[1]&&P.z<=r[3]),nm=['Begane grond','1e verdieping','2e verdieping'][l]+(r?' · '+r[4]:'');
  if(nm!==roomName){roomName=nm;$('room').textContent=nm;}
  const d=active&&!tour?aimed():null;if(!$('hint').dataset.flash){$('hint').textContent=d?`${document.body.classList.contains('touch')?'Tik':'E of klik'}: ${d.name} ${d.target?'sluiten':'openen'}`:'';$('hint').hidden=!d;}
  $('usebtn').hidden=!d;if(d)$('usebtn').textContent=d.target?'Sluiten':'Openen';
  drawMap();requestAnimationFrame(tick);
}
let loaded=0;
function loadLM(src,tex){const img=new Image();
 img.onload=()=>{gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,img);
  for(const p of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,p,gl.LINEAR);
  for(const p of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,p,gl.CLAMP_TO_EDGE);
  if(++loaded===2){$('go').disabled=false;$('go').textContent='Zelf rondlopen';$('gotour').disabled=false;requestAnimationFrame(tick);}};
 img.src=src;}
loadLM(window.LIGHT,lt);loadLM(window.LIGHT2,lt2);
window.__game={P,doors,go,use,move,start,surfaceAt,aimed,count:()=>layoutCount,CAT,MODE,setNight,setLamps,toggleReno,startTour,stopTour,tourTo,TOUR,getTour:()=>tour};
})();
