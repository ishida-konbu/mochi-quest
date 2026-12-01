import { ISE_ARRIVAL, ISE_COURT, ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';
import { WATER_Y } from './geography.js';
export { ISE_FOREST_LANTERNS } from './ise-forest-lantern-layout.js';

const {abs,cos,sin,hypot,min,max,exp}=Math;
function smooth(a,b,x) {
  const t=min(1,max(0,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
export const ISE_NAME='常若の餅宮';
export const ISE_PRAYER=iseShrinePoint(0,13.1);
export const ISE_CARRIAGE_STOP=iseShrinePoint(0,38);
const renewalOffset=-47;
export const ISE_RENEWAL=iseShrinePoint(renewalOffset,ISE_COURT.z);
function renewalEdge(x,z,pad=0) {
  const [u,v]=iseShrineLocal(x,z);
  return hypot(max(0,abs(u-renewalOffset)-ISE_COURT.width/2-pad),
    max(0,abs(v-ISE_COURT.z)-ISE_COURT.depth/2-pad));
}
export function onIseRenewalPlot(x,z,pad=0) {
  return hypot(x-ISE_RENEWAL.x,z-ISE_RENEWAL.z)<23+pad*1.5 && renewalEdge(x,z,pad)===0;
}
const lobes=[[336,586,154,121],[487,625,176,125],[546,614,130,106]];
export function iseShore(x,z) {
  if(x<210 || x>740 || z<428 || z>820)return -Infinity;
  return shoreMargin(x,z,lobes);
}
function shoreMargin(x,z,survey) {
  const erosion=3.1*sin(x*.048+z*.025)+2.4*cos(z*.057-x*.039)+1.5*sin(x*.091-z*.084);
  let shore=-Infinity;
  for(const [u,v,w,d] of survey){
    const margin=(1-hypot((x-u)/w,(z-v)/d))*min(w,d)+erosion;
    const overlap=max(0,1-abs(shore-margin)/23);
    shore=max(shore,margin)+5*overlap*overlap;
  }
  return shore;
}
export const ISE_RIVER = {head:520, mouth:773};
export const iseRiverX = z => 471 + .13*(z-665) + 15*sin((z-665)*.023) + 4.5*sin((z-665)*.051);
export const iseRiverHalfWidth = z => (6.4+1.28*cos(z*.045)+3.15*smooth(735,765,z))*smooth(520,537,z);
export const iseRiverLevel = z => WATER_Y + 9.7*(1-smooth(520,773,z));
export const ISE_BRIDGE = {x:iseRiverX(657),z:657, width:5.3, length:22, yaw:Math.PI/2 };
export const ISE_DECK = iseRiverLevel(ISE_BRIDGE.z)+1.93;
export const ISE_BRIDGE_TIMBER = {
  thickness:.24, rise:.30, planks:52, plankGap:.018,
  railOffset:ISE_BRIDGE.width/2-.13, railHeight:1.09, railDepth:.14, railHalfWidth:.105, railOverhang:.15,
  postCount:9, postSize:.16, postBottom:-.11, postTop:1.05,
  capSize:.23, capDepth:.08, capTop:1.15,
  bents:[-7.10,-2.36,2.36,7.10], pileSize:.31,
  sill:{inset:.24, length:.76, height:1.15, overhang:.14, top:-.005},
};
export const iseBridgePostOffset = i => ISE_BRIDGE.length*(i/(ISE_BRIDGE_TIMBER.postCount-1)-.5);
export function iseBridgeDeckHeight(x) {
  const t=max(0,1-abs(x-ISE_BRIDGE.x)/(ISE_BRIDGE.length/2));
  // Level at each landing, with a shallow, continuous crown at midspan.
  return ISE_DECK+ISE_BRIDGE_TIMBER.rise*sin(t*Math.PI/2)**2;
}
export function iseBridgeSolids(putSolid,groundAt) {
  const {x,z,width,length}=ISE_BRIDGE;
  const {rise,railOffset,railHeight,railHalfWidth,railOverhang,postCount,postBottom,capSize,capTop,bents,pileSize,sill}=ISE_BRIDGE_TIMBER;
  for(const side of [-1,1]){
    const v=z+side*railOffset;
    const rail=putSolid(x,v,length/2+railOverhang,railHalfWidth,0,
      ISE_DECK+rise+railHeight,'wall',false,0,ISE_DECK-.08);
    rail.roofSurface=u=>iseBridgeDeckHeight(x+u)+railHeight;
    rail.roofUnderside=u=>iseBridgeDeckHeight(x+u)-.08;
    for(let i=0;i<postCount;i++){
      const u=x+iseBridgePostOffset(i),deck=iseBridgeDeckHeight(u);
      putSolid(u,v,capSize/2,capSize/2,0,deck+capTop,'wall',false,0,deck+postBottom);
    }
    for(const offset of bents){
      const u=x+offset;
      putSolid(u,v,pileSize/2,pileSize/2,0,iseBridgeDeckHeight(u),'wall',false,0,groundAt(u,v)-.20);
    }
    const top=ISE_DECK+sill.top;
    putSolid(x+side*(length/2-sill.inset),z,sill.length/2,width/2+sill.overhang,0,
      top,'wall',false,0,top-sill.height);
  }
}
export const onIseBridge = (x,z) => abs(x-ISE_BRIDGE.x)<=ISE_BRIDGE.length/2+.08 && abs(z-ISE_BRIDGE.z)<ISE_BRIDGE.width/2;
const bridgeEnd = ISE_BRIDGE.x+ISE_BRIDGE.length/2;
export const ISE_ROAD = {id:'ise-approach',destination:ISE_NAME,origin:'初日の出の浦',width:4.6,knots:[
  [290,182],[287,212],[280,250],[280,289],[285,327],[288,365],[288,405],
  [289,447],[292,483],[303,517],[316,548],[338,580],[360,607],[380,632],[401,657],
  [ISE_BRIDGE.x-23,657],[ISE_BRIDGE.x-11,657],[bridgeEnd,657],
  [492,657],[ISE_CARRIAGE_STOP.x,ISE_CARRIAGE_STOP.z],[505,653],[ISE_ARRIVAL.x,ISE_ARRIVAL.z],
]};

export function iseWaterAt(x,z) {
  if(z<=ISE_RIVER.head || z>=ISE_RIVER.mouth || x<431 || x>520)return -Infinity;
  return abs(x-iseRiverX(z))<iseRiverHalfWidth(z) ? iseRiverLevel(z) : -Infinity;
}
export function iseDistrictAt(x,z) {
  return x>345 && z>505 && z<758 && iseShore(x,z)>2;
}
export function iseApproachDistrictAt(x,z) {
  if(z<516 || z>616 || x<278 || x>388)return false;
  // This follows the inland bend of the approach before it meets the cape.
  const center=z<548 ? 303+(z-517)*13/31 : z<580 ? 316+(z-548)*22/32 : 338+(z-580)*22/27;
  return abs(x-center)<22;
}

// The named scene includes the 100 m apron around both existing outlines.
// Read the actual old survey, including the eroded shore and the approach
// bend, before tracing the buffer. The terrain and shrine retain their own masks.
const sceneMargin=100,sceneSurvey={west:278,east:740,north:500,south:758},sceneStep=2;
const originalIseScene=(x,z)=>iseDistrictAt(x,z) || iseApproachDistrictAt(x,z);
const sceneEdge=[],surveyDirections=[[sceneStep,0],[0,sceneStep]];
for(let z=sceneSurvey.north;z<=sceneSurvey.south;z+=sceneStep){
  for(let x=sceneSurvey.west;x<=sceneSurvey.east;x+=sceneStep){
    const inside=originalIseScene(x,z);
    for(const [dx,dz] of surveyDirections){
      if(inside===originalIseScene(x+dx,z+dz))continue;
      let a=0,b=1;
      for(let i=0;i<7;i++){
        const at=(a+b)*.5;
        if(originalIseScene(x+dx*at,z+dz*at)===inside)a=at;else b=at;
      }
      sceneEdge.push([x+dx*(a+b)*.5,z+dz*(a+b)*.5]);
    }
  }
}
export function iseSceneDistrictAt(x,z){
  const {west,east,north,south}=sceneSurvey;
  if(x<west-sceneMargin || x>east+sceneMargin || z<north-sceneMargin || z>south+sceneMargin)return false;
  if(originalIseScene(x,z))return true;
  for(const [u,v] of sceneEdge){
    if(abs(v-z)<=sceneMargin && (u-x)**2+(v-z)**2<=sceneMargin**2)return true;
  }
  return false;
}

export function onIseSacredGround(x,z,pad=0) {
  if(x+pad<bridgeEnd-.1 || z+pad<500 || z-pad>820 || x-pad>740)return false;
  return iseShore(x,z)>-pad;
}
export function iseShrineLocal(x,z) {
  const dx=x-ISE_SHRINE.x,dz=z-ISE_SHRINE.z,c=cos(ISE_SHRINE.yaw),s=sin(ISE_SHRINE.yaw);
  return [dx*c-dz*s,dx*s+dz*c];
}
export function inIseSanctum(x,z,pad=0){
  if(abs(x-ISE_SHRINE.x)>30+pad || abs(z-ISE_SHRINE.z)>30+pad)return false;
  const [u,v]=iseShrineLocal(x,z);
  return abs(u)<17.05+pad && v> -14.98-pad && v<10.94+pad;
}
export const iseReservedModes=new Set(['habutae','kinako','dango']);
function approachGrade(x,z,ground) {
  if(x>bridgeEnd && x<515){
    const along=z-(657-.52*max(0,x-493));
    const level=ISE_DECK+(12-ISE_DECK)*smooth(bridgeEnd,513,x);
    const strength=(1-smooth(511,515,x))*(1-smooth(2.8,12,abs(along)));
    return ground+(level-ground)*strength;
  }
  return ground;
}
export function iseTerrain(x,z,native,shore) {
  if(shore< -19)return native;
  const grove=(u,v,rx,rz)=>exp(-(((x-u)/rx)**2+((z-v)/rz)**2));
  const ridge=20*grove(523,545,91,40)+17*grove(612,624,65,82)+14*grove(551,703,72,36)
    +8*grove(362,573,101,56)+3*sin(x*.035+z*.021)*cos(z*.029);
  const valley=10.5+ridge;
  let y=max(native,-2+(valley+2)*smooth(-10,22,shore)*smooth(241,361,x));
  const dx=x-ISE_SHRINE.x,dz=z-ISE_SHRINE.z;
  const plaza=hypot(dx,dz);
  if(plaza<52)y=12+(y-12)*smooth(31,52,plaza);
  // Keep the waterline running downhill from the springhead to the sea.
  if(z>514 && z<ISE_RIVER.mouth+12 && x>411 && x<543){
    const w=iseRiverHalfWidth(z),distance=abs(x-iseRiverX(z));
    const water=iseRiverLevel(z),bed=water-1.65-.5*sin(z*.16)**2;
    const bank=bed+(water-bed)*smooth(.36,1,distance/max(1,w))
      +max(0,distance-w)*.34;
    const blend=(1-smooth(w+3,w+26,distance))*smooth(515,531,z)*(1-smooth(770,785,z));
    y+=(min(y,bank)-y)*blend;
  }
  // The last stretch of the approach meets the two abutments at deck level.
  if(x>389 && x<507 && abs(z-657)<13){
    const distance=abs(x-ISE_BRIDGE.x);
    const ramp=1-smooth(18,54,distance);
    const bank=smooth(7,10,distance);
    y+=(ISE_DECK-y)*ramp*bank*(1-smooth(3,13,abs(z-657)));
  }
  y=approachGrade(x,z,y);
  if(hypot(x-ISE_RENEWAL.x,z-ISE_RENEWAL.z)<55){
    // Allow a full terrain cell around the rotated rectangle before the
    // slope resumes so the stone rows touch the same plane at every corner.
    const edge=renewalEdge(x,z,3.6);
    const feather=(1-smooth(0,27,edge))*smooth(bridgeEnd+3,bridgeEnd+9,x)*smooth(3,13,shore);
    y+=(12-y)*feather;
  }
  return y;
}

// The precinct is a vertical exclusion area, irrespective of height or mode.
export function clipIseSanctum(x,z,nextX,nextZ,pad=0) {
  if(min(x,nextX)>ISE_SHRINE.x+30+pad || max(x,nextX)<ISE_SHRINE.x-30-pad ||
    min(z,nextZ)>ISE_SHRINE.z+30+pad || max(z,nextZ)<ISE_SHRINE.z-30-pad)return {x:nextX,z:nextZ};
  const [u,v]=iseShrineLocal(x,z),[a,b]=iseShrineLocal(nextX,nextZ);
  let enter=0,exit=1;
  for(const [from,delta,low,high] of [[u,a-u,-17.05-pad,17.05+pad],[v,b-v,-14.98-pad,10.94+pad]]){
    if(abs(delta)<1e-8){
      if(from<=low || from>=high)return {x:nextX,z:nextZ};
      continue;
    }
    const t1=(low-from)/delta,t2=(high-from)/delta;
    enter=max(enter,min(t1,t2));exit=min(exit,max(t1,t2));
    if(enter>=exit)return {x:nextX,z:nextZ};
  }
  // Let a wider body already touching the boundary retreat.
  if(enter===0 && !inIseSanctum(nextX,nextZ,pad))return {x:nextX,z:nextZ};
  const t=max(0,enter-.002/max(.002,hypot(nextX-x,nextZ-z)));
  return {x:x+(nextX-x)*t,z:z+(nextZ-z)*t};
}


// Last survey's enlarged shore is used only to recover coordinates in old journals.
const expandedLobes=[
  [348,296,83,81],[396,394,127,155],[481,491,160,158],[336,586,154,121],[455,615,135,115],
  [587,600,199,165],[653,668,211,169],[752,728,218,180],[843,815,210,161],[918,813,172,144],
];
export function expandedIseShore(x,z) {
  if(x<185 || x>1160 || z<170 || z>1050)return -Infinity;
  let shore=shoreMargin(x,z,expandedLobes)-72*(1-smooth(246,326,z));
  if(x<625 && z>725)shore=min(shore,(hypot((x-488)/78,(z-823)/78)-1)*57);
  return shore;
}
export function relocateExpandedIse(x,z,isDry) {
  if(hypot((x-833)/73,(z-837)/68)<1){
    const target=[x-300,z-200];
    if(!inIseSanctum(...target,1) && isDry(...target))return target;
    return [ISE_ARRIVAL.x,ISE_ARRIVAL.z];
  }
  if(isDry(x,z) || iseWaterAt(x,z)>-Infinity || expandedIseShore(x,z)<0)return [x,z];
  let nearest, distance=Infinity;
  for(const point of ISE_ROAD.knots){
    const d=hypot(x-point[0],z-point[1]);
    if(d<distance && isDry(...point)){nearest=point;distance=d;}
  }
  return nearest??[x,z];
}
