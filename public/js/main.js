// Menú, pausa, resultados, trofeos y bucle principal.
import {renderer,resize,adapt,input,setInput,pollInput,endInput,audio,clearHud,disposeScene,$,quality} from './core.js';
import {FAM,head,B} from './gente.js';
import * as T from 'three';
export const CAPS=[
 {id:'kart',t:'Súper Tete Kart',d:'Tres vueltas por el paseo de Blanes contra toda la familia. Cuidado con la zapatilla de Mamá.',c:'Acelera solo. Joystick para girar, DERRAPE en las curvas (al soltar da turbo) y OBJETO para lanzar.',m:'kart',f:()=>import('./kart.js')},
 {id:'tanks',t:'Tank Battles: sobremesa',d:'Nadie se levanta de la mesa hasta que quede un tanque. Tres rondas y Mamá al final.',c:'Joystick izquierdo para mover, derecho para apuntar y disparar. Las balas rebotan.',m:'tanks',f:()=>import('./tanks.js')},
 {id:'gta',t:'Grand Tete Auto: Blanes',d:'El Blanes de verdad, calle a calle. Coge la moto, reúne las 4 cucharadas de Nesquik y despista a la Policía de los 40.',c:'Joystick para moverte y conducir, arrastra a la derecha para mirar, SUBIR para llevarte cualquier vehículo. Sigue las flechas.',m:'gta',f:()=>import('./gta.js')},
 {id:'pubg',t:'PUBG: Zona 40',d:'Salta del avión con tus dos cebos de confianza y queda el último en pie.',c:'Joystick para correr, arrastra para apuntar, FUEGO y MIRA. Recoge botín pasando por encima.',m:'pubg',f:()=>import('./pubg.js')},
 {id:'gt',t:'Gran Tetismo 7',d:'Dos vueltas al Circuit Costa Brava. El premio va a la cuenta de Richi, como siempre.',c:'Joystick para girar, GAS y FRENO. La línea azul se pone roja donde toca frenar.',m:'gt',f:()=>import('./gt.js')},
 {id:'nieve',t:'Huyendo de los 40',d:'Pista negra, esquís afilados y un 40 gigante rodando detrás. Aguanta todo lo que puedas.',c:'Joystick para girar, SALTO para esquivar. Vigila el retrovisor.',m:'nieve',f:()=>import('./nieve.js')}];
const TRO={kart:['Campeón del paseo','Gana la carrera de karts'],kart2:['Perdón, Mamá','Lanza la zapatilla y dale a alguien'],tanks:['El último en la mesa','Supera las tres rondas de tanques'],tanks2:['Billar familiar','Destruye un tanque con un rebote'],gta:['Respeto +40','Llega a la fiesta con el Nesquik'],gta2:['Este coche ya era mío','Llévate un coche ajeno'],gta3:['Rey del castillo','Sube con la moto al Castell de Sant Joan'],pubg:['Pollo a l’ast para cenar','Gana la partida'],pubg2:['Buen cebo, Richi','Elimina a quien disparaba a tus cebos'],gt:['El banco de Richi','Acaba en el podio'],gt2:['Mano de ingeniero','Haz una vuelta limpia, sin salirte'],nieve:['Bala humana','Aguanta hasta la fiesta'],nieve2:['Cuatro cucharadas','Recoge 10 botes de Nesquik bajando'],platino:['Platino: 40 años de Tete','Consigue todos los demás']};
let S={tro:{},rec:{},snd:1};try{S={...S,...JSON.parse(localStorage.tete40||'{}')}}catch{}
const save=()=>{try{localStorage.tete40=JSON.stringify(S)}catch{}};
const TIPS=['Consejo: si Richi va delante, dispárale a quien le dispara a él.','Cargando 4 cucharadas de Nesquik y 8 galletas…','Buscando las gafas. Las llevas puestas.','A los 40 los tiempos de carga son para estirar la espalda.','Ingresando créditos en la cuenta de Richi…','Consultando la RAM de tu móvil. Correcto, 40 GB de paciencia.','Avisando a Carol de que hoy le toca ser cebo.','Actualizando rodillas a la versión 4.0…'];

let sel=0,cap=null,run=null,paused=false,last=0,time=0,busy=false;
/* menú */
const fila=$('#fila'),art=$('#art');
const img=c=>`url(assets/${c.id}.jpg)`;
fila.innerHTML=CAPS.map((c,i)=>`<button role="tab" data-i="${i}" aria-label="${c.t}" style="background-image:${img(c)}"></button>`).join('');art.innerHTML=CAPS.map(c=>`<i style="background-image:${img(c)}"></i>`).join('');
function choose(i,snd=1){sel=(i+CAPS.length)%CAPS.length;const c=CAPS[sel];[...fila.children].forEach((b,j)=>{b.classList.toggle('on',j===sel);b.ariaSelected=j===sel;b.classList.toggle('ok',!!S.tro[CAPS[j].id])});[...art.children].forEach((b,j)=>b.classList.toggle('on',j===sel));
  $('#ficha h2').textContent=c.t;$('#ficha .d').textContent=c.d;$('#ficha .c').textContent=c.c;$('#rec').textContent=S.rec[c.id]?'Mejor: '+S.rec[c.id].t:'';fila.children[sel].scrollIntoView({behavior:'smooth',inline:'center',block:'nearest'});if(snd)audio.sfx('tick',2);
  const n=Object.keys(S.tro).length;$('#bTro').textContent=`Trofeos ${n}/${Object.keys(TRO).length}`;$('#bSnd').textContent='Sonido: '+(S.snd?'sí':'no')}
fila.onclick=e=>{const b=e.target.closest('button');if(!b)return;+b.dataset.i===sel?start(sel):choose(+b.dataset.i)};
$('#jugar').onclick=()=>start(sel);
$('#bSnd').onclick=()=>{S.snd=S.snd?0:1;audio.mute(!S.snd);save();choose(sel)};
$('#bTro').onclick=()=>{$('#trofeos ul').innerHTML=Object.entries(TRO).map(([k,[a,b]])=>`<li class="${S.tro[k]?'ok':''}"><i class="cup"></i><div><b>${a}</b><span>${b}</span></div></li>`).join('');$('#trofeos').hidden=false};
$('#trofeos').onclick=e=>{if(e.target.id==='trofeos'||e.target.dataset.a)$('#trofeos').hidden=true};
addEventListener('keydown',e=>{if(!$('#home').hidden){if(e.key==='ArrowRight')choose(sel+1);if(e.key==='ArrowLeft')choose(sel-1);if(e.key==='Enter'&&e.target.tagName!=='BUTTON')start(sel)}else if(e.key==='Escape'&&run)pause(!paused)});
let tq=[];function trophy(k){if(S.tro[k])return;S.tro[k]=1;save();tq.push(k);if(tq.length===1)nextT();if(Object.keys(TRO).every(x=>x==='platino'||S.tro[x]))trophy('platino')}
function nextT(){const k=tq[0];if(!k)return;$('#toast b').textContent=TRO[k][0];$('#toast').classList.add('on');audio.sfx('trophy');setTimeout(()=>{$('#toast').classList.remove('on');setTimeout(()=>{tq.shift();nextT()},400)},3000)}

/* arranque de un capítulo */
const wait=ms=>new Promise(r=>setTimeout(r,ms));
function stop(){audio.stopLoops();audio.music(null);clearHud();setInput(null);$('#hud').innerHTML='';if(run){run.dispose?.();disposeScene(run.scene);run=null;renderer.renderLists.dispose()}document.body.className=''}
async function start(i){if(busy)return;busy=true;audio.unlock();sel=i;const c=cap=CAPS[i];$('#menu').hidden=$('#fin').hidden=true;stop();
  const L=$('#load');L.style.backgroundImage=img(c);L.querySelector('h3').textContent=c.t;L.querySelector('p').textContent=TIPS[Math.random()*TIPS.length|0];L.hidden=false;$('#home').hidden=true;
  if(document.fullscreenEnabled&&!document.fullscreenElement&&matchMedia('(pointer:coarse)').matches){document.documentElement.requestFullscreen().then(()=>screen.orientation?.lock?.('landscape').catch(()=>{})).catch(()=>{})}
  await wait(60);
  try{const mod=await c.f();resize();const g={hud:$('#hud'),trophy,end,best(k,v,t,low){const r=S.rec[k];if(!r||(low?v<r.v:v>r.v)){S.rec[k]={v,t};save();return true}}};
    const r=await mod.create(g);r.camera.aspect=innerWidth/innerHeight;r.camera.updateProjectionMatrix();renderer.compile(r.scene,r.camera);run=r;time=0;paused=false;last=performance.now();await wait(50);document.body.className='ingame c-'+c.id;audio.music(c.m);L.hidden=true;r.start?.();window.__run=r}
  catch(e){console.error(e);L.querySelector('p').textContent='No se ha podido cargar. Comprueba la conexión y vuelve a intentarlo.';await wait(2500);L.hidden=true;home()}
  busy=false}
function home(){stop();$('#menu').hidden=$('#fin').hidden=true;$('#home').hidden=false;choose(sel,0);audio.music('menu')}
function pause(p){if(!run||run.over)return;paused=p;$('#menu').hidden=!p;audio.pause(p);last=performance.now()}
$('#pausa').onclick=()=>pause(true);
document.addEventListener('visibilitychange',()=>{if(document.hidden){if(run&&!run.over)pause(true);else audio.pause(true)}else if(!paused)audio.pause(false)});
$('#menu').onclick=e=>{const a=e.target.dataset.a;if(!a)return;pause(false);if(a==='repetir')start(sel);if(a==='salir')home()};
$('#fin').onclick=e=>{const a=e.target.dataset.a;if(!a)return;$('#fin').hidden=true;if(a==='repetir')start(sel);if(a==='sig')start((sel+1)%CAPS.length);if(a==='salir')home()};
function end({t,sub,rows=[],win,delay=1800}){if(!run||run.over)return;run.over=true;audio.stopLoops();setInput(null);audio.music(null);audio.sfx(win?'win':'lose');const me=run;
  if(win)trophy(cap.id);
  setTimeout(()=>{if(run!==me)return;const F=$('#fin');F.querySelector('h3').textContent=t;F.querySelector('.sub').textContent=sub;F.querySelector('ul').innerHTML=rows.map(r=>`<li><span>${r[0]}</span><b>${r[1]}</b></li>`).join('');F.querySelector('[data-a=sig]').textContent=sel===CAPS.length-1?'Volver al primero':'Siguiente';F.hidden=false;clearHud()},delay)}

/* bucle */
function loop(now){requestAnimationFrame(loop);const dt=Math.max(0,Math.min((now-last)/1000,.05));last=now;if(!run||paused)return;time+=dt;pollInput();run.update(dt,time);endInput();adapt(dt);run.render?run.render():renderer.render(run.scene,run.camera)}
requestAnimationFrame(loop);
addEventListener('resize',()=>resize(run?.camera));resize();
window.__t={start,quality,input,S,home,step(n,dt=1/60){for(let i=0;i<n;i++){time+=dt;run.update(dt,time);endInput()}}};

/* avatar de Tete */
{const s=new T.Scene(),b=new B();head(b,FAM.tete);const m=b.mesh();m.rotation.y=.35;s.add(m,new T.HemisphereLight(0xffffff,0x886655,3));const l=new T.DirectionalLight(0xffffff,3);l.position.set(1,1,2);s.add(l);const c=new T.PerspectiveCamera(24,1,.1,5);c.position.set(0,.01,.82);renderer.setPixelRatio(1);renderer.setSize(192,192,false);renderer.setClearColor(0xf2b705);renderer.render(s,c);$('#ava').getContext('2d').drawImage(renderer.domElement,0,0,96,96);renderer.setClearColor(0);resize();renderer.clear()}
audio.mute(!S.snd);choose(0,0);
const bo=$('#arranca');bo.disabled=false;bo.textContent='Pulsa para empezar';
bo.onclick=()=>{audio.unlock();audio.tone(110,2.4,{type:'sine',v:.3,to:220});[262,392,523,659].forEach((f,i)=>audio.tone(f,2.2,{type:'sine',v:.1,at:.3+i*.12}));$('#boot').classList.add('off');$('#home').hidden=false;choose(0,0);setTimeout(()=>{$('#boot').remove();if(!run&&!busy)audio.music('menu')},1400)};
