// Mundo: cielo, luz, texturas, terreno, árboles, edificios, agua y circuitos.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {renderer,seeded,clamp,lerp,sstep,view} from './core.js';
export const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);

/* ---------- Cielo + sol + reflejos ---------- */
export function sky(scene,o){ // {top,mid,low,sun:[x,y,z],sunCol,sunI,amb,clouds,cloudCol,fog,shadow}
  const sun=V(...o.sun).normalize(),s=new T.Scene();
  const m=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,uniforms:{top:{value:new T.Color(o.top)},mid:{value:new T.Color(o.mid)},low:{value:new T.Color(o.low)},cc:{value:new T.Color(o.cloudCol??0xffffff)},sc:{value:new T.Color(o.sunCol??0xfff2d8)},sun:{value:sun},cl:{value:o.clouds??.5}},
    vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 d;uniform vec3 top,mid,low,cc,sc,sun;uniform float cl;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
      float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      float fb(vec2 p){float a=.5,r=0.;for(int i=0;i<6;i++){r+=a*n(p);p=p*2.03+vec2(3.1,1.7);a*=.5;}return r;}
      void main(){vec3 v=normalize(d);float y=max(v.y,0.);vec3 c=mix(low,mid,smoothstep(0.,.22,y));c=mix(c,top,smoothstep(.15,.8,y));
        float s=max(dot(v,sun),0.);c+=sc*(pow(s,6.)*.16+pow(s,60.)*.35);
        vec2 q=v.xz/(v.y+.16)*1.1;float f=fb(q+4.);float dd=smoothstep(1.-cl*.62,1.05-cl*.3,f+.18)*smoothstep(.0,.16,v.y);
        float li=clamp(fb(q+4.+sun.xz*.12)-f+.5,0.,1.);c=mix(c,mix(cc*.72,cc*1.25,1.-li)+sc*pow(s,8.)*.4,dd*.9);
        c+=sc*smoothstep(.9992,.9997,s)*18.;if(v.y<0.)c=mix(low,low*.45,smoothstep(0.,-.4,v.y));gl_FragColor=vec4(c,1.);}`});
  s.add(new T.Mesh(new T.SphereGeometry(10,48,24),m));
  const rt=new T.WebGLCubeRenderTarget(innerWidth*devicePixelRatio>1400?1024:768,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});const tm=renderer.toneMapping;renderer.toneMapping=T.NoToneMapping;new T.CubeCamera(.1,50,rt).update(renderer,s);
  const pm=new T.PMREMGenerator(renderer);scene.environment=pm.fromCubemap(rt.texture).texture;pm.dispose();renderer.toneMapping=tm;scene.background=rt.texture;m.dispose();
  scene.environmentIntensity=o.amb??.8;
  if(o.fog)scene.fog=new T.Fog(o.fog[0],o.fog[1],o.fog[2]);
  const L=new T.DirectionalLight(o.sunCol??0xfff2d8,o.sunI??3.2),r=o.shadow??40;L.castShadow=true;L.shadow.mapSize.set(1024,1024);Object.assign(L.shadow.camera,{left:-r,right:r,top:r,bottom:-r,near:1,far:260});L.shadow.bias=-.0006;L.shadow.normalBias=.06;scene.add(L,L.target);
  const step=r*2/1024*4;
  return{sun,light:L,follow(p,fx=0,fz=0){const x=Math.round((p.x+fx)/step)*step,z=Math.round((p.z+fz)/step)*step;L.target.position.set(x,p.y,z);L.position.copy(sun).multiplyScalar(120).add(L.target.position)}}
}

/* ---------- Texturas dibujadas a mano ---------- */
function noise2(size,cells,seed){const r=seeded(seed),g=Float32Array.from({length:cells*cells},()=>r());const o=new Float32Array(size*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){const u=x/size*cells,v=y/size*cells,i=u|0,j=v|0;let fx=u-i,fy=v-j;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);const a=(q,w)=>g[(w%cells)*cells+q%cells];o[y*size+x]=lerp(lerp(a(i,j),a(i+1,j),fx),lerp(a(i,j+1),a(i+1,j+1),fx),fy)}return o}
export function fbm(size,base,oct,seed){const o=new Float32Array(size*size);let a=.5,t=0;for(let k=0;k<oct;k++){const n=noise2(size,Math.min(base<<k,size),seed+k*7);for(let i=0;i<o.length;i++)o[i]+=n[i]*a;t+=a;a*=.55}for(let i=0;i<o.length;i++)o[i]/=t;return o}
const cache={};
export const canvas=(w,h=w)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return[c,c.getContext('2d')]};
export function ctex(c,rep=true,srgb=true){const t=new T.CanvasTexture(c);if(rep)t.wrapS=t.wrapT=T.RepeatWrapping;if(srgb)t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t}
function fromNoise(key,size,h,colors,nstr){if(cache[key])return cache[key];const[c,x]=canvas(size),im=x.createImageData(size,size),cs=colors.map(q=>new T.Color(q).convertLinearToSRGB());
  for(let i=0;i<size*size;i++){const v=clamp(h[i],0,.9999)*(cs.length-1),k=v|0,f=v-k;im.data[i*4]=lerp(cs[k].r,cs[k+1].r,f)*255;im.data[i*4+1]=lerp(cs[k].g,cs[k+1].g,f)*255;im.data[i*4+2]=lerp(cs[k].b,cs[k+1].b,f)*255;im.data[i*4+3]=255}x.putImageData(im,0,0);
  const map=ctex(c);map.keep=true;let n=null;if(nstr){n=normalFrom(h,size,nstr);n.keep=true}return cache[key]={map,normalMap:n}}
export function normalFrom(h,size,str){const[c,x]=canvas(size),im=x.createImageData(size,size);const H=(i,j)=>h[((j+size)%size)*size+(i+size)%size];
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){let nx=(H(i-1,j)-H(i+1,j))*str,ny=(H(i,j+1)-H(i,j-1))*str;const l=1/Math.hypot(nx,ny,1),k=(j*size+i)*4;im.data[k]=(nx*l*.5+.5)*255;im.data[k+1]=(ny*l*.5+.5)*255;im.data[k+2]=(l*.5+.5)*255;im.data[k+3]=255}x.putImageData(im,0,0);return ctex(c,true,false)}
const mix=(a,b,k)=>a.map((v,i)=>v*(1-k)+b[i]*k),con=(a,k)=>a.map(v=>clamp((v-.5)*k+.5,0,1));
export const tex={
  asphalt:()=>fromNoise('as',256,con(mix(fbm(256,4,3,1),fbm(256,64,3,2),.6),1.5),[0x3a3b3e,0x4b4c4f,0x5a5b5d],1.3),
  grass:()=>fromNoise('gr',256,con(mix(fbm(256,6,3,3),fbm(256,48,3,4),.6),1.7),[0x2a4216,0x4a6a26,0x6c8a38,0x8a9c50],2.5),
  dry:()=>fromNoise('dr',256,con(mix(fbm(256,6,3,5),fbm(256,48,3,6),.55),1.6),[0x5a5a2c,0x86793f,0xa89a5a,0xc0b078],2.5),
  sand:()=>fromNoise('sa',256,con(mix(fbm(256,5,3,7),fbm(256,80,2,8),.5),1.4),[0xb99a68,0xd6bb88,0xeed8aa],1.8),
  snow:()=>fromNoise('sn',256,con(mix(fbm(256,5,4,9),fbm(256,64,2,10),.35),1.2),[0xc9d8ea,0xe8f0f8,0xffffff],2.2),
  conc:()=>fromNoise('co',256,con(mix(fbm(256,4,4,11),fbm(256,64,2,12),.45),1.3),[0x8d8a84,0xaaa69e,0xc4c0b6],1.4),
  rock:()=>fromNoise('ro',256,con(fbm(256,5,6,13),1.9),[0x4c443a,0x7a6b57,0xa08d70,0xbfae90],7),
  water:()=>fromNoise('wa',256,mix(fbm(256,5,4,14),fbm(256,11,3,15),.5),[0,0xffffff],5),
  tiles(){if(cache.ti)return cache.ti;const[c,x]=canvas(256);x.fillStyle='#b8ab98';x.fillRect(0,0,256,256);const r=seeded(4);for(let j=0;j<8;j++)for(let i=0;i<8;i++){const l=62+r(10);x.fillStyle=(i+j)%2?`hsl(34 18% ${l}%)`:`hsl(18 24% ${l-8}%)`;x.fillRect(i*32+1,j*32+1,30,30)}const map=ctex(c);map.keep=true;return cache.ti={map}},
  wood(){if(cache.wo)return cache.wo;const[c,x]=canvas(256);const r=seeded(8);for(let i=0;i<5;i++){x.fillStyle=`hsl(${28+r(8)} 42% ${34+r(12)}%)`;x.fillRect(0,i*51.2,256,50);for(let k=0;k<40;k++){x.fillStyle=`rgba(40,20,5,${r(.18)})`;x.fillRect(r(256),i*51.2+r(48),30+r(120),1+r(1.5))}x.fillStyle='rgba(20,8,0,.7)';x.fillRect(0,i*51.2+49,256,2.2)}x.strokeStyle='rgba(50,25,8,.85)';x.lineWidth=16;x.strokeRect(8,8,240,240);x.lineWidth=14;x.beginPath();x.moveTo(12,12);x.lineTo(244,244);x.stroke();const map=ctex(c);map.keep=true;return cache.wo={map}},
  brick(){if(cache.br)return cache.br;const[c,x]=canvas(256);const r=seeded(18);x.fillStyle='#9b9186';x.fillRect(0,0,256,256);for(let j=0;j<8;j++)for(let i=-1;i<5;i++){x.fillStyle=`hsl(${12+r(8)} ${42+r(12)}% ${36+r(12)}%)`;x.fillRect(i*64+(j%2)*32+2,j*32+2,60,28)}const map=ctex(c);map.keep=true;return cache.br={map}}
};
export function std(t,rep,o={}){const f=k=>{if(!t[k])return null;const c=t[k].clone();c.repeat.set(rep,o.rep2??rep);c.needsUpdate=true;return c};const{rep2,...r}=o;return new T.MeshStandardMaterial({map:f('map'),normalMap:f('normalMap'),roughness:.92,metalness:0,...r})}

/* ---------- Agua ---------- */
export function water(w,d,o={}){const n=tex.water().normalMap.clone();n.repeat.set(w/14,d/14);n.needsUpdate=true;
  const m=new T.MeshStandardMaterial({color:o.color??0x0c5a78,roughness:.13,metalness:.1,normalMap:n,normalScale:new T.Vector2(.55,.55),envMapIntensity:1.3});
  const me=new T.Mesh(new T.PlaneGeometry(w,d),m);me.rotation.x=-Math.PI/2;me.receiveShadow=true;me.tick=t=>n.offset.set(t*.012,t*.02);return me}

/* ---------- Terreno ---------- */
export class Terrain{
  constructor(w,d,sx,sz,h,mat,colorFn,cx=0,cz=0){Object.assign(this,{w,d,sx,sz,cx,cz});const g=new T.PlaneGeometry(w,d,sx,sz);g.rotateX(-Math.PI/2);const p=g.attributes.position;this.H=new Float32Array(p.count);const col=new Float32Array(p.count*3),c=new T.Color();
    for(let i=0;i<p.count;i++){const x=p.getX(i)+cx,z=p.getZ(i)+cz,y=h(x,z);p.setXYZ(i,x,y,z);this.H[i]=y;c.set(0xffffff);colorFn?.(c,x,z,y);col.set([c.r,c.g,c.b],i*3)}
    g.setAttribute('color',new T.BufferAttribute(col,3));g.computeVertexNormals();g.computeBoundingSphere();mat.vertexColors=true;this.mesh=new T.Mesh(g,mat);this.mesh.receiveShadow=true}
  at(x,z){const u=clamp((x-this.cx)/this.w+.5,0,.99999)*this.sx,v=clamp((z-this.cz)/this.d+.5,0,.99999)*this.sz,i=u|0,j=v|0,fx=u-i,fz=v-j,W=this.sx+1,H=this.H,a=H[j*W+i],b=H[j*W+i+1],c=H[j*W+W+i],e=H[j*W+W+i+1];
    return fx+fz<1?a+(b-a)*fx+(c-a)*fz:e+(c-e)*(1-fx)+(b-e)*(1-fz)}
}
export function hills(seed,n=5){const r=seeded(seed),w=Array.from({length:n},(_,i)=>[r(.006,.02)*(1+i*.7),r(6),r(6),r(6.28),1/(1+i)]);return(x,z)=>{let y=0;for(const[f,a,b,q,k]of w)y+=k*Math.sin((x*Math.cos(q)+z*Math.sin(q))*f+a)*Math.cos((z*Math.cos(q)-x*Math.sin(q))*f*1.3+b);return y*.5+.5}}

/* ---------- Vegetación ---------- */
function treeTex(kind){if(cache['t'+kind])return cache['t'+kind];const[c,x]=canvas(256);const r=seeded(kind.length*31+kind.charCodeAt(0));
  const trunk=(w,y0)=>{const g=x.createLinearGradient(128-w,0,128+w,0);g.addColorStop(0,'#3a2a1c');g.addColorStop(.6,'#7a5a3e');g.addColorStop(1,'#4a3524');x.fillStyle=g;x.beginPath();x.moveTo(128-w*.6,y0);x.lineTo(128+w*.6,y0);x.lineTo(128+w,256);x.lineTo(128-w,256);x.fill()};
  const blob=(n,fx,hue,s0)=>{for(let i=0;i<n;i++){const[px,py,sh]=fx(i/n);const s=s0*(.6+r(.8));x.fillStyle=`hsl(${hue+r(-9,9)} ${30+r(16)}% ${clamp(16+sh*32+r(-5,5),9,58)}%)`;x.beginPath();x.ellipse(px,py,s,s*.55,r(3.14),0,6.3);x.fill()}};
  if(kind==='pino'){trunk(7,80);blob(2600,t=>{const a=r(6.28),q=Math.sqrt(r()),X=Math.cos(a)*q*116,Y=Math.sin(a)*q*44;return[128+X,66+Y+Math.abs(X)*.12,clamp(.55-Y/70-X/420+(r()-.5)*.3,0,1)*(.4+.6*t)]},92,7)}
  else if(kind==='abeto'){trunk(6,210);blob(3000,t=>{const y=r(),w=8+y*88*(1-.25*((y*7)%1));const X=r(-w,w);return[128+X,10+y*216+Math.abs(X)*.22,clamp(.55-X/200-(y*7%1)*.5,0,1)*(.4+.6*t)]},128,5)}
  else if(kind==='nevado'){trunk(6,214);blob(3000,t=>{const y=r(),w=8+y*88*(1-.25*((y*7)%1));const X=r(-w,w);return[128+X,10+y*216+Math.abs(X)*.22,clamp(.4-(y*7%1)*.4,0,1)*(.4+.6*t)]},150,5);
    for(let i=0;i<900;i++){const y=r(),k=(y*7|0)/7+r(.06),w=(8+k*88)*.92,X=r(-w,w);x.fillStyle=`hsla(212 50% ${88+r(11)}% / .9)`;x.beginPath();x.ellipse(128+X,12+k*216+Math.abs(X)*.22,6+r(5),2.6,.3*Math.sign(X),0,6.3);x.fill()}}
  else if(kind==='cipres'){trunk(5,226);blob(2200,t=>{const y=r(),w=26*Math.sin(Math.pow(y,.7)*3.0)+3;const X=r(-w,w);return[128+X,6+y*228,clamp(.5-X/60,0,1)*(.35+.65*t)]},112,5)}
  else if(kind==='hierba'){for(let i=0;i<150;i++){const X=20+r(216),h=90+r(150),b=r(-40,40);x.strokeStyle=`hsl(${66+r(34)} ${34+r(18)}% ${26+r(26)}%)`;x.lineWidth=3+r(3);x.beginPath();x.moveTo(X,256);x.quadraticCurveTo(X+b*.2,256-h*.6,X+b,256-h);x.stroke()}}
  else if(kind==='palma'){x.clearRect(0,0,256,256);x.strokeStyle='#8a8a40';x.lineWidth=5;x.beginPath();x.moveTo(0,128);x.lineTo(252,128);x.stroke();for(let i=0;i<62;i++){const X=6+i*4,L=112*Math.sin(Math.min(1,i/62+.18)*2.75)**.8;for(const s of[-1,1]){x.strokeStyle=`hsl(${84+r(18)} 42% ${22+r(20)}%)`;x.lineWidth=3.2;x.beginPath();x.moveTo(X,128);x.quadraticCurveTo(X+12,128+s*L*.5,X+30,128+s*L);x.stroke()}}}
  else{trunk(9,150);blob(3000,t=>{const a=r(6.28),q=Math.sqrt(r()),X=Math.cos(a)*q*108,Y=Math.sin(a)*q*92;return[128+X,104+Y,clamp(.5-Y/150-X/300+(r()-.5)*.35,0,1)*(.35+.65*t)]},88,8)}
  const t=ctex(c,false);t.keep=true;return cache['t'+kind]=t}
export function trees(scene,kind,list,o={}){ // list:[x,y,z,alto]
  if(!list.length)return;const asp=kind==='cipres'?1:1,gs=[];for(let i=0;i<(o.planes||3);i++){const g=new T.PlaneGeometry(asp,1);g.translate(0,.5,0);g.rotateY(i*Math.PI/(o.planes||3));gs.push(g)}const g=mergeGeometries(gs);const n=g.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,0,1,0);
  const m=new T.MeshStandardMaterial({map:treeTex(kind),alphaTest:.42,side:T.DoubleSide,roughness:1,envMapIntensity:.9});const I=new T.InstancedMesh(g,m,list.length),q=new T.Object3D();
  list.forEach((p,i)=>{q.position.set(p[0],p[1]-.1,p[2]);q.scale.set(p[3],p[3],p[3]);q.rotation.y=p[0]*7.3+p[2];q.updateMatrix();I.setMatrixAt(i,q.matrix)});I.castShadow=o.shadow!==false;I.computeBoundingSphere();scene.add(I);return I}
export function palms(scene,list){if(!list.length)return;const tr=[],r=seeded(3);for(let i=0;i<7;i++){const g=new T.CylinderGeometry(.15-.006*i,.2-.006*i,.17,8);g.translate(Math.sin(i*.22)*.0,i*1+.5,0);g.scale(1,1,1);g.deleteAttribute('uv');const g2=new T.CylinderGeometry(.14,.17,1.02,8,1);g2.translate(0,i+.5,0);g2.deleteAttribute('uv');tr.push(g,g2)}
  const cr=new T.SphereGeometry(.28,8,6);cr.translate(0,7,0);cr.deleteAttribute('uv');tr.push(cr);
  const fr=[];for(let i=0;i<17;i++){const g=new T.PlaneGeometry(3.3,1.15,7,2),p=g.attributes.position,up=.95-(i%3)*.5+r(-.1,.1);for(let k=0;k<p.count;k++){const u=p.getX(k)/3.3+.5,v=p.getY(k);p.setXYZ(k,u*3.1*(1-.12*u),up*u*2-u*u*(2.3+.3*(i%3))-Math.abs(v)*.35,v)}g.rotateY(i*2.399);g.translate(0,7.1,0);fr.push(g)}
  const F=mergeGeometries(fr);F.computeVertexNormals();const n=F.attributes.normal;for(let i=0;i<n.count;i++)n.setXYZ(i,n.getX(i)*.3,1,n.getZ(i)*.3);
  const mk=(g,m)=>{const I=new T.InstancedMesh(g,m,list.length),q=new T.Object3D();list.forEach((p,i)=>{q.position.set(p[0],p[1],p[2]);const s=p[3]||1;q.scale.set(s,s*(.9+((i*37)%10)/28),s);q.rotation.set(Math.sin(i*3)*.05,i*1.7,Math.cos(i*5)*.05);q.updateMatrix();I.setMatrixAt(i,q.matrix)});I.castShadow=true;I.computeBoundingSphere();scene.add(I)};
  mk(mergeGeometries(tr),new T.MeshStandardMaterial({color:0x8c7355,roughness:1}));mk(F,new T.MeshStandardMaterial({map:treeTex('palma'),alphaTest:.35,side:T.DoubleSide,roughness:.8}))}

/* ---------- Edificios mediterráneos ---------- */
const WALLS=['#efe6d4','#e8c9a0','#f4f1ea','#e3a886','#d9d2c0','#f0d9b5'];
function facade(k,night){const key='f'+k+night;if(cache[key])return cache[key];const r=seeded(k*77+5),[c,x]=canvas(512),[e,y]=canvas(512);x.fillStyle=WALLS[k%6];x.fillRect(0,0,512,512);y.fillStyle='#000';y.fillRect(0,0,512,512);
  for(let i=0;i<900;i++){x.fillStyle=`rgba(${r()>.5?'255,255,255':'90,70,50'},${r(.05)})`;x.fillRect(r(512),r(512),r(40),r(60))}
  const sh=['#3f6b57','#7a4a2c','#46627c','#ffffff'][k%4];
  for(let j=0;j<4;j++)for(let i=0;i<4;i++){const X=i*128+30,Y=j*128+18,W=68,H=k%3===1&&i%2?60:88;x.fillStyle='rgba(60,45,30,.35)';x.fillRect(X-5,Y-5,W+10,H+12);x.fillStyle='#f7f4ee';x.fillRect(X-4,Y-4,W+8,H+8);
    const g=x.createLinearGradient(X,Y,X+W,Y+H);g.addColorStop(0,'#5f7e92');g.addColorStop(.5,'#1d2c38');g.addColorStop(1,'#34495a');x.fillStyle=g;x.fillRect(X,Y,W,H);const lit=night&&r()<.42;if(lit){const q=`hsl(${34+r(14)} 90% ${58+r(18)}%)`;y.fillStyle=q;y.fillRect(X,Y,W,H);y.fillStyle='rgba(0,0,0,.45)';y.fillRect(X+r(30),Y+20,18,H)}
    x.fillStyle='#f7f4ee';x.fillRect(X+W/2-2,Y,4,H);if(!lit&&r()<.45){x.fillStyle='#e9e4d8';const q=H*r(.3,.8);for(let z=0;z<q;z+=5){x.fillStyle=z%10?'#dcd6c6':'#f3efe4';x.fillRect(X,Y+z,W,5)}}
    if(k%4!==3){x.fillStyle=sh;x.fillRect(X-22,Y,16,H);x.fillRect(X+W+6,Y,16,H)}
    if(H>70){x.fillStyle='rgba(0,0,0,.28)';x.fillRect(X-14,Y+H+4,W+28,14);x.fillStyle='#d8d0c0';x.fillRect(X-18,Y+H-2,W+36,8);x.fillStyle='#2b2b2b';x.fillRect(X-18,Y+H-36,W+36,3);for(let b=0;b<=13;b++)x.fillRect(X-18+b*(W+33)/13,Y+H-36,2,36)}
    if(r()<.22){x.fillStyle=pickc(r,['#c5533a','#2f7f6d','#e0b34a','#3b6fa8']);x.beginPath();x.moveTo(X-8,Y-6);x.lineTo(X+W+8,Y-6);x.lineTo(X+W+16,Y+22);x.lineTo(X-16,Y+22);x.fill()}}
  const map=ctex(c),em=ctex(e);map.keep=em.keep=true;return cache[key]={map,em}}
const pickc=(r,a)=>a[r(a.length)|0];
const SHOPS=['FARMÀCIA','GAMBAS BLANCA','CAL RICHI','MÒBILS ANDROID','LA TATA · CAFÈ','HOTEL HUGO','PIZZES CAROL','OLI D’OLIVA','PELUQUERIA','FORN DE PA','MOTOS TETE','BAR MAMÁ'];
function shopTex(night){const key='shop'+night;if(cache[key])return cache[key];const[c,x]=canvas(4096,340),[e,y]=canvas(4096,340);x.scale(2,2);y.scale(2,2);y.fillStyle='#000';y.fillRect(0,0,2048,170);const w=2048/12;SHOPS.forEach((s,i)=>{const X=i*w,h=(i*67)%360;x.fillStyle='#cfc5b3';x.fillRect(X,0,w,170);x.fillStyle='#1c262e';x.fillRect(X+8,52,w-16,118);const g=x.createLinearGradient(0,52,0,170);g.addColorStop(0,'#f3d9a0');g.addColorStop(1,'#7c5a34');x.fillStyle=g;x.fillRect(X+14,58,w*.52,100);x.fillStyle='#31444f';x.fillRect(X+w*.64,58,w*.28,112);for(let k=0;k<9;k++){x.fillStyle=`hsl(${(k*71+h)%360} 45% 45%)`;x.fillRect(X+18+k*9.5,130-(k*13%24),7,26+(k*13%24))}
    x.fillStyle=`hsl(${h} 55% 32%)`;x.fillRect(X+4,6,w-8,40);x.fillStyle='#fff';x.font='700 19px Saira,Arial';x.textAlign='center';x.fillText(s,X+w/2,33,w-18);const cp=(a,b,q,h)=>y.drawImage(c,a*2,b*2,q*2,h*2,a,b,q,h);cp(X+4,6,w-8,40);if(night)cp(X+14,58,w*.52,100)});
  const map=ctex(c),em=ctex(e);map.keep=em.keep=true;return cache[key]={map,em}}
export function buildings(scene,list,{night=0}={}){ // {x,z,w,d,h,ry,k,y}
  const by={},roofs=[],shops=[],q=new T.Object3D();
  const quad=(w,h,u0,v0,u1,v1)=>{const g=new T.PlaneGeometry(w,h),a=g.attributes.uv;a.setXY(0,u0,v1);a.setXY(1,u1,v1);a.setXY(2,u0,v0);a.setXY(3,u1,v0);return g};
  let sh=0;for(const b of list){const k=b.k??0;(by[k]??=[]);q.position.set(b.x,b.y||0,b.z);q.rotation.y=b.ry||0;q.updateMatrix();const fl=Math.max(1,Math.round((b.h-3.6)/3.1)),H=fl*3.1;
    for(let s=0;s<4;s++){const W=s%2?b.d:b.w,D=(s%2?b.w:b.d)/2,n=Math.max(1,Math.round(W/3.4));const a=quad(W,H,0,0,n/4,fl/4);a.translate(0,3.6+H/2,D);a.rotateY(s*Math.PI/2);a.applyMatrix4(q.matrix);by[k].push(a);
      const m=Math.max(1,Math.round(W/4.6));sh=(sh+5)%12;const g=quad(W,3.6,sh/12,0,(sh+m)/12,1);g.translate(0,1.8,D);g.rotateY(s*Math.PI/2);g.applyMatrix4(q.matrix);shops.push(g)}
    const top=3.6+H;const add=(w,h,d,x,y,z)=>{const g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);g.applyMatrix4(q.matrix);roofs.push(g)};
    add(b.w+.7,.35,b.d+.7,0,3.65,0);add(b.w+.8,.4,b.d+.8,0,top+.1,0);add(b.w*.3,2.2,b.d*.3,b.w*.18,top+1.3,-b.d*.12);add(b.w,.8,.25,0,top+.6,b.d/2-.1);add(b.w,.8,.25,0,top+.6,-b.d/2+.1)}
  const put=(g,m)=>{const me=new T.Mesh(mergeGeometries(g),m);me.castShadow=me.receiveShadow=true;scene.add(me)};
  for(const k in by){const f=facade(+k,night);put(by[k],new T.MeshStandardMaterial({map:f.map,emissiveMap:f.em,emissive:night?0xffffff:0,emissiveIntensity:night?1.1:0,roughness:.85}))}
  if(roofs.length)put(roofs,new T.MeshStandardMaterial({color:0xcfc2ac,roughness:.9}));
  if(shops.length){const f=shopTex(night);put(shops,new T.MeshStandardMaterial({map:f.map,emissiveMap:f.em,emissive:night?0xffffff:0,emissiveIntensity:night?.9:0,roughness:.5}))}}

/* ---------- Roca irregular (Sa Palomera y compañía) ---------- */
export function rockGeo(seed,sx,sy,sz,det=4){const g=new T.IcosahedronGeometry(1,det),p=g.attributes.position,h=hills(seed,6),v=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const n=h(v.x*70+v.y*41,v.z*70-v.y*33)*.75+h(v.x*190+9,v.z*190+v.y*150)*.3;v.multiplyScalar(.62+n*.6);p.setXYZ(i,v.x*sx,v.y*sy,v.z*sz);}
  const uv=g.attributes.uv;for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)+p.getY(i)*.4)/5,(p.getZ(i)+p.getY(i))/5);g.computeVertexNormals();return g}
export function palomera(scene,x,y,z,s=1){const m=std(tex.rock(),1,{color:0xd8c4a8});const a=new T.Mesh(rockGeo(5,17*s,15*s,13*s,5),m),b=new T.Mesh(rockGeo(8,9*s,7*s,8*s,4),m);a.position.set(x,y,z);b.position.set(x+15*s,y-1,z-5*s);for(const q of[a,b]){q.castShadow=q.receiveShadow=true;scene.add(q)}
  const box=new T.Box3().setFromObject(a);const pole=new T.Mesh(new T.CylinderGeometry(.09*s,.12*s,8*s),new T.MeshStandardMaterial({color:0xdddddd,metalness:.6,roughness:.4}));const ty=box.max.y-1.5*s;pole.position.set(x,ty+4*s,z);
  const[c,k]=canvas(256,170);k.fillStyle='#fcdd09';k.fillRect(0,0,256,170);k.fillStyle='#da121a';for(let i=0;i<4;i++)k.fillRect(0,19+i*38,256,19);k.fillStyle='#1a1a1a';k.font='900 100px Saira,Arial';k.textAlign='center';k.lineWidth=12;k.strokeStyle='#fff';k.strokeText('40',128,120);k.fillText('40',128,120);
  const fg=new T.PlaneGeometry(6*s,4*s,14,4),f=new T.Mesh(fg,new T.MeshStandardMaterial({map:ctex(c,false),side:T.DoubleSide,roughness:.8}));f.position.set(x+3*s,ty+6*s,z);scene.add(pole,f);
  const o=fg.attributes.position.array.slice();return t=>{const p=fg.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,Math.sin(o[i*3]*1.3/s-t*5)*.35*s*(o[i*3]/6/s+.5));p.needsUpdate=true}}

/* ---------- Carteles ---------- */
export function board(text,w,h,bg='#d6202a',fg='#fff'){const[c,x]=canvas(512,Math.round(512*h/w));x.fillStyle=bg;x.fillRect(0,0,c.width,c.height);x.fillStyle=fg;let s=c.height*.62;x.font=`800 italic ${s}px Saira,Arial`;const m=x.measureText(text).width;if(m>470){s*=470/m;x.font=`800 italic ${s}px Saira,Arial`}x.textAlign='center';x.textBaseline='middle';x.fillText(text,256,c.height/2+s*.04);
  const me=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:ctex(c,false),roughness:.6,side:T.DoubleSide}));return me}
export function label(text,color='#fff',size=1){const[c,x]=canvas(256,64);x.font='800 40px Saira,Arial';x.textAlign='center';x.textBaseline='middle';x.lineWidth=9;x.lineJoin='round';x.strokeStyle='rgba(0,0,0,.75)';x.strokeText(text,128,34,240);x.fillStyle=color;x.fillText(text,128,34,240);
  const s=new T.Sprite(new T.SpriteMaterial({map:ctex(c,false),depthWrite:false,transparent:true,toneMapped:false}));s.scale.set(2.4*size,.6*size,1);return s}

/* ---------- Circuito ---------- */
export class Track{
  constructor(pts,{width=12,n=500}={}){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p)),true,'centripetal');this.n=n;this.width=width;const P=c.getSpacedPoints(n);this.len=c.getLength();this.ds=this.len/n;this.p=P.slice(0,n);
    this.t=this.p.map((_,i)=>V().subVectors(this.p[(i+1)%n],this.p[(i-1+n)%n]).normalize());this.r=this.t.map(t=>V(-t.z,0,t.x).normalize()); // derecha
    this.k=this.t.map((t,i)=>{const a=this.t[(i-2+n)%n],b=this.t[(i+2)%n];return(a.x*b.z-a.z*b.x)/(4*this.ds)}); // >0: curva a derechas
    const w=5,kk=this.k.slice();this.k=kk.map((_,i)=>{let s=0;for(let j=-w;j<=w;j++)s+=kk[(i+j+n)%n];return s/(2*w+1)})}
  near(x,z,h=-1){const n=this.n;let b=-1,bd=1e9;if(h<0){for(let i=0;i<n;i++){const d=(this.p[i].x-x)**2+(this.p[i].z-z)**2;if(d<bd){bd=d;b=i}}}else for(let j=-12;j<=16;j++){const i=(h+j+n)%n,d=(this.p[i].x-x)**2+(this.p[i].z-z)**2;if(d<bd){bd=d;b=i}}return b}
  proj(x,z,h){const i=this.near(x,z,h),p=this.p[i],t=this.t[i],r=this.r[i],dx=x-p.x,dz=z-p.z,al=dx*t.x+dz*t.z;return{i,lat:dx*r.x+dz*r.z,al,s:i*this.ds+al,y:p.y+t.y*al}}
  at(s,lat=0,out=V()){const n=this.n,f=((s/this.ds)%n+n)%n,i=f|0,q=f-i,a=this.p[i],b=this.p[(i+1)%n],r=this.r[i],r2=this.r[(i+1)%n];return out.set(lerp(a.x,b.x,q)+lerp(r.x,r2.x,q)*lat,lerp(a.y,b.y,q),lerp(a.z,b.z,q)+lerp(r.z,r2.z,q)*lat)}
  dir(s){const i=((Math.round(s/this.ds)%this.n)+this.n)%this.n;return this.t[i]}
  strip(a,b,y,mat,tile=8,seg=null,yb=y){const g=new T.BufferGeometry(),n=this.n,p=[],u=[],ix=[];const[s0,s1]=seg||[0,n];for(let i=s0;i<=s1;i++){const k=(i%n+n)%n,c=this.p[k],r=this.r[k];const A=typeof a==='function'?a(k):a,B=typeof b==='function'?b(k):b;p.push(c.x+r.x*A,c.y+y,c.z+r.z*A,c.x+r.x*B,c.y+yb,c.z+r.z*B);const v=i*this.ds/tile;u.push(0,v,1,v)}
    for(let i=0;i<s1-s0;i++){const k=i*2;ix.push(k,k+1,k+2,k+1,k+3,k+2)}g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(u,2));g.setIndex(ix);g.computeVertexNormals();if(g.attributes.normal.getY(0)<0){for(let i=0;i<ix.length;i+=3)[ix[i],ix[i+1]]=[ix[i+1],ix[i]];g.setIndex(ix);g.computeVertexNormals()}
    const m=new T.Mesh(g,mat);m.receiveShadow=true;return m}
  height(base,margin=10,blend=40){return(x,z)=>{let bd=1e9,b=0;for(let i=0;i<this.n;i+=2){const d=(this.p[i].x-x)**2+(this.p[i].z-z)**2;if(d<bd){bd=d;b=i}}const d=Math.sqrt(bd),y=this.p[b].y;return lerp(y-.16,base(x,z),sstep(this.width/2+margin,this.width/2+margin+blend,d))}}
  dist(x,z){let bd=1e9;for(let i=0;i<this.n;i+=2){const d=(this.p[i].x-x)**2+(this.p[i].z-z)**2;if(d<bd)bd=d}return Math.sqrt(bd)}
}
export function roadTex(lane=true,edge=true){const[c,x]=canvas(512);const a=tex.asphalt().map.image;for(let i=0;i<16;i++)x.drawImage(a,(i%4)*128,(i>>2)*128,128,128);const g=x.createLinearGradient(0,0,512,0);for(const[p,q]of[[0,.12],[.22,0],[.32,.22],[.42,.05],[.5,0],[.58,.05],[.68,.22],[.78,0],[1,.12]])g.addColorStop(p,`rgba(12,12,14,${q})`);x.fillStyle=g;x.fillRect(0,0,512,512);x.fillStyle='rgba(240,240,235,.9)';if(edge){x.fillRect(10,0,9,512);x.fillRect(493,0,9,512)}if(lane)x.fillRect(251,40,10,220);return ctex(c)}
export function roadMat(lane=true,edge=true){const n=tex.asphalt().normalMap.clone();n.repeat.set(5,5);n.needsUpdate=true;return new T.MeshStandardMaterial({map:roadTex(lane,edge),normalMap:n,normalScale:new T.Vector2(.5,.5),roughness:.8})}
export function curbTex(a='#d3222a',b='#f2f2ee'){const[c,x]=canvas(32,64);x.fillStyle=a;x.fillRect(0,0,32,32);x.fillStyle=b;x.fillRect(0,32,32,32);return ctex(c)}
export function checker(w,h,nx,ny){const[c,x]=canvas(nx*8,ny*8);for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){x.fillStyle=(i+j)%2?'#111':'#fff';x.fillRect(i*8,j*8,8,8)}const t=ctex(c,false);t.magFilter=T.NearestFilter;const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshStandardMaterial({map:t,roughness:.7}));return m}
// Imagen de un objeto 3D para usarla como icono
export function icon(mesh,size=128,o={}){const s=new T.Scene(),b=new T.Box3().setFromObject(mesh),c=b.getCenter(V()),r=b.getSize(V()).length()/2;s.add(mesh,new T.HemisphereLight(0xffffff,0x998877,2.6));const l=new T.DirectionalLight(0xffffff,3.2);l.position.set(2,3,3);s.add(l);const cam=new T.PerspectiveCamera(28,1,.01,100);cam.position.set(c.x+r*(o.x??1.3),c.y+r*1.2,c.z+r*3.7);cam.lookAt(c);
  const pr=renderer.getPixelRatio(),a=renderer.getClearAlpha();renderer.setPixelRatio(1);renderer.setSize(size,size,false);renderer.setClearColor(o.bg??0x1a2454,1);renderer.render(s,cam);const u=renderer.domElement.toDataURL('image/png');renderer.setClearColor(0,a);renderer.setPixelRatio(pr);renderer.setSize(innerWidth,innerHeight,false);s.remove(mesh);return u}
export function minimap(tr,size=110){const c=document.createElement('canvas');c.width=c.height=size*2;c.className='mapa';c.style.width=c.style.height=size+'px';const x=c.getContext('2d');let a=[1e9,-1e9,1e9,-1e9];for(const p of tr.p)a=[Math.min(a[0],p.x),Math.max(a[1],p.x),Math.min(a[2],p.z),Math.max(a[3],p.z)];const s=size*2*.7/Math.max(a[1]-a[0],a[3]-a[2]),mx=(a[0]+a[1])/2,mz=(a[2]+a[3])/2,X=p=>size-(p.x-mx)*s,Y=p=>size-(p.z-mz)*s;
  return{el:c,draw(ds){x.clearRect(0,0,size*2,size*2);x.lineJoin='round';x.beginPath();for(const p of tr.p)x.lineTo(X(p),Y(p));x.closePath();x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=13;x.stroke();x.strokeStyle='#fff';x.lineWidth=7;x.stroke();for(const d of ds){x.fillStyle=d.c;x.strokeStyle=d.me?'#fff':'#000';x.lineWidth=d.me?4:2;x.beginPath();x.arc(X(d),Y(d),d.me?11:8,0,7);x.fill();x.stroke()}}}}
