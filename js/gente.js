// La familia y los vehículos. Todo se modela por código y se funde en una sola malla por pieza.
import * as T from 'three';
import {mergeGeometries,mergeVertices,toCreasedNormals} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const FAM={
  tete:{n:'Tete',c:0xd61f26,skin:0xd8a27c,hair:0x17120f,style:'short',beard:1,glasses:0x111111,top:0x24345c,leg:0x3b3a38},
  mama:{n:'Mamá',c:0xe64a9b,skin:0xd19a74,hair:0x2a1a14,style:'bob',glasses:0x141414,dark:1,top:0xc23a78,leg:0x2b2b38,lips:1},
  hugo:{n:'Hugo',c:0x1fa24a,skin:0xd09a72,hair:0x15110e,style:'short',goatee:1,top:0x4d7fa8,leg:0x2c3a52},
  tata:{n:'Tata',c:0x7b3fc4,skin:0xe0b190,hair:0x3a251a,style:'bun',glasses:0x5a2a2a,top:0x222226,leg:0x34343c,lips:1},
  richi:{n:'Richi',c:0x2369d6,skin:0xe4b596,hair:0x9b958c,style:'crop',glasses:0x8a8f96,top:0x5b6b7c,leg:0x33405a},
  carol:{n:'Carol',c:0xf2b705,skin:0xdba783,hair:0x24170f,style:'bun',glasses:0xb08a4a,top:0x1f8a86,leg:0x1c1c1f,lips:1},
  oli:{n:'Oli',c:0xf26b1d,skin:0xdda985,hair:0x4a2c1a,style:'long',top:0x2f7d46,leg:0x5a7fae,lips:1},
  blanca:{n:'Blanca',c:0xf0f0ee,skin:0xd9a47f,hair:0x1c1310,style:'curly',top:0xece7dc,leg:0x35557a,lips:1}
};
export const RIV=['mama','hugo','tata','richi','carol','oli','blanca'];
export const css=c=>'#'+new T.Color(c).getHexString();

let VM;export function vmat(){if(VM)return VM;VM=new T.MeshStandardMaterial({vertexColors:true});VM.onBeforeCompile=s=>{s.vertexShader='attribute vec2 rm;varying vec2 vRM;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvRM=rm;');
  s.fragmentShader='varying vec2 vRM;\n'+s.fragmentShader.replace('#include <roughnessmap_fragment>','float roughnessFactor=vRM.x;').replace('#include <metalnessmap_fragment>','float metalnessFactor=max(vRM.y,0.);').replace('#include <emissivemap_fragment>','if(vRM.y<0.)totalEmissiveRadiance+=vColor.rgb*(-vRM.y);')};
  VM.dispose=()=>{};return VM}
// Constructor de piezas: b.box(...), b.sph(...), etc. y al final b.mesh()
export class B{
  constructor(){this.g=[];this.q=new T.Object3D()}
  add(g,c,x=0,y=0,z=0,o={}){g=g.index?g.toNonIndexed():g.clone();for(const k in g.attributes)if(k!=='position'&&k!=='normal')g.deleteAttribute(k);const q=this.q;q.position.set(x,y,z);q.rotation.set(o.rx||0,o.ry||0,o.rz||0,o.ord||'YXZ');q.scale.set(...(o.s?(Array.isArray(o.s)?o.s:[o.s,o.s,o.s]):[1,1,1]));q.updateMatrix();g.applyMatrix4(q.matrix);
    const n=g.attributes.position.count,C=new Float32Array(n*3),R=new Float32Array(n*2),k=new T.Color(c);for(let i=0;i<n;i++){C.set([k.r,k.g,k.b],i*3);R[i*2]=o.r??.65;R[i*2+1]=o.e?-o.e:o.m||0}g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('rm',new T.BufferAttribute(R,2));this.g.push(g);return this}
  box(w,h,d,c,x,y,z,o={}){return this.add(o.sharp?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,2,Math.min(w,h,d)*(o.b??.25)),c,x,y,z,o)}
  sph(r,c,x,y,z,o={}){return this.add(new T.SphereGeometry(r,o.d||16,(o.d||16)*.7|0,0,Math.PI*2,o.t0||0,o.t1||Math.PI),c,x,y,z,o)}
  cyl(a,b,h,c,x,y,z,o={}){return this.add(new T.CylinderGeometry(a,b,h,o.d||14),c,x,y,z,o)}
  cap(r,l,c,x,y,z,o={}){return this.add(new T.CapsuleGeometry(r,l,4,o.d||10),c,x,y,z,o)}
  tor(r,t,c,x,y,z,o={}){return this.add(new T.TorusGeometry(r,t,o.d2||8,o.d||20,o.arc||Math.PI*2),c,x,y,z,o)}
  tube(a,b,r,c,o={}){const A=new T.Vector3(...a),Bv=new T.Vector3(...b),L=A.distanceTo(Bv),g=new T.CylinderGeometry(r,o.r2??r,L,8);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),Bv.clone().sub(A).normalize()));const m=A.add(Bv).multiplyScalar(.5);return this.add(g,c,m.x,m.y,m.z,o)}
  ext(pts,w,c,x,y,z,o={}){const s=new T.Shape(pts.map(p=>new T.Vector2(...p)));const bv=o.bv??.05;const g=new T.ExtrudeGeometry(s,{depth:w-bv*2,bevelEnabled:bv>0,bevelSize:bv,bevelThickness:bv,bevelSegments:3,curveSegments:6});g.translate(0,0,-w/2+bv);g.rotateY(-Math.PI/2);return this.add(o.crease?toCreasedNormals(g,o.crease):g,c,x,y,z,o)}
  mesh(mat){const m=new T.Mesh(mergeGeometries(this.g),mat||vmat());m.castShadow=true;m.receiveShadow=true;return m}
}

/* ---------- Personas ---------- */
export function head(b,p,x=0,y=0,z=0,s=1,o={}){ // cabeza centrada en y; mira a +z
  const S=(r,c,px,py,pz,q={})=>b.sph(r*s,c,x+px*s,y+py*s,z+pz*s,{r:.6,...q}),sk=p.skin;
  S(.125,sk,0,0,0,{s:[.9,1.12,.98],d:22});S(.03,sk,.112,0,0,{s:[.5,1,.8]});S(.03,sk,-.112,0,0,{s:[.5,1,.8]});S(.021,sk,0,-.012,.128,{s:[.85,1.1,1]});
  for(const q of[-1,1]){S(.024,0xf8f8f8,q*.043,.022,.1,{r:.2});S(.0135,0x2a1a10,q*.043,.022,.119,{r:.15});b.box(.045*s,.01*s,.014*s,p.hair,x+q*.044*s,y+.058*s,z+.112*s,{rz:-q*.1,r:.9})}
  b.tor(.034*s,.0065*s,p.lips?0xb8434c:0x8c4038,x,y-.045*s,z+.108*s,{arc:2.2,rz:Math.PI+.47,rx:.2,d2:6});
  if(!o.helmet){const h=p.hair,H={r:.85};
    if(p.style==='crop'||p.style==='short'){const k=p.style==='crop'?.128:.134;S(k,h,0,.022,-.012,{...H,t1:1.45,s:[.94,1.1,1.02],rx:-.28});S(k,h,0,.01,-.022,{...H,t1:1.6,s:[.94,1,.95],rx:-.95});if(p.style==='short')for(let i=-3;i<=3;i++)S(.03,h,i*.026,.128-Math.abs(i)*.007,.062,{...H,s:[1,.8,1.3],d:8})}
    else{S(.137,h,0,.024,-.014,{...H,t1:1.5,s:[.95,1.1,1.02],rx:-.32});S(.137,h,0,.0,-.03,{...H,s:[.93,1.02,.86]});
      if(p.style==='bun')S(.062,h,0,.13,-.09,H);
      if(p.style==='bob')for(const q of[-1,1])S(.06,h,q*.1,-.03,-.02,{...H,s:[.6,1.5,1.2]});
      if(p.style==='long'){S(.115,h,0,-.13,-.07,{...H,s:[1,1.6,.55]});for(const q of[-1,1])S(.045,h,q*.1,-.09,.0,{...H,s:[.8,2.6,1]})}
      if(p.style==='curly')for(let i=0;i<34;i++){const a=i*2.4,v=1-i/34*1.5,k=Math.sqrt(Math.max(0,1-v*v*.7));const zz=-.03+Math.sin(a)*.13*k;if(zz>.055&&v<.75)continue;S(.047,h,Math.cos(a)*.135*k,.03+v*.115,zz,{...H,d:8})}}}
  if(p.beard){const h=p.hair;S(.124,h,0,-.018,.006,{r:.95,t0:1.72,s:[.95,1.12,1.02],d:22});for(const q of[-1,1])S(.022,h,q*.022,-.03,.119,{r:.95,s:[1.5,.5,.6],rz:q*-.25});b.tor(.028*s,.007*s,0xc77a6c,x,y-.05*s,z+.125*s,{arc:2.2,rz:Math.PI+.47,rx:.25,d2:6})}
  if(p.goatee){S(.032,p.hair,0,-.098,.082,{r:.95,s:[1,.9,.8]});for(const q of[-1,1])S(.018,p.hair,q*.02,-.03,.117,{r:.95,s:[1.4,.4,.6],rz:q*-.25})}
  if(p.glasses&&!o.goggles&&!(o.helmet&&!o.show)){for(const q of[-1,1]){b.tor(.034*s,.0052*s,p.glasses,x+q*.044*s,y+.02*s,z+.128*s,{r:.3,m:.3,d2:6});if(p.dark)S(.031,0x15151a,q*.044,.02,.127,{r:.08,m:.5,s:[1,1,.15]});b.tube([x+q*.077*s,y+.026*s,z+.124*s],[x+q*.115*s,y+.02*s,z+.0*s],.0042*s,p.glasses)}b.tube([x-.012*s,y+.026*s,z+.132*s],[x+.012*s,y+.026*s,z+.132*s],.0042*s,p.glasses)}
  if(o.helmet){const hc=o.helmet;S(.158,hc,0,.026,-.014,{r:.18,t1:1.72,s:[.98,1.08,1.05],rx:-.2,d:24});S(.158,hc,0,.0,-.024,{r:.18,s:[.97,1.02,.86],d:20});b.box(.2*s,.02*s,.07*s,0x181818,x,y+.082*s,z+.135*s,{r:.4});if(o.goggles){S(.094,0x1c1c1c,0,.022,.062,{s:[1.16,.6,.92],r:.7});S(.088,o.goggles,0,.022,.075,{s:[1.13,.55,.92],r:.05,m:.85})}}
  if(o.hat==='party'){b.cyl(.002,.07*s,.2*s,o.hc||0xf2b705,x,y+.21*s,z-.01*s,{r:.4});S(.025,0xffffff,0,.32,-.01)}
  if(o.hat==='poli'){b.cyl(.15*s,.125*s,.05*s,0x16254a,x,y+.125*s,z-.01*s,{});b.box(.2*s,.012*s,.09*s,0x0a0a0a,x,y+.1*s,z+.13*s,{r:.2})}
}
export function person(p,o={}){ // figura articulada, 1.75 m, origen en los pies, mira a +z
  const G=new T.Group(),J={},hs=o.head||1.15,top=o.top??p.top,leg=o.leg??p.leg,sk=p.skin,r=.8,wo=p.lips;
  const add=(n,par,x,y,z,f)=>{const g=new T.Group();g.position.set(x,y,z);const b=new B();f(b);const m=b.mesh();if(o.noShadow)m.castShadow=false;g.add(m);par.add(g);J[n]=g;return g};
  const hip=add('hip',G,0,.92,0,b=>{b.box(.32,.2,.21,leg,0,-.02,0,{r,b:.4});b.cap(.145,.24,top,0,.25,0,{s:[wo?1.02:1.15,1,.76],r});b.box(wo?.34:.41,.15,.21,top,0,.44,0,{r,b:.49});if(wo){b.sph(.075,top,.07,.34,.075,{r});b.sph(.075,top,-.07,.34,.075,{r})}b.cyl(.05,.06,.12,sk,0,.55,0);o.extra?.(b)});
  add('head',hip,0,.68,.01,b=>head(b,p,0,.02,0,hs,o));
  for(const q of[-1,1]){const s=q<0?'R':'L';const lon=o.long;const a=add('arm'+s,hip,q*(wo?.2:.235),.46,0,b=>{b.cap(.053,.2,top,0,-.12,0,{r});if(!lon)b.cap(.042,.06,sk,0,-.24,0)});
    add('el'+s,a,0,-.27,0,b=>{b.cap(.04,.18,lon?top:sk,0,-.11,0,{r:.7});b.sph(.048,o.glove??sk,0,-.27,.005,{s:[.8,1.15,1]})});
    const l=add('leg'+s,hip,q*.09,-.06,0,b=>b.cap(.075,.28,leg,0,-.19,0,{r}));
    add('kn'+s,l,0,-.41,0,b=>{b.cap(.056,.28,leg,0,-.18,0,{r});b.box(.1,.09,.26,o.shoe??0xf0f0f0,0,-.405,.05,{r:.5,b:.45})})}
  G.J=J;return G}
export function walk(P,ph,a=1){const J=P.J,s=Math.sin(ph),c=Math.cos(ph);J.legL.rotation.x=-s*.75*a;J.legR.rotation.x=s*.75*a;J.knL.rotation.x=Math.max(0,c)*1.15*a;J.knR.rotation.x=Math.max(0,-c)*1.15*a;J.armL.rotation.x=s*.7*a;J.armR.rotation.x=-s*.7*a;J.armL.rotation.z=.12;J.armR.rotation.z=-.12;J.elL.rotation.x=J.elR.rotation.x=-.25-.75*a*Math.min(1,a);J.hip.position.y=.92+Math.abs(c)*.045*a-.02*a;J.hip.rotation.x=.1*a;J.hip.rotation.y=s*.1*a}
export function pose(P,o){for(const k in o)P.J[k].rotation.set(...o[k])}
export const SIT={legL:[-1.45,.18,0],legR:[-1.45,-.18,0],knL:[.9,0,0],knR:[.9,0,0],armL:[-1.05,0,-.1],armR:[-1.05,0,.1],elL:[-.45,0,0],elR:[-.45,0,0]};
export const RIDE={hip:[.35,0,0],legL:[-1.25,.3,0],legR:[-1.25,-.3,0],knL:[1.5,0,0],knR:[1.5,0,0],armL:[-1.2,0,.08],armR:[-1.2,0,-.08],elL:[-.35,0,0],elR:[-.35,0,0],head:[-.3,0,0]};
export const CHEER={armL:[-2.8,0,.3],armR:[-2.8,0,-.3],elL:[-.3,0,0],elR:[-.3,0,0]};
// Une una figura ya posada en una sola malla (para pilotos)
export function freeze(P){P.updateMatrixWorld(true);const inv=P.matrixWorld.clone().invert(),gs=[];P.traverse(m=>{if(m.isMesh){const g=m.geometry.clone();g.applyMatrix4(m.matrixWorld.clone().premultiply(inv));gs.push(g)}});const m=new T.Mesh(mergeGeometries(gs),vmat());m.castShadow=true;return m}

/* ---------- Ruedas y vehículos (morro a +z) ---------- */
export function wheel(r,w,rim=0xb8bcc2){const b=new B();b.tor(r-w*.36,w*.42,0x141414,0,0,0,{ry:Math.PI/2,s:[1,1,1.12],r:.95,d:24,d2:10});b.cyl(r*.72,r*.72,w*.72,0x1a1a1a,0,0,0,{rz:Math.PI/2,r:.9,d:20});for(const q of[-1,1]){b.cyl(r*.66,r*.6,.02,rim,q*w*.37,0,0,{rz:-q*Math.PI/2,r:.3,m:.8,d:20});for(let i=0;i<5;i++)b.box(.03,r*.5,r*.15,0x2a2a2e,q*w*.39,Math.cos(i*1.257)*r*.34,Math.sin(i*1.257)*r*.34,{rx:i*1.257,r:.5,sharp:1});b.cyl(r*.14,r*.14,.05,rim,q*w*.4,0,0,{rz:Math.PI/2,r:.3,m:.8})}return b.mesh()}
export function kart(p){const G=new T.Group(),b=new B(),c=p.c,P={r:.22},M={r:.3,m:.8};
  b.box(.92,.1,1.75,0x24262b,0,.2,0,{r:.6});b.box(.8,.22,.62,c,0,.36,.72,P);b.box(.56,.2,.62,c,0,.42,1.0,{...P,rx:.32});b.box(1.18,.1,.3,c,0,.24,1.18,P);b.tube([-.55,.2,1.3],[.55,.2,1.3],.045,0xd5d8dc,M);
  for(const q of[-1,1]){b.box(.24,.26,.82,c,q*.55,.32,-.05,P);b.box(.245,.06,.6,0xffffff,q*.555,.36,-.05,P);b.tube([q*.68,.2,-.45],[q*.68,.2,.38],.035,0xd5d8dc,M);b.sph(.075,0xfff6d8,q*.22,.5,1.2,{r:.1,e:.6,s:[1,1,.6]});b.cyl(.075,.09,.5,0xc9ccd1,q*.28,.44,-.98,{...M,rx:-1.15});b.cyl(.055,.055,.02,0x111111,q*.28,.545,-1.21,{rx:-1.15})}
  b.box(.56,.6,.14,0x1b1b1e,0,.62,-.45,{r:.8,rx:-.2});b.box(.5,.12,.5,0x1b1b1e,0,.32,-.2,{r:.8});b.box(.6,.34,.42,0x3a3d44,0,.42,-.78,{r:.5,m:.5});for(let i=0;i<4;i++)b.box(.62,.02,.38,0x8a8f98,0,.4+i*.06,-.78,M);
  b.tor(.15,.022,0x111111,0,.7,.36,{rx:-.95,r:.6});b.tube([0,.4,.62],[0,.7,.36],.025,0x999999,M);b.box(1.05,.05,.3,c,0,.95,-1.02,P);for(const q of[-1,1])b.box(.05,.4,.26,0x24262b,q*.42,.76,-1.0,{r:.5});
  const m=b.mesh();G.add(m);const W=[];for(const[x,z,r,w]of[[.62,.82,.27,.26],[-.62,.82,.27,.26],[.66,-.72,.32,.34],[-.66,-.72,.32,.34]]){const g=new T.Group();g.position.set(x,r,z);const v=wheel(r,w,0xe6e8ea);g.add(v);G.add(g);W.push({g,v})}
  const who=person(p,{head:1.7});pose(who,SIT);who.position.set(0,-.38,-.28);G.add(freeze(who));G.W=W;return G}
export function moto(c=0x5bbf21,o={}){const G=new T.Group(),b=new B(),M={r:.3,m:.85},D={r:.5},P={r:.2};
  b.box(.3,.26,.5,c,0,.86,.2,{...P,b:.45});b.box(.24,.14,.4,0x161616,0,.86,-.2,{r:.85,rx:-.06});b.box(.2,.1,.36,c,0,.95,-.52,{...P,rx:-.38,b:.4});b.box(.16,.05,.08,0xff2020,0,.98,-.7,{e:1.4});
  b.box(.32,.36,.42,0x2a2b2e,0,.5,.1,{r:.5,m:.6});for(let i=0;i<4;i++)b.box(.35,.015,.3,0x777b82,0,.52+i*.05,.16,M);b.tube([.12,.78,.42],[.1,.42,-.3],.03,c,P);b.tube([-.12,.78,.42],[-.1,.42,-.3],.03,c,P);
  for(const q of[-1,1]){b.tube([q*.1,.92,.44],[q*.1,.32,.74],.026,0xd2a13a,M);b.tube([q*.09,.42,-.25],[q*.09,.32,-.66],.028,0x232323,D);b.tube([q*.08,.98,.42],[q*.36,1.04,.3],.018,0x151515,D);b.tube([q*.26,1.02,.34],[q*.36,1.04,.3],.026,0x0c0c0c,D);b.tube([q*.26,1.03,.36],[q*.34,1.2,.34],.008,0x151515,D);b.box(.12,.07,.02,0x20242a,q*.36,1.21,.34,{r:.1,m:.8})}
  b.box(.22,.2,.14,c,0,.96,.56,{...P,b:.4});b.box(.16,.1,.05,0xffffff,0,.94,.63,{e:1.8});b.cyl(.05,.06,.44,0xb5b8bd,.17,.38,-.42,{...M,rx:1.35});b.tube([.15,.3,.2],[.17,.33,-.25],.03,0x9a8a70,M);b.box(.12,.03,.4,0x181818,0,.67,.74,{r:.4});
  G.add(b.mesh());const W=[];for(const z of[.76,-.66]){const g=new T.Group();g.position.set(0,.32,z);const v=wheel(.32,z>0?.15:.2,0x2c2c2e);g.add(v);G.add(g);W.push({g,v})}G.W=W;
  if(o.rider){const w=person(o.rider,{head:1.15,...o.ro});pose(w,RIDE);w.position.set(0,-.08,-.28);G.rider=freeze(w);G.add(G.rider)}return G}
export function car(c,o={}){ // utilitario; o.poli
  const G=new T.Group(),b=new B(),P={r:.18,m:.1,crease:.6},K={r:.55};
  b.ext([[-2.05,.32],[2.02,.32],[2.08,.55],[2.0,.74],[1.15,.93],[-1.95,.98],[-2.1,.8]],1.74,c,0,0,0,{...P,bv:.09});
  b.ext([[-1.86,.95],[1.05,.92],[.28,1.42],[-1.45,1.45]],1.5,0x10161c,0,0,0,{r:.06,m:.4,bv:.08,crease:.6});b.ext([[-1.52,1.42],[.34,1.39],[.18,1.48],[-1.4,1.52]],1.42,c,0,0,0,{...P,bv:.05});
  for(const q of[-1,1]){b.tube([q*.74,.96,.98],[q*.66,1.43,.26],.035,c,P);b.tube([q*.74,.98,-1.84],[q*.66,1.45,-1.42],.05,c,P);b.box(.05,.5,.09,c,q*.735,1.2,-.5,{...P,rz:q*.2});b.box(.38,.13,.1,0xfff4da,q*.6,.7,2.02,{e:o.night?2.6:.5,r:.1});b.box(.3,.14,.08,0xd01414,q*.64,.82,-2.08,{e:o.night?1.8:.35,r:.1});b.box(.12,.12,.2,c,q*.95,.98,.72,P);b.box(.02,.03,.18,0x9aa0a6,q*.875,.8,-.2,{m:.8,r:.3});b.box(.02,.03,.18,0x9aa0a6,q*.875,.8,.65,{m:.8,r:.3})}
  b.box(1.1,.16,.06,0x15171a,0,.5,2.1,K);b.box(.52,.12,.03,0xf0f0f0,0,.5,2.14,K);b.box(.52,.12,.03,0xf0f0f0,0,.6,-2.14,K);b.box(1.76,.1,3.3,0x17181a,0,.29,0,K);
  if(o.poli){b.box(1.79,.3,1.5,0xffffff,0,.68,.1,{r:.25});b.box(1.0,.06,.22,0x222222,0,1.55,-.45,K)}
  if(o.taxi)b.box(.5,.16,.2,0x7fe07f,0,1.58,-.4,{e:.8});
  G.add(b.mesh());if(o.poli){G.lights=[-1,1].map(q=>{const m=new T.Mesh(new T.BoxGeometry(.42,.13,.2),new T.MeshBasicMaterial({color:q<0?0xff2020:0x2050ff,toneMapped:false}));m.position.set(q*.27,1.64,-.45);G.add(m);return m})}
  const W=[];for(const[x,z]of[[.78,1.3],[-.78,1.3],[.78,-1.3],[-.78,-1.3]]){const g=new T.Group();g.position.set(x,.33,z);const v=wheel(.33,.22);g.add(v);G.add(g);W.push({g,v})}G.W=W;return G}
export function tank(c,o={}){const G=new T.Group(),b=new B(),k=new T.Color(c),d=k.clone().multiplyScalar(.62),P={r:.62,m:.15};
  b.ext([[-1.25,.35],[1.2,.35],[1.42,.62],[.95,.86],[-1.2,.9],[-1.36,.7]],1.3,c,0,0,0,{...P,bv:.05,crease:.5});
  for(const q of[-1,1]){b.ext([[-1.2,.1],[1.1,.1],[1.42,.42],[1.25,.62],[-1.25,.62],[-1.45,.4]],.42,0x1d1d1c,q*.82,0,0,{r:.9,bv:.05,crease:.5});for(let i=0;i<6;i++){b.cyl(.19,.19,.46,d,q*.82,.29,-1.05+i*.42,{rz:Math.PI/2,...P});b.cyl(.07,.07,.5,0x222222,q*.82,.29,-1.05+i*.42,{rz:Math.PI/2})}for(let i=0;i<13;i++)b.box(.46,.05,.1,0x33322f,q*.82,.66,-1.2+i*.2,{r:.8,sharp:1});b.box(.5,.05,2.5,c,q*.82,.74,-.02,P);b.sph(.08,0xfff3c8,q*.42,.78,1.22,{e:1})}
  b.box(.5,.2,.4,d,.4,1,-.95,P);b.cyl(.12,.12,.5,0x5b5a50,-.42,1,-1.0,{rz:Math.PI/2,m:.3});for(let i=0;i<5;i++)b.box(.9,.03,.05,0x26251f,0,.92,-.75-i*.1,{r:.7,sharp:1});
  G.add(b.mesh());const t=new B();t.cyl(.5,.62,.36,c,0,.2,0,{...P,d:8,ry:.39});t.cyl(.42,.5,.1,d,0,.42,0,{...P,d:8,ry:.39});t.box(.36,.26,.3,d,0,.2,.55,P);t.tube([0,.2,.6],[0,.24,1.85],.085,c,{...P,r2:.1});t.cyl(.12,.12,.26,d,0,.24,1.86,{rx:Math.PI/2,...P});t.tube([-.4,.3,-.35],[-.46,1.5,-.42],.012,0x111111);
  if(o.who){const h=new B();head(h,o.who,0,0,0,2.1,{helmet:c,show:1});const m=h.mesh();m.position.set(0,.76,-.05);t.cyl(.22,.26,.2,o.who.top,0,.5,-.05,{});G.hd=m}
  const tm=new T.Group();tm.add(t.mesh());if(G.hd)tm.add(G.hd);tm.position.y=.88;G.add(tm);G.t=tm;return G}

/* ---------- Deportivo realista ---------- */
const dec=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<u.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
const CD={};
export async function loadCar(q){if(CD[q])return CD[q];const j=await(await fetch(`assets/car_${q}.json`)).json();const parts=j.parts.map(p=>{const P=dec(p.p,Int16Array),f=new Float32Array(P.length);for(let i=0;i<f.length;i++)f[i]=P[i]/10000;let g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(f,3));g.setIndex(new T.BufferAttribute(dec(p.i,Uint16Array),1));
    const w=/^(wheel_..)_/.exec(p.n);if(w){const c=j.wheels[w[1]];g.translate(-c[0],-c[1],-c[2])}g.rotateY(Math.PI);g=toCreasedNormals(g,q==='hi'?.6:.9);g=mergeVertices(g);return{n:p.n,g}});return CD[q]={parts,wheels:j.wheels}}
export function superCar(D,color,o={}){const G=new T.Group(),S=(x)=>new T.MeshStandardMaterial(x),mats={body:new T.MeshPhysicalMaterial({color,metalness:.35,roughness:.42,clearcoat:1,clearcoatRoughness:.04,envMapIntensity:1.25}),glass:S({color:0x0b1014,metalness:.9,roughness:.04,transparent:true,opacity:.72}),metal:S({color:0xc7cbd0,metalness:1,roughness:.28}),black:S({color:0x0d0d0f,roughness:.62}),red:S({color:0x8c0a0a,roughness:.15,emissive:0xff1500,emissiveIntensity:.25}),lamp:S({color:0xe8eef5,metalness:.3,roughness:.08,emissive:0xffffff,emissiveIntensity:.35}),yellow:S({color:0xf0b400,roughness:.4})};
  if(o.simple)mats.body=S({color,metalness:.4,roughness:.25,envMapIntensity:1.3});
  const W={};for(const p of D.parts){const w=/^wheel_(..)_(.+)/.exec(p.n),m=new T.Mesh(p.g,mats[w?w[2]:p.n]);m.g=1;p.g.keep=1;m.castShadow=p.n==='body'||!!w;if(w)(W[w[1]]??=[]).push(m);else G.add(m)}
  G.W=[];for(const[k,src]of[['fl','fl'],['fr','fl'],['rl','rl'],['rr','rl']]){const c=D.wheels['wheel_'+k],g=new T.Group(),v=new T.Group();g.position.set(-c[0],c[1],-c[2]);for(const m of W[src]){v.add(m.clone())}if(k[1]==='r'){const f=new T.Group();f.rotation.y=Math.PI;f.add(...v.children.slice());v.add(f)}g.add(v);G.add(g);G.W.push({g,v})}
  G.mats=mats;const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),gr=x.createRadialGradient(32,32,8,32,32,32);gr.addColorStop(0,'rgba(0,0,0,.85)');gr.addColorStop(.6,'rgba(0,0,0,.6)');gr.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=gr;x.fillRect(0,0,64,64);const s=new T.Mesh(new T.PlaneGeometry(2.7,5.4),new T.MeshBasicMaterial({map:new T.CanvasTexture(c),transparent:true,depthWrite:false}));s.rotation.x=-Math.PI/2;s.position.y=.03;G.add(s);return G}
