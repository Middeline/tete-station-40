// Capítulo 2: Tank Battles. Una batalla de tanques sobre una maqueta de guerra.
import * as T from 'three';
import {input,setInput,audio,msg,hint,say,Particles,boom,fov,rnd,pick,clamp,damp,angDiff,seeded} from './core.js';
import {sky,tex,std,label,trees,rockGeo,V} from './world.js';
import {FAM,tank,B,css} from './gente.js';
const MAPS=[[
'####################',
'#........c.........#',
'#..e.....c......e..#',
'#....##......##....#',
'#.cc.#...cc...#.cc.#',
'#........##........#',
'#..o.....##.....o..#',
'#........##........#',
'#.cc.#...cc...#.cc.#',
'#....##......##....#',
'#.........p........#',
'#.....c........c...#',
'####################'],[
'####################',
'#e.....c....c.....e#',
'#..##..c....c..##..#',
'#..#............#..#',
'#.....o..e...o.....#',
'#ccc....####....ccc#',
'#.......#..........#',
'#ccc....#.......ccc#',
'#.....o......o.....#',
'#..#............#..#',
'#..##..c.p..c..##..#',
'#......c....c......#',
'####################'],[
'####################',
'#..................#',
'#..cc....e.....cc..#',
'#..c..o......o..c..#',
'#......##..##......#',
'#.e....c....c....e.#',
'#......c....c......#',
'#..o...##..##...o..#',
'#..................#',
'#..c....cccc....c..#',
'#..cc....p.....cc..#',
'#..................#',
'####################']];
const ROUNDS=[{t:'Primer plato',w:['richi','oli']},{t:'Segundo plato',w:['hugo','carol','tata']},{t:'Postre: Mamá',w:['mama','blanca','hugo']}];
const DIF={richi:[1.15,.2,3.0],oli:[1,.14,3.5],hugo:[.85,.1,3.6],carol:[.95,.13,3.4],tata:[.95,.11,2.9],blanca:[.95,.12,3.3],mama:[.62,.07,2.5]}; // recarga, error, velocidad
const HOLA={richi:'¡Yo me quedo de cebo, tranquilos!',oli:'¡Te vas a enterar, Tete!',hugo:'¡Me pido el mando bueno!',carol:'¡Hoy no soy el cebo!',tata:'¡El que pierda, recoge la mesa!',mama:'¡Ni partida ni nada, A CENAR!',blanca:'¡Van gambas!'};
const ADIOS={richi:'¡Sabía que era el cebo!',oli:'¡Revancha!',hugo:'¡Se me ha ido el wifi!',carol:'¡Esto lo cuento en el álbum!',tata:'¡Con lo que yo te he querido!',mama:'¡Pues sin postre!',blanca:'¡Han sido las gambas!'};
const C=2.2,W=20,HH=13;
export async function create(g){
  const scene=new T.Scene(),camera=new T.PerspectiveCamera(42,1,.5,400);
  const env=sky(scene,{top:0x4a7fc0,mid:0xb9cfe0,low:0xf0dcb8,sun:[-.5,.8,.42],sunCol:0xffe6bd,sunI:3.6,clouds:.4,amb:.6,fog:[0xe4d2b0,60,190],shadow:27});
  const gm=std(tex.sand(),26,{color:0xd9bd92});const gr=new T.Mesh(new T.PlaneGeometry(260,260),gm);gr.rotation.x=-Math.PI/2;gr.receiveShadow=true;scene.add(gr);
  // alrededores
  const r=seeded(3),rk=std(tex.rock(),1,{color:0xe0bd8c});for(let i=0;i<34;i++){const a=i/34*6.28+r(.1),d=37+r(26),s=3+r(8);const m=new T.Mesh(rockGeo(i,s,s*(.7+r(.9)),s,3),rk);m.position.set(Math.cos(a)*d*1.15,-.6,Math.sin(a)*d);m.castShadow=true;scene.add(m)}
  const pl=[];for(let i=0;i<40;i++){const a=r(6.28),d=27+r(12);pl.push([Math.cos(a)*d*1.2,0,Math.sin(a)*d,5+r(3)])}trees(scene,'cipres',pl.slice(0,14));trees(scene,'pino',pl.slice(14));
  const smoke=new Particles(scene,420),fire=new Particles(scene,320,true);
  const world=new T.Group();scene.add(world);
  const px=i=>(i-W/2+.5)*C,pz=j=>(j-HH/2+.5)*C,ci=x=>Math.floor(x/C+W/2),cj=z=>Math.floor(z/C+HH/2);
  let grid=[],crates=[],tanks=[],shells=[],pows=[],marks=[],me,round=0,phase='intro',pt=0,lives=3,shake=0,kills=0,bank=0,t0=0;
  const bt=std(tex.brick(),1),ct=std(tex.wood(),1),cap=std(tex.conc(),1);const shellG=(()=>{const b=new B();b.cyl(.11,.13,.34,0xd8a23c,0,0,0,{rx:Math.PI/2,m:.7,r:.3});b.sph(.115,0x8a3a1c,0,0,.17,{r:.4});return b.mesh()})();
  const markM=new T.MeshBasicMaterial({color:0x1c140c,transparent:true,opacity:.5,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2}),markG=new T.CircleGeometry(1.1,14);
  const trackI=new T.InstancedMesh(new T.PlaneGeometry(.42,.2).rotateX(-Math.PI/2),new T.MeshBasicMaterial({color:0x5a4630,transparent:true,opacity:.35,depthWrite:false}),600);trackI.frustumCulled=false;scene.add(trackI);let tn=0;const tq=new T.Object3D();for(let i=0;i<600;i++){tq.position.y=-9;tq.updateMatrix();trackI.setMatrixAt(i,tq.matrix)}
  g.hud.innerHTML=`<div class="tl"><div class="med" id="rd"></div><div class="peq" id="vi"></div><div class="barra" style="margin-top:6px;width:150px"><i id="hp"></i></div></div><div class="tc med" id="en"></div>`;const H=q=>g.hud.querySelector(q);
  const solid=(i,j)=>i<0||j<0||i>=W||j>=HH||grid[j][i]>0;
  function mkTank(id,x,z,foe){const p=FAM[id],m=tank(id==='tete'?0x4f6b3a:p.c,{who:p});const boss=id==='mama';const s=boss?1.3:.88;m.scale.setScalar(s);m.position.set(x,0,z);world.add(m);const l=label(p.n,id==='tete'?'#b8ffb0':css(new T.Color(p.c).lerp(new T.Color(1,1,1),.45)),1.05);l.position.y=3.5/s*.95+(boss?.2:0);l.scale.multiplyScalar(1/s);m.add(l);
    const t={id,p,m,x,z,h:foe?Math.PI:0,a:foe?Math.PI:0,hp:boss?4:foe?(round?2:1):4,mx:boss?4:foe?(round?2:1):4,cd:foe?rnd(1.4,2.4):0,foe,boss,r:boss?1.15:.82,v:0,path:[],inv:0,tri:0,rec:0,d:0,think:0};tanks.push(t);return t}
  function load(n){round=n;while(world.children.length)world.remove(world.children[0]);tanks=[];shells.length=0;pows.length=0;crates=[];const M=MAPS[n];grid=M.map(q=>[...q].map(c=>c==='#'?1:c==='c'?2:c==='o'?3:0));let es=[],ps;const walls=[];
    M.forEach((q,j)=>[...q].forEach((c,i)=>{if(c==='#')walls.push([i,j]);if(c==='e')es.push([i,j]);if(c==='p')ps=[i,j];
      if(c==='c'){const m=new T.Mesh(new T.BoxGeometry(C*.92,C*.86,C*.92),ct);m.position.set(px(i),C*.43,pz(j));m.rotation.y=rnd(-.05,.05);m.castShadow=m.receiveShadow=true;world.add(m);crates.push({m,i,j,hp:2})}
      if(c==='o'){const b=new B();for(let k=0;k<3;k++)b.box(.3,3,.3,0x4a4038,0,.95,0,{rz:k===2?0:(k?.95:-.95),rx:k===2?1.2:.4*(k?1:-1),r:.5,m:.6});const m=b.mesh();m.position.set(px(i),0,pz(j));world.add(m)}}));
    const I=new T.InstancedMesh(new T.BoxGeometry(C,1.7,C),bt,walls.length),K=new T.InstancedMesh(new T.BoxGeometry(C*1.04,.22,C*1.04),cap,walls.length),q=new T.Object3D();walls.forEach(([i,j],k)=>{q.position.set(px(i),.85,pz(j));q.updateMatrix();I.setMatrixAt(k,q.matrix);q.position.y=1.78;q.updateMatrix();K.setMatrixAt(k,q.matrix)});I.castShadow=I.receiveShadow=K.castShadow=K.receiveShadow=true;world.add(I,K);
    me=mkTank('tete',px(ps[0]),pz(ps[1]),0);ROUNDS[n].w.forEach((id,k)=>mkTank(id,px(es[k%es.length][0]),pz(es[k%es.length][1]),1));phase='intro';pt=2.1;msg(ROUNDS[n].t+`<small>Ronda ${n+1} de 3</small>`,'y',1700);audio.sfx('beep');hud()}
  function hud(){H('#rd').textContent=`Ronda ${round+1}/3`;H('#vi').textContent=`Vidas: ${lives}`;H('#hp').style.width=clamp(me.hp/me.mx*100,0,100)+'%';H('#hp').style.background=me.hp>1?'#7be06a':'#ff4b3e';H('#en').textContent='Quedan '+tanks.filter(t=>t.foe).length}
  function los(ax,az,bx,bz,crate=1){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.5);for(let k=1;k<n;k++){const i=ci(ax+(bx-ax)*k/n),j=cj(az+(bz-az)*k/n);const c=grid[j]?.[i];if(c===1||(crate&&c===2))return false}return true}
  function path(t,gi,gj){const si=ci(t.x),sj=cj(t.z),pv=new Map(),Q=[[si,sj]];pv.set(si+sj*W,-1);while(Q.length){const[i,j]=Q.shift();if(i===gi&&j===gj){const o=[];let k=gi+gj*W;while(k!==-1){o.unshift([k%W,k/W|0]);k=pv.get(k)}return o.slice(1)}for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){const x=i+a,y=j+b;if(!solid(x,y)&&!pv.has(x+y*W)){pv.set(x+y*W,i+j*W);Q.push([x,y])}}}return[]}
  function collide(t){for(let j=cj(t.z)-1;j<=cj(t.z)+1;j++)for(let i=ci(t.x)-1;i<=ci(t.x)+1;i++)if(solid(i,j)){const hx=clamp(t.x,px(i)-C/2,px(i)+C/2),hz=clamp(t.z,pz(j)-C/2,pz(j)+C/2);let dx=t.x-hx,dz=t.z-hz;const d=Math.hypot(dx,dz)||.001;if(d<t.r){t.x+=dx/d*(t.r-d);t.z+=dz/d*(t.r-d)}}for(const o of tanks)if(o!==t){const dx=t.x-o.x,dz=t.z-o.z,d=Math.hypot(dx,dz)||.01,m=t.r+o.r;if(d<m){t.x+=dx/d*(m-d)*.6;t.z+=dz/d*(m-d)*.6}}}
  function shoot(t){const n=t.tri>0||t.boss?[-.2,0,.2]:[0];for(const o of n){const a=t.a+o,s=t.boss?1.3:.88,m=shellG.clone();const L=1.95*s;const x=t.x+Math.sin(a)*L,z=t.z+Math.cos(a)*L;if(grid[cj(z)]?.[ci(x)]===1&&n.length>1)continue;world.add(m);shells.push({m,x:t.x+Math.sin(a)*.8,z:t.z+Math.cos(a)*.8,a,t:0,b:0,own:t,v:t.foe?10.5:16})}
    const x=t.x+Math.sin(t.a)*1.9,z=t.z+Math.cos(t.a)*1.9;fire.burst(7,x,1.05,z,{color:0xffb040,spread:1.4,size:.8,end:.1,life:.16,a:1});smoke.burst(5,x,1.05,z,{color:0xd8cfc0,spread:1.2,size:.4,end:1.5,life:.6,a:.5});t.rec=.22;audio.sfx('cannon',t.foe?.5:.9)}
  function hurt(t,s){if(t.inv>0)return;t.hp--;t.inv=t.foe?.1:1.1;boom(fire,smoke,t.x,1,t.z,t.hp<=0?1.5:.6);audio.sfx(t.hp<=0?'boom':'crash');shake=t.hp<=0?.5:.25;
    if(t.hp<=0){world.remove(t.m);tanks.splice(tanks.indexOf(t),1);const m=new T.Mesh(markG,markM);m.rotation.x=-Math.PI/2;m.position.set(t.x,.03,t.z);world.add(m);if(t.foe){kills++;if(s?.b&&s.own===me){bank++;g.trophy('tanks2')}say(t.p.n,ADIOS[t.id],css(t.p.c));if(Math.random()<.55)drop(t.x,t.z);if(!tanks.some(q=>q.foe)){phase='won';pt=2;msg('¡Recogida la mesa!','g',1500)}}else{lives--;phase='dead';pt=2;msg(lives>0?'¡Te han dado!':'Fregando platos','r',1700)}}hud()}
  function drop(x,z){const tp=pick(['pizza','tri']);const b=new B();if(tp==='pizza'){b.cyl(.6,.6,.1,0xe0a045,0,0,0,{d:24});b.cyl(.52,.52,.04,0xffd166,0,.06,0,{d:24});for(let i=0;i<6;i++)b.cyl(.09,.09,.03,0xc0301c,Math.cos(i*2.4)*.13*Math.sqrt(i+.3)*1.1,.09,Math.sin(i*2.4)*.13*Math.sqrt(i+.3)*1.1)}else for(const q of[-.25,0,.25]){b.cyl(.09,.1,.6,0xd8a23c,q,0,0,{m:.7,r:.3});b.sph(.09,0xb03018,q,.3,0)}const m=b.mesh();m.position.set(x,.9,z);world.add(m);pows.push({m,x,z,tp})}
  setInput({stick:1,rstick:1});
  function update(dt,t){t0+=dt;
    if(phase!=='play'){pt-=dt;if(pt<=0){if(phase==='intro'){phase='play';const w=ROUNDS[round].w[0];say(FAM[w].n,HOLA[w],css(FAM[w].c));if(!round)hint('Izquierda: mover. Derecha: apuntar y disparar',5000)}
        else if(phase==='won'){if(round<2)load(round+1);else{phase='fin';g.trophy('tanks');g.end({t:'Último en la mesa',sub:'Mamá dice que muy bien, pero que la cena se ha enfriado.',win:1,rows:[['Tanques destruidos',kills],['Con rebote',bank],['Vidas que sobran',lives]],delay:200});g.best('tanks',lives,`${lives} vidas`)}}
        else if(phase==='dead'){if(lives>0){load(round)}else{phase='fin';g.end({t:'Te toca fregar',sub:'Ronda '+(round+1)+' de 3. Richi pide que le dejes ganar otra.',rows:[['Tanques destruidos',kills]],delay:200})}}}}
    const play=phase==='play';
    for(const q of tanks.slice()){q.inv=Math.max(0,q.inv-dt);q.cd-=dt;q.rec=Math.max(0,q.rec-dt);q.tri=Math.max(0,q.tri-dt);let mx=0,mz=0,sp=5.4;
      if(!q.foe){if(play){mx=input.x;mz=input.y;const l=Math.hypot(mx,mz);if(l<.15)mx=mz=0;if(input.rdown&&Math.hypot(input.rx,input.ry)>.25){q.aim=Math.atan2(input.rx,input.ry);if(q.cd<=0&&Math.abs(angDiff(q.a,q.aim))<.25){shoot(q);q.cd=.55}}else if(input.b.a){let b=null,bd=1e9;for(const e of tanks)if(e.foe){const d=Math.hypot(e.x-q.x,e.z-q.z);if(d<bd){bd=d;b=e}}if(b){q.aim=Math.atan2(b.x-q.x,b.z-q.z);if(q.cd<=0&&Math.abs(angDiff(q.a,q.aim))<.15){shoot(q);q.cd=.55}}}else if(l>.15&&!input.rdown)q.aim=q.aim??q.h}
        q.a+=clamp(angDiff(q.a,q.aim??0),-9*dt,9*dt)}
      else if(play&&me.hp>0){const D=DIF[q.id];sp=D[2];q.think-=dt;const see=los(q.x,q.z,me.x,me.z),dist=Math.hypot(me.x-q.x,me.z-q.z);if(q.think<=0||!q.path.length){q.think=rnd(1.6,3);for(let k=0;k<14;k++){const near=q.id!=='richi'||see;const i=clamp(ci(me.x)+Math.round(rnd(-6,6)),1,W-2),j=clamp(cj(me.z)+Math.round(rnd(-5,5)),1,HH-2);if(!solid(i,j)&&Math.hypot(px(i)-me.x,pz(j)-me.z)>4.5){q.path=path(q,i,j);if(q.path.length)break}}}
        if(q.path.length){const[i,j]=q.path[0],dx=px(i)-q.x,dz=pz(j)-q.z,l=Math.hypot(dx,dz);if(l<.3)q.path.shift();else{mx=dx/l;mz=dz/l}}
        // esquiva
        for(const s of shells)if(!s.own.foe){const dx=q.x-s.x,dz=q.z-s.z,f=dx*Math.sin(s.a)+dz*Math.cos(s.a),l=dx*Math.cos(s.a)-dz*Math.sin(s.a);if(f>0&&f<7&&Math.abs(l)<1.1&&q.id!=='richi'){const sg=l>=0?1:-1;mx=Math.cos(s.a)*sg;mz=-Math.sin(s.a)*sg}}
        const ta=Math.atan2(me.x-q.x+(me.vx||0)*dist/14,me.z-q.z+(me.vz||0)*dist/14);q.a+=clamp(angDiff(q.a,see?ta:q.h),-2.8*dt,2.8*dt);if(see&&q.cd<=0&&Math.abs(angDiff(q.a,ta))<.2){const o=q.a;q.a+=rnd(-1,1)*D[1];shoot(q);q.a=o;q.cd=D[0]*rnd(1.3,2.1)*(round?1:1.35)}}
      const l=Math.min(1,Math.hypot(mx,mz));const ox=q.x,oz=q.z;if(l>.1){const w=Math.atan2(mx,mz);let d=angDiff(q.h,w),rev=1;if(Math.abs(d)>Math.PI*.62){d=angDiff(q.h,w+Math.PI);rev=-1}q.h+=clamp(d,-6.5*dt,6.5*dt);q.v=damp(q.v,sp*l*rev*Math.max(0,Math.cos(d)),9,dt)}else q.v=damp(q.v,0,11,dt);
      q.x+=Math.sin(q.h)*q.v*dt;q.z+=Math.cos(q.h)*q.v*dt;collide(q);q.vx=(q.x-ox)/(dt||1);q.vz=(q.z-oz)/(dt||1);q.d+=Math.abs(q.v)*dt;if(q.d>.24){q.d=0;for(const s of[-.72,.72]){tq.position.set(q.x+Math.cos(q.h)*s,.02,q.z-Math.sin(q.h)*s);tq.rotation.y=q.h;tq.updateMatrix();trackI.setMatrixAt(tn=(tn+1)%600,tq.matrix)}trackI.instanceMatrix.needsUpdate=true;if(Math.random()<.5)smoke.add(q.x-Math.sin(q.h)*1.2,.2,q.z-Math.cos(q.h)*1.2,{color:0xd9c29a,size:.5,end:1.5,life:.6,a:.3,vy:.4})}
      q.m.position.set(q.x,0,q.z);q.m.rotation.y=q.h;q.m.rotation.x=-q.v*.006+Math.sin(t*22)*.003;q.m.t.rotation.y=q.a-q.h;q.m.t.position.z=-q.rec*.8;if(q.m.hd)q.m.hd.rotation.y=Math.sin(t*1.7+q.cd)*.35;q.m.visible=q.inv<=0||q.foe||(t*14|0)%2===0;if(q.hp===1&&q.mx>1&&Math.random()<.25)smoke.add(q.x,1.4,q.z,{color:0x444444,size:.4,end:1.6,life:1,a:.5,vy:1.6})}
    for(let k=shells.length;k--;){const s=shells[k];s.t+=dt;let dead=s.t>4;for(let st=0;st<2&&!dead;st++){const nx=s.x+Math.sin(s.a)*s.v*dt/2,nz=s.z+Math.cos(s.a)*s.v*dt/2,c=grid[cj(nz)]?.[ci(nx)];
        if(c===1||c===2){if(c===2){const q=crates.find(q=>q.i===ci(nx)&&q.j===cj(nz));q.hp--;smoke.burst(6,nx,1,nz,{color:0x9a6a38,spread:3,size:.3,end:.5,life:.6,gravity:7});if(!q.hp){world.remove(q.m);grid[q.j][q.i]=0;crates.splice(crates.indexOf(q),1);smoke.burst(16,q.m.position.x,.9,q.m.position.z,{color:0x9a6a38,spread:4,size:.45,end:.3,life:.8,gravity:9,vy:3});audio.sfx('crash',.6)}dead=1;break}
          if(s.b>=1){dead=1;break}s.b++;const hx=ci(nx)!==ci(s.x)&&grid[cj(s.z)]?.[ci(nx)]===1,hz=cj(nz)!==cj(s.z)&&grid[cj(nz)]?.[ci(s.x)]===1;let vx=Math.sin(s.a),vz=Math.cos(s.a);if(hx||!hz)vx*=-1;if(hz||!hx)vz*=-1;if(hx&&!hz)vz=Math.cos(s.a);if(hz&&!hx)vx=Math.sin(s.a);s.a=Math.atan2(vx,vz);fire.burst(6,s.x,1,s.z,{color:0xffd080,spread:3,size:.18,end:.02,life:.25});audio.sfx('bounce')}
        else{s.x=nx;s.z=nz}}
      for(const q of tanks)if(!dead&&(q!==s.own||s.b>0)&&!(q.foe&&s.own.foe)&&Math.hypot(q.x-s.x,q.z-s.z)<q.r+.15){if(phase==='play'||q.foe)hurt(q,s);dead=1}
      for(const o of shells)if(!dead&&o!==s&&o.own!==s.own&&Math.hypot(o.x-s.x,o.z-s.z)<.35){dead=1;o.t=9}
      s.m.position.set(s.x,1.02,s.z);s.m.rotation.y=s.a;if(Math.random()<.7)smoke.add(s.x,1.02,s.z,{size:.16,end:.5,life:.4,a:.4});if(dead){world.remove(s.m);shells.splice(k,1);fire.burst(8,s.x,1,s.z,{color:0xffa040,spread:2.4,size:.5,end:.05,life:.25})}}
    for(let k=pows.length;k--;){const q=pows[k];q.m.rotation.y=t*2;q.m.rotation.x=.4;q.m.position.y=1+Math.sin(t*3)*.15;if(Math.hypot(q.x-me.x,q.z-me.z)<1.5&&me.hp>0){world.remove(q.m);pows.splice(k,1);audio.sfx('box');if(q.tp==='pizza'){me.hp=me.mx;hint('Pizza: vida al máximo',1800)}else{me.tri=10;hint('Disparo triple',1800)}hud()}}
    shake=Math.max(0,shake-dt);const asp=innerWidth/innerHeight,back=asp>1?19:24,cx=clamp(me.x,-12,12)*(asp>1?.62:.95),cz=clamp(me.z,-10,10)*.62;if(this.cx===undefined){this.cx=cx;this.cz=cz;this.k=1.8}this.k=damp(this.k,1,2.2,dt);this.cx=damp(this.cx,cx,4,dt);this.cz=damp(this.cz,cz,4,dt);camera.position.set(this.cx+rnd(-shake,shake),23*this.k*(asp>1?.86:1.05),this.cz+back*this.k*.74+rnd(-shake,shake));camera.lookAt(this.cx,0,this.cz-1);fov(camera,42);env.follow(V());smoke.update(dt);fire.update(dt);
    eng??=audio.loop('engine');eng.set(38+Math.abs(me.v)*5,play?.05+Math.abs(me.v)*.006:0,260)}
  let eng;load(0);
  return{scene,camera,update,get me(){return me},get tanks(){return tanks},get phase(){return phase},get round(){return round},load};
}
