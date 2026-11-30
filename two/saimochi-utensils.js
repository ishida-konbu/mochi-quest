import * as T from './vendor/three.module.min.js';

const {sin,cos,PI}=Math;
const tau=2*PI;
const bead=new T.IcosahedronGeometry(1,0);
const lathe=points=>new T.LatheGeometry(points.map(([r,y])=>new T.Vector2(r,y)),36);
const ironBody=lathe([[.065,.006],[.125,.012],[.172,.039],[.195,.085],[.206,.123],
  [.202,.167],[.183,.205],[.151,.233],[.119,.239],[.116,.250],[.098,.249]]);
const lid=lathe([[.123,-.007],[.125,.003],[.100,.010],[.051,.016],[0,.018]]);
function clayBrazier(){
  const profile=[[.150,0],[.201,.014],[.215,.065],[.220,.12],[.226,.194],[.241,.229],
    [.244,.252],[.233,.263],[.205,.253],[.194,.232],[.180,.118],[.17,.065],[.001,.059]];
  const g=lathe(profile), index=[];
  // A draught opening pierces both skins of the clay. Coals can be seen through it.
  for(let i=0;i<g.index.count;i+=3){
    const vertices=[g.index.getX(i),g.index.getX(i+1),g.index.getX(i+2)];
    const {position}=g.attributes;
    const coords=vertices.map(k=>new T.Vector3().fromBufferAttribute(position,k));
    const mid=coords[0].add(coords[1]).add(coords[2]).multiplyScalar(1/3);
    if(mid.z>.14 && Math.abs(mid.x)<.075 && mid.y>.065 && mid.y<.119) continue;
    index.push(...vertices);
  }
  g.setIndex(index);return g;
}
const hearth=clayBrazier();
const spoutPath=new T.CatmullRomCurve3([[-.151,.130,0],[-.215,.141,0],[-.271,.185,0],[-.313,.244,0],[-.353,.268,0]].map(p=>new T.Vector3(...p)));
function kettleSpout() {
  const segments=22,sides=20,xyz=[],ix=[];
  const center=new T.Vector3(), tangent=new T.Vector3();
  // Returning down the inside of the flared mouth leaves a visible rolled rim.
  const rings=Array.from({length:segments+1},(_,i)=>{
    const t=i/segments;
    return [t,.064-.036*t+.008*t**9];
  });
  rings.push([1.002,.033],[1,.029],[.95,.024],[.85,.025],[.73,.023],[.73,0]);
  for(const [j,[t,r]] of rings.entries()){
    spoutPath.getPointAt(Math.min(1,t),center);
    spoutPath.getTangentAt(Math.min(1,t),tangent);
    if(t>1)center.addScaledVector(tangent,.001);
    for(let i=0;i<=sides;i++){
      const a=tau*i/sides;
      xyz.push(center.x-r*tangent.y*cos(a),center.y+r*tangent.x*cos(a),r*sin(a));
      if(i<sides&&j+1<rings.length){
        const k=j*(sides+1)+i;
        ix.push(k,k+1,k+sides+1,k+1,k+sides+2,k+sides+1);
      }
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setIndex(ix);g.computeVertexNormals();
  return g;
}
const spout=kettleSpout();

function kettle(b,x,y,z) {
  const cast='#413f3a', iron='#514940';
  b.add(ironBody,cast,[x,y,z]);
  // The rows of cast arare grow shorter around the shoulder, with a plain moulding between them.
  for(const [row,[radius,h,count]] of [[.201,.093,36],[.205,.118,38],[.204,.146,38],
    [.198,.173,36],[.186,.198,34],[.168,.219,32]].entries()){
    for(let i=0;i<count;i++){
      const a=tau*(i+row*.5)/count;
      b.add(bead,(i+row)%5===0?'#61594d':'#504b43',
        [x+radius*cos(a),y+h,z+radius*sin(a)],[.008,.0095,.008]);
    }
  }
  b.add(spout,iron,[x,y,z]);
  b.add(lid,'#655a4e',[x,y+.255,z]);
  b.rod([x,y+.269,z],[x,y+.293,z],.015,iron);
  b.ball(x,y+.302,z,.029,.017,.029,'#78644a');
  for(const side of [-1,1]){
    b.ball(x+side*.159,y+.218,z+.018,.031,.032,.023,iron);
    b.rod([x+side*.154,y+.217,z+.016],[x+side*.155,y+.236,z+.017],.013,'#93806a');
  }
  b.stroke([[-.16,.227],[-.162,.327],[-.137,.398],[-.061,.447],[.045,.456],
    [.127,.419],[.158,.341],[.157,.228]].map(([dx,dy])=>[x+dx,y+dy,z+.018]),.017,iron,28,7);
  for(let i=0;i<7;i++){
    const dx=(i-3)*.018;
    b.rod([x+dx-.004,y+.452-.83*dx*dx,z+.018],[x+dx+.004,y+.452-.83*dx*dx,z+.018],.020,'#91816a');
  }
}

export const teaTable={x:-.25,z:.95,width:1.64,depth:.80};
export const teaHearth={x:1.23,z:.84,yaw:1.78};
export const cakePositions=[[-.86,.786],[-.53,.786],[-.20,.786],[-.69,1.105],[-.35,1.12]];
export const turns=[-.13,.09,-.08,.05,-.12];
export const cups=[[.22,.795],[.34,1.128]];
const legX=[-.90,.40],legZ=[.636,1.264];

export function teaTableHeight(floor) {
  return Math.max(...legX.flatMap(x=>legZ.map(z=>floor(x,z))));
}
export function paintTeaStand(b,floor,level){
  const {x,z,width,depth}=teaTable;
  const leafWidth=width/2, plankDepth=depth/4;
  const cross=new T.Shape();
  const bevel=.0045;
  const section=[[-leafWidth/2+bevel,0],[leafWidth/2-bevel,0],[leafWidth/2,-bevel],
    [leafWidth/2,-.077], [leafWidth/2-bevel,-.082],[-leafWidth/2+bevel,-.082],
    [-leafWidth/2,-.077],[-leafWidth/2,-bevel]];
  section.forEach(([u,v],i)=>i?cross.lineTo(u,v):cross.moveTo(u,v));
  cross.closePath();
  const plank=new T.ExtrudeGeometry(cross,{depth:plankDepth-.0013,bevelEnabled:false});
  // Each half folds to the length of the carrying chest. The rail under the joint locks it open.
  for(const side of [-1,1])for(let i=0;i<4;i++){
    const tint=['#e0c296','#e4c99d','#dcc297','#e2c496'][(i+(side>0?1:0))%4];
    b.add(plank,tint,[x+side*(leafWidth/2+.001),.461,z-depth/2+i*plankDepth],[.998,1,1]);
  }
  b.box(x,.353,z,.078,.048,depth-.035,'#bda27c');
  for(const v of [z-.22,z+.22]){
    b.box(x,.335,v,.101,.018,.079,'#8c7757');
    b.rod([x,.335,v-.057],[x,.335,v+.057],.013,'#a28b63');
  }
  for(const x of legX){
    b.box(x,.348,z,.11,.076,.80,'#b89a70');
    for(const z of legZ) {
      const bottom=floor(x,z)-level;
      b.box(x,(bottom+.385)*.5,z,.087,.385-bottom,.09,'#c4a77f');
      b.box(x,bottom+.038,z,.109,.077,.114,'#b1946e');
      b.ball(x,.348,z+.052,.011,.011,.005,'#8e7455');
    }
  }
  b.box(x,.184,z,1.44,.062,.06,'#af9068');
  for(const [i,[x,z]] of cakePositions.entries()){
    b.box(x,.4645,z,.259,.006,.187,'#ebe0c3',[0,turns[i],0]);
  }
  // Individual turned saucers keep the hot glazed cups off the bare cypress.
  const saucer=lathe([[.025,0],[.057,.001],[.090,.009],[.098,.017],[.096,.021],[.081,.015],[.038,.010],[0,.010]]);
  for(const [x,z] of cups)b.add(saucer,'#643d36',[x,.461,z]);
}

const hearthPlinth=Array.from({length:12},(_,i)=>{
  const a=tau*i/12, r=.311+.012*cos(3*a+.6)+.008*sin(5*a);
  return [r*sin(a),r*cos(a)];
});
export function hearthHeight(floor){
  return .050+Math.max(...hearthPlinth.map(([x,z])=>floor(teaHearth.x+x,teaHearth.z+z)));
}
export function paintHearthSlab(b,floor,level){
  const positions=[];
  const triangle=(a,b,c)=>positions.push(...a,...b,...c);
  const bottom=hearthPlinth.map(([u,v])=>[u,floor(teaHearth.x+u,teaHearth.z+v)-level-.006,v]);
  const lip=hearthPlinth.map(([u,v])=>[u,-.016,v]);
  const top=hearthPlinth.map(([u,v])=>[u*.965,0,v*.965]);
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length;
    triangle([0,0,0],top[i],top[j]);
    triangle(lip[i],lip[j],top[i]);triangle(top[i],lip[j],top[j]);
    triangle(bottom[i],bottom[j],lip[i]);triangle(lip[i],bottom[j],lip[j]);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  b.add(g,'#848479');
}

export function paintBrazier(b) {
  b.add(hearth,'#876d5d');
  for(const side of [-1,1]){
    b.box(side*.072,.091,.193,.012,.053,.041,'#70584b',[0,side*.32,0]);
  }
  b.box(0,.064,.194,.14,.009,.039,'#765e4e');
  b.box(0,.118,.201,.14,.009,.039,'#765e4e');
  b.rod([-.036,.086,.17],[.034,.074,.151],.025,'#49403a');
  b.rod([-.036,.087,.172],[-.030,.086,.170],.022,'#ba7150');
  for(let i=0;i<3;i++){
    const a=i*tau/3;
    b.ball(.15*cos(a),.258,.15*sin(a),.039,.038,.041,'#715846');
  }
  // Ash rims the glowing ends. Most of the charcoal lies in the shade under the pot.
  for(let i=0;i<6;i++){
    const a=i*2.39,x=.11*cos(a),z=.11*sin(a);
    b.rod([x-.048,.212,z-.019],[x+.047,.232,z+.024],.032,'#48403b',.028);
    b.rod([x+.045,.232,z+.024],[x+.050,.233,z+.026],.026,i%2?'#9b583b':'#aa7757');
  }
}
export function paintIronKettle(b) {
  kettle(b,0,.272,0);
}
export const spoutMouth=[-.353,.540,0];

const floralPlate=new T.Shape();
floralPlate.moveTo(-.084,-.042);
floralPlate.quadraticCurveTo(-.10,-.002,-.048,.010);
floralPlate.quadraticCurveTo(-.051,.035,-.022,.031);
floralPlate.quadraticCurveTo(0,.080,.022,.031);
floralPlate.quadraticCurveTo(.051,.035,.048,.010);
floralPlate.quadraticCurveTo(.10,-.002,.084,-.042);
floralPlate.closePath();
for(const x of [-.040,.040]){
  const eye=new T.Path(); eye.absellipse(x,-.014,.010,.007,0,tau,true,0);
  floralPlate.holes.push(eye);
}
const fitting=new T.ExtrudeGeometry(floralPlate,{depth:.005,bevelEnabled:false,curveSegments:5});
const lacquer='#88443a',bronze='#b78a53',endWood='#a1835d',ink='#4f3434';
export function paintTravelChest(b) {
  b.box(0,.126,0,.79,.068,1.055,ink);
  for(const x of [-.369,.369]) {
    b.box(x,.288,0,.055,.313,1.028,lacquer);
    for(const y of [.162,.408]) b.box(x*1.081,y,0,.028,.027,1.05,ink);
    for(const z of [-.434,0,.434]){
      const side=Math.sign(x);
      b.box(x,.077,z,.092,.148,.113,ink,[0,0,side*.13]);
      b.box(x*1.026,.021,z,.101,.030,.124,bronze);
      b.add(fitting,bronze,[x*1.079,.280,z],[1,1,1],[0,side*PI/2,0]);
      b.add(bead,'#e0bc79',[x*1.098,.274,z],[.009,.014,.014]);
    }
  }
  for(const z of [-.49,.49]){
    b.box(0,.288,z,.696,.313,.064,lacquer);
    b.box(0,.412,z*1.06,.794,.031,.035,ink);
    b.add(fitting,bronze,[0,.342,z*1.069],[1.32,1.1,1],[0,z<0?PI:0,0]);
    for(const x of [-.31,.31]){
      b.box(x,.286,z*1.065,.042,.228,.016,'#805637');
      for(const y of [.193,.377]) b.add(bead,'#dbb075',[x,y,z*1.087],[.012,.011,.008]);
    }
  }
  b.box(0,.177,0,.678,.037,.938,'#a77e5b');
  // Folded wrapping cloth fits behind the carrying channel and is exposed when the lid rises.
  for(const side of [-1,1]){
    for(let i=0;i<3;i++){
      const width=.185-i*.008, z=-.13+i*.01;
      b.box(side*.224,.205+i*.013,z,width,.013,.59-i*.027,i%2?'#c5aa86':'#d4bf9e');
      b.rod([side*.224-width*.49,.207+i*.013,z+.289-i*.014],
        [side*.224+width*.49,.207+i*.013,z+.289-i*.014],.007,'#b59b7e');
    }
  }
  for(const sign of [-1,1]){
    b.stroke([[-.12,.377,sign*.527],[-.104,.255,sign*.559],[0,.183,sign*.569],
      [.104,.255,sign*.559],[.12,.377,sign*.527]],.015,'#b38e62',16,6);
  }
}

export function paintCarryingPole(b) {
  b.rod([0,.24,-1.47],[0,.24,1.47],.047,endWood);
  for(const sign of [-1,1]){
    for(let i=0;i<9;i++) {
      const z=sign*(1.07+.038*i);
      b.rod([0,.24,z-.01],[0,.24,z+.01],.049,i%2?'#826248':'#9b7957');
    }
    b.rod([0,.24,sign*1.44],[0,.24,sign*1.477],.049,bronze);
  }
}

export function paintChestLid(b,beans) {
  b.box(0,.020,.54,.841,.058,1.10,ink);
  b.box(0,.061,.54,.819,.048,1.083,lacquer);
  b.box(0,.091,.54,.767,.026,1.023,'#904a3f');
  b.box(0,-.014,.54,.728,.018,.982,'#ac8660');
  for(const z of [.132,.948]){
    b.box(0,.111,z,.77,.016,.040,bronze);
    for(const x of [-.353,.353]) b.add(bead,'#e8c48a',[x,.122,z],[.012,.006,.012]);
  }
  for(const x of [-.299,.299])b.box(x,.106,.54,.009,.006,.773,'#c09257');
  // A paired bean-leaf crest marks the ingredient chest. Water ripples mark the sweet chest.
  for(const s of [-1,1]){
    if(beans){
      b.ball(s*.068,.107,.54,.049,.009,.095,bronze,[0,s*.55,0]);
      b.stroke([[0,.118,.43],[s*.04,.118,.5],[s*.10,.118,.60]],.006,ink,8);
    }else{
      b.stroke([[-.215,.110,.54+s*.101],[-.096,.113,.53+s*.073],[.02,.111,.542+s*.109],
        [.138,.113,.54+s*.084],[.214,.110,.54+s*.109]],.007,bronze,12);
    }
  }
}

const pouch=lathe([[.04,.01],[.68,.032],[.96,.25],[1,.48],[.84,.76],[.61,.99],[.27,1.16],
  [.20,1.26],[.28,1.37],[.44,1.50]]);
const linen=pouch.attributes.position;
for(let i=0;i<linen.count;i++){
  const x=linen.getX(i),y=linen.getY(i),z=linen.getZ(i),a=Math.atan2(x,z);
  const fold=1+(.034+.105*y*y)*cos(9*a+.5*y)+.041*sin(4*a-y);
  linen.setXYZ(i,x*fold+.047*y*y,y+.035*sin(5*a)*y*y,z*fold);
}
pouch.computeVertexNormals();
export function paintBeanStand(b){
  b.box(0,.116,.84,.87,.065,.60,'#cdb081');
  for(const side of [-1,1]){
    b.box(side*.418,.153,.84,.036,.048,.61,'#ab885d');
    b.box(0,.153,.84+side*.284,.82,.048,.030,'#b99368');
    b.box(side*.29,.057,.84,.083,.111,.55,'#a38868');
  }
  for(const [i,[x,z,r]] of [[-.215,.79,.15],[.12,.757,.156],[.213,.964,.119]].entries()){
    b.add(pouch,i===1?'#bca68c':'#c5b290',[x,.150,z],[r,r,r*.84],[0,i*.87,0]);
    const h=.15+1.23*r;
    b.rod([x+.009,h-.005,z],[x+.009,h+.008,z],r*.27,'#8f5d53');
    for(const side of [-1,1]){
      b.stroke([[x+.015,h,z],[x+side*.036,h+.027,z+.008],[x+side*.061,h+.005,z+.012],
        [x+side*.037,h-.001,z+.019],[x+.010,h,z+.008]],.005,'#935e52',10);
      b.stroke([[x+.012,h,z+.015],[x+side*.035,h-.024,z+.041],[x+side*.055,h-.069,z+.052]],.005,'#85534a',8);
    }
  }
  for(let i=0;i<19;i++){
    const a=i*2.39996,r=.030*Math.sqrt(i);
    const x=-.114+r*cos(a),z=1.031+.44*r*sin(a);
    b.ball(x,.162,z,.015,.010,.011,i%3?'#874449':'#a15650',[0,a,0]);
    b.rod([x-.006*cos(a),.170,z+.006*sin(a)],[x+.006*cos(a),.170,z-.006*sin(a)],.0016,'#d8b4a1');
  }
}
