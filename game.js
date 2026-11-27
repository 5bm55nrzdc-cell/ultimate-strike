import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x8295a1);
scene.fog = new THREE.FogExp2(0x8295a1, 0.012);
const camera = new THREE.PerspectiveCamera(76, innerWidth/innerHeight, .08, 130);
camera.position.set(0,1.7,10);
const renderer = new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});
renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));
renderer.setSize(innerWidth,innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
$('game-root').prepend(renderer.domElement);

scene.add(new THREE.HemisphereLight(0xd9e8f0,0x343b42,1.35));
const ambient = new THREE.AmbientLight(0x9eb7c8,.28);scene.add(ambient);
const sun = new THREE.DirectionalLight(0xffe2bd,2.65);
sun.position.set(-16,28,12);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
sun.shadow.camera.left=-28;sun.shadow.camera.right=28;sun.shadow.camera.top=28;sun.shadow.camera.bottom=-28;
sun.shadow.bias=-.00025;scene.add(sun);
const mats={
 floor:new THREE.MeshStandardMaterial({color:0x666d70,roughness:.96,metalness:.04}),
 wall:new THREE.MeshStandardMaterial({color:0xaaa99f,roughness:.88,metalness:.06}),
 dark:new THREE.MeshStandardMaterial({color:0x39434a,roughness:.78,metalness:.16}),
 trim:new THREE.MeshStandardMaterial({color:0x202c34,roughness:.62,metalness:.32}),
 blue:new THREE.MeshStandardMaterial({color:0x267d9f,roughness:.42,metalness:.38}),
 red:new THREE.MeshStandardMaterial({color:0xb83c43,roughness:.45,metalness:.24}),
 glow:new THREE.MeshStandardMaterial({color:0x52dcff,emissive:0x1689aa,emissiveIntensity:1.6,roughness:.3}),
 crate:new THREE.MeshStandardMaterial({color:0x665a49,roughness:.94,metalness:.03}),
 floorMark:new THREE.MeshBasicMaterial({color:0xb8c3c4}),
 hazard:new THREE.MeshStandardMaterial({color:0xd29b42,roughness:.72,metalness:.12}),
 metal:new THREE.MeshStandardMaterial({color:0x66747b,roughness:.38,metalness:.72})
};
const colliders=[];
const mapVariant=new THREE.Group();scene.add(mapVariant);
let activeMap='citadel',gameMode='elimination';
const variantColliders=[];
function buildMapVariant(){
 while(mapVariant.children.length){const item=mapVariant.children[0];mapVariant.remove(item);item.geometry?.dispose?.()}
 variantColliders.length=0;
 const add=(x,y,z,w,h,d,material)=>{
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;mapVariant.add(mesh);
  variantColliders.push({x,z,w,d,minY:0,maxY:h});
 };
 if(activeMap==='depot'){
  add(-10,1.1,-5,4.2,2.2,2.4,mats.crate);add(10,1.1,5,4.2,2.2,2.4,mats.crate);
  add(-5,1.35,11,2.5,2.7,2.5,mats.dark);add(5,1.35,-11,2.5,2.7,2.5,mats.dark);
  add(0,.8,-5,3.2,1.6,1.8,mats.metal);add(0,.8,5,3.2,1.6,1.8,mats.metal);
 }else{
  add(-11,1.3,6,3.4,2.6,2.1,mats.dark);add(11,1.3,-6,3.4,2.6,2.1,mats.dark);
 }
}
function selectMatchSetup(){
 gameMode=$('mode-select').value;activeMap=$('map-select').value;
 buildMapVariant();
}
function block(x,y,z,w,h,d,mat,collide=true){
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;scene.add(m);
 if(collide)colliders.push({x,z,w,d,minY:0,maxY:h});return m;
}
const ground=new THREE.Mesh(new THREE.PlaneGeometry(100,100),mats.floor);ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
// Compact original arena: lanes, cover, towers and connecting corridors.
block(0,2,-18,42,4,1,mats.wall);block(0,2,18,42,4,1,mats.wall);
block(-21,2,0,1,4,36,mats.wall);block(21,2,0,1,4,36,mats.wall);
block(-8,1.5,-8,1,3,14,mats.wall);block(8,1.5,8,1,3,14,mats.wall);
block(0,1.5,0,8,3,1,mats.dark);
block(-14,1.2,0,5,2.4,1.2,mats.wall);block(14,1.2,0,5,2.4,1.2,mats.wall);
block(-13,1.5,-12,5,3,4,mats.dark);block(13,1.5,12,5,3,4,mats.dark);
block(0,1,10,5,2,2,mats.crate);block(0,1,-10,5,2,2,mats.crate);
block(-3,1.1,4,2.2,2.2,2.2,mats.crate);block(3,1.1,-4,2.2,2.2,2.2,mats.crate);
for(let x=-18;x<=18;x+=6){block(x,.08,-17.35,4,.16,.12,mats.trim,false);block(x,.08,17.35,4,.16,.12,mats.trim,false)}
// Scattered visual details
for(let i=0;i<16;i++){const x=(Math.random()-.5)*34,z=(Math.random()-.5)*28;const p=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,.12),mats.trim);p.position.set(x,.07,z);scene.add(p)}
// Architectural details: floor markings, wall panels, industrial supports and ceiling lights.
function detailBox(x,y,z,w,h,d,mat,rz=0){
 const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);
 mesh.position.set(x,y,z);mesh.rotation.z=rz;mesh.castShadow=true;mesh.receiveShadow=true;scene.add(mesh);return mesh;
}
for(let x=-18;x<=18;x+=6){
 detailBox(x,.012,0,.055,.018,33,mats.floorMark);
 detailBox(x,.014,-17.35,4,.025,.08,mats.hazard);
 detailBox(x,.014,17.35,4,.025,.08,mats.hazard);
}
for(let z=-12;z<=12;z+=6){
 detailBox(0,.013,z,39,.018,.045,mats.floorMark);
}
for(let side of [-1,1]){
 for(let z=-14;z<=14;z+=7){
  detailBox(side*20.35,2,z,.16,3.35,3.8,mats.dark);
  detailBox(side*20.23,2.2,z,.08,2.3,2.7,mats.wall);
  detailBox(side*19.98,3.75,z,.12,.12,3.2,mats.hazard);
 }
}
for(let z of [-16,0,16]){
 detailBox(0,4.35,z,40,.18,.22,mats.trim);
 for(let x of [-16,-8,0,8,16]){
  detailBox(x,4.1,z,.16,.55,.16,mats.metal);
 }
}
for(let x of [-12,0,12]){
 const lamp=detailBox(x,5.35,0,3.2,.12,.42,mats.glow);
 const light=new THREE.PointLight(0x9bdfff,1.15,15);light.position.set(x,5.05,0);scene.add(light);
}
for(let x of [-17,17]){
 for(let z of [-10,10]){
  const pillar=detailBox(x,2,z,.55,4,.55,mats.metal);
  detailBox(x,3.7,z,.72,.16,.72,mats.hazard);
 }
}
// Reinforced crate edges make cover readable at a glance.
for(const p of [[0,10],[0,-10],[-3,4],[3,-4]]){
 const [x,z]=p;
 for(const side of [-1,1])detailBox(x+side*1.03,1.02,z,.08,2.05,2.08,mats.metal);
}
const player={pos:new THREE.Vector3(0,0,13),vel:new THREE.Vector3(),yaw:0,pitch:0,hp:100,ammo:24,reserve:96,alive:true,onGround:true};
const raycaster=new THREE.Raycaster();raycaster.far=65;
let running=false,paused=false,locked=false,scoreBlue=0,scoreRed=0,round=1,timeLeft=90,last=performance.now(),fireCooldown=0,reloading=false;
let weaponKick=0,weaponReloadTilt=0,shotSpread=0.004;
let keys={},moveStick={x:0,y:0},lookTouch=null,lookLast=null,roundOver=false;
const bots=[],projectiles=[],effects=[];
const arenaMeshes=[];
function makeBot(i){
 const root=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,4,8),mats.red);body.position.y=1.02;body.castShadow=true;root.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),new THREE.MeshStandardMaterial({color:0xc5a58b}));head.position.y=1.72;root.add(head);
 const visor=new THREE.Mesh(new THREE.BoxGeometry(.32,.08,.08),mats.glow);visor.position.set(0,1.75,-.19);root.add(visor);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.48,.55,.2),mats.dark);pack.position.set(0,1.08,.32);root.add(pack);
 const limbMat=new THREE.MeshStandardMaterial({color:0x303b43,roughness:.82});
 const makeLimb=(x,y,length,width)=>{
  const pivot=new THREE.Group();pivot.position.set(x,y,0);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(width,length,width),limbMat);mesh.position.y=-length/2;mesh.castShadow=true;pivot.add(mesh);root.add(pivot);return pivot;
 };
 const leftArm=makeLimb(-.49,1.38,.58,.17),rightArm=makeLimb(.49,1.38,.58,.17);
 const leftLeg=makeLimb(-.19,.72,.68,.22),rightLeg=makeLimb(.19,.72,.68,.22);
 const bot={root,leftArm,rightArm,leftLeg,rightLeg,hp:100,alive:true,team:'red',speed:2.0+Math.random()*.55,shoot:1+Math.random()*1.4,phase:Math.random()*6.28,spawn:new THREE.Vector3((i%2?1:-1)*(8+Math.random()*5),0,(Math.random()-.5)*22)};
 root.position.copy(bot.spawn);scene.add(root);bots.push(bot);arenaMeshes.push(body,head,visor,pack);
}
for(let i=0;i<6;i++)makeBot(i);
function buildWeapon(){
 const group=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.18,.19,.68),new THREE.MeshStandardMaterial({color:0x263746,metalness:.65,roughness:.32}));group.add(body);
 const top=new THREE.Mesh(new THREE.BoxGeometry(.12,.09,.3),mats.blue);top.position.y=.13;group.add(top);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.34,12),mats.dark);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.01,-.45);group.add(barrel);
 const core=new THREE.Mesh(new THREE.BoxGeometry(.09,.07,.28),mats.glow);core.position.set(0,-.015,-.05);group.add(core);
 const grip=new THREE.Mesh(new THREE.BoxGeometry(.13,.22,.2),new THREE.MeshStandardMaterial({color:0x17232b,roughness:.72}));grip.position.set(0,-.17,-.12);group.add(grip);
 const sight=new THREE.Mesh(new THREE.BoxGeometry(.07,.045,.12),new THREE.MeshStandardMaterial({color:0x101820,metalness:.6,roughness:.25}));sight.position.set(0,.19,-.12);group.add(sight);
 group.position.set(.32,-.27,-.62);camera.add(group);return group;
}
const weapon=buildWeapon();scene.add(camera);
const muzzle=new THREE.PointLight(0x56dfff,0,4);muzzle.position.set(.32,-.22,-1.05);camera.add(muzzle);
function blocked(x,z,r=.38){
 for(const c of colliders)if(Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)return true;
 for(const c of variantColliders)if(Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)return true;
 return false;
}
function hasLineOfSight(from,to){
 const dx=to.x-from.x,dz=to.z-from.z,steps=Math.ceil(Math.hypot(dx,dz)/.45);
 for(let i=1;i<steps;i++){
  const t=i/steps,x=from.x+dx*t,z=from.z+dz*t;
  if(colliders.some(c=>Math.abs(x-c.x)<c.w/2&&Math.abs(z-c.z)<c.d/2)||variantColliders.some(c=>Math.abs(x-c.x)<c.w/2&&Math.abs(z-c.z)<c.d/2))return false;
 }
 return true;
}
function movePlayer(dt){
 const forward=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 const right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
 const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-moveStick.y;
 const s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveStick.x;
 const dir=forward.multiplyScalar(f).add(right.multiplyScalar(s));if(dir.length()>1)dir.normalize();
 const sprint=!!keys.ShiftLeft;
 const maxSpeed=sprint?7.2:5.2;
 const acceleration=dir.lengthSq()>0?19:14;
 const targetX=dir.x*maxSpeed,targetZ=dir.z*maxSpeed;
 player.vel.x=THREE.MathUtils.damp(player.vel.x,targetX,acceleration,dt);
 player.vel.z=THREE.MathUtils.damp(player.vel.z,targetZ,acceleration,dt);
 const nx=player.pos.x+player.vel.x*dt,nz=player.pos.z+player.vel.z*dt;
 if(!blocked(nx,player.pos.z))player.pos.x=THREE.MathUtils.clamp(nx,-19.7,19.7);else player.vel.x=0;
 if(!blocked(player.pos.x,nz))player.pos.z=THREE.MathUtils.clamp(nz,-16.7,16.7);else player.vel.z=0;
 player.vel.y-=18*dt;player.pos.y+=player.vel.y*dt;if(player.pos.y<=0){player.pos.y=0;player.vel.y=0;player.onGround=true;}
 const horizontalSpeed=Math.hypot(player.vel.x,player.vel.z);
 const bob=player.onGround?Math.sin(performance.now()*(sprint?.015:.011))*(sprint?.035:.018)*Math.min(1,horizontalSpeed/3):0;
 camera.position.set(player.pos.x,1.68+player.pos.y+bob,player.pos.z);
 camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
 weaponKick=Math.max(0,weaponKick-dt*.72);weapon.position.y=-.27+Math.sin(performance.now()*.012)*(.008*(dir.length()>0?1:0))-weaponKick*.32;weapon.position.z=-.62+weaponKick*.72;weapon.rotation.x=weaponKick*.55+weaponReloadTilt*.72;weapon.rotation.z=weaponReloadTilt*.16; muzzle.intensity=Math.max(0,muzzle.intensity-dt*18);
}
function message(t){$('message').textContent=t;clearTimeout(message.timer);message.timer=setTimeout(()=>$('message').textContent='',1700)}
function updateHud(){$('health').textContent=player.hp;$('health-fill').style.width=player.hp+'%';$('ammo').textContent=player.ammo;$('blue-score').textContent=scoreBlue;$('red-score').textContent=scoreRed;$('round').textContent=round;$('timer').textContent='00:'+String(Math.max(0,timeLeft|0)).padStart(2,'0');$('mode-label').textContent=gameMode==='survival'?'ВЫЖИВАНИЕ':'КОМАНДНЫЙ БОЙ'}
function makeBurst(pos,color=0x5bdcff){const g=new THREE.SphereGeometry(.16,8,8),m=new THREE.MeshBasicMaterial({color,transparent:true});const o=new THREE.Mesh(g,m);o.position.copy(pos);scene.add(o);effects.push({o,life:.22,max:.22})}
function shoot(){
 if(!running||roundOver||!player.alive||fireCooldown>0||reloading)return;
 if(player.ammo<=0){message('НУЖНА ПЕРЕЗАРЯДКА');return}
 player.ammo--;fireCooldown=.145;weaponKick=Math.min(weaponKick+.095,.24);player.pitch=THREE.MathUtils.clamp(player.pitch+.012,-1.3,1.35);
 muzzle.intensity=3.2;
 const spread=shotSpread+(player.vel.length()>.1?.012:0)+(player.pos.y>.05?.008:0);
 raycaster.setFromCamera(new THREE.Vector2((Math.random()-.5)*spread,(Math.random()-.5)*spread),camera);
 const targets=bots.filter(b=>b.alive&&b.team==='red').flatMap(b=>b.root.children);
 const hits=raycaster.intersectObjects(targets,false);
 if(hits.length){
  const obj=hits[0].object,bot=bots.find(b=>b.root.children.includes(obj));
  if(bot){
   const headshot=obj===bot.root.children[1],damage=headshot?100:34;
   bot.hp-=damage;makeBurst(hits[0].point,headshot?0xffd36b:0x68e4ff);
   message(headshot?'ПОПАДАНИЕ В ГОЛОВУ':'ПОПАДАНИЕ');
   if(bot.hp<=0){bot.alive=false;bot.root.visible=false;scoreBlue++;message('ЦЕЛЬ НЕЙТРАЛИЗОВАНА');updateHud();if(gameMode==='elimination'&&scoreBlue>=5)finish(true);else{clearTimeout(bot.respawnTimer);bot.respawnTimer=setTimeout(()=>{if(running&&!roundOver)respawnBot(bot)},1800)}}
  }
 }
 updateHud();
}
function reload(){if(reloading||player.ammo===24||player.reserve<=0||!running)return;reloading=true;weaponReloadTilt=1;message('ПЕРЕЗАРЯДКА');setTimeout(()=>{const n=Math.min(24-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;reloading=false;weaponReloadTilt=0;updateHud()},1250)}
function respawnBot(bot){bot.hp=100;bot.alive=true;bot.root.visible=true;bot.root.position.copy(bot.spawn);bot.shoot=1.2+Math.random()*1.4}
function enemyFire(bot){
 const start=bot.root.position.clone().add(new THREE.Vector3(0,1.5,0));const end=camera.position.clone();const dir=end.sub(start).normalize();
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xff596c}));orb.position.copy(start);scene.add(orb);projectiles.push({mesh:orb,dir:dir.multiplyScalar(12),life:2});
}
function updateBots(dt){
 for(let index=0;index<bots.length;index++){
  const bot=bots[index];if(!bot.alive)continue;
  const toPlayer=player.pos.clone().sub(bot.root.position);toPlayer.y=0;
  const dist=toPlayer.length();
  const toward=dist>.001?toPlayer.clone().normalize():new THREE.Vector3(0,0,1);
  const visible=hasLineOfSight(bot.root.position,player.pos);
  const side=new THREE.Vector3(-toward.z,0,toward.x);
  // Squad members use different preferred distances and flank directions.
  const preferred= index%3===0?7.5:index%3===1?10.5:6;
  let forward=dist>preferred+1?1:dist<preferred-1?-.55:0;
  if(!visible)forward=1;
  const flank=Math.sin(performance.now()*.00075+bot.phase)*(index%2?1:-1);
  let desired=toward.clone().multiplyScalar(forward).add(side.clone().multiplyScalar(flank*.9));
  if(desired.lengthSq()<.04)desired.copy(side).multiplyScalar(flank);
  desired.normalize();
  // Try alternate directions when cover blocks the preferred route.
  const candidates=[desired,side.clone(),side.clone().negate(),toward.clone(),toward.clone().negate()];
  let chosen=null,best=-Infinity;
  for(const candidate of candidates){
   const testX=bot.root.position.x+candidate.x*.8,testZ=bot.root.position.z+candidate.z*.8;
   if(blocked(testX,testZ,.48))continue;
   const alignment=candidate.dot(desired);
   const spacing=Math.abs(dist-preferred);
   const score=alignment*2.2-(spacing>0?Math.abs((dist+(candidate.dot(toward)*.8))-preferred)*.035:0);
   if(score>best){best=score;chosen=candidate}
  }
  let moving=false;
  if(chosen){
   moving=true;
   const speed=bot.speed*(visible&&dist<preferred+2?.78:1);
   const step=chosen.clone().multiplyScalar(speed*dt);
   const nx=bot.root.position.x+step.x,nz=bot.root.position.z+step.z;
   if(!blocked(nx,bot.root.position.z,.44))bot.root.position.x=THREE.MathUtils.clamp(nx,-19.2,19.2);
   if(!blocked(bot.root.position.x,nz,.44))bot.root.position.z=THREE.MathUtils.clamp(nz,-16.2,16.2);
  }
  const gait=moving?Math.sin(performance.now()*.009+bot.phase):0;
  bot.leftLeg.rotation.x=gait*.62;bot.rightLeg.rotation.x=-gait*.62;
  bot.leftArm.rotation.x=-gait*.38;bot.rightArm.rotation.x=gait*.38;
  bot.root.position.y=moving?Math.abs(gait)*.045:0;
  bot.root.lookAt(player.pos.x,1,player.pos.z);
  bot.shoot-=dt;
  const aimPoint=player.pos.clone();aimPoint.y+=1.1;
  if(visible&&dist<24&&bot.shoot<=0){
   enemyFire(bot);bot.shoot=1.5+Math.random()*1.25;
  }else if(!visible&&bot.shoot<.2){bot.shoot=.35+Math.random()*.35}
 }
}
function updateProjectiles(dt){
 for(let i=projectiles.length-1;i>=0;i--){
  const p=projectiles[i],previous=p.mesh.position.clone();
  p.mesh.position.addScaledVector(p.dir,dt);p.life-=dt;
  // A projectile is consumed on impact, so one shot can only damage once.
  const closest=new THREE.Vector3().copy(p.mesh.position);
  if(closest.distanceTo(camera.position)<.82){
   player.hp=Math.max(0,player.hp-9);makeBurst(camera.position.clone().add(new THREE.Vector3(0,-.2,-1)),0xff5367);
   scene.remove(p.mesh);projectiles.splice(i,1);updateHud();
   if(player.hp<=0){player.alive=false;scoreRed++;updateHud();finish(false)}
   continue;
  }
  if(p.life<=0){scene.remove(p.mesh);projectiles.splice(i,1)}
 }
}
function finish(win){if(roundOver)return;roundOver=true;running=false;paused=false;$('pause-screen').classList.add('hidden');$('end-title').textContent=win?'ПОБЕДА':'ПОРАЖЕНИЕ';$('end-score').textContent='BLUE '+scoreBlue+' — '+scoreRed+' RED';$('end-screen').classList.remove('hidden');$('hud').classList.add('hidden');if(document.pointerLockElement)document.exitPointerLock()}
function startMatch(){
 selectMatchSetup();paused=false;$('pause-screen').classList.add('hidden');
 for(const b of bots){clearTimeout(b.respawnTimer);b.respawnTimer=null}
 for(const p of projectiles)scene.remove(p.mesh);projectiles.length=0;
 for(const e of effects){scene.remove(e.o);e.o.geometry.dispose();e.o.material.dispose()}effects.length=0;
 scoreBlue=0;scoreRed=0;round=1;timeLeft=90;roundOver=false;
 player.hp=100;player.pos.set(0,0,13);player.vel.set(0,0,0);player.onGround=true;
 player.ammo=24;player.reserve=96;player.alive=true;player.yaw=0;player.pitch=0;
 keys={};resetStick();fireCooldown=0;reloading=false;weaponReloadTilt=0;weaponKick=0;
 for(const b of bots)respawnBot(b);
 $('menu').classList.add('hidden');$('end-screen').classList.add('hidden');$('hud').classList.remove('hidden');
 running=true;updateHud();message('МАТЧ НАЧАЛСЯ')
}
$('play-btn').addEventListener('click',()=>{startMatch();if(renderer.domElement.requestPointerLock&&!matchMedia('(pointer:coarse)').matches)renderer.domElement.requestPointerLock()});
$('again').addEventListener('click',startMatch);$('back').addEventListener('click',()=>{$('end-screen').classList.add('hidden');$('menu').classList.remove('hidden')});
function pauseMatch(){
 if(!running||roundOver)return;
 running=false;paused=true;$('pause-screen').classList.remove('hidden');
 if(document.pointerLockElement)document.exitPointerLock();
}
function resumeMatch(){
 if(!paused||roundOver)return;
 paused=false;running=true;$('pause-screen').classList.add('hidden');
 if(!matchMedia('(pointer:coarse)').matches&&renderer.domElement.requestPointerLock)renderer.domElement.requestPointerLock();
}
$('pause-btn').addEventListener('click',pauseMatch);
$('resume-btn').addEventListener('click',resumeMatch);
$('pause-restart').addEventListener('click',startMatch);
$('pause-menu').addEventListener('click',()=>{paused=false;$('pause-screen').classList.add('hidden');$('hud').classList.add('hidden');$('menu').classList.remove('hidden');if(document.pointerLockElement)document.exitPointerLock()});

$('reload').addEventListener('click',reload);$('fire').addEventListener('pointerdown',e=>{e.preventDefault();shoot()});$('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(running&&player.onGround){player.vel.y=7.2;player.onGround=false;}});
window.addEventListener('keydown',e=>{if(e.code==='Escape'){if(running)pauseMatch();else if(paused)resumeMatch();return}keys[e.code]=true;if(e.code==='KeyR')reload()});window.addEventListener('keyup',e=>keys[e.code]=false);
document.addEventListener('mousemove',e=>{if(locked&&running){player.yaw-=e.movementX*.0022;player.pitch=THREE.MathUtils.clamp(player.pitch-e.movementY*.0022,-1.35,1.35)}});
document.addEventListener('pointerlockchange',()=>locked=document.pointerLockElement===renderer.domElement);
renderer.domElement.addEventListener('click',()=>{if(running&&!matchMedia('(pointer:coarse)').matches&&!locked)renderer.domElement.requestPointerLock()});
let stickId=null;
$('stick-zone').addEventListener('pointerdown',e=>{stickId=e.pointerId;$('stick-zone').setPointerCapture(stickId);updateStick(e)});
$('stick-zone').addEventListener('pointermove',e=>{if(e.pointerId===stickId)updateStick(e)});
function updateStick(e){const r=$('stick-base').getBoundingClientRect(),cx=r.left+r.width/2,cy=r.top+r.height/2;let dx=e.clientX-cx,dy=e.clientY-cy;const max=42,l=Math.hypot(dx,dy);if(l>max){dx=dx/l*max;dy=dy/l*max}moveStick.x=dx/max;moveStick.y=dy/max;$('stick-knob').style.left='calc(50% + '+dx+'px)';$('stick-knob').style.top='calc(50% + '+dy+'px)'}
function resetStick(){stickId=null;moveStick.x=0;moveStick.y=0;$('stick-knob').style.left='50%';$('stick-knob').style.top='50%'}
$('stick-zone').addEventListener('pointerup',resetStick);$('stick-zone').addEventListener('pointercancel',resetStick);
renderer.domElement.addEventListener('pointerdown',e=>{if(matchMedia('(pointer:coarse)').matches&&running){lookTouch=e.pointerId;lookLast={x:e.clientX,y:e.clientY}}});
renderer.domElement.addEventListener('pointermove',e=>{if(lookTouch===e.pointerId&&lookLast){player.yaw-=(e.clientX-lookLast.x)*.004;player.pitch=THREE.MathUtils.clamp(player.pitch-(e.clientY-lookLast.y)*.004,-1.3,1.3);lookLast={x:e.clientX,y:e.clientY}}});
function endLook(e){if(lookTouch===e.pointerId){lookTouch=null;lookLast=null}}
renderer.domElement.addEventListener('pointerup',endLook);renderer.domElement.addEventListener('pointercancel',endLook);
function animate(now){requestAnimationFrame(animate);const dt=Math.min((now-last)/1000,.04);last=now;
 if(running){fireCooldown=Math.max(0,fireCooldown-dt);movePlayer(dt);updateBots(dt);updateProjectiles(dt);timeLeft-=dt;if(timeLeft<=0){if(gameMode==='survival'){finish(true)}else{scoreRed++;updateHud();if(scoreRed>=5)finish(false);else{round++;timeLeft=90;player.hp=100;player.pos.set(0,0,13);player.pos.y=0;player.vel.y=0;player.onGround=true;player.alive=true;for(const b of bots)respawnBot(b);updateHud();message('НОВЫЙ РАУНД')}}}}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;e.o.scale.multiplyScalar(1+dt*5);e.o.material.opacity=Math.max(0,e.life/e.max);if(e.life<=0){scene.remove(e.o);effects.splice(i,1)}}
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))});
$('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),350);
