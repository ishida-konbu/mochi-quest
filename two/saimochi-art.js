import * as THREE from './vendor/three.module.min.js';
import { batchActorParts as paint } from './actors.js';
import { carriageBody } from './travelling-merchants.js';
import { harnessBeast } from './otsu-travellers.js';
import { scrollPigment } from './kyo-scrollwork.js';
import { paintedSilk, townPortrait } from './emaki-costume.js';
import { workingHabit, townHeadwear, townHand } from './heian-dress.js';
import { dressedRiceFace } from './mochi-model.js';
import { OX_SCALE } from './scroll-fauna.js';
import { OX_HITCH, carriageGroundHeight, carriagePose } from './traveller-positions.js';
import { groundHeight, terrainHeight, wrapDelta } from './terrain.js';
import { SAIMOCHI_SEAT, SAIMOCHI_TIMES, saimochiCarriagePose, saimochiPose } from './saimochi-pilgrimage.js';

const { abs, atan, cos, hypot, max, min, sin }=Math;
function group(parent,name,x=0,y=0,z=0){
  const model=new THREE.Group();
  model.name=name;model.position.set(x,y,z);parent?.add(model);return model;
}
function pilgrimFigure(){
  const root=group(null,'斎餅');
  const hips=group(root,'装束の腰',0,.31,0);
  const torso=group(hips,'装束',0,-.31,0);
  const {body,sleeves}=workingHabit(0);
  const cloth=paintedSilk(),coat=new THREE.Mesh(body,cloth);coat.castShadow=coat.receiveShadow=true;torso.add(coat);
  const neck=group(torso,'首',0,1.16,0),crown=group(neck,'旅笠と黒髪',0,-1.16,0);
  const face=dressedRiceFace(0,0,townPortrait(0));
  face.scale.set(.423,.352,.347);face.position.set(0,.768,-.011);crown.add(face);
  paint(crown,b=>{
    townHeadwear(b,0);
    for(const side of [-1,1]){
      b.stroke([[side*.43,1.574,.185],[side*.423,1.43,.235],[side*.328,1.324,.297],
        [side*.214,1.281,.283]],.0095,'#ba7563',16);
      b.stroke([[side*.24,1.296,.282],[side*.217,1.245,.272],[side*.244,1.207,.253]],.012,'#ac685d',11);
    }
  },'淡紅の紐を結んだ旅笠').material=scrollPigment();
  const arms=[],feet=[];
  for(const [i,side] of [-1,1].entries()){
    const arm=group(torso,'斎餅の袂',side*.266,.854,-.027);
    const sleeve=new THREE.Mesh(sleeves[i],cloth);
    sleeve.position.copy(arm.position).negate();sleeve.castShadow=sleeve.receiveShadow=true;arm.add(sleeve);
    const hand=paint(arm,b=>townHand(b,0,side),'袖口の手');
    hand.position.copy(sleeve.position);arms.push(arm);
    const shoe=paint(root,b=>{
      b.box(0,.047,.028,.148,.05,.235,'#775441');
      for(const z of [-.05,.077])b.box(0,.021,z,.129,.042,.032,'#634e3d');
      b.ball(0,.088,.016,.064,.043,.107,'#efdfc1');
      b.stroke([[-.051,.089,-.015],[0,.126,.083],[.051,.089,-.015]],.010,'#a76b5d');
    },'斎餅の履物',[side*.176,0,0]);
    feet.push(shoe);
  }
  function setPose(q,time){
    const seated=q.phase==='seated'?1:q.seated??0,resting=q.phase==='rest';
    const stride=time*8.8,beat=sin(stride)*q.pace;
    hips.position.y=.31+.04*abs(beat)-(resting?.24:.19*seated);
    hips.scale.y=resting?.87:1-.18*seated;
    hips.rotation.set(q.dip+.042*abs(beat)+(resting?.12:0),0,.033*beat,'YXZ');
    neck.rotation.set(.025*cos(time*.77)-q.dip*.17,seated?.15*sin(time*.47):resting?.12*sin(time*.7):.045*beat,0);
    arms.forEach((arm,i)=>{
      const side=i===0?-1:1;
      arm.rotation.set(-.42*q.hands+.15*side*beat+(resting?.13:0),-side*.68*q.hands,0,'YXZ');
    });
    feet.forEach((shoe,i)=>{
      const side=i===0?-1:1;
      shoe.visible=seated<.6;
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
  let model;
  function build(){
    if(model)return model;
    const cart=carriageBody(false);
    cart.name='斎餅の牛車';
    const wheels=cart.children.filter(part=>part.name==='車輪');
    const ox=harnessBeast(cart,'ox',OX_SCALE,OX_HITCH),steps=rearSteps(cart);
    const pilgrim=pilgrimFigure();
    model={cart,wheels,ox,steps,pilgrim};
    return model;
  }
  return (time,player)=>{
    const q=saimochiCarriagePose(time),dx=wrapDelta(q.x-player.x),dz=wrapDelta(q.z-player.z);
    const range=hypot(dx,dz),atShrine=q.phase>=SAIMOCHI_TIMES.arrive && q.phase<SAIMOCHI_TIMES.turnCart;
    if(stagePaint && range<175)stagePaint(paintKey,range/175,()=>[build().cart,build().pilgrim.root]);
    if(range>=155){
      if(model){model.cart.visible=false;model.pilgrim.root.visible=false;}
      return;
    }
    const {cart,wheels,ox,steps,pilgrim}=build();
    if(!cart.parent)scene.add(cart);
    carriagePose(null,time,q);
    cart.visible=true;cart.position.set(player.x+dx,q.y,player.z+dz);
    cart.rotation.set(-atan(q.grade),q.yaw,atan(q.bank/hypot(1,q.grade)),'YXZ');
    wheels.forEach(w=>w.rotation.x=q.travelled/.98);
    ox.pose(time,q.pace,q.travelled*3.44/OX_SCALE,carriageGroundHeight);
    steps.visible=atShrine;
    // Fit the folded wooden steps to the exact parked frame above the gravel.
    if(atShrine){
      const rearX=q.x-3.5*sin(q.yaw),rearZ=q.z-3.5*cos(q.yaw);
      const floor=groundHeight(rearX,rearZ,terrainHeight(rearX,rearZ)+.2);
      steps.scale.y=max(.72,min(1.28,1+q.y-floor));
    }
    const {person}=saimochiPose(time,q),actor=pilgrim.root;
    actor.visible=true;
    if(person.phase==='seated'){
      const seat=SAIMOCHI_SEAT;
      if(actor.parent!==cart)cart.add(actor);
      actor.position.set(seat.x,seat.y,seat.z);
      actor.rotation.set(0,seat.yaw,.022*cos(time*1.19)*q.pace);
      actor.scale.setScalar(.72);
    }else{
      if(actor.parent!==scene)scene.add(actor);
      actor.position.set(player.x+wrapDelta(person.x-player.x),person.y,player.z+wrapDelta(person.z-player.z));
      actor.rotation.set(0,person.yaw,0);
      actor.scale.setScalar(.94-.22*(person.seated??0));
    }
    pilgrim.setPose(person,time);
  };
}
