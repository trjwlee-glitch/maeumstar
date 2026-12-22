import * as T from '../vendor/three.module.min.js';
const TAU=Math.PI*2;
const POS=[[-9,6],[-12,-5],[-2,-13],[10,-8],[12,6]];
const LAYOUTS={boundary:POS,play:[[-11,9],[-12,-1],[-4,-12],[9,-10],[13,1]],bond:[[-6,9],[-13,1],[-7,-11],[6,-12],[13,5]],repair:[[-11,5],[-11,-6],[0,-12],[11,-6],[11,5]],words:[[-5,11],[-13,3],[-8,-10],[5,-13],[13,-3]]};

const MAP_POS=[[-23,12],[-24,-14],[1,-25],[25,-12],[23,15]];
const PICK_POS=[[-6,-4],[0,-6],[6,-4]];
const TOKEN_POS=[[-5,12],[-15,-1],[13,-14]];
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function random(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}
const geom={sphere:new T.SphereGeometry(1,12,10),ico:new T.IcosahedronGeometry(1,0),ico2:new T.IcosahedronGeometry(1,1),box:new T.BoxGeometry(1,1,1),cyl:new T.CylinderGeometry(1,1,1,12),cone:new T.ConeGeometry(1,1,10),disk:new T.CircleGeometry(1,32),torus:new T.TorusGeometry(1,.11,8,36)};
const mats=new Map(),cylGeoms=new Map();
function mat(color,roughness=.79,metalness=0){const key=(color?.isColor?color.getHexString():color)+'|'+roughness+'|'+metalness;if(!mats.has(key))mats.set(key,new T.MeshStandardMaterial({color,roughness,metalness,flatShading:false}));return mats.get(key);}
function mesh(g,c,x,y,z,sx=1,sy=sx,sz=sx,shadow=true){const o=new T.Mesh(typeof g==='string'?geom[g]:g,typeof c==='object'&&c.isMaterial?c:mat(c));o.position.set(x,y,z);o.scale.set(sx,sy,sz);o.castShadow=shadow;o.receiveShadow=shadow;return o;}
function ring(parent,color,x,y,z,r=1,thick=.12){let a=mesh('torus',color,x,y,z,r,r,r,false);a.rotation.x=-Math.PI/2;a.scale.z=thick*8;parent.add(a);return a;}
function add(parent,g,c,x,y,z,sx,sy,sz,shadow=true){const a=mesh(g,c,x,y,z,sx,sy,sz,shadow);parent.add(a);return a;}
function shade(c,delta){return new T.Color(c).multiplyScalar(delta);}
function cylinder(parent,c,x,y,z,rt,rb,h,n=12){const key=[rt,rb,h,n].join('|');if(!cylGeoms.has(key))cylGeoms.set(key,new T.CylinderGeometry(rt,rb,h,n));let o=mesh(cylGeoms.get(key),c,x,y,z);parent.add(o);return o;}
function lineBetween(parent,a,b,w,h,c){let d=b.clone().sub(a);const o=add(parent,'box',c,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,w,h,d.length());o.rotation.y=Math.atan2(d.x,d.z);return o;}
function platform(parent,x,z,r,c){
 add(parent,'cyl',0x2f5263,x,.055,z,r,.11,r);add(parent,'cyl',c,x,.15,z,r*.94,.10,r*.94);ring(parent,0xfcf2d9,x,.22,z,r*.85,.08);
}
function landscape(parent,r,theme,seed=1){
 const rnd=random(seed),n=32,top=[],middle=[],bottom=[],pv=[],cv=[],inds=[];
 for(let i=0;i<n;i++){let a=i/n*TAU,rr=r*(.93+rnd()*.10);top.push(V(Math.cos(a)*rr,0,Math.sin(a)*rr));middle.push(V(Math.cos(a)*rr*.94,-2.2-rnd()*.7,Math.sin(a)*rr*.94));bottom.push(V(Math.cos(a)*rr*(.42+rnd()*.13),-7-rnd()*2,Math.sin(a)*rr*(.42+rnd()*.13)));}
 const color=(c,k)=>shade(c,k);
 function tri(a,b,c,col){const i=pv.length/3;[a,b,c].forEach(v=>{pv.push(v.x,v.y,v.z);cv.push(col.r,col.g,col.b)});inds.push(i,i+1,i+2);}
 for(let i=0;i<n;i++){const j=(i+1)%n;tri(V(),top[j],top[i],color(theme.ground,.86+rnd()*.19));tri(top[i],top[j],middle[j],color(theme.rock,.85+rnd()*.35));tri(top[i],middle[j],middle[i],color(theme.rock,.85+rnd()*.35));tri(middle[i],middle[j],bottom[j],color(theme.rock,.60+rnd()*.25));tri(middle[i],bottom[j],bottom[i],color(theme.rock,.61+rnd()*.29));tri(bottom[i],bottom[j],V(0,-10,0),color(theme.rock,.58+rnd()*.13));}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pv,3));geo.setAttribute('color',new T.Float32BufferAttribute(cv,3));geo.setIndex(inds);geo.computeVertexNormals();
 const land=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide,flatShading:true}));land.castShadow=true;land.receiveShadow=true;parent.add(land);
 // 밝은 잔디 가장자리, 잔디와 산책로.
 for(let i=0;i<n;i+=2){const a=i/n*TAU;const x=Math.cos(a)*(r*.90),z=Math.sin(a)*(r*.90);let stone=add(parent,'ico',shade(theme.rock,1.13),x,.02,z,.7,.35,.7);stone.rotation.y=a;}
 return land;
}
function tree(parent,x,z,scale,kind,rnd){
 const g=new T.Group();g.position.set(x,0,z);g.scale.setScalar(scale);g.rotation.y=rnd()*TAU;parent.add(g);
 cylinder(g,0x775137,0,.68,0,.15,.28,1.36,7);
 if(kind==='pine'){for(let i=0;i<3;i++)add(g,'cone',[0x386b63,0x53a47b,0x83c68a][i],0,1.35+i*.53,0,1.03-i*.19,1.52-i*.08,1.03-i*.19);}
 else{
 const cs=kind==='pink'?[0xfabdce,0xf18da9,0xf9d6dc]:kind==='gold'?[0xf7a753,0xfbd377,0xd78155]:[0x6aba82,0x5ca877,0x91d991];
 [[-.4,1.6,0,.78],[.48,1.72,-.06,.68],[0,2.25,.1,.87]].forEach((a,i)=>add(g,'ico2',cs[i],a[0],a[1],a[2],a[3],a[3]*.94,a[3]));}
 return g;
}
function flower(parent,x,z,col,scale=1){
 const g=new T.Group();g.position.set(x,.04,z);g.scale.setScalar(scale);parent.add(g);
 add(g,'cyl',0x4f9463,0,.22,0,.06,.44,.06,false);add(g,'sphere',0xffdc88,0,.45,0,.115,.115,.115,false);
 for(let i=0;i<5;i++){let a=i*TAU/5;add(g,'sphere',col,Math.cos(a)*.16,.44,Math.sin(a)*.16,.16,.07,.13,false);}
 return g;
}
function crystal(parent,x,z,col,size=.8){
 let g=new T.Group();g.position.set(x,0,z);parent.add(g);
 add(g,'ico',0xc4b3a3,0,.16,0,size*.6,.25,size*.6);add(g,'ico',new T.MeshStandardMaterial({color:col,roughness:.3,metalness:.1,emissive:col,emissiveIntensity:.22}),0,size*.72,0,size*.35,size*.85,size*.35);return g;
}
function bench(parent,x,z,a=0){
 const g=new T.Group();g.position.set(x,0,z);g.rotation.y=a;parent.add(g);
 add(g,'box',0x955b3f,0,.50,0,1.7,.17,.52);add(g,'box',0xb37850,0,.96,-.26,1.7,.45,.15);
 [-.62,.62].forEach(v=>add(g,'box',0x435463,v,.23,0,.15,.46,.43));return g;
}
function arch(parent,x,z,color,a=0,scale=1){
 const g=new T.Group();g.position.set(x,.1,z);g.rotation.y=a;g.scale.setScalar(scale);parent.add(g);
 [-1.1,1.1].forEach(v=>{add(g,'box',0x475a74,v,.20,0,.6,.4,.65);add(g,'box',color,v,1.4,0,.43,2.2,.45);add(g,'ico',0xfce7b0,v,2.56,0,.35);});
 const t=add(g,'box',color,0,2.46,0,2.7,.4,.52);t.rotation.z=.0;ring(g,0xffebbc,0,2.77,0,.42,.10);return g;
}
function bridge(parent,a,b,color=0xc38d63,width=1.65){const d=b.clone().sub(a),steps=Math.max(1,Math.floor(d.length()/.7));for(let i=0;i<steps;i++){const t=(i+.5)/steps,p=a.clone().lerp(b,t);const o=add(parent,'box',i%2===0?color:shade(color,.9),p.x,p.y,p.z,width,.13,.64);o.rotation.y=Math.atan2(d.x,d.z);} }
function character(color=0x56c6ff,skin=0xf8c9a1,hair=0x47332e,player=false){
 let g=new T.Group();let body=new T.Group();g.add(body);
 const torso=add(body,'sphere',color,0,1.0,0,.39,.48,.28);
 add(body,'box',shade(color,.77),0,.65,0,.54,.17,.38);
 const head=add(body,'sphere',skin,0,1.70,0,.42,.44,.40);
 add(body,'sphere',hair,0,1.91,-.08,.435,.28,.42);
 add(body,'sphere',hair,-.32,1.80,-.17,.20,.27,.21);add(body,'sphere',hair,.32,1.81,-.14,.16,.25,.18);
 add(body,'sphere',skin,-.41,1.68,0,.09,.13,.08);add(body,'sphere',skin,.41,1.68,0,.09,.13,.08);
 [-.145,.145].forEach(x=>{add(body,'sphere',0x1d283b,x,1.72,.365,.055,.075,.042);add(body,'sphere',0xffffff,x-.013,1.75,.396,.015,.019,.015);add(body,'sphere',0xf2a7a0,x*1.72,1.60,.30,.07,.028,.022);});
 const mouth=add(body,'sphere',0x793c32,0,1.54,.385,.079,.023,.024);g.userData.mouth=mouth;
 let arms=[],legs=[];
 [-1,1].forEach((side,i)=>{const arm=new T.Group();arm.position.set(side*.39,1.23,0);body.add(arm);add(arm,'sphere',color,side*.035,-.15,0,.13,.26,.14);add(arm,'sphere',skin,side*.045,-.37,.01,.115,.16,.11);arms.push(arm);const leg=new T.Group();leg.position.set(side*.17,.57,0);body.add(leg);add(leg,'box',0x334c6b,0,-.20,0,.22,.38,.23);add(leg,'sphere',0xf0f4f3,0,-.43,.095,.16,.1,.24);legs.push(leg);});
 if(player){add(body,'box',0xf3b764,0,1.03,-.31,.56,.53,.22);add(body,'box',0xffe0aa,0,1.18,-.43,.39,.1,.08);add(body,'sphere',0x2a6385,0,2.10,0,.46,.116,.45);add(body,'box',0x2a6385,0,2.12,.26,.54,.08,.28);}
 let shadow=add(g,'disk',0x22394e,0,.012,0,.53,.53,.53,false);shadow.rotation.x=-Math.PI/2;shadow.material=new T.MeshBasicMaterial({color:0x273d47,transparent:true,opacity:.2,depthWrite:false});
 g.userData.body=body;g.userData.legs=legs;g.userData.arms=arms;g.userData.player=player;return g;
}
function pose(g,t,moving=false,reaction=''){
 const b=g.userData.body;if(!b)return;const swing=moving?Math.sin(t*11):0;
 b.position.y=moving?Math.abs(swing)*.065:Math.sin(t*2+g.position.x)*.018;
 g.userData.legs.forEach((l,i)=>l.rotation.x=swing*.46*(i===0?1:-1));
 g.userData.arms.forEach((a,i)=>{a.rotation.x=moving?-swing*.39*(i===0?1:-1):Math.sin(t*2+i)*.06;a.rotation.z=reaction==='happy'?(i===0?-.8:.8):0;});
 g.userData.mouth.scale.y=reaction==='sad'?.06:.023;
}

// Batch immutable scenery into GPU instances. Animated characters and interactive gates remain independent.
function batchStatic(root){
 root.updateMatrixWorld(true);const groups=new Map(),inv=root.matrixWorld.clone().invert();root.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry&&o.material&&!Array.isArray(o.material)){const key=o.geometry.uuid+'|'+o.material.uuid+'|'+o.castShadow+'|'+o.receiveShadow;if(!groups.has(key))groups.set(key,[]);groups.get(key).push(o);}});
 for(const list of groups.values()){if(list.length<3)continue;const base=list[0],batch=new T.InstancedMesh(base.geometry,base.material,list.length);batch.castShadow=base.castShadow;batch.receiveShadow=base.receiveShadow;
 list.forEach((o,i)=>{batch.setMatrixAt(i,inv.clone().multiply(o.matrixWorld));o.removeFromParent();});batch.instanceMatrix.needsUpdate=true;batch.computeBoundingSphere();root.add(batch);}
}
function majorLandmark(root,theme){
 const type=theme.theme,group=new T.Group();group.position.set(0,0,-1);root.add(group);
 platform(group,0,0,3.2,0xdaeee5);
 if(type==='forest'){cylinder(group,0x85b4a0,0,.65,0,2.4,2.65,1);let compass=ring(group,0xffdd85,0,1.22,0,1.9);let arrow=add(group,'cone',0x4ab8b9,0,1.48,0,.40,2.3,.40);arrow.rotation.z=Math.PI/2.7;crystal(group,0,0,0x7df2d8,2.0);}
 if(type==='harbor'){cylinder(group,0x70acc6,0,1.15,0,.62,1.0,2.3);add(group,'box',0x29485c,0,2.65,0,1.3,.85,1.2);[0x91eaae,0xffd475,0xee8690].forEach((c,i)=>add(group,'sphere',new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.5}),0,2.95+i*.5,.63,.25));add(group,'cone',0x4e7897,0,4.0,0,.8,.7,.8);}
 if(type==='garden'){[-1.25,0,1.25].forEach((x,i)=>{cylinder(group,0x527c58,x,.9,0,.11,.20,1.8);add(group,'sphere',[0xffb7d6,0xe4acf8,0xffd88f][i],x,1.7,0,.78,.64,.78);});arch(group,0,1.15,0xad7fca,0,1.02);}
 if(type==='workshop'){add(group,'box',0xf1d7ae,0,1.03,0,3.5,1.8,2.3);const roof=add(group,new T.ConeGeometry(2.45,1.5,4),0xc17b50,0,2.65,0);roof.rotation.y=Math.PI/4;add(group,'box',0x6b5848,0,.74,1.18,.82,1.48,.09);add(group,'box',0x8ec7cb,-1,.94,1.18,.58,.56,.09);add(group,'box',0x8ec7cb,1,.94,1.18,.58,.56,.09);}
 if(type==='lighthouse'){cylinder(group,0xffefc8,0,1.95,0,.85,1.15,3.9);[.8,2,3.2].forEach(y=>cylinder(group,0xb95a80,0,y,0,1.035,1.09,.37));cylinder(group,0x55516b,0,4.1,0,1.25,1.25,.28);add(group,'cyl',new T.MeshStandardMaterial({color:0xfff0be,emissive:0xffda75,emissiveIntensity:.78}),0,4.55,0,.7,.7,.7);add(group,'cone',0x6366a0,0,5.12,0,1.0,.9,1.0);}
 return group;
}

function themeProps(root,theme,r){
 const scale=r/21;const put=(x,z,fn)=>{const g=new T.Group();g.position.set(x*scale,0,z*scale);g.scale.setScalar(scale);root.add(g);fn(g);};
 if(theme.theme==='forest'){
 put(-14,-10,g=>{for(let i=0;i<3;i++){let p=add(g,'ico',0x72928d,i*1.0,1.1-i*.13,0,1.8,2.6-i*.42,1.5);p.rotation.y=.25+i;}tree(g,-2,1,1.4,'pine',random(3));});
 put(15,0,g=>{arch(g,0,0,0x6aab87,1.1,1.5);for(let i=0;i<6;i++)flower(g,-1.5+i*.5,1,0xffd982,1.2);});
 }else if(theme.theme==='harbor'){
 put(-15,0,g=>{add(g,'box',0x966b4f,-1,-.08,0,4.4,.24,2.4);for(let i=0;i<6;i++)add(g,'box',0xd0a16e,-2.6+i*.7,.12,0,.66,.18,2.1);const boat=add(g,'sphere',0x7186a2,-3,.2,-2.6,1.6,.55,.7);add(g,'cone',0xf7edcf,-3,1.15,-2.6,.64,1.7,.16);cylinder(g,0x6b7066,-3,1.1,-2.6,.05,.05,2.2);});
 put(15,-6,g=>{for(let i=0;i<3;i++){cylinder(g,0x9bcce1,i*1.1,.75,0,.34,.5,1.5);add(g,'sphere',0xffb28a,i*1.1,1.55,0,.38);}});
 }else if(theme.theme==='garden'){
 put(-14,-8,g=>{arch(g,0,0,0xab99db,0,1.35);arch(g,0,-2.2,0xab99db,0,1.35);for(let i=0;i<12;i++)flower(g,(i%6-2.5)*.55,-2+(i/6|0)*2, i%2?0xff90bd:0xf6d578,1.45);tree(g,-2,-3,1.5,'pink',random(5));});
 put(13,7,g=>{ring(g,0xb795da,0,.2,0,2.0,.3);add(g,'cyl',0x87c9e5,0,.12,0,1.85,.10,1.85);for(let i=0;i<4;i++)flower(g,Math.cos(i*TAU/4)*1.7,Math.sin(i*TAU/4)*1.7,0xfcc5de,1.3);});
 }else if(theme.theme==='workshop'){
 put(-14,-7,g=>{add(g,'box',0xf6d5ad,0,1.2,0,4.1,2.4,2.6);let roof=add(g,new T.ConeGeometry(2.7,1.5,4),0xb96f49,0,3.0,0);roof.rotation.y=Math.PI/4;add(g,'box',0x6b5446,0,.8,1.32,.9,1.6,.08);[-1.35,1.35].forEach(v=>add(g,'box',0x8bc4c8,v,1.45,1.33,.72,.65,.08));});
 put(14,4,g=>{for(let i=0;i<3;i++)add(g,'box',0xdca96f,(i-1)*1.25,.45,0,.95,.92,.82);cylinder(g,0x876348,0,1.65,-1,.12,.2,2.4);add(g,'box',0xa6b6ba,0,2.7,-1,1.7,.5,.6);});
 }else{
 put(-14,-8,g=>{cylinder(g,0xa0a1bc,0,1.65,0,.24,.35,3.3);let wheel=ring(g,0xf3c1d8,0,3.2,0,1.2,.15);wheel.rotation.x=0;for(let i=0;i<4;i++){let a=i*TAU/4,o=add(g,'box',0xf2e1ef,Math.sin(a)*.65,3.2+Math.cos(a)*.65,0,.25,1.15,.12);o.rotation.z=-a;}});
 put(14,6,g=>{for(let i=0;i<4;i++)ring(g,0xf5c7e7,0,.1,0,.7+i*.5,.08);crystal(g,0,0,0xfcc3d8,1.3);});
 }
}
function decorate(root,theme,seed,r=20,mini=false){
 let rnd=random(seed),num=mini?10:38;
 for(let i=0;i<num;i++){let a=(i/num)*TAU+rnd()*.17,rr=r*(.76+rnd()*.17),x=Math.cos(a)*rr,z=Math.sin(a)*rr;
  if(i%5===0){crystal(root,x,z,theme.color,mini?.65:1.1+rnd()*.6);continue;}
  let kind=theme.theme==='garden'||theme.theme==='lighthouse'?'pink':theme.theme==='workshop'?'gold':theme.theme==='harbor'?'pine':'green';
  tree(root,x,z,(mini?.45:.75)+rnd()*(mini?.28:.65),kind,rnd);
 }
 if(!mini){
  for(let i=0;i<65;i++){let a=rnd()*TAU,rr=15+rnd()*3.8;flower(root,Math.cos(a)*rr,Math.sin(a)*rr,[0xfdf0a4,0xffb0ca,theme.color][i%3],.75+rnd()*.38);}
  for(let i=0;i<6;i++){let a=i*TAU/6+.2;bench(root,Math.cos(a)*15,Math.sin(a)*15,-a);}
 }
}
function sky(scene,palette){
 scene.background=new T.Color(palette||0xa8d7ed);scene.fog=new T.Fog(palette||0xa8d7ed,85,230);
 const hemi=new T.HemisphereLight(0xe4f4ff,0x536a82,1.4);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffeac7,1.8);sun.position.set(-22,40,18);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-32,right:32,top:32,bottom:-32,near:1,far:100});sun.shadow.normalBias=.04;sun.shadow.bias=-.0004;scene.add(sun);
 const fill=new T.DirectionalLight(0xb4cafc,.5);fill.position.set(25,12,-28);scene.add(fill);
}
function ocean(scene){
 const uniforms={time:{value:0},deep:{value:new T.Color(0x347eab)},light:{value:new T.Color(0x79cbcf)}};
 const material=new T.ShaderMaterial({uniforms,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;uniform float time;uniform vec3 deep;uniform vec3 light;void main(){float w=sin(p.x*.16+p.y*.31+time*.42)+.35*sin(p.x*.42-p.y*.15-time*.29);float l=smoothstep(.955,.998,sin(p.x*.45+p.y*.73+time*.31))*smoothstep(.2,.8,sin(p.x*.29-p.y*.12));float v=clamp(.39+.11*w,.14,.72);gl_FragColor=vec4(mix(deep,light,v)+l*.075,1.);}`});
 const sea=new T.Mesh(new T.PlaneGeometry(400,400),material);sea.rotation.x=-Math.PI/2;sea.position.y=-10.4;scene.add(sea);return uniforms;
}
function clouds(scene,seed=18,edgeOnly=false){
 const rnd=random(seed),list=[];
 for(let i=0;i<14;i++){const g=new T.Group();g.position.set((rnd()-.5)*150,11+rnd()*13,-50+rnd()*100);if(edgeOnly&&Math.hypot(g.position.x,g.position.z)<44){let a=Math.atan2(g.position.z,g.position.x);g.position.x=Math.cos(a)*53;g.position.z=Math.sin(a)*53;}const scale=.9+rnd()*2.3;for(let j=0;j<4;j++)add(g,'sphere',0xf3f6fa,(j-1.5)*1.6,Math.sin(j*1.9)*.6,0,1.8,1.1,1.2,false);g.scale.setScalar(scale);g.userData.x=g.position.x;scene.add(g);list.push(g);}
 return list;
}
function spark(scene,col,x,y,z,count=20){
 const rnd=random(Math.floor(performance.now())+21),arr=[];
 for(let i=0;i<count;i++){let a=add(scene,'ico',new T.MeshBasicMaterial({color:col}),x,y,z,.16,.16,.16,false);arr.push({o:a,v:V((rnd()-.5)*6,1+rnd()*4,(rnd()-.5)*6),life:.8+rnd()*.7});}
 return arr;
}
export class World3D {
 constructor(canvas,labelRoot,callbacks){
  this.canvas=canvas;this.labelRoot=labelRoot;this.cb=callbacks;this.ok=false;this.keys=new Set();this.stick={x:0,y:0};this.labels=[];this.mode='map';this.destination=null;this.paused=false;this.player=null;this.markers=[];this.particles=[];this.choice=null;this.reduce=false;this.avatar=0;this.cameraAngle=.62;this.clock=0;this.last=performance.now();
  try{this.renderer=new T.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});this.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.55));this.renderer.shadowMap.enabled=true;this.renderer.shadowMap.type=T.PCFSoftShadowMap;this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.03;this.camera=new T.PerspectiveCamera(47,1,.1,250);this.scene=new T.Scene();this.ok=true;this.ray=new T.Raycaster();this.mouse=new T.Vector2();this.resizeObserver=new ResizeObserver(()=>this.resize());this.resizeObserver.observe(canvas.parentElement);this.resize();}catch(e){console.warn('WebGL unavailable',e);canvas.parentElement.classList.add('fallback');}
  window.addEventListener('keydown',e=>{if((['INPUT','TEXTAREA','SELECT'].includes(document.activeElement?.tagName)||(document.activeElement?.tagName==='BUTTON'&&(e.key===' '||e.key==='Enter')))&&!['Escape'].includes(e.key))return;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','w','a','s','d','W','A','S','D',' ','e','E','q','Q'].includes(e.key)){e.preventDefault();this.keys.add(e.key.toLowerCase());if(['e','E'].includes(e.key)&&!e.repeat)this.interact();if(e.key===' '&&!e.repeat)this.jump();if(['q','Q'].includes(e.key)&&!e.repeat)this.rotate();}});
  window.addEventListener('keyup',e=>this.keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>{this.keys.clear();this.stick={x:0,y:0};});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.keys.clear();this.stick={x:0,y:0};}});
  canvas.addEventListener('pointerdown',e=>{if(e.button!==0||!this.ok)return;this.onCanvas(e);});
  this.tick=this.tick.bind(this);requestAnimationFrame(this.tick);
 }
 resize(){if(!this.ok)return;this.wasPaused=false;const r=this.canvas.parentElement.getBoundingClientRect();if(!r.width||!r.height)return;this.renderer.setSize(r.width,r.height,false);this.camera.aspect=r.width/r.height;if(this.mode==='map'&&r.width>760)this.camera.setViewOffset(r.width,r.height,-Math.round(r.width*.14),Math.round(r.height*.13),r.width,r.height);else this.camera.clearViewOffset();this.camera.updateProjectionMatrix();}
 clear(){
  this.destination=null;this.player=null;this.jumpAt=null;this.keys.clear();this.stick={x:0,y:0};this.markers=[];this.labels.forEach(l=>l.el.remove());this.labels=[];this.particles=[];this.choice=null;this.arcade=null;
  if(this.ok){let old=this.scene;old.traverse(o=>{if(o.isMesh){if(!Object.values(geom).includes(o.geometry)&&!Array.from(cylGeoms.values()).includes(o.geometry))o.geometry.dispose();if(o.material&&!Array.from(mats.values()).includes(o.material))o.material.dispose?.();}});this.scene=new T.Scene();}
 }
 setReduced(v){this.reduce=v;}
 setAvatar(i){this.avatar=[0,1,2,3].includes(i)?i:0;if(this.player){const c=[0x4fb8df,0xd690c8,0x75ce9c,0xf1b073][this.avatar];const body=this.player.userData.body;body.children[0].material=mat(c);this.player.userData.arms.forEach(a=>a.children[0].material=mat(c));}}
 setQuality(low){if(!this.ok)return;this.renderer.setPixelRatio(low?1:Math.min(devicePixelRatio||1,1.55));this.renderer.shadowMap.enabled=!low;this.resize();}
 label(pos,text,fn,kind='station'){
  const el=document.createElement('button');el.type='button';el.className='world-label '+kind;el.textContent=text;el.addEventListener('click',e=>{e.stopPropagation();fn();});this.labelRoot.append(el);this.labels.push({pos,el,kind});return el;
 }
 map(islands,state){
  this.clear();this.mode='map';if(!this.ok)return;
  sky(this.scene,0xb3dce9);this.water=ocean(this.scene);this.cloudList=clouds(this.scene,18,true);
  const hub=new T.Group();this.scene.add(hub);landscape(hub,7,{ground:0xc9ebd6,rock:0x718ab8},99);
  platform(hub,0,0,3,0x74cdd4);cylinder(hub,0xeff4df,0,2.7,0,.7,1,5.4);add(hub,'ico2',new T.MeshStandardMaterial({color:0xffe6a4,emissive:0xffc86b,emissiveIntensity:1}),0,5.9,0,1,1.3,1);ring(hub,0xffefb8,0,5.9,0,1.4,.18);
  for(let i=0;i<5;i++){
   const cfg=islands[i],p=MAP_POS[i],g=new T.Group();g.position.set(p[0],0,p[1]);this.scene.add(g);landscape(g,8.4,cfg,i+2);decorate(g,cfg,40+i,7.5,true);batchStatic(g);
   const l=majorLandmark(g,cfg);l.scale.setScalar(1.09);l.position.z=-1;const done=state.islands[cfg.id]?.cleared;platform(g,0,3,1.5,done?0x99f4bc:cfg.color);arch(g,0,3,done?0xf9df9c:cfg.color,0,.65);
   const bridgeStart=V(p[0]*.35,-.20,p[1]*.35),bridgeEnd=V(p[0]*.69,-.20,p[1]*.69);bridge(this.scene,bridgeStart,bridgeEnd,done?0xaddfbf:0xbda5c4,.68);
   const el=this.label(V(p[0],5.8,p[1]),cfg.icon+' '+cfg.name+' '+(done?'✓':''),()=>this.cb.onIsland(i),'islandLabel');el.style.setProperty('--label-color',cfg.accent);
  }
  this.label(V(0,7.7,0),'✨ 마음별 등대',()=>this.cb.onFinal(), 'islandLabel finalLabel');
  this.camera.position.set(42,52,63);this.camera.lookAt(0,0,0);
 }
 island(cfg,progress){
  this.clear();this.mode='island';this.cfg=cfg;this.progress=progress;this.positions=LAYOUTS[cfg.id]||POS;if(!this.ok)return;
  sky(this.scene,cfg.sky);this.water=ocean(this.scene);this.cloudList=clouds(this.scene,12);
  const land=new T.Group();this.scene.add(land);landscape(land,21,cfg,197);
  decorate(land,cfg,73,21);themeProps(land,cfg,21);batchStatic(land);
  // 연결된 보행로를 따라 캐릭터가 걸어간다.
  const points=this.positions;
  if(cfg.id==='boundary'||cfg.id==='bond'){
   const path=new T.Mesh(new T.RingGeometry(cfg.id==='bond'?8:8.5,11.8,64),new T.MeshStandardMaterial({color:cfg.id==='bond'?0xe9d5c4:0xe9deb9,roughness:1,side:T.DoubleSide}));path.rotation.x=-Math.PI/2;path.position.y=.025;path.receiveShadow=true;land.add(path);
  }
  if(cfg.id==='play'){
   add(land,'box',0x71b9dc,0,.025,0,27,.035,2.5,false);
   for(let i=0;i<3;i++)bridge(land,V(-8+i*8,.13,-2),V(-8+i*8,.13,2),0xc7a675,2.3);
  }
  if(cfg.id==='repair'){add(land,'box',0xc4b79f,0,.026,0,19,.035,14,false);for(let i=-7;i<=7;i+=2)for(let j=-5;j<=5;j+=2)add(land,'box',i%4===1?0xd8c8ab:0xe3d2b7,i,.048,j,1.85,.035,1.85,false);}
  points.forEach((p,i)=>{lineBetween(land,V(0,.045,0),V(p[0],.045,p[1]),1.55,.05,cfg.id==='words'?0xf5dccc:0xe9deb9);if(i+1<points.length)lineBetween(land,V(p[0],.044,p[1]),V(points[i+1][0],.044,points[i+1][1]),1.25,.045,0xeadcc4);});
  this.landmark=majorLandmark(land,cfg);
  // 입장 광장, 색과 형태로 구분된 다섯 갈등 체험 장소
  platform(land,0,9,2.5,cfg.color);ring(land,0xffecb7,0,.25,9,2.2,.12);
  this.player=character([0x4fb8df,0xd690c8,0x75ce9c,0xf1b073][this.avatar]||0x4fb8df,0xf3c39d,0x46352e,true);this.player.position.set(0,.22,8);this.scene.add(this.player);this.characters=[this.player];
  const shirts=[0xec9c79,0x89c7f2,0xc9a4ef,0x8bd1aa,0xf4d28d],skins=[0xe7b68c,0xf3c8a2,0xb77d53,0xdec397,0xf1bb91];
  this.positions.forEach((p,i)=>{
   const group=new T.Group();group.position.set(p[0],0,p[1]);this.scene.add(group);
   const done=progress.done.includes(i),next=i===this.nextMission();
   platform(group,0,0,2.35,done?0x95e2aa:cfg.color);arch(group,0,-1.25,done?0xfadf99:cfg.color,0,.90);
   const a=character(shirts[i],skins[i],0x4e3b39);a.position.set(-.76,.23,0);a.rotation.y=.22;group.add(a);
   const b=character(shirts[(i+2)%5],skins[(i+2)%5],0x62433b);b.position.set(.76,.23,0);b.rotation.y=-.42;group.add(b);
   this.characters.push(a,b);
   const top=add(group,'ico2',new T.MeshStandardMaterial({color:done?0xffd975:cfg.color,emissive:done?0xffce65:cfg.color,emissiveIntensity:done?.65:.27}),0,3.12,0,.36,.55,.36);
   this.markers.push({type:'mission',i,pos:V(p[0],0,p[1]),group,top,actors:[a,b],done});
   this.label(V(p[0],3.85,p[1]),(done?'✓ ':next?'★ ':'')+(i+1)+'. '+cfg.missions[i].title,()=>this.goMission(i),done?'completedLabel':'station');
  });
  TOKEN_POS.forEach((p,i)=>{
   if(progress.tokens.includes(i))return;const g=new T.Group();g.position.set(p[0],.1,p[1]);this.scene.add(g);platform(g,0,0,.75,0x547f94);
   const gem=add(g,'ico2',new T.MeshStandardMaterial({color:0xffe5a5,emissive:0xffdf7b,emissiveIntensity:1,roughness:.35}),0,1,0,.45,.68,.45);this.markers.push({type:'token',i,pos:V(p[0],0,p[1]),group:g,top:gem});this.label(V(p[0],2.12,p[1]),'✦ '+cfg.tokens[i],()=>this.goToken(i),'tokenLabel');
  });
  const game=new T.Group();game.position.set(0,0,15.2);this.scene.add(game);platform(game,0,0,2.2,0x99c8d9);arch(game,0,0,0xc9a3eb,0,1.2);
  let jewel=add(game,'ico2',new T.MeshStandardMaterial({color:0xf8d582,emissive:0xf8d582,emissiveIntensity:.55}),0,3.6,0,.38,.55,.38);
  this.markers.push({type:'game',i:0,pos:V(0,0,15.2),group:game,top:jewel});
  this.label(V(0,4.38,15.2),progress.game?'✓ '+cfg.game.title:'✦ '+cfg.game.title,()=>this.goGame(),'gameLabel');
  this.cameraAngle=.37;this.camera.position.set(18,23,30);this.camera.lookAt(0,0,4);
 }
 nextMission(){return Math.min(4,Array.from({length:5},(_,i)=>i).find(i=>!this.progress?.done.includes(i))??4);}
 goMission(i){if(this.choice)return;const m=this.markers.find(x=>x.type==='mission'&&x.i===i);if(!m){this.cb.onMission(i);return;}this.navigate(m.pos.clone().add(V(0,0,1.6)),()=>this.cb.onMission(i));}
 goToken(i){if(this.choice)return;const m=this.markers.find(x=>x.type==='token'&&x.i===i);if(!m)return;this.navigate(m.pos.clone(),()=>this.collectToken(i));}
 goGame(){if(this.choice)return;const m=this.markers.find(x=>x.type==='game');if(!m){this.cb.onGame();return;}this.navigate(m.pos.clone().add(V(0,0,1)),()=>this.cb.onGame());}
 navigate(pos,cb){if(!this.ok||!this.player){cb?.();return;}this.destination={pos,cb};this.cb.onMovement?.('길을 따라 이동 중…');}
 teleport(pos){if(this.player)this.player.position.set(pos.x,.23,pos.z);this.jumpAt=null;this.destination=null;}
 collectToken(i){let m=this.markers.find(x=>x.type==='token'&&x.i===i);if(!m)return;this.particles.push(...spark(this.scene,0xffdc85,m.pos.x,1.3,m.pos.z,20));m.group.visible=false;this.markers=this.markers.filter(x=>x!==m);this.labels.filter(l=>l.kind==='tokenLabel'&&Math.abs(l.pos.x-m.pos.x)<.2&&Math.abs(l.pos.z-m.pos.z)<.2).forEach(l=>l.el.remove());this.labels=this.labels.filter(l=>l.el.isConnected);this.cb.onToken(i);}
 makeChoice(options,kind='decision',round=0){
  this.clearChoice();if(!this.ok)return;this.choice={options,kind,group:new T.Group(),markers:[],locked:false,round};this.scene.add(this.choice.group);this.landmark.visible=false;
  this.labels.forEach(l=>l.el.style.display='none');this.teleport(V(0,0,4.5));this.cameraAngle=0;this.destination=null;
  const g=this.choice.group;
  platform(g,0,0,8.75,0xcde0d8);this.choice.actors=[];if(kind==='decision'){[-3.8,3.8].forEach((x,i)=>{const actor=character(i?0xf2be89:0xa698e9,i?0xf4c99e:0xe8b98e,i?0x664839:0x4b3834);actor.position.set(x,.23,2);actor.rotation.y=i?-0.42:.42;g.add(actor);this.choice.actors.push(actor);});}
  // 5 distinct finale objects plus the three physical pathways.
  PICK_POS.forEach((p,i)=>{
   const q=new T.Group();q.position.set(p[0],0,p[1]);g.add(q);platform(q,0,0,1.9,this.cfg.color);
   arch(q,0,-.45,this.cfg.color,0,.85);
   const colors=[0xffe29c,0xa7ebed,0xe4baf6];let icon;
   if(kind==='signal'){cylinder(q,0x385c70,0,1.3,0,.16,.26,2.6);icon=add(q,'sphere',colors[i],0,2.75,0,.45,.45,.45);}
   else if(kind==='build'){icon=add(q,'box',colors[i],0,1.0,0,.95,.45,.8);icon.rotation.z=.18;}
   else if(kind==='link'){icon=ring(q,colors[i],0,1.25,0,.75,.13);icon.rotation.x=Math.PI/2;}
   else if(kind==='words'){icon=add(q,'sphere',colors[i],0,1.2,0,.64,.46,.64);}
   else{icon=add(q,'ico2',colors[i],0,1.17,0,.5,.62,.5);}
   const label=this.label(V(p[0],3.35,p[1]),String.fromCharCode(65+i)+' · '+options[i].slice(0,13)+(options[i].length>13?'…':''),()=>this.goChoice(i),'choiceLabel');
   this.choice.markers.push({pos:V(p[0],0,p[1]),q,icon,label});
  });
  if(kind==='build'){for(let i=0;i<4;i++)add(g,'box',i<round?0xe6c47e:0x778b98,-3+i*2,.35,-11,1.85,.45,1.5);}
  if(kind==='link'){for(let i=0;i<5;i++){const a=i*TAU/5,x=Math.cos(a)*5,z=-10+Math.sin(a)*2;add(g,'ico2',i<round?0x9ce2bc:0xe0c8ef,x,.8,z,.44);if(i<round)lineBetween(g,V(x,.08,z),V(0,.08,-10),.35,.12,0xb5e1ca);}}
  if(kind==='words'){for(let i=0;i<5;i++){const o=ring(g,i<round?0xffe296:0xd3b7e6,0,.17,-10,.8+i*.65,.06);o.material=mat(i<round?0xffe296:0xe2caec);}}
 }
 goChoice(i){if(!this.ok){this.cb.onChoice(i);return;}if(!this.choice||this.choice.locked)return;let m=this.choice.markers[i];if(!m)return;this.navigate(m.pos.clone().add(V(0,0,.25)),()=>this.selectChoice(i));}
 selectChoice(i){if(!this.choice||this.choice.locked)return;this.choice.locked=true;this.destination=null;this.cb.onChoice(i);}
 react(good,i){
  if(!this.ok||!this.choice)return;const m=this.choice.markers[i];if(m){let color=good?0x80ffce:0xffb887;m.icon.material=new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.66});this.particles.push(...spark(this.scene,color,m.pos.x,1.1,m.pos.z,good?25:12));}
  this.choice.actors?.forEach(a=>a.userData.reaction=good?'happy':'sad');if(this.choice.kind==='decision'){const cue=add(this.choice.group,'ico2',new T.MeshStandardMaterial({color:good?0xffd786:0x99c9e8,emissive:good?0xffd786:0x91c9ef,emissiveIntensity:.48}),3.8,3.0,2,.34,.44,.34);cue.rotation.y=.4;}if(good&&this.choice.kind==='build'){const x=-3+this.choice.round*2;add(this.choice.group,'box',0xffdd99,x,.62,-11,1.85,.45,1.5);}
 }
 clearChoice(){
  if(!this.choice)return;if(this.ok){const g=this.choice.group;g.traverse(o=>{if(o.isMesh){if(!Object.values(geom).includes(o.geometry)&&!Array.from(cylGeoms.values()).includes(o.geometry))o.geometry.dispose();if(o.material&&!Array.from(mats.values()).includes(o.material))o.material.dispose?.();}});this.scene.remove(g);}
  this.labels.filter(l=>l.kind==='choiceLabel').forEach(l=>l.el.remove());this.labels=this.labels.filter(l=>l.kind!=='choiceLabel');this.labels.forEach(l=>l.el.style.display='');this.choice=null;this.destination=null;if(this.landmark)this.landmark.visible=true;
 }
 returnFromChoice(i){this.clearChoice();if(this.player){const p=this.positions?.[i]||[0,9];this.teleport(V(p[0],0,p[1]+1.6));}}
 markCleared(i){const m=this.markers.find(x=>x.type==='mission'&&x.i===i);if(m){m.done=true;m.top.material=new T.MeshStandardMaterial({color:0xffd888,emissive:0xffd888,emissiveIntensity:.70});m.actors.forEach(a=>a.userData.reaction='happy');this.particles.push(...spark(this.scene,0xffdf96,m.pos.x,1.5,m.pos.z,18));}const l=this.labels.find(x=>x.kind==='station'&&Math.abs(x.pos.x-(this.positions?.[i]||[])[0])<.1);if(l){l.el.textContent='✓ '+(i+1)+'. '+this.cfg.missions[i].title;l.el.className='world-label completedLabel';}}
 rotate(){if(!this.choice)this.cameraAngle+=Math.PI/4;}
 jump(){if(!this.player||this.choice||this.paused||this.jumpAt!=null)return;this.jumpAt=this.clock;this.cb.onJump?.();}

 arcadeStart(cfg){
  this.clearChoice();if(!this.ok)return;this.mode='arcade';this.arcade={kind:cfg.id,count:0,total:4,targets:[],group:new T.Group(),carrying:null,index:0,stage:'source',started:this.clock,busy:false};
  const a=this.arcade;this.scene.add(a.group);
  this.labels.forEach(l=>l.el.style.display='none');
  this.markers.forEach(m=>{m.group.visible=false;});if(this.landmark)this.landmark.visible=false;
  this.teleport(V(0,0,10));this.cameraAngle=0;
  const g=a.group,make=(id,x,z,title,c,type='target')=>{
   const group=new T.Group();group.position.set(x,0,z);g.add(group);platform(group,0,0,1.25,c);
   const gem=add(group,'ico2',new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.38}),0,1.05,0,.42,.68,.42);
   let t={id,pos:V(x,0,z),group,gem,title,type,done:false};a.targets.push(t);
   t.label=this.label(V(x,2.55,z),title,()=>this.goArcade(id),'arcadeLabel');return t;
  };
  if(cfg.id==='boundary'){
   [[-8,6],[9,5],[-7,-8],[8,-9]].forEach((p,i)=>make(i,p[0],p[1],'🔎 사실 단서 '+(i+1),0x7cf0c9,'fact'));
   [[-12,-1],[12,-1]].forEach((p,i)=>make(10+i,p[0],p[1],'☁ 추측 바람',0xd2bce4,'guess'));
   this.cb.onArcadeProgress?.(0,4,'빛나는 사실 단서를 찾으세요. 추측은 사실을 확인할 때까지 잠시 멈춰요!');
  }
  if(cfg.id==='play'){
   this.teleport(V(0,0,12));a.gateStart=this.clock;
   [6,1,-4,-9].forEach((z,i)=>{
    const t=make(i,0,z,'🚦 신호 '+(i+1),0x9fcedc,'gate');
    arch(t.group,0,0,0xf9ca7d,0,1.12);t.light=add(t.group,'sphere',new T.MeshStandardMaterial({color:0xff866d,emissive:0xff866d,emissiveIntensity:.7}),0,3.06,0,.35);
    add(t.group,'box',0xf0e2ba,0,.23,.8,4.1,.07,.23);
    if(i>0)t.label.style.display='none';
   });
   this.cb.onArcadeProgress?.(0,4,'빨간 불에서는 멈춰요. 초록 불로 바뀌면 안전하게 통과하세요.');
  }
  if(cfg.id==='bond'){
   const names=['그림','책 읽기','축구','산책'],src=[[-8,7],[-11,-3],[2,-10],[11,-3]],dest=[[8,7],[10,2],[-2,8],[-10,3]];
   a.linkLines=[];a.pairs=[];
   names.forEach((name,i)=>{
    const p=src[i],q=dest[i],one=make(i*2,p[0],p[1],'💬 '+name+' 하고 싶어',0xbd9fe6,'source'),two=make(i*2+1,q[0],q[1],'✓ '+name+' 좋아요',0x83d6b1,'dest');
    one.pair=i;two.pair=i;one.name=name;two.name=name;
    const c1=character([0xa58de2,0xf9bd80,0x7fd0b7,0x70ade1][i],0xf0c49c,0x634838);c1.position.set(0,.23,0);one.group.add(c1);
    const c2=character([0x87d8d0,0xbf9de8,0xf3be82,0xec9d96][i],0xdfac80,0x513b32);c2.position.set(0,.23,0);two.group.add(c2);
    one.gem.visible=false;two.gem.visible=false;two.label.style.display='none';a.pairs.push([one,two]);
   });
   this.cb.onArcadeProgress?.(0,4,'하고 싶은 놀이를 말하는 친구에게 다가간 뒤, 같은 활동을 원하는 친구를 연결해요.');
  }
  if(cfg.id==='repair'){
   const names=['인정','공감','진심','실천'];
   [[-9,7],[10,6],[-7,-9],[9,-9]].forEach((p,i)=>{const t=make(i,p[0],p[1],'🧱 '+names[i]+' 조각',[0xf8c483,0x99dfc7,0xd8b6f1,0x93cbe8][i],'block');t.name=names[i];t.gem.visible=false;add(t.group,'box',[0xf8c483,0x99dfc7,0xd8b6f1,0x93cbe8][i],0,.8,0,.76,.6,.7);});
   let center=make(10,0,0,'🛠️ 조각 내려놓기',0xf4cf9d,'drop');center.gem.visible=false;
   // incomplete bridge in the rear, one segment added per repaired promise.
   for(let i=0;i<4;i++)add(g,'box',0x728999,-3+i*2,.16,-13,1.8,.18,1.8);
   this.cb.onArcadeProgress?.(0,4,'사과의 조각을 하나씩 집어서 공방 가운데에 가져다 놓으세요.');
  }
  if(cfg.id==='words'){
   const names=['다음엔 물어봐 줘','나도 잠깐 쉬고 싶어','모두에게 험담을 퍼뜨리자','불편했어. 그만해 줘'];
   [[-8,5],[9,6],[-8,-8],[9,-7]].forEach((p,i)=>{const t=make(i,p[0],p[1],(i===2?'🛑 ':'💬 ')+names[i],i===2?0xfbba87:0xf4a9d1,'bubble');t.name=names[i];t.harm=i===2;t.gem.visible=false;t.bubble=add(t.group,'sphere',new T.MeshStandardMaterial({color:i===2?0xfbd49e:0xffe2f1,emissive:0xe8a7c8,emissiveIntensity:.25,transparent:true,opacity:.89}),0,1.2,0,.72,.60,.72);});
   this.cb.onArcadeProgress?.(0,4,'말풍선을 하나씩 살펴봐요. 상처 주는 말은 멈추고, 존중하는 말에는 빛을 보내요.');
  }
 }
 goArcade(id){const a=this.arcade;if(!a||a.busy)return;const t=a.targets.find(x=>x.id===id&&!x.done);if(!t)return;
  if(a.kind==='play'&&t.id!==a.count){this.cb.onArcadeProgress?.(a.count,4,'앞의 신호를 먼저 통과해요.');return;}
  if(a.kind==='repair'&&a.carrying&&t.type!=='drop'){this.cb.onArcadeProgress?.(a.count,4,'먼저 들고 있는 조각을 가운데 공방에 내려놓아요.');return;}
  this.navigate(t.pos.clone(),()=>this.arcadeAction(t.id));}
 guideArcade(){
  const a=this.arcade;if(!a)return;
  let t;if(a.kind==='play')t=a.targets.find(x=>x.id===a.count);
  else if(a.kind==='repair')t=a.carrying?a.targets.find(x=>x.type==='drop'):a.targets.find(x=>x.type==='block'&&!x.done);
  else if(a.kind==='bond')t=a.carrying?a.pairs[a.carrying.pair][1]:a.targets.find(x=>x.type==='source'&&!x.done);
  else t=a.targets.find(x=>!x.done&&x.type!=='guess');
  if(t)this.goArcade(t.id);
 }
 arcadeAction(id){
  const a=this.arcade;if(!a||a.busy)return;const t=a.targets.find(x=>x.id===id);if(!t||t.done)return;
  const progress=(message)=>{this.cb.onArcadeProgress?.(a.count,a.total,message);if(a.count>=a.total){a.busy=true;this.destination=null;setTimeout(()=>this.cb.onArcadeComplete?.(),360);}};
  const vanish=(target)=>{target.done=true;target.group.visible=false;target.label.style.display='none';this.particles.push(...spark(this.scene,0xffe69c,target.pos.x,1.2,target.pos.z,20));};
  if(a.kind==='boundary'){
    if(t.type==='guess'){t.done=true;t.group.visible=false;t.label.style.display='none';progress('추측을 발견했어요. 확인하지 않은 이야기는 사실처럼 말하지 않아요.');return;}
    vanish(t);a.count++;progress('사실 단서 +1! 실제 행동, 반복, 피해와 마음을 살펴요.');return;
  }
  if(a.kind==='play'){
    if(id!==a.count)return;const green=this.signalGreen();if(!green){progress('빨간 신호예요! 친구가 불편하면 즉시 멈추고 기다려요.');return;}
    t.done=true;t.label.style.display='none';t.light.material=new T.MeshStandardMaterial({color:0x83ffad,emissive:0x83ffad,emissiveIntensity:.8});this.particles.push(...spark(this.scene,0x8affbd,t.pos.x,1.8,t.pos.z,14));a.count++;a.gateStart=this.clock;
    if(a.count<4){a.targets[a.count].label.style.display='';progress('안전하게 통과! 다음 신호도 확인해요.');}else progress('모든 신호를 확인했어요! 거절과 동의를 존중했어요.');return;
  }
  if(a.kind==='bond'){
    if(t.type==='source'){
      if(a.carrying)return progress('먼저 '+a.carrying.name+' 연결을 마무리해요.');
      a.carrying=t;t.label.style.display='none';a.targets.filter(x=>x.type==='dest'&&!x.done).forEach(x=>x.label.style.display='');
      progress(t.name+'을/를 원하는 친구의 동의를 구해요. 같은 놀이를 원하는 친구를 찾아보세요.');return;
    }
    if(t.type==='dest'){
      if(!a.carrying)return progress('먼저 하고 싶은 놀이를 말한 친구에게 다가가요.');
      if(t.pair!==a.carrying.pair)return progress('이 친구는 다른 놀이를 원해요. 그 선택도 존중하고 같은 활동을 원하는 친구를 찾아요.');
      const from=a.carrying;from.done=true;t.done=true;from.label.style.display='none';t.label.style.display='none';bridge(a.group,from.pos.clone().add(V(0,.17,0)),t.pos.clone().add(V(0,.17,0)),0x8fe3b9,.8);
      this.particles.push(...spark(this.scene,0xafffda,t.pos.x,1.4,t.pos.z,22));a.carrying=null;a.count++;a.targets.filter(x=>x.type==='dest'&&!x.done).forEach(x=>x.label.style.display='none');progress('서로 원하는 활동으로 다리가 생겼어요! 자유로운 선택이 우정을 이어요.');return;
    }
  }
  if(a.kind==='repair'){
   if(t.type==='block'){if(a.carrying)return progress('한 번에 한 조각씩 공방으로 가져가요.');a.carrying=t;vanish(t);t.done=false;t.carried=true;t.group.visible=false;t.label.style.display='none';
    a.carry=add(this.player,'box',0xffdf9d,0,.95,.65,.48,.37,.4);progress(t.name+' 조각을 들었어요. 가운데 공방에 내려놓아요.');return;}
   if(t.type==='drop'){if(!a.carrying)return progress('먼저 섬에 놓인 사과 조각을 찾아요.');a.carrying.done=true;a.carrying=null;if(a.carry){this.player.remove(a.carry);a.carry=null;}add(a.group,'box',0xffd28a,-3+a.count*2,.42,-13,1.8,.38,1.8);this.particles.push(...spark(this.scene,0xffd28a,0,1.1,0,20));a.count++;progress('회복의 다리 +1! 사과는 인정과 공감, 진심과 실천을 담아요.');return;}
  }
  if(a.kind==='words'){vanish(t);a.count++;progress(t.harm?'상처 주는 소문의 확산을 멈췄어요! 필요하면 어른에게 알려요.':'존중하는 말에 빛을 보냈어요. 내 마음과 친구의 마음을 함께 지켜요.');}
 }
 signalGreen(){const a=this.arcade;if(!a||a.kind!=='play')return true;return ((this.clock-a.gateStart)%6)>=2.3;}
 arcadeTick(moving){
  const a=this.arcade;if(!a||a.busy||!this.player)return;
  if(a.kind==='play'){
    const t=a.targets[a.count];if(!t)return;const green=this.signalGreen(),col=green?0x85ffb2:0xff8b81;if(t._green!==green){t._green=green;t.light.material.color.set(col);t.light.material.emissive.set(col);t.label.textContent=green?'🟢 이제 이동해요':'🔴 멈춰요!';t.label.classList.toggle('redSignal',!green);}
    // A gentle visible barrier prevents passing a stop signal, rather than deducting points.
    if(!green&&this.player.position.z<t.pos.z+.95&&this.player.position.z>t.pos.z-2.5)this.player.position.z=t.pos.z+.95;
    if(green&&Math.abs(this.player.position.x)<1.9&&this.player.position.z<t.pos.z+.36&&this.player.position.z>t.pos.z-1.3)this.arcadeAction(t.id);
  }else if(!this.destination){const p=this.player.position;const t=a.targets.find(t=>!t.done&&t.group.visible&&t.label.style.display!=='none'&&t.pos.distanceTo(p)<1.05);if(t&&moving)this.arcadeAction(t.id);}
  if(a.kind==='words'&&!this.reduce)a.targets.forEach(t=>{if(!t.done&&t.bubble)t.bubble.position.y=1.2+Math.sin(this.clock*1.8+t.id)*.18;});
 }
 onCanvas(e){
  if(!['island','arcade'].includes(this.mode)||!this.player)return;const r=this.canvas.getBoundingClientRect();this.mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);this.ray.setFromCamera(this.mouse,this.camera);const target=V();if(!this.ray.ray.intersectPlane(new T.Plane(V(0,1,0),0),target))return;
  if(target.length()>20)return;
  if(this.arcade){const m=this.arcade.targets.find(t=>!t.done&&t.group.visible&&t.label.style.display!=='none'&&t.pos.distanceTo(target)<1.5);if(m){this.goArcade(m.id);return;}}
  if(this.choice){const c=this.choice.markers.findIndex(m=>m.pos.distanceTo(target)<1.9);if(c>=0){this.goChoice(c);return;}}
  this.navigate(target,()=>{});
 }
 interact(){
  if(!['island','arcade'].includes(this.mode)||!this.player)return;
  if(this.arcade){const m=this.arcade.targets.find(t=>!t.done&&t.group.visible&&t.label.style.display!=='none'&&t.pos.distanceTo(this.player.position)<2.5);if(m)this.arcadeAction(m.id);else this.cb.onMovement?.('빛나는 표지 가까이 이동해요.');return;}
  if(this.choice){let i=this.choice.markers.findIndex(m=>m.pos.distanceTo(V(this.player.position.x,0,this.player.position.z))<2.3);if(i>=0)this.selectChoice(i);return;}
  let m=this.markers.filter(m=>m.group.visible).sort((a,b)=>a.pos.distanceTo(this.player.position)-b.pos.distanceTo(this.player.position))[0];
  if(!m||m.pos.distanceTo(this.player.position)>3.4){this.cb.onMovement?.('빛나는 표지 가까이 이동한 뒤 이야기해요.');return;}
  if(m.type==='mission')this.cb.onMission(m.i);else if(m.type==='token')this.collectToken(m.i);else this.cb.onGame();
 }
 tick(now){
  requestAnimationFrame(this.tick);if(!this.ok)return;const dt=clamp((now-this.last)/1000,0,.15);this.last=now;if(this.paused){if(!this.wasPaused){this.renderer.render(this.scene,this.camera);this.updateLabels();this.wasPaused=true;}return;}this.wasPaused=false;this.clock+=dt;const t=this.clock;
  if(this.water&&!this.reduce)this.water.time.value=t;
  this.cloudList?.forEach((g,i)=>{if(!this.reduce)g.position.x=g.userData.x+Math.sin(t*.075+i)*3;});
  if(this.mode==='map'){if(!this.reduce){const a=.61+Math.sin(t*.05)*.10;const radius=this.camera.aspect<1.15?86:72;this.camera.position.set(Math.sin(a)*radius,57,Math.cos(a)*radius);this.camera.lookAt(0,0,0);}}
  else if(this.player){
   let x=(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0)+this.stick.x,z=(this.keys.has('s')||this.keys.has('arrowdown')?1:0)-(this.keys.has('w')||this.keys.has('arrowup')?1:0)+this.stick.y,moving=false;
   let dir=V(),autoDistance=Infinity;
   if(Math.abs(x)+Math.abs(z)>.10){this.destination=null;const a=this.cameraAngle;dir.set(x*Math.cos(a)+z*Math.sin(a),0,-x*Math.sin(a)+z*Math.cos(a));}
   else if(this.destination){dir=this.destination.pos.clone().sub(V(this.player.position.x,0,this.player.position.z));autoDistance=dir.length();if(autoDistance<.25){const cb=this.destination.cb;this.destination=null;cb?.();dir.set(0,0,0);}}
   if(dir.length()>.05){moving=true;dir.normalize();this.player.position.addScaledVector(dir,Math.min(dt*8.5,autoDistance));let p=V(this.player.position.x,0,this.player.position.z);if(p.length()>19.4){p.setLength(19.4);this.player.position.x=p.x;this.player.position.z=p.z;}this.player.rotation.y=Math.atan2(dir.x,dir.z);}
   if(this.jumpAt!=null){const j=(t-this.jumpAt)/.65;if(j>=1){this.jumpAt=null;this.player.position.y=.23;}else this.player.position.y=.23+Math.sin(Math.PI*j)*1.1;}
   const p=this.player.position,angle=this.cameraAngle;
   const cameraTarget=this.choice?V(0,23,19):V(p.x+Math.sin(angle)*13,p.y+18.5,p.z+Math.cos(angle)*13);
   this.camera.position.lerp(cameraTarget,this.reduce?1:1-Math.pow(.0006,dt));if(this.choice)this.camera.lookAt(0,0,-.7);else this.camera.lookAt(p.x,p.y+.5,p.z-1.2);
   pose(this.player,t,moving);
   this.characters?.filter(a=>a!==this.player).forEach(a=>pose(a,t,false,a.userData.reaction||''));this.choice?.actors?.forEach(a=>pose(a,t,false,a.userData.reaction||''));
   this.markers.forEach(m=>{if(m.top&&!this.reduce){m.top.rotation.y=t*.7;m.top.position.y=(m.type==='token'?1: m.type==='game'?3.6:3.12)+Math.sin(t*2+m.i)*.12;}});
   if(!this.choice&&!this.arcade&&!moving){let 가까운=this.markers.find(m=>m.type==='token'&&m.pos.distanceTo(p)<.95);if(가까운)this.collectToken(가까운.i);}
   if(this.arcade)this.arcadeTick(moving);
   if(this.choice&&!this.choice.locked&&moving&&!this.destination){const i=this.choice.markers.findIndex(m=>m.pos.distanceTo(p)<1.4);if(i>=0)this.selectChoice(i);}
  }
  this.particles=this.particles.filter(p=>{p.life-=dt;if(p.life<=0){this.scene.remove(p.o);p.o.material.dispose();return false;}p.o.position.addScaledVector(p.v,dt);p.v.y-=dt*4;return true;});
  this.renderer.render(this.scene,this.camera);
  this.updateLabels();if(this.player&&!this.choice&&this.clock-(this.lastMini||0)>.1){this.lastMini=this.clock;this.updateMiniMap();}
 }
 updateMiniMap(){
  if(!this.player||!this.ok)return;const el=document.getElementById('miniMapCanvas');if(!el)return;
  const c=el.getContext('2d');if(!c)return;const s=75,scale=3.1,pt=(p)=>[s+p.x*scale,s+p.z*scale];
  c.clearRect(0,0,150,150);c.fillStyle='#174059';c.beginPath();c.arc(s,s,68,0,TAU);c.fill();c.strokeStyle='#87d9dc';c.lineWidth=1.5;c.stroke();
  c.fillStyle='#8cc6b4';c.beginPath();c.arc(s,s,62,0,TAU);c.fill();
  const markers=this.arcade?this.arcade.targets.filter(t=>!t.done&&t.group.visible&&t.label.style.display!=='none'):this.markers.filter(m=>m.group.visible);
  if(this.destination){const [x,z]=pt(this.player.position),[tx,tz]=pt(this.destination.pos);c.strokeStyle='#fff4bb';c.lineWidth=2;c.setLineDash([3,3]);c.beginPath();c.moveTo(x,z);c.lineTo(tx,tz);c.stroke();c.setLineDash([]);}
  markers.forEach(m=>{const [x,z]=pt(m.pos);c.fillStyle=m.type==='token'?'#fff18c':m.type==='game'?'#b885ec':m.done?'#48b887':'#effbff';c.beginPath();c.arc(x,z,m.type==='token'?3.5:4.7,0,TAU);c.fill();c.strokeStyle='#31617b';c.lineWidth=.65;c.stroke();});
  const [x,z]=pt(this.player.position);c.fillStyle='#2266c1';c.beginPath();c.arc(x,z,5.8,0,TAU);c.fill();c.strokeStyle='white';c.lineWidth=2;c.stroke();
  c.font='bold 10px sans-serif';c.fillStyle='#fff';c.textAlign='center';c.fillText('N',75,10);
 }
 updateLabels(){
  const r=this.canvas.getBoundingClientRect(),v=V();
  for(const l of this.labels){if(this.choice&&l.kind!=='choiceLabel'){l.el.style.visibility='hidden';continue;}v.copy(l.pos).project(this.camera);const visible=v.z>-1&&v.z<1&&Math.abs(v.x)<1.12&&Math.abs(v.y)<1.1;l.el.style.visibility=visible?'visible':'hidden';if(visible){l.el.style.left=((v.x+1)*r.width/2)+'px';l.el.style.top=((1-v.y)*r.height/2)+'px';}}
 }
}
