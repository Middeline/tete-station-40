// Capítulo 1: Súper Tete Kart
import * as T from 'three';
import {input,setInput,pressed,audio,msg,hint,say,Particles,boom,fov,rnd,pick,clamp,lerp,damp,angDiff,btn} from './core.js';
import {sky,Terrain,tex,std,water,trees,palms,buildings,palomera,board,label,Track,roadMat,curbTex,checker,hills,icon,minimap,V} from './world.js';
import {FAM,RIV,kart,B,css} from './gente.js';
const LAPS=3;
const FRASES={pega:{mama:'¡Esto por no llamarme ayer!',hugo:'¡Perdona, tete! Bueno, no.',tata:'¡Con todo mi cariño!',richi:'¡Esto va para mi cuenta del GT!',carol:'¡Hoy el cebo eres tú!',oli:'¡Repaso!',blanca:'¡Bienvenido a los 40!'},
 pasa:{mama:'Abrígate, que vas muy rápido.',hugo:'¡Los hermanos mayores, detrás!',tata:'¡Competitividad, que no falte!',richi:'¡Con la Kawa esto no pasaba!',carol:'¡Adiós, primo!',oli:'¿Te vas a dejar ganar?',blanca:'¡Que se me enfrían las gambas!'},
 ay:{mama:'¿A tu madre? ¿EN SERIO?',hugo:'¡Se lo digo a Mamá!',tata:'¡Pero bueno, Tete!',richi:'¡Yo soy el cebo en el PUBG, no aquí!',carol:'¡Traición!',oli:'¡Esto no se hace!',blanca:'¡Mis gambas!'}};
const models={
  nesquik(){const b=new B();b.cyl(.3,.3,.6,0xffc400,0,.3,0,{r:.3,d:24});b.cyl(.305,.305,.2,0x1f4fb5,0,.3,0,{r:.3,d:24});b.cyl(.31,.31,.08,0x6b3a1c,0,.62,0,{r:.4,d:24});return b.mesh()},
  galleta(){const b=new B();b.cyl(.36,.36,.12,0xc98a45,0,.36,0,{rx:Math.PI/2,d:24,r:.9});for(let i=0;i<9;i++)b.sph(.05,0x3a1e10,Math.cos(i*2.4)*.09*Math.sqrt(i),.36+Math.sin(i*2.4)*.09*Math.sqrt(i),.07);return b.mesh()},
  gamba(){const b=new B();for(let i=0;i<7;i++){const a=i*.42;b.sph(.17-i*.014,i%2?0xf0714a:0xff9468,Math.cos(a)*.28,.3+Math.sin(a)*.28,0,{r:.35})}for(const q of[-1,1])b.box(.2,.03,.12,0xff9468,-.36,.42,q*.07,{ry:q*.4});b.sph(.03,0x111111,.3,.32,.14);b.tube([.36,.28,.05],[.62,.62,.1],.012,0xe0552f);b.tube([.36,.28,-.05],[.6,.5,-.1],.012,0xe0552f);return b.mesh()},
  zapatilla(){const b=new B();b.box(.3,.09,.8,0xf2e6d8,0,.1,0,{b:.4});b.box(.31,.05,.82,0x8a5a3a,0,.04,0,{b:.4});b.sph(.19,0xe64a9b,0,.13,.16,{s:[.85,.85,1.25],r:.95});b.sph(.06,0xffffff,0,.3,.2,{r:1});return b.mesh()},
  tarta(){const b=new B();b.cyl(.42,.42,.26,0xf6d7b8,0,.13,0,{d:28});b.cyl(.43,.43,.08,0xe64a7b,0,.26,0,{d:28,r:.4});for(let i=0;i<8;i++)b.sph(.055,0xffffff,Math.cos(i*.785)*.35,.33,Math.sin(i*.785)*.35);for(const x of[-.12,.12]){b.cyl(.03,.03,.24,0x3f7de0,x,.42,0);b.sph(.045,0xffc02a,x,.58,0,{e:2,s:[.7,1.4,.7]})}return b.mesh()}};
const NOM={nesquik:'Nesquik turbo',galleta:'Galleta teledirigida',gamba:'Gamba resbaladiza',zapatilla:'La zapatilla',tarta:'Tarta invencible'};

export async function create(g){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(62,1,.1,900);
  const env=sky(scene,{top:0x1d63c4,mid:0x6db4ee,low:0xd8ecf8,sun:[.5,.55,-.42],sunI:3.4,clouds:.55,amb:.75,fog:[0xcfe4f2,120,620],shadow:38});
  const tr=new Track([[0,0,-52],[0,0,-10],[0,0,40],[0,0,95],[-14,.6,135],[-52,2.4,150],[-88,4.5,128],[-92,6,88],[-74,7,52],[-92,7.4,18],[-134,6,6],[-154,4,-32],[-124,2,-62],[-88,1,-88],[-70,.3,-128],[-30,0,-142],[-6,0,-122],[0,0,-90]],{width:13,n:480}),L=tr.len;
  // terreno, playa y mar
  const hl=hills(4),base=(x,z)=>x>14?lerp(0,-3.2,clamp((x-22)/34,0,1)):-1+hl(x,z)*9+Math.max(0,-x-170)*.16;
  const ter=new Terrain(560,560,112,112,tr.height(base,5,26),std(tex.dry(),70),(c,x,z,y)=>{if(x>13)c.set(0xffffff);else{const n=hl(x*3,z*3);c.setRGB(.55+n*.25,.72+n*.2,.42+n*.15)}},-60,0);scene.add(ter.mesh);
  const sand=new T.Mesh(new T.PlaneGeometry(60,520,20,80),std(tex.sand(),10,{rep2:70}));{const p=sand.geometry.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i)+42,z=p.getY(i);p.setXYZ(i,x,Math.max(ter.at(x,z),-3.2)+.06,z)}sand.geometry.setIndex(sand.geometry.index);sand.geometry.computeVertexNormals();sand.material.side=T.DoubleSide;const n=sand.geometry.attributes.normal;for(let i=0;i<n.count;i++)if(n.getY(i)<0)n.setXYZ(i,-n.getX(i),-n.getY(i),-n.getZ(i))}sand.receiveShadow=true;sand.material.side=T.BackSide;sand.material.shadowSide=T.FrontSide;
  {const f=sand.geometry.index.array;for(let i=0;i<f.length;i+=3){const t=f[i];f[i]=f[i+1];f[i+1]=t}sand.material.side=T.DoubleSide}
  scene.add(sand);
  const sea=water(900,1400);sea.position.set(485,-1.5,0);scene.add(sea);
  scene.add(tr.strip(6.5,-6.5,.02,roadMat(true,true),13));
  const cm=new T.MeshStandardMaterial({map:curbTex(),roughness:.7});scene.add(tr.strip(7.3,6.4,.06,cm,3),tr.strip(-6.4,-7.3,.06,cm,3));
  const wm=new T.MeshStandardMaterial({map:curbTex('#1d5fc9','#ffffff'),roughness:.5,side:T.DoubleSide});for(const s of[-1,1]){const w=tr.strip(s*11.4,s*11.4,.95,wm,6,null,-.4);w.castShadow=true;scene.add(w)}
  scene.add(tr.strip(11.4,7.2,.0,std(tex.tiles(),1,{rep2:1}),4,[0,105]),tr.strip(-7.2,-11.4,.0,std(tex.tiles(),1,{rep2:1}),4,[0,105]));
  // pueblo
  const bl=[];for(let x=-30;x>-250;x-=19)for(let z=-190;z<230;z+=17){const j=Math.sin(x*12.9+z*78.2)*.5+.5,d=tr.dist(x,z);if(d<21||d>95||j<.18)continue;bl.push({x,z,y:ter.at(x,z)-.6,w:13+j*3,d:12+j*3,h:9+Math.floor(j*5)*3.1,ry:Math.round(j*3)*.04,k:(j*97|0)%6})}buildings(scene,bl);
  const pl=[],pn=[];for(let i=0;i<tr.n;i+=9){const p=tr.p[i],r=tr.r[i];for(const s of[-1,1]){const x=p.x+r.x*s*13.4,z=p.z+r.z*s*13.4;if(tr.dist(x,z)<12)continue;if(p.x>-22)pl.push([x,ter.at(x,z)-.1,z,1]);else if((i/9+s)%2)pn.push([x,ter.at(x,z),z,8+i%4])}}palms(scene,pl);
  for(let i=0;i<150;i++){const x=rnd(-300,-20),z=rnd(-260,260);if(tr.dist(x,z)>17&&!bl.some(b=>Math.hypot(b.x-x,b.z-z)<11))pn.push([x,ter.at(x,z),z,rnd(7,12)])}trees(scene,'pino',pn);
  // sombrillas y toallas
  {const n=90,cone=new T.ConeGeometry(1.5,.55,8),um=new T.InstancedMesh(cone,new T.MeshStandardMaterial({roughness:.8,side:T.DoubleSide}),n),tw=new T.InstancedMesh(new T.BoxGeometry(1,.04,1.9),new T.MeshStandardMaterial({roughness:.95}),n),po=new T.InstancedMesh(new T.CylinderGeometry(.04,.04,2.2),new T.MeshStandardMaterial({color:0xeeeeee}),n),q=new T.Object3D(),c=new T.Color();
   for(let i=0;i<n;i++){const x=rnd(18,32),z=rnd(-150,150),y=ter.at(x,z);c.setHSL(pick([0,.08,.14,.55,.6,.9]),.75,.52);q.rotation.set(rnd(-.1,.1),rnd(6),rnd(-.1,.1));q.position.set(x,y+2.2,z);q.updateMatrix();um.setMatrixAt(i,q.matrix);um.setColorAt(i,c);q.rotation.set(0,0,0);q.position.set(x,y+1.1,z);q.updateMatrix();po.setMatrixAt(i,q.matrix);q.position.set(x+1.1,y+.12,z+.4);q.rotation.y=rnd(-.5,.5);q.updateMatrix();tw.setMatrixAt(i,q.matrix);c.setHSL(rnd(),.6,.6);tw.setColorAt(i,c)}um.castShadow=true;scene.add(um,tw,po)}
  const flag=palomera(scene,74,-3,70,1.15);
  for(let i=0;i<9;i++){const b=new B();b.ext([[-3,.6],[3.4,1],[2.4,-.5],[-2.8,-.5]],2,pick([0xffffff,0x2767b0,0xc8372d]),0,0,0,{bv:.1,r:.3});b.box(1.2,1,1.6,0xffffff,0,1.2,-.3);b.tube([0,1,.6],[0,6,.6],.05,0xcccccc);const m=b.mesh();m.position.set(rnd(95,230),-1.4,rnd(-170,190));m.rotation.y=rnd(6);m.scale.setScalar(1.5);scene.add(m)}
  // arco de salida y carteles
  {const b=new B();for(const s of[-1,1])b.box(.8,7.4,.8,0x20242c,s*9.3,3.6,0,{r:.4,m:.5});b.box(19.4,1.7,.7,0x20242c,0,6.6,0,{r:.4});const m=b.mesh();m.position.set(0,0,tr.p[0].z);scene.add(m);const t=board('GRAN PREMIO DE BLANES',17,1.4,'#d6202a');t.position.set(0,6.6,tr.p[0].z-.38);t.rotation.y=Math.PI;scene.add(t);const ck=checker(13,2.4,20,4);ck.rotation.x=-Math.PI/2;ck.position.set(0,.05,tr.p[0].z);scene.add(ck)}
  ['NESQUIK: 4 CUCHARADAS','8 GALLETAS O NADA','MOTOS TETE','GAMBAS BLANCA','GOFRES CAROL','40 ES EL NUEVO 39'].forEach((t,i)=>{const s=L*(.12+i*.145),lat=i%2?12.4:-12.4,p=tr.at(s,lat),d=tr.dir(s);const b=board(t,8.5,1.7,['#1d5fc9','#f2b705','#1a1a1e','#e4572e','#7b3fc4','#d6202a'][i],i===1?'#1a1408':'#fff');b.position.set(p.x,p.y+2.2,p.z);b.rotation.y=Math.atan2(-d.x,-d.z)+(lat>0?.5:-.5);scene.add(b)});
  const fire=new Particles(scene,320,true),smoke=new Particles(scene,320);

  // karts
  const ks=['tete',...RIV].map((id,i)=>{const m=kart(FAM[id]);scene.add(m);const k={id,p:FAM[id],m,prog:-9-(i===0?5:i-1)*4.2,lat:i===0?2.6:((i-1)%2?2.6:-2.6),v:0,stun:0,boost:0,star:0,it:rnd(6,14),sk:[1,.962,1,.952,.985,.992,.998,.97][i],tl:0,y:0,yaw:0,fin:0,wob:rnd(9)};if(i){const l=label(FAM[id].n,css(FAM[id].c),.85);l.position.y=2.35;m.add(l)}return k});
  ks[0].prog=-9-6*4.2;const me=ks[0];{const p=tr.at(me.prog,me.lat);me.x=p.x;me.z=p.z;me.y=p.y;me.h=0;me.i=tr.near(p.x,p.z);me.s=tr.proj(me.x,me.z,me.i).s}
  // objetos
  const boxes=[],qt=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');const gr=x.createLinearGradient(0,0,128,128);['#ff4fa0','#ffd23a','#44e08a','#3aa0ff'].forEach((q,i)=>gr.addColorStop(i/3,q));x.fillStyle=gr;x.fillRect(0,0,128,128);x.fillStyle='rgba(255,255,255,.95)';x.font='900 100px Saira,Arial';x.textAlign='center';x.fillText('?',64,100);x.lineWidth=8;x.strokeStyle='#fff';x.strokeRect(4,4,120,120);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})(),bg=new T.BoxGeometry(1.25,1.25,1.25),bm=new T.MeshStandardMaterial({map:qt,emissiveMap:qt,emissive:0xffffff,emissiveIntensity:.45,transparent:true,opacity:.86,roughness:.1});
  for(const f of[.09,.3,.52,.74,.9])for(const lat of[-4.5,-1.5,1.5,4.5]){const m=new T.Mesh(bg,bm),s=f*L;m.position.copy(tr.at(s,lat));m.position.y+=1.1;m.castShadow=true;scene.add(m);boxes.push({m,s,lat,t:0})}
  const ic={};for(const k in models)ic[k]=icon(models[k](),128);
  const shots=[],traps=[];let item=null,rolling=0;
  g.hud.innerHTML=`<div class="tl"><div class="num" id="pos"></div><div class="item" id="it"></div></div><div class="tr"><div class="med" id="lap"></div></div>`;
  const map=minimap(tr,104);g.hud.querySelector('.tr').append(map.el);const H=q=>g.hud.querySelector(q);
  const setItem=k=>{item=k;H('#it').innerHTML=k?`<img src="${ic[k]}" width="58" height="58" style="border-radius:12px" alt="">`:'';btn('b')?.classList.toggle('off',!k)};
  let phase='pre',t0=0,cd=3.6,rank=ks.slice(),camH=0,shake=0,lastPos=8,wrong=0,zap=22,eng;
  const S=k=>((k.prog%L)+L)%L,wx=k=>k===me?V(me.x,me.y,me.z):tr.at(k.prog,k.lat);
  function hit(k,by,hard){if(k.star>0||k.stun>0||k.fin)return false;k.stun=hard?1.5:1.05;k.boost=0;const p=wx(k);smoke.burst(10,p.x,p.y+.6,p.z,{spread:3,color:0xffffff,size:.5,life:.7});if(hard)boom(fire,smoke,p.x,p.y+.5,p.z,1.1);if(k===me){shake=.5;audio.sfx(hard?'boom':'hit');if(by&&by!==me)say(by.p.n,FRASES.pega[by.id],css(by.p.c))}else if(by===me){audio.sfx('hit');say(k.p.n,FRASES.ay[k.id],css(k.p.c))}return true}
  function fireItem(k,it){const p=wx(k);if(it==='nesquik'){k.boost=Math.max(k.boost,1.7);if(k===me)audio.sfx('turbo')}
    else if(it==='gamba'){const m=models.gamba();m.scale.setScalar(1.5);const s=k.prog-3;m.position.copy(tr.at(s,k.lat));scene.add(m);traps.push({m,s:((s%L)+L)%L,lat:k.lat,t:0,k});if(k===me)audio.sfx('bounce')}
    else if(it==='tarta'){k.star=6.5;if(k===me){audio.sfx('box');msg('¡40% INVENCIBLE!','y',900)}}
    else{const z=it==='zapatilla';const tg=z?rank[0]:rank[rank.indexOf(k)-1];const m=models[it]();m.scale.setScalar(z?2.4:1.5);scene.add(m);shots.push({m,it,k,tg:tg===k?null:tg,prog:k.prog+2.5,lat:k.lat,v:z?62:46,t:0,y:z?5:0});if(k===me)audio.sfx('jump');if(z&&tg===me){say('Mamá','¡TETE! ¡LA ZAPATILLA!',css(FAM.mama.c));audio.sfx('siren',3)}}}
  setInput({stick:1,buttons:[{id:'a',t:'DERRAPE',c:'A'},{id:'b',t:'OBJETO',c:'B off'}]});setItem(null);

  function update(dt,t){
    if(phase==='pre'){const o=cd;cd-=dt;if(Math.ceil(cd)!==Math.ceil(o)&&cd>0&&cd<3){msg(Math.ceil(cd),'y',800);audio.sfx('beep')}if(cd<=0){phase='go';t0=t;msg('¡YA!','g',900);audio.sfx('go');hint('DERRAPE en las curvas y suelta para salir con turbo',5000)}}
    const go=phase!=='pre';
    // jugador
    me.stun=Math.max(0,me.stun-dt);me.boost=Math.max(0,me.boost-dt);me.star=Math.max(0,me.star-dt);
    const pr=tr.proj(me.x,me.z,me.i);me.i=pr.i;let ds=pr.s-me.s;if(ds>L/2)ds-=L;if(ds<-L/2)ds+=L;me.prog+=ds;me.s=pr.s;me.lat=pr.lat;
    const off=Math.abs(me.lat)>6.9&&!me.star,dir=tr.t[me.i],th=Math.atan2(dir.x,dir.z);
    if(!me.fin){let mx=28;if(me.boost)mx=37;else if(me.star)mx=32;if(off&&!me.boost)mx=14;if(me.stun)mx=0;if(!go)mx=0;if(input.y>.75&&Math.abs(input.x)<.6)mx=Math.min(mx,6);
      me.v+=clamp(mx-me.v,me.stun?-34*dt:-22*dt,(me.boost?46:lerp(17,5,me.v/30))*dt);
      const x=input.x;if(go&&!me.stun){if(input.b.a&&!me.dr&&Math.abs(x)>.18&&me.v>12){me.dr=Math.sign(x);me.ch=0;me.hop=.22;audio.sfx('bounce')}
        if(me.dr&&(!input.b.a||me.v<9)){if(me.ch>.75){me.boost=me.ch>1.7?1.35:.75;audio.sfx('turbo',.8)}me.dr=0;me.ch=0}
        const r=me.dr?me.dr*(1.12+.92*x*me.dr):x*lerp(2.4,1.45,clamp(me.v/30,0,1));me.h-=r*dt*clamp(me.v/7,0,1);if(me.dr)me.ch+=dt*(1+.5*x*me.dr)}
      else me.dr=0;
      me.slip=damp(me.slip||0,(me.dr||0)*.42,7,dt);const mv=me.h+(me.slip||0)*.35;me.x+=Math.sin(mv)*me.v*dt;me.z+=Math.cos(mv)*me.v*dt;
      const r=tr.r[me.i];if(Math.abs(me.lat)>10.2){const o=Math.abs(me.lat)-10.2,sg=Math.sign(me.lat);me.x-=r.x*sg*o;me.z-=r.z*sg*o;const a=angDiff(me.h,th);if(Math.abs(a)>.12){if(me.v>12){audio.sfx('crash',.6);shake=.25;fire.burst(10,me.x+r.x*sg,me.y+.5,me.z+r.z*sg,{color:0xffc060,spread:5,size:.16,end:.02,life:.35,gravity:12})}me.v*=.78;me.h+=a*.5}}
      if(Math.abs(angDiff(me.h,th))>1.9&&me.v>3){wrong+=dt;if(wrong>.9){msg('¡QUE ES AL REVÉS!','r',900);me.h=th;wrong=0}}else wrong=0;
      if(go&&item&&pressed('b')&&!rolling){const k=item;setItem(null);fireItem(me,k)}
      if(go&&t-t0>1.2&&me.prog>=LAPS*L)finish(t)}
    else{me.v=damp(me.v,20,1,dt);me.prog+=me.v*dt;const p=tr.at(me.prog,me.lat*=.99);me.x=p.x;me.z=p.z;me.h+=angDiff(me.h,th)*dt*5;me.s=S(me);me.i=(me.s/tr.ds|0)%tr.n}
    me.hop=Math.max(0,(me.hop||0)-dt);me.y=damp(me.y,tr.proj(me.x,me.z,me.i).y,14,dt);
    // rivales
    for(const k of ks){if(k===me)continue;k.stun=Math.max(0,k.stun-dt);k.boost=Math.max(0,k.boost-dt);k.star=Math.max(0,k.star-dt);const i=((Math.round(k.prog/tr.ds)%tr.n)+tr.n)%tr.n,cv=Math.abs(tr.k[i]);let mx=27.4*k.sk*(1-clamp(cv*2.6,0,.13));const gap=me.prog-k.prog;mx*=1+clamp(gap*.0035,-.1,.13);if(k.boost)mx*=1.28;if(k.star)mx*=1.14;if(k.stun||!go)mx=0;k.v+=clamp(mx-k.v,-30*dt,15*dt);k.prog+=k.v*dt;
      k.tl+=dt*rnd(1.6);if(k.tl>1.6){k.tl=0;k.gl=clamp(-Math.sign(tr.k[(i+8)%tr.n])*-1*rnd(0,4.4)+rnd(-2.6,2.6),-5.2,5.2)}k.lat=damp(k.lat,k.gl||k.lat,.9,dt);
      if(go&&!k.fin&&t-t0>7){k.it-=dt;if(k.it<0){k.it=rnd(9,17);const a=rank.indexOf(k);const q=Math.random();fireItem(k,q<.42?'nesquik':q<.68&&a>0?'galleta':q<.92?'gamba':'tarta')}}
      if(!k.fin&&k.prog>=LAPS*L)k.fin=t-t0}
    if(go&&!me.fin&&rank[0]===me&&(zap-=dt)<0){zap=26;fireItem(ks[1],'zapatilla')}
    // choques entre karts
    for(let a=0;a<8;a++)for(let b=a+1;b<8;b++){const p=ks[a],q=ks[b];let d=((p.prog-q.prog)%L+L*1.5)%L-L/2,l=p.lat-q.lat;if(Math.abs(d)<2&&Math.abs(l)<1.45){const s=(l>=0?1:-1)*(1.45-Math.abs(l));if(p===me){const r=tr.r[me.i];me.x+=r.x*s*.6;me.z+=r.z*s*.6;q.lat-=s*.5;if(p.star)hit(q,me);else if(q.star)hit(p,q);else if(!p.bk||t-p.bk>.5){p.bk=t;audio.sfx('bounce')}}else{p.lat+=s*.5;q.lat-=s*.5;if(p.star)hit(q,p);if(q.star)hit(p,q)}p.lat=clamp(p.lat,-9,9);q.lat=clamp(q.lat,-9,9)}}
    // cajas
    if(rolling){rolling-=dt;const ks2=Object.keys(ic);H('#it').innerHTML=`<img src="${ic[ks2[(t*14|0)%5]]}" width="58" height="58" style="border-radius:12px" alt="">`;if((t*14|0)!==((t-dt)*14|0))audio.sfx('tick');if(rolling<=0){rolling=0;const a=rank.indexOf(me);setItem(a===0?pick(['gamba','gamba','nesquik']):a<4?pick(['galleta','galleta','nesquik','gamba','zapatilla']):pick(['nesquik','galleta','zapatilla','tarta','tarta']));hint(NOM[item],1600)}}
    for(const b of boxes){b.t=Math.max(0,b.t-dt);b.m.visible=!b.t;b.m.rotation.set(t*.9,t*1.3+b.lat,0);if(b.t)continue;for(const k of ks){let d=S(k)-b.s;if(Math.abs(d)<1.6&&Math.abs(k.lat-b.lat)<1.5){b.t=2.5;const p=b.m.position;fire.burst(14,p.x,p.y,p.z,{color:pick([0xff66aa,0x66ddff,0xffdd55]),spread:5,size:.35,end:.05,life:.5});if(k===me&&!item&&!rolling){rolling=1;audio.sfx('box')}break}}}
    for(let i=traps.length;i--;){const q=traps[i];q.t+=dt;q.m.rotation.y=t*2;let del=q.t>40;for(const k of ks)if((k!==q.k||q.t>1)&&Math.abs(S(k)-q.s)<1.3&&Math.abs(k.lat-q.lat)<1.2){hit(k,q.k);del=1;break}if(del){scene.remove(q.m);traps.splice(i,1)}}
    for(let i=shots.length;i--;){const q=shots[i];q.t+=dt;q.prog+=(q.v+(q.tg?q.tg.v*.2:0))*dt;if(q.tg){const d=q.tg.prog-q.prog;q.lat=damp(q.lat,q.tg.lat,d<25?9:3,dt);if(q.y)q.y=d<16?Math.max(.6,d*.35):damp(q.y,5,2,dt)}const p=tr.at(q.prog,q.lat);q.m.position.set(p.x,p.y+q.y+.2,p.z);q.m.rotation.set(q.y?t*14:0,t*13,0);smoke.add(p.x,p.y+q.y+.5,p.z,{size:.25,life:.35,a:.4});let del=q.t>7;
      for(const k of ks){if(k===q.k||(q.y&&k!==q.tg))continue;if(Math.abs(k.prog-q.prog)<2&&Math.abs(k.lat-q.lat)<1.6){if(hit(k,q.k,!!q.y)&&q.k===me&&q.y)g.trophy('kart2');del=1;break}}if(q.tg&&q.prog>q.tg.prog+4)del=1;if(del){scene.remove(q.m);shots.splice(i,1)}}
    // clasificación
    rank=ks.slice().sort((a,b)=>(a.fin&&b.fin)?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog);const pos=rank.indexOf(me)+1;
    if(go&&!me.fin&&pos>lastPos&&t-t0>4&&Math.random()<.6){const w=rank[pos-2];if(!me.stun)say(w.p.n,FRASES.pasa[w.id],css(w.p.c))}lastPos=pos;
    if((t*10|0)!==((t-dt)*10|0)){H('#pos').innerHTML=pos+'<sup>º</sup>';H('#lap').textContent=`Vuelta ${clamp(Math.floor(me.prog/L)+1,1,LAPS)}/${LAPS}`;map.draw(rank.slice().reverse().map(k=>{const p=wx(k);return{x:p.x,z:p.z,c:css(k.p.c),me:k===me}}).sort((a,b)=>a.me-b.me))}
    // colocar mallas
    for(const k of ks){const m=k.m;let h;if(k===me){m.position.set(me.x,me.y+Math.sin((me.hop||0)/.22*Math.PI)*.45,me.z);h=me.h-(me.slip||0)*1.15;m.W[0].g.rotation.y=m.W[1].g.rotation.y=-input.x*.45}else{const p=tr.at(k.prog,k.lat),d=tr.dir(k.prog);m.position.set(p.x,p.y,p.z);h=Math.atan2(d.x,d.z)-clamp(((k.gl||0)-k.lat)*.05,-.25,.25);k.y=p.y}
      if(k.stun)h+=k.stun*12;m.rotation.y=h;m.rotation.x=-Math.asin(clamp(tr.dir(k.prog).y,-.5,.5));m.rotation.z=k===me?damp(m.rotation.z,input.x*.05*(k.v/28),8,dt):0;const sq=k.star?1.12+Math.sin(t*20)*.05:1;m.scale.setScalar(sq);for(const w of m.W)w.v.rotation.x+=k.v*dt/.3;m.children[0].position.y=Math.sin(t*38+k.wob)*.008;
      if(k.boost>0||k.star>0){const a=h;for(const s of[-.28,.28])fire.add(m.position.x-Math.sin(a)*1.35+Math.cos(a)*s,m.position.y+.5,m.position.z-Math.cos(a)*1.35-Math.sin(a)*s,{color:k.star?new T.Color().setHSL(t*1.5%1,1,.6):pick([0xff8a20,0xffd060]),size:.55,end:.05,life:.22,vy:.6,spread:.7})}}
    if(me.dr){const c=me.ch>1.7?0xff8420:me.ch>.75?0x4aa8ff:0xffffff,h=me.m.rotation.y;for(const s of[-.66,.66]){const X=me.x-Math.sin(h)*.8+Math.cos(h)*s,Z=me.z-Math.cos(h)*.8-Math.sin(h)*s;smoke.add(X,me.y+.15,Z,{size:.35,end:1.2,life:.4,a:.35,vy:.7});if(me.ch>.75)fire.burst(2,X,me.y+.15,Z,{color:c,size:.2,end:.02,spread:2.6,life:.25,vy:1.5})}}
    if(off&&me.v>6)smoke.add(me.x,me.y+.2,me.z,{color:0xd8c08c,size:.5,end:1.6,life:.5,a:.5,spread:.8,vy:.6});
    // cámara
    shake=Math.max(0,shake-dt);camH+=angDiff(camH,me.h)*(1-Math.exp(-6.5*dt));const cd2=5.3+(me.boost?1:0),f=me.fin?t*.35:0,ch=camH+f*(me.fin?1:0);
    if(phase==='pre'){const q=clamp(cd/3.6,0,1);camera.position.set(me.x+Math.sin(q*2.6+Math.PI)*(cd2+q*6),me.y+2.5+q*3,me.z+Math.cos(q*2.6+Math.PI)*(cd2+q*6));camera.lookAt(me.x,me.y+1.25,me.z+lerp(4,0,q))}
    else{camera.position.set(me.x-Math.sin(ch)*cd2,me.y+2.55+rnd(-shake,shake)*.35,me.z-Math.cos(ch)*cd2);camera.lookAt(me.x+Math.sin(ch)*4,me.y+1.2+rnd(-shake,shake)*.3,me.z+Math.cos(ch)*4)}
    fov(camera,damp(this.f||62,62+(me.boost?15:0)+me.v*.12,5,dt));this.f=damp(this.f||62,62+(me.boost?15:0)+me.v*.12,5,dt);
    env.follow(me,Math.sin(camH)*16,Math.cos(camH)*16);sea.tick(t);flag(t);fire.update(dt);smoke.update(dt);
    eng??=audio.loop('engine');eng.set(62+me.v*5.2+(me.boost?40:0),me.fin?.05:.085,500+me.v*36);
    skid??=audio.loop('skid');skid.set(1500,me.dr?.12:0)}
  let skid;
  function finish(t){me.fin=t-t0;const ord=ks.slice().sort((a,b)=>a.fin&&b.fin?a.fin-b.fin:a.fin?-1:b.fin?1:b.prog-a.prog),p=ord.indexOf(me)+1;msg(p===1?'¡CAMPEÓN!':p<=3?'¡PODIO!':'META',p<=3?'y':'',1700);for(let i=0;i<60;i++)fire.add(me.x+rnd(-6,6),me.y+rnd(3,8),me.z+rnd(4,20),{color:new T.Color().setHSL(rnd(),.9,.6),size:.3,end:.25,life:2,gravity:3,spread:2});g.best('kart',-p,`${p}º`);
    g.end({t:p===1?'¡Primero! A los 40 y como una bala':p<=3?`${p}º. Al podio, machote`:`${p}º. Era por no humillar`,sub:p===1?'Toda la familia exige control antidopaje de Nesquik.':`Ha ganado ${ord[0].p.n} y lo va a recordar hasta que cumplas 80.`,win:p===1,rows:ord.slice(0,5).map((k,i)=>[`${i+1}º ${k.p.n}`,k===me?'tú':'']),delay:2600})}
  return{scene,camera,update,me,ks,tr,get rank(){return rank},give:setItem,start(){msg('SÚPER TETE KART<small>Paseo de Blanes, 3 vueltas</small>','y',900)}};
}
