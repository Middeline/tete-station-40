// Capítulo 5: Gran Tetismo 7. Conducción "seria" en el Circuit Costa Brava.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {input,setInput,pressed,audio,msg,hint,say,Particles,fov,rnd,clamp,lerp,damp,angDiff,fmt,seeded} from './core.js';
import {sky,Terrain,tex,std,trees,board,label,Track,roadMat,curbTex,checker,hills,minimap,canvas,ctex,V} from './world.js';
import {FAM,B,css,loadCar,superCar} from './gente.js';
const LAPS=2,G=17.5,BR=15,TOP=74;
const RIVALS=[['richi',.985],['hugo',.972],['oli',.958],['carol',.945],['tata',.93]];
const RADIO=[['richi','Tete, tú gana, que el dinero va a mi cuenta.'],['mama','¡Ponte el cinturón!'],['tata','¡Esto no es la Kawa, frena!'],['blanca','¿Os guardo sitio para las gambas?'],['oli','¡Bala, que eres una bala!'],['carol','Ingeniero, revisa el rebufo.']];
export async function create(g){
  const [hi,lo]=await Promise.all([loadCar('hi'),loadCar('lo')]);
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(55,1,.12,1800);
  const env=sky(scene,{top:0x2358a8,mid:0x86b2dc,low:0xf2dcc0,sun:[.62,.42,.35],sunCol:0xffe2b8,sunI:3.7,clouds:.62,amb:.8,fog:[0xd6dbe0,260,1300],shadow:22});
  const tr=new Track([[0,0,-60],[0,0,60],[0,0,190],[-18,.3,262],[-80,2.4,304],[-150,5.5,284],[-182,8,222],[-152,9.4,160],[-112,9.6,108],[-132,8.6,48],[-200,7,28],[-268,5,58],[-330,3,38],[-342,1,-40],[-284,0,-92],[-206,0,-92],[-142,1,-130],[-152,2.4,-202],[-212,3,-254],[-198,2,-322],[-120,1,-352],[-42,.2,-328],[-6,0,-262],[0,0,-170]],{width:13,n:900}),L=tr.len,N=tr.n;
  // trazada: banda elástica dentro de la pista
  const lat=new Float32Array(N);for(let it=0;it<5000;it++){const st=it<2500?6:it<4000?3:1;for(let i=0;i<N;i++){const a=(i-st+N)%N,b=(i+st)%N,A=tr.p[a],Bp=tr.p[b],p=tr.p[i],r=tr.r[i];const mx=(A.x+tr.r[a].x*lat[a]+Bp.x+tr.r[b].x*lat[b])/2-p.x,mz=(A.z+tr.r[a].z*lat[a]+Bp.z+tr.r[b].z*lat[b])/2-p.z;lat[i]=clamp(lat[i]+(mx*r.x+mz*r.z-lat[i])*.9,-4.9,4.9)}}
  const LP=tr.p.map((p,i)=>V(p.x+tr.r[i].x*lat[i],p.y,p.z+tr.r[i].z*lat[i])),vm=new Float32Array(N);for(let i=0;i<N;i++){const a=LP[(i-5+N)%N],b=LP[i],c=LP[(i+5)%N];const d=angDiff(Math.atan2(b.x-a.x,b.z-a.z),Math.atan2(c.x-b.x,c.z-b.z)),k=Math.abs(d)/(a.distanceTo(c)/2);vm[i]=Math.min(TOP,Math.sqrt(G*.94/Math.max(k,.0005)))}
  for(let q=0;q<2;q++)for(let i=N-1;i>=0;i--){const n=(i+1)%N;vm[i]=Math.min(vm[i],Math.sqrt(vm[n]**2+2*BR*.8*tr.ds))}
  // paisaje
  const hl=hills(11),base=(x,z)=>{const d=Math.hypot(x+170,z+20);return hl(x,z)*8-1+Math.max(0,d-420)*.23*(.5+hl(x*.7+90,z*.7))};
  const ter=new Terrain(1900,1900,170,170,tr.height(base,14,50),std(tex.grass(),240,{normalScale:new T.Vector2(.45,.45)}),(c,x,z)=>{const n=hl(x*2.3,z*2.3);c.setRGB(.72+n*.3,.82+n*.2,.6+n*.2)},-170,-20);scene.add(ter.mesh);
  scene.add(tr.strip(6.5,-6.5,.03,roadMat(false,true),13));
  const cm=new T.MeshStandardMaterial({map:curbTex(),roughness:.6});scene.add(tr.strip(7.9,6.4,.05,cm,3.2),tr.strip(-6.4,-7.9,.05,cm,3.2));
  const gm=std(tex.sand(),1,{color:0xcdbfa8,rep2:1});scene.add(tr.strip(i=>Math.abs(tr.k[i])>.004?15:9.5,7.8,-.02,gm,6),tr.strip(-7.8,i=>Math.abs(tr.k[i])>.004?-15:-9.5,-.02,gm,6));
  const rail=new T.MeshStandardMaterial({color:0xb9bfc6,metalness:.85,roughness:.35,side:T.DoubleSide});for(const s of[-1,1]){for(const y of[.45,.85]){const m=tr.strip(s*17,s*17,y+.26,rail,4,null,y);m.castShadow=true;scene.add(m)}}
  {const n=N/4*2|0,I=new T.InstancedMesh(new T.BoxGeometry(.12,1.3,.12),new T.MeshStandardMaterial({color:0x6d7278,metalness:.6,roughness:.5}),n),q=new T.Object3D();let k=0;for(let i=0;i<N;i+=4)for(const s of[-1,1]){const p=tr.p[i],r=tr.r[i];q.position.set(p.x+r.x*s*17.15,p.y+.5,p.z+r.z*s*17.15);q.updateMatrix();I.setMatrixAt(k++,q.matrix)}scene.add(I)}
  const pn=[],lf=[],rr=seeded(9);for(let i=0;i<1500;i++){const x=rr(-560,220),z=rr(-560,520),d=tr.dist(x,z);if(d<24||(x>14&&x<62&&Math.abs(z)<190))continue;(i%3?pn:lf).push([x,ter.at(x,z),z,8+rr(7)])}trees(scene,'pino',pn,{shadow:false,planes:2});trees(scene,'roble',lf,{shadow:false,planes:2});
  // tribunas con público
  {const[c,x]=canvas(512,256);x.fillStyle='#33363d';x.fillRect(0,0,512,256);const r=seeded(6);for(let j=0;j<16;j++)for(let i=0;i<64;i++){if(r()<.12)continue;const X=i*8+r(2),Y=j*16;x.fillStyle=`hsl(${r(360)} ${25+r(35)}% ${38+r(35)}%)`;x.fillRect(X,Y+6,6,9);x.fillStyle=`hsl(${22+r(10)} 40% ${40+r(28)}%)`;x.beginPath();x.arc(X+3,Y+4,2.6,0,7);x.fill()}const ct=ctex(c);ct.repeat.set(3,1);
   for(const[X,Z,ry,w]of[[34,0,-Math.PI/2,150],[34,-150,-Math.PI/2,90],[-120,232,.4,70],[-330,-128,.5,80]]){const y=ter.at(X,Z);const gp=new T.Group();const p=new T.Mesh(new T.PlaneGeometry(w,17),new T.MeshStandardMaterial({map:ct,roughness:.9}));p.rotation.x=-.95;p.position.y=6.2;p.receiveShadow=true;const b=new B();b.box(w,2.4,1,0xe9ebee,0,1.2,7.2,{sharp:1});b.box(w+2,.5,17,0xf4f5f7,0,14.5,-1,{sharp:1,r:.4});b.box(w,13,.5,0xb8bec6,0,7,-7.4,{sharp:1});for(let q=-w/2;q<=w/2;q+=w/5)b.box(.5,14,.5,0x8a9098,q,7,-7,{sharp:1,m:.5});gp.add(p,b.mesh());const t=board('GRAN TETISMO · 40 ANIVERSARIO · COSTA BRAVA',w*.8,1.8,'#c4161c');t.position.set(0,1.3,7.75);gp.add(t);gp.position.set(X,y-.2,Z);gp.rotation.y=ry;scene.add(gp)}}
  {const b=new B();b.box(150,7,14,0xe6e8eb,0,3.5,0,{sharp:1});b.box(152,.6,18,0x20242c,0,7.2,2,{sharp:1});for(let i=0;i<14;i++){b.box(8,4,.3,0x15181d,-68+i*10.5,2.2,7,{sharp:1,r:.2})}for(let i=0;i<14;i++)b.box(8.2,1.4,.2,[0xc4161c,0x1d5fc9,0xf2b705,0x1fa24a][i%4],-68+i*10.5,5.2,7.1,{sharp:1});const m=b.mesh();m.position.set(-32,0,0);m.rotation.y=Math.PI/2;scene.add(m)}
  {const b=new B();for(const s of[-1,1])b.box(.9,8,.9,0x1b1e24,s*9.2,4,0,{r:.4,m:.6});b.box(19.4,1.9,1,0x1b1e24,0,7.4,0,{r:.4});for(let i=0;i<5;i++)b.sph(.32,0xff2010,-2.4+i*1.2,6.1,-.4,{e:1.5});const m=b.mesh();m.position.set(0,0,tr.p[0].z+6);scene.add(m);const t=board('GRAN TETISMO 7',14,1.5,'#ffffff','#c4161c');t.rotation.y=Math.PI;t.position.set(0,7.4,tr.p[0].z+5.4);scene.add(t);const ck=checker(13,2,26,4);ck.rotation.x=-Math.PI/2;ck.position.set(0,.045,tr.p[0].z);scene.add(ck)}
  ['BANCO DE RICHI: TODO PARA MÍ','NESQUIK MOTOR OIL','Z900 MEJOR QUE ESTO','GAMBAS BLANCA','SOFÀ CAROL I OLI','TATA PNEUMÀTICS','40 AÑOS, 0 PUNTOS PERDIDOS','HUGO: SEGUNDO DESDE SIEMPRE'].forEach((t,i)=>{const s=L*(.09+i*.112),o=i%2?18.6:-18.6,p=tr.at(s,o),d=tr.dir(s),b=board(t,15,2.6,['#0f3d8c','#f2b705','#111','#e4572e','#7b3fc4','#c4161c','#14803c','#0e7490'][i],i===1?'#111':'#fff');b.position.set(p.x,p.y+2.4,p.z);b.rotation.y=Math.atan2(-d.x,-d.z)+(o>0?.55:-.55);scene.add(b)});
  // señales de frenada
  for(let i=0;i<N;i++){const n=(i+1)%N;if(vm[i]>62&&vm[n]<=62&&vm[(i+25)%N]<50)for(const[k,tx]of[[14,'50'],[38,'100'],[62,'150']]){const s=(i+14)*tr.ds-k*1.6,p=tr.at(s,9.6),d=tr.dir(s),b=board(tx,1.5,1.1,'#fff','#111');b.position.set(p.x,p.y+1.3,p.z);b.rotation.y=Math.atan2(-d.x,-d.z);scene.add(b)}}
  // flechas de trazada
  const NA=46,ag=new T.BufferGeometry();ag.setAttribute('position',new T.Float32BufferAttribute([-.42,0,-.35,0,0,.25,0,0,.75, .42,0,-.35,0,0,.75,0,0,.25],3));const arr=new T.InstancedMesh(ag,new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.8,side:T.DoubleSide,depthWrite:false,toneMapped:false}),NA);arr.frustumCulled=false;arr.setColorAt(0,new T.Color());scene.add(arr);
  const smoke=new Particles(scene,300),fire=new Particles(scene,120,true);
  const me={id:'tete',p:FAM.tete,m:superCar(hi,0xc4101a),v:0,h:0,yaw:0,x:0,y:0,z:0,i:0,lap:0,st:0,clean:true,best:0,lt:0,gear:1,sl:0};scene.add(me.m);
  const cars=[me];RIVALS.forEach(([id,sk],k)=>{const m=superCar(lo,FAM[id].c,{simple:1});scene.add(m);const l=label(FAM[id].n,'#fff',.8);l.position.y=2;m.add(l);cars.push({id,p:FAM[id],m,sk,prog:-10-k*8,o:k%2?-3:3,v:0,lt:0,fin:0})});
  me.prog=-10-5*8;{const p=tr.at(me.prog,-3);me.x=p.x;me.z=p.z;me.i=tr.near(p.x,p.z);me.s=tr.proj(p.x,p.z,me.i).s;me.y=p.y}
  g.hud.innerHTML=`<div class="tl"><div class="num" id="pos">6</div><div class="med" id="lap"></div></div><div class="tr"><div class="med" id="tm">0:00.000</div><div class="peq" id="bs">&nbsp;</div></div><div class="bc gauge"><div class="revs">${'<i></i>'.repeat(10)}</div><div style="display:flex;gap:14px;justify-content:center;align-items:end"><div class="num" id="ge">1</div><div style="text-align:left"><div class="num" style="font-size:34px" id="kmh">0</div><div class="peq">km/h</div></div></div></div>`;
  const map=minimap(tr,96);g.hud.querySelector('.tr').append(map.el);const H=q=>g.hud.querySelector(q),revs=[...g.hud.querySelectorAll('.revs i')];
  setInput({stick:1,buttons:[{id:'a',t:'GAS',c:'A gas'},{id:'b',t:'FRENO',c:'B freno'},{id:'c',t:'VISTA',c:'C'}]});
  let ph='pre',cd=4.2,t0=0,eng,sk,wind,vista=0,shake=0,camH=0,radio=9,ri=0,wrong=0,pitch=0,roll=0,sm=0;const q=new T.Object3D(),col=new T.Color();
  const rank=()=>cars.slice().sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog);
  const acc=v=>Math.min(10.5,430/Math.max(v,1))-.00118*v*v;
  function update(dt,t){
    if(ph==='pre'){const o=cd;cd-=dt;if(Math.ceil(cd)!==Math.ceil(o)&&cd>0&&cd<3){msg(Math.ceil(cd),'r',700);audio.sfx('beep')}if(cd<=0){ph='go';t0=me.st=t;msg('¡GAS!','g',800);audio.sfx('go');hint('Suelta el gas y frena cuando la línea se ponga roja',4500)}}
    const go=ph==='go';
    // jugador
    const pr=tr.proj(me.x,me.z,me.i);me.i=pr.i;let ds=pr.s-me.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;me.prog+=ds;me.s=pr.s;me.lat=pr.lat;const al=Math.abs(me.lat),grass=al>8.1,d=tr.t[me.i],th=Math.atan2(d.x,d.z);
    let gas=input.b.a||input.y<-.7&&!('ontouchstart'in window)?1:0,br=input.b.b||input.keys.s||input.keys.arrowdown?1:0;if(input.keys.w||input.keys.arrowup)gas=1;if(!go)gas=br=0;sm=damp(sm,input.x,Math.abs(input.x)>Math.abs(sm)?9:14,dt);let xi=Math.sign(sm)*Math.abs(sm)**1.25;
    if(me.fin){const j=(me.i+10)%N,w=Math.atan2(LP[j].x-me.x,LP[j].z-me.z);xi=clamp(-angDiff(me.h,w)*4,-1,1);gas=me.v<34?1:0;br=me.v>vm[me.i]*.9?1:0}
    const grip=grass?G*.42:G*(1+me.v*me.v*.00002),lg=br?.72:gas&&me.v<24?.25:.1,ay=grip*Math.sqrt(1-lg*lg);let yr=xi*Math.min(1.35*clamp(me.v/6,0,1),ay*1.12/Math.max(me.v,3));const ld=Math.abs(yr*me.v)/ay;
    let a=gas?acc(me.v)*(grass?.45:1):-1.2-.0011*me.v*me.v;if(br)a=me.v>.5?-(grass?6:BR):0;if(grass)a-=me.v*.12;if(ld>1){a-=(ld-1)*16;yr/=1+(ld-1)*.8}
    if(!br&&Math.abs(xi)<.08&&go&&!me.fin)yr-=clamp(angDiff(me.h,th),-.2,.2)*1.1;
    if(!go)a=0,me.v=0;me.v=Math.max(0,me.v+a*dt);me.h-=yr*dt;me.sl=damp(me.sl,clamp(yr*me.v/G,-1,1)*(ld>1?.1:.045),6,dt);me.x+=Math.sin(me.h)*me.v*dt;me.z+=Math.cos(me.h)*me.v*dt;
    if(grass&&me.v>5&&go){me.clean=false;shake=Math.max(shake,.12);if(Math.random()<.8)smoke.add(me.x-Math.sin(me.h)*2+rnd(-.8,.8),me.y+.2,me.z-Math.cos(me.h)*2,{color:0xb8a27c,size:.9,end:4,life:1,a:.45,vy:1,spread:1})}
    if(al>15.9){const s=Math.sign(me.lat),r=tr.r[me.i],o=al-15.9;me.x-=r.x*s*o;me.z-=r.z*s*o;const da=angDiff(me.h,th);if(me.v>8&&Math.abs(da)>.06){audio.sfx('crash');shake=.5;fire.burst(16,me.x+r.x*s,me.y+.6,me.z+r.z*s,{color:0xffc870,spread:7,size:.16,end:.02,life:.4,gravity:14})}me.v*=1-Math.min(.6,Math.abs(da)*1.2);me.h+=da*.7}
    if(Math.abs(angDiff(me.h,th))>1.8&&me.v>2){wrong+=dt;if(wrong>1){msg('Sentido contrario','r',900);me.h=th;me.v=8;wrong=0}}else wrong=0;
    me.y=damp(me.y,pr.y+(al>6.5&&al<8.1?Math.sin(t*70)*.02:0),18,dt);
    // rivales
    for(const k of cars){if(k===me)continue;const i=((Math.round(k.prog/tr.ds)%N)+N)%N,gap=me.prog-k.prog;let tv=vm[(i+3)%N]*k.sk*(1+clamp(gap*.0007,-.055,.06));if(k.fin)tv=Math.min(tv,34);if(!go)tv=0;for(const o of cars)if(o!==k){const dd=(o===me?me.prog:o.prog)-k.prog;if(dd>0&&dd<11&&Math.abs((o===me?me.lat:o.cl||0)-(k.cl||0))<2){tv=Math.min(tv,Math.max(o.v-1,8)+dd*.35);k.w=(o===me?me.lat:o.cl)>0?-3.6:3.6;k.wt=1.4}}
      k.v+=clamp(tv-k.v,-BR*dt,Math.max(0,acc(k.v)*.97)*dt);k.prog+=k.v*dt;k.o=damp(k.o,0,.35,dt);k.wt=Math.max(0,(k.wt||0)-dt);k.ov=damp(k.ov||0,k.wt?k.w:0,1.8,dt);k.cl=clamp(lat[i]*(k.wt?.55:1)+k.o+k.ov,-5.3,5.3);if(!k.fin&&k.prog>=LAPS*L)k.fin=t-t0}
    for(const k of cars){if(k===me)continue;const dd=k.prog-me.prog,dl=me.lat-k.cl;if(Math.abs(dd)<4.4&&Math.abs(dl)<2){const r=tr.r[me.i],s=dl>=0?1:-1,o=2-Math.abs(dl);if(Math.abs(dd)>3.6&&Math.abs(dl)<1.6){if(dd>0){if(me.v>k.v){me.v=k.v*.96;k.v+=2;if(!me.hit||t-me.hit>.6){audio.sfx('crash',.6);shake=.25}me.hit=t}}else k.v=Math.min(k.v,me.v*.96)}else{me.x+=r.x*s*o*.4;me.z+=r.z*s*o*.4;k.o-=s*o*.4;if(!me.hit||t-me.hit>.6){audio.sfx('bounce');me.hit=t;fire.burst(6,me.x-r.x*s,me.y+.6,me.z-r.z*s,{color:0xffc870,spread:4,size:.12,end:.02,life:.3,gravity:12})}}}}
    // vueltas
    if(go&&!me.fin){const lp=Math.floor(me.prog/L);if(lp>me.lap){if(lp>0&&me.lap>=0&&me.prog>L*.9){const lt=t-me.st;if(!me.best||lt<me.best)me.best=lt;if(me.clean)g.trophy('gt2');msg(fmt(lt)+`<small>${me.clean?'Vuelta limpia':'Con excursión al campo'}</small>`,'',2000);H('#bs').textContent='Mejor '+fmt(me.best);g.best('gt',lt,fmt(lt),true)}me.lap=lp;if(me.prog<L*.5)me.st=t;else me.st=t;me.clean=true;if(lp>=LAPS)finish(t)}
      if((radio-=dt)<0&&ri<RADIO.length){radio=12;const[w,x]=RADIO[ri++];say(FAM[w].n+' por radio',x,css(FAM[w].c),3400);audio.tone(1200,.05,{v:.06});audio.tone(900,.05,{v:.06,at:.07})}}
    // marcha y HUD
    const gs=[0,15,24,34,44,55,66,80];let ge=1;while(ge<7&&me.v>gs[ge])ge++;const rpm=clamp((me.v-gs[ge-1]*.62)/(gs[ge]-gs[ge-1]*.62),.12,1);if(ge>me.gear&&gas){audio.noise(.08,{v:.2,f:700,to:200});me.sh=.1}me.gear=ge;me.sh=Math.max(0,(me.sh||0)-dt);
    if((t*15|0)!==((t-dt)*15|0)){H('#kmh').textContent=Math.round(me.v*3.6);H('#ge').textContent=me.v<.5?'N':ge;revs.forEach((e,i)=>e.style.background=i/10<rpm*1.02?i>7?'#ff3b2e':i>5?'#ffd23a':'#6be07a':'');H('#pos').innerHTML=`${rank().indexOf(me)+1}<sup>/6</sup>`;H('#lap').textContent=`Vuelta ${clamp(me.lap+1,1,LAPS)}/${LAPS}`;if(go&&!me.fin)H('#tm').textContent=fmt(Math.max(0,t-me.st));map.draw(cars.slice().reverse().map(k=>{const p=k===me?me:tr.at(k.prog,0);return{x:p.x,z:p.z,c:css(k===me?0xff2020:k.p.c),me:k===me}}))}
    // mallas
    pitch=damp(pitch,clamp(-a*.0028,-.03,.045),7,dt);roll=damp(roll,yr*me.v/G*.035,6,dt);me.m.position.set(me.x,me.y+.02,me.z);me.m.rotation.set(-Math.asin(clamp(d.y,-.3,.3))+pitch,me.h-me.sl,roll,'YXZ');me.m.W[0].g.rotation.y=me.m.W[1].g.rotation.y=-xi*.32;for(const w of me.m.W)w.v.rotation.x+=me.v*dt/.35;me.m.mats.red.emissiveIntensity=br?3.2:.25;
    for(const k of cars)if(k!==me){const p=tr.at(k.prog,k.cl),dd=tr.dir(k.prog),i=((Math.round(k.prog/tr.ds)%N)+N)%N,j=(i+4)%N;const sl=(lat[j]-lat[i])/(4*tr.ds);k.m.position.set(p.x,p.y+.02,p.z);k.m.rotation.set(-Math.asin(clamp(dd.y,-.3,.3)),Math.atan2(dd.x,dd.z)-clamp(sl,-.2,.2)-clamp(tr.k[i]*1.2,-.05,.05),0,'YXZ');for(const w of k.m.W)w.v.rotation.x+=k.v*dt/.35;k.m.mats.red.emissiveIntensity=vm[(i+3)%N]<k.v-.5?3:.25}
    const sq=go&&!me.fin&&me.v>9&&(ld>.97||br&&me.v>20)&&!grass;if(sq&&(ld>1.02||br&&me.v>35))for(const s of[-.8,.8])smoke.add(me.x-Math.sin(me.h)*1.5+Math.cos(me.h)*s,me.y+.15,me.z-Math.cos(me.h)*1.5-Math.sin(me.h)*s,{size:.5,end:2.6,life:.7,a:.2,vy:.6,spread:.4});
    // trazada
    for(let k=0;k<NA;k++){const j=(me.i+3+k*2)%N,p=LP[j],n=LP[(j+2)%N];q.position.set(p.x,p.y+.06,p.z);q.rotation.y=Math.atan2(n.x-p.x,n.z-p.z);q.scale.setScalar(1.1);q.updateMatrix();arr.setMatrixAt(k,q.matrix);const dist=(3+k*2)*tr.ds,nd=Math.sqrt(vm[j]**2+2*BR*.8*dist),e=me.v-nd;col.setHex(e>0?0xff2413:e>-4?0xffc21a:0x2f9bff);arr.setColorAt(k,col)}arr.instanceMatrix.needsUpdate=arr.instanceColor.needsUpdate=true;arr.visible=!me.fin;
    // cámara
    if(pressed('c')){vista=(vista+1)%2;audio.sfx('tick')}shake=Math.max(0,shake-dt);const vib=me.v*me.v*.0000022+shake*.12;camH+=angDiff(camH,me.h-me.sl*1.2)*(1-Math.exp(-8*dt));let ff=50+me.v*.2;
    if(me.fin||ph==='pre'&&cd>1.4){const an=me.fin?t*.3:camH+2.3+cd*.32,R=6.2;camera.position.set(me.x+Math.sin(an)*R,me.y+1.15,me.z+Math.cos(an)*R);camera.lookAt(me.x,me.y+.65,me.z);ff=42}
    else if(vista===0){const R=5.5-clamp(a*.035,-.35,.3);camera.position.set(me.x-Math.sin(camH)*R+rnd(-vib,vib),me.y+1.78+rnd(-vib,vib),me.z-Math.cos(camH)*R);camera.lookAt(me.x+Math.sin(camH)*8,me.y+.85,me.z+Math.cos(camH)*8)}
    else{const h=me.h;camera.position.set(me.x+Math.sin(h)*.8,me.y+1.13+rnd(-vib,vib),me.z+Math.cos(h)*.8);camera.lookAt(me.x+Math.sin(h)*12,me.y+.95+d.y*10,me.z+Math.cos(h)*12);ff=58+me.v*.15}
    fov(camera,this.f=damp(this.f||50,ff,6,dt));env.follow(me,Math.sin(camH)*10,Math.cos(camH)*10);smoke.update(dt);fire.update(dt);
    eng??=audio.loop('engine');eng.set(58+rpm*215*(me.sh?.8:1),go||ph==='pre'?(gas?.1:.055):.03,700+rpm*2600*(gas?1:.5));sk??=audio.loop('skid');sk.set(900+me.v*9,sq?.09:0);wind??=audio.loop('wind');wind.set(300+me.v*14,me.v*.0011)}
  function finish(t){me.fin=t-t0;const o=rank(),p=o.indexOf(me)+1,cr=[400000,250000,150000,80000,40000,4][p-1];msg(p===1?'VICTORIA':`${p}º`,p<=3?'y':'',1800);g.end({t:p===1?'Oro para Tete':p<=3?'Podio con clase':'Mañana, a por el carnet B',sub:`${cr.toLocaleString('es-ES')} créditos ganados. Ingresados automáticamente en la cuenta de Richi.`,win:p<=3,rows:[['Posición',`${p}º de 6`],['Tiempo total',fmt(me.fin)],['Mejor vuelta',fmt(me.best)],['Saldo de Tete','0 Cr.'],['Saldo de Richi','muy bien, gracias']],delay:3000})}
  return{scene,camera,update,me,cars,tr,vm,LP,rank,start(){msg('CIRCUIT COSTA BRAVA<small>Dos vueltas, seis coches</small>','',1200)}};
}
