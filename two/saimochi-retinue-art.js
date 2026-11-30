import * as T from './vendor/three.module.min.js';
import { batchActorParts as paint } from './actors.js';
import { paintedSilk, townPortrait } from './emaki-costume.js';
import { workingHabit, townHeadwear, townHand } from './heian-dress.js';
import { scrollPigment } from './kyo-scrollwork.js';
import { dressedRiceFace } from './mochi-model.js';
import { paintIsuzuMochi } from './isuzu-mochi-art.js';
import { createSteam, steamSource } from './steam.js';

const {abs,cos,sin,PI}=Math;
const paper=new T.SphereGeometry(1,16,12);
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
const lanternPaper=new T.MeshStandardMaterial({color:'#ead8a1',emissive:'#ffac4a',roughness:.88,emissiveIntensity:0});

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

function handLantern(arm,side){
  const lantern=makeGroup(arm,'お供の提灯',side*.249,-.103,.027+(side===1?.35:.24));
  inked(lantern,b=>{
    b.stroke([[-.095,-.113,0],[-.088,-.027,0],[0,.032,0],[.088,-.027,0],[.095,-.113,0]],
      .013,'#69513e',14);
    for(const y of [-.125,-.463])b.rod([0,y-.02,0],[0,y+.02,0],.091,'#5f4940');
    for(let i=1;i<=8;i++){
      const a=i/9*PI,r=.146*sin(a);
      b.loop(0,-.294+.166*cos(a),0,r,r*.94,.018,'#c3ab80');
    }
    b.rod([0,-.46,0],[0,-.511,0],.018,'#80564b');
  },'竹の提灯枠');
  const shade=new T.Mesh(paper,lanternPaper);
  shade.position.y=-.294;shade.scale.set(.145,.174,.137);
  lantern.add(shade);
  const halo=new T.Sprite(new T.SpriteMaterial({
    map:paperMap,blending:T.AdditiveBlending,transparent:true,depthWrite:false,opacity:0,
  }));
  halo.position.y=-.295;
  halo.scale.set(1.30,1.47,1);
  lantern.add(halo);
  return {lantern,halo};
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
    const lowering=q.phase==='lowering'||q.phase==='lifting';
    const bend=lowering && chest ? T.MathUtils.clamp(q.y+.82-chest.y,0,.66):0;
    torso.position.y=.024*abs(wave)-bend*.77;
    torso.rotation.x=bend*.53;
    torso.rotation.z=.029*wave;
    torso.updateMatrix();
    torsoInverse.copy(torso.matrix).invert();
    for(const [k,side] of sideByIndex.entries()){
      const {arm,hand,palm,lantern,halo}=arms[k],holdsLamp=q.side===side;
      arm.rotation.set(holdsLamp?-.29*Number(q.lit):.25*side*wave,holdsLamp?-side*.11:0,0,'YXZ');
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
      lantern.visible=holdsLamp;
      lantern.rotation.x=-arm.rotation.x+.054*cos(stride)*q.pace;
      lantern.rotation.z=-arm.rotation.z+.075*sin(stride)*q.pace;
      halo.visible=holdsLamp && Boolean(q.lit);
      halo.material.opacity=q.lit?.83+.10*sin(time*6.2+i):0;
      shoes[k].position.y=.078*Math.max(0,side*wave);
      shoes[k].position.z=cos(stride)*q.pace*side*.174;
      shoes[k].rotation.x=-.19*side*wave;
    }
    lanternPaper.emissiveIntensity=q.lit?1.5:0;
  }};
}

function teaStand(parent,clock){
  const display=makeGroup(parent,'白木台の五十鈴餅と鉄瓶');
  inked(display,b=>{
    b.box(-.22,.42,.84,1.42,.087,.66,'#d4b384');
    for(const x of [-.78,.34])for(const z of [.59,1.08])b.box(x,.207,z,.085,.412,.077,'#a18568');
    for(const [x,z] of [[-.63,.79],[-.25,.78],[.13,.79],[-.45,1.02],[-.06,1.02]])
      paintIsuzuMochi(b,x,.463,z,.88);
    const x=.76,z=.84;
    b.rod([x,.025,z],[x,.25,z],.253,'#7e6251',.221);
    b.rod([x,.253,z],[x,.274,z],.220,'#503d36');
    for(let i=0;i<5;i++)b.ball(x+.13*cos(i*1.9),.273,z+.13*sin(i*1.9),.048,.022,.053,i%2?'#b05432':'#6d443b');
    b.ball(x,.428,z,.194,.155,.185,'#4b4340');
    b.rod([x,.533,z],[x,.568,z],.128,'#5a5149');
    b.ball(x,.587,z,.039,.035,.037,'#6a5446');
    b.stroke([[x-.168,.447,z],[x-.249,.469,z],[x-.300,.533,z],[x-.35,.564,z]],.039,'#554943',11,8);
    b.stroke([[x-.167,.501,z],[x-.148,.642,z],[x-.064,.739,z],
      [x+.061,.739,z],[x+.150,.642,z],[x+.165,.506,z]],.021,'#675a4b',18);
    for(const z of [1.26,1.46]){
      b.rod([.49,.033,z],[.49,.141,z],.063,'#b9a088',.089);
      b.loop(.49,.144,z,.089,.089,.029,'#d0b696');
      b.ball(.49,.137,z,.079,.009,.079,'#a96236');
    }
  },'こし餡の餅、白木台、湯気の立つ鉄瓶');
  display.add(createSteam([steamSource('spout',.409,.574,.84)],clock));
  return display;
}

function beanStand(parent){
  const display=makeGroup(parent,'小豆の包み');
  inked(display,b=>{
    b.box(0,.116,.84,.87,.077,.61,'#c8a679');
    for(const x of [-.29,.29])b.box(x,.057,.84,.083,.111,.55,'#a78765');
    for(const [x,z,r] of [[-.195,.82,.142],[.129,.78,.155],[.18,.99,.123]]){
      b.ball(x,.155+r*.54,z,r,.92*r,r*.72,'#d1b895');
      b.ball(x+.023,.156+1.46*r,z-.01,.048,.060,.045,'#c2a483');
      b.stroke([[x-.030,.145+1.29*r,z],[x+.026,.157+1.22*r,z+.052],
        [x+.068,.153+1.3*r,z]],.009,'#8f6357',9);
    }
    for(let i=0;i<11;i++){
      const x=-.13+.045*(i%5),z=1.055+.031*Math.floor(i/5);
      b.ball(x,.16,z,.015,.010,.012,i%2?'#833c42':'#a05453');
    }
  },'小豆の木盆と布袋');
  return display;
}

export function saimochiChest(id,clock){
  const root=makeGroup(null,id==='refreshments'?'振る舞いの唐櫃':'小豆の唐櫃');
  inked(root,b=>{
    b.box(0,.078,0,.79,.073,1.06,'#704d40');
    for(const x of [-.373,.373])b.box(x,.268,0,.044,.377,1.06,'#744941');
    for(const z of [-.506,.506])b.box(0,.268,z,.71,.377,.048,'#744941');
    b.box(0,.200,0,.665,.088,.862,'#99856d');
    b.rod([0,.24,-1.47],[0,.24,1.47],.050,'#a48158');
    for(const z of [-1.41,1.41]) b.rod([0,.24,z-.033],[0,.24,z+.033],.058,'#ccac70');
    for(const x of [-.34,.34])for(const z of [-.44,.44]){
      b.box(x,.073,z,.095,.146,.126,'#634b3c');
      b.box(x,.460,z,.087,.036,.102,'#c7a164');
    }
    for(const x of [-.398,.398]){
      for(const y of [.114,.408])b.box(x,y,0,.026,.036,1.07,'#8d6653');
      for(const z of [-.394,.394])b.box(x,.27,z,.027,.266,.064,'#9c7657');
    }
    for(const z of [-.539,.539]){
      b.box(0,.34,z,.127,.16,.029,'#b4935f');
      b.ball(0,.355,z*1.025,.027,.027,.013,'#654c3d');
    }
  },'柄を渡した朱溜塗りの箱');
  const lid=makeGroup(root,'唐櫃のふた',0,.447,-.54);
  inked(lid,b=>{
    b.box(0,.042,.54,.85,.089,1.12,'#573a38');
    b.box(0,.100,.54,.79,.048,1.06,'#78473e');
    b.box(0,-.007,.54,.73,.019,.98,'#8c6954');
  },'唐櫃の厚い木蓋');
  const display=id==='refreshments'?teaStand(root,clock):beanStand(root);
  return {root,lid,display};
}
