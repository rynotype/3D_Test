// Renderer and street scenery: small WebGL2 engine, no libraries.
const cv=document.getElementById('c');
const gl=cv.getContext('webgl2',{antialias:true,alpha:false});
if(!gl){document.getElementById('mp').textContent='This game needs WebGL 2, which this browser has turned off or does not support.';document.getElementById('go').hidden=true;throw Error('no webgl2')}
const FOG=[.80,.55,.42];
const VS=`#version 300 es
layout(location=0)in vec3 p;layout(location=1)in vec2 u;layout(location=2)in vec4 c;
uniform mat4 M;uniform float mir;out vec2 U;out vec4 C;out float D;out float Y;
void main(){vec3 q=p;q.y*=mir;Y=p.y;gl_Position=M*vec4(q,1);U=u;C=c;D=gl_Position.w;}`;
const FS=`#version 300 es
precision highp float;in vec2 U;in vec4 C;in float D;in float Y;out vec4 o;
uniform sampler2D T;uniform vec3 fog;uniform vec2 fr;uniform float mir,flash,cut;uniform float pal;uniform vec3 k1,k2,k3;
void main(){vec4 t=texture(T,U);if(t.a*C.a<cut)discard;vec3 c=t.rgb;
if(pal>.5){float l=dot(c,vec3(.35,.5,.15));
float w3=smoothstep(.0,.03,c.g-c.r);
float w2=smoothstep(.10,.17,c.r-c.g)*(1.-smoothstep(.0,.05,c.g-c.b));
float w1=smoothstep(.05,.10,c.g-c.b)*(1.-smoothstep(.56,.64,c.r))*smoothstep(.42,.50,1.-c.b/max(c.r,.01));
c=mix(c,k3*l*3.6,w3);c=mix(c,k2*l*3.8,w2*(1.-w3));c=mix(c,k1*l*2.7,w1*(1.-w3)*(1.-w2));}
c*=C.rgb;c=mix(c,vec3(1.,.96,.88),flash);
float f=clamp((D-fr.x)/fr.y,0.,1.);c=mix(c,fog,f*f*.75);
if(mir<0.)c*=.8;
o=vec4(c,t.a*C.a);}`;
function prog(){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,VS],[gl.FRAGMENT_SHADER,FS]]){const h=gl.createShader(t);gl.shaderSource(h,s);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(h));gl.attachShader(p,h)}gl.linkProgram(p);return p}
const P=prog();gl.useProgram(P);const L={};for(const n of['M','mir','fog','fr','flash','cut','pal','k1','k2','k3'])L[n]=gl.getUniformLocation(P,n);
function tex(src,near=true,rep=false){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);gl.generateMipmap(gl.TEXTURE_2D);
 const s=(a,b)=>gl.texParameteri(gl.TEXTURE_2D,a,b);s(gl.TEXTURE_MAG_FILTER,near?gl.NEAREST:gl.LINEAR);s(gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);s(gl.TEXTURE_WRAP_S,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);s(gl.TEXTURE_WRAP_T,rep?gl.REPEAT:gl.CLAMP_TO_EDGE);
 const e=gl.getExtension('EXT_texture_filter_anisotropic');if(e)gl.texParameterf(gl.TEXTURE_2D,e.TEXTURE_MAX_ANISOTROPY_EXT,4);return t}
// Seeded random so the street looks the same every time
let seed=7;const R=()=>(seed=(seed*16807)%2147483647)/2147483647;
function paint(w,h,f){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');f(g,w,h);return c}
const mix=(a,b,t)=>a+(b-a)*t;
const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,v*k|0));return`rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
function speck(g,w,h,n,cols,s=1){for(let i=0;i<n;i++){g.fillStyle=cols[R()*cols.length|0];g.fillRect(R()*w|0,R()*h|0,s,s)}}

class Mesh{constructor(dyn){this.v=[];this.b=gl.createBuffer();this.a=gl.createVertexArray();this.dyn=dyn;this.n=0;gl.bindVertexArray(this.a);gl.bindBuffer(gl.ARRAY_BUFFER,this.b);
 [[0,3,0],[1,2,12],[2,4,20]].forEach(([i,n,o])=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,gl.FLOAT,false,36,o)})}
 quad(a,b,c,d,uv=[0,1,1,1,1,0,0,0],col=[1,1,1,1],top=col){const V=(p,i,k)=>this.v.push(p[0],p[1],p[2],uv[i*2],uv[i*2+1],k[0],k[1],k[2],k[3]);V(a,0,col);V(b,1,col);V(c,2,top);V(a,0,col);V(c,2,top);V(d,3,top)}
 box(x,y,z,w,h,d,c,uv,cosr=1,sinr=0){const X=w/2,Z=d/2,p=(i,j,k)=>[x+i*X*cosr+k*Z*sinr,y+j*h,z-i*X*sinr+k*Z*cosr],s=k=>[c[0]*k,c[1]*k,c[2]*k,1];
 this.quad(p(-1,0,1),p(1,0,1),p(1,1,1),p(-1,1,1),uv,s(.82),s(1));this.quad(p(1,0,-1),p(-1,0,-1),p(-1,1,-1),p(1,1,-1),uv,s(.6));
 this.quad(p(-1,0,-1),p(-1,0,1),p(-1,1,1),p(-1,1,-1),uv,s(.6),s(.75));this.quad(p(1,0,1),p(1,0,-1),p(1,1,-1),p(1,1,1),uv,s(.62),s(.8));this.quad(p(-1,1,1),p(1,1,1),p(1,1,-1),p(-1,1,-1),uv,s(1.18))}
 up(){gl.bindBuffer(gl.ARRAY_BUFFER,this.b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(this.v),this.dyn?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);this.n=this.v.length/9;this.v=[];return this}
 draw(t){if(!this.n)return;gl.bindVertexArray(this.a);gl.bindTexture(gl.TEXTURE_2D,t);gl.drawArrays(gl.TRIANGLES,0,this.n)}}
const statics=[];// [mesh, texture]
const T={};
T.white=tex(paint(4,4,(g)=>{g.fillStyle='#fff';g.fillRect(0,0,4,4)}));
T.glow=tex(paint(64,64,g=>{const r=g.createRadialGradient(32,32,0,32,32,32);r.addColorStop(0,'rgba(255,255,255,1)');r.addColorStop(.35,'rgba(255,255,255,.35)');r.addColorStop(1,'rgba(255,255,255,0)');g.fillStyle=r;g.fillRect(0,0,64,64)}),false);
T.sky=tex(paint(256,256,(g,w,h)=>{const r=g.createLinearGradient(0,0,0,h);r.addColorStop(0,'#1d4a52');r.addColorStop(.42,'#4f8480');r.addColorStop(.68,'#e0a77a');r.addColorStop(.85,'#f6b27c');r.addColorStop(1,'#d9825f');g.fillStyle=r;g.fillRect(0,0,w,h);
 for(let i=0;i<34;i++){const y=60+R()*120|0,x=R()*w|0,l=20+R()*60|0;g.fillStyle=`rgba(255,${190+R()*40|0},160,${.12+R()*.2})`;g.fillRect(x,y,l,2);g.fillRect(x+6,y-2,l*.6,2);g.fillRect(x+10,y+2,l*.5,1)}}));
// Building fronts: 24 px per metre
const PX=24;
function facade(w,h,o){return paint(w*PX,h*PX,(g,W,H)=>{
 const B=o.wall;g.fillStyle=B;g.fillRect(0,0,W,H);
 for(let y=0;y<H;y+=4)for(let x=(y/4%2)*4-4;x<W;x+=8){g.fillStyle=shade(B,.84+R()*.28);g.fillRect(x,y,7,3)}
 const fl=H-3.6*PX;
 for(let y=1.1*PX;y+2.1*PX<fl;y+=3*PX){g.fillStyle=shade(B,.68);g.fillRect(0,y+2.35*PX|0,W,3);
  const n=Math.max(2,Math.round(w/2.1)),st=W/n;for(let i=0;i<n;i++){const x=st*(i+.5)-.5*PX|0,lit=R()<.42;
   g.fillStyle=o.trim;g.fillRect(x-3,y-4,PX+6,1.75*PX+10);g.fillStyle='#142323';g.fillRect(x,y,PX,1.75*PX);
   if(lit){g.fillStyle=R()<.6?'#ffd27d':'#f7a65e';g.fillRect(x+1,y+1,PX-2,1.75*PX-2);g.fillStyle='rgba(120,50,30,.55)';const k=R();if(k<.4)g.fillRect(x+1,y+1,6,1.75*PX-2),g.fillRect(x+PX-7,y+1,6,1.75*PX-2);else if(k<.7)g.fillRect(x+1,y+1,PX-2,14);else{g.fillRect(x+9,y+16,7,26);g.fillRect(x+10,y+10,5,6)}}
   else{g.fillStyle='#3c6664';g.fillRect(x+1,y+1,PX-2,18);g.fillStyle='#7fa39a';for(let k=0;k<8;k++)g.fillRect(x+3+k,y+14-k,3,1)}
   g.fillStyle=o.trim;g.fillRect(x,y+.85*PX|0,PX,2);g.fillRect(x+PX/2-1,y,2,1.75*PX)}}
 // cornice
 g.fillStyle=o.trim;g.fillRect(0,0,W,9);g.fillStyle=shade(o.trim,.7);for(let x=2;x<W;x+=10)g.fillRect(x,9,5,5);
 // shop
 const s=fl|0;g.fillStyle=o.shop;g.fillRect(0,s,W,H-s);g.fillStyle=shade(o.shop,.7);g.fillRect(0,H-14,W,14);g.fillRect(0,s+.95*PX|0,W,3);
 g.fillStyle=shade(o.shop,.55);g.fillRect(4,s+4,W-8,.8*PX);g.font='800 19px "Barlow Condensed","Arial Narrow",sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillStyle=o.signc;g.fillText(o.sign,W/2,s+4+.42*PX,W-20);
 const dx=o.door*W|0,dw=1.15*PX|0,wy=s+1.15*PX|0;
 const win=(x,ww)=>{if(ww<20)return;g.fillStyle='#142323';g.fillRect(x,wy,ww,1.75*PX);if(o.shut){for(let y=0;y<1.9*PX;y+=4){g.fillStyle=y%8?'#7d8580':'#9aa39c';g.fillRect(x,wy+y,ww,4)}g.fillStyle=o.signc;g.font='800 26px "Barlow Condensed",sans-serif';g.save();g.translate(x+ww/2,wy+24);g.rotate(-.12);g.fillText('NO REFUNDS',0,0,ww-10);g.restore();return}
  const r=g.createLinearGradient(0,wy,0,wy+42);r.addColorStop(0,'#ffe0a0');r.addColorStop(1,'#ee9a55');g.fillStyle=r;g.fillRect(x+2,wy+2,ww-4,1.75*PX-4);for(let i=x+6;i<x+ww-8;i+=9){g.fillStyle=['#a33a38','#2f6b66','#7a4a2a','#f4e2c0'][R()*4|0];const hh=6+R()*16|0;g.fillRect(i,wy+1.75*PX-3-hh,6,hh)}g.fillStyle='rgba(255,255,255,.35)';for(let k=0;k<26;k++)g.fillRect(x+6+k,wy+32-k,3,1)};
 win(8,dx-14);win(dx+dw+8,W-dx-dw-16);
 g.fillStyle='#182a29';g.fillRect(dx-3,wy-3,dw+6,H-wy);g.fillStyle=shade(o.shop,1.35);g.fillRect(dx,wy,dw,H-wy-4);g.fillStyle=o.shut?'#46615c':'#ffcf82';g.fillRect(dx+5,wy+5,dw-10,26);g.fillStyle='#f4e2c0';g.fillRect(dx+dw-6,wy+38,3,5);
 speck(g,W,H,W*H/240,['rgba(0,0,0,.16)','rgba(255,220,180,.08)'],2)})}
const BLD=[[-23,8,13,{wall:'#7c4a3a',trim:'#c9a27a',shop:'#3c5a52',sign:'HARDWARE',signc:'#f4e2c0',door:.4}],
[-15,7,10,{wall:'#a65a42',trim:'#e4c79c',shop:'#7d2b31',sign:'LUCKY LAUNDRY',signc:'#ffd98a',door:.62}],
[-8,6,14,{wall:'#b98a52',trim:'#5a4634',shop:'#2c5551',sign:'NOODLE COUNTER',signc:'#ff9a7a',door:.12}],
[.6,8,11,{wall:'#8f3f34',trim:'#d9b98c',shop:'#4a3428',sign:'IRON DOOR GYM',signc:'#ffd27d',door:.42}],
[8.6,6,15,{wall:'#5f7f74',trim:'#e4d3ae',shop:'#8a3a2e',sign:'PAWN & LOAN',signc:'#ffe2a6',door:.68,shut:1}],
[14.6,9,10,{wall:'#a8674a',trim:'#ead0a4',shop:'#35504d',sign:'ALL NIGHT DINER',signc:'#ff8f6e',door:.3}]];
const ZB=-5.6;
for(const[x,w,h,o]of BLD){const m=new Mesh();m.quad([x,0,ZB],[x+w,0,ZB],[x+w,h,ZB],[x,h,ZB],undefined,[.86,.84,.86,1],[1.06,1,.95,1]);statics.push([m.up(),tex(facade(w,h,o))]);}
const S=new Mesh();const col=(r,g,b)=>[r,g,b,1];const U1=[.5,.5,.5,.5,.5,.5,.5,.5];const bx=(x,y,z,w,h,d,c,a=0)=>S.box(x,y,z,w,h,d,c,U1,Math.cos(a),Math.sin(a));
for(const[x,w,h,o]of BLD){const n=parseInt(o.wall.slice(1),16),c=[(n>>16)/255*.6,(n>>8&255)/255*.55,(n&255)/255*.6,1];
 S.quad([x+w,0,ZB],[x+w,0,ZB-9],[x+w,h,ZB-9],[x+w,h,ZB],U1,c);S.quad([x,0,ZB-9],[x,0,ZB],[x,h,ZB],[x,h,ZB-9],U1,c);bx(x+w/2,h-.35,ZB+.12,w+.2,.35,.5,[c[0]*2,c[1]*2,c[2]*1.8]);}
// far skyline
for(let i=0;i<26;i++){const x=-46+i*3.7+R()*2,h=12+R()*14,k=.75+R()*.2;bx(x,0,-24-R()*9,3+R()*3,h,3,[.55*k,.42*k,.42*k])}
// alley back wall, fire escapes
bx(-.7,0,-13.5,3,8,.4,[.42,.27,.23]);
for(const[x,n]of[[-11.6,2],[4.6,2],[18,2]])for(let i=0;i<n;i++){const y=4.6+i*3;bx(x,y,ZB+.5,2.6,.07,1,[.14,.2,.2]);bx(x,y+.8,ZB+1,2.6,.05,.05,[.14,.2,.2]);for(let k=-1;k<=1;k+=.25)bx(x+k*1.28,y,ZB+1,.035,.8,.035,[.14,.2,.2]);if(i)S.quad([x-1,y-3,ZB+.6],[x-.75,y-3,ZB+.6],[x+.9,y,ZB+.6],[x+.65,y,ZB+.6],U1,col(.14,.2,.2))}
// awnings
const awn=(x,w,a,b)=>{const n=Math.round(w/.4);for(let i=0;i<n;i++){const X=x+i*w/n,k=i%2?a:b;S.quad([X,2.35,ZB+1.25],[X+w/n,2.35,ZB+1.25],[X+w/n,2.95,ZB],[X,2.95,ZB],U1,col(...k));S.quad([X,2.12,ZB+1.25],[X+w/n,2.12,ZB+1.25],[X+w/n,2.35,ZB+1.25],[X,2.35,ZB+1.25],U1,col(...k.map(v=>v*.8)))}};
awn(-7.1,4.9,[.78,.2,.22],[.95,.88,.74]);awn(-14.8,4,[.16,.42,.4],[.95,.88,.74]);awn(17.6,5.6,[.75,.42,.18],[.95,.88,.74]);
// kerb face
S.quad([-40,0,-2.9],[40,0,-2.9],[40,.14,-2.9],[-40,.14,-2.9],U1,col(.45,.42,.4),col(.75,.7,.64));
// lamps
const LAMPS=[-12.5,-2.6,7.3,17];
for(const x of LAMPS){bx(x,.14,-3.25,.28,.35,.28,[.13,.22,.21]);bx(x,.14,-3.25,.12,4.4,.12,[.13,.22,.21]);bx(x,4.45,-2.85,.1,.1,.95,[.13,.22,.21]);bx(x,4.28,-2.5,.34,.2,.5,[1.2,1.05,.72])}
// parked car
{const x=3.9,z=-3.55,c=[.2,.45,.46];bx(x,.32,z,4,.55,1.35,c);bx(x-.15,.87,z,2.2,.5,1.2,[.14,.24,.26]);bx(x-.15,1.33,z,2.1,.08,1.2,c);bx(x-.15,.87,z+.61,.09,.5,.03,c);bx(x+1.98,.5,z+.45,.08,.16,.25,[1.3,1.1,.8]);bx(x-1.98,.5,z+.45,.08,.16,.25,[1.1,.2,.15]);bx(x,.3,z+.02,4.15,.14,1.42,[.7,.7,.66]);for(const w of[-1.25,1.25]){bx(x+w,.14,z+.62,.62,.6,.2,[.08,.1,.1]);bx(x+w,.3,z+.75,.24,.24,.06,[.42,.43,.42])}}
// hydrant, bins, dumpster, post box, alley junk
bx(9.6,.14,-3.3,.26,.6,.26,[.8,.2,.16]);bx(9.6,.74,-3.3,.18,.14,.18,[.8,.2,.16]);bx(9.6,.45,-3.3,.46,.14,.14,[.9,.78,.5]);
bx(-1.3,0,-7.2,1.5,1.25,1.1,[.2,.42,.33]);bx(-1.3,1.25,-7.2,1.56,.1,1.16,[.12,.2,.18]);
for(const[x,z]of[[-9.3,-4.9],[13.2,-4.8],[-8.7,-4.7]]){bx(x,.14,z,.5,.85,.5,[.5,.52,.5],.3);bx(x,.99,z,.56,.08,.56,[.36,.38,.36],.3)}
bx(11.6,.14,-3.5,.7,1.15,.55,[.2,.32,.5]);bx(11.6,1.29,-3.5,.6,.15,.5,[.2,.32,.5]);
// end barriers
for(const s of[-1,1])for(let i=0;i<4;i++){const z=-2.1+i*1.9;bx(s*12.7,0,z,.4,.7,1.6,[.8,.74,.66]);bx(s*12.7,.32,z,.42,.16,1.62,[.85,.25,.18])}
// overhead cables
for(let k=0;k<3;k++)for(let i=0;i<24;i++){const a=i/24,b=(i+1)/24,y=t=>7.4+k*.5-Math.sin(t*Math.PI*3%Math.PI)*.8;S.quad([-30+60*a,y(a),-3.2],[-30+60*b,y(b),-3.2],[-30+60*b,y(b)+.03,-3.2],[-30+60*a,y(a)+.03,-3.2],U1,col(.1,.14,.14))}
statics.push([S.up(),T.white]);
// sidewalk
{const m=new Mesh();m.quad([-40,.14,-2.9],[40,.14,-2.9],[40,.14,ZB-9],[-40,.14,ZB-9],[0,0,40,0,40,5.85,0,5.85],[.95,.88,.84,1],[.62,.54,.52,1]);
statics.push([m.up(),tex(paint(64,64,(g,w,h)=>{g.fillStyle='#8c857b';g.fillRect(0,0,w,h);speck(g,w,h,700,['#7d776e','#9a9388','#857e74'],2);g.fillStyle='#5d5851';g.fillRect(0,0,w,2);g.fillRect(0,0,2,h)}),true,true)])}
// road: alpha lets the mirrored street show through as a wet reflection
const road=new Mesh();for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=-40+i*10,z=-2.9+j*10;road.quad([x,0,z+10],[x+10,0,z+10],[x+10,0,z],[x,0,z],undefined,[1,.97,.95,1])}road.up();
T.road=tex(paint(256,256,(g,w,h)=>{g.fillStyle='rgba(62,66,68,.86)';g.fillRect(0,0,w,h);const im=g.getImageData(0,0,w,h),d=im.data;
 const bl=[];for(let i=0;i<9;i++)bl.push([R()*w,R()*h,14+R()*34,6+R()*12]);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4;let n=(R()-.5)*26,p=0;for(const[a,b,rx,ry]of bl)for(const ox of[-w,0,w])for(const oy of[-h,0,h]){const q=((x-a-ox)/rx)**2+((y-b-oy)/ry)**2+Math.sin(x*.35+y*.2)*.12;if(q<1)p=1;else if(q<1.25)p=Math.max(p,.45)}
  if(p==1){d[i]=58;d[i+1]=70;d[i+2]=74;d[i+3]=95}else{d[i]+=n-p*18;d[i+1]+=n-p*18;d[i+2]+=n-p*18;d[i+3]=226-p*40}}
 g.putImageData(im,0,0);g.fillStyle='rgba(20,24,25,.7)';let x=120,y=0;while(y<h){g.fillRect(x|0,y,2,3);x+=(R()-.5)*7;y+=2}
 g.fillStyle='rgba(214,190,120,.8)';g.fillRect(20,196,90,5);g.fillRect(148,196,90,5)}),true,true);
T.crate=tex(paint(32,32,g=>{g.fillStyle='#a8743c';g.fillRect(0,0,32,32);for(let y=0;y<32;y+=8){g.fillStyle='#6b4522';g.fillRect(0,y,32,1);g.fillStyle='#bd8950';g.fillRect(0,y+2,32,1)}g.fillStyle='#7d5128';g.fillRect(0,0,5,32);g.fillRect(27,0,5,32);g.fillRect(0,0,32,5);g.fillRect(0,27,32,5);for(let i=5;i<27;i++)g.fillRect(i-2,i,5,1);g.fillStyle='#e0b26e';for(const p of[2,29])for(const q of[2,29])g.fillRect(p,q,1,1)}));
T.apple=tex(paint(16,16,g=>{const r=(c,...a)=>{g.fillStyle=c;for(const[x,y,w,h]of a)g.fillRect(x,y,w,h)};r('#4a1015',[3,5,10,8],[4,4,8,10],[2,6,12,5]);r('#d8343a',[4,5,8,8],[3,6,10,5]);r('#ff8f7e',[4,6,2,3]);r('#5a3a1e',[7,2,2,3]);r('#5fa04a',[9,2,4,2])}));
// matrices
const persp=(f,a,n,r,sy)=>{const t=1/Math.tan(f/2);return[t/a,0,0,0,0,t,0,0,0,-sy,(r+n)/(n-r),-1,0,0,2*r*n/(n-r),0]};
const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<4;r++)o.push(a[r]*b[c*4]+a[r+4]*b[c*4+1]+a[r+8]*b[c*4+2]+a[r+12]*b[c*4+3]);return o};
const nrm=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const look=(e,t)=>{const z=nrm(e.map((v,i)=>v-t[i])),x=nrm(crs([0,1,0],z)),y=crs(z,x);return{m:[x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,e),-dot(y,e),-dot(z,e),1],right:x}};
