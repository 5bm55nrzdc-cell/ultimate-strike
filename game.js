import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $ = id => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9bb4c2);
scene.fog = new THREE.Fog(0x9bb4c2, 24, 82);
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

scene.add(new THREE.HemisphereLight(0xd9edff,0x59616a,2.0));
const sun = new THREE.DirectionalLight(0xffedcf,2.1);
sun.position.set(-12,22,10);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);scene.add(sun);
const mats={
 floor:new THREE.MeshStandardMaterial({color:0x777e7d,roughness:.92}),
 wall:new THREE.MeshStandardMaterial({color:0xc2b59b,roughness:.88}),
 dark:new THREE.MeshStandardMaterial({color:0x505c64,roughness:.8}),
 trim:new THREE.MeshStandardMaterial({color:0x394b59,roughness:.7}),
 blue:new THREE.MeshStandardMaterial({color:0x2d9ed1,roughness:.48}),
 red:new THREE.MeshStandardMaterial({color:0xd64b53,roughness:.5}),
 glow:new THREE.MeshBasicMaterial({color:0x52dcff}),
 crate:new THREE.MeshStandardMaterial({color:0x8c7555,roughness:.9})
};
const colliders=[];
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
const player={pos:new THREE.Vector3(0,0,13),vel:new THREE.Vector3(),yaw:0,pitch:0,hp:100,ammo:24,reserve:96,alive:true,onGround:true};
const raycaster=new THREE.Raycaster();raycaster.far=65;
let running=false,locked=false,scoreBlue=0,scoreRed=0,round=1,timeLeft=90,last=performance.now(),fireCooldown=0,reloading=false;
let keys={},moveStick={x:0,y:0},lookTouch=null,lookLast=null,roundOver=false;
const bots=[],projectiles=[],effects=[];
const arenaMeshes=[];
function makeBot(i){
 const root=new THREE.Group();const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.72,4,8),mats.red);body.position.y=1.02;body.castShadow=true;root.add(body);
 const head=new THREE.Mesh(new THREE.SphereGeometry(.23,12,10),new THREE.MeshStandardMaterial({color:0xc5a58b}));head.position.y=1.72;root.add(head);
 const visor=new THREE.Mesh(new THREE.BoxGeometry(.32,.08,.08),mats.glow);visor.position.set(0,1.75,-.19);root.add(visor);
 const pack=new THREE.Mesh(new THREE.BoxGeometry(.48,.55,.2),mats.dark);pack.position.set(0,1.08,.32);root.add(pack);
 const bot={root,hp:100,alive:true,team:'red',speed:2.0+Math.random()*.55,shoot:1+Math.random()*1.4,phase:Math.random()*6.28,spawn:new THREE.Vector3((i%2?1:-1)*(8+Math.random()*5),0,(Math.random()-.5)*22)};
 root.position.copy(bot.spawn);scene.add(root);bots.push(bot);arenaMeshes.push(body,head,visor,pack);
}
for(let i=0;i<6;i++)makeBot(i);
function buildWeapon(){
 const group=new THREE.Group();
 const body=new THREE.Mesh(new THREE.BoxGeometry(.18,.19,.68),new THREE.MeshStandardMaterial({color:0x263746,metalness:.65,roughness:.32}));group.add(body);
 const top=new THREE.Mesh(new THREE.BoxGeometry(.12,.09,.3),mats.blue);top.position.y=.13;group.add(top);
 const barrel=new THREE.Mesh(new THREE.CylinderGeometry(.045,.055,.34,12),mats.dark);barrel.rotation.x=Math.PI/2;barrel.position.set(0,.01,-.45);group.add(barrel);
 const core=new THREE.Mesh(new THREE.BoxGeometry(.09,.07,.28),mats.glow);core.position.set(0,-.015,-.05);group.add(core);
 group.position.set(.32,-.27,-.62);camera.add(group);return group;
}
const weapon=buildWeapon();scene.add(camera);
const muzzle=new THREE.PointLight(0x56dfff,0,4);muzzle.position.set(.32,-.22,-1.05);camera.add(muzzle);
function blocked(x,z,r=.38){return colliders.some(c=>Math.abs(x-c.x)<c.w/2+r&&Math.abs(z-c.z)<c.d/2+r)}
function movePlayer(dt){
 const forward=new THREE.Vector3(-Math.sin(player.yaw),0,-Math.cos(player.yaw));
 const right=new THREE.Vector3(Math.cos(player.yaw),0,-Math.sin(player.yaw));
 const f=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0)-moveStick.y;
 const s=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+moveStick.x;
 const dir=forward.multiplyScalar(f).add(right.multiplyScalar(s));if(dir.length()>1)dir.normalize();
 const speed=keys.ShiftLeft?7.2:5.2;
 const nx=player.pos.x+dir.x*speed*dt,nz=player.pos.z+dir.z*speed*dt;
 if(!blocked(nx,player.pos.z))player.pos.x=THREE.MathUtils.clamp(nx,-19.7,19.7);
 if(!blocked(player.pos.x,nz))player.pos.z=THREE.MathUtils.clamp(nz,-16.7,16.7);
 player.vel.y-=18*dt;player.pos.y+=player.vel.y*dt;if(player.pos.y<=0){player.pos.y=0;player.vel.y=0;player.onGround=true;}\n camera.position.set(player.pos.x,1.68+player.pos.y+Math.sin(performance.now()*.009)*(.018*(dir.length()>0?1:0)),player.pos.z);
 camera.rotation.order='YXZ';camera.rotation.y=player.yaw;camera.rotation.x=player.pitch;
 weapon.position.y=-.27+Math.sin(performance.now()*.012)*(.008*(dir.length()>0?1:0));
}
function message(t){$('message').textContent=t;clearTimeout(message.timer);message.timer=setTimeout(()=>$('message').textContent='',1700)}
function updateHud(){$('health').textContent=player.hp;$('health-fill').style.width=player.hp+'%';$('ammo').textContent=player.ammo;$('blue-score').textContent=scoreBlue;$('red-score').textContent=scoreRed;$('round').textContent=round;$('timer').textContent='00:'+String(Math.max(0,timeLeft|0)).padStart(2,'0')}
function makeBurst(pos,color=0x5bdcff){const g=new THREE.SphereGeometry(.16,8,8),m=new THREE.MeshBasicMaterial({color,transparent:true});const o=new THREE.Mesh(g,m);o.position.copy(pos);scene.add(o);effects.push({o,life:.22,max:.22})}
function shoot(){
 if(!running||roundOver||!player.alive||fireCooldown>0||reloading)return;
 if(player.ammo<=0){message('НУЖНА ПЕРЕЗАРЯДКА');return}
 player.ammo--;fireCooldown=.16;weapon.position.z=-.52;muzzle.intensity=2.6;setTimeout(()=>{weapon.position.z=-.62;muzzle.intensity=0},65);
 raycaster.setFromCamera(new THREE.Vector2(0,0),camera);
 const targets=bots.filter(b=>b.alive&&b.team==='red').flatMap(b=>b.root.children);
 const hits=raycaster.intersectObjects(targets,false);
 if(hits.length){const obj=hits[0].object,bot=bots.find(b=>b.root.children.includes(obj));if(bot){bot.hp-=34;makeBurst(hits[0].point,0x68e4ff);if(bot.hp<=0){bot.alive=false;bot.root.visible=false;scoreBlue++;message('ЦЕЛЬ НЕЙТРАЛИЗОВАНА');updateHud();if(scoreBlue>=5)finish(true);else setTimeout(()=>respawnBot(bot),1800)}}}
 updateHud();
}
function reload(){if(reloading||player.ammo===24||player.reserve<=0||!running)return;reloading=true;message('ПЕРЕЗАРЯДКА');setTimeout(()=>{const n=Math.min(24-player.ammo,player.reserve);player.ammo+=n;player.reserve-=n;reloading=false;updateHud()},1050)}
function respawnBot(bot){bot.hp=100;bot.alive=true;bot.root.visible=true;bot.root.position.copy(bot.spawn);bot.shoot=1.2+Math.random()*1.4}
function enemyFire(bot){
 const start=bot.root.position.clone().add(new THREE.Vector3(0,1.5,0));const end=camera.position.clone();const dir=end.sub(start).normalize();
 const orb=new THREE.Mesh(new THREE.SphereGeometry(.09,8,8),new THREE.MeshBasicMaterial({color:0xff596c}));orb.position.copy(start);scene.add(orb);projectiles.push({mesh:orb,dir:dir.multiplyScalar(12),life:2});
}
function updateBots(dt){
 for(const bot of bots){
  if(!bot.alive)continue;
  const to=player.pos.clone().sub(bot.root.position);to.y=0;
  const dist=to.length();
  const toward=to.lengthSq()>0?to.normalize():new THREE.Vector3();
  // Bots close distance, then strafe instead of standing directly in front of the player.
  const side=new THREE.Vector3(-toward.z,0,toward.x).multiplyScalar(Math.sin(performance.now()*.0012+bot.phase)*.72);
  const approach=dist>8?1:(dist<5?-.45:0);
  const move=toward.multiplyScalar(approach).add(side);
  if(move.lengthSq()>.01){
   move.normalize().multiplyScalar(bot.speed*dt);
   const nx=bot.root.position.x+move.x,nz=bot.root.position.z+move.z;
   if(!blocked(nx,bot.root.position.z,.42))bot.root.position.x=THREE.MathUtils.clamp(nx,-19.2,19.2);
   if(!blocked(bot.root.position.x,nz,.42))bot.root.position.z=THREE.MathUtils.clamp(nz,-16.2,16.2);
  }
  bot.root.lookAt(player.pos.x,1,player.pos.z);
  bot.shoot-=dt;
  if(dist<24&&bot.shoot<=0){enemyFire(bot);bot.shoot=1.35+Math.random()*1.25}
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
function finish(win){if(roundOver)return;roundOver=true;running=false;$('end-title').textContent=win?'ПОБЕДА':'ПОРАЖЕНИЕ';$('end-score').textContent='BLUE '+scoreBlue+' — '+scoreRed+' RED';$('end-screen').classList.remove('hidden');$('hud').classList.add('hidden');if(document.pointerLockElement)document.exitPointerLock()}
function startMatch(){scoreBlue=0;scoreRed=0;round=1;timeLeft=90;roundOver=false;player.hp=100;player.pos.y=0;player.vel.y=0;player.onGround=true;player.ammo=24;player.reserve=96;player.alive=true;player.pos.set(0,0,13);player.yaw=0;player.pitch=0;for(const b of bots)respawnBot(b);$('menu').classList.add('hidden');$('end-screen').classList.add('hidden');$('hud').classList.remove('hidden');running=true;updateHud();message('МАТЧ НАЧАЛСЯ')}
$('play-btn').addEventListener('click',()=>{startMatch();if(renderer.domElement.requestPointerLock&&!matchMedia('(pointer:coarse)').matches)renderer.domElement.requestPointerLock()});
$('again').addEventListener('click',startMatch);$('back').addEventListener('click',()=>{$('end-screen').classList.add('hidden');$('menu').classList.remove('hidden')});
$('reload').addEventListener('click',reload);$('fire').addEventListener('pointerdown',e=>{e.preventDefault();shoot()});$('jump').addEventListener('pointerdown',e=>{e.preventDefault();if(running&&player.onGround){player.vel.y=7.2;player.onGround=false;}});
window.addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyR')reload()});window.addEventListener('keyup',e=>keys[e.code]=false);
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
 if(running){fireCooldown=Math.max(0,fireCooldown-dt);movePlayer(dt);updateBots(dt);updateProjectiles(dt);timeLeft-=dt;if(timeLeft<=0){scoreRed++;updateHud();if(scoreRed>=5)finish(false);else{round++;timeLeft=90;player.hp=100;player.pos.set(0,0,13);player.pos.y=0;player.vel.y=0;player.onGround=true;player.alive=true;for(const b of bots)respawnBot(b);updateHud();message('НОВЫЙ РАУНД')}}}
 for(let i=effects.length-1;i>=0;i--){const e=effects[i];e.life-=dt;e.o.scale.multiplyScalar(1+dt*5);e.o.material.opacity=Math.max(0,e.life/e.max);if(e.life<=0){scene.remove(e.o);effects.splice(i,1)}}
 renderer.render(scene,camera);
}
requestAnimationFrame(animate);
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))});
$('loading').style.opacity='0';setTimeout(()=>$('loading').remove(),350);
