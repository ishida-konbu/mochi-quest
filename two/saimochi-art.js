import * as THREE from './vendor/three.module.min.js';
import { batchActorParts as paint } from './actors.js';
import { carriageBody } from './travelling-merchants.js';
import { harnessBeast } from './otsu-travellers.js';
import { scrollPigment } from './kyo-scrollwork.js';
import { townPortrait } from './emaki-costume.js';
import { townHand } from './heian-dress.js';
import { dressedRiceFace } from './mochi-model.js';
import { OX_SCALE } from './scroll-fauna.js';
import { OX_HITCH, carriageGroundHeight, carriagePose } from './traveller-positions.js';
import { groundHeight, terrainHeight, wrapDelta } from './terrain.js';
import { SAIMOCHI_SEAT, SAIMOCHI_TIMES, saimochiCarriagePose, saimochiPose } from './saimochi-pilgrimage.js';
import { SAIMOCHI_SCALE, paintSaimochiHair, paintFoldingFan, saimochiRobes, saimochiSilk, saimochiSleeve } from './saimochi-regalia.js';
import { paintSaimochiBrowband, paintSaimochiCabin, paintSaimochiWheel, paintSaimochiYoke } from './saimochi-carriage.js';
import { saimochiAttendant, saimochiChest } from './saimochi-retinue-art.js';

const { abs, atan, cos, hypot, max, min, sin }=Math;
function group(parent,name,x=0,y=0,z=0){
  const model=new THREE.Group();
  model.name=name;model.position.set(x,y,z);parent?.add(model);return model;
}
let sleepingPortrait;
function closedEyes(){
  if(sleepingPortrait)return sleepingPortrait;
  const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.scale(2,2);ctx.lineCap='round';ctx.lineJoin='round';
  function stroke(d,color,width){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke(new Path2D(d));}
  stroke('M22 47 Q32 55 44 49 M79 49 Q91 55 102 45','#554438',2.35);
  stroke('M21 37 Q33 34 44 40 M80 39 Q93 33 104 37','#79664f',1.25);
  stroke('M56 65 Q60 62 63 63 M60 67 Q65 67 69 64','#a68b73',.95);
  stroke('M58 76 Q64 79 71 76','#855955',1.48);
  stroke('M21 63 L25 61 M26 65 L30 63 M98 64 L101 62 M102 62 L106 60','#ba9b85',.9);
  sleepingPortrait=new THREE.CanvasTexture(canvas);
  sleepingPortrait.flipY=false;sleepingPortrait.colorSpace=THREE.SRGBColorSpace;
  sleepingPortrait.userData.riceTint=townPortrait(0).userData.riceTint;
  return sleepingPortrait;
}
function sleeperCover(){
  const geometry=new THREE.PlaneGeometry(1,1,26,33),xyz=geometry.attributes.position;
  const colors=new Float32Array(xyz.count*3),tint=new THREE.Color();
  for(let i=0;i<xyz.count;i++){
    const u=xyz.getX(i)+.5,v=xyz.getY(i)+.5;
    const breadth=sin(Math.PI*u),fold=.11*sin(u*18+v*5)*sin(v*Math.PI);
    const shoulder=.49*(.52+.48*cos(Math.PI*v*.82)),hem=.10+.88*sin(Math.PI*(.12+.84*v));
    const rise=(shoulder+fold)*breadth**.78*hem+.018;
    const edge=Math.min(u,1-u,v,1-v);
    xyz.setXYZ(i,(u-.5)*(1.68+.05*sin(v*9)),rise,v*1.55-.49);
    tint.set(edge<.029?'#78594d':edge<.046?'#be976e':edge<.068?'#a16c67':'#9e5e68');
    tint.multiplyScalar(.93+.09*breadth+.055*sin(u*53+v*79)+.025*cos(v*223));
    tint.toArray(colors,i*3);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.81}));
  mesh.castShadow=mesh.receiveShadow=true;mesh.name='斎餅の絹の掛け布';mesh.visible=false;
  return mesh;
}
export function saimochiFigure(){
  const root=group(null,'斎餅');
  const posture=group(root,'寝台と立ち姿の身体');
  const blanket=sleeperCover();root.add(blanket);
  const hips=group(posture,'装束の腰',0,.31,0);
  const torso=group(hips,'装束',0,-.31,0);
  const cloth=saimochiSilk(),coat=new THREE.Mesh(saimochiRobes(),cloth);
  coat.name='唐衣と五衣、裳';coat.castShadow=coat.receiveShadow=true;torso.add(coat);
  const neck=group(torso,'首',0,1.16,0),crown=group(neck,'長い黒髪と金の髪飾り',0,-1.16,0);
  const face=dressedRiceFace(0,0,townPortrait(0));
  face.scale.set(.423,.352,.347);face.position.set(0,.768,-.011);crown.add(face);
  const dreaming=dressedRiceFace(0,0,closedEyes());
  dreaming.name='まぶたを閉じた斎餅の面相';
  dreaming.scale.copy(face.scale);dreaming.position.copy(face.position);crown.add(dreaming);
  paint(crown,paintSaimochiHair,'額の金飾りと長い髪').material=scrollPigment();
  let fan;
  const arms=[],feet=[];
  for(const side of [-1,1]){
    const arm=group(torso,'斎餅の袂',side*.266,.854,-.027);
    const sleeve=new THREE.Mesh(saimochiSleeve(side),cloth);
    sleeve.position.copy(arm.position).negate();sleeve.castShadow=sleeve.receiveShadow=true;arm.add(sleeve);
    const hand=paint(arm,b=>townHand(b,0,side),'袖口の手');
    hand.position.copy(sleeve.position);arms.push(arm);
    if(side===1){
      fan=paint(arm,paintFoldingFan,'彩色した檜扇',[.249,-.097,.414]);
      fan.material=scrollPigment();
    }
    const shoe=paint(posture,b=>{
      b.box(0,.047,.028,.148,.05,.235,'#775441');
      for(const z of [-.05,.077])b.box(0,.021,z,.129,.042,.032,'#634e3d');
      b.ball(0,.088,.016,.064,.043,.107,'#efdfc1');
      b.stroke([[-.051,.089,-.015],[0,.126,.083],[.051,.089,-.015]],.010,'#a76b5d');
    },'斎餅の履物',[side*.176,0,0]);
    feet.push(shoe);
  }
  function setPose(q,time){
    const seated=q.phase==='seated'?1:q.seated??0,resting=q.phase==='rest';
    const recline=q.recline??0,doze=q.doze??0,breath=sin(time*1.86)*doze;
    const stride=time*8.8,beat=sin(stride)*q.pace;
    posture.rotation.x=-Math.PI*.5*recline;
    posture.position.set(0,.329*recline,.43*recline);
    posture.scale.set(1,1+.009*breath,1+.026*breath);
    face.visible=doze<.62 && !!face.geometry.attributes.position;
    dreaming.visible=doze>=.62 && !!dreaming.geometry.attributes.position;
    coat.scale.z=1-.73*recline;
    blanket.visible=recline>.78;
    blanket.scale.set(.63+.37*recline,.87+.13*recline+.021*breath,1);
    hips.position.y=.31+.04*abs(beat)-(resting?.24:.19*seated);
    hips.scale.y=resting?.87:1-.18*seated;
    hips.rotation.set(q.dip+.042*abs(beat)+(resting?.12:0),0,.033*beat,'YXZ');
    neck.rotation.set((.025*cos(time*.77)-q.dip*.17)*(1-recline)+.27*recline+.009*breath,
      seated?.15*sin(time*.47):resting?.12*sin(time*.7):.045*beat,0);
    arms.forEach((arm,i)=>{
      const side=i===0?-1:1;
      arm.visible=recline<.92;
      arm.rotation.set(-.42*q.hands+.15*side*beat+(resting?.13:0)-.46*recline,-side*(.68*q.hands+.31*recline),0,'YXZ');
    });
    fan.rotation.set(.46+.24*q.hands,0,-.88+.68*q.hands);
    fan.visible=q.phase!=='dismount' && q.phase!=='board' && q.recline===undefined;
    feet.forEach((shoe,i)=>{
      const side=i===0?-1:1;
      shoe.visible=seated<.6 && recline<.15;
      shoe.position.y=max(0,side*beat)*.071;
      shoe.position.z=resting?.18:side*cos(stride)*q.pace*.17;
      shoe.rotation.x=-.16*side*beat;
    });
  }
  return {root,setPose};
}

function rearSteps(cart){
  const steps=group(cart,'牛車の後ろの降り段');
  paint(steps,b=>{
    for(let i=0;i<5;i++){
      const y=1.33-i*.253,z=-1.84-i*.39;
      b.box(0,y,z,1.02,.093,.39,'#987555');
      b.box(0,y+.024,z-.177,1.04,.054,.044,'#6e5946');
    }
    for(const x of [-.46,.46])b.rod([x,1.29,-1.66],[x,.16,-3.44],.055,'#6e5740');
  },'檜の踏板').material=scrollPigment();
  return steps;
}

export function createSaimochiPilgrimage(scene,stagePaint){
  const paintKey={};
  const steamClock={value:0};
  let model;
  function build(){
    if(model)return model;
    const cart=carriageBody(false,paintSaimochiCabin);
    cart.name='斎餅の牛車';
    const wheels=cart.children.filter(part=>part.name==='車輪');
    for(const wheel of wheels){
      paint(wheel,b=>paintSaimochiWheel(b,Math.sign(wheel.position.x)),'朱漆と真鍮の金具').material=scrollPigment();
    }
    const ox=harnessBeast(cart,'ox',OX_SCALE,OX_HITCH),steps=rearSteps(cart);
    paint(ox.root,paintSaimochiYoke,'金糸の胸繋と房').material=scrollPigment();
    paint(ox.root.getObjectByName('head'),paintSaimochiBrowband,'額革の金具').material=scrollPigment();
    const pilgrim=saimochiFigure();
    const attendants=Array.from({length:8},(_,i)=>saimochiAttendant(i));
    const chests=['refreshments','beans'].map(id=>saimochiChest(id,steamClock));
    const roots=[cart,ox.root,pilgrim.root,...attendants.map(a=>a.root),...chests.map(c=>c.root)];
    model={cart,wheels,ox,steps,pilgrim,attendants,chests,roots};
    return model;
  }
  return (time,player)=>{
    const q=saimochiCarriagePose(player.worldMinute),dx=wrapDelta(q.x-player.x),dz=wrapDelta(q.z-player.z);
    const range=hypot(dx,dz);
    if(stagePaint && range<175)stagePaint(paintKey,range/175,()=>build().roots);
    if(range>=155){
      if(model)for(const root of model.roots)root.visible=false;
      return;
    }
    const {cart,wheels,ox,steps,pilgrim,attendants,chests}=build();
    if(!cart.parent)scene.add(cart);
    carriagePose(null,time,q);
    cart.visible=true;cart.position.set(player.x+dx,q.y,player.z+dz);
    cart.rotation.set(-atan(q.grade),q.yaw,atan(q.bank/hypot(1,q.grade)),'YXZ');
    wheels.forEach(w=>w.rotation.x=q.travelled/.98);
    steps.visible=q.steps;
    // Fit the unfolded steps to the shoulder where the carriage parks.
    if(q.steps){
      const rearX=q.x-3.5*sin(q.yaw),rearZ=q.z-3.5*cos(q.yaw);
      const floor=groundHeight(rearX,rearZ,terrainHeight(rearX,rearZ)+.2);
      steps.scale.y=max(.72,min(1.28,1+q.y-floor));
    }
    const poses=saimochiPose(player.worldMinute,q),{person}=poses,actor=pilgrim.root;
    if(poses.ox){
      const animal=poses.ox;
      if(ox.root.parent!==scene)scene.add(ox.root);
      ox.root.position.set(player.x+wrapDelta(animal.x-player.x),animal.y,player.z+wrapDelta(animal.z-player.z));
      ox.root.rotation.set(0,animal.yaw,0);
      ox.pose(time,animal.pace,animal.stride*3.44/OX_SCALE,carriageGroundHeight);
    }else{
      if(ox.root.parent!==cart)cart.add(ox.root);
      ox.root.position.set(0,0,OX_HITCH);
      ox.root.rotation.set(0,0,0);
      ox.pose(time,q.pace,q.travelled*3.44/OX_SCALE,carriageGroundHeight);
    }
    ox.root.visible=true;
    steamClock.value=time;
    actor.visible=true;
    if(person.phase==='seated'){
      const seat=SAIMOCHI_SEAT;
      if(actor.parent!==cart)cart.add(actor);
      actor.position.set(seat.x,seat.y,seat.z);
      actor.rotation.set(0,seat.yaw,.022*cos(time*1.19)*q.pace);
      actor.scale.setScalar(SAIMOCHI_SCALE);
    }else{
      if(actor.parent!==scene)scene.add(actor);
      actor.position.set(player.x+wrapDelta(person.x-player.x),person.y,player.z+wrapDelta(person.z-player.z));
      actor.rotation.set(0,person.yaw,0);
      actor.scale.setScalar(SAIMOCHI_SCALE);
    }
    pilgrim.setPose(person,time);
    const place=(root,pose)=>{
      if(!root.parent)scene.add(root);
      root.visible=true;
      root.position.set(player.x+wrapDelta(pose.x-player.x),pose.y,player.z+wrapDelta(pose.z-player.z));
      root.rotation.y=pose.yaw;
    };
    for(const [i,attendant] of attendants.entries()){
      const pose=poses.attendants[i];
      place(attendant.root,pose);
      attendant.setPose(pose,time,poses.chests.find(chest=>chest.id===(pose.chestId??pose.carrying)));
    }
    for(const [i,chest] of chests.entries()){
      const pose=poses.chests[i];
      place(chest.root,pose);
      const open=THREE.MathUtils.smoothstep(q.phase,SAIMOCHI_TIMES.unload+2.4,SAIMOCHI_TIMES.prayer)
        *(1-THREE.MathUtils.smoothstep(q.phase,SAIMOCHI_TIMES.load,SAIMOCHI_TIMES.walkBack-2.4));
      chest.unpack(open,pose.serving);
    }
  };
}
