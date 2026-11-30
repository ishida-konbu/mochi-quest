import * as T from './vendor/three.module.min.js';
import { ISE_NAME } from './ise-landscape.js';
import { sculpture } from './pilgrimage-pigment.js';
import { brushWash, surfaceGrain } from './scroll-sculpt.js';
import { ISE_SHRINE, ISE_COURT, ISE_STEPS, ISE_TORII, ISE_HALLS, ISE_FENCES,
  iseHallSteps, iseGateBase } from './ise-shrine-layout.js';

const timber='#c8a877', lightWood='#d5bc91', shadedWood='#9c7951';
const wallBoards=['#c0a27c','#c8aa80','#c6a982','#ccaf88','#ba9c75'];
const pickets=['#c4a67c','#c9ad84','#d5ba8f','#c6a681','#c7a97d'];
const pebbles=['#989587','#a39d90','#d9cfb7','#c6bcaa','#b8b4a7','#ded4bd'];
const stones=['#a69e89','#b3ac96','#aaa38f','#beb59d','#ada796'];
const thatch=['#76634a','#806c51','#897356','#745f47','#8d7757','#927c5d'];
const brass='#b89751';

function torii(b,q,groundAt,origin) {
  const {z,opening,height,radius}=q;
  for (const side of [-1,1]) {
    const u=side*(opening/2+radius), base=iseGateBase(q,u,groundAt,origin);
    b.post(timber,u,base+(height-.62)/2,z,radius,height+.62,radius);
    b.post(shadedWood,u,base-.20,z,radius*1.015,.57,radius*1.015);
    for(let i=0;i<3;i++){
      const a=1.47+i*.35;
      b.post(wallBoards[i],u+Math.cos(a)*radius,base+height*.455,z+Math.sin(a)*radius,
        .011,height*.78,.014,0,0,.008*(i-1));
    }
  }
  const y=iseGateBase(q,0,groundAt,origin), lower=y+.755*height;
  b.box(shadedWood,0,lower,z,opening+1.78,.19,.28);
  b.box(lightWood,0,lower+.072,z,opening+1.79,.071,.30);
  for(const side of [-1,1]) b.box(lightWood,side*(opening/2+radius),lower-.03,z,.44,.34,.41);
  // The straight kasagi and unpainted posts give the approach its Shinmei profile.
  b.post(timber,0,y+height-.235,z,.23,opening+2.31,.23,0,0,Math.PI/2);
  b.box(lightWood,0,y+height-.158,z,opening+2.39,.18,.58);
  b.box('#ae976d',0,y+height-.051,z,opening+2.43,.075,.47);
}

function court(stone,wood) {
  const {z,width,depth,top,bottom}=ISE_COURT;
  stone.box('#8d8675',0,(top+bottom)/2,z,width,top-bottom,depth);
  stone.box('#b9ae97',0,top-.034,z,width+.02,.071,depth+.02);
  for(let row=0;row<2;row++) for(let i=0;i<31;i++) {
    const x=(i-15)*1.09+(row ? .22 : -.1), h=row?.36:.42;
    for(const side of [-1,1]) {
      stone.box(stones[(i*7+row+(side>0?1:0))%stones.length],
        x,top-.1-h*(row+.52),z+side*(depth/2+.019),1.068,h,.059,0,0,Math.sin(i*3.07)*.012);
    }
  }
  for(let row=0;row<2;row++) for(let i=0;i<24;i++) {
    const v=z+(i-11.5)*1.10-(row ? .12 : -.11), h=row?.36:.42;
    for(const side of [-1,1]) {
      stone.box(stones[(i+row*3)%stones.length],side*(width/2+.023),
        top-.1-h*(row+.52),v,.072,h,1.073,Math.sin(i*3.07)*.011);
    }
  }
  for(const [i,step] of ISE_STEPS.entries()) {
    const {z,width,depth,top}=step;
    for(let k=-2;k<=2;k++) {
      const slab=width/5;
      stone.box(stones[(i+k+stones.length)%stones.length],k*slab,(top-.35)/2,z,slab-.008,top+.35,depth+.006);
    }
  }
  // Low stone strips mark the axis without covering the broad rain-washed court.
  for(let j=0;j<16;j++) for(let i=-2;i<=2;i++){
    const rowZ=10.32-.79*j;
    stone.box(stones[(j*3+i+stones.length)%stones.length],
      i*.97+.038*Math.sin(j*2.3),ISE_COURT.top-.004,rowZ,.955,.031,.769,0,.010*Math.sin(j*2.17+i));
  }
  for(const side of [-1,1]){
    const x=side*3.35;
    stone.box('#a59a82',x,.38,12.79,.28,.83,2.47);
    stone.box('#b4aa93',x,.80,12.79,.36,.13,2.53);
    wood.post(timber,x,1.31,11.95,.107,1,.107);
    wood.post(timber,x,.74,14.0,.105,.95,.105);
    wood.box(lightWood,x,1.54,12.98,.15,.145,2.37,.272);
  }
  // A patterned scatter breaks up the courtyard plane, with the meeting
  // of each house and fence left free of large ornamental stones.
  let seed=946920;
  const random=()=>{
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
  for(let i=0;i<1150;i++){
    const x=(random()-.5)*(width-.36), v=z+(random()-.5)*(depth-.4);
    if(Math.abs(x)<2.37 && v>-2.15 && v<10.73)continue;
    const size=.021+.093*random()**2;
    stone.box(pebbles[i%pebbles.length],x,top+.002,v,size,.009,size*(.7+random()*.6),0,random()*Math.PI);
  }
}

function fence(b,q) {
  const top=ISE_COURT.top, height=q.height;
  const position=(u,v)=>[q.x+u*Math.cos(q.turn)+v*Math.sin(q.turn),q.z-u*Math.sin(q.turn)+v*Math.cos(q.turn)];
  const n=Math.ceil(q.length/(q.slatted?.345:.24));
  for(let i=0;i<n;i++) {
    const [x,z]=position(q.length*((i+.5)/n-.5),0);
    const w=q.length/n*(q.slatted?.70:.975);
    b.box(pickets[(i*7)%pickets.length],x,top+height*.485,z,w,height*.94,.104,0,q.turn);
  }
  for(const y of [height*.26,height*.70]){
    const [x,z]=position(0,.01);
    b.box(shadedWood,x,top+y,z,q.length,.11,.235,0,q.turn);
  }
  b.box(timber,q.x,top+height-.075,q.z,q.length+.12,.17,.33,0,q.turn);
  b.box(lightWood,q.x,top+height+.012,q.z,q.length+.16,.062,.35,0,q.turn);
  const bays=Math.ceil(q.length/2.1);
  for(let i=0;i<=bays;i++){
    const [x,z]=position((i/bays-.5)*q.length,0);
    b.post(i%2?timber:lightWood,x,top+height*.45,z,.131,height*1.04,.131);
    b.box(shadedWood,x,top+height+.026,z,.29,.079,.29);
  }
}

const up=new T.Vector3(0,1,0), axis=new T.Vector3(), q=new T.Quaternion(), euler=new T.Euler(0,0,0,'YXZ');
function woodLink(b,tint,a,c,r) {
  axis.set(c[0]-a[0],c[1]-a[1],c[2]-a[2]);
  const length=axis.length();
  q.setFromUnitVectors(up,axis.multiplyScalar(1/length));
  euler.setFromQuaternion(q);
  b.box(tint,(a[0]+c[0])/2,(a[1]+c[1])/2,(a[2]+c[2])/2,
    2*r,length,2*r,euler.x,euler.y,euler.z);
}

function hallRoof(b,hall) {
  const {x,z,y,eave,peak,roofWidth,roofDepth,ridgeLogs}=hall;
  const half=roofDepth/2, height=peak-eave, pitch=Math.atan2(height,half);
  const length=Math.hypot(half,height);
  const fascia=ridgeLogs===10?.147:.084, fork=ridgeLogs===10?1.13:.52;
  for(const side of [-1,1]) {
    const beamY=y+(eave+peak)/2, beamZ=z+side*half/2;
    b.box(thatch[1],x,beamY,beamZ,roofWidth,.31,length,side*pitch);
    b.box(shadedWood,x,y+eave-.125,z+side*(half-.01),roofWidth+.045,.104,.18);
    b.box(thatch[0],x,y+eave-.032,z+side*(half+.01),roofWidth+.067,.24,.20);
    // Thatch follows the slope, in narrow, slightly offset tufts. The
    // crowded dark ends below the eaves make the depth of the roof apparent.
    const tufts=Math.ceil(roofWidth/.112);
    for(let i=0;i<tufts;i++){
      const u=roofWidth*((i+.5)/tufts-.5), wiggle=Math.sin(i*11.49);
      const swatch=thatch[(i*7+(side>0?2:0))%thatch.length];
      b.box(swatch,x+u,beamY+.139+wiggle*.014,beamZ+side*wiggle*.013,
        roofWidth/tufts*.66,.036,length-.02+wiggle*.062,side*pitch);
      if(i%3===0) b.box(lightWood,x+u,y+eave-.20,z+side*(half-.37),.075,.139,.69,side*pitch);
    }
    for(const d of [-1,1]){
      const a=x+d*roofWidth/2;
      const endZ=z-side*half*fork/height, endY=y+peak+fork;
      woodLink(b,lightWood,[a,y+eave-.13,z+side*(half+.065)],[a,endY,endZ],fascia);
      woodLink(b,brass,[a,endY-.12,endZ+side*.12*half/height],[a,endY,endZ],fascia*.97);
    }
  }
  b.box('#696047',x,y+peak+.08,z,roofWidth+.17,.265,.46);
  const logRadius=ridgeLogs===10?.185:.12;
  for(let i=0;i<ridgeLogs;i++) {
    const u=x+roofWidth*((i+.5)/ridgeLogs-.5)*.90;
    const v=roofDepth*.174;
    b.post(lightWood,u,y+peak+logRadius+.17,z,logRadius,v,logRadius,Math.PI/2);
    for(const side of [-1,1])
      b.post(brass,u,y+peak+logRadius+.17,z+side*(v/2+.014),logRadius*.99,.052,logRadius*.99,Math.PI/2);
  }
  for(const side of [-1,1]) {
    const roofEnd=x+side*(roofWidth/2-.17), poleHeight=peak+.035;
    b.post(timber,roofEnd,y+poleHeight/2,z,ridgeLogs===10?.195:.12,poleHeight+.30,ridgeLogs===10?.195:.12);
  }
}

function hall(b,h) {
  const {x,z,width,depth,y,floor,eave,peak,ridgeLogs}=h;
  const wallHeight=eave-floor-.07, porchY=y+floor;
  b.box(shadedWood,x,porchY-.12,z,width+1, .24,depth+1.54);
  const planks=Math.ceil(width/.45);
  for(let i=0;i<planks;i++){
    const w=(width+1)/planks;
    b.box(wallBoards[i%wallBoards.length],x+(i-(planks-1)/2)*w,porchY-.018,z,w-.012,.073,depth+1.54);
  }
  for(const side of [-1,1]){
    for(const u of [-width*.43,0,width*.43])
      b.post(timber,x+u,y+(floor-.08)/2,z+side*depth*.4,.2,floor+.16,.2);
    b.box(timber,x,y+floor*.60,z+side*depth*.4,width+.16,.17,.31);
  }
  b.box('#b4976f',x,porchY+wallHeight/2,z,width,wallHeight,depth);
  const wallPickets=Math.ceil(width/.32), endPickets=Math.ceil(depth/.32);
  for(let i=0;i<wallPickets;i++){
    const w=width/wallPickets,u=x+(i-(wallPickets-1)/2)*w;
    for(const side of [-1,1])
      b.box(wallBoards[i%wallBoards.length],u,porchY+wallHeight/2,z+side*depth/2,w-.011,wallHeight,.045);
  }
  for(let i=0;i<endPickets;i++){
    const d=depth/endPickets,v=z+(i-(endPickets-1)/2)*d;
    for(const side of [-1,1])
      b.box(wallBoards[(i*2)%wallBoards.length],x+side*width/2,porchY+wallHeight/2,v,.045,wallHeight,d-.011);
  }
  const front=z+depth/2, doorWidth=width*(ridgeLogs===10?.236:.40), doorHeight=wallHeight*.85;
  b.box(shadedWood,x,porchY+doorHeight/2,front+.036,doorWidth+.24,doorHeight+.21,.08);
  for(let i=0;i<10;i++){
    const w=doorWidth/10;
    b.box(wallBoards[i%wallBoards.length],x+(i-4.5)*w,
      porchY+doorHeight/2,front+.086,w-.014,doorHeight,.061);
  }
  for(const side of [-1,1]){
    b.box(lightWood,x+side*(doorWidth/2+.081),porchY+doorHeight/2,front+.108,.15,doorHeight+.28,.153);
    b.box(shadedWood,x+side*.078,porchY+doorHeight*.49,front+.13,.094,.26,.043);
    b.ball(brass,x+side*.079,porchY+doorHeight*.49,front+.169,.041,.051,.025);
    for(const end of [-1,1]) b.post(timber,x+side*width*.495,porchY+wallHeight*.53,z+end*depth*.5,
      .142,wallHeight*1.12,.142);
  }
  b.box(lightWood,x,porchY+doorHeight+.04,front+.128,doorWidth+.32,.16,.217);
  b.box(shadedWood,x,porchY+wallHeight-.02,front+.02,width+.17,.203,.265);
  b.box(timber,x,porchY+wallHeight+.06,front+.03,width+.25,.126,.277);
  for(const side of [-1,1]){
    const edge=x+side*(width+.98)/2, v=z+(depth+1.53)/2;
    const span=(width+1-h.width*.36)/2;
    b.box(timber,edge,porchY+.55,z,.123,.124,depth+1.51);
    b.box(timber,x+side*((width+1)/2-span/2),porchY+.55,v,span,.124,.129);
    if(ridgeLogs===10) {
      for(let i=0;i<6;i++) b.post(shadedWood,edge,porchY+.26,z+(i-2.5)*(depth+1.5)/6,.044,.57,.044);
      for(let i=0;i<4;i++) b.post(shadedWood,edge-side*(i+.5)*span/4,porchY+.26,v,.044,.57,.044);
    }
    b.post(timber,edge,porchY+.30,v,.088,.73,.088);
    b.ball(shadedWood,edge,porchY+.69,v,.113,.081,.113);
  }

  const steps=iseHallSteps(h);
  for(const [i,step] of steps.entries())
    b.box(wallBoards[i%wallBoards.length],step.x,y+step.top/2,step.z,step.width,step.top,step.depth+.008);
  const first=steps[0], last=steps.at(-1);
  for(const side of [-1,1]) {
    const edge=x+side*first.width*.51;
    woodLink(b,shadedWood,[edge,y+first.top-.22,first.z+.13],
      [edge,y+last.top-.19,last.z-.24],.115);
    woodLink(b,timber,[edge,y+first.top+.47,first.z+.14],
      [edge,porchY+.57,last.z-.28],.064);
    b.post(timber,edge,y+first.top+.18,first.z,.085,.64,.085);
    b.post(timber,edge,porchY+.13,last.z-.24,.085,.876,.085);
  }

  const triangle=new T.BufferGeometry();
  triangle.setAttribute('position',new T.Float32BufferAttribute([
    0,y+eave-.01,depth*.54, 0,y+eave-.01,-depth*.54, 0,y+peak-.31,0,
  ],3));
  triangle.computeVertexNormals();
  for(const side of [-1,1]){
    b.add(triangle,'#c7a87a',x+side*(width/2-.007),0,z,1,1,1,0,side===1?0:Math.PI);
    b.box(shadedWood,x+side*width/2,y+eave-.02,z,.16,.16,depth*1.12);
    for(let i=-3;i<=3;i++){
      const u=i*depth/8.2, height=(peak-eave-.42)*(1-Math.abs(u)/(depth*.54));
      b.box(wallBoards[(i+5)%wallBoards.length],x+side*(width/2+.032),y+eave+height/2,z+u,.057,height,.071);
    }
  }
  hallRoof(b,h);
}

export function createIseShrine(groundAt) {
  const root=new T.Group();
  const {x,z,yaw}=ISE_SHRINE, y=groundAt(x,z);
  root.name=ISE_NAME;
  root.position.set(x,y,z);
  root.rotation.y=yaw;
  const wood=sculpture(), earth=sculpture();
  court(earth,wood);
  for(const q of ISE_FENCES) fence(wood,q);
  for(const q of ISE_TORII) torii(wood,q,groundAt,y);
  for(const q of ISE_HALLS) hall(wood,q);

  for(const [name,b,roughness,grain,shadow] of [
    ['玉砂利と石段',earth,.98,5,false],['神明造の正殿と垣根',wood,.89,3,true],
  ]) {
    const material=brushWash(new T.MeshStandardMaterial({vertexColors:true,roughness}),.23);
    if(typeof document!=='undefined') surfaceGrain(material,grain);
    const mesh=new T.Mesh(b.finish(),material);
    mesh.name=name;
    mesh.castShadow=shadow;
    mesh.receiveShadow=true;
    root.add(mesh);
  }
  return root;
}
