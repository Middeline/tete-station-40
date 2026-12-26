// Motor común: render, controles táctiles, sonido, partículas y ayudas.
import * as T from 'three';
export const rnd=(a=1,b)=>b===undefined?Math.random()*a:a+Math.random()*(b-a);
export const pick=a=>a[Math.random()*a.length|0];
export const clamp=(x,a,b)=>x<a?a:x>b?b:x;
export const lerp=(a,b,t)=>a+(b-a)*t;
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const sstep=(a,b,x)=>{x=clamp((x-a)/(b-a),0,1);return x*x*(3-2*x)};
export const angDiff=(a,b)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return d};
export const $=s=>document.querySelector(s);
// generador con semilla: los mapas salen siempre iguales
export function seeded(s){return(a=1,b)=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;const r=((t^t>>>14)>>>0)/4294967296;return b===undefined?r*a:a+r*(b-a)}}

/* ---------- Render ---------- */
export const renderer=new T.WebGLRenderer({canvas:$('#gl'),antialias:true,powerPreference:'high-performance'});
renderer.toneMapping=T.ACESFilmicToneMapping;
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const maxPR=Math.min(devicePixelRatio||1,2);
export const quality={pr:Math.min(maxPR,1.75)};
export const view={w:1,h:1};
export function resize(cam){
  view.w=innerWidth;view.h=innerHeight;renderer.setPixelRatio(quality.pr);renderer.setSize(view.w,view.h,false);
  if(cam){cam.aspect=view.w/view.h;cam.updateProjectionMatrix()}
}
// En vertical se abre el ángulo para que quepa lo mismo a lo ancho
export function fov(cam,base){const a=view.w/view.h;const v=a>=1.5?base:2*Math.atan(Math.tan(base*Math.PI/360)*Math.min(1.5/a,1.75))*180/Math.PI;
  if(Math.abs(cam.fov-v)>.05||Math.abs(cam.aspect-a)>.001){cam.fov=v;cam.aspect=a;cam.updateProjectionMatrix()}}
// Si el móvil va justo, baja la resolución sola
let acc=0,n=0,lastF=0,from=0,capped=0;
export function adapt(dt){acc+=dt;n++;if(acc>1.5){const f=n/acc;acc=n=0;
  // si bajar no ayuda es que la pantalla va limitada (ahorro de batería): se recupera la nitidez
  if(from&&!capped&&f<lastF*1.08&&f>27){capped=1;quality.pr=from;from=0;resize();return}
  if(f<(capped?26:42)&&quality.pr>.8){if(!from)from=quality.pr;lastF=f;quality.pr=Math.max(.8,quality.pr*.8);resize()}
  else{from=0;if(f>57&&quality.pr<Math.min(maxPR,1.75)&&(quality.up=(quality.up||0)+1)>6){quality.up=0;quality.pr=Math.min(maxPR,1.75,quality.pr*1.1);resize()}}}}

/* ---------- Controles ---------- */
export const input={x:0,y:0,rx:0,ry:0,lx:0,ly:0,rdown:false,b:{},p:{},keys:{},cfg:{}};
const touch=$('#touch'),btns=$('#btns');
let sticks={},look=null,taps=[];
function mkStick(side){const e=document.createElement('div');e.className='stick '+side;e.innerHTML='<i></i>';touch.append(e);return e}
export function setInput(cfg){ // {stick, rstick, look, buttons:[{id,t,c}]}
  input.cfg=cfg||{};touch.querySelectorAll('.stick').forEach(e=>e.remove());btns.innerHTML='';sticks={};look=null;
  Object.assign(input,{x:0,y:0,rx:0,ry:0,lx:0,ly:0,rdown:false,b:{},p:{}});
  touch.style.display=btns.style.display=cfg?'':'none';if(!cfg)return;
  if(cfg.stick)sticks.L={el:mkStick('l'),id:null};
  if(cfg.rstick)sticks.R={el:mkStick('r'),id:null};
  for(const b of cfg.buttons||[]){const e=document.createElement('button');e.className='gb '+(b.c||'');e.innerHTML=b.t;e.dataset.id=b.id;btns.append(e);
    let lk=null;
    e.addEventListener('pointerdown',v=>{v.preventDefault();try{e.setPointerCapture(v.pointerId)}catch{}input.b[b.id]=true;input.p[b.id]=true;e.classList.add('on');lk=[v.clientX,v.clientY]});
    e.addEventListener('pointermove',v=>{if(lk&&input.cfg.look){input.lx+=v.clientX-lk[0];input.ly+=v.clientY-lk[1];lk=[v.clientX,v.clientY]}});
    const up=()=>{input.b[b.id]=false;e.classList.remove('on');lk=null};
    e.addEventListener('pointerup',up);e.addEventListener('pointercancel',up);e.addEventListener('lostpointercapture',up)}
}
export const btn=id=>btns.querySelector(`[data-id="${id}"]`);
const R=52;
touch.addEventListener('pointerdown',e=>{e.preventDefault();const left=e.clientX<innerWidth*.45;taps.push([e.clientX,e.clientY]);
  const s=left?sticks.L:sticks.R;
  if(s&&s.id===null){s.id=e.pointerId;s.cx=clamp(e.clientX,R+6,innerWidth-R-6);s.cy=clamp(e.clientY,R+6,innerHeight-R-6);s.el.style.cssText=`left:${s.cx}px;top:${s.cy}px;right:auto;bottom:auto`;s.el.classList.add('on');mv(s,e)}
  else if(input.cfg.look&&!look)look={id:e.pointerId,x:e.clientX,y:e.clientY};
  try{touch.setPointerCapture(e.pointerId)}catch{}});
function mv(s,e){let dx=e.clientX-s.cx,dy=e.clientY-s.cy;const l=Math.hypot(dx,dy);if(l>R){dx*=R/l;dy*=R/l}
  s.el.firstChild.style.transform=`translate(${dx}px,${dy}px)`;s===sticks.L?(input.tx=dx/R,input.ty=dy/R):(input.rx=dx/R,input.ry=dy/R,input.rdown=true)}
touch.addEventListener('pointermove',e=>{for(const k in sticks)if(sticks[k].id===e.pointerId)mv(sticks[k],e);
  if(look&&look.id===e.pointerId){input.lx+=e.clientX-look.x;input.ly+=e.clientY-look.y;look.x=e.clientX;look.y=e.clientY}});
const rel=e=>{for(const k in sticks){const s=sticks[k];if(s.id===e.pointerId){s.id=null;s.el.classList.remove('on');s.el.style.cssText='';s.el.firstChild.style.transform='';k==='L'?(input.tx=input.ty=0):(input.rx=input.ry=0,input.rdown=false)}}
  if(look&&look.id===e.pointerId)look=null};
touch.addEventListener('pointerup',rel);touch.addEventListener('pointercancel',rel);
const KB={' ':'a',Enter:'a',e:'b',E:'b',Shift:'c',q:'d',Q:'d',f:'a',F:'a',c:'d',C:'d'};
addEventListener('keydown',e=>{if(e.repeat)return;input.keys[e.key.toLowerCase()]=1;const k=KB[e.key];if(k&&input.cfg.stick){input.b[k]=true;input.p[k]=true;e.preventDefault()}});
addEventListener('keyup',e=>{delete input.keys[e.key.toLowerCase()];const k=KB[e.key];if(k)input.b[k]=false});
addEventListener('blur',()=>{input.keys={};input.b={}});
document.addEventListener('contextmenu',e=>e.preventDefault());
document.addEventListener('touchmove',e=>{if(!e.target.closest('.scrolls'))e.preventDefault()},{passive:false});
export function pollInput(){const k=input.keys;const kx=(k.arrowright||k.d?1:0)-(k.arrowleft||k.a?1:0),ky=(k.arrowdown||k.s?1:0)-(k.arrowup||k.w?1:0);
  input.x=clamp((input.tx||0)+kx,-1,1);input.y=clamp((input.ty||0)+ky,-1,1)}
export function endInput(){input.lx=input.ly=0;input.p={};taps.length=0}
export const pressed=id=>!!input.p[id];
export const getTaps=()=>taps;

/* ---------- Sonido (todo sintetizado) ---------- */
let ac,master,mus,noiseBuf;export let muted=false;
export const audio={
  unlock(){if(!ac){const C=window.AudioContext||window.webkitAudioContext;if(!C)return;ac=new C();master=ac.createDynamicsCompressor();const g=ac.createGain();g.gain.value=muted?0:.8;audio.g=g;g.connect(master);master.connect(ac.destination);
      mus=ac.createGain();mus.gain.value=.3;mus.connect(g);
      noiseBuf=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
    if(ac.state!=='running')ac.resume().catch(()=>{})},
  mute(m){muted=m;if(audio.g)audio.g.gain.value=m?0:.8},
  pause(p){if(ac)p?ac.suspend():ac.resume()},
  tone(f,d=.15,{type='square',v=.15,to,at=0,out}={}){if(!ac)return;const t=ac.currentTime+at,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f,t);if(to)o.frequency.exponentialRampToValueAtTime(to,t+d);
    g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.006);g.gain.exponentialRampToValueAtTime(.0008,t+d);o.connect(g);g.connect(out||audio.g);o.start(t);o.stop(t+d+.02)},
  noise(d=.3,{v=.4,f=1200,to=200,q=.7,type='lowpass',at=0,out}={}){if(!ac)return;const t=ac.currentTime+at,s=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noiseBuf;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,t);b.frequency.exponentialRampToValueAtTime(Math.max(to,20),t+d);
    g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.0008,t+d);s.connect(b);b.connect(g);g.connect(out||audio.g);s.start(t,Math.random());s.stop(t+d+.02)},
  sfx(n,v=1){const a=audio;switch(n){
    case'shot':a.noise(.16,{v:.5*v,f:5200,to:500});a.tone(190,.1,{type:'triangle',v:.4*v,to:50});break;
    case'sniper':a.noise(.5,{v:.7*v,f:6000,to:180});a.tone(130,.25,{type:'triangle',v:.6*v,to:35});break;
    case'cannon':a.noise(.35,{v:.6*v,f:1800,to:90});a.tone(120,.28,{type:'sine',v:.7*v,to:34});break;
    case'boom':a.noise(.9,{v:.8*v,f:1400,to:50});a.tone(90,.6,{type:'sine',v:.8*v,to:25});break;
    case'coin':a.tone(988,.08,{v:.12*v});a.tone(1319,.28,{v:.12*v,at:.07});break;
    case'box':[523,659,784,1047].forEach((f,i)=>a.tone(f,.1,{v:.1*v,at:i*.05}));break;
    case'hit':a.noise(.14,{v:.5*v,f:900,to:120});a.tone(220,.2,{type:'sawtooth',v:.2*v,to:70});break;
    case'crash':a.noise(.4,{v:.7*v,f:2600,to:150});break;
    case'turbo':a.noise(.7,{v:.35*v,f:500,to:4500,type:'bandpass'});a.tone(200,.6,{type:'sawtooth',v:.12*v,to:900});break;
    case'beep':a.tone(440,.22,{v:.16*v});break;case'go':a.tone(880,.6,{v:.18*v});break;
    case'jump':a.tone(300,.18,{type:'sine',v:.2*v,to:700});break;
    case'tick':a.tone(1400,.04,{v:.06*v});break;
    case'marker':a.tone(1800,.05,{type:'triangle',v:.2*v});break;
    case'slap':a.noise(.09,{v:.8*v,f:3500,to:700,type:'bandpass'});break;
    case'trophy':[1319,1568,2093].forEach((f,i)=>a.tone(f,.5,{type:'sine',v:.12*v,at:i*.09}));break;
    case'win':[523,659,784,1047,784,1047].forEach((f,i)=>a.tone(f,.25,{v:.13*v,at:i*.12}));break;
    case'lose':[392,370,349,330].forEach((f,i)=>a.tone(f,.35,{type:'sawtooth',v:.1*v,at:i*.25}));break;
    case'siren':a.tone(700,.5,{type:'sine',v:.05*v,to:1100});a.tone(1100,.5,{type:'sine',v:.05*v,to:700,at:.5});break;
    case'bounce':a.tone(700,.06,{type:'triangle',v:.12*v,to:400});break}},
  loop(kind){ // motor / viento / derrape: devuelve {set(freq,vol),stop}
    if(!ac)return{set(){},stop(){}};const g=ac.createGain(),f=ac.createBiquadFilter();g.gain.value=0;f.type='lowpass';f.frequency.value=900;f.connect(g);g.connect(audio.g);let src=[];
    if(kind==='engine'){for(const[m,ty]of[[1,'sawtooth'],[.5,'square'],[1.505,'sawtooth']]){const o=ac.createOscillator();o.type=ty;o.m=m;const og=ac.createGain();og.gain.value=m===1?.5:.3;o.connect(og);og.connect(f);o.start();src.push(o)}}
    else{const s=ac.createBufferSource();s.buffer=noiseBuf;s.loop=true;f.type=kind==='wind'?'lowpass':'bandpass';f.Q.value=kind==='wind'?.6:6;s.connect(f);s.start();src.push(s)}
    const L={set(fr,v,cut){const t=ac.currentTime;fr=Number.isFinite(fr)?fr:80;if(kind==='engine'){src.forEach(o=>o.frequency.setTargetAtTime(fr*o.m,t,.04));f.frequency.setTargetAtTime(cut||fr*7,t,.05)}else f.frequency.setTargetAtTime(fr,t,.05);g.gain.setTargetAtTime(v||0,t,.05)},
      stop(){g.gain.setTargetAtTime(0,ac.currentTime,.05);setTimeout(()=>{src.forEach(o=>{try{o.stop()}catch{}});g.disconnect()},300);loops.delete(L)}};loops.add(L);return L},
  stopLoops(){[...loops].forEach(l=>l.stop())},
  music(name){clearInterval(audio.mt);const S=SONGS[name];if(!S)return;let step=0,next=0;
    audio.mt=setInterval(()=>{if(!ac||ac.state!=='running')return;if(next<ac.currentTime)next=ac.currentTime+.05;while(next<ac.currentTime+.2){playStep(S,step++,next-ac.currentTime);next+=60/S.bpm/4}},60)}
};
const loops=new Set();
const mf=m=>440*2**((m-69)/12);
// ch: acordes (nota raíz, menor?), b/l/k/s/h: patrones de 16 pasos
const SONGS={
  menu:{bpm:92,ch:[[57,1],[53,0],[60,0],[55,0]],b:'x.....x...x.....',l:'0.2.4.7.4.2.4...',k:'x.......x.......',s:'....x.......x...',h:'..x...x...x...x.',lt:'sine',lv:.16,lo:12},
  kart:{bpm:152,ch:[[60,0],[65,0],[67,0],[60,0],[57,1],[65,0],[67,0],[67,0]],b:'x..x..x.x..x..x.',l:'0.4.7.4.9.7.4.2.',k:'x...x...x...x...',s:'....x.......x..x',h:'x.x.x.x.x.x.x.x.',lt:'square',lv:.07,lo:12},
  tanks:{bpm:118,ch:[[50,1],[50,1],[58,0],[57,0]],b:'x.x.x..xx.x.x...',l:'0..0.3.7..5.3.2.',k:'x...x...x...x...',s:'..x.x.xx..x.xxxx',h:'................',lt:'sawtooth',lv:.05,lo:12},
  gta:{bpm:104,ch:[[57,1],[53,0],[60,0],[55,0]],b:'x.xx.xx.x.xx.xx.',l:'7...4...2.4.0...',k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...xx',lt:'sawtooth',lv:.05,lo:12},
  gt:{bpm:124,ch:[[62,1],[55,0],[60,0],[57,1]],b:'x..x..x...x..x..',l:'..4.7...9..7.4..',k:'x...x...x...x...',s:'....x.......x...',h:'..x...x...x...x.',lt:'triangle',lv:.13,lo:12},
  nieve:{bpm:164,ch:[[52,1],[52,1],[48,0],[59,0]],b:'x.x.x.x.x.x.x.x.',l:'0.3.7.3.0.3.8.7.',k:'x...x...x...x...',s:'....x.......x...',h:'x.xxx.xxx.xxx.xx',lt:'square',lv:.05,lo:12},
  cumple:{bpm:112,mel:[[67,.75],[67,.25],[69,1],[67,1],[72,1],[71,2],[67,.75],[67,.25],[69,1],[67,1],[74,1],[72,2],[67,.75],[67,.25],[79,1],[76,1],[72,1],[71,1],[69,2],[77,.75],[77,.25],[76,1],[72,1],[74,1],[72,3]]}
};
{let t=0;const M={};for(const[n,d]of SONGS.cumple.mel){M[t*4]=[n,d];t+=d}SONGS.cumple.M=M;SONGS.cumple.len=t*4}
const maj=[0,2,4,5,7,9,11],min=[0,2,3,5,7,8,10];
function playStep(S,i,at){const o={out:mus,at};
  if(S.mel){const m=S.M[i%S.len];if(m){audio.tone(mf(m[0]),m[1]*60/S.bpm*.95,{...o,type:'triangle',v:.5});audio.tone(mf(m[0]-12),m[1]*60/S.bpm*.9,{...o,type:'sine',v:.3})}return}
  const c=S.ch[(i>>4)%S.ch.length],p=i&15,st=60/S.bpm/4;
  if(S.b[p]==='x')audio.tone(mf(c[0]-24),st*1.7,{...o,type:'sawtooth',v:.28});
  const l=S.l[p];if(l!=='.'&&(i>>6)%4!==3){audio.tone(mf(c[0]+S.lo-12+(S.lt==='sine'?0:0)+ +l),st*2,{...o,type:S.lt,v:S.lv*3})}
  if(p===0){for(const d of c[1]?[0,3,7]:[0,4,7])audio.tone(mf(c[0]-0+d),st*14,{...o,type:'triangle',v:.06})}
  if(S.k[p]==='x')audio.tone(120,.14,{...o,type:'sine',v:.8,to:40});
  if(S.s[p]==='x')audio.noise(.12,{...o,v:.28,f:4000,to:900});
  if(S.h[p]==='x')audio.noise(.035,{...o,v:.12,f:9000,to:7000,type:'highpass'})}

/* ---------- Partículas ---------- */
export class Particles{
  constructor(scene,max=500,add=false){this.n=max;this.i=0;this.d=Array.from({length:max},()=>({l:0}));
    const g=this.g=new T.BufferGeometry();this.p=new Float32Array(max*3);this.c=new Float32Array(max*4);this.s=new Float32Array(max);
    g.setAttribute('position',new T.BufferAttribute(this.p,3));g.setAttribute('col',new T.BufferAttribute(this.c,4));g.setAttribute('sz',new T.BufferAttribute(this.s,1));
    this.m=new T.ShaderMaterial({transparent:true,depthWrite:false,blending:add?T.AdditiveBlending:T.NormalBlending,uniforms:{h:{value:500}},
      vertexShader:'attribute vec4 col;attribute float sz;varying vec4 vc;uniform float h;void main(){vc=col;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;gl_PointSize=min(sz*h*projectionMatrix[1][1]/max(-p.z,.1),420.);}',
      fragmentShader:'varying vec4 vc;void main(){float d=length(gl_PointCoord-.5)*2.;float a=vc.a*smoothstep(1.,.15,d);if(a<.01)discard;gl_FragColor=vec4(vc.rgb,a);\n#include <colorspace_fragment>\n}'});
    this.o=new T.Points(g,this.m);this.o.frustumCulled=false;this.o.renderOrder=5;scene.add(this.o)}
  add(x,y,z,o={}){const q=this.d[this.i=(this.i+1)%this.n];const c=new T.Color(o.color??0xffffff);const s=o.spread||0;
    Object.assign(q,{x,y,z,vx:(o.vx||0)+rnd(-s,s),vy:(o.vy||0)+rnd(-s,s)*(o.sy??1),vz:(o.vz||0)+rnd(-s,s),l:o.life||.6,L:o.life||.6,s0:o.size||.4,s1:o.end??(o.size||.4)*2.2,r:c.r,g:c.g,b:c.b,a:o.a??.7,gr:o.gravity||0,dr:o.drag||0})}
  burst(n,x,y,z,o){while(n--)this.add(x,y,z,o)}
  update(dt){this.m.uniforms.h.value=view.h*quality.pr*.5;
    for(let i=0;i<this.n;i++){const q=this.d[i];if(q.l>0){q.l-=dt;q.vy-=q.gr*dt;const k=1-q.dr*dt;q.vx*=k;q.vy*=k;q.vz*=k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;const t=1-q.l/q.L;this.p[i*3]=q.x;this.p[i*3+1]=q.y;this.p[i*3+2]=q.z;this.s[i]=lerp(q.s0,q.s1,t);this.c[i*4]=q.r;this.c[i*4+1]=q.g;this.c[i*4+2]=q.b;this.c[i*4+3]=q.a*(1-t)}else this.c[i*4+3]=this.s[i]=0}
    for(const a in this.g.attributes)this.g.attributes[a].needsUpdate=true}
}
export function boom(fire,smoke,x,y,z,s=1){fire.burst(18*s|0,x,y,z,{color:0xffa030,spread:6*s,size:.9*s,end:.1,life:.45,a:1});fire.burst(8,x,y,z,{color:0xfff0b0,spread:2*s,size:2*s,end:.3,life:.22,a:1});
  smoke.burst(12*s|0,x,y,z,{color:0x3a3634,spread:3*s,vy:1.5,size:1*s,end:3.4*s,life:1.3,a:.55,drag:1.5})}

/* ---------- Texto en el HUD ---------- */
const big=$('#big'),bark=$('#bark'),tip=$('#tip');let bt,kt,tt;
export function msg(t,cls='',ms=1500){big.className='';void big.offsetWidth;big.innerHTML=t;big.className='on '+cls;clearTimeout(bt);bt=setTimeout(()=>big.className='',ms)}
export function hint(t,ms=5000){tip.innerHTML=t;tip.classList.toggle('on',!!t);clearTimeout(tt);if(t&&ms)tt=setTimeout(()=>tip.classList.remove('on'),ms)}
export function say(who,t,color='#fff',ms=2600){bark.innerHTML=`<b style="--c:${color}">${who}</b><span>${t}</span>`;bark.classList.add('on');clearTimeout(kt);kt=setTimeout(()=>bark.classList.remove('on'),ms)}
export function clearHud(){big.className='';bark.className='';tip.className='';clearTimeout(bt);clearTimeout(kt);clearTimeout(tt)}
export function disposeScene(s){s.traverse(o=>{o.geometry?.dispose?.();const m=o.material;(Array.isArray(m)?m:m?[m]:[]).forEach(m=>{for(const k in m)if(m[k]?.isTexture&&!m[k].keep)m[k].dispose();m.dispose()});o.shadow?.map?.dispose?.()});
  s.background?.dispose?.();s.environment?.dispose?.()}
export const fmt=t=>`${t/60|0}:${(t%60).toFixed(3).padStart(6,'0')}`;
