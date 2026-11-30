import * as THREE from './vendor/three.module.min.js';
import { batchActorParts as paint } from './actors.js';
import { createWatchman, moveWatchman } from './court-watch.js';
import { paintedSilk, townPortrait } from './emaki-costume.js';
import { workingHabit, townHand } from './heian-dress.js';
import { GOSHO_GATE, goshoGateHeight } from './gosho-layout.js';
import { GOSHO_DOOR, GOSHO_LAWN, goshoGardenPlay, goshoGateGuardPose, goshoGateLeaves } from './gosho-household-layout.js';
import { scrollPigment } from './kyo-scrollwork.js';
import { dressedRiceFace } from './mochi-model.js';
import { terrainContactHeight, wrapDelta } from './terrain.js';
import { SECONDS_PER_MINUTE } from './world-clock.js';
import { watchFooting } from './watch-footing.js';

const { PI, abs, cos, hypot, max, min, sin }=Math;
const sides=[-1,1],tau=2*PI;
function group(parent,name,x=0,y=0,z=0){
  const result=new THREE.Group();
  result.name=name;result.position.set(x,y,z);
  parent?.add(result);
  return result;
}
function brushed(parent,draw,name){
  const model=paint(parent,draw,name);
  model.material=scrollPigment();
  return model;
}

function gateLeaf(side){
  const root=group(null,side<0?'御所東門の南の扉':'御所東門の北の扉');
  const {bottom,top,halfDepth,meetingGap,handleAlong,handleHeight}=GOSHO_DOOR;
  const width=GOSHO_GATE.opening/2-meetingGap, height=top-bottom;
  const at=u=>-side*u;
  brushed(root,b=>{
    const pigment=['#7d4c44','#85544c','#76483f','#8a574b','#815046'];
    const ink='#553b39', vermilion='#976050', copper='#9d845c', black='#504b43';
    for(let i=0;i<9;i++){
      const span=width/9, x=at((i+.5)*span);
      b.box(x,(top+bottom)/2,0,span-.012,height-.09,halfDepth*1.46,pigment[i%pigment.length]);
      for(const front of sides)b.box(x+side*.046,(top+bottom)/2,front*.075,.011,height-.16,.010,
        i%3?'#87554a':'#966554');
    }
    for(const u of [.067,width-.067])b.box(at(u),(top+bottom)/2,0,.134,height,2*halfDepth,ink);
    for(const y of [bottom+.085,1.66,3.32,top-.086]){
      b.box(at(width/2),y,0,width,.172,2*halfDepth,vermilion);
      for(const visible of sides){
        b.box(at(width/2),y+.064,visible*.112,width-.056,.016,.009,'#ad7865');
        for(const u of [.18,.37,width-.18,width-.37])
          b.ball(at(u),y,visible*.116,.026,.026,.009,copper);
      }
    }
    for(const y of [.40,2.03,4.45]){
      b.box(at(.17),y,-.105,.34,.16,.027,black);
      b.rod([0,y-.119,-.10],[0,y+.119,-.10],.054,copper);
      for(const u of [.07,.21,.29])b.ball(at(u),y,-.122,.022,.022,.011,'#b09871');
    }
    for(const visible of sides){
      const x=at(width*handleAlong), z=visible*.134;
      b.box(x,handleHeight+.043,visible*.109,.224,.263,.035,black);
      b.ball(x,handleHeight+.095,z,.041,.032,.026,copper);
      const ring=Array.from({length:17},(_,i)=>{
        const a=i*tau/16;
        return [x+.066*cos(a),handleHeight+.069*sin(a),z];
      });
      b.stroke(ring,.015,copper,18,6);
    }
  },'竪板、桟、蝶番と環金具');
  return root;
}

function gateGuard(root,index){
  const rig=createWatchman(index);
  rig.arm.getObjectByName('松明').visible=false;
  rig.fire.visible=false;
  rig.root.name=index?'北の門を守る蛙の衛士':'南の門を守る兎の衛士';
  root.add(rig.root);
  const pose=seconds=>{
    const minute=seconds/SECONDS_PER_MINUTE;
    const leaf=goshoGateLeaves(GOSHO_GATE,minute)[index];
    return goshoGateGuardPose(GOSHO_GATE,leaf,minute);
  };
  const footprints=watchFooting(pose,terrainContactHeight);
  const contact=new THREE.Vector3(), hand=new THREE.Vector3(.076,-.14,.235);
  const restLength=hand.length(),reach=new THREE.Quaternion();
  hand.normalize();
  return (time,minute,sill)=>{
    const seconds=minute*SECONDS_PER_MINUTE, q=pose(seconds);
    moveWatchman(rig,{...q,reach:q.contact*.72,taper:0},time,index,footprints(seconds,index));
    rig.arm.scale.setScalar(1);
    if(q.contact<=0)return;
    root.updateMatrixWorld(true);
    contact.set(q.handle.x+root.position.x,sill+GOSHO_DOOR.handleHeight,q.handle.z+root.position.z);
    rig.torso.worldToLocal(contact).sub(rig.arm.position);
    const pull=min(1.34,max(.86,contact.length()/restLength)), amount=q.contact;
    reach.setFromUnitVectors(hand,contact.normalize());
    rig.arm.quaternion.slerp(reach,amount);
    rig.arm.scale.setScalar(1+(pull-1)*amount);
  };
}

function yardChild(index){
  const root=group(null,'御所の庭で遊ぶ子餅'),torso=group(root,'小袖');
  const neck=group(torso,'子餅の顔');
  const cloth=paintedSilk().clone();
  cloth.color.set(['#f2b28f','#add4ce','#f7d891'][index]);
  const costume=[0,2,1][index];
  const {body,sleeves}=workingHabit(costume);
  const coat=new THREE.Mesh(body,cloth);
  coat.castShadow=coat.receiveShadow=true;torso.add(coat);
  const face=dressedRiceFace(costume,0,townPortrait(costume));
  face.scale.set(.418,.346,.35);face.position.set(0,.776,-.008);neck.add(face);
  brushed(neck,b=>{
    const dark='#49404a',band=['#a85545','#527f82','#b27a4c'][index];
    b.ball(0,1.429,-.099,.387,.178,.283,dark);
    b.ball(0,1.472,-.315,.135,.106,.124,dark);
    for(const side of sides)b.ball(.295*side,1.407,.074,.091,.143,.105,dark);
    const curve=[[-.318,1.425,.091],[-.186,1.493,.199],[0,1.510,.216],
      [.186,1.493,.199],[.318,1.425,.091]];
    b.stroke(curve,.019,band,16);
    b.stroke([[-.086,1.496,-.332],[0,1.528,-.386],[.086,1.496,-.332]],.016,band,12);
  },'結い髪と朱の細紐');

  const arms=sides.map((side,i)=>{
    const arm=group(torso,'振って遊ぶ袖',side*.266,.854,-.027);
    const sleeve=new THREE.Mesh(sleeves[i],cloth);
    sleeve.position.copy(arm.position).negate();sleeve.castShadow=sleeve.receiveShadow=true;
    arm.add(sleeve);
    const hand=brushed(arm,b=>townHand(b,costume,side),'小さな手');
    hand.position.copy(sleeve.position);
    return arm;
  });
  const feet=sides.map(side=>{
    const shoe=brushed(root,b=>{
      b.box(0,.035,.030,.133,.057,.218,'#8d6950');
      b.box(0,.013,-.056,.119,.031,.031,'#74533f');
      b.ball(0,.078,.046,.064,.047,.102,'#ecdfc3');
      b.stroke([[-.052,.079,.013],[0,.113,.104],[.051,.079,.013]],.009,'#a88565');
    },'小さな下駄');
    shoe.position.x=side*.174;
    return shoe;
  });
  return {root,pose(q){
    const {x,z,yaw,scale,step,pace,hop,reach}=q, y=terrainContactHeight(x,z), wave=sin(step);
    root.visible=true;root.position.set(x,y+hop,z);root.rotation.y=yaw;root.scale.setScalar(scale);
    torso.position.y=.037*abs(wave)*pace;
    torso.rotation.set(.055*pace-.074*reach,0,.041*wave*pace);
    neck.rotation.set(.017*cos(step*.44)-.07*reach,.09*sin(step*.28),0);
    for(const [i,side] of sides.entries()){
      const stride=cos(step)*side*.183*pace;
      const under=terrainContactHeight(x+cos(yaw)*side*.174*scale+sin(yaw)*stride*scale,
        z-sin(yaw)*side*.174*scale+cos(yaw)*stride*scale);
      arms[i].rotation.set(.24*wave*side*pace-.76*reach,-side*.18*reach,-side*.092*pace);
      feet[i].position.y=(under-y)/scale+.099*max(0,wave*side)*pace;
      feet[i].position.z=stride;
      feet[i].rotation.x=-.18*wave*side*pace;
    }
  }};
}

function gardenBall(root){
  return brushed(root,b=>{
    const r=.136;
    b.ball(0,0,0,r,r,r,'#cb7f5a');
    for(const [i,tint] of ['#5e766c','#dfc38d','#a54f43','#e3c6a2'].entries()){
      const turn=i*PI/4, line=Array.from({length:25},(_,k)=>{
        const a=k*tau/24,radial=r+.002;
        return [radial*sin(a)*cos(turn),radial*cos(a),radial*sin(a)*sin(turn)];
      });
      b.stroke(line,.010,tint,28,5);
    }
  },'子どもが投げる毬');
}

export function createGoshoHousehold(scene,stagePaint){
  const painterKey={};
  const ground=goshoGateHeight(terrainContactHeight);
  let model;
  function build(){
    if(model)return model;
    const root=group(null,'御所の門と庭で過ごす人々');
    const doors=sides.map(side=>gateLeaf(side));
    root.add(...doors);
    const guards=sides.map((_,index)=>gateGuard(root,index));
    const children=Array.from({length:3},(_,index)=>yardChild(index));
    for(const child of children)root.add(child.root);
    const ball=gardenBall(root);
    model={root,doors,guards,children,ball};
    return model;
  }
  return (time,player)=>{
    const {x,z}=GOSHO_GATE, dx=wrapDelta(x-player.x),dz=wrapDelta(z-player.z);
    const range=hypot(dx,dz);
    if(stagePaint && range<280)stagePaint(painterKey,range/280,()=>[build().root]);
    if(range>=270){if(model)model.root.visible=false;return;}
    const {root,doors,guards,children,ball}=build();
    if(!root.parent)scene.add(root);
    root.visible=true;root.position.set(player.x+dx-x,0,player.z+dz-z);
    const minute=player.worldMinute, poses=goshoGateLeaves(GOSHO_GATE,minute);
    for(const [i,leaf] of poses.entries()){
      doors[i].position.set(leaf.hinge.x,ground,leaf.hinge.z);
      doors[i].rotation.y=leaf.yaw;
      guards[i](time,minute,ground);
    }
    const nearGarden=hypot(wrapDelta(GOSHO_LAWN.x-player.x),wrapDelta(GOSHO_LAWN.z-player.z))<146;
    const play=nearGarden?goshoGardenPlay(minute):null;
    for(const [i,child] of children.entries()){
      const pose=play?.children[i];
      if(pose)child.pose(pose);
      else child.root.visible=false;
    }
    ball.visible=Boolean(play?.ball);
    if(ball.visible){
      const q=play.ball;
      ball.position.set(q.x,terrainContactHeight(q.x,q.z)+q.h,q.z);
      ball.rotation.set(q.roll,.42*q.roll,.17);
    }
  };
}
