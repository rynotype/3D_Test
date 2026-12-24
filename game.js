// Fight logic, input, sound and drawing. Tune the feel in MOVES.
const $=i=>document.getElementById(i),SP=SPRITES,PPM=178; // sprite pixels per metre
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// t: seconds per frame, hit: frame that connects, r: reach in metres, k: knockback, up: launch speed
const MOVES={
 jab:{t:[.03,.04,.04,.10,.05,.05],hit:3,r:1.4,d:7,k:1.5,next:'cross'},
 cross:{t:[.04,.04,.05,.11,.06,.06],hit:3,r:1.5,d:9,k:1.5,next:'upper'},
 upper:{t:[.05,.05,.04,.07,.11,.07,.05,.05,.05],hit:3,r:1.5,d:16,k:2.4,up:5.6,down:1},
 kick:{t:[.04,.04,.05,.05,.15,.06,.06,.05],hit:4,r:1.55,d:14,k:6,up:2.6,down:1},
 air:{t:[.6],hit:0,r:1.35,d:12,k:4.5,up:2.4,down:1,clip:'kick',frame:4}};
const PAL=[null,[[.42,.52,.62],[.95,.72,.25],[.42,.38,.36]],[[.36,.62,.52],[.85,.82,.74],[.30,.36,.55]],[[.85,.80,.70],[.25,.45,.62],[.45,.30,.26]]];
const NAMES=['You','Grey Coat','Green Coat','Pale Coat'];
const ROUNDS=[[1],[2,1],[3,2,1]];
let F=[],crates=[],items=[],bits=[],fx=[],me,round=0,mode='menu',stop=0,shake=0,combo=0,comboT=0,time=0,foe=null,foeT=0,camx=0,camz=0,zoom=1,waitT=0,muted=false;
const mk=(k,x,z)=>({k,x,y:0,z,vx:0,vy:0,vz:0,face:k?-1:1,st:'idle',t:Math.random(),fr:0,hp:k?46+round*8:100,max:k?46+round*8:100,flash:0,mv:null,did:0,buf:null,think:.8+Math.random(),slot:Math.random()<.5?-1:1,walk:'walk',rot:0,inv:0});
function setup(r){round=r;const hp=me&&r?Math.min(100,me.hp+35):100;F=[];me=mk(0,-2.4,.4);me.hp=hp;F.push(me);ROUNDS[r].forEach((k,i)=>F.push(mk(k,2.6+i*1.7,[.4,-1.3,1.7][i])));
 if(!r)crates=[[-5.2,-1.6],[6.6,1.6],[-8.4,1.5]].map(([x,z],i)=>({x,z,hp:2,s:.8,a:i*.4+.2}));if(!r)items=[];bits=[];foe=F[1];hud();say('Round '+(r+1),1.3)}
let sayT=0;function say(s,t){$('msg').textContent=s;$('msg').style.opacity=1;sayT=t}
// ---------- sound
let ac,nb;function audio(){if(ac)return ac.resume();try{ac=new AudioContext();nb=ac.createBuffer(1,ac.sampleRate*.5,ac.sampleRate);const d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}catch(e){}}
function noise(f,q,len,v,ty='bandpass',f2=f){if(!ac||muted)return;const s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain(),n=ac.currentTime;s.buffer=nb;b.type=ty;b.Q.value=q;b.frequency.setValueAtTime(f,n);b.frequency.exponentialRampToValueAtTime(f2,n+len);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+len);s.connect(b).connect(g).connect(ac.destination);s.start(n);s.stop(n+len)}
function tone(f,f2,len,v,ty='sine'){if(!ac||muted)return;const o=ac.createOscillator(),g=ac.createGain(),n=ac.currentTime;o.type=ty;o.frequency.setValueAtTime(f,n);o.frequency.exponentialRampToValueAtTime(f2,n+len);g.gain.setValueAtTime(v,n);g.gain.exponentialRampToValueAtTime(.001,n+len);o.connect(g).connect(ac.destination);o.start(n);o.stop(n+len)}
const sfx={swing:()=>noise(700,1.2,.14,.25,'bandpass',2200),hit:h=>{noise(h?900:1500,.8,h?.16:.09,.7,'lowpass',200);tone(h?170:220,50,h?.2:.12,.6)},block:()=>{noise(3200,3,.08,.35);tone(420,260,.08,.25,'square')},fall:()=>{noise(400,.7,.25,.6,'lowpass',80);tone(90,38,.25,.6)},crate:()=>{noise(1800,.8,.22,.7,'bandpass',500);noise(500,1,.3,.5,'lowpass',120)},eat:()=>{tone(520,780,.1,.25,'triangle');setTimeout(()=>tone(780,1040,.14,.25,'triangle'),90)},bell:()=>{for(const f of[880,1320,2210])tone(f,f*.995,.9,.13)}};
// ---------- input
const keys={},pr={},stick={x:0,y:0,id:null};
const MAP={KeyA:'l',ArrowLeft:'l',KeyD:'r',ArrowRight:'r',KeyW:'u',ArrowUp:'u',KeyS:'d',ArrowDown:'d',KeyJ:'P',KeyK:'K',KeyL:'B',ShiftLeft:'B',Space:'J'};
addEventListener('keydown',e=>{const k=MAP[e.code];if(k&&mode!='menu'){e.preventDefault();if(!e.repeat){keys[k]=1;pr[k]=1}}if((e.code=='KeyP'||e.code=='Escape')&&!e.repeat)pause()});
addEventListener('keyup',e=>{const k=MAP[e.code];if(k)keys[k]=0});
for(const k of'PKJB'){const b=$('b'+k);b.addEventListener('pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);keys[k]=1;pr[k]=1;b.classList.add('on')});for(const v of['pointerup','pointercancel','lostpointercapture'])b.addEventListener(v,()=>{keys[k]=0;b.classList.remove('on')})}
const sk=$('stick');function mvS(e){const r=$('ring').getBoundingClientRect();let x=(e.clientX-r.left)/r.width*2-1,y=(e.clientY-r.top)/r.height*2-1;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l}stick.x=x;stick.y=y;$('nub').style.transform=`translate(${x*38}px,${y*38}px)`}
function offS(){stick.id=null;stick.x=stick.y=0;$('nub').style.transform=''}
sk.addEventListener('pointerdown',e=>{e.preventDefault();stick.id=e.pointerId;sk.setPointerCapture(e.pointerId);mvS(e)});sk.addEventListener('pointermove',e=>e.pointerId===stick.id&&mvS(e));for(const v of['pointerup','pointercancel'])sk.addEventListener(v,offS);
document.addEventListener('contextmenu',e=>e.preventDefault());document.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
const gpPrev=[];function pad(){let p=null;try{p=[...navigator.getGamepads()].find(Boolean)}catch(e){}if(!p)return[0,0,0];[['J',0],['P',2],['K',3]].forEach(([k,i])=>{const d=p.buttons[i]?.pressed;if(d&&!gpPrev[i])pr[k]=1;gpPrev[i]=d});const s=p.buttons[9]?.pressed;if(s&&!gpPrev[9])mode=='menu'?start():pause();gpPrev[9]=s;
 const h=(p.buttons[15]?.pressed|0)-(p.buttons[14]?.pressed|0),v=(p.buttons[13]?.pressed|0)-(p.buttons[12]?.pressed|0),z=a=>Math.abs(a)>.25?a:0;return[h||z(p.axes[0]),v||z(p.axes[1]),p.buttons[1]?.pressed||p.buttons[5]?.pressed]}
// ---------- fighting
const foes=f=>F.filter(o=>o.st!='dead'&&(f.k?o===me:o.k));
function attack(f,n){f.st='atk';f.mv=n;f.t=0;f.fr=0;f.did=0;f.buf=null;
 const o=foes(f).filter(o=>o.st!='down').sort((a,b)=>Math.hypot(a.x-f.x,a.z-f.z)-Math.hypot(b.x-f.x,b.z-f.z))[0];
 if(o){const dx=o.x-f.x,dz=o.z-f.z;if(Math.abs(dx)<2.3&&Math.abs(dz)<1.1){if(!(f===me&&Math.abs(ix)>.4&&Math.sign(ix)!=Math.sign(dx)))f.face=Math.sign(dx)||f.face;if(!f.k)f.vz=dz*3.2}}
 if(n!='air')f.vx=f.face*(n=='kick'?1:n=='upper'?3.4:n=='cross'?2.4:1.5);sfx.swing()}
function spark(x,y,z,c,n,s=1){fx.push({x,y,z,t:0,l:.16,s:1.1*s,c,k:'glow'});for(let i=0;i<n;i++){const a=Math.random()*7,v=2+Math.random()*4;fx.push({x,y,z,vx:Math.cos(a)*v,vy:Math.sin(a)*v+1,vz:Math.random()*2,t:0,l:.2+Math.random()*.2,s:.05+Math.random()*.05,c,k:'dot'})}}
function strike(f){const m=MOVES[f.mv];let any=false;
 for(const o of foes(f)){if(o.inv>0||o.st=='down'||o.st=='up'||o.st=='dead')continue;const dx=(o.x-f.x)*f.face,dz=Math.abs(o.z-f.z);if(dx<-.25||dx>m.r||dz>.62||Math.abs(o.y-f.y)>1.5)continue;any=true;
  const hx=f.x+f.face*Math.min(dx,m.r)*.8,hy=(f.mv=='kick'||f.mv=='air'?1.05:f.mv=='upper'?1.6:1.4)+f.y*.6;
  if(o.st=='block'&&o.face==-f.face&&f.mv!='upper'){o.vx=f.face*2.4;o.hp=Math.max(1,o.hp-1);stop=.05;spark(hx,hy,o.z+.15,[.75,.92,1],7,.8);sfx.block();if(o===me)foeT=0;hud();continue}
  if(o.k)o.atkT=0;const dmg=f.k?Math.round(m.d*.62):m.d;o.hp-=dmg;o.flash=.12;o.face=-f.face;o.t=0;o.mv=null;const dead=o.hp<=0;
  if(m.down||dead||o.y>.05){o.st='air';o.vy=Math.max(m.up||2.6,2.4);o.vx=f.face*m.k*(dead?1.25:1);o.y=Math.max(o.y,.05)}else{o.st='hurt';o.vx=f.face*m.k}
  stop=m.down||dead?.11:.06;shake=calm?0:(m.down?.16:.07);if(!calm&&navigator.vibrate)try{navigator.vibrate(m.down?35:15)}catch(e){}
  spark(hx,hy,o.z+.15,m.down?[1,.72,.35]:[1,.93,.75],m.down?14:8,m.down?1.5:1);sfx.hit(m.down);
  if(f===me){combo++;comboT=1.5;foe=o;$('combo').textContent=combo>1?combo+' hits':'';$('combo').style.opacity=combo>1?1:0}else{combo=0;comboT=0}hud()}
 for(const c of crates){if(c.hp<=0)continue;const dx=(c.x-f.x)*f.face;if(dx<-.2||dx>m.r+.35||Math.abs(c.z-f.z)>.85)continue;any=true;c.hp-=m.down?2:1;stop=.05;spark(f.x+f.face*.9,.8+f.y*.5,c.z+.5,[1,.8,.5],6);
  if(c.hp<=0){sfx.crate();for(let i=0;i<14;i++)bits.push({x:c.x+(Math.random()-.5)*.6,y:.2+Math.random()*.6,z:c.z+(Math.random()-.5)*.6,vx:f.face*(1+Math.random()*3)+(Math.random()-.5)*2,vy:2+Math.random()*3,vz:(Math.random()-.5)*3,w:.12+Math.random()*.4,h:.05,d:.1,a:Math.random()*6,t:0});items.push({x:c.x,z:c.z,t:0})}else{sfx.hit(0);c.kick=.15}}
 return any}
let ix=0,iz=0;
function player(dt){const g=pad();ix=stick.x+(keys.r|0)-(keys.l|0)+g[0];iz=stick.y+(keys.d|0)-(keys.u|0)+g[1];const l=Math.hypot(ix,iz);if(l>1){ix/=l;iz/=l}if(l<.22)ix=iz=0;const f=me,blk=keys.B||g[2];
 if(f.st=='idle'||f.st=='walk'||f.st=='block'){
  if(pr.J&&f.st!='block'){f.st='jump';f.t=0;f.vy=6.3;f.vx=ix*3.4;f.vz=iz*2.2;f.y=.01}
  else if(pr.P)attack(f,'jab');else if(pr.K)attack(f,'kick');
  else if(blk){if(f.st!='block'){f.st='block';f.t=0}f.vx*=.8;f.vz=0;if(Math.abs(ix)>.5)f.face=Math.sign(ix)}
  else if(ix||iz)walk(f,ix,iz,3.3);else{if(f.st!='idle')f.t=0;f.st='idle'}}
 else if(f.st=='jump'&&(pr.P||pr.K)&&f.y>.2){const vx=f.vx;attack(f,'air');f.vx=vx+f.face*.8}
 else if(f.st=='atk'&&f.mv!='air'){if(pr.P&&MOVES[f.mv].next)f.buf=MOVES[f.mv].next;if(pr.K&&f.mv!='kick')f.buf='kick'}
 for(const k in pr)pr[k]=0}
function walk(f,x,z,s){f.st='walk';f.vx=x*s;f.vz=z*s*.75;if(Math.abs(x)>.15)f.face=Math.sign(x);const side=Math.abs(x)*1.3>=Math.abs(z);const w=side?'walk':z<0?'back':'front';f.walk=f.k&&Math.abs(f.x-me.x)<2.6?'walk':w}
function ai(f,dt){if(!['idle','walk','block'].includes(f.st))return;f.think-=dt;const dx=me.x-f.x,dz=me.z-f.z,ad=Math.abs(dx);if(mode!='play'||me.st=='dead'){f.st='idle';return}
 if(f.st=='block'){if(f.think<0)f.st='idle';return}
 if(me.st=='atk'&&me.fr<2&&ad<1.8&&Math.abs(dz)<.8&&Math.sign(dx)==f.face&&!f.rolled){f.rolled=1;if(Math.random()<.10+round*.07){f.st='block';f.t=0;f.think=.55;f.vx=f.vz=0;return}}
 if(me.st!='atk')f.rolled=0;
 const busy=F.filter(o=>o.k&&o!==f&&(o.st=='atk'||o.go)).length,max=round>1?2:1;
 if(!f.go&&f.think<0&&busy<max&&!['down','up','air'].includes(me.st)){f.go=1;f.goT=2.6}
 if(f.go){f.goT-=dt;if(ad<1.2&&Math.abs(dz)<.4){f.face=Math.sign(dx)||1;f.go=0;f.think=1.1+Math.random()*1.3-round*.2;f.chain=Math.random()<.25+round*.15;attack(f,Math.random()<.72?'jab':'kick');f.slow=1;return}if(f.goT<0){f.go=0;f.think=.6}
  const tx=me.x-Math.sign(dx||1)*.95-f.x,l=Math.hypot(tx,dz)||1;walk(f,tx/l,dz/l,2.3);f.face=Math.sign(dx)||1}
 else{const tx=me.x-Math.sign(dx||1)*2.6-f.x,tz=me.z+f.slot*1.2*(F.indexOf(f)%2?1:-1)-f.z,l=Math.hypot(tx,tz);if(l>.45){walk(f,tx/l,tz/l,1.6);f.face=Math.sign(dx)||1}else{f.st='idle';f.vx=f.vz=0;f.face=Math.sign(dx)||1}}}
function step(f,dt){f.flash=Math.max(0,f.flash-dt);f.inv=Math.max(0,f.inv-dt);f.t+=dt*(f.st=='atk'&&f.slow&&f.fr<MOVES[f.mv].hit?.5:1);const gnd=f.y<=0;
 if(f.st=='idle'||f.st=='block'||f.st=='hurt'||(f.st=='atk'&&f.mv!='air')){const k=Math.exp(-dt*(f.st=='hurt'?6:9));f.vx*=k;f.vz*=k}
 if(f.st=='atk'){const m=MOVES[f.mv];if(f.mv=='air'){if(!f.did&&f.y>.05&&strike(f))f.did=1}else{let a=0,i=0;while(i<m.t.length&&f.t>=a+m.t[i])a+=m.t[i++];f.fr=Math.min(i,m.t.length-1);if(!f.did&&i>=m.hit){f.did=1;strike(f)}
   if(f.k&&f.chain&&f.mv=='jab'&&i>m.hit){f.chain=0;f.buf='cross'}
   if(f.buf&&i>m.hit)attack(f,f.buf);else if(i>=m.t.length){f.st='idle';f.t=0;f.slow=0}}}
 else if(f.st=='hurt'&&f.t>.34){f.st='idle';f.t=0;f.go=0}
 else if(f.st=='down'){f.vx*=Math.exp(-dt*7);f.vz=0;if(f.hp<=0){f.st='dead';f.t=0;if(f===me)lose();else if(!F.some(o=>o.k&&o.hp>0))win()}else if(f.t>.75){f.st='up';f.t=0}}
 else if(f.st=='dead')f.vx*=Math.exp(-dt*7);
 else if(f.st=='up'&&f.t>.42){f.st='idle';f.t=0;f.inv=.5;f.go=0}
 else if(f.st=='land'&&f.t>.12){f.st='idle';f.t=0}
 if(f.y>0||f.vy>0){f.vy-=16*dt;f.y+=f.vy*dt;if(f.y<=0){f.y=0;f.vy=0;if(f.st=='air'){f.st='down';f.t=0;sfx.fall();if(!calm)shake=Math.max(shake,.09);for(let i=0;i<6;i++)fx.push({x:f.x+(Math.random()-.5),y:.1,z:f.z,vx:(Math.random()-.5)*3,vy:.6,vz:0,t:0,l:.4,s:.35,c:[.35,.3,.27],k:'glow'})}else{f.st='land';f.t=0;f.vx*=.3;f.vz=0}}}
 const tr=f.st=='air'?1.5:(f.st=='down'||f.st=='dead')?1.5:f.st=='up'?1.5*Math.max(0,1-f.t/.25):0;f.rot+=(tr-f.rot)*Math.min(1,dt*(f.st=='up'?30:11));
 f.x+=f.vx*dt;f.z+=f.vz*dt;f.x=Math.max(-11.8,Math.min(11.8,f.x));f.z=Math.max(-2.3,Math.min(2.7,f.z))}
function solid(){const up=F.filter(f=>!['down','dead','air'].includes(f.st)&&f.y<.6);for(let i=0;i<up.length;i++)for(let j=i+1;j<up.length;j++){const a=up[i],b=up[j],dx=b.x-a.x,dz=(b.z-a.z)*1.5,d=Math.hypot(dx,dz)||.01;if(d<.62){const p=(.62-d)/2;a.x-=dx/d*p;b.x+=dx/d*p;a.z-=dz/d*p*.6;b.z+=dz/d*p*.6}}
 for(const c of crates)if(c.hp>0)for(const f of F){if(f.y>.8)continue;const dx=f.x-c.x,dz=f.z-c.z,d=Math.hypot(dx,dz)||.01;if(d<.72){f.x=c.x+dx/d*.72;f.z=c.z+dz/d*.72}}}
function hud(){const s=(e,v)=>$(e).style.transform=`scaleX(${Math.max(0,v)})`;s('pb',me.hp/me.max);s('pi',me.hp/me.max);if(foe){s('fb',foe.hp/foe.max);s('fi',foe.hp/foe.max);$('fn').textContent=NAMES[foe.k]}}
function win(){waitT=1.6;mode='won';sfx.bell();say(round<2?'Round won':'Street cleared',1.6)}
function lose(){waitT=1.6;mode='lost';say('Knocked out',1.6)}
function menu(h,p,b){mode='menu';$('mt').textContent=h;$('mp').textContent=p;$('go').textContent=b;$('menu').hidden=false;$('hud').hidden=$('pad').hidden=true;$('combo').style.opacity=0}
let next=0;
function start(){audio();$('menu').hidden=true;$('hud').hidden=false;$('pad').hidden=!touch;for(const k in keys)keys[k]=0;for(const k in pr)pr[k]=0;if(paused){paused=false;mode=resume;return}if(next==0)me=null;setup(next);mode='play';sfx.bell()}
let paused=false,resume='play';function pause(){if(mode=='menu'){if(paused)start();return}paused=true;resume=mode;offS();menu('Paused','Your fight is right where you left it.','Keep fighting')}
let touch=matchMedia('(pointer:coarse)').matches;addEventListener('touchstart',()=>{if(!touch){touch=true;if(mode!='menu')$('pad').hidden=false}},{passive:true});
$('keys').textContent=touch?'Stick to move. Kick in mid-air for a flying kick. Hold block facing your rival.':'WASD or arrows to move, J punch, K kick, Space jump, hold L to block, P to pause. Gamepads work too.';
$('go').onclick=start;$('pause').onclick=pause;$('snd').onclick=()=>{muted=!muted;$('snd').textContent=muted?'Sound off':'Sound on'};
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode!='menu')pause()});
function update(dt){time+=dt;if(sayT>0&&(sayT-=dt)<=0)$('msg').style.opacity=0;if(mode=='menu'){if(!paused)me.t+=dt;return}
 if(comboT>0&&(comboT-=dt)<=0){combo=0;$('combo').style.opacity=0}
 for(const o of fx){o.t+=dt;if(o.vx!=null){o.x+=o.vx*dt;o.y+=o.vy*dt;o.z+=o.vz*dt;if(o.k=='dot')o.vy-=9*dt}}fx=fx.filter(o=>o.t<o.l);shake=Math.max(0,shake-dt*.6);
 if(stop>0){stop-=dt;for(const k of['P','K','J'])if(pr[k]&&me.st=='atk'&&k!='J'){me.buf=k=='P'?MOVES[me.mv].next||me.buf:me.mv!='kick'?'kick':me.buf;pr[k]=0}return}
 if(mode=='play')player(dt);else if(['walk','block'].includes(me.st)){me.st='idle';me.vx=me.vz=0}
 for(const f of F){if(f.k)ai(f,dt);step(f,dt)}solid();
 for(const c of crates)c.kick=Math.max(0,(c.kick||0)-dt);
 for(const b of bits){b.t+=dt;b.vy-=14*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=dt*b.vx*2;if(b.y<.02){b.y=.02;b.vy*=-.3;b.vx*=.6;b.vz*=.6}}bits=bits.filter(b=>b.t<4);
 items=items.filter(i=>{i.t+=dt;if(i.t>.4&&me.hp>0&&Math.hypot(i.x-me.x,i.z-me.z)<.75&&me.hp<100){me.hp=Math.min(100,me.hp+30);sfx.eat();spark(me.x,1,me.z+.1,[.6,1,.5],8);hud();return false}return true});
 if(waitT>0&&(waitT-=dt)<=0){if(mode=='won'){if(round<2){setup(round+1);mode='play';sfx.bell()}else{next=0;menu('Street cleared','That is the whole test: three rounds, one very worn coat. Go again and see if you can do it without touching the crates.','Fight again')}}else{next=0;menu('Knocked out','Hold block while a rival winds up, then answer with three punches.','Try again')}}}
// ---------- drawing
const dyn=new Mesh(true),spr=new Mesh(true),boxes=new Mesh(true),sky=new Mesh();sky.quad([-1,-1,.999],[1,-1,.999],[1,1,.999],[-1,1,.999]);sky.up();
let atlas,cam;
function frameOf(f){const C=SP.clips,cyc=(c,r)=>[c,Math.floor(f.t*r)%C[c].length,0];
 switch(f.st){case'walk':{const r=20;if(f.walk=='walk')return cyc('walk',r);const n=C[f.walk].length,i=Math.floor(f.t*r)%(2*n);return[f.walk,i%n,i>=n]}
 case'jump':return['jump',f.vy>4.5?1:f.vy>2?2:f.vy>-2.5?4:f.vy>-4.5?6:7,0];case'land':return['jump',8,0];
 case'atk':return[MOVES[f.mv].clip||f.mv,MOVES[f.mv].frame??f.fr,0];case'block':return['block',Math.min(4,Math.floor(f.t*24)),0];
 case'hurt':return['hurt',f.t<.24?0:1,0];case'air':case'down':case'dead':return['jump',f.st=='air'?6:2,0];case'up':return['jump',0,0];
 default:{const n=C.idle.length,i=Math.floor(f.t*8)%(2*n-2);return['idle',i<n?i:2*n-2-i,0]}}}
function board(m,x,y,z,l,r,b,t,uv,c,rot=0){const X=cam.right,cs=Math.cos(rot),sn=Math.sin(rot),p=(u,v)=>{const a=u*cs-v*sn,h=u*sn+v*cs;return[x+X[0]*a,y+h,z+X[2]*a]};m.quad(p(l,b),p(r,b),p(r,t),p(l,t),uv,c)}
function drawF(f){const[c,i,mir]=frameOf(f),[x,y,w,h,ax,ay]=SP.clips[c][i],side=c!='back'&&c!='front',fl=side?f.face<0:mir;
 let l=-ax/PPM,r=(w-ax)/PPM;const b=(ay-h)/PPM,t=ay/PPM,a=.5;let u0=(x+a)/SP.w,u1=(x+w-a)/SP.w;const v0=(y+a)/SP.h,v1=(y+h-a)/SP.h;if(fl){[l,r]=[-r,-l];[u0,u1]=[u1,u0]}
 const lying=Math.min(1,Math.abs(f.rot)/1.5),lamp=Math.max(...LAMPS.map(L=>Math.exp(-((f.x-L)**2+(f.z+2.5)**2)/5)))*.22;
 const jig=f.st=='hurt'&&stop>0&&!calm?Math.sin(time*90)*.03:0,al=f.inv>0&&Math.sin(time*40)>0?.55:1;
 board(spr,f.x+jig,f.y+lying*.28,f.z,l,r,b,t,[u0,v1,u1,v1,u1,v0,u0,v0],[1.02+lamp,.96+lamp*.8,.92+lamp*.4,al],f.rot*f.face);spr.up();
 gl.uniform1f(L.flash,f.flash>0?.75:0);const p=PAL[f.k];gl.uniform1f(L.pal,p?1:0);if(p){gl.uniform3fv(L.k1,p[0]);gl.uniform3fv(L.k2,p[1]);gl.uniform3fv(L.k3,p[2])}gl.uniform1f(L.cut,.4);spr.draw(atlas);gl.uniform1f(L.flash,0);gl.uniform1f(L.pal,0);gl.uniform1f(L.cut,.02)}
function render(){const d=Math.min(devicePixelRatio||1,2),W=cv.clientWidth*d|0,H=cv.clientHeight*d|0;if(cv.width!=W||cv.height!=H){cv.width=W;cv.height=H}gl.viewport(0,0,W,H);
 const a=W/H,port=a<1,al=F.filter(f=>f.k&&f.st!='dead'&&Math.abs(f.x-me.x)<6),ends=[me.x,...al.map(f=>f.x)],mid=(Math.min(...ends)+Math.max(...ends))/2,spread=Math.max(...ends)-Math.min(...ends);
 const lim=port?1.1:2.2,want=mode=='menu'&&!paused?me.x+(port?0:-1.9):me.x+Math.max(-lim,Math.min(lim,(mid-me.x)*.8)),k=render.init?.08:1;render.init=1;camx+=(Math.max(-9,Math.min(9,want))-camx)*k;camz+=(me.z*.35-camz)*k;
 const half=Math.max(port?2:3.6,Math.min(port?2.7:4.6,spread*.5+1.4));zoom+=((mode=='menu'&&!paused?(port?1.35:2.9):half)-zoom)*k;
 const fov=.66,D=Math.max(6.2,zoom/(Math.tan(fov/2)*a)),sx=shake?(Math.sin(time*97)*shake):0,sy2=shake?(Math.cos(time*83)*shake):0,sway=calm?0:Math.sin(time*.35)*.25;
 const eye=[camx+sway+sx-(camx-me.x)*.5,1.75+D*.085+sy2,camz+D],tg=[camx+sx*.5,1.25+sy2*.5,camz-.6];cam=look(eye,tg);
 const M=mul(persp(fov,a,.3,90,port?(mode=='menu'&&!paused?.42:touch?.16:.05):touch?.06:-.02),cam.m),I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];
 gl.clearColor(...FOG,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.enable(gl.DEPTH_TEST);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
 gl.uniform3fv(L.fog,FOG);gl.uniform1f(L.flash,0);gl.uniform1f(L.pal,0);gl.uniform1f(L.cut,.02);gl.uniform2f(L.fr,1e4,1);gl.uniform1f(L.mir,1);
 gl.uniformMatrix4fv(L.M,false,I);gl.depthMask(false);sky.draw(T.sky);gl.depthMask(true);
 gl.uniformMatrix4fv(L.M,false,M);gl.uniform2f(L.fr,D+4,30);
 for(const c of crates)if(c.hp>0){const j=c.kick?Math.sin(time*70)*.04:0;boxes.box(c.x+j,0,c.z,c.s,c.s,c.s,[1,1,1],undefined,Math.cos(c.a),Math.sin(c.a))}for(const b of bits)boxes.box(b.x,b.y,b.z,b.w,b.h,b.d,[1,.95,.9],undefined,Math.cos(b.a),Math.sin(b.a));boxes.up();
 const order=[...F].sort((p,q)=>p.z-q.z);
 const world=()=>{for(const[m,t]of statics)m.draw(t);boxes.draw(T.crate)};
 gl.uniform1f(L.mir,-1);world();for(const f of order)drawF(f);gl.uniform1f(L.mir,1);
 road.draw(T.road);world();
 // light pools and contact shadows
 gl.depthMask(false);const flat=(x,z,rx,rz,c,y=.015)=>dyn.quad([x-rx,y,z+rz],[x+rx,y,z+rz],[x+rx,y,z-rz],[x-rx,y,z-rz],undefined,c);
 for(const f of F){const s=1/(1+f.y*.6),ly=f.rot>.8;flat(f.x-(ly?f.face*.7:0),f.z+.03,(ly?1.25:.95)*s,.36*s,[0,0,0,1.1*s])}for(const c of crates)if(c.hp>0)flat(c.x,c.z,.95,.75,[0,0,0,1]);dyn.up();dyn.draw(T.glow);
 for(const f of order){gl.depthMask(true);drawF(f)}
 for(const i of items){const b=.35+Math.abs(Math.sin(time*3))*.08+Math.max(0,.4-i.t);board(dyn,i.x,b,i.z,-.24,.24,-.24,.24,undefined,[1.1,1.1,1.1,1])}dyn.up();gl.uniform1f(L.cut,.4);dyn.draw(T.apple);gl.uniform1f(L.cut,.004);gl.depthMask(false);
 gl.blendFunc(gl.SRC_ALPHA,gl.ONE);gl.uniform2f(L.fr,1e4,1);
 for(const x of LAMPS){board(dyn,x,4.32,-2.3,-1.5,1.5,-1.5,1.5,undefined,[1,.75,.42,.75]);flat(x,-1.7,2.6,1.7,[1,.7,.4,.28]);board(dyn,x,-4.3,-2.3,-1.2,1.2,-2.4,2.4,undefined,[1,.7,.4,.0])}
 for(const[x,w]of[[-4.5,5],[4.4,7],[20,7]])flat(x,-3.6,w*.6,1.8,[1,.6,.3,.22],.16);
 for(const o of fx){const q=1-o.t/o.l,s=o.k=='dot'?o.s:o.s*(1.3-q*.5);board(dyn,o.x,o.y,o.z,-s,s,-s,s,undefined,[...o.c,o.k=='dot'?q*3:q])}
 for(const i of items)board(dyn,i.x,.4,i.z,-.6,.6,-.6,.6,undefined,[.9,.8,.4,.35]);
 dyn.up();dyn.draw(T.glow);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(true)}
let last=0;function loop(t){const dt=Math.min(.034,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop)}
me=mk(0,-2.4,.4);F=[me];crates=[{x:-5.2,z:-1.6,hp:2,s:.8,a:.2},{x:6.6,z:1.6,hp:2,s:.8,a:.6}];
const im=new Image();im.onload=()=>{atlas=tex(im,false);if(!window.HOLD)requestAnimationFrame(loop)};im.src=SP.src;
