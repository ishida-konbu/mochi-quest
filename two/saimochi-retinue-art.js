import * as T from './vendor/three.module.min.js';
import { batchActorParts as paint } from './actors.js';
import { paintedSilk, townPortrait } from './emaki-costume.js';
import { workingHabit, townHeadwear, townHand } from './heian-dress.js';
import { scrollPigment } from './kyo-scrollwork.js';
import { surfaceGrain } from './scroll-sculpt.js';
import { saimochiServingFloor } from './saimochi-pilgrimage.js';
import { dressedRiceFace } from './mochi-model.js';
import { hojichaCup, isuzuMochi } from './isuzu-mochi-art.js';
import { processionLanternShade, setProcessionLanternLight } from './saimochi-paper-lantern.js';
import { paintTeaStand, teaTableHeight, paintBrazier, paintIronKettle, paintHearthSlab, hearthHeight,
  teaHearth, spoutMouth, cakePositions, turns, cups, paintTravelChest, paintCarryingPole,
  paintChestLid, paintBeanStand } from './saimochi-utensils.js';
import { createSteam, steamSource } from './steam.js';

const {abs,cos,sin,PI}=Math;
let lampFrame, timber, iron;
const sideByIndex=[-1,1];
const grip=new T.Vector3(),handAxis=new T.Vector3(),gripAxis=new T.Vector3();
const torsoInverse=new T.Matrix4(),turnBack=new T.Quaternion();
const paperMap=(()=>{
  const size=32, pixels=new Uint8Array(size*size*4);
  for(let i=0;i<size*size;i++){
    const x=(i%size+.5-size/2)/(size/2),y=(Math.floor(i/size)+.5-size/2)/(size/2);
    pixels.set([255,180,91,Math.round(174*Math.max(0,1-Math.hypot(x,y))**2.7)],i*4);
  }
  const map=new T.DataTexture(pixels,size,size);
  map.colorSpace=T.SRGBColorSpace;
  map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
})();


function makeGroup(parent,name,x=0,y=0,z=0) {
  const group=new T.Group();
  group.name=name;
  group.position.set(x,y,z);
  parent?.add(group);
  return group;
}
const inked=(...args)=>{
  const mesh=paint(...args);
  mesh.material=scrollPigment();
  return mesh;
};

function woodFinish() {
  if(timber)return timber;
  timber=new T.MeshStandardMaterial({vertexColors:true,roughness:.67});
  timber.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vWood;').replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvWood=position;');
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec3 vWood;').replace('#include <color_fragment>', `
      #include <color_fragment>
      float grain=vWood.z*200.0+vWood.y*176.0+2.4*sin(vWood.x*4.3+vWood.z*7.0);
      float filterWidth=fwidth(grain);
      float fiber=(.035*sin(grain)+.018*sin(2.0*grain+.45*sin(vWood.x*8.0)))
         *(1.0-smoothstep(.4,3.14,filterWidth));
      diffuseColor.rgb*=1.0+fiber;
    `);
  };
  return timber;
}

function handLantern(arm,side){
  const lantern=makeGroup(arm,'お供の提灯',side*.249,-.103,.027+(side===1?.35:.24));
  if(lampFrame)lantern.add(lampFrame.clone());
  else lampFrame=inked(lantern,b=>{
    b.stroke([[-.092,-.121,0],[-.108,-.057,0],[-.083,-.003,0],[0,.034,0],
      [.082,-.003,0],[.108,-.057,0],[.092,-.121,0]],.013,'#614a38',18);
    for(const y of [-.119,-.483]){
      b.rod([0,y-.016,0],[0,y+.016,0],.099,'#513737');
      b.rod([0,y-.005,0],[0,y+.001,0],.102,'#b99760');
    }
    for(const side of [-1,1]) b.ball(side*.093,-.118,0,.019,.016,.016,'#c4a06a');
    b.rod([0,-.504,0],[0,-.553,0],.010,'#856748');
    b.ball(0,-.551,0,.021,.023,.021,'#ad7756');
    for(let k=0;k<5;k++){
      const a=2*PI*k/5;
      b.rod([0,-.558,0],[.024*cos(a),-.619,.024*sin(a)],.009,k%2?'#96534a':'#b67355',.006);
    }
  },'提灯の塗り輪と組紐の房');
  const shade=processionLanternShade();
  lantern.add(shade);
  const halo=new T.Sprite(new T.SpriteMaterial({
    map:paperMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,
  }));
  halo.position.y=-.295;
  halo.scale.set(1.30,1.47,1);
  lantern.add(halo);
  return {lantern,halo,shade};
}

export function saimochiAttendant(i){
  const kind=i%3===0?4:1;
  const root=makeGroup(null,'斎餅のお供 '+(i+1)), torso=makeGroup(root,'狩衣と袴');
  const {body,sleeves}=workingHabit(kind),silk=paintedSilk();
  const coat=new T.Mesh(body,silk);
  coat.castShadow=coat.receiveShadow=true;
  torso.add(coat);
  const face=dressedRiceFace(kind,0,townPortrait(kind));
  face.scale.set(.422,.351,.346);
  face.position.set(0,.769,-.011);
  torso.add(face);
  inked(torso,b=>townHeadwear(b,kind),'お供の烏帽子と髪');
  const arms=sideByIndex.map(side=>{
    const arm=makeGroup(torso,'提灯と唐櫃を持つ腕',side*.266,.854,-.027);
    const sleeve=new T.Mesh(sleeves[side===1?1:0],silk);
    sleeve.position.copy(arm.position).negate();
    sleeve.castShadow=true;
    arm.add(sleeve);
    const hand=inked(arm,b=>townHand(b,kind,side),'袖口の手');
    hand.position.copy(sleeve.position);
    const palm=new T.Vector3(side*.249,-.099,.027+(side===1?.35:.24));
    return {arm,hand,palm,...handLantern(arm,side)};
  });
  const shoes=sideByIndex.map(side=>inked(root,b=>{
    b.box(0,.048,.02,.146,.075,.229,'#645047');
    b.ball(0,.107,.031,.059,.031,.098,'#e0ccaf');
    b.stroke([[-.054,.093,-.022],[0,.138,.076],[.055,.094,-.023]],.009,'#796653');
  },'草履',[side*.168,0,0]));

  return {root,setPose(q,time,chest){
    const stride=time*8.9+i*.83,wave=sin(stride)*q.pace;
    const resting=q.phase==='estate-rest',lowering=q.phase==='lowering'||q.phase==='lifting';
    const speaking=(q.speaking??0)*(.5+.5*sin(time*4.1+i));
    const listening=(q.listening??0)*.046*Math.sin(time*2.7+i);
    const lanternLight=q.lantern && q.lit;
    const bend=lowering && chest ? T.MathUtils.clamp(q.y+.82-chest.y,0,.66):0;
    torso.position.y=.024*abs(wave)-bend*.77-(resting?.21:0);
    torso.rotation.x=bend*.53+(resting?.065:0)+listening+.046*speaking;
    face.rotation.y=.035*speaking*sin(time*3.1+i);
    torso.rotation.z=.029*wave;
    torso.updateMatrix();
    torsoInverse.copy(torso.matrix).invert();
    for(const [k,side] of sideByIndex.entries()){
      const {arm,hand,palm,lantern,halo,shade}=arms[k],holdsLamp=q.side===side;
      const carriedLamp=holdsLamp && q.lantern;
      arm.rotation.set(carriedLamp?-.29*Number(lanternLight):.25*side*wave-speaking*(side===1?.52:.17),
        carriedLamp?-side*.11:-side*.28*speaking,0,'YXZ');
      hand.position.copy(arm.position).negate();
      if(!holdsLamp && chest && (q.carrying || lowering)){
        const s=sin(chest.yaw),c=cos(chest.yaw);
        const along=T.MathUtils.clamp((q.x-chest.x)*s+(q.z-chest.z)*c+.31,-1.39,1.39);
        const dx=chest.x+along*s-q.x,dz=chest.z+along*c-q.z;
        const a=sin(q.yaw),b=cos(q.yaw);
        grip.set(dx*b-dz*a,chest.y+.24-q.y,dx*a+dz*b).applyMatrix4(torsoInverse).sub(arm.position);
        arm.quaternion.setFromUnitVectors(handAxis.copy(palm).normalize(),gripAxis.copy(grip).normalize());
        // Keep the palm on the pole on sloping ground while the sleeve follows.
        gripAxis.copy(grip).applyQuaternion(turnBack.copy(arm.quaternion).invert()).sub(palm).clampLength(0,.22);
        hand.position.add(gripAxis);
      }
      lantern.visible=carriedLamp;
      lantern.rotation.x=-arm.rotation.x+.054*cos(stride)*q.pace;
      lantern.rotation.z=-arm.rotation.z+.075*sin(stride)*q.pace;
      setProcessionLanternLight(shade,carriedLamp && lanternLight);
      halo.visible=Boolean(carriedLamp && lanternLight);
      halo.material.opacity=halo.visible?.83+.10*sin(time*6.2+i):0;
      shoes[k].position.y=.078*Math.max(0,side*wave);
      shoes[k].position.z=resting?.14:cos(stride)*q.pace*side*.174;
      shoes[k].rotation.x=-.19*side*wave;
    }
  }};
}

function teaStand(parent,clock,floor){
  const display=makeGroup(parent,'白木台の五十鈴餅と鉄瓶');
  const level=teaTableHeight(floor);
  const table=makeGroup(display,'五十鈴餅の給仕台',0,level,0);
  paint(table,b=>paintTeaStand(b,floor,level),'柾目の白木台と折敷紙').material=woodFinish();
  for(const [i,[x,z]] of cakePositions.entries()) table.add(isuzuMochi(x,.468,z,.94,turns[i]));
  for(const [x,z] of cups) table.add(hojichaCup(x,.561,z,.60));

  const top=hearthHeight(floor);
  const hearth=makeGroup(display,'石敷きの火床',teaHearth.x,top,teaHearth.z);
  inked(hearth,b=>paintHearthSlab(b,floor,top),'据え石');
  inked(hearth,paintBrazier,'炭を熾した素焼きの焜炉');
  const pot=makeGroup(hearth,'鉄瓶',0,0,0);
  pot.rotation.y=teaHearth.yaw;
  iron??=surfaceGrain(new T.MeshStandardMaterial({vertexColors:true,metalness:.40,roughness:.61}),5);
  paint(pot,paintIronKettle,'霰文の鋳肌と鉉').material=iron;
  pot.add(createSteam([steamSource('spout',...spoutMouth)],clock));
  return display;
}

function beanStand(parent){
  const display=makeGroup(parent,'小豆の包み');
  inked(display,paintBeanStand,'小豆の木盆と巾着の結び目');
  return display;
}

export function saimochiChest(id,clock){
  const root=makeGroup(null,id==='refreshments'?'振る舞いの唐櫃':'小豆の唐櫃');
  inked(root,paintTravelChest,'透かし金具と柄を渡した六脚の朱塗唐櫃').material=woodFinish();
  const shaft=paint(root,paintCarryingPole,'取り外して置く担ぎ棒');
  shaft.material=woodFinish();
  const lid=makeGroup(root,'唐櫃のふた',0,.447,-.54);
  inked(lid,b=>paintChestLid(b,id==='beans'),'紋金具を打った木蓋').material=woodFinish();
  const floor=saimochiServingFloor(id);
  const display=id==='refreshments'?teaStand(root,clock,floor):beanStand(root);
  const near=floor(-1.43,-.88), far=floor(1.43,-.88);
  const poleRest=(near+far)/2+.049-.24, tilt=Math.atan2(far-near,2.86);
  function unpack(open,serving){
    lid.rotation.x=-1.27*open;
    display.visible=serving;
    const smooth=T.MathUtils.smoothstep;
    // Withdraw the handle from its carrying loops before turning it behind the chest.
    shaft.position.z=-2.08*smooth(open,0,.40)+1.20*smooth(open,.78,1);
    shaft.rotation.y=Math.PI/2*smooth(open,.40,.78);
    shaft.rotation.order='ZXY';
    const lowered=smooth(open,.78,1);
    shaft.position.y=poleRest*lowered;
    shaft.rotation.z=tilt*lowered;
  }
  return {root,lid,display,unpack};
}
